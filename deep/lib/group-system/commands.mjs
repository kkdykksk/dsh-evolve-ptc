import { agents, check, current, digest, duty, memberBinding, object, own, scope, validBrief, when } from './rules.mjs';
import { compilePlan, coveredBy, personalRule } from './plans.mjs';
import { executable, issueKey, livePlan, outstandingSend, schedule } from './schedule.mjs';

export const controlReads = ['system.view', 'system.explain', 'system.guide'];
export const controlWrites = ['plan.preview','plan.commit','plan.authorize','plan.reject','plan.revoke','personal.put','personal.cancel',
  'member.wait','member.ready','request.route','card.ack','dispatch.resolve','decision.close'];

// Small projection deltas. No host calls, random values or clock reads during replay.
export const patch = (map, key, value) => ({ set: 'system', map, key, value });
export function applySystem(state, c) {
  const prior = state.system ?? {};
  const value = c.key ? { ...prior[c.map], [c.key]: c.value } : c.value;
  return { ...state, system: { ...prior, [c.map]: value } };
}
const changed = sys => patch('generation', '', (sys.generation ?? 0) + 1);
const clean = text => typeof text === 'string' ? text.trim().slice(0, 400) : '';
const allowed = (state, actor) => actor.kind === 'user' || state.leader === actor.id;
const reply = (changes, result) => ({ changes, result });

