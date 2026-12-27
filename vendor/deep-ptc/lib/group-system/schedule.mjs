// Pure calculation. Rerun against the latest snapshot at reservation AND at the send boundary.
import { agents, current, currentAcceptance, deadline, digest, duty, last, leaves, memberBinding, own, scope, validBrief, when, workReason } from './rules.mjs';

export const outstandingSend = d => ['sending', 'accepted', 'uncertain'].includes(d.stage);
const counted = d => !['retry','failed'].includes(d.stage);
const records = state => Object.values(state.system?.dispatches ?? {});
export const issueKey = (state, env, issue) => digest([scope(state, env), issue.itemId, issue.target, issue.reason, issue.fact]);

// A confirmed task with an unresolved user question, external dependency or explicit
// future deadline has an exit. Do not manufacture a model turn to check progress.
function stalls(state, env, rows, entries) {
  const work = Object.values(state.items).filter(i => !i.closedAt && i.taskVersion === env.task.version &&
    !currentAcceptance(state.items, i));
  if (!work.length || Object.values(state.help ?? {}).some(h => h.status === 'pending') ||
      Object.values(state.requests ?? {}).some(r => r.status === 'open' && (r.needsUser || r.to.some(m => m.startsWith('x-')))) ||
      work.some(i => i.children?.some(c => !c.finishedAt) || i.blockers?.some(b => !b.resolvedAt && b.on === 'user') ||
        i.reviewers.includes('user') && last(i)?.status === 'submitted')) return;
  const waits = Object.entries(state.system.waits ?? {}).filter(([,w]) => w.waiting && current(w.scope,state,env)).map(([id]) => id);
  const missing = work.filter(i => {
    const who = last(i)?.status === 'submitted' ? i.reviewers : [i.owner];
    return who.length && who.every(id => waits.includes(id) || entries.some(e => e.itemId === i.id &&
      e.target === id && ['blocked','finished','started','budget','rework-limit'].includes(e.reason)));
  });
  if (missing.length !== work.length) return;
  const hasExit = expr => {
    if (expr.all) return expr.all.every(hasExit);
    if (expr.any) return expr.any.some(hasExit);
    if (when(expr,state,env)) return true;
    if (expr.response || expr.receipt) return !waits.includes((expr.response ?? expr.receipt).member);
    return !!(expr.due || expr.silentSince);
  };
  if (rows.some((row,i) => entries[i].reason === 'condition' && hasExit(row.when))) return;
  const first = missing[0];
  return { reason:'stalled', itemId:first.id, target:state.leader,
    fact:{ duty:duty(first), blocked:missing.map(i => i.id).sort(), dependencies:[] } };
}

export function livePlan(state, env) {
  const p = state.system?.plan;
  return current(p?.scope, state, env) && ['active','pending'].includes(p.status) ? p : undefined;
}

export function executable(state, env) {
  return env.task?.enabled !== false && env.task?.status === 'confirmed' && env.execution?.state === 'ready'
    && env.task.version > 0 && agents.includes(state.leader);
}

// Expiry of one branch of an OR does not invalidate an independent exit.
function expired(expr, state, env) {
  if (expr.all) return expr.all.some(x => expired(x,state,env));
  if (expr.any) return expr.any.every(x => expired(x,state,env));
  if (expr.receipt) {
    const { cardId, rev } = expr.receipt;
    const b = own(state.briefs,cardId);
    if (b) return !validBrief(b,state,env) || b.rev !== rev;
    return !env.group?.cards?.some(c => c.id === cardId && (c.ledgerRev ?? c.seq) === rev && c.epoch === env.group.contextEpoch &&
      !['expired','cancelled','failed','rejected'].includes(c.status));
  }
  if (expr.response) {
    const r = own(state.requests,expr.response.requestId);
    return !r || r.version !== expr.response.version || r.status === 'closed' && !when(expr,state,env);
  }
  return false;
}

export function waitingReason(state, env, row) {
  const item = state.items[row.itemId];
  if (!item || row.duty !== duty(item)) return 'changed';
  if (expired(row.when,state,env)) return 'expired';
  if (!when(row.when, state, env)) return 'condition';
  return workReason(row, state, env);
}

export function quotaReason(state, env, target, policy, rule, consumed) {
  if (Object.keys(state.system?.limits?.[target] ?? {}).length) return 'quota-empty';
  const m = env.roster?.find(r => r.id === target);
  const level = m?.quota?.level;
  if (level === 'empty') return 'quota-empty';
  if (level === 'low' && !policy?.whenLow?.includes(rule)) return 'quota-low';
  if (!level && consumed >= (own(policy?.whenUnknown, rule) ?? 0)) return 'quota-unknown';
  return '';
}

