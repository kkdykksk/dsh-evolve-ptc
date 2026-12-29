import { randomUUID } from 'node:crypto';
import { importHost } from '../core/host.mjs';
import { isSubagentSession } from '../core/session-kind.mjs';
import { check, currentAcceptance, digest, last } from '../group-system/rules.mjs';
import { outboxRuntime } from '../interaction/outbox.mjs';
import { delegationPolicy } from './delegation-policy.mjs';
import { channelOf, sameRoute } from './model-directory.mjs';
import { createWorkBoard } from './work-board.mjs';

export const WORK_GUIDE = [
  'Deep Group: you are the main agent. Use deep_group action=work op=work.list to inspect allowed routes and structured work.',
  'In selected mode choose the best fit for each assignment ONLY from work.list routes. Use the exact provider and model pair. If none fit, ask the user instead of switching routes.',
  'work.create or work.delegate args {opId,title,summary,acceptance:[checks],provider,model,permission:"consult"|"execute",dependsOn?:[itemId],maxRework?:0..5}. Use a unique stable opId. create only plans; delegate also starts.',
  'work.start {itemId,expectRev} starts a ready item or a requested revision. Only accepted dependencies count. Wait by ending the turn; do not poll or redispatch.',
  'work.unblock {itemId,expectRev,blockerId,text}. work.review {itemId,expectRev,deliveryId,verdict:"pass"|"changes",text} must cite actual evidence. Check reported results independently; a finished turn never implies acceptance.',
].join('\n');
const childGuide = [
  'You are a Deep Group child. Only handle the work item in this assignment. No further delegation.',
  'Use deep_group action=work (on native CLI use deep_group_team) with op=work.list and args={} to refresh your item.',
  'Report work.progress {done,next,evidence:[...]}, work.block {what}, work.unblock {blockerId,text}, or work.deliver {summary,evidence:[...]}. Include itemId, expectRev and a fresh opId for each change. Stop after delivery. Do not approve your own work.',
].join('\n');
const activeOps = ['starting', 'running', 'stopping'];
const readOnly = new Set([
  'read',
  'glob',
  'grep',
  'read_image',
  'list_agents',
  'list_subagent_models',
  'web_search',
  'web_fetch',
  'job_list',
  'job_output',
]);
const toolError = message => ({ isError: true, error: { message }, content: [{ type: 'text', text: message }] });
const toolResult = value => ({
  isError: false,
  value,
  content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }],
});