function handle(state, actor, a, env) {
  const sys = state.system ?? {};
  const plan = sys.plan;
  const lead = allowed(state, actor);
  const user = actor.kind === 'user';
  check(user || agents.includes(actor.id), 'Only local team participants can change Group System.', 'forbidden');
  check(!Object.hasOwn(a, 'actor') && !Object.hasOwn(a, 'from'), 'Identity is supplied by the host.', 'forbidden');
  if (a.op.startsWith('plan.')) {
    check(lead, 'Only the Leader or user may plan.', 'forbidden');
    if (a.op === 'plan.preview' || a.op === 'plan.commit') {
      const compiled = compilePlan(a, state, env, actor);
      if (coveredBy(plan, compiled.plan)) {
        compiled.plan.status = 'active';
        compiled.plan.decidedAt = plan.decidedAt;
      }
      if (a.op === 'plan.preview') return { noop: true, result: compiled.preview };
      check(executable(state, env), 'Task is paused or not confirmed.', 'blocked');
      check(a.token === compiled.preview.token, 'Preview is stale. Preview the plan again.', 'conflict');
      const next = { ...compiled.plan, at: env.now };
      return reply([patch('plan','',next), changed(sys)], { planRev: next.rev, status: next.status,
        ...(next.status === 'pending' ? { next:'The user has an approval card in the conversation. Do not duplicate the request. End this turn if waiting.' } : {}) });
    }
    check(user, 'Only the user authorizes or revokes plans.', 'forbidden');
    check(plan && a.expectRev === plan.rev && a.leaderRev === plan.scope.leaderRev && a.taskVersion === plan.scope.taskVersion,
      'Plan changed.', 'conflict');
    // A decline from a stale tab must never revoke an already authorized plan.
    // Only a deliberate revocation of the active revision can interrupt work.
    check(plan.status === (a.op === 'plan.revoke' ? 'active' : 'pending') &&
      current(plan.scope, state, env), 'This decision is no longer current.', 'conflict');
    if (a.op === 'plan.authorize') {
      check(executable(state, env), 'Cannot authorize work while paused or waiting for a decision.', 'blocked');
      check(plan.rules.every(r => state.items[r.itemId] && r.duty === duty(state.items[r.itemId]) &&
        (state.leases?.[r.target]?.gen ?? 0) === r.leaseGen && r.binding === memberBinding(env,r.target) &&
        (!r.backup || ((state.leases?.[r.backup]?.gen ?? 0) === r.backupLeaseGen && r.backupBinding === memberBinding(env,r.backup)))),
        'Assignment changed. Replan.', 'conflict');
      check(env.driverReady !== false, 'No durable dispatcher available.', 'unavailable');
    }
    const status = a.op === 'plan.authorize' ? 'active' : a.op === 'plan.reject' ? 'rejected' : 'revoked';
    return reply([patch('plan', '', { ...plan, status, decidedAt: env.now }), changed(sys)], { planRev: plan.rev, status });
  }
  if (a.op.startsWith('personal.')) {
    const row = personalRule(state, actor, a, env);
    return reply([patch('personal', row.id, row), changed(sys)], { id: row.id, rev: row.rev, active: row.active });
  }
  if (a.op === 'member.wait' || a.op === 'member.ready') {
    check(!user && current(sys.plan?.scope, state, env) && sys.plan.status === 'active', 'No authorized plan.', 'blocked');
    const owner = actor.id;
    const waiting = a.op === 'member.wait';
    const mine = schedule(state, env).entries.filter(x => x.target === owner);
    const readyNow = mine.some(x => x.reason === 'ready');
    if (waiting) {
      check(executable(state, env), 'Task is paused.', 'blocked');
      check(mine.some(x => ['ready','condition','busy','dependency','verdict','blocked','delivery','quota-unknown','quota-low','quota-empty'].includes(x.reason)),
        'Register an observable checkpoint before waiting.', 'blocked');
    }
    const value = { scope: scope(state, env), waiting, at: env.now };
    return reply([patch('waits', owner, value)], { waiting, readyNow, next: waiting ? 'End this turn. The host checks conditions.' : 'ready' });
  }
  if (a.op === 'dispatch.resolve') {
    check(user, 'Resolve uncertain execution in the user interface.', 'forbidden');
    const d = own(sys.dispatches, a.key);
    check(['uncertain','failed'].includes(d?.stage) && d.attemptId === a.attemptId && ['not_sent','handled'].includes(a.result),
      'Check the latest uncertain attempt first.', 'conflict');
    check(!env.roster?.find(m => m.id === d.target)?.busy, 'Turn still running.', 'blocked');
    const changes = [patch('dispatches', d.key, { ...d, stage: a.result === 'not_sent' ? 'retry' : 'finished',
      resolution: a.result, updatedAt: env.now, deferrals:0 })];
    for (const [id,rev] of Object.entries(d.personal ?? {})) {
      const p = sys.personal?.[id];
      if (p?.rev !== rev) continue;
      if (a.result === 'handled' && p.active) changes.push(patch('personal', id, { ...p, active:false, consumedBy:d.key }));
      if (a.result === 'not_sent' && p.consumedBy === d.key) changes.push(patch('personal',id,{ ...p,active:true,consumedBy:null }));
    }
    return reply(changes, { key: d.key, resolved: true });
  }
  if (a.op === 'decision.close') {
    check(lead, 'Leader decision required.', 'forbidden');
    const issue = own(sys.decisions, a.id);
    check(issue && !issue.closed && current(issue.scope, state, env) && clean(a.reason), 'Supply a current issue and resolution.');
    return reply([patch('decisions', a.id, { ...issue, closed: true, reason: clean(a.reason), by: actor.id })], { closed: true });
  }
  if (a.op === 'card.ack') {
    const b = own(state.briefs, a.cardId);
    check(validBrief(b, state, env) && b.rev === a.rev && b.receipt === 'each', 'Brief expired or changed.', 'conflict');
    check(b.recipients.includes(actor.id), 'Only this recipient can sign.', 'forbidden');
    const status = a.status ?? 'acknowledged';
    check(['acknowledged','completed'].includes(status), 'Invalid response.');
    const prior = b.receipts?.[actor.id]?.status;
    if (prior === 'completed' || prior === status) return { noop: true, result: { status: prior } };
    const value = { ...b, receipts: { ...b.receipts, [actor.id]: { status, at: env.now } } };
    return reply([{ set: 'brief', id: b.id, value }], { id: b.id, rev: b.rev, status });
  }
  if (a.op === 'request.route') {
    check(lead && (user || actor.id === state.leader), 'Only the Leader can route requests.', 'forbidden');
    const r = own(state.requests, a.requestId);
    check(r?.proposedTo && r.status === 'open' && a.expectRev === r.rev &&
      current(r.binding, state, env) && a.leaderRev === state.leaderRev, 'Request or Leader changed.', 'conflict');
    check(['accept','defer','decline'].includes(a.decision), 'Use accept, defer or decline.');
    if (a.decision === 'accept') {
      check(executable(state, env), 'Resume the task first.', 'blocked');
      check(!['question','decision','review'].includes(r.kind) || user, 'For consultation use help.ask and obtain user approval.', 'forbidden');
    }
    const value = { ...r, rev: r.rev + 1, routed: a.decision, routedBy: actor.id, routeNote: clean(a.reason) };
    if (a.decision === 'accept') {
      value.to = r.proposedTo;
      delete value.proposedTo;
      value.recipients = Object.fromEntries(value.to.map(id => [id, { state: 'saved', at: env.now }]));
    } else if (a.decision === 'decline') {
      value.closedAt = env.now;
      value.status = 'closed';
    }
    return reply([{ set: 'request', id: r.id, value }], { requestId: r.id, routed: value.routed, rev: value.rev });
  }
  check(false, 'Unknown control action.');
}

