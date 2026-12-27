// Child work shares Team's canonical items, the operation journal, delivery revisions,
// evidence, dependency graph and independent acceptance checks. No client can choose an actor.
import { newTeamId } from '../team/team-service.mjs';
import { planOp, redactPaths } from '../team/team-ops.mjs';
import { phaseOf, priorResult } from '../team/team-state.mjs';
import { currentAcceptance, last, check, digest } from '../group-system/rules.mjs';
import { workGate } from '../team/coordination.mjs';
import { ownerOf } from '../project/workspace-owner.mjs';

const main = { id: 'dsh', kind: 'dsh', scopes: ['plan', 'read', 'review', 'report'] };
const user = { id: 'user', kind: 'user', scopes: [] };
const compact = (value, n = 400) => redactPaths(typeof value === 'string' ? value.trim() : '').slice(0, n);
const list = value =>
  Array.isArray(value)
    ? value
        .map(v => compact(v))
        .filter(Boolean)
        .slice(0, 16)
    : [];
const asChild = id => ({ id, kind: 'cli', scopes: ['read', 'report'] });
const keyOf = (actor, op, id) => JSON.stringify([actor.id, op, id]);
const explicit = (row, rev) =>
  check(
    Number.isSafeInteger(rev) && rev === row.rev,
    'Work item changed. Read work.list and retry with its current expectRev.'
  );
const actorName = n => 'child-w' + n;
const active = phase => ['starting', 'running', 'stopping'].includes(phase);

