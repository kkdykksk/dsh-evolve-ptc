import { agents, check, condition, current, digest, duty, fields, identifier, instructions, integer, last, leaves, memberBinding, object, own, scope } from './rules.mjs';
import { executable, outstandingSend, schedule } from './schedule.mjs';

const small = (n, def, name) => integer(n ?? def, 1, 128, name);
const unique = (rows, id) => !rows.some(r => r.id === id);

// A dependency on a receipt delivered only by this very turn has no producer.
// Treat an independent alternative as an exit; never waive the work item's hard dependencies.
function reachable(expr, possible) {
  if (expr.all) return expr.all.every(x => reachable(x, possible));
  if (expr.any) return expr.any.some(x => reachable(x, possible));
  return possible(expr);
}
function validateGraph(rules, state) {
  const starts = rules.filter(r => r.op === 'start');
  const pending = new Set(starts.filter(r => !state.items[r.itemId].startedAt).map(r => r.itemId));
  for (;;) {
    const before = pending.size;
    for (const r of starts) {
      const item = state.items[r.itemId];
      if (item.dependsOn.some(id => pending.has(id))) continue;
      if (reachable(r.when, x => !pending.has(x.submitted ?? x.accepted ?? x.changesRequested ?? x.milestone?.itemId))) pending.delete(item.id);
    }
    if (pending.size === before) break;
  }
  check(!pending.size, 'No exit from wait: ' + [...pending].join(' → '), 'blocked');
  for (const r of rules) {
    check(reachable(r.when, x => {
      const b = x.receipt && own(state.briefs, x.receipt.cardId);
      return !b || b.delivery !== 'withWork' || b.item !== r.itemId || b.purpose && b.purpose !== r.op ||
        x.receipt.member !== r.target || !!b.receipts?.[r.target];
    }), 'Deliver the brief before requiring its receipt: ' + r.id, 'blocked');
  }
}

function quotaPolicy(input, rules) {
  const policy = {};
  fields(input, agents);
  for (const id of agents) {
    const rows = rules.filter(r => r.target === id || r.backup === id);
    const allowed = ['$exception', ...rows.flatMap(r => [r.id, 'resume:' + r.itemId])];
    const conf = input[id] ?? {};
    fields(conf, ['whenLow', 'whenUnknown']);
    const whenLow = conf.whenLow ?? [];
    check(Array.isArray(whenLow) && whenLow.every(k => allowed.includes(k)), 'Unknown low quota duty for ' + id);
    // The bounded default is shown in the authorization preview. Never interpret
    // unknown as unlimited and never use this exception for a known exhausted window.
    const whenUnknown = conf.whenUnknown ?? Object.fromEntries([...rows.map(r => [r.id, 1]), ['$exception', 1]]);
    fields(whenUnknown, allowed);
    for (const n of Object.values(whenUnknown)) integer(n, 0, 128, 'unknown quota allowance');
    policy[id] = { whenLow, whenUnknown };
  }
  return policy;
}

