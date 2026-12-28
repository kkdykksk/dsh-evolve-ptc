import { randomUUID } from 'node:crypto';
import { patch } from './commands.mjs';
import { current, scope } from './rules.mjs';
import { issueKey, livePlan, outstandingSend, schedule, ticketStillReady } from './schedule.mjs';
import { packet } from './inputs.mjs';

// A session is owned by at most one live group layer. Reload invalidates all
// outstanding async preparations before the new dispatcher attempts reconciliation.
const owners = new WeakMap();
const maxTimeout = 2_147_000_000;
const entriesOf = s => Object.values(s.system?.dispatches ?? {});
const unreserved = (s, key) => {
  const dispatches = { ...s.system.dispatches };
  delete dispatches[key];
  return { ...s, system: { ...s.system, dispatches } };
};

export function createDispatcher({ service, execute, interrupt, active, warn, timer = setTimeout, cancel = clearTimeout }) {
  const live = new Map();
  let disposed = false;
  const valid = unit => !disposed && live.get(unit.session.id) === unit && owners.get(unit.session) === unit && active(unit.session);
  function release(session) {
    const unit = live.get(session.id);
    if (unit?.session !== session) return;
    live.delete(session.id);
    if (owners.get(session) === unit) owners.delete(session);
    cancel(unit.timer);
    for (const d of unit.running.values()) interrupt?.(session, d);
    unit.running.clear();
  }
  function fail(err) { warn?.('Group System: ' + String(err?.message ?? err)); }
  function signal(session) {
    if (disposed || !session || !active(session)) return;
    const state = service.stateOf(session);
    if (!state.system && !Object.keys(state.briefs ?? {}).length) return;
    let unit = live.get(session.id);
    if (unit && unit.session !== session) return;
    if (!unit) {
      if (owners.has(session)) return;
      unit = { session, running: new Map(), dirty: false, processing: false };
      owners.set(session, unit);
      live.set(session.id, unit);
    }
    unit.dirty = true;
    if (unit.processing) return;
    unit.processing = true;
    queueMicrotask(async () => {
      try {
        while (unit.dirty && valid(unit)) {
          unit.dirty = false;
          await pump(unit);
        }
      } catch (error) { fail(error); }
      finally { unit.processing = false; }
    });
  }
  async function update(unit, d, stage, extra = {}) {
    if (!valid(unit)) return;
    await service.transact(unit.session, 'system.' + stage, (state, env) => {
      const row = state.system?.dispatches?.[d.key];
      if (!valid(unit) || row?.attemptId !== d.attemptId || !['sending','accepted'].includes(row.stage)) return;
      if (stage === 'deferred') {
        const tries = (row.deferrals ?? 0) + 1;
        stage = tries >= 3 ? 'failed' : 'retry';
        extra = { deferrals: tries, ...(stage === 'retry' ? { retryAt: env.now + 1000 * tries } : {}) };
      }
      const changes = [patch('dispatches', d.key, { ...row, stage, updatedAt: env.now, ...extra })];
      const wait = state.system.waits?.[row.target];
      if (stage === 'accepted' && wait?.waiting && current(wait.scope, state, env) && wait.at <= row.at) {
        changes.push(patch('waits', row.target, { ...wait, waiting: false }));
      }
      // A personal wait merged into a start must not become another resume
      // merely because the owner marks the item started during that same turn.
      if (stage === 'accepted' || stage === 'finished') for (const [id,rev] of Object.entries(row.personal ?? {})) {
        const p = state.system.personal?.[id];
        if (p?.active && p.rev === rev && p.target === row.target) {
          changes.push(patch('personal',id,{ ...p, active:false, consumedBy:row.key }));
        }
      }
      if (stage === 'accepted') for (const note of d.sentNotes ?? []) {
        const p = state.system.personal?.[note.id];
        if (p?.rev === note.rev) changes.push(patch('personal', note.id, { ...p, delivered: true }));
      }
      return { changes };
    });
  }
  function revalidate(unit, d, insideRunner = false) {
    if (!valid(unit)) return;
    const state = service.stateOf(unit.session), env = service.environment(unit.session);
    const row = state.system?.dispatches?.[d.key];
    if (row?.stage !== 'sending' || row.attemptId !== d.attemptId) return;
    // Only this exact, already occupied native slot may pass its own busy flag.
    if (insideRunner) env.roster = env.roster.map(r => r.id === d.target ? { ...r, busy: false } : r);
    const clean = unreserved(state, d.key);
    if (!ticketStillReady(clean, env, d.ticket)) return;
    const payload = packet(clean, env, d.ticket);
    d.sentNotes = payload.reminders.map(({ id, rev }) => ({ id, rev }));
    return payload;
  }
  async function run(unit, d) {
    let sent = false;
    try {
      if (!revalidate(unit, d)) return await update(unit, d, 'retry');
      const outcome = await execute(unit.session, d, {
        prepare: (inside = false) => revalidate(unit, d, inside),
        started: () => { sent = true; },
        accepted: turnId => {
          const extra = turnId ? { turnId } : {};
          void update(unit, d, 'accepted', extra).catch(fail);
        },
      });
      if (outcome?.deferred && !sent) await update(unit, d, revalidate(unit,d) ? 'deferred' : 'retry');
      else await update(unit, d, outcome?.ok && !outcome.interrupted && sent ? 'finished' : 'uncertain');
    } catch (error) {
      // The CLI could already have accepted work but lost the response. Never guess.
      await update(unit, d, 'uncertain', { error: sent ? 'runner-result-unknown' : 'runner-start-failed' });
      fail(error);
    } finally {
      unit.running.delete(d.attemptId);
      if (valid(unit)) signal(unit.session);
    }
  }
  async function pump(unit) {
    const { session } = unit;
    const state = service.stateOf(session), env = service.environment(session);
    cancel(unit.timer);
    const result = schedule(state, env);
    if (Number.isFinite(result.next)) {
      unit.timer = timer(() => { if (valid(unit)) signal(session); }, Math.max(1, Math.min(maxTimeout, result.next - env.now)));
      unit.timer?.unref?.();
    }
    // Recovery has no execution authority. Fence any unresolved attempt left by another mount.
    for (const d of entriesOf(state)) {
      if (!outstandingSend(d) || d.stage === 'uncertain') continue;
      const local = unit.running.get(d.attemptId);
      if (!local) { await update(unit, d, 'uncertain', { error: 'recovery' }); return; }
      if (!current(d.scope, state, env) || !livePlan(state, env) || env.execution?.state === 'paused' ||
          (state.leases?.[d.target]?.gen ?? 0) !== d.leaseGen) {
        if (!local.stopping) { local.stopping = true; interrupt?.(session, d); }
      }
    }
    const reminders = result.notes.filter(n => !n.triggeredAt && !n.delivered);
    if (reminders.length) {
      await service.transact(session, 'system.reminder', (s, e) => {
        if (!valid(unit) || state.seq !== s.seq) return;
        return { changes: reminders.map(n => patch('personal', n.id, { ...n, triggeredAt: e.now })) };
      });
      return;
    }
    if (livePlan(state, env)?.status !== 'active') return;
    // One decision per reason and proof, not one per reaction to a notification.
    for (const issue of result.issues) {
      const id = issueKey(state, env, issue);
      if (state.system.decisions?.[id]) continue;
      await service.transact(session, 'system.issue', (s, e) => {
        if (!valid(unit) || s.seq !== state.seq || s.system.decisions?.[id]) return;
        return { changes: [patch('decisions', id, { id, scope: scope(s, e), itemId: issue.itemId,
          reason: issue.reason, target: issue.target, at: e.now })] };
      });
      return;
    }
    for (const ticket of result.actions) {
      if (!valid(unit)) return;
      let saved, reservation;
      try {
        saved = await service.transact(session, 'system.reserve', (s, e) => {
          if (!valid(unit) || !ticketStillReady(s, e, ticket)) return;
          reservation = { ...ticket, attemptId: randomUUID(), at: e.now, updatedAt: e.now, stage: 'sending',
            deferrals: s.system.dispatches?.[ticket.key]?.deferrals ?? 0 };
          return { changes: [patch('dispatches', reservation.key, reservation)], value: reservation };
        });
      } catch (error) {
        // A flush may throw AFTER the projection advanced. Mark that exact attempt
        // immediately. Waiting for a future event could strand an idle team.
        if (reservation) await update(unit,reservation,'uncertain',{error:'flush-unconfirmed'});
        throw error;
      }
      if (!saved || !valid(unit)) continue;
      const d = { ...saved.value, ticket };
      if (!saved.durable) {
        await update(unit, d, 'uncertain', { error: 'flush-unconfirmed' });
        continue;
      }
      unit.running.set(d.attemptId, d);
      void run(unit, d).catch(fail);
    }
  }
  return {
    signal, release,
    dispose() {
      disposed = true;
      for (const unit of live.values()) release(unit.session);
    },
  };
}
