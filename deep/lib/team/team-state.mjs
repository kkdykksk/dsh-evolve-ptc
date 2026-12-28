// Team progress for Deep Group: pure state, record folding and views (2.9.0).
//
// One team per main Deep PTC conversation. Its records live in that conversation's session log
// (plugin event TEAM_EVENT), so progress sharing needs neither Git, a commit nor a network. The team
// id is random and separate from the session id, member sessions and worktrees.
//
// Every accepted operation becomes one record carrying its server sequence number, the actor the
// server derived from the caller's credential, the op id (for retry de-duplication) and the
// already-validated mutation. Folding never re-validates: team-ops.mjs plans, this module applies.

export const TEAM_KEY = 'deepPtcTeam';
import { activeBriefs, sourceOf } from './coordination.mjs';
import { applySystem } from '../group-system/commands.mjs';
import { currentAcceptance } from '../group-system/rules.mjs';
export const TEAM_EVENT = 'plugin:dsh-deep-ptc-mode/team';

export const MEMBER_KINDS = Object.freeze(['user', 'dsh', 'cli', 'external']);
export const SCOPES = Object.freeze(['read', 'report', 'request', 'review', 'plan']);
export const REQUEST_KINDS = Object.freeze(['handoff', 'question', 'interface_change', 'review', 'bug', 'decision']);
// Receipt ladder of one request for one recipient. Each later state implies the earlier ones.
//   saved: the platform persisted it · received: the recipient's own client fetched it
//   acknowledged: the recipient signed for it · done: the recipient reports it carried it out
// changes_requested / blocked are answers at the acknowledged level.
export const RECEIPTS = Object.freeze(['saved', 'received', 'acknowledged', 'changes_requested', 'blocked', 'done']);
export const VERDICTS = Object.freeze(['pass', 'fail', 'changes']);
export const MERGE_STATES = Object.freeze(['unknown', 'merged', 'equivalent', 'not_merged', 'error']);

export const MAX_EVENTS = 600;
const MAX_OP_IDS = 2000;
const MAX_PROGRESS = 30;
const MAX_REPLIES = 40;

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function blankTeam() {
  return {
    v: 1,
    teamId: '',
    leader: '', leaderRev: 0, briefs: {},
    seq: 0,
    members: {},
    items: {},
    requests: {},
    repos: {},
    leases: {},
    counters: { item: 0, request: 0, delivery: 0, blocker: 0, review: 0 },
    opIds: [],
    events: [],
  };
}

export function parseTeam(value) {
  if (!isRecord(value) || value.v !== 1 || !isRecord(value.items) || !Array.isArray(value.events)) {
    throw new Error('Invalid Deep Group team state');
  }
  return value;
}

const put = (map, id, value) => ({ ...map, [id]: value });

/** Fold one TEAM_EVENT record. Records are plans already accepted by team-ops. */
export function foldTeam(previous, event) {
  const state = isRecord(previous) && previous.v === 1 ? previous : blankTeam();
  if (event?.type !== TEAM_EVENT || !isRecord(event.data) || event.data.v !== 1) return state;
  const record = event.data;
  if (!Number.isSafeInteger(record.seq) || record.seq !== state.seq + 1) return state;
  if (record.opId && state.opIds.some(([id]) => id === record.opId)) return state;

  let next = { ...state, seq: record.seq };
  for (const change of Array.isArray(record.changes) ? record.changes : []) next = applyChange(next, change);
  if (record.opId) next.opIds = [...next.opIds, [record.opId, record.seq, record.result ?? {}]].slice(-MAX_OP_IDS);
  if (record.note !== false) {
    next.events = [...next.events, {
      seq: record.seq,
      at: record.at,
      actor: record.actor,
      source: sourceOf(record.actor),
      op: record.op,
      ...(record.itemId ? { itemId: record.itemId } : {}),
      ...(record.requestId ? { requestId: record.requestId } : {}),
      text: typeof record.text === 'string' ? record.text.slice(0, 300) : '',
    }].slice(-MAX_EVENTS);
  }
  if (record.actor && next.members[record.actor]) {
    next.members = put(next.members, record.actor, { ...next.members[record.actor], lastOpAt: record.at });
  }
  return next;
}