export function compilePlan(input, state, env, actor) {
  const sys = state.system ?? {};
  const prior = sys.plan;
  const rev = prior?.rev ?? 0;
  check(input.expectRev === rev && input.leaderRev === state.leaderRev && input.taskVersion === env.task?.version,
    'Plan, task or Leader changed. Refresh system.view.', 'conflict');
  check(agents.includes(state.leader) && env.task?.status === 'confirmed' && env.task.enabled !== false && state.teamId,
    'Select a built-in Leader and confirm the main task first.', 'blocked');
  const p = input.plan;
  fields(p, ['title','rules','loops','quotaPolicy','maxStarts','maxPerMember','maxResumes','inFlight','onStall']);
  check(Array.isArray(p.rules) && p.rules.length > 0 && p.rules.length <= 64, 'Supply 1–64 rules.');
  const loops = p.loops ?? [];
  check(Array.isArray(loops) && loops.length <= 32, 'Invalid rework loops.');
  const usedLoops = new Set();
  for (const loop of loops) {
    fields(loop, ['id','item','limit','onExhausted']);
    check(identifier(loop.id) && loops.filter(l => l.id === loop.id).length === 1 &&
      loop.onExhausted === 'leaderDecision', 'Each rework loop must end in a Leader decision.');
    integer(loop.limit, 1, 12, 'rework limit');
  }
  const rules = [];
  const watch = new Set();
  for (const raw of p.rules) {
    fields(raw, ['id','when','action','fire','loop','limit','priority','backup']);
    check(identifier(raw.id) && unique(rules, raw.id), 'Every rule needs a unique id.');
    check(!own(sys.personal,raw.id)?.active, 'Use distinct ids for plan rules and personal arrangements.');
    const action = instructions(raw.action, state, env);
    const item = state.items[action.itemId];
    const trigger = condition(raw.when, state, env);
    const terms = leaves(trigger);
    check(!terms.every(x => x.available), 'Availability alone cannot start work.');
    const repeating = ['review','revise'].includes(action.op);
    const fire = raw.fire ?? (repeating ? 'perDelivery' : 'once');
    check(fire === (repeating ? 'perDelivery' : 'once'), 'Review/revision runs per delivery; other actions run once.');
    const loop = loops.find(l => l.id === raw.loop);
    if (action.op === 'revise') {
      check(loop && loop.item === action.itemId && !usedLoops.has(loop.id), 'Rework needs one matching bounded loop.');
      usedLoops.add(loop.id);
    } else check(!raw.loop, 'Only rework can consume a loop.');
    const limit = loop?.limit ?? (repeating ? small(raw.limit, 3, 'review limit') : 1);
    check(!rules.some(r => r.op === action.op && r.itemId === action.itemId && r.target === action.target),
      'Combine duplicate duties with any/all.');
    const member = env.roster?.find(m => m.id === action.target);
    check(member?.awake, 'Enable ' + action.target + ' first.', 'blocked');
    if (raw.backup !== undefined) {
      check(action.op === 'review' && agents.includes(raw.backup) && raw.backup !== action.target &&
        raw.backup !== item.owner && item.reviewers.includes(raw.backup) && env.roster?.some(m => m.id === raw.backup && m.canReview && m.awake),
        'A quota backup must be another enabled, assigned independent reviewer.');
      action.backup = raw.backup;
      action.backupBinding = memberBinding(env, raw.backup);
      action.backupLeaseGen = state.leases?.[raw.backup]?.gen ?? 0;
    }
    check(!rules.some(r => r.op === 'review' && action.op === 'review' && r.itemId === action.itemId),
      'Use one review rule with an optional backup. Only one verdict applies to a delivery.');
    rules.push({ id: raw.id, when: trigger, ...action, fire, limit, duty: duty(item), binding:memberBinding(env,action.target),
      leaseGen: state.leases?.[action.target]?.gen ?? 0, priority: integer(raw.priority ?? 0, 0, 10, 'priority') });
    watch.add(item.id);
    for (const id of item.dependsOn) watch.add(id);
    for (const x of terms) {
      const id = x.accepted ?? x.submitted ?? x.unblocked ?? x.changesRequested ?? x.open ?? x.milestone?.itemId ?? x.silentSince?.itemId;
      if (id) watch.add(id);
    }
  }
  check(usedLoops.size === loops.length, 'Remove unused loops.');
  validateGraph(rules, state);
  const inFlight = Object.values(sys.dispatches ?? {}).filter(outstandingSend);
  if (inFlight.length) check(p.inFlight === 'keep', 'Resolve active turns or explicitly keep them in their original scope.', 'conflict');
  for (const d of inFlight) check(current(d.scope, state, env) && rules.some(r => r.target === d.target &&
    r.itemId === d.itemId && r.duty === d.proof.duty && (r.op === d.op || d.op === 'resume')),
  'Stop and reconcile affected work before reassigning it.', 'conflict');
  const plan = { rev: rev + 1, scope: scope(state, env), status: 'pending', by: actor.id,
    title: typeof p.title === 'string' ? p.title.trim().slice(0, 120) : '',
    maxStarts: small(p.maxStarts, 12, 'total starts'), maxPerMember: small(p.maxPerMember, 6, 'member starts'),
    maxResumes: integer(p.maxResumes ?? 1, 0, 8, 'personal resumes'), onStall: p.onStall === true,
    leaderBinding: memberBinding(env,state.leader), leaderLease:state.leases?.[state.leader]?.gen ?? 0,
    quotaPolicy: quotaPolicy(p.quotaPolicy ?? {}, rules), rules };
  const facts = [...watch].sort().map(id => {
    const i = state.items[id];
    return [id, duty(i), i.closedAt, i.claim?.by, i.startedAt, i.blockers, i.reached,
      i.children?.filter(c => !c.finishedAt).map(c => c.id), last(i)?.id, last(i)?.status];
  });
  const projected = { ...state, system: { ...sys, plan: { ...plan, status: 'active' } } };
  const preview = schedule(projected, env);
  const token = digest([plan, facts, inFlight.map(d => [d.key, d.stage]), sys.generation,
    Object.values(sys.personal ?? {}).filter(r => watch.has(r.itemId)).map(r => [r.id, r.rev]),
    preview.entries.map(r => [r.id, r.reason === 'busy' ? 'ready' : r.reason])]);
  return { plan, preview: { token, plan, entries: preview.entries, usage: preview.usage,
    inFlight: inFlight.map(d => [d.key, d.target, d.itemId, d.stage]) } };
}

