// One private stdio connection per probe or turn. Do not reuse a process across MCP grants.
import { spawn as nodeSpawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { cliEnvironment, spawnSpecFor, terminateChild } from './cli-process.mjs';
import { MCP_SERVER_PATH, composeTurnInput, mcpServerEnv } from './runner-context.mjs';

export async function withAcp({
  cli, cwd, pathDirs, spawn = nodeSpawn, env = process.env, args, label, signal, timeoutMs = 30000,
  onUpdate, onPermission, cancelling,
}, run) {
  signal?.throwIfAborted();
  const clean = cliEnvironment(env, pathDirs);
  for (const key of Object.keys(clean)) if (/^DEEP_GROUP_/iu.test(key)) delete clean[key];
  const spec = spawnSpecFor(cli, args, { cwd, env: clean });
  const proc = spawn(spec.command, spec.args, spec.options);
  const pending = new Map(), permissions = new Set();
  let closed, cancelTimer, buffer = '';
  const timer = setTimeout(() => close(new Error(label + ' ACP initialization timed out.')), timeoutMs);
  function close(error = new Error(label + ' ACP transport closed.'), graceful = false) {
    if (closed) return;
    closed = error;
    clearTimeout(timer);
    clearTimeout(cancelTimer);
    for (const row of pending.values()) row.reject(error);
    pending.clear();
    if (!graceful || !proc.stdin.writable) return terminateChild(proc);
    // EOF allows OpenCode to flush its native session and stop its stdio servers.
    proc.stdin.end();
    const kill = setTimeout(() => terminateChild(proc), 1500);
    kill.unref?.();
    proc.once('close', () => clearTimeout(kill));
  }
  function write(message) {
    if (closed || !proc.stdin?.writable) throw closed || new Error(label + ' ACP stdin closed.');
    proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');
  }
  function abort() {
    const sessionId = cancelling?.();
    const error = new Error(label + ' interrupted.');
    if (!sessionId) return close(error);
    // Let the agent stop its tools and settle session/prompt. Bound the wait in case it hangs.
    cancelTimer = setTimeout(() => close(error), 1000);
    try {
      write({ method: 'session/cancel', params: { sessionId } });
      for (const id of permissions) write({ id, result: { outcome: { outcome: 'cancelled' } } });
      permissions.clear();
    } catch { close(error); }
  }
  const rpc = (method, params) => new Promise((resolve, reject) => {
    const id = randomUUID();
    pending.set(id, { resolve, reject });
    try { write({ method, id, params }); }
    catch (error) { pending.delete(id); reject(error); }
  });
  async function receive({ id, method, params, error, result }) {
    if (closed) return;
    if (!method) {
      const row = pending.get(id);
      if (!row) return;
      pending.delete(id);
      if (error) row.reject(new Error(error.message || label + ' ACP request failed.'));
      else row.resolve(result);
    } else if (method === 'session/update') {
      onUpdate?.(params);
    } else if (id !== undefined && method === 'session/request_permission') {
      permissions.add(id);
      const optionId = signal?.aborted ? undefined : await onPermission?.(params);
      if (closed || !permissions.delete(id)) return;
      const outcome = optionId ? { outcome: 'selected', optionId } : { outcome: 'cancelled' };
      write({ id, result: { outcome } });
    } else if (id !== undefined) {
      write({ id, error: { code: -32601, message: 'Client capability not supported.' } });
    }
  }

  proc.on('error', close);
  proc.on('close', () => close());
  proc.stdin.on('error', close);
  proc.stderr?.resume?.();
  proc.stdout.setEncoding('utf8');
  proc.stdout.on('data', chunk => {
    buffer += chunk;
    let i;
    while ((i = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, i).trim();
      buffer = buffer.slice(i + 1);
      if (!line) continue;
      try { void receive(JSON.parse(line)).catch(close); }
      catch { close(new Error(label + ' invalid ACP response.')); }
    }
  });
  signal?.addEventListener('abort', abort, { once: true });
  try {
    signal?.throwIfAborted();
    const init = await rpc('initialize', {
      protocolVersion: 1,
      clientInfo: { name: 'deep-ptc', version: '1' },
      clientCapabilities: {},
    });
    return await run(rpc, init, () => clearTimeout(timer));
  } finally {
    signal?.removeEventListener('abort', abort);
    close(undefined, true);
  }
}

export function acpRunner(options, { member, label, args, configure, approval, canApprove, toolName, include, prompt }) {
  const { cwd, sessionId, bridge, initialSessionId = '', initialSettings, systemPrompt } = options;
  let nativeSessionId = initialSessionId;
  let current = { ...initialSettings };
  let active, stopped = false;
  const interrupt = () => active?.abort();
  return {
    id: member, cwd,
    get nativeSessionId() { return nativeSessionId; },
    configure(settings) { current = { ...current, ...settings }; },
    interrupt,
    stop() { stopped = true; interrupt(); },
    async send(text, { settings, signal: parent, onDelta, onTool, onSessionId, onTurnReady, deltaText } = {}) {
      if (active || stopped) throw new Error(label + ' runner busy or stopped.');
      parent?.throwIfAborted();
      const controller = active = new AbortController();
      const signal = parent ? AbortSignal.any([parent, controller.signal]) : controller.signal;
      const turn = { ...current, ...settings };
      const tools = [];
      const calls = new Map();
      let answer = '', prompting = false;
      const owns = p => prompting && !signal.aborted && p?.sessionId === nativeSessionId;
      function onUpdate(params) {
        if (!owns(params) || include?.(params.update) === false) return; // Ignore session/load replay.
        const u = params.update;
        if (u?.toolCallId && (u.sessionUpdate === 'tool_call' || u.sessionUpdate === 'tool_call_update')) {
          // A later permission request may contain just a toolCallId.
          if (['completed', 'failed'].includes(u.status)) calls.delete(u.toolCallId);
          else calls.set(u.toolCallId, { ...calls.get(u.toolCallId), ...u });
        }
        if (u?.sessionUpdate === 'agent_message_chunk' && u.content?.type === 'text' &&
            typeof u.content.text === 'string') {
          answer += u.content.text;
          onDelta?.(u.content.text, answer);
        } else if (u?.sessionUpdate === 'tool_call') {
          const name = String(toolName?.(u) || u.kind || 'tool');
          tools.push(name);
          onTool?.(name);
        }
      }
      async function onPermission(params) {
        if (!owns(params)) return;
        const deny = params.options?.find(o => o.kind === 'reject_once')?.optionId;
        if (!canApprove(turn)) return deny;
        const once = params.options?.find(o => o.kind === 'allow_once');
        if (!once?.optionId || !options.requestApproval) return deny;
        try {
          const details = approval({ ...calls.get(params.toolCall?.toolCallId), ...params.toolCall });
          if (!details) return deny;
          const decision = await options.requestApproval(details);
          if (owns(params)) return decision === 'once' ? once.optionId : deny;
        } catch { /* Expired or unavailable approvals fail closed. */ }
      }
      try {
        await withAcp({ ...options, args, label, signal, onUpdate, onPermission,
          cancelling: () => prompting && nativeSessionId }, async (rpc, init, ready) => {
          if (nativeSessionId && !init?.agentCapabilities?.loadSession)
            throw new Error(label + ' 不能恢复旧会话，请检查后重置连接。');
          const mcp = {
            name: 'deep_group', command: process.execPath, args: [MCP_SERVER_PATH],
            env: Object.entries(mcpServerEnv(bridge, sessionId, member)).map(([name, value]) => ({ name, value })),
          };
          const session = await rpc(nativeSessionId ? 'session/load' : 'session/new', {
            cwd, mcpServers: [mcp], ...(nativeSessionId ? { sessionId: nativeSessionId } : {}),
          });
          if (nativeSessionId && session?.sessionId && nativeSessionId !== session.sessionId)
            throw new Error(label + ' resumed a different session.');
          const id = nativeSessionId || session?.sessionId;
          if (typeof id !== 'string' || !id) throw new Error('Missing ' + label + ' session id.');
          await configure(rpc, id, session, turn);
          signal.throwIfAborted();
          ready();
          nativeSessionId = id;
          onSessionId?.(id);
          const input = prompt ? prompt(text, { systemPrompt, deltaText }) :
            composeTurnInput(text, { systemPrompt, deltaText, includeSystem: true });
          prompting = true;
          const result = rpc('session/prompt', { sessionId: id, prompt: [{ type: 'text', text: input }] });
          onTurnReady?.();
          const { stopReason } = await result;
          prompting = false;
          signal.throwIfAborted();
          if (stopReason !== 'end_turn') throw new Error(label + ': ' + stopReason);
        });
        return { nativeSessionId, text: answer, tools, interrupted: false };
      } catch (error) {
        if (signal.aborted) return { nativeSessionId, text: answer, tools, interrupted: true };
        throw error;
      } finally {
        prompting = false;
        active = undefined;
      }
    },
  };
}