export function evidence(state, row) {
  const item = state.items[row.itemId];
  return { itemId: row.itemId, duty: row.duty,
    ...(last(item) ? { delivery: last(item).id, verdict: last(item).status } : {}),
    dependencies: (item?.dependsOn ?? []).map(id => [id, last(state.items[id])?.id ?? null, duty(state.items[id])]) };
}

// Stable across display edits and plan revisions. A new delivery, not a new name,
// is what allows the same review or rework to run again.
function identity(plan, row, fact) {
  return digest([plan.scope.sessionId, plan.scope.teamId, plan.scope.taskVersion,
    row.op, row.op === 'review' ? 'assigned-reviewer' : row.target, row.itemId, row.duty, row.op === 'resume' ? row.waitId :
    row.fire === 'perDelivery' ? fact.delivery : null]);
}
export function schedule(state, env) {
  const p = livePlan(state, env);
  const sys = state.system ?? {};
  const entries = [];
  const notes = [];
  const locks = records(state).filter(outstandingSend);
  const reserved = new Set(locks.map(d => d.target));
  const spent = records(state).filter(d => counted(d) && d.scope.taskVersion === env.task?.version);
  const usage = { total: spent.length, byMember: {} };
  for (const d of spent) usage.byMember[d.target] = (usage.byMember[d.target] ?? 0) + 1;
  let next = Infinity;
  function timer(t) { if (Number.isFinite(t) && t > env.now) next = Math.min(next, t); }
  for (const m of env.roster ?? []) timer(m.quota?.until);
  for (const b of Object.values(state.briefs ?? {})) if (!b.withdrawn) timer(b.expiresAt);
  const rows = [...p?.rules ?? []];
  for (const w of Object.values(sys.personal ?? {})) {
    if (!w.active || !current(w.scope, state, env)) continue;
    if (w.op === 'remind') {
      if (w.delivered) continue;
      if (w.triggeredAt || when(w.when, state, env)) notes.push(w);
      else for (const leaf of leaves(w.when)) timer(deadline(leaf, state));
      continue;
    }
    // A personal wake must be covered by an explicit duty in the signed plan.
    const item = state.items[w.itemId];
    const grant = p?.rules.find(rule => rule.itemId === w.itemId && rule.duty === w.duty &&
      rule.target === w.target && rule.op === 'start');
    const op = item?.startedAt ? 'resume' : 'start';
    rows.push({ ...w, op, source: grant, waitId: w.id, fire: 'once' });
  }
  const issues = [];
  const ready = new Map();
  for (const planned of rows) {
    let row = planned;
    const reviewCount = planned.op === 'review' ? spent.filter(d => d.op === 'review' && d.itemId === planned.itemId).length : 0;
    if (planned.backup && quotaReason(state,env,planned.target,p.quotaPolicy[planned.target],planned.id,reviewCount)) {
      const alt = env.roster?.find(m => m.id === planned.backup);
      if (alt?.awake && alt.canReview && !quotaReason(state,env,planned.backup,p.quotaPolicy[planned.backup],planned.id,reviewCount)) {
        row = { ...planned, target:planned.backup, leaseGen:planned.backupLeaseGen, binding:planned.backupBinding };
      }
    }
    const personal = !!row.waitId;
    const rule = personal ? row.source : row;
    const fact = evidence(state, row);
    const key = p && identity(p, row, fact);
    const old = key && own(sys.dispatches, key);
    const used = spent.filter(d => (row.op === 'review' || d.target === row.target) && d.itemId === row.itemId && d.op === row.op);
    const name = row.op === 'resume' ? 'resume:' + row.itemId : rule?.id;
    const member = env.roster?.find(m => m.id === row.target);
    let reason = waitingReason(state, env, row);
    if (!reason && personal && (!rule || !when(rule.when,state,env) || expired(rule.when,state,env))) reason = 'unplanned';
    if (old && old.stage !== 'retry') reason = old.stage;
    if (!reason && old?.retryAt > env.now) { reason = 'retry'; timer(old.retryAt); }
    if (!reason && p?.status !== 'active') reason = 'authorization';
    if (!reason && !executable(state, env)) reason = 'paused';
    if (!reason && row.op === 'revise' && used.length >= rule.limit) reason = 'rework-limit';
    if (!reason && (used.length >= (row.op === 'resume' ? p.maxResumes : rule.limit) ||
        usage.total >= p.maxStarts || (usage.byMember[row.target] ?? 0) >= p.maxPerMember)) reason = 'budget';
    if (!reason && !member?.awake) reason = 'asleep';
    if (!reason && (member.busy || reserved.has(row.target) || locks.some(d => d.itemId === row.itemId && d.op === row.op))) reason = 'busy';
    if (!reason && ((state.leases?.[row.target]?.gen ?? 0) !== rule.leaseGen || rule.binding !== memberBinding(env,row.target))) reason = 'workspace';
    if (!reason && env.driverReady === false) reason = 'unavailable';
    if (!reason && row.target === 'dsh' && env.dshBudget === false) reason = 'budget';
    if (!reason) reason = quotaReason(state, env, row.target, p.quotaPolicy?.[row.target], name, used.length);
    if (reason === 'condition') for (const leaf of leaves(row.when)) timer(deadline(leaf, state));
    const status = { id: row.id, itemId: row.itemId, target: old?.target ?? row.target, op: row.op, reason: reason || 'ready', fact };
    entries.push(status);
    if (['expired','changed','rework-limit','quota-low','quota-empty','quota-unknown','asleep','budget','workspace','unavailable','failed'].includes(reason)) {
      issues.push(status);
    }
    if (reason) continue;
    if (ready.has(key)) {
      const prior = ready.get(key);
      prior.sources.push(row.id);
      if (personal) prior.personal[row.id] = row.rev;
      continue;
    }
    ready.set(key, {
      key, target: row.target, op: row.op, itemId: row.itemId, proof: fact, rule: name, sources: [row.id],
      scope: p.scope, planRev: p.rev, generation: sys.generation ?? 0, leaseGen: rule.leaseGen,
      priority: rule.priority, personal: personal ? { [row.id]: row.rev } : {},
    });
  }
  const idle = p?.status === 'active' && executable(state, env) && !locks.length && !ready.size &&
    !env.roster?.some(m => m.busy) && env.driverReady !== false;
  if (idle && !issues.length) {
    const stuck = stalls(state, env, rows, entries);
    if (stuck) issues.push(stuck);
  }
  // Exceptions have a separate one-turn allowance and cannot elect a new leader.
  if (idle && p.onStall && !spent.some(d => d.rule === '$exception') &&
      usage.total < p.maxStarts && (usage.byMember[state.leader] ?? 0) < p.maxPerMember &&
      env.roster?.some(m => m.id === state.leader && m.awake) && (state.leader !== 'dsh' || env.dshBudget !== false) &&
      memberBinding(env,state.leader) === p.leaderBinding && (state.leases?.[state.leader]?.gen ?? 0) === p.leaderLease &&
      !quotaReason(state, env, state.leader, p.quotaPolicy[state.leader], '$exception', 0)) {
    const issue = issues.find(i => ['stalled','rework-limit','expired'].includes(i.reason) &&
      !sys.decisions?.[issueKey(state,env,i)]?.closed);
    if (issue) {
      const id = issueKey(state,env,issue);
      const key = digest([id, '$exception']);
      const prior = sys.dispatches?.[key];
      if (prior?.stage === 'failed' || prior?.retryAt > env.now) {
        timer(prior.retryAt);
        return { actions: [], entries, notes, next, usage, issues };
      }
      ready.set(key, { key, target:state.leader, op:'decide', itemId:issue.itemId, proof:issue.fact,
        rule:'$exception', sources:[id], scope:p.scope, planRev:p.rev, generation:sys.generation ?? 0,
        leaseGen:state.leases?.[state.leader]?.gen ?? 0, priority:0 });
    }
  }
  const actions = [...ready.values()].sort((a, b) => b.priority - a.priority);
  return { actions, entries, notes, next, usage, issues };
}

export function eligibleBriefs(state, env, target, ticket) {
  return Object.values(state.briefs ?? {}).filter(b =>
    validBrief(b, state, env) && (!b.recipients || b.recipients.includes(target)) &&
    (b.delivery ?? 'inbox') !== 'board' && (!b.item || b.item === ticket?.itemId) &&
    (!b.purpose || b.purpose === ticket?.op));
}

export function ticketStillReady(state, env, ticket) {
  return schedule(state, env).actions.some(a => a.key === ticket.key && digest(a) === digest(ticket));
}