// No implicit permission for new conditions, a different recipient or a more
// permissive quota policy. Cosmetic edits and reductions keep the prior decision.
export function coveredBy(prior, next) {
  if (prior?.status !== 'active' || digest(prior.scope) !== digest(next.scope) ||
      next.maxStarts > prior.maxStarts || next.maxPerMember > prior.maxPerMember || next.maxResumes > prior.maxResumes ||
      next.onStall && (!prior.onStall || next.leaderBinding !== prior.leaderBinding || next.leaderLease !== prior.leaderLease)) return false;
  if (!next.rules.every(row => prior.rules.some(old => row.limit <= old.limit &&
    digest({ ...row, limit:0, priority:0 }) === digest({ ...old, limit:0, priority:0 })))) return false;
  return agents.every(id => {
    const old = prior.quotaPolicy[id], now = next.quotaPolicy[id];
    return now.whenLow.every(k => old.whenLow.includes(k)) &&
      Object.entries(now.whenUnknown).every(([k,n]) => n <= (own(old.whenUnknown,k) ?? 0));
  });
}

export function personalRule(state, actor, input, env) {
  const sys = state.system ?? {};
  const prior = own(sys.personal, input.id);
  check(identifier(input.id), 'Use a personal rule id.');
  const target = prior?.target ?? input.owner ?? actor.id;
  check(!input.owner || input.owner === target, 'The owner of an existing personal arrangement cannot change.', 'forbidden');
  const supervisor = actor.kind === 'user' || actor.id === state.leader;
  check(agents.includes(target) && (target === actor.id || supervisor), 'Only edit your own arrangements.', 'forbidden');
  check(!prior?.locked || supervisor, 'The Leader locked this setting.', 'forbidden');
  check(input.expectRev === (prior?.rev ?? 0), 'Personal arrangement changed.', 'conflict');
  check(input.leaderRev === state.leaderRev && input.taskVersion === env.task?.version &&
    agents.includes(state.leader), 'Task or Leader changed.', 'conflict');
  if (target !== actor.id) check(typeof input.reason === 'string' && input.reason.trim(), 'Explain this adjustment.');
  const patch = { by: actor.id, rev: (prior?.rev ?? 0) + 1, note: String(input.reason ?? '').slice(0, 240) };
  if (input.op === 'personal.cancel') {
    check(prior && prior.active, 'No active arrangement.', 'not_found');
    return { ...prior, active: false, ...patch };
  }
  check(executable(state, env), 'Confirm and resume the task first.', 'blocked');
  check(!sys.plan?.rules.some(r => r.id === input.id), 'Use distinct ids for plan rules and personal arrangements.');
  check(prior || Object.keys(sys.personal ?? {}).length < 128, 'Update an existing personal arrangement.');
  const trigger = condition(input.when, state, env, target);
  const action = input.action;
  check(object(action) && Object.keys(action).length === 1, 'Use remindSelf or resumeSelf.');
  const row = { id: input.id, scope: scope(state, env), target, active: true, locked: supervisor && input.locked === true, when: trigger, ...patch };
  if (typeof action.remindSelf === 'string' && action.remindSelf.trim()) {
    return { ...row, op: 'remind', text: action.remindSelf.trim().slice(0, 400) };
  }
  const item = own(state.items, action.resumeSelf);
  check(item && item.owner === target && item.taskVersion === env.task?.version && !item.closedAt, 'Resume your own current work only.', 'forbidden');
  check(!leaves(trigger).some(x => x.due && x.due <= env.now), 'Use a future deadline.');
  return { ...row, op: 'resume', itemId: item.id, duty: duty(item) };
}