export function command(state, actor, input, env) {
  try {
    check(object(input) && controlWrites.includes(input.op), 'Unknown operation.');
    const sys = state.system ?? {};
    if (input.op === 'plan.preview') return handle(state, actor, input, env);
    check(typeof input.opId === 'string' && input.opId.length <= 80 && input.opId.trim(), 'Supply a stable opId.');
    const id = digest([actor.id, input.op, input.opId]);
    const prior = sys.results?.[id];
    const hash = digest(input);
    if (prior) {
      check(hash === prior.hash, 'Reused operation id for different arguments.', 'conflict');
      return { duplicate: true, result: prior.result };
    }
    const result = handle(state, actor, input, env);
    if (result.noop) return result;
    result.changes.push(patch('results', id, { hash, result: result.result }));
    return { result: result.result, record: journal(state, actor.id, input.op, result.changes, env.now) };
  } catch (e) {
    return { error: { code: e.code ?? 'invalid', message: e.message } };
  }
}

export function journal(state, actor, op, changes, at) {
  return { v: 1, seq: state.seq + 1, actor, op, at, changes, note: false };
}

// Purely observational views. Never return command results, account details, private
// reminders of other members or the actual prompt used by a runner.
export function systemView(state, actor, env) {
  const sys = state.system ?? {};
  const full = allowed(state, actor);
  const active = livePlan(state, env);
  const plan = sys.plan;
  const visible = r => full || r.target === actor.id;
  const s = schedule(state, env);
  const personal = Object.values(sys.personal ?? {}).filter(visible).map(w => ({
    ...w, current: current(w.scope, state, env), due: w.active && !w.delivered && current(w.scope, state, env) &&
      (!!w.triggeredAt || when(w.when, state, env)),
  }));
  const dispatches = Object.values(sys.dispatches ?? {}).filter(visible).sort((a,b) => b.updatedAt - a.updatedAt);
  const rows = dispatches.filter(outstandingSend).concat(dispatches.filter(d => !outstandingSend(d)).slice(0, 40));
  const status = !plan ? 'none' : !current(plan.scope,state,env) ? 'stale' : plan.status;
  // Count planned duties, not tokens. A backup is contingent and is never added
  // to the primary reviewer's total or treated as extra account capacity.
  const load = full && active ? agents.map(member => {
    const rules = active.rules.filter(r => r.target === member);
    const maximum = rules.reduce((n,r) => n + r.limit,0);
    return { member, starts:s.usage.byMember[member] ?? 0, maximum,
      reviews:rules.filter(r => r.op === 'review').reduce((n,r) => n + r.limit,0),
      backups:active.rules.filter(r => r.backup === member).map(r => r.itemId),
      reserved:active.quotaPolicy[member].whenLow, overBudget: maximum > active.maxPerMember };
  }).filter(row => row.maximum || row.starts || row.backups.length) : [];
  return { version: 1, status, planRev: plan?.rev ?? 0, ...full && plan ? { plan } : {},
    entries: s.entries.filter(visible), personal, dispatches: rows,
    waits: Object.entries(sys.waits ?? {}).filter(([id,w]) => (full || id === actor.id) && current(w.scope, state, env)).map(([id,w]) => ({ id, ...w })),
    issues: s.issues.filter(visible), ...(full ? { usage: s.usage, load, decisions: s.issues.map(i => sys.decisions?.[issueKey(state,env,i)]).filter(d => d && !d.closed),
      durable: env.driverReady !== false } : {}) };
}