export function createWorkBoard(ctx, api, team, policy) {
  const store = team.service;
  const items = session => store.stateOf(session).items;
  const binding = session => digest([session.id, ownerOf(ctx, session)?.id, api.manager.workspaceInfoOf(session)?.key]);
  const itemOf = (session, id) => {
    const row = items(session)[id];
    return row?.native?.parent === session.id ? row : undefined;
  };
  const matches = (session, row, env = store.environment(session)) =>
    row?.native?.parent === session.id &&
    row.native.workspace === binding(session) &&
    row.taskVersion === (env.task?.version || 0) &&
    row.native.leaderRev === store.stateOf(session).leaderRev;
  function view(session, only) {
    const map = items(session);
    const env = store.environment(session);
    return Object.values(map)
      .filter(row => row.native?.parent === session.id && (!only || row.id === only))
      .map(row => ({
        itemId: row.id,
        rev: row.rev,
        title: row.title,
        route: row.native.route,
        permission: row.native.permission,
        phase: row.closedAt ? 'cancelled' : phaseOf(row),
        run: row.native.phase,
        childId: row.native.childId,
        name: row.native.name,
        attempt: row.native.attempt,
        stale: !row.closedAt && !currentAcceptance(map, row) && !matches(session, row, env),
        dependsOn: row.dependsOn,
        acceptance: row.native.acceptance,
        waitingFor: row.dependsOn.filter(id => !currentAcceptance(map, map[id])),
        latest: row.progress.at(-1),
        blockers: row.blockers.filter(b => !b.resolvedAt),
        delivery: last(row),
        review: last(row)?.reviews?.at(-1),
        limit: row.native.limit,
        note: row.native.note,
      }));
  }
  function canAdvance(session, state, env) {
    check(api.enabled() && api.covers(session), 'Deep Group unavailable.');
    check(
      !state.leader || state.leader === 'dsh',
      'An existing leader controls this task. Switch explicitly before reassigning.'
    );
    check(!team.governs?.(session), 'An authorized Group System plan already owns this task.');
    check(!workGate(env.execution, env.task), 'Main task is not confirmed, paused or waiting.');
    check(env.execution?.state === 'ready' && env.task?.status === 'confirmed', 'Confirm the main task first.');
  }
  const record = (session, op, fn) => store.transact(session, op, fn).then(r => r?.value ?? r);
  // Add a model assignment and its permanent item owner in a single record.
  async function create(session, args) {
    return record(session, 'work.create', (state, env) => {
      canAdvance(session, state, env);
      const route = {
        provider: args.provider,
        model: args.model,
        ...(args.reasoning_effort ? { reasoningEffort: args.reasoning_effort } : {}),
      };
      const permission = args.permission ?? 'consult';
      check(['consult', 'execute'].includes(permission), 'Invalid work permission.');
      policy.permitted(session, route, permission);
      const acceptance = list(args.acceptance);
      check(acceptance.length && acceptance.length === args.acceptance.length, 'Provide concrete acceptance checks.');
      check(typeof args.opId === 'string' && /^[\w.:-]{1,80}$/u.test(args.opId), 'A stable opId is required.');
      const dependsOn = args.dependsOn ?? [];
      check(
        Array.isArray(dependsOn) &&
          dependsOn.every(id => state.items[id]?.taskVersion === env.task.version && !state.items[id].closedAt),
        'Unknown or outdated dependency.'
      );
      const signature = digest([
        route,
        permission,
        args.title,
        args.summary,
        acceptance,
        dependsOn,
        env.task.version,
        session.id,
      ]);
      const existing = priorResult(state, keyOf(main, 'item.create', args.opId));
      if (existing) {
        check(
          state.items[existing.itemId]?.native?.signature === signature,
          'This opId already describes different work.'
        );
        return { value: { ...existing, duplicate: true } };
      }
      const owner = actorName(state.counters.item + 1);
      const member = {
        id: owner,
        kind: 'cli',
        label: route.provider + ' / ' + route.model,
        scopes: ['read', 'report'],
        joinedAt: env.now,
      };
      const extended = { ...state, members: { ...state.members, [owner]: member } };
      const input = {
        op: 'item.create',
        opId: args.opId,
        owner,
        title: args.title,
        summary: args.summary,
        dependsOn,
        leaderRev: state.leaderRev,
        reviewers: ['dsh'],
      };
      const plan = planOp(extended, main, input, {
        ...env,
        managedChild: true,
        teamId: state.teamId || newTeamId(),
        roster: [
          { id: owner, awake: true, eligible: true },
          { id: 'dsh', awake: true, canReview: true },
        ],
      });
      check(plan.record, plan.error?.message || 'Could not create work item.');
      plan.record.changes.unshift({ set: 'member', id: owner, value: member });
      const row = plan.record.changes.find(c => c.set === 'item').value;
      row.native = {
        parent: session.id,
        workspace: binding(session),
        leaderRev: state.leaderRev,
        signature,
        route,
        permission,
        phase: 'ready',
        attempt: 0,
        limit: Number.isSafeInteger(args.maxRework) ? Math.max(0, Math.min(5, args.maxRework)) : 2,
        acceptance,
      };
      return { record: plan.record, value: plan.result };
    });
  }
  async function reserve(session, id, rev, childId) {
    return record(session, 'work.start', (state, env) => {
      const row = state.items[id];
      canAdvance(session, state, env);
      check(matches(session, row, env) && !row.closedAt, 'Work assignment is outdated.');
      explicit(row, rev);
      check(!active(row.native.phase) && row.native.phase !== 'unknown', 'Attempt still active or outcome unknown.');
      check(!['accepted', 'submitted'].includes(last(row)?.status), 'Already delivered. Review this version first.');
      check(row.native.attempt <= row.native.limit, 'Rework limit reached. Reassess this work item.');
      check(
        row.blockers.every(b => b.resolvedAt),
        'Resolve the blocker first.'
      );
      policy.permitted(session, row.native.route, row.native.permission);
      const availability = Object.values(state.items).filter(
        r => r.native?.parent === session.id && active(r.native.phase)
      ).length;
      check(availability < policy.limit(policy.read(session)), 'Child concurrency limit reached.');
      const plan = planOp(
        state,
        asChild(row.owner),
        { op: 'start', itemId: id, expectRev: rev },
        { ...env, managedChild: true, roster: [{ id: row.owner, awake: true, eligible: true }] }
      );
      check(!plan.error, plan.error?.message);
      const item = plan.record?.changes.find(c => c.set === 'item')?.value ?? {
        ...row,
        rev: row.rev + 1,
        updatedAt: env.now,
      };
      item.native = {
        ...row.native,
        phase: 'starting',
        attempt: row.native.attempt + 1,
        previous: [...(row.native.previous ?? []), ...(row.native.childId ? [row.native.childId] : [])],
        childId,
        name: '',
        note: '',
      };
      return { changes: [{ set: 'item', id, value: item }], value: item };
    });
  }
  async function phase(session, id, childId, phase, detail = {}) {
    return record(session, 'work.' + phase, (state, env) => {
      const row = state.items[id];
      if (!row?.native || row.native.childId !== childId || !active(row.native.phase)) return;
      if (phase === 'running' && row.native.phase !== 'starting') return;
      const value = { ...row, updatedAt: env.now, native: { ...row.native, phase, ...detail } };
      return { changes: [{ set: 'item', id, value }], value };
    });
  }
  async function report(session, op, args, { childId, byUser = false } = {}) {
    return record(session, 'work.' + op, (state, env) => {
      const row = state.items[args.itemId];
      check(row?.native?.parent === session.id, 'No such child work item.');
      const actor = byUser ? user : childId ? asChild(row.owner) : main;
      if (childId) {
        check(
          row.native.childId === childId && ['starting', 'running'].includes(row.native.phase),
          'Stale child attempt.'
        );
        check(['progress', 'block', 'unblock', 'deliver'].includes(op), 'Child may report only its own work.');
      } else check(['review', 'unblock', 'item.close'].includes(op), 'The parent reviews child work.');
      // A duplicate report from this exact attempt returns its original receipt, not
      // the later revision. Different attempts must not share an idempotency key.
      const opId = args.opId && digest([op, row.id, childId || 'reviewer', args.opId]);
      if (opId) {
        const prior = priorResult(state, keyOf(actor, op, opId));
        if (prior) {
          check(prior.signature === digest(args), 'This opId was already used with a different payload.');
          return { value: { ...prior, duplicate: true } };
        }
      }
      check(!row.closedAt, 'This item is closed.');
      if (op === 'item.close') check(byUser && !active(row.native.phase), 'Only the user can cancel a stopped item.');
      else {
        check(matches(session, row, env), 'Work assignment is outdated.');
        if (!childId || op === 'deliver') canAdvance(session, state, env);
      }
      explicit(row, args.expectRev);
      if (op === 'deliver') {
        check(
          !row.blockers.some(b => !b.resolvedAt) && !['accepted', 'submitted'].includes(last(row)?.status),
          'Work blocked or already delivered.'
        );
        check(list(args.evidence).length, 'Delivery needs evidence.');
      }
      if (op === 'review') {
        check(!active(row.native.phase) && row.native.phase === 'settled', 'Wait for the child to finish.');
        check(compact(args.text), 'Give the review evidence or the requested correction.');
      }
      const input = { ...args, op, opId, git: false, ...(op === 'block' ? { on: 'dsh' } : {}) };
      const plan = planOp(state, actor, input, {
        ...env,
        managedChild: true,
        roster: [{ id: row.owner, awake: true, eligible: true }],
      });
      check(!plan.error, plan.error?.message);
      if (opId && plan.record) plan.record.result = { ...plan.record.result, signature: digest(args) };
      if (op === 'deliver' && plan.record) {
        const next = plan.record.changes.find(c => c.set === 'item').value;
        last(next).evidence = list(args.evidence);
      }
      return { record: plan.record, value: plan.result };
    });
  }
  return { itemOf, matches, view, create, reserve, phase, report, items, active };
}
