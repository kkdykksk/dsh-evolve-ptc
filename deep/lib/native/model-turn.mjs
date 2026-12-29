// Bridge one DSH model step to one native CLI turn. A runner gets a fresh credential,
// and the native thread id is only reused for this exact session, role and route.
import { randomUUID } from 'node:crypto';
import { createCliRunner } from '../group/cli-runners.mjs';
import { sessionKind } from '../core/rc-host.mjs';
import { ownerOf } from '../project/workspace-owner.mjs';
import { allowChannel, capabilityKey, nativeInstructions, publicInput, stateFor } from './model-input.mjs';
import { nativeBridge } from './model-bridge.mjs';

function paused() {
  throw new Error('任务已暂停或授权已变化，未继续本机执行。 / Task paused or authorization changed.');
}

export function executionSettings({ member, model, effort, catalog }, writable) {
  if (member === 'codex') {
    const permission = writable
      ? 'workspace-write'
      : catalog.allowOnRequest === false
        ? 'read-only-silent'
        : 'read-only';
    if (
      (!writable && catalog.allowReadOnly === false) ||
      (writable && !catalog.permissions.some(p => p.id === 'workspace-write'))
    ) {
      throw new Error('CLI 策略不允许该权限模式。 / Unsupported Codex permission.');
    }
    return { model, effort, permission };
  }
  if (member === 'claude' && catalog.restricted) {
    const permission = writable ? 'acceptEdits' : 'plan';
    if (!catalog.permissions.some(p => p.id === permission))
      throw new Error('Claude permission unavailable. / 当前 Claude 策略不可用。');
    return { model, effort, permission };
  }
  if (member === 'antigravity' && catalog.source === 'agy-acp')
    return { model, effort, permission: writable ? 'auto' : 'plan' };
  if (member === 'opencode' && catalog.source === 'opencode-acp') {
    const permission = writable ? 'build' : 'plan';
    if (!catalog.permissions?.some(p => p.id === permission))
      throw new Error('OpenCode 模式不可用。 / Missing OpenCode mode: ' + permission);
    return { model, effort, permission };
  }
  throw new Error('Unsupported CLI permission or transport. / 无法确认当前 CLI 的权限或通信协议。');
}

