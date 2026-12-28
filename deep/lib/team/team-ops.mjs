// Team operations: validate one request against the current team state and plan its record.
//
// planOp is pure. The caller (team-service) derives `actor` from the credential, serialises ops per
// team, persists the planned record, and only then answers. Errors carry a stable `code`:
//   invalid · forbidden · not_found · conflict (stale expectRev; carries the latest object)
//   stale_delivery · closed
// A retried op id returns the first answer (`duplicate: true`) and writes nothing.

import { MEMBER_KINDS, RECEIPTS, REQUEST_KINDS, SCOPES, VERDICTS, latestDelivery, openBlockers, priorResult } from './team-state.mjs';
import { activeBriefs, sourceOf, writeBarrier } from './coordination.mjs';
import { agents, currentAcceptance, duty, identifier, scope } from '../group-system/rules.mjs';
import { outstandingSend } from '../group-system/schedule.mjs';

export const BUILTIN_MEMBERS = Object.freeze({
  user: { label: 'User', kind: 'user' },
  dsh: { label: 'Deep PTC (DSH)', kind: 'dsh' },
  codex: { label: 'Codex', kind: 'cli' },
  claude: { label: 'Claude Code', kind: 'cli' },
  antigravity: { label: 'Antigravity', kind: 'cli' },
});
export const DEFAULT_SCOPES = Object.freeze(['read', 'report', 'request', 'review']);
const ALL_SCOPES = SCOPES;

export const READ_OPS = Object.freeze(['list', 'changes', 'get', 'overview', 'project.read']);
export const WRITE_OPS = Object.freeze([
  'leader.set', 'brief.publish', 'brief.withdraw',
  'child.open', 'child.finish',
  'help.ask', 'help.decide',
  'item.create', 'item.update', 'item.close', 'claim', 'start', 'progress', 'block', 'unblock',
  'deliver', 'review', 'merge.record', 'trial.record',
  'request', 'request.update', 'respond', 'request.close', 'receipt',
  'member.add', 'member.revoke', 'member.repair', 'repo.add', 'lease.set', 'lease.clear', 'init',
]);
// Ops only the user (browser or command) may perform.
const USER_ONLY = new Set(['leader.set', 'help.decide', 'member.add', 'member.revoke', 'member.repair', 'repo.add']);

const MAX_TITLE = 160;
const MAX_TEXT = 1200;
const MAX_LIST = 12;

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const fail = (code, message, extra = {}) => ({ error: { code, message, ...extra } });