export function installCollaboration(ctx, api, team, journal, { sandbox } = {}) {
  const policy = delegationPolicy(ctx, api, journal);
  const board = createWorkBoard(ctx, api, team, policy);
  const live = new Map();
  const configuring = new Set();
  const agentFor = id => ctx.get('agents')?.get(id);
  const main = agent => api.covers(agent?.session) && agentFor(agent.session.id) === agent;
  function child(agent) {
    const row = live.get(agent?.session?.id);
    if (!row || !isSubagentSession(agent?.session) || agent.session.header.parentSession !== row.parent.id) return;
    return { role: 'child', parent: row.parent, work: row };
  }
  function validateChild(agent, row, route) {
    const active = live.get(agent?.session?.id);
    const state = board.itemOf(row.parent, row.itemId);
    check(
      row === active &&
        !row.cancelled &&
        state?.native.childId === row.childId &&
        board.matches(row.parent, state) &&
        !state.closedAt &&
        sameRoute(row.route, route) &&
        agentFor(row.parent.id)?.session === row.parent &&
        api.enabled(),
      'Child session or model changed.'
    );
    if (!row.finishing) policy.permitted(row.parent, row.route, row.permission);
    else check(policy.read(row.parent).mode !== 'off', 'Session permission revoked.');
    const { execution, task } = team.service.authority(row.parent);
    check(execution?.state !== 'paused' && task?.status === 'confirmed', 'Main task has stopped.');
  }
  function snapshot(session) {
    return board
      .view(session)
      .map(row => (activeOps.includes(row.run) && !live.has(row.childId) ? { ...row, run: 'unknown' } : row));
  }
  function overview(agent) {
    const link = child(agent);
    if (link) return { role: 'child', instructions: childGuide, items: board.view(link.parent, link.work.itemId) };
    check(main(agent), 'No live main agent.');
    const p = policy.read(agent.session);
    return {
      role: 'main',
      instructions: WORK_GUIDE,
      permission: p.permission,
      mode: p.mode,
      concurrency: policy.limit(p),
      routes: policy.routes(agent.session),
      items: snapshot(agent.session),
    };
  }
  function hasOpen(session) {
    return Object.values(board.items(session)).some(
      row =>
        row.native &&
        board.matches(session, row) &&
        !row.closedAt &&
        (activeOps.includes(row.native.phase) || !currentAcceptance(board.items(session), row))
    );
  }
  const busy = session => [...live.values()].some(row => row.parent === session);
  const awaitingReview = session =>
    Object.values(board.items(session)).some(
      row =>
        row.native?.parent === session.id &&
        !row.closedAt &&
        board.matches(session, row) &&
        (['unknown', 'stopped'].includes(row.native.phase) ||
          (activeOps.includes(row.native.phase) && !live.has(row.native.childId)))
    );
  const warn = e => ctx.logger?.warn?.('Deep Group: %s', e.message);
  async function finish(row, result) {
    const { parent, itemId, childId } = row;
    if (live.get(childId) !== row) return;
    const item = board.itemOf(parent, itemId);
    const okay = !row.cancelled && result?.stopReason === 'completed';
    const output = result?.output
      ?.filter(b => b.type === 'text')
      .map(b => b.text)
      .join('\n')
      .trim();
    const state = okay ? 'settled' : row.cancelled ? 'stopped' : 'unknown';
    try {
      // A reply supplies a provisional deliverable, never a pass. The reviewer can
      // inspect the full conversation; no tool outcome or test result is invented.
      if (
        okay &&
        output &&
        !item.blockers.some(b => !b.resolvedAt) &&
        last(item)?.status !== 'submitted' &&
        board.matches(parent, item)
      ) {
        await board.report(
          parent,
          'deliver',
          {
            itemId,
            expectRev: item.rev,
            summary: output,
            opId: 'reply-' + childId,
            evidence: ['Child reply only / 仅子代理回复 · ' + childId],
          },
          { childId }
        );
      }
    } catch (error) {
      warn(error);
    }
    try {
      await board.phase(parent, itemId, childId, state, {
        note: okay ? '' : (result?.stopReason ?? 'outcome unknown'),
      });
    } finally {
      live.delete(childId);
    }
    const current = board.itemOf(parent, itemId);
    if (
      !current ||
      row.cancelled ||
      !board.matches(parent, current) ||
      !api.enabled() ||
      agentFor(parent.id)?.session !== parent
    )
      return;
    const { execution, task } = team.service.authority(parent);
    if (task?.status !== 'confirmed' || execution?.state === 'paused') return;
    await outboxRuntime.notify?.(
      agentFor(parent.id),
      'notice',
      'Deep Group: inspect this child result with work.list. A reply is not acceptance.\n' +
        JSON.stringify(board.view(parent, itemId)),
      'Deep Group · ' + itemId
    );
  }
  function stop(row) {
    if (!row || row.cancelled) return;
    row.cancelled = true;
    row.controller.abort();
    api.native.turns.stop(row.childId);
    if (row.activation) void row.activation.dispose().catch(warn);
  }
  function recheck(parent) {
    for (const row of live.values()) {
      if (row.parent !== parent) continue;
      try {
        const item = board.itemOf(parent, row.itemId);
        const { execution, task } = team.service.authority(parent);
        if (!row.finishing) policy.permitted(parent, row.route, row.permission);
        else check(policy.read(parent).mode !== 'off', 'Session permission revoked.');
        if (
          !item ||
          !board.matches(parent, item) ||
          task?.status !== 'confirmed' ||
          execution?.state === 'paused' ||
          !api.enabled()
        )
          stop(row);
      } catch {
        stop(row);
      }
    }
  }
  async function start(agent, id, rev, signal, name, fullPrompt) {
    const parent = agent.session;
    const service = ctx.get('subagents');
    check(service?.startActivation, 'DSH subagents unavailable.');
    const planned = board.itemOf(parent, id);
    check(planned, 'Unknown item.');
    const { route, permission } = planned.native;
    policy.permitted(parent, route, permission);
    const plan = agent.ctx?.get?.('planMode')?.get?.(agent);
    if (permission === 'execute')
      check(
        !plan?.active &&
          !plan?.pending &&
          ['workspace-write', 'danger-full-access'].includes(
            ctx.get('sandboxPolicy')?.resolve({ session: parent })?.mode
          ),
        'The parent may not start a write-capable child in this mode.'
      );
    check(
      (await ctx.get('llm').listModels(route.provider)).some(model => model.id === route.model),
      'Selected model is unavailable.'
    );
    signal?.throwIfAborted();
    const childId = randomUUID();
    const item = await board.reserve(parent, id, rev, childId);
    const row = { parent, itemId: id, childId, route, permission, controller: new AbortController() };
    live.set(childId, row);
    const abort = () => stop(row);
    try {
      signal?.addEventListener('abort', abort, { once: true });
      signal?.throwIfAborted();
      recheck(parent);
      row.controller.signal.throwIfAborted();
      const prompt = [
        childGuide,
        'Permission: ' + permission,
        JSON.stringify({
          itemId: id,
          expectRev: item.rev,
          title: item.title,
          summary: item.summary,
          acceptance: item.native.acceptance,
          inputs: item.dependsOn.map(dep => ({ itemId: dep, delivery: last(board.items(parent)[dep]) })),
          priorReview: last(item)?.reviews.at(-1),
        }),
        ...(fullPrompt ? ['Full assignment from the main agent:', fullPrompt] : []),
      ].join('\n');
      const activation = await service.startActivation({
        provider: 'spawn',
        childId,
        label: item.title,
        ...(name ? { name } : {}),
        parent: agent,
        agentPreset: 'evolve-ptc',
        maxDepth: service.resolveMaxDepth(),
        agentOptions: route,
        prompt: [{ type: 'text', text: prompt }],
        signal: row.controller.signal,
        delivery: 'caller',
      });
      row.activation = activation;
      if (activation.childId !== childId || row.cancelled) {
        await activation.dispose();
        throw new Error('Child activation cancelled.');
      }
      const completion = activation.result.then(
        value => value,
        error => {
          warn(error);
          return { stopReason: 'error' };
        }
      );
      await board.phase(parent, id, childId, 'running', { name: activation.name });
      void completion.then(value => finish(row, value)).catch(warn);
      return { itemId: id, rev: item.rev, childId, name: activation.name };
    } catch (error) {
      stop(row);
      live.delete(childId);
      await board.phase(parent, id, childId, row.activation ? 'unknown' : 'stopped', {
        note: '未确认启动或已中断 / Start interrupted',
      });
      throw error;
    } finally {
      signal?.removeEventListener('abort', abort);
    }
  }

  async function invoke(agent, op, args = {}, signal) {
    check(api.enabled() && typeof op === 'string' && op.startsWith('work.'), 'Invalid work operation.');
    check(
      args &&
        typeof args === 'object' &&
        !Array.isArray(args) &&
        !['actor', 'from', 'owner', 'childId', 'leaderRev'].some(k => Object.hasOwn(args, k)),
      'Identity belongs to the host.'
    );
    const link = child(agent);
    if (link) {
      const row = link.work;
      validateChild(agent, row, agent.model.current());
      if (op === 'work.list') return overview(agent);
      check(args.itemId === row.itemId, 'Report only the assigned item.');
      return board.report(link.parent, op.slice(5), args, { childId: row.childId });
    }
    check(main(agent), 'Only a live main session may dispatch.');
    if (op === 'work.list') return overview(agent);
    if (op === 'work.create' || op === 'work.delegate') {
      const result = await board.create(agent.session, args);
      if (op === 'work.create' || result.duplicate) return result;
      return start(agent, result.itemId, result.rev, signal, args.name, args.summary);
    }
    if (op === 'work.start') return start(agent, args.itemId, args.expectRev, signal, args.name);
    if (op === 'work.review' || op === 'work.unblock') return board.report(agent.session, op.slice(5), args);
    throw new Error('Use work.list for available operations.');
  }
  async function command(agent, input) {
    check(main(agent) && input.sessionId === agent.session.id, 'Wrong conversation.');
    const session = agent.session;
    if (input.op === 'models')
      return {
        ...(input.workOnly ? {} : await policy.directory(session, input.refresh === true)),
        items: snapshot(session),
      };
    if (input.op === 'model-policy') {
      check(!configuring.has(session.id), 'Model permissions are being updated.');
      configuring.add(session.id);
      try {
        const next = await policy.set(session, input);
        for (const row of live.values())
          if (row.parent === session) {
            if (next.mode === 'off' || (row.permission === 'execute' && next.permission !== 'execute')) stop(row);
            else if (!policy.allowed(session, row.route, next)) {
              if (input.finishCurrent === true) row.finishing = true;
              else stop(row);
            }
          }
        recheck(session);
        return next;
      } finally {
        configuring.delete(session.id);
      }
    }
    if (input.op === 'model-reset') {
      check(!api.native.turns.active(session), 'Stop the running native turn first.');
      await journal.record(session, { op: 'forget' });
      return { reset: true };
    }
    const item = board.itemOf(session, input.itemId);
    check(item && item.rev === input.expectRev, 'Work item changed.');
    if (input.op === 'work-stop') {
      const row = live.get(item.native.childId);
      if (row) stop(row);
      else if (activeOps.includes(item.native.phase))
        await board.phase(session, item.id, item.native.childId, 'unknown', { note: '请核对之前的执行结果。' });
      return { stopping: !!row };
    }
    if (input.op === 'work-cancel')
      return board.report(
        session,
        'item.close',
        { itemId: item.id, expectRev: item.rev, text: '用户取消' },
        { byUser: true }
      );
    if (input.op === 'work-review')
      return board.report(
        session,
        'review',
        {
          itemId: item.id,
          expectRev: item.rev,
          deliveryId: input.deliveryId,
          text: input.text,
          verdict: input.verdict,
        },
        { byUser: true }
      );
    throw new Error('Unknown control.');
  }
  const runtime = {
    live,
    policy,
    board,
    child,
    validateChild,
    overview,
    snapshot,
    invoke,
    command,
    recheck,
    busy,
    hasOpen,
    awaitingReview,
  };
  installGuards(ctx, api, runtime, sandbox);
  ctx.on('session/disposed', session => {
    for (const row of live.values()) if (row.parent === session) stop(row);
  });
  ctx.on(
    'session/event',
    (session, event) => {
      if (
        [
          'plugin:dsh-deep-ptc-mode/task',
          'plugin:dsh-deep-ptc-mode/team',
          'user/message',
          'workspace-root/change',
          'sandbox/mode',
          'environment/change',
        ].includes(event.type) &&
        busy(session)
      )
        recheck(session);
    },
    { global: true }
  );
  ctx.effect(() => () => {
    for (const row of live.values()) stop(row);
  });
  return runtime;
}

