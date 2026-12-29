// The rule language is data only. All evaluation is against a single host snapshot.
// Host state and the persisted author/role are authoritative, never card or message text.
import { createHash } from 'node:crypto';
import { ALL_MEMBER_IDS } from '../team/members.mjs';

export const agents = ALL_MEMBER_IDS;
export const own = (map, id) => map && Object.hasOwn(map, id) ? map[id] : undefined;
export const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
export const identifier = id => typeof id === 'string' && /^[A-Za-z][A-Za-z0-9._-]{0,63}$/u.test(id) && !Object.hasOwn(Object.prototype, id);
export const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const last = item => item?.deliveries?.at(-1);
export const check = (ok, message, code = 'invalid') => {
  if (!ok) throw Object.assign(new Error(message), { code });
};
export function fields(value, allowed) {
  check(object(value) && Object.keys(value).every(k => allowed.includes(k)), 'Expected only: ' + allowed.join(', '));
}
export function integer(value, min, max, name) {
  check(Number.isSafeInteger(value) && value >= min && value <= max, 'Invalid ' + name);
  return value;
}

export function scope(state, env) {
  return { sessionId: env.sessionId, teamId: state.teamId, contextEpoch: env.group?.contextEpoch ?? 0,
    taskVersion: env.task?.version ?? 0, leader: state.leader, leaderRev: state.leaderRev };
}
export function current(binding, state, env) {
  return !!binding && Object.entries(scope(state, env)).every(([k, v]) => binding[k] === v);
}
export function duty(item) {
  return digest([item.id, item.taskVersion, item.owner, item.reviewers, item.title, item.summary, item.dependsOn, item.assignmentRev ?? 0]);
}
export function memberBinding(env, id) {
  const m = env.group?.members?.[id];
  return digest([m?.generation ?? 0, m?.permission ?? '', m?.model ?? '']);
}
export const clear = item => !item.blockers?.some(b => !b.resolvedAt);
export const accepted = item => !!item && last(item)?.status === 'accepted' && clear(item) &&
  !item.children?.some(c => !c.finishedAt);

// Track transitive handoffs. A later delivery can make a previously accepted
// downstream result inapplicable; it cannot silently inherit the prior verdict.
export function currentAcceptance(items, item, cache = new Map()) {
  if (!accepted(item)) return false;
  if (cache.has(item.id)) return cache.get(item.id);
  cache.set(item.id, false);
  const proof = last(item).inputs;
  const valid = item.dependsOn.every(id => {
    const upstream = items[id];
    return upstream && item.taskVersion === upstream.taskVersion &&
      (!proof || proof[id] === last(upstream)?.id) && currentAcceptance(items, upstream, cache);
  });
  cache.set(item.id, valid);
  return valid;
}

function itemOf(state, env, id) {
  const item = identifier(id) && own(state.items, id);
  check(item && item.taskVersion === env.task?.version, 'Use a work item bound to the current task: ' + String(id));
  return item;
}

export function validBrief(b, state, env) {
  return b && !b.withdrawn && b.expiresAt > env.now && b.taskVersion === env.task?.version &&
    b.leaderRev === state.leaderRev && env.task?.status === 'confirmed' &&
    (!b.item || (state.items[b.item] && !state.items[b.item].closedAt && b.duty === duty(state.items[b.item])));
}

// Validate and normalize every branch, including those currently short-circuited.
export function condition(input, state, env, personal) {
  let size = 0;
  function parse(expr, depth) {
    check(++size <= 48 && depth <= 6 && object(expr) && Object.keys(expr).length === 1, 'Invalid or too complex condition.');
    const [[op, v]] = Object.entries(expr);
    if (op === 'all' || op === 'any') {
      check(Array.isArray(v) && v.length && v.length <= 16, 'Use a non-empty condition group.');
      return { [op]: v.map(x => parse(x, depth + 1)) };
    }
    if (['submitted','accepted','changesRequested','unblocked','open'].includes(op)) {
      itemOf(state, env, v);
      check(!personal || op !== 'open', 'A personal wake needs an observable event.');
    } else if (op === 'available') {
      check(agents.includes(v) && !personal, 'Availability is a plan constraint only.');
    } else if (op === 'due') {
      integer(v, 1, Number.MAX_SAFE_INTEGER, 'absolute deadline in ms');
    } else if (op === 'silentSince') {
      fields(v, ['itemId','ms']);
      itemOf(state, env, v.itemId);
      integer(v.ms, 1000, 365 * 86400000, 'silence interval');
    } else if (op === 'milestone') {
      fields(v, ['itemId','key']);
      const item = itemOf(state, env, v.itemId);
      check(identifier(v.key) && item.milestones?.includes(v.key), 'Declare the milestone on the work item first.');
    } else if (op === 'response') {
      fields(v, ['requestId','version','member','state']);
      const r = own(state.requests, v.requestId);
      check(r && r.version === v.version && r.to.includes(v.member) && !r.proposedTo &&
        ['done','blocked','changes_requested','acknowledged'].includes(v.state), 'Use a current routed request, member and response.');
      check(!personal || (r.from === personal && v.member !== personal), 'Only wait on a reply to your request.', 'forbidden');
    } else if (op === 'receipt') {
      fields(v, ['cardId','rev','member','state']);
      const b = own(state.briefs, v.cardId);
      const c = env.group?.cards?.find(c => c.id === v.cardId && c.epoch === env.group.contextEpoch);
      const valid = b ? validBrief(b, state, env) && b.receipt === 'each' && b.rev === v.rev && b.recipients.includes(v.member)
        : c?.kind === 'ui_card' ? c.ledgerRev && c.ledgerRev === v.rev && v.member === 'user' && v.state === 'completed'
        : c && !['cli_approval','task_delegation'].includes(c.kind) && c.seq === v.rev && Object.hasOwn(c.deliveries, v.member);
      check(valid && ['acknowledged','completed'].includes(v.state), 'Invalid card receipt or revision.');
      check(!personal || (c?.from === personal && v.member !== personal), 'Only wait on receipts for cards you sent.', 'forbidden');
    } else check(false, 'Unknown condition: ' + op);
    return { [op]: v };
  }
  return parse(input, 0);
}