export function createNativeTurns({
  ctx,
  api,
  team,
  journal,
  directory,
  runnerFactory = createCliRunner,
  connect = allowChannel,
  bridgeFactory = nativeBridge,
}) {
  const running = new Map();
  const agentFor = id => ctx.get('agents')?.get(id);
  const job = agent => {
    if (!agent || !api.enabled()) throw new Error('Deep Group disabled or session unavailable.');
    if (api.covers(agent.session)) return { role: 'main', parent: agent.session };
    const allowed = api.collaboration?.child(agent);
    if (sessionKind(agent.session) === 'subagent' && allowed) return allowed;
    throw new Error('请选择深度 PTC 主会话或已获授权的子代理。 / CLI route unavailable for this session.');
  };
  function check(agent, parent, work, bound, request) {
    const session = agent.session;
    if (agentFor(session.id) !== agent || !api.enabled() || !api.covers(parent)) paused();
    const info = api.manager.workspaceInfoOf(session);
    if (!info?.localAvailable || !info.cwd) throw new Error('本机 CLI 需要本地工作目录。 / Local workspace required.');
    const authority = team?.service?.authority(parent);
    const execution = authority?.execution ?? api.manager.executionOf(parent);
    const task = authority?.task;
    const leader = team?.service?.stateOf(parent)?.leader;
    const taskReady = task?.enabled === false || task?.status === 'confirmed';
    if (work) api.collaboration.validateChild(agent, work, request);
    if (execution?.state === 'paused' || (execution?.state === 'unavailable' && task?.enabled !== false)) paused();
    const sandbox = ctx.get('sandboxPolicy')?.resolve({ session })?.mode;
    const plan = agent.ctx?.get?.('planMode')?.get?.(agent);
    if (
      ['deep-group-antigravity', 'deep-group-opencode'].includes(request.provider) &&
      (sandbox === 'read-only' || !sandbox || plan?.active || plan?.pending)
    ) {
      throw new Error('此 CLI 的计划模式无法保证严格只读。 / Use a read-only capable model.');
    }
    const writable =
      taskReady &&
      execution?.state === 'ready' &&
      (!leader || leader === 'dsh') &&
      !team?.governs?.(parent) &&
      !plan?.active &&
      !plan?.pending &&
      (!work || work.permission === 'execute') &&
      (sandbox === 'workspace-write' || sandbox === 'danger-full-access');
    const workspace = ownerOf(ctx, session)?.id;
    if (work && ownerOf(ctx, parent)?.id !== workspace) paused();
    if (
      bound &&
      (bound.cwd !== info.cwd ||
        bound.workspace !== workspace ||
        (bound.writable && (!writable || bound.task !== task?.version)))
    )
      paused();
    return { cwd: info.cwd, workspace, writable, task: task?.version };
  }

  async function send(request, { text, tool }) {
    const agent = agentFor(request.sessionId);
    const { role, parent, work } = job(agent);
    const session = agent.session;
    if (running.has(session.id)) throw new Error('此对话已有一个 CLI 回合。 / CLI turn already running.');
    const controller = new AbortController();
    const signal = request.signal ? AbortSignal.any([request.signal, controller.signal]) : controller.signal;
    const entry = { controller, parent, agent };
    running.set(session.id, entry);
    let bridge, runner, started, key;
    const attempt = randomUUID();
    const record = (op, extra = {}) => journal.record(session, { op, key, attempt, ...extra });
    const cancel = () => {
      try {
        runner?.interrupt?.();
      } finally {
        runner?.stop?.();
      }
    };
    signal.addEventListener('abort', cancel, { once: true });
    try {
      signal.throwIfAborted();
      const bound = check(agent, parent, work, undefined, request);
      const validate = () => {
        signal.throwIfAborted();
        if (running.get(session.id) !== entry) paused();
        return check(agent, parent, work, bound, request);
      };
      entry.validate = validate;
      const route = await directory.exact(request, signal, bound.cwd);
      validate();
      key = capabilityKey(ctx, session, request, route.cli, bound.cwd, role);
      const previous = journal.read(session).threads[key];
      if (previous?.pending || previous?.phase === 'unknown')
        throw new Error('上一回合结果待核对，请检查执行结果并在 Deep Group 中重置连接。 / Previous outcome unknown.');
      const history = request.messages.some(m => m.role === 'assistant');
      const includeHistory =
        previous?.includeHistory ?? (work ? false : await connect(ctx, agent, request, signal, history));
      validate();
      const input = publicInput(request.messages, request, previous, includeHistory);
      const overview = () => stateFor(ctx, parent, role, api.collaboration?.overview(agent));
      const settings = executionSettings(route, bound.writable);
      if (!bound.writable && ['antigravity', 'opencode'].includes(route.member) && work) paused();
      const initialSessionId = input.resume ? previous.nativeSessionId : '';
      bridge = await bridgeFactory({
        agent,
        route,
        signal,
        validate,
        overview,
        includeHistory,
        work: api.collaboration && ((op, args) => api.collaboration.invoke(agent, op, args, signal)),
      });
      validate();
      const requestApproval = async details => {
        validate();
        if (work || !bound.writable) return 'reject';
        const response = await ctx
          .get('approval')
          ?.request({
            agent,
            signal,
            toolName: 'Deep Group · ' + route.member,
            reason: '仅批准本次 CLI 请求 / One native action\n' + JSON.stringify(details),
          });
        validate();
        return response === 'allowed-once' ? 'once' : 'reject';
      };
      runner = runnerFactory(route.member, {
        cli: route.cli,
        cwd: bound.cwd,
        bridge,
        sessionId: session.id,
        initialSessionId,
        systemPrompt: nativeInstructions(role),
        strictResume: true,
        initialSettings: settings,
        pathDirs: api.manager.getPathDirs(),
        requestApproval,
        onQuota: data => team?.quota?.(parent, route.member, data),
      });
      await record('start', { provider: request.provider, model: request.model, input: input.last, includeHistory });
      if (journal.read(session).threads[key]?.attempt !== attempt)
        throw new Error('Cannot reserve the native request.');
      started = true;
      const saved = await ctx.get('sessions')?.flush?.(session);
      if (saved === false) throw new Error('DSH 未保存本次调用，已停止发送。 / Native request was not persisted.');
      validate();
      const payload = JSON.stringify({
        ...overview(),
        access: bound.writable ? 'workspace-write' : 'discussion',
        history: input.history,
        request: input.request,
      });
      const result = await runner.send(payload, {
        settings,
        signal,
        mcpScope: bound.writable ? 'native-execute' : 'native-plan',
        onDelta: delta => {
          if (!signal.aborted) text(delta);
        },
        onTool: label => {
          if (signal.aborted) return;
          tool(label);
          void record('tool', { label: String(label).slice(0, 120) }).catch(() => {});
        },
      });
      signal.throwIfAborted();
      if (result?.interrupted) throw new Error('CLI interrupted.');
      await record('finished', { nativeSessionId: result.nativeSessionId || runner.nativeSessionId || '' });
      await ctx.get('sessions')?.flush?.(session);
      started = false;
      return result.text ?? '';
    } catch (error) {
      if (started) await record(signal.aborted ? 'stopped' : 'unknown').catch(() => {});
      throw error;
    } finally {
      signal.removeEventListener('abort', cancel);
      if (running.get(session.id) === entry) running.delete(session.id);
      try {
        runner?.stop?.();
      } finally {
        bridge?.revoke?.(session.id);
        await bridge?.close?.();
      }
    }
  }
  return {
    send,
    active: session => running.has(session.id),
    stop(id) {
      running.get(id)?.controller.abort();
    },
    recheck(parent) {
      for (const row of running.values())
        if (row.parent === parent) {
          try {
            row.validate?.();
          } catch {
            row.controller.abort();
          }
        }
    },
    dispose() {
      for (const { controller } of running.values()) controller.abort();
    },
  };
}