// A change is one of: set a whole member/item/request/repo/lease (or delete it), bump counters,
// or set the team id. Plans build complete objects, so the fold stays a plain replacement.
function applyChange(state, change) {
  if (!isRecord(change)) return state;
  switch (change.set) {
    case 'system': return applySystem(state, change);
    case 'leader': return { ...state, leader: change.id, leaderRev: (state.leaderRev ?? 0) + 1, briefs: {}, help: {} };
    case 'help': return { ...state, help: put(state.help ?? {}, change.id, change.value) };
    case 'brief': {
      const current = Object.entries(state.briefs ?? {}).filter(([, b]) => !b.withdrawn &&
        b.expiresAt > change.value.createdAt && b.taskVersion === change.value.taskVersion);
      return { ...state, briefs: put(Object.fromEntries(current), change.id, change.value) };
    }
    case 'team': return { ...state, teamId: String(change.teamId ?? state.teamId) };
    case 'counters': return { ...state, counters: { ...state.counters, ...change.counters } };
    case 'member': return { ...state, members: change.value ? put(state.members, change.id, change.value) : omit(state.members, change.id) };
    case 'item': return { ...state, items: change.value ? put(state.items, change.id, change.value) : omit(state.items, change.id) };
    case 'request': return { ...state, requests: change.value ? put(state.requests, change.id, change.value) : omit(state.requests, change.id) };
    case 'repo': return { ...state, repos: change.value ? put(state.repos, change.id, change.value) : omit(state.repos, change.id) };
    case 'lease': return { ...state, leases: change.value ? put(state.leases, change.id, change.value) : omit(state.leases, change.id) };
    default: return state;
  }
}

function omit(map, id) {
  const next = { ...map };
  delete next[id];
  return next;
}

/** Result stored for an op id, so a retried op answers exactly as the first one did. */
export function priorResult(state, opId) {
  if (!opId) return undefined;
  const hit = state.opIds.find(([id]) => id === opId);
  return hit ? { seq: hit[1], ...hit[2] } : undefined;
}

// ---------------------------------------------------------------------------------------------------
// Derived facts, all computed from records (never from silence).
// ---------------------------------------------------------------------------------------------------

export const latestDelivery = item => (item?.deliveries ?? []).at(-1);

/** One line of where an item stands. Each fact keeps its own field; this only summarises them. */
export function phaseOf(item) {
  if (!item) return 'unknown';
  if (item.closedAt) return 'closed';
  const delivery = latestDelivery(item);
  if (delivery?.status === 'accepted') return item.merge?.state === 'merged' && item.merge.deliveryId === delivery.id ? 'accepted_merged' : 'accepted';
  if (delivery?.status === 'submitted') return 'delivered';
  if (delivery?.status === 'changes_requested') return 'changes_requested';
  if (openBlockers(item).length) return 'blocked';
  if (item.startedAt) return 'active';
  if (item.claim) return 'claimed';
  return 'unclaimed';
}

export const openBlockers = item => (item?.blockers ?? []).filter(b => !b.resolvedAt);

export function openRequestsFor(state, member) {
  return Object.values(state.requests ?? {}).filter(r => r.status === 'open' && r.recipients?.[member]
    && ['saved', 'received'].includes(r.recipients[member].state));
}

export function needsUser(state) {
  return Object.values(state.requests ?? {}).filter(r => r.status === 'open' && (r.needsUser || r.to?.includes('user'))
    && !['done', 'acknowledged'].includes(r.recipients?.user?.state));
}

export function involves(state, item, member) {
  if (!member) return false;
  if (item.owner === member || item.reviewers?.includes(member) || item.createdBy === member) return true;
  return Object.values(state.requests ?? {}).some(r => r.itemId === item.id && r.status === 'open' && (r.from === member || r.to?.includes(member)));
}

/**
 * The shared view. `viewer.private` (only the user's own browser) keeps local paths; every other
 * viewer gets labels only, so absolute paths, repository locations and credentials never leave.
 */