function installGuards(ctx, api, runtime, sandbox) {
  const { policy, child, validateChild, board } = runtime;
  const deny = reason => ({ kind: 'deny', reason });
  const managed = s => {
    const parent = parentOfSession(ctx, s);
    if (!parent || !api.covers(parent)) return false;
    return Object.values(board.items(parent)).some(
      item =>
        item.native?.parent === parent.id && (item.native.childId === s.id || item.native.previous?.includes(s.id))
    );
  };
  // A user changes the allowlist in one session only. Never change DSH's global settings.
  ctx.on(
    'agent/pre-step',
    async (payload, next) => {
      const agent = payload.agent;
      const link = child(agent);
      if (!link) {
        if (isSubagentSession(agent?.session)) {
          const parent = parentOfSession(ctx, agent.session);
          if (
            parent &&
            api.enabled() &&
            api.covers(parent) &&
            (managed(agent.session) || policy.read(parent).mode !== 'inherit')
          )
            return { kind: 'reject' };
        }
        return next();
      }
      try {
        validateChild(agent, link.work, agent.model.current());
        if (link.work.permission === 'consult') {
          const mode = () => ctx.get('sandboxPolicy')?.resolve({ session: agent.session })?.mode;
          if (mode() !== 'read-only')
            (sandbox ?? (await importHost('@deepseek-ai/dsh-sandbox-policy'))).setSandboxMode(
              agent.session,
              'read-only'
            );
          check(mode() === 'read-only', 'Read-only sandbox unavailable.');
        }
        const decision = await next();
        validateChild(agent, link.work, agent.model.current());
        return decision;
      } catch (error) {
        ctx.logger?.warn?.('Deep Group child held: %s', error.message);
        return { kind: 'reject' };
      }
    },
    { global: true, prepend: true }
  );

  ctx.on(
    'tools/pre-execute',
    (exec, next) => {
      const agent = exec.agent,
        session = agent?.session;
      if (!session) return next();
      const link = child(agent);
      const name = exec.name,
        args = exec.arguments ?? {};
      if (link) {
        try {
          validateChild(agent, link.work, agent.model.current());
        } catch (error) {
          return deny(error.message);
        }
        if (
          [
            'subagent',
            'subagent_fork',
            'subagent_codex',
            'send_message',
            'team_task_create',
            'team_task_update',
          ].includes(name) ||
          (name === 'task' && args.action === 'assign') ||
          (name === 'deep_group' && args.action !== 'work')
        )
          return deny('Report to the parent through work.*; no onward delegation.');
        if (link.work.permission === 'consult') {
          if (name === 'deep_group' && args.action === 'work') return next();
          if (
            name === 'run_code' &&
            !args.sandbox_permissions &&
            ctx.get('sandboxPolicy')?.resolve({ session })?.mode === 'read-only'
          )
            return next();
          if (!args.sandbox_permissions && (readOnly.has(name) || (name === 'project_cards' && args.action === 'read')))
            return next();
          return deny('Read-only consultation. Return your findings or report a blocker.');
        }
        return next();
      }
      if (!api.enabled() || !api.covers(session)) return next();
      const p = policy.read(session);
      if (name === 'task' && args.action === 'complete' && args.verdicts?.length && runtime.hasOpen(session)) {
        return deny(
          'Review outstanding child deliveries or resolve blockers with deep_group action=work op=work.list first.'
        );
      }
      if (name === 'subagent' || name === 'subagent_fork' || name === 'subagent_codex') {
        if (p.mode === 'off') return deny('本次会话已关闭委派。 / Delegation disabled.');
        if (p.mode === 'selected' && name !== 'subagent')
          return deny('Use an authorized fresh subagent. Fork routes cannot enforce the selected model.');
        if (p.mode === 'inherit') {
          const target = args.provider ? args : policy.choices(session).fallback;
          if (channelOf(target?.provider) || name === 'subagent_codex')
            return deny('Grant CLI child access in Deep Group first.');
        }
      }
      if (
        p.mode !== 'inherit' &&
        (name === 'send_message' || (name === 'task' && args.action === 'assign' && args.child))
      ) {
        return deny('Use work.review or work.start on an authorized item; unmanaged follow-ups are disabled.');
      }
      if (p.mode !== 'inherit' && name === 'deep_group' && ['send_card', 'delegate_task'].includes(args.action)) {
        return deny('This conversation uses managed child work. Use action=work.');
      }
      return next();
    },
    { global: true, prepend: true }
  );

  ctx.on(
    'tools/execute',
    async (exec, next) => {
      const agent = exec.agent,
        session = agent?.session;
      if (!session || !api.enabled() || !api.covers(session)) return next();
      const p = policy.read(session);
      if (!['list_subagent_models', 'subagent'].includes(exec.name)) return next();
      const args = exec.arguments ?? {};
      try {
        if (exec.name === 'list_subagent_models') {
          if (
            p.mode === 'inherit' &&
            !channelOf(policy.choices(session).fallback?.provider) &&
            !policy.choices(session).configured?.some(r => channelOf(r.provider))
          )
            return next();
          const routes = policy
            .routes(session)
            .filter(r => (!args.provider || args.provider === r.provider) && (!args.model || args.model === r.model));
          return toolResult(JSON.stringify(routes));
        }
        if (p.mode === 'inherit') return next();
        if (p.mode === 'off') return toolError('Delegation disabled.');
        check(!args.agent_preset || args.agent_preset === 'evolve-ptc', 'Use the Evolve PTC preset for managed work.');
        const routes = policy.routes(session);
        const route = args.provider && args.model ? args : routes.length === 1 ? routes[0] : undefined;
        check(route && Boolean(args.provider) === Boolean(args.model), 'Choose an exact provider/model from work.list via work.delegate.');
        const result = await runtime.invoke(
          agent,
          'work.delegate',
          {
            opId: digest([session.id, exec.callId]),
            title: args.description,
            summary: args.prompt,
            provider: route.provider,
            model: route.model,
            reasoning_effort: args.reasoning_effort,
            name: args.name,
            permission: p.permission,
            acceptance: [args.prompt],
          },
          exec.signal
        );
        const name = result.name ?? board.itemOf(session, result.itemId)?.native?.name;
        if (!name) throw new Error('Check work.list before retrying.');
        return toolResult({ kind: 'activation', name });
      } catch (error) {
        return toolError(error.message);
      }
    },
    { global: true }
  );
}

function parentOfSession(ctx, session) {
  const parent = session?.header?.parentSession;
  return parent && ctx.get('agents')?.get(typeof parent === 'string' ? parent : parent.id)?.session;
}