export function leaves(expr) {
  return expr.all || expr.any ? (expr.all ?? expr.any).flatMap(leaves) : [expr];
}

export function when(expr, state, env) {
  if (expr.all) return expr.all.every(x => when(x, state, env));
  if (expr.any) return expr.any.some(x => when(x, state, env));
  const [[op, v]] = Object.entries(expr);
  if (op === 'available') return !!env.roster?.some(m => m.id === v && m.awake && !m.busy);
  if (op === 'due' || op === 'silentSince') return deadline(expr, state) <= env.now;
  if (op === 'response') {
    const r = own(state.requests, v.requestId);
    return !!r && !r.proposedTo && r.version === v.version && r.recipients[v.member]?.state === v.state &&
      r.recipients[v.member]?.version === v.version;
  }
  if (op === 'receipt') {
    const b = own(state.briefs, v.cardId);
    const c = env.group?.cards?.find(c => c.id === v.cardId && c.epoch === env.group.contextEpoch);
    const status = b ? validBrief(b, state, env) && b.rev === v.rev && b.receipts?.[v.member]?.status
      : c && (c.ledgerRev ?? c.seq) === v.rev && c.receipts?.[v.member]?.status;
    return status === v.state || (status === 'completed' && v.state === 'acknowledged');
  }
  const row = own(state.items, v?.itemId ?? v);
  if (!row || row.taskVersion !== env.task?.version) return false;
  const d = last(row);
  switch (op) {
    case 'submitted': return d?.status === 'submitted';
    case 'accepted': return currentAcceptance(state.items, row);
    case 'changesRequested': return d?.status === 'changes_requested';
    case 'unblocked': return !!row.blockers.length && clear(row);
    case 'open': return !row.closedAt;
    case 'milestone': return !!own(row.reached, v.key);
    default: return false;
  }
}

export function deadline(expr, state) {
  if (expr.due) return expr.due;
  const s = expr.silentSince;
  const item = s && own(state.items, s.itemId);
  return item && !item.closedAt ? (item.progress.at(-1)?.at ?? (item.startedAt || item.createdAt)) + s.ms : Infinity;
}

export function instructions(action, state, env) {
  const op = ['start','review','revise','decide'].find(k => Object.hasOwn(action ?? {}, k));
  const target = action?.target;
  check(op && agents.includes(target), 'Action must be start, review, revise or decide with one target.');
  fields(action, [op, 'target']);
  const item = itemOf(state, env, action[op]);
  check(!item.closedAt && agents.includes(item.owner), 'Work must be open and owned by a built-in member.');
  if (op === 'review') check(item.reviewers.includes(target) && target !== item.owner, 'Assign an independent reviewer.');
  else if (op === 'decide') check(target === state.leader, 'Only the Leader can coordinate.');
  else check(target === item.owner, 'Work belongs to another member.');
  return { op, itemId: item.id, target };
}

// The authority check is separate from the trigger. Even an "any" condition cannot
// start work with an unaccepted prerequisite or revive a superseded handoff.
export function workReason(row, state, env) {
  const item = own(state.items, row.itemId);
  if (!item || item.taskVersion !== env.task?.version || item.closedAt || duty(item) !== row.duty) return 'changed';
  const d = last(item);
  if (row.op === 'decide') return row.target !== state.leader ? 'changed' : '';
  if (row.op === 'review') {
    if (row.target === item.owner || d?.by === row.target || !item.reviewers.includes(row.target)) return 'changed';
    if (d?.status !== 'submitted') return 'delivery';
  } else {
    if (item.owner !== row.target) return 'changed';
    if (row.op === 'start' && (item.startedAt || d && d.status !== 'superseded')) return 'started';
    if (row.op === 'revise' && d?.status !== 'changes_requested') return 'verdict';
    if (row.op === 'resume' && (!item.startedAt || d && d.status !== 'superseded')) return 'inactive';
  }
  if (!clear(item) || item.children?.some(c => !c.finishedAt)) return 'blocked';
  if (item.dependsOn.some(id => state.items[id]?.taskVersion !== env.task.version || !currentAcceptance(state.items, state.items[id]))) return 'dependency';
  if (item.inputs && item.dependsOn.some(id => item.inputs[id] !== last(state.items[id])?.id)) return 'changed';
  return '';
}