export function teamView(state, { viewer = 'user', private: own = false, presence = {}, execution, task, now = Date.now() } = {}) {
  const current = isRecord(state) && state.v === 1 ? state : blankTeam();
  const members = Object.values(current.members).map(member => ({
    id: member.id,
    label: member.label,
    kind: member.kind,
    scopes: member.scopes,
    revoked: Boolean(member.pairing?.revokedAt),
    paired: Boolean(member.pairing),
    lastOpAt: member.lastOpAt ?? 0,
    lastSeenAt: presence[member.id]?.lastSeenAt ?? 0,
    online: presence[member.id]?.online === true,
    ...(current.leases[member.id] ? { lease: leaseView(current.leases[member.id], current, own) } : {}),
  }));
  const accepted = new Map();
  const items = Object.values(current.items).map(item => ({
    ...item,
    ...(item.inputs && item.dependsOn.some(id => item.inputs[id] !== latestDelivery(current.items[id])?.id ||
      !currentAcceptance(current.items,current.items[id],accepted)) ? { staleInputs:true } : {}),
    phase: phaseOf(item),
    blockedOn: openBlockers(item).map(b => b.on),
    deliveries: (item.deliveries ?? []).map(d => deliveryView(d, own)),
    progress: (item.progress ?? []).slice(-MAX_PROGRESS),
    latest: (item.progress ?? []).findLast(p => p.done || p.next || p.needs?.length || p.text),
  }));
  const blockers = items.reduce((n, item) => n + item.blockedOn.length, 0);
  const pendingUser = needsUser(current);
  return {
    v: 1,
    teamId: current.teamId,
    ...(current.sessionId ? { sessionId:current.sessionId } : {}),
    seq: current.seq,
    viewer,
    leader: current.leader ?? '', leaderRev: current.leaderRev ?? 0,
    briefs: activeBriefs(current, task, now).filter(b => own || current.leader === viewer || !b.recipients || b.recipients.includes(viewer)),
    help: (own || current.leader === viewer) && task?.status === 'confirmed'
      ? Object.values(current.help ?? {}).filter(h => h.taskVersion === task.version) : [],
    task: task ?? null,
    execution: execution ?? null,
    counts: {
      items: items.filter(i => !i.closedAt).length,
      blockers,
      pendingUser: pendingUser.length + (own && task?.status === 'confirmed' ? Object.values(current.help ?? {}).filter(h => h.status === 'pending' && h.taskVersion === task.version).length : 0),
      awaitingReview: items.filter(i => i.phase === 'delivered').length,
    },
    members,
    items,
    requests: Object.values(current.requests).filter(r => own || current.leader === viewer || r.from === viewer || r.to.includes(viewer))
      .map(r => ({ ...r, replies: (r.replies ?? []).slice(-MAX_REPLIES) })),
    repos: Object.values(current.repos).map(repo => ({ id: repo.id, label: repo.label, roots: repo.roots, ...(own ? { path: repo.path } : {}) })),
    events: current.events.filter(e => own || current.leader === viewer ||
      (!e.requestId && !e.op.startsWith('brief.') && !e.op.startsWith('help.'))).slice(-60),
  };
}

function leaseView(lease, state, own) {
  return {
    repoId: lease.repoId,
    branch: lease.branch,
    head: lease.head,
    label: lease.label,
    at: lease.at,
    gen: lease.gen,
    ...(own ? { path: lease.path } : {}),
  };
}

function deliveryView(delivery, own) {
  if (!delivery.git || own) return delivery;
  const { worktree, ...git } = delivery.git;
  return { ...delivery, git };
}

/** Items, requests and events after `since`, or a reset when the log no longer reaches back. */
export function changesSince(state, since) {
  const current = isRecord(state) && state.v === 1 ? state : blankTeam();
  const from = Number.isSafeInteger(since) && since >= 0 ? since : -1;
  const oldest = current.events[0]?.seq ?? current.seq + 1;
  if (from < 0 || from > current.seq || (from < oldest - 1 && from < current.seq)) {
    return { reset: true, cursor: current.seq };
  }
  const events = current.events.filter(e => e.seq > from);
  const itemIds = new Set(events.map(e => e.itemId).filter(Boolean));
  const requestIds = new Set(events.map(e => e.requestId).filter(Boolean));
  return {
    reset: false,
    cursor: current.seq,
    events,
    items: [...itemIds].map(id => current.items[id]).filter(Boolean).map(item => ({ ...item, phase: phaseOf(item) })),
    requests: [...requestIds].map(id => current.requests[id]).filter(Boolean),
  };
}