// Shared text never carries local absolute paths: keep the last segment only.
const ABSOLUTE = /(?:[A-Za-z]:[\\/]|\\\\|(?<![\w.~-])\/(?:Users|home|mnt|var|tmp|private|opt|srv|root|Volumes)\/)[^\s"'`<>|]*/gu;
export function redactPaths(text) {
  return String(text ?? '').replace(ABSOLUTE, match => {
    const parts = match.split(/[\\/]+/u).filter(Boolean);
    return `…/${parts.at(-1) ?? ''}`;
  });
}
const text = (value, max = MAX_TEXT) => redactPaths(typeof value === 'string' ? value.trim() : '').slice(0, max);
const list = (value, max = MAX_LIST, each = 300) => (Array.isArray(value) ? value : [])
  .map(entry => text(typeof entry === 'string' ? entry : JSON.stringify(entry ?? ''), each)).filter(Boolean).slice(0, max);
const idOf = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/u.test(value) ? value : '';

/** Members known to the team, plus built-in ids that need no pairing. */
function knows(state, id) {
  return typeof id === 'string' && (Object.hasOwn(state.members, id) && !state.members[id].pairing?.revokedAt || Object.hasOwn(BUILTIN_MEMBERS, id));
}

function can(actor, scope) {
  return actor.kind === 'user' || actor.scopes?.includes(scope);
}

/**
 * Plan one operation.
 * @param state - current folded team state.
 * @param actor - `{ id, kind, scopes }` derived by the server from the credential.
 * @param input - `{ op, opId, ...arguments }` as sent by the client.
 * @param env - `{ now, teamId?, inspected? }`; `inspected` holds Git facts gathered beforehand.
 */
export function planOp(state, actor, input, env = {}) {
  if (!isRecord(input)) return fail('invalid', 'Operation must be an object.');
  const op = input.op;
  if (!WRITE_OPS.includes(op)) return fail('invalid', `Unknown operation: ${String(op)}.`);
  if (!actor?.id || !MEMBER_KINDS.includes(actor.kind)) return fail('forbidden', 'Unknown caller.');
  if (!env.managedChild && state.items[input.itemId]?.native &&
      ['item.update','item.close','claim','start','progress','block','unblock','deliver','review','child.open','child.finish'].includes(op)) {
    return fail('forbidden','Use the managed child work controls for this item.');
  }
  if (USER_ONLY.has(op) && actor.kind !== 'user') return fail('forbidden', `Only the user can ${op}.`);
  // Do not disclose a private proposal through the stale-revision error path.
  if (input.requestId && actor.kind !== 'user' && state.leader !== actor.id) {
    const r = Object.hasOwn(state.requests,input.requestId) && state.requests[input.requestId];
    if (r && r.from !== actor.id && !r.to.includes(actor.id)) return fail('forbidden', 'Not a participant in this request.');
  }
  if (actor.kind === 'external' && !actor.scopes?.some(s => s !== 'read') && op !== 'receipt') return fail('forbidden', 'Read-only member.');
  const planner = state.leader === actor.id;
  if (state.leader && actor.kind !== 'user' && ['item.create','item.update','item.close'].includes(op)) {
    if (!planner) return fail('forbidden', 'Only the appointed leader or user plans work.');
    if (input.leaderRev !== state.leaderRev) return fail('conflict', 'Leader changed. Read overview first.');
    actor = { ...actor, scopes: [...(actor.scopes ?? []), 'plan'] };
  }
  const retry = typeof input.opId === 'string' ? input.opId.trim().slice(0, 80) : '';
  const opId = retry ? JSON.stringify([actor.id, op, retry]) : '';
  const prior = priorResult(state, opId);
  if (prior) return { duplicate: true, result: prior };
  if (actor.kind === 'external' && state.members[actor.id]?.pairing?.revokedAt) return fail('forbidden', 'This pairing was revoked.');
  const denied = writeBarrier(state, actor, input, env);
  if (denied) return { error: denied };
  if (env.roster) {
    const available = (id, field = 'eligible') => id === 'user' || env.roster.some(m => m.id === id && m.awake && m[field]);
    if (op === 'leader.set' && input.leader && !available(input.leader)) return fail('blocked', 'Wake the leader first.');
    if (['item.create','item.update'].includes(op)) {
      const owner = input.owner ?? (op === 'item.create' ? actor.id : undefined);
      if ((owner && !available(owner)) || (Array.isArray(input.reviewers) && input.reviewers.some(id => !available(id, 'canReview')))) {
        return fail('blocked', 'Wake the owner and reviewers first. / 请先唤醒负责人和复核人。');
      }
    }
    if (actor.kind !== 'user' && ['start','deliver','child.open','brief.publish','help.ask'].includes(op) && !available(actor.id)) return fail('blocked', 'Member is asleep.');
    if ((op === 'help.ask' || (op === 'help.decide' && input.allow === true)) && !available(op === 'help.ask' ? input.to : state.help?.[input.id]?.to)) {
      return fail('blocked', 'The requested helper is not awake.');
    }
  }

  const now = Number.isFinite(env.now) ? env.now : Date.now();
  const changes = [];
  const counters = { ...state.counters };
  // Built-in participants join on their first write; external members only join by pairing.
  if (!state.members[actor.id] && actor.kind !== 'external') {
    changes.push({ set: 'member', id: actor.id, value: { id: actor.id, label: BUILTIN_MEMBERS[actor.id]?.label ?? actor.id, kind: actor.kind, scopes: actor.kind === 'cli' ? [...DEFAULT_SCOPES] : [...ALL_SCOPES], joinedAt: now } });
  }
  if (!state.teamId && op !== 'init') {
    if (!env.teamId) return fail('invalid', 'The team has not been created yet.');
    changes.push({ set: 'team', teamId: env.teamId });
  }

  const planned = PLANS[op](state, actor, input, { now, counters, env });
  if (planned.error) return planned;
  if (planned.noop) return { noop: true, result: planned.result ?? {} };
  const all = [...changes, ...planned.changes];
  if (JSON.stringify(counters) !== JSON.stringify(state.counters)) all.push({ set: 'counters', counters });
  const record = {
    v: 1,
    seq: state.seq + 1,
    at: now,
    actor: actor.id,
    op,
    ...(opId ? { opId } : {}),
    ...(planned.itemId ? { itemId: planned.itemId } : {}),
    ...(planned.requestId ? { requestId: planned.requestId } : {}),
    text: planned.text ?? '',
    ...(planned.note === false ? { note: false } : {}),
    changes: all,
    result: planned.result ?? {},
  };
  return { record, result: { seq: record.seq, ...record.result } };
}

// ---------------------------------------------------------------------------------------------------

function itemFor(state, input, expect = true) {
  const id = idOf(input.itemId);
  const item = id ? state.items[id] : undefined;
  if (!item) return fail('not_found', `No work item ${String(input.itemId ?? '')}.`);
  if (expect && input.expectRev !== undefined && input.expectRev !== item.rev) {
    return fail('conflict', `Work item ${id} is at revision ${item.rev}, not ${input.expectRev}. Re-read and resubmit.`, { latest: item });
  }
  if (expect === 'required' && !Number.isSafeInteger(input.expectRev)) {
    return fail('invalid', `expectRev is required for this change (current revision ${item.rev}).`, { latest: item });
  }
  return { item };
}

function requestFor(state, input) {
  const id = idOf(input.requestId);
  const request = id ? state.requests[id] : undefined;
  if (!request) return fail('not_found', `No request ${String(input.requestId ?? '')}.`);
  if (input.expectRev !== undefined && input.expectRev !== request.rev) {
    return fail('conflict', `Request ${id} is at revision ${request.rev}, not ${input.expectRev}.`, { latest: request });
  }
  return { request };
}

const bump = (item, now, patch) => ({ ...item, ...patch, rev: item.rev + 1, updatedAt: now });
const setItem = item => ({ set: 'item', id: item.id, value: item });
const setRequest = request => ({ set: 'request', id: request.id, value: request });

function membersIn(state, values, { allowUser = true } = {}) {
  const ids = (Array.isArray(values) ? values : [values]).filter(v => v !== undefined && v !== '');
  const bad = ids.filter(id => !(allowUser && id === 'user') && !knows(state, id));
  return bad.length ? fail('invalid', `Unknown member: ${bad.join(', ')}.`) : { ids: [...new Set(ids)] };
}

const PLANS = {
  'help.ask'(state, actor, input, { now, counters, env }) {
    if (actor.id !== state.leader || actor.kind === 'user' || !can(actor, 'request')) return fail('forbidden', 'Only an appointed agent leader may request assistance.');
    if (state.leaderRev !== input.leaderRev || env.task?.status !== 'confirmed' || !env.task.version || env.task.version !== input.taskVersion) {
      return fail('conflict', 'Check the leader and task version first.');
    }
    const title = text(input.title, 160), body = text(input.body, 1600), to = input.to;
    if (!title || !body || !knows(state, to) || to === actor.id || to === 'user') return fail('invalid', 'Give an awake helper, question and reason.');
    if (Object.values(state.help ?? {}).some(h => h.to === to && h.status === 'pending' && h.taskVersion === env.task.version)) return fail('conflict', 'Approval already pending.');
    counters.help = (counters.help ?? 0) + 1;
    const id = 'H' + counters.help;
    const value = { id, from: actor.id, source: sourceOf(actor.id), to, title, body, leaderRev: input.leaderRev,
      taskVersion: input.taskVersion, status: 'pending', at: now };
    return { changes: [{ set: 'help', id, value }], text: id + ' awaiting user approval', result: { id, status: 'pending' } };
  },

  'help.decide'(state, actor, input, context) {
    const { env, now } = context;
    const h = state.help?.[input.id];
    if (typeof input.allow !== 'boolean' || h?.status !== 'pending' || h.leaderRev !== state.leaderRev ||
      h.taskVersion !== env.task?.version || state.leader !== h.from) return fail('conflict', 'Stale or invalid approval.');
    const request = input.allow ? PLANS.request(state, { id: h.from, kind: 'cli', scopes: ['request'] },
      { kind: 'question', to: h.to, title: h.title, body: h.body }, { ...context, approved: h.id }) : {};
    if (request.error) return request;
    const value = { ...h, status: input.allow ? 'approved' : 'rejected', decisionSource: sourceOf(actor.id), decidedAt: now,
      ...(request.requestId ? { requestId: request.requestId } : {}) };
    return { changes: [{ set: 'help', id: h.id, value }, ...request.changes ?? []],
      requestId: request.requestId, text: h.id + ' ' + value.status, result: { id: h.id, status: value.status, requestId: request.requestId } };
  },
  'leader.set'(state, actor, input) {
    if (input.leaderRev !== (state.leaderRev ?? 0)) return fail('conflict', 'Leader changed. Refresh the team.');
    const id = input.leader;
    if (id !== '' && !knows(state, id)) return fail('invalid', 'Select a current team member.');
    const member = state.members[id];
    if (member?.pairing && !member.scopes.includes('report')) return fail('forbidden', 'An observer cannot coordinate work.');
    if (id === (state.leader ?? '')) return { noop: true };
    return { changes: [{ set: 'leader', id }], text: id ? 'Leader: ' + id : 'Peer collaboration', result: { leader: id, leaderRev: input.leaderRev + 1 } };
  },

  'brief.publish'(state, actor, input, { now, counters, env }) {
    if (state.leader !== actor.id) return fail('forbidden', 'Only the appointed leader publishes temporary cards.');
    if (input.leaderRev !== state.leaderRev || env.task?.status !== 'confirmed' || !env.task.version || input.taskVersion !== env.task.version) {
      return fail('conflict', 'A current leader and confirmed task version are required.');
    }
    const title = text(input.title, 100), body = text(input.body, 2400), ttl = input.minutes ?? 240;
    if (!title || !body || !Number.isSafeInteger(ttl) || ttl < 1 || ttl > 10080) return fail('invalid', 'Provide title, body and 1–10080 minutes.');
    const active = activeBriefs(state, env.task, now);
    const prior = active.find(b => b.id === input.id);
    if (input.id !== undefined && (!prior || prior.rev !== input.expectRev)) return fail('conflict', 'Temporary card expired or changed.');
    if (!prior && active.length >= 20) return fail('invalid', 'Withdraw an active card first (limit 20).');
    if (!prior) counters.brief = (counters.brief ?? 0) + 1;
    const id = prior?.id ?? 'B' + counters.brief;
    const paired = Object.values(state.members).filter(m => m.kind === 'external' && m.pairing &&
      !m.pairing.revokedAt && m.scopes.includes('report')).map(m => m.id);
    const audience = input.recipients ?? prior?.recipients ??
      (!input.item && (!input.delivery || input.delivery === 'board') && input.receipt !== 'each' ? [...agents, ...paired] : agents);
    if (!Array.isArray(audience) || !audience.length || !audience.every(m => agents.includes(m) ||
      (paired.includes(m) && !input.item && (!input.delivery || input.delivery === 'board') && input.receipt !== 'each'))) {
      return fail('invalid', 'Select team members. External reporters can only view board announcements.');
    }
    const recipients = [...new Set(audience)];
    const item = input.item ?? prior?.item;
    const purpose = input.purpose ?? prior?.purpose;
    const delivery = input.delivery ?? prior?.delivery ?? (item ? 'withWork' : 'board');
    const receipt = input.receipt ?? prior?.receipt ?? 'none';
    if (!['board','inbox','withWork'].includes(delivery) || !['none','each'].includes(receipt) ||
        (purpose && !['review','start','revise','resume'].includes(purpose)) || ((delivery === 'withWork' || purpose) && !item) ||
        (item && (!state.items[item] || state.items[item].taskVersion !== input.taskVersion || state.items[item].closedAt))) {
      return fail('invalid', 'Use valid brief delivery settings and a current work item.');
    }
    const value = { id, rev: (prior?.rev ?? 0) + 1, source: sourceOf(actor.id), title, body,
      recipients, delivery, receipt, receipts: {}, ...(item ? { item, duty: duty(state.items[item]) } : {}), ...(purpose ? { purpose } : {}),
      taskVersion: input.taskVersion, leaderRev: state.leaderRev, createdAt: now, expiresAt: now + ttl * 60000 };
    return { changes: [{ set: 'brief', id, value }], text: 'Published ' + id, result: value };
  },

  'brief.withdraw'(state, actor, input) {
    if (actor.kind !== 'user' && state.leader !== actor.id) return fail('forbidden', 'Only the leader or user withdraws a card.');
    const prior = state.briefs?.[input.id];
    if (!prior || prior.withdrawn || prior.rev !== input.expectRev || state.leaderRev !== input.leaderRev) return fail('conflict', 'Temporary card changed.');
    return { changes: [{ set: 'brief', id: prior.id, value: { ...prior, withdrawn: true, rev: prior.rev + 1 } }], text: 'Withdrew ' + prior.id };
  },
  init(state, actor, input, { now }) {
    if (actor.kind !== 'user' && actor.kind !== 'dsh') return fail('forbidden', 'Only the user or DSH creates the team.');
    if (state.teamId) return { noop: true, result: { teamId: state.teamId } };
    const teamId = idOf(input.teamId);
    if (!teamId) return fail('invalid', 'teamId is required.');
    return { changes: [{ set: 'team', teamId }], text: 'team created', result: { teamId } };
  },

  'item.create'(state, actor, input, { now, counters, env }) {
    const title = text(input.title, MAX_TITLE);
    if (!title) return fail('invalid', 'A work item needs a title.');
    const owner = input.owner === undefined ? actor.id : input.owner;
    if (!can(actor, 'plan') && !(can(actor, 'report') && owner === actor.id)) {
      return fail('forbidden', 'Without the plan scope a member can only open work items it owns.');
    }
    const people = membersIn(state, [owner, ...(Array.isArray(input.reviewers) ? input.reviewers : [])]);
    if (people.error) return people;
    const dependsOn = (Array.isArray(input.dependsOn) ? input.dependsOn : []).map(idOf).filter(Boolean);
    const missing = dependsOn.filter(id => !state.items[id]);
    if (missing.length) return fail('invalid', `Unknown dependency: ${missing.join(', ')}.`);
    counters.item = (counters.item ?? 0) + 1;
    const id = `W${counters.item}`;
    const milestones = input.milestones ?? [];
    if (!Array.isArray(milestones) || milestones.length > 16 || !milestones.every(identifier)) return fail('invalid', 'Use up to 16 milestone keys.');
    const item = {
      ...(milestones.length ? { milestones: [...new Set(milestones)] } : {}),
      id, title, summary: text(input.summary), owner,
      ...(env.task?.status === 'confirmed' ? { taskVersion: env.task.version } : {}),
      reviewers: [...new Set((Array.isArray(input.reviewers) ? input.reviewers : []).filter(r => r !== owner))],
      dependsOn, createdBy: actor.id, createdAt: now, rev: 1, updatedAt: now,
      claim: null, startedAt: 0, progress: [], blockers: [], deliveries: [], merge: null, trial: null, closedAt: 0,
    };
    return { changes: [setItem(item)], itemId: id, text: `opened “${title}” for ${owner}`, result: { itemId: id, rev: 1 } };
  },

  'item.update'(state, actor, input, { now, env }) {
    if (!can(actor, 'plan')) return fail('forbidden', 'Changing a work item needs the plan scope.');
    const found = itemFor(state, input, 'required');
    if (found.error) return found;
    const { item } = found;
    const patch = {};
    if (Object.values(state.system?.dispatches ?? {}).some(d => d.itemId === item.id && outstandingSend(d))) {
      return fail('blocked', 'An active or uncertain turn still owns this assignment. Reconcile it before changing work.');
    }
    if (input.taskVersion !== undefined) {
      if (env.task?.status !== 'confirmed' || input.taskVersion !== env.task.version) return fail('conflict', 'Use the confirmed task version.');
      if (item.taskVersion !== input.taskVersion) Object.assign(patch, { taskVersion: input.taskVersion, startedAt: 0, claim: null,
        merge: null, trial: null, deliveries: item.deliveries.map(d => ({ ...d, status: 'superseded' })) });
    }
    if (input.title !== undefined) patch.title = text(input.title, MAX_TITLE) || item.title;
    if (input.summary !== undefined) patch.summary = text(input.summary);
    if (input.owner !== undefined && input.owner !== item.owner) {
      if (item.children?.some(c => !c.finishedAt)) return fail('blocked', 'The owner must finish local child work before handoff.');
      const people = membersIn(state, [input.owner]);
      if (people.error) return people;
      Object.assign(patch, { owner: input.owner, claim: null, startedAt: 0 });
      patch.reviewers = item.reviewers.filter(id => id !== input.owner);
      if (item.deliveries.length) Object.assign(patch, { merge: null, trial: null, deliveries: item.deliveries.map(d => ({ ...d, status: 'superseded' })) });
    }
    if (input.reviewers !== undefined) {
      const people = membersIn(state, input.reviewers);
      if (people.error) return people;
      patch.reviewers = people.ids.filter(r => r !== (patch.owner ?? item.owner));
    }
    if (input.dependsOn !== undefined) {
      const deps = (Array.isArray(input.dependsOn) ? input.dependsOn : []).map(idOf).filter(Boolean);
      if (deps.some(id => !state.items[id] || id === item.id)) return fail('invalid', 'Unknown dependency.');
      const seen = new Set(), queue = [...deps];
      while (queue.length) {
        const id = queue.pop();
        if (id === item.id) return fail('invalid', 'Circular dependency.');
        if (!seen.has(id)) { seen.add(id); queue.push(...(state.items[id]?.dependsOn ?? [])); }
      }
      patch.dependsOn = deps;
    }
    if (patch.owner || patch.taskVersion || patch.dependsOn || patch.reviewers || patch.summary !== undefined || patch.title || input.rebind === true) {
      patch.assignmentRev = (item.assignmentRev ?? 0) + 1;
      patch.reached = {};
      if (state.leader) {
        if (item.children?.some(c => !c.finishedAt)) return fail('blocked', 'Finish local child work before rebinding.');
        Object.assign(patch, { inputs: null, startedAt: 0, claim: null, merge: null, trial: null,
          deliveries: item.deliveries.map(d => ({ ...d, status: 'superseded' })) });
      }
    }
    const next = bump(item, now, patch);
    return { changes: [setItem(next)], itemId: item.id, text: 'updated', result: { itemId: item.id, rev: next.rev } };
  },

  'item.close'(state, actor, input, { now }) {
    if (actor.kind !== 'user' && actor.id !== (state.leader || 'dsh')) return fail('forbidden', 'Only the user or planner closes work items.');
    const found = itemFor(state, input, 'required');
    if (found.error) return found;
    if (state.leader && actor.kind !== 'user' && !currentAcceptance(state.items, found.item)) return fail('blocked', 'Obtain independent acceptance before closing.');
    const next = bump(found.item, now, { closedAt: now, closedBy: actor.id, closeNote: text(input.text, 400) });
    return { changes: [setItem(next)], itemId: next.id, text: 'closed', result: { itemId: next.id, rev: next.rev } };
  },

  claim(state, actor, input, { now }) {
    const found = itemFor(state, input, 'required');
    if (found.error) return found;
    const { item } = found;
    if (item.owner !== actor.id) return fail('forbidden', `${item.id} is owned by ${item.owner}; only its owner signs for it.`);
    if (item.claim?.by === actor.id) return { noop: true, result: { itemId: item.id, rev: item.rev } };
    const next = bump(item, now, { claim: { by: actor.id, at: now } });
    return { changes: [setItem(next)], itemId: item.id, text: 'signed for', result: { itemId: item.id, rev: next.rev } };
  },

  start(state, actor, input, { now, env }) {
    const found = itemFor(state, input, 'required');
    if (found.error) return found;
    const { item } = found;
    if (item.owner !== actor.id) return fail('forbidden', `Only ${item.owner} starts ${item.id}.`);
    if (item.closedAt) return fail('closed', 'Work item already closed.');
    if (item.startedAt) return { noop: true, result: { itemId: item.id, rev: item.rev } };
    const next = bump(item, now, { claim: item.claim ?? { by: actor.id, at: now }, startedAt: now,
      ...(item.dependsOn.length ? { inputs: Object.fromEntries(item.dependsOn.map(k => [k, latestDelivery(state.items[k])?.id])) } : {}),
      ...(env.task?.status === 'confirmed' ? { taskVersion: env.task.version } : {}) });
    return { changes: [setItem(next)], itemId: item.id, text: 'started', result: { itemId: item.id, rev: next.rev } };
  },

  // These are reports about a member's own native children. No cross-client spawn,
  // steering, pairing or additional credentials are provided by the team bridge.
  'child.open'(state, actor, input, { now, counters }) {
    const found = itemFor(state, input, 'required');
    if (found.error) return found;
    const { item } = found;
    if (item.owner !== actor.id || !item.startedAt || item.closedAt ||
      [input.parent, input.owner, input.member, input.to].some(id => id !== undefined && id !== actor.id)) {
      return fail('forbidden', 'Report native children only on your own active work item.');
    }
    const title = text(input.title, 160);
    if (!title || (item.children?.length ?? 0) >= 40) return fail('invalid', 'Provide a title, up to 40 child reports per item.');
    counters.child = (counters.child ?? 0) + 1;
    const child = { id: 'C' + counters.child, parent: actor.id, title, at: now };
    const next = bump(item, now, { children: [...item.children ?? [], child] });
    return { changes: [setItem(next)], itemId: item.id, text: title, result: { childId: child.id, rev: next.rev } };
  },

  'child.finish'(state, actor, input, { now }) {
    const found = itemFor(state, input, 'required');
    if (found.error) return found;
    const { item } = found;
    const child = item.children?.find(c => c.id === input.childId);
    if (!child || child.parent !== actor.id || item.owner !== actor.id || child.finishedAt) return fail('forbidden', 'Only the native parent can settle its child report.');
    const summary = text(input.summary, 400);
    if (!summary) return fail('invalid', 'Report the outcome, including cancellation.');
    const next = bump(item, now, { children: item.children.map(c => c === child ? { ...c, finishedAt: now, summary } : c) });
    return { changes: [setItem(next)], itemId: item.id, text: summary, result: { childId: child.id, rev: next.rev } };
  },

  progress(state, actor, input, { now }) {
    const found = itemFor(state, input, true);
    if (found.error) return found;
    const { item } = found;
    if (item.owner !== actor.id && !item.reviewers.includes(actor.id) && actor.kind !== 'user') {
      return fail('forbidden', `Only the owner or a reviewer reports progress on ${item.id}.`);
    }
    const needs = (Array.isArray(input.needs) ? input.needs : []).slice(0, 6).map(n => ({
      who: typeof n?.who === 'string' && (knows(state, n.who) || n.who === 'user') ? n.who : '',
      what: text(n?.what, 300),
    })).filter(n => n.what);
    const entry = {
      at: now,
      by: actor.id,
      source: sourceOf(actor.id),
      done: text(input.done, 600),
      next: text(input.next, 600),
      needs,
      evidence: list(input.evidence, 8),
      text: text(input.text, 600),
    };
    if (input.milestone !== undefined) {
      if (!item.milestones?.includes(input.milestone) || item.owner !== actor.id || !item.startedAt || item.closedAt) {
        return fail('forbidden', 'Only the active owner may reach a declared milestone.');
      }
      entry.milestone = input.milestone;
    }
    if (!entry.milestone && !entry.done && !entry.next && !entry.needs.length && !entry.evidence.length && !entry.text) {
      return fail('invalid', 'Progress needs at least one of done, next, needs, evidence or text.');
    }
    const last = item.progress.at(-1);
    if (last && last.by === actor.id && JSON.stringify({ ...last, at: 0 }) === JSON.stringify({ ...entry, at: 0 })) {
      return { noop: true, result: { itemId: item.id, rev: item.rev, unchanged: true } };
    }
    const next = bump(item, now, { progress: [...item.progress, entry].slice(-30),
      ...(entry.milestone ? { reached: { ...item.reached, [entry.milestone]: now } } : {}) });
    return { changes: [setItem(next)], itemId: item.id, text: entry.done || entry.next || entry.text || 'progress', result: { itemId: item.id, rev: next.rev } };
  },

  block(state, actor, input, { now, counters }) {
    const found = itemFor(state, input, 'required');
    if (found.error) return found;
    const { item } = found;
    if (item.owner !== actor.id && !item.reviewers.includes(actor.id) && actor.kind !== 'user') {
      return fail('forbidden', `Only the owner or a reviewer reports what blocks ${item.id}.`);
    }
    const on = typeof input.on === 'string' ? input.on : '';
    if (!(on === 'user' || knows(state, on) || state.items[on])) return fail('invalid', 'block.on must be a member, a work item or "user".');
    const what = text(input.what, 600);
    if (!what) return fail('invalid', 'Say what is blocking.');
    counters.blocker = (counters.blocker ?? 0) + 1;
    const blocker = { id: `B${counters.blocker}`, by: actor.id, on, what, at: now, resolvedAt: 0 };
    const next = bump(item, now, { blockers: [...item.blockers, blocker] });
    return { changes: [setItem(next)], itemId: item.id, text: `blocked on ${on}: ${what}`, result: { itemId: item.id, rev: next.rev, blockerId: blocker.id } };
  },

  unblock(state, actor, input, { now }) {
    const found = itemFor(state, input, 'required');
    if (found.error) return found;
    const { item } = found;
    const blocker = item.blockers.find(b => b.id === input.blockerId && !b.resolvedAt);
    if (!blocker) return fail('not_found', `No open blocker ${String(input.blockerId ?? '')} on ${item.id}.`);
    if (![blocker.by, blocker.on, item.owner].includes(actor.id) && actor.kind !== 'user') return fail('forbidden', 'Only the reporter, the owner or the blocking member resolves a blocker.');
    const blockers = item.blockers.map(b => b === blocker ? { ...b, resolvedAt: now, resolvedBy: actor.id, resolution: text(input.text, 400) } : b);
    const next = bump(item, now, { blockers });
    return { changes: [setItem(next)], itemId: item.id, text: `unblocked ${blocker.id}`, result: { itemId: item.id, rev: next.rev } };
  },

  deliver(state, actor, input, { now, counters, env }) {
    const found = itemFor(state, input, 'required');
    if (found.error) return found;
    const { item } = found;
    if (item.owner !== actor.id) return fail('forbidden', `Only ${item.owner} delivers ${item.id}.`);
    if (item.closedAt) return fail('closed', `${item.id} is closed.`);
    if (state.leader && (!item.startedAt || item.claim?.by !== actor.id)) return fail('invalid', 'Start your own item before delivery.');
    if (item.children?.some(c => !c.finishedAt)) return fail('blocked', 'Finish outstanding native child reports first.');
    const summary = text(input.summary, 800);
    if (!summary) return fail('invalid', 'A delivery needs a summary.');
    const git = env.inspected?.delivery;
    if (git?.error) return fail('invalid', git.error, { git });
    counters.delivery = (counters.delivery ?? 0) + 1;
    const delivery = {
      id: `D${counters.delivery}`,
      ...(item.inputs ? { inputs: item.inputs } : {}),
      version: item.deliveries.length + 1,
      by: actor.id,
      at: now,
      summary,
      env: text(input.env, 300),
      tests: testsOf(input.tests, git?.commit),
      kind: git ? 'git' : 'none',
      ...(git ? { git } : {}),
      status: 'submitted',
      reviews: [],
    };
    const deliveries = item.deliveries.map(d => ['submitted', 'changes_requested'].includes(d.status) ? { ...d, status: 'superseded', supersededBy: delivery.id } : d);
    const { merge: previousMerge, trial: previousTrial, ...unverified } = item;
    const next = bump(unverified, now, { deliveries: [...deliveries, delivery], startedAt: item.startedAt || now, claim: item.claim ?? { by: actor.id, at: now } });
    const label = git ? `${git.commit.slice(0, 12)} on ${git.branch || 'detached'}` : 'no code';
    return { changes: [setItem(next)], itemId: item.id, text: `delivered v${delivery.version} (${label})`, result: { itemId: item.id, rev: next.rev, deliveryId: delivery.id, version: delivery.version } };
  },

  review(state, actor, input, { now, counters }) {
    const found = itemFor(state, input, 'required');
    if (found.error) return found;
    const { item } = found;
    if (!item.reviewers.includes(actor.id) && actor.kind !== 'user') return fail('forbidden', `Only a reviewer of ${item.id} records a verdict.`);
    if (!can(actor, 'review')) return fail('forbidden', 'This credential has no review scope.');
    if (actor.kind !== 'user' && latestDelivery(item)?.by === actor.id) return fail('forbidden', 'The author cannot review their own delivery.');
    const verdict = VERDICTS.includes(input.verdict) ? input.verdict : '';
    if (!verdict) return fail('invalid', `verdict must be one of ${VERDICTS.join(', ')}.`);
    const latest = latestDelivery(item);
    const target = item.deliveries.find(d => d.id === input.deliveryId);
    if (!target) return fail('not_found', `No delivery ${String(input.deliveryId ?? '')} on ${item.id}.`);
    if (target !== latest || target.status !== 'submitted') {
      return fail('stale_delivery', `${target.id} (v${target.version}) is ${target.status}; the current delivery is ${latest.id} (v${latest.version}, ${latest.status}).`, { latest });
    }
    if (target.git && input.commit !== undefined && input.commit !== target.git.commit) {
      return fail('stale_delivery', `Verdict names ${String(input.commit).slice(0, 12)}, but ${target.id} froze ${target.git.commit.slice(0, 12)}.`, { latest });
    }
    const body = text(input.text, 800);
    if (verdict !== 'pass' && !body) return fail('invalid', 'Say what failed or what to change.');
    counters.review = (counters.review ?? 0) + 1;
    const review = { id: `V${counters.review}`, by: actor.id, at: now, verdict, commit: target.git?.commit ?? '', env: text(input.env, 300), text: body, tests: testsOf(input.tests, target.git?.commit) };
    const status = verdict === 'pass' ? 'accepted' : 'changes_requested';
    const deliveries = item.deliveries.map(d => d === target ? { ...d, status, reviews: [...d.reviews, review] } : d);
    const next = bump(item, now, { deliveries });
    return { changes: [setItem(next)], itemId: item.id, text: `${verdict} on ${target.id} (v${target.version})`, result: { itemId: item.id, rev: next.rev, reviewId: review.id, status } };
  },

  'merge.record'(state, actor, input, { now, env }) {
    const found = itemFor(state, input, true);
    if (found.error) return found;
    const { item } = found;
    if (![item.owner, ...item.reviewers].includes(actor.id) && !['user', 'dsh'].includes(actor.kind)) return fail('forbidden', 'Only the owner, a reviewer, DSH or the user checks merge state.');
    const facts = env.inspected?.merge;
    if (facts?.error) return fail('invalid', facts.error);
    if (facts && (facts.deliveryId !== latestDelivery(item)?.id || facts.commit !== latestDelivery(item)?.git?.commit)) {
      return fail('stale_delivery', 'The latest delivery changed. Refresh and check again.');
    }
    if (!facts) return fail('invalid', 'No merge facts were gathered.');
    const next = bump(item, now, { merge: { ...facts, checkedAt: now, checkedBy: actor.id } });
    return { changes: [setItem(next)], itemId: item.id, text: `merge check against ${facts.target}: ${facts.state}`, result: { itemId: item.id, rev: next.rev, merge: next.merge } };
  },

  'trial.record'(state, actor, input, { now, env }) {
    const found = itemFor(state, input, true);
    if (found.error) return found;
    const { item } = found;
    if (![item.owner, ...item.reviewers].includes(actor.id) && !['user', 'dsh'].includes(actor.kind)) return fail('forbidden', 'Only the owner, a reviewer, DSH or the user runs a trial merge.');
    const facts = env.inspected?.trial;
    if (facts?.error) return fail('invalid', facts.error);
    if (facts && (facts.deliveryId !== latestDelivery(item)?.id || facts.commit !== latestDelivery(item)?.git?.commit)) {
      return fail('stale_delivery', 'The latest delivery changed. Refresh and check again.');
    }
    if (!facts) return fail('invalid', 'No trial merge facts were gathered.');
    const next = bump(item, now, { trial: { ...facts, checkedAt: now, checkedBy: actor.id } });
    return { changes: [setItem(next)], itemId: item.id, text: `trial merge into ${facts.target}: ${facts.outcome}`, result: { itemId: item.id, rev: next.rev, trial: next.trial } };
  },

  request(state, actor, input, { now, counters, approved, env }) {
    if (!can(actor, 'request')) return fail('forbidden', 'This credential has no request scope.');
    const kind = REQUEST_KINDS.includes(input.kind) ? input.kind : '';
    if (!kind) return fail('invalid', `kind must be one of ${REQUEST_KINDS.join(', ')}.`);
    const to = membersIn(state, Array.isArray(input.to) ? input.to : [input.to]);
    if (to.error) return to;
    let recipients = to.ids.filter(id => id !== actor.id);
    let proposedTo;
    // A paired or user-led board is manual. Saving a request there never grants a turn.
    if (!approved && agents.includes(state.leader) && actor.kind !== 'user' && state.leader !== actor.id &&
        recipients.some(id => id !== state.leader && id !== 'user')) {
      proposedTo = recipients.filter(id => id !== state.leader && id !== 'user');
      recipients = [state.leader];
    }
    if (!approved && state.leader === actor.id && actor.kind !== 'user' && ['question','decision','review'].includes(kind) &&
        recipients.some(id => id !== 'user')) return fail('forbidden', 'Use help.ask for a one-time user-approved consultation.');
    if (!recipients.length) return fail('invalid', 'A request needs a recipient other than yourself.');
    const title = text(input.title, MAX_TITLE);
    if (!title) return fail('invalid', 'A request needs a title.');
    if (input.itemId !== undefined && !state.items[input.itemId]) return fail('invalid', `Unknown work item ${input.itemId}.`);
    const diff = typeof input.diff === 'string' ? redactPaths(input.diff).slice(0, 8000) : '';
    const version = Number.isSafeInteger(input.version) && input.version > 0 ? input.version : 0;
    if (kind === 'interface_change' && (!diff || !version)) return fail('invalid', 'An interface change carries a numbered diff and a version.');
    counters.request = (counters.request ?? 0) + 1;
    const id = `R${counters.request}`;
    const request = {
      id, kind, from: actor.id, source: sourceOf(actor.id), to: recipients, title, body: text(input.body, 2000), diff, impact: text(input.impact, 800), version,
      ...(proposedTo ? { proposedTo, binding: scope(state, env), routed: 'pending' } : {}),
      ...(approved ? { approval: approved } : {}),
      ...(input.itemId ? { itemId: input.itemId } : {}),
      needsUser: recipients.includes('user') || input.needsUser === true,
      at: now, rev: 1, status: 'open',
      recipients: Object.fromEntries(recipients.map(r => [r, { state: 'saved', at: now }])),
      replies: [],
    };
    return { changes: [setRequest(request)], requestId: id, ...(request.itemId ? { itemId: request.itemId } : {}), text: `${kind} → ${recipients.join(', ')}: ${title}`, result: { requestId: id, rev: 1, receipts: request.recipients } };
  },

  'request.update'(state, actor, input, { now }) {
    const found = requestFor(state, input);
    if (found.error) return found;
    const { request } = found;
    if (request.from !== actor.id) return fail('forbidden', `Only ${request.from} revises ${request.id}.`);
    if (request.approval || request.routed === 'accept') return fail('forbidden', 'Changes require a new request and approval.');
    if (request.status !== 'open') return fail('closed', `${request.id} is closed.`);
    const version = Number.isSafeInteger(input.version) ? input.version : request.version + 1;
    if (version <= request.version) return fail('invalid', `The new version must be above ${request.version}.`);
    const next = {
      ...request,
      diff: typeof input.diff === 'string' ? redactPaths(input.diff).slice(0, 8000) : request.diff,
      impact: input.impact !== undefined ? text(input.impact, 800) : request.impact,
      body: input.body !== undefined ? text(input.body, 2000) : request.body,
      version,
      rev: request.rev + 1,
      // A new version needs a new signature from everyone.
      recipients: Object.fromEntries(request.to.map(r => [r, { state: 'saved', at: now, previous: request.recipients[r]?.state }])),
    };
    return { changes: [setRequest(next)], requestId: request.id, ...(request.itemId ? { itemId: request.itemId } : {}), text: `revised to v${version}`, result: { requestId: request.id, rev: next.rev, version } };
  },

  respond(state, actor, input, { now }) {
    const found = requestFor(state, input);
    if (found.error) return found;
    const { request } = found;
    const as = request.recipients[actor.id] ? actor.id : actor.kind === 'user' && request.recipients.user ? 'user' : '';
    if (!as) return fail('forbidden', `${actor.id} is not a recipient of ${request.id}.`);
    if (request.status !== 'open') return fail('closed', `${request.id} is closed.`);
    const answer = ['acknowledged', 'changes_requested', 'blocked', 'done'].includes(input.state) ? input.state : '';
    if (!answer) return fail('invalid', 'state must be acknowledged, changes_requested, blocked or done.');
    const body = text(input.text, 1200);
    if ((answer === 'changes_requested' || answer === 'blocked') && !body) return fail('invalid', 'Say what to change or what blocks you.');
    if ((input.version !== undefined || request.version > 0) && input.version !== request.version) {
      return fail('conflict', `${request.id} is at version ${request.version}; you answered version ${input.version}.`, { latest: request });
    }
    const current = request.recipients[as];
    if (current.state === answer && !body) return { noop: true, result: { requestId: request.id, rev: request.rev } };
    const recipients = { ...request.recipients, [as]: { state: answer, at: now, version: request.version } };
    const allDone = Object.values(recipients).every(r => r.state === 'done');
    const next = {
      ...request,
      rev: request.rev + 1,
      recipients,
      replies: [...request.replies, { by: actor.id, source: sourceOf(actor.id), at: now, state: answer, text: body, version: request.version }].slice(-40),
      ...(allDone ? { status: 'closed', closedAt: now, closedBy: actor.id } : {}),
    };
    return { changes: [setRequest(next)], requestId: request.id, ...(request.itemId ? { itemId: request.itemId } : {}), text: `${as} ${answer}${body ? `: ${body}` : ''}`, result: { requestId: request.id, rev: next.rev, state: answer, closed: allDone } };
  },

  'request.close'(state, actor, input, { now }) {
    const found = requestFor(state, input);
    if (found.error) return found;
    const { request } = found;
    if (request.from !== actor.id && actor.kind !== 'user') return fail('forbidden', `Only ${request.from} or the user closes ${request.id}.`);
    if (request.status !== 'open') return { noop: true, result: { requestId: request.id, rev: request.rev } };
    const next = { ...request, status: 'closed', closedAt: now, closedBy: actor.id, closeNote: text(input.text, 400), rev: request.rev + 1 };
    return { changes: [setRequest(next)], requestId: request.id, ...(request.itemId ? { itemId: request.itemId } : {}), text: 'closed', result: { requestId: request.id, rev: next.rev } };
  },

  // The recipient explicitly receives a specific revision. Reading an overview has no side effects.
  receipt(state, actor, input, { now }) {
    const ids = [...new Set(input.requestId ? [input.requestId] : Array.isArray(input.requestIds) ? input.requestIds : [])]
      .filter(id => state.requests[id]?.status === 'open' && state.requests[id]?.recipients?.[actor.id]?.state === 'saved');
    if (ids.some(id => (input.versions?.[id] ?? input.version) !== state.requests[id].version)) return fail('conflict', 'Receipt requires the current request version.');
    if (!ids.length) return { noop: true, result: { received: [] } };
    const changes = ids.map(id => {
      const request = state.requests[id];
      return setRequest({ ...request, recipients: { ...request.recipients, [actor.id]: { ...request.recipients[actor.id], state: 'received', at: now } } });
    });
    return { changes, requestId: ids[0], text: `received ${ids.join(', ')}`, result: { received: ids } };
  },

  'member.add'(state, actor, input, { now }) {
    const id = idOf(input.id);
    if (!id || BUILTIN_MEMBERS[id]) return fail('invalid', 'Pick a member id that is not a built-in one.');
    if (state.members[id] && !state.members[id].pairing?.revokedAt) return fail('invalid', `${id} is already paired.`);
    if (typeof input.hash !== 'string' || !/^[0-9a-f]{64}$/u.test(input.hash)) return fail('invalid', 'Missing credential hash.');
    const scopes = (Array.isArray(input.scopes) ? input.scopes : DEFAULT_SCOPES).filter(s => SCOPES.includes(s));
    if (!scopes.includes('read')) scopes.unshift('read');
    const gen = (state.members[id]?.pairing?.gen ?? 0) + 1;
    const member = { id, label: text(input.label, 60) || id, kind: 'external', scopes, joinedAt: now, pairing: { hash: input.hash, at: now, gen, revokedAt: 0 } };
    return { changes: [{ set: 'member', id, value: member }], text: `paired ${member.label} (${scopes.join(', ')})`, result: { memberId: id, gen } };
  },

  'member.revoke'(state, actor, input, { now }) {
    const member = state.members[input.id];
    if (!member?.pairing) return fail('not_found', `No paired member ${String(input.id ?? '')}.`);
    if (member.pairing.revokedAt) return { noop: true, result: { memberId: member.id } };
    return { changes: [{ set: 'member', id: member.id, value: { ...member, pairing: { ...member.pairing, revokedAt: now } } },
      ...(state.leader === member.id ? [{ set: 'leader', id: 'user' }] : [])], text: `revoked ${member.label}`, result: { memberId: member.id } };
  },

  'member.repair'(state, actor, input, { now }) {
    const member = state.members[input.id];
    if (!member?.pairing) return fail('not_found', `No paired member ${String(input.id ?? '')}.`);
    if (typeof input.hash !== 'string' || !/^[0-9a-f]{64}$/u.test(input.hash)) return fail('invalid', 'Missing credential hash.');
    const pairing = { hash: input.hash, at: now, gen: member.pairing.gen + 1, revokedAt: 0 };
    return { changes: [{ set: 'member', id: member.id, value: { ...member, pairing } }], text: `re-paired ${member.label}`, result: { memberId: member.id, gen: pairing.gen } };
  },

  'repo.add'(state, actor, input, { now, env }) {
    const repo = env.inspected?.repo;
    if (!repo || repo.error) return fail('invalid', repo?.error ?? 'No repository facts were gathered.');
    if (state.repos[repo.id]) return { noop: true, result: { repoId: repo.id } };
    return { changes: [{ set: 'repo', id: repo.id, value: { ...repo, label: text(input.label, 60) || repo.label, addedAt: now, addedBy: actor.id } }], text: `authorized repository ${repo.label}`, result: { repoId: repo.id } };
  },

  'lease.set'(state, actor, input, { now, env }) {
    const member = typeof input.member === 'string' ? input.member : actor.id;
    if (!knows(state, member)) return fail('invalid', `Unknown member ${member}.`);
    // A member declares where it works; only the user moves a DSH-launched CLI (that changes where it runs).
    const launched = BUILTIN_MEMBERS[member]?.kind === 'cli';
    if (actor.kind !== 'user' && (member !== actor.id || launched)) return fail('forbidden', launched ? 'Only the user moves a launched CLI to another worktree.' : 'A member binds only its own worktree.');
    const lease = env.inspected?.lease;
    if (!lease || lease.error) return fail('invalid', lease?.error ?? 'No worktree facts were gathered.');
    const gen = (state.leases[member]?.gen ?? 0) + 1;
    const changes = [];
    if (!state.members[member] && actor.id !== member && BUILTIN_MEMBERS[member]) {
      changes.push({ set: 'member', id: member, value: { id: member, ...BUILTIN_MEMBERS[member], joinedAt: now, scopes: [...DEFAULT_SCOPES] } });
    }
    changes.push({ set: 'lease', id: member, value: { ...lease, member, at: now, gen } });
    return { changes, text: `${member} works in ${lease.label} (${lease.branch || 'detached'})`, result: { member, gen } };
  },

  'lease.clear'(state, actor, input, { now }) {
    const member = typeof input.member === 'string' ? input.member : actor.id;
    if (!state.leases[member]) return { noop: true, result: { member } };
    if (actor.kind !== 'user' && member !== actor.id) return fail('forbidden', 'A member clears only its own worktree binding.');
    return { changes: [{ set: 'lease', id: member, value: null }], text: `${member} released its worktree`, result: { member } };
  },
};

function testsOf(value, commit) {
  return (Array.isArray(value) ? value : []).slice(0, 12).map(t => ({
    name: text(t?.name, 160),
    result: ['pass', 'fail', 'skipped', 'blocked'].includes(t?.result) ? t.result : 'unknown',
    env: text(t?.env, 200),
    cmd: text(t?.cmd, 300),
    commit: typeof t?.commit === 'string' && /^[0-9a-f]{40,64}$/u.test(t.commit) ? t.commit : (commit ?? ''),
  })).filter(t => t.name);
}

export { RECEIPTS, openBlockers };
