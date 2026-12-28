import { CHANNELS, SYSTEM_SOURCE, noticeMessage } from '../interaction/sources.mjs';
import { taskRuntime } from '../tasks/task-tool.mjs';
import { createDispatcher } from './dispatcher.mjs';

// Acquire the real member slot, not the status last rendered in the UI.
export function installDispatcher(ctx, { service, manager, enabled, readGroup, allowed }) {
  const activeDsh = new Map();
  const agentOf = s => ctx.get?.('agents')?.get?.(s.id);
  const active = s => allowed(s) && agentOf(s)?.session === s;
  const busy = (s, id) => {
    if (id !== 'dsh') return manager()?.isTurnActive?.(s.id, id) ?? readGroup?.(s)?.members?.[id]?.status === 'running';
    const a = agentOf(s);
    return !!(activeDsh.has(s.id) || a?.status === 'running' || a?.inbox?.hasPending ||
      a?.inbox?.nextTurn?.length || a?.inbox?.nextStep?.length);
  };
  function settle(session, ok) {
    const saved = activeDsh.get(session.id);
    if (saved?.session !== session) return;
    activeDsh.delete(session.id);
    saved.resolve({ ok, interrupted: !ok });
  }
  async function execute(session, d, hooks) {
    if (d.target !== 'dsh') {
      return manager().sendToCli(session, d.target, 'Group System', {
        role: 'group-system', from: d.scope.leader, taskVersion: d.scope.taskVersion,
        dispatch: hooks, onAccepted: hooks.accepted, attemptId: d.attemptId,
      });
    }
    const a = agentOf(session);
    const material = hooks.prepare();
    if (!material) return { deferred: true };
    const message = await noticeMessage(CHANNELS.continue, JSON.stringify(material), 'Group System · ' + d.itemId);
    if (!active(session) || a !== agentOf(session) || busy(session, 'dsh')) return { deferred: true };
    if (taskRuntime.canGroup?.(session) !== true || typeof a?.followup !== 'function') throw new Error('DSH continuation unavailable.');
    const current = hooks.prepare();
    if (!current || JSON.stringify(current) !== JSON.stringify(material)) return { deferred: true };
    // No await between the final guard and followup. Correlate the actual host message,
    // not just an arbitrary turn/end or an idle status.
    return new Promise((resolve, reject) => {
      const row = { session, resolve, id: message.id, accepted: hooks.accepted, attemptId: d.attemptId,
        valid: () => active(session) && !!hooks.prepare(true) && taskRuntime.canGroup?.(session) === true };
      activeDsh.set(session.id, row);
      try {
        hooks.started();
        a.followup(message);
      } catch (e) { activeDsh.delete(session.id); reject(e); }
    });
  }
  function interrupt(session, d) {
    if (d.target !== 'dsh') {
      if (manager()?.ownsTurn?.(session.id, d.target, d.attemptId)) void manager().interrupt(session, d.target).catch(() => {});
    } else if (activeDsh.get(session.id)?.attemptId === d.attemptId) {
      const row = activeDsh.get(session.id);
      const agent = agentOf(session);
      if (row.seen || row.turn !== undefined) agent?.cancel?.({ kind: 'user' }, { keepInbox:true });
      else agent?.inbox?.remove?.(row.id);
      settle(session, false);
    }
  }
  const driver = createDispatcher({ service, active, execute, interrupt, warn: s => ctx.logger?.warn?.('%s', s) });
  function signal(session) {
    if (!session || !enabled()) return;
    try { driver.signal(session); } catch (error) { ctx.logger?.warn?.('Group System: %s', error.message); }
  }
  ctx.on?.('agent/inbox/claimed', ({ agent, message, turn }) => {
    const row = activeDsh.get(agent.session.id);
    if (row?.session === agent.session && row.id === message.id) row.turn = turn;
  }, { global:true });
  ctx.on?.('agent/inbox/discarded', ({ agent, message }) => {
    if (activeDsh.get(agent.session.id)?.id === message.id) settle(agent.session,false);
  }, { global:true });
  // Only our own not-yet-admitted followups are subject to this fence. Never reject
  // a user message, clear the inbox, or rewrite history on a restart.
  ctx.on?.('agent/pre-step', async (payload, next) => {
    const session = payload.agent?.session;
    const messages = payload.messages ?? [];
    const ours = messages.filter(m => m.source?.kind === SYSTEM_SOURCE && m.source.channel === CHANNELS.continue &&
      m.source.summary?.startsWith('Group System · '));
    if (!ours.length || !session) return next();
    const row = activeDsh.get(session.id);
    const invalid = () => new Set(ours.filter(m => row?.id !== m.id || row.session !== session ||
      activeDsh.get(session.id) !== row || !row.valid()).map(m => m.id));
    const before = invalid();
    if (before.size) {
      payload.messages = messages.filter(m => !before.has(m.id));
      if (!payload.messages.length) return { kind:'reject' };
    }
    const result = await next();
    if (result?.kind !== 'enter' || !Array.isArray(result.messages)) return result;
    const denied = invalid();
    if (!denied.size) return result;
    const kept = result.messages.filter(m => !denied.has(m.id));
    if (!kept.length) return { kind:'reject' };
    return { ...result, messages:kept };
  }, { global:true, prepend:true });
  ctx.on?.('session/event', (s, e) => {
    const row = activeDsh.get(s.id);
    if (row?.session !== s) return;
    if (e.type === 'user/message' && e.data?.id === row.id && e.data?.source?.channel === CHANNELS.continue) {
      row.seen = true;
      row.accepted(row.id);
    }
    if (e.type === 'turn/end' && (row.turn === e.data?.turn || row.seen && row.turn === undefined)) {
      settle(s, row.seen && !['error','interrupted','blocked','aborted'].includes(e.data?.reason?.kind));
    }
  }, { global: true });
  ctx.on?.('agent/status', ({ agent, status }) => {
    if (status === 'idle') signal(agent.session);
  }, { global: true });
  ctx.on?.('agent/created', ({ agent }) => {
    setImmediate(() => signal(agent.session));
  }, { global: true });
  ctx.on?.('session/disposed', session => {
    driver.release(session);
    settle(session, false);
  }, { global: true });
  ctx.effect?.(() => () => {
    driver.dispose();
    for (const { session } of activeDsh.values()) settle(session, false);
  });
  return { busy, signal, dshBudget: session => {
    try { return taskRuntime.canGroup?.(session) === true; } catch { return false; }
  } };
}
