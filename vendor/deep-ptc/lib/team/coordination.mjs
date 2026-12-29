// Shared by the web panel, DSH and both kinds of MCP client. Authority comes from
// a credential and the latest session projection, never from text in a message.
import { currentAcceptance, validBrief } from '../group-system/rules.mjs';
import { ALL_MEMBER_IDS } from './members.mjs';
export const sourceOf = id => id === 'user' ? { kind: 'user', id } : { kind: 'agent', id };
const compact = value => typeof value === 'string' ? value.trim().slice(0, 240) : '';
const score = n => Number.isInteger(n) && n >= 1 && n <= 5 ? n : undefined;

export function profilesFor(rows, state) {
  const result = {};
  for (const row of Array.isArray(rows) ? rows.slice(0, 80) : []) {
    const id = row?.member;
    if (!ALL_MEMBER_IDS.includes(id) &&
        !(typeof id === 'string' && /^x-[a-z0-9-]+$/.test(id) && state.members[id]?.pairing && !state.members[id].pairing.revokedAt)) continue;
    const skills = {};
    for (const skill of Array.isArray(row.skills) ? row.skills.slice(0, 10) : []) {
      const name = compact(skill?.name).slice(0, 32);
      if (name && name !== '__proto__' && score(skill.score)) skills[name] = skill.score;
    }
    result[id] = { score: score(row.score) ?? null, skills, note: compact(row.note),
      cost: ['low','medium','high'].includes(row.cost) ? row.cost : 'unknown' };
  }
  return result;
}

export function activeBriefs(state, task, now) {
  if (!state.leader || task?.status !== 'confirmed') return [];
  return Object.values(state.briefs ?? {}).filter(b => validBrief(b, state, { task, now }));
}

export function workGate(execution, task) {
  if (execution && execution.state !== 'ready') return execution.reason || execution.state;
  if (task && task.enabled !== false && task.status !== 'confirmed') return 'task_' + task.status;
  return '';
}

export function outstanding(state, version) {
  return Object.values(state.items).filter(i => !i.closedAt && i.taskVersion === version &&
    (!currentAcceptance(state.items, i) || i.blockers.some(b => !b.resolvedAt) ||
      i.children?.some(child => !child.finishedAt)));
}

// Discussion, requests for help and reporting facts stay open during a hold.
const ADVANCE = new Set(['start','deliver','item.close','brief.publish','review','child.open','child.finish']);
export function writeBarrier(state, actor, input, { execution, task }) {
  if (!ADVANCE.has(input.op) && input.op !== 'help.ask' && !(input.op === 'help.decide' && input.allow)) return;
  const reason = workGate(execution, task);
  if (reason) return { code: 'blocked', message: 'Deep Assignment Block: ' + reason + '. Read overview before continuing.' };
  const item = state.items[input.itemId];
  if (item && input.expectRev !== undefined && input.expectRev !== item.rev) return; // itemFor reports the current revision
  if (item?.taskVersion && task && item.taskVersion !== task.version) {
    return { code: 'conflict', message: 'Task changed. Ask the planner to rebind this work item to the confirmed task.' };
  }
  if (input.op === 'start' || input.op === 'deliver' || input.op === 'review') {
    const waiting = (item?.dependsOn ?? []).filter(id => {
      const upstream = state.items[id];
      return !upstream || (upstream.taskVersion && task && upstream.taskVersion !== task.version)
        || !currentAcceptance(state.items, upstream)
        || (item.inputs && item.inputs[id] !== upstream.deliveries.at(-1)?.id);
    });
    if (waiting.length || (state.leader && item?.blockers?.some(row => !row.resolvedAt))) {
      return { code: 'blocked', message: 'Resolve blockers and obtain upstream acceptance first.', waiting };
    }
  }
}

export function overview(view, domain, minimum) {
  const rows = view.items.filter(item => !item.closedAt);
  const byId = new Map(view.items.map(i => [i.id, i]));
  const workload = {};
  const work = rows.map(item => {
    if (!['accepted','accepted_merged'].includes(item.phase)) workload[item.owner] = (workload[item.owner] ?? 0) + 1;
    return { id: item.id, rev: item.rev, title: item.title, owner: item.owner, reviewers: item.reviewers,
      phase: item.phase, taskVersion: item.taskVersion, blockedOn: item.blockedOn, latest: item.latest, children: item.children ?? [],
      waitingFor: item.dependsOn.filter(id => byId.get(id)?.deliveries.at(-1)?.status !== 'accepted' || byId.get(id)?.staleInputs),
      delivery: item.deliveries.at(-1)?.id, needsRebind: Boolean(item.staleInputs || item.taskVersion && item.taskVersion !== view.task?.version) };
  });
  const lead = view.viewer === view.leader;
  const blocked = workGate(view.execution, view.task);
  const next = blocked ? (view.execution?.state === 'ready' && lead ? 'propose_task' : 'wait_or_report')
    : work.some(w => w.phase === 'delivered' && !w.needsRebind && w.reviewers.includes(view.viewer)) ? 'review'
    : work.some(w => w.owner === view.viewer && !w.needsRebind && !w.waitingFor.length && !w.blockedOn.length &&
      ['unclaimed','claimed','changes_requested','active'].includes(w.phase)) ? 'work'
    : lead ? (work.length ? 'coordinate' : 'plan') : 'check_inbox';
  const field = compact(domain);
  const costs = { low: 0, medium: 1, high: 2, unknown: 3 };
  const candidates = lead && view.ratings ? (view.roster ?? []).filter(m => m.eligible && m.awake && m.quota?.level !== 'empty').map(({ id, quota, busy }) => {
    const profile = view.ratings[id];
    const specific = profile && Object.hasOwn(profile.skills ?? {}, field);
    return { id, score: (specific ? profile.skills[field] : profile?.score) ?? null, cost: profile?.cost ?? 'unknown',
      busy, capacity: quota?.level ?? 'unknown',
      basis: specific ? 'domain' : profile?.score ? 'overall' : 'unrated', load: workload[id] ?? 0 };
  }).sort((a,b) => (b.score ?? 0) - (a.score ?? 0) || a.load - b.load) : undefined;
  const required = score(minimum);
  const qualified = candidates?.filter(c => (!c.busy || c.id === view.leader) && c.score >= required && c.capacity !== 'low') ?? [];
  const preferred = required && qualified.sort((a,b) => Number(a.capacity === 'unknown') - Number(b.capacity === 'unknown') ||
    Number(b.id === view.leader) - Number(a.id === view.leader) || costs[a.cost] - costs[b.cost] || a.load - b.load)[0];
  return { source: { kind: 'system', id: 'deep-group' }, viewer: view.viewer, seq: view.seq, next,
    leader: view.leader, leaderRev: view.leaderRev, task: view.task, execution: view.execution,
    roster: view.roster, help: view.help, ...(preferred && !blocked ? { suggestion: { mode: preferred.id === view.leader ? 'solo' : 'one', member: preferred.id } } : {}),
    blocked: blocked || null, work, workload, briefs: view.briefs, ...(candidates ? { candidates } : {}),
    ...(view.ratings ? { ratings: view.ratings, decision: view.decision } : {}),
    ...(view.system ? { system: view.system } : {}),
    inbox: view.requests.filter(r => r.status === 'open' && r.to.includes(view.viewer)),
    replies: view.requests.filter(r => r.from === view.viewer && r.replies.length).slice(-12)
      .map(r => ({ requestId: r.id, title: r.title, replies: r.replies.slice(-4) })),
    members: view.members.map(({ id, label, online, revoked }) => ({ id, label, online, revoked })) };
}
