// Session-scoped ACP transport for the DSH provider. The legacy agy --print runner
// remains available to pre-existing conversations. No prompt or token in argv.
import { spawn as nodeSpawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { cliEnvironment, spawnSpecFor, terminateChild } from '../group/cli-process.mjs';
import { MCP_SERVER_PATH, mcpServerEnv } from '../group/runner-context.mjs';

export function createAcpRunner({
  cli,
  cwd,
  sessionId,
  bridge,
  initialSessionId = '',
  pathDirs = [],
  spawn = nodeSpawn,
  requestApproval,
  systemPrompt,
}) {
  let nativeSessionId = initialSessionId,
    proc,
    busy = false,
    stopped = false,
    active,
    timer;
  const pending = new Map();
  function write(value) {
    if (!proc?.stdin?.writable || stopped) throw new Error('Antigravity transport stopped.');
    proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...value }) + '\n');
  }
  function close(error = new Error('Antigravity transport closed.')) {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    for (const [, row] of pending) row.reject(error);
    pending.clear();
    terminateChild(proc);
  }
  const rpc = (method, params) =>
    new Promise((resolve, reject) => {
      const id = randomUUID();
      pending.set(id, { resolve, reject });
      try {
        write({ method, id, params });
      } catch (error) {
        pending.delete(id);
        reject(error);
      }
    });
  async function incoming(message) {
    if (!message || stopped) return;
    const { id, method, params } = message;
    if (!method && pending.has(id)) {
      const reply = pending.get(id);
      pending.delete(id);
      if (message.error) reply.reject(new Error(message.error.message || 'Antigravity request failed.'));
      else reply.resolve(message.result);
      return;
    }
    const owns = active && params?.sessionId === nativeSessionId && !active.signal.aborted;
    if (method === 'session/update' && owns) {
      const update = params.update;
      if (update?.sessionUpdate === 'agent_message_chunk' && update.content?.type === 'text') {
        active.text += update.content.text;
        active.onDelta?.(update.content.text, active.text);
      } else if (update?.sessionUpdate === 'tool_call') {
        const label = String(update.kind || 'tool');
        active.tools.push(label);
        active.onTool?.(label);
      }
      return;
    }
    if (id === undefined) return;
    if (method === 'session/request_permission') {
      const choice = params?.options?.find(o => o.kind === 'allow_once');
      const asking = active;
      const allowed =
        owns &&
        choice &&
        active.writable &&
        (await requestApproval?.({
          title: params.toolCall?.title,
          kind: params.toolCall?.kind,
          input: params.toolCall?.rawInput,
        }).catch(() => 'reject')) === 'once';
      if (stopped) return;
      const grant = allowed && active === asking && !asking.signal.aborted;
      write({
        id,
        result: { outcome: grant ? { outcome: 'selected', optionId: choice.optionId } : { outcome: 'cancelled' } },
      });
      return;
    }
    write({ id, error: { code: -32601, message: 'Client capability not supported.' } });
  }
  async function configure(session, settings) {
    let options = session.configOptions ?? [];
    const option = category => options.find(row => row.id === category || row.category === category);
    const set = async (row, value) => {
      if (!row || row.currentValue === value) return;
      const result = await rpc('session/set_config_option', { sessionId: nativeSessionId, configId: row.id, value });
      options = result?.configOptions ?? [];
      if (!options.some(o => o.id === row.id && o.currentValue === value))
        throw new Error('Antigravity did not confirm ' + row.id + '.');
    };
    const model = option('model');
    if (model) {
      await set(model, settings.model);
      const effort = option('thought_level') ?? option('effort') ?? option('reasoning');
      if (settings.effort && !effort) throw new Error('Antigravity reasoning selection unavailable.');
      if (settings.effort) await set(effort, settings.effort);
    } else {
      const modelId = settings.model + (settings.effort ? '-' + settings.effort : '');
      if (!session.models?.availableModels?.some(m => m.modelId === modelId))
        throw new Error('Antigravity model unavailable.');
      await rpc('session/set_model', { sessionId: nativeSessionId, modelId });
    }
    const mode = option('mode');
    if (mode) await set(mode, settings.permission);
    else if (session.modes?.availableModes?.some(m => m.id === settings.permission))
      await rpc('session/set_mode', { sessionId: nativeSessionId, modeId: settings.permission });
    else throw new Error('Antigravity mode unavailable.');
  }
  const interrupt = () => {
    if (active) {
      try {
        write({ method: 'session/cancel', params: { sessionId: nativeSessionId } });
      } catch {}
    }
    close(new Error('Antigravity interrupted.'));
  };
  return {
    id: 'antigravity',
    cwd,
    get nativeSessionId() {
      return nativeSessionId;
    },
    interrupt,
    stop: close,
    async send(text, { settings, signal, onDelta, onTool }) {
      if (busy || stopped) throw new Error('Antigravity runner already used.');
      signal.throwIfAborted();
      busy = true;
      const env = cliEnvironment(process.env, pathDirs);
      for (const key of Object.keys(env)) if (key.startsWith('DEEP_GROUP_')) delete env[key];
      const args = ['acp', '--sandbox', '--include-default-customizations=false'];
      const spec = spawnSpecFor(cli, args, { cwd, env });
      proc = spawn(spec.command, spec.args, spec.options);
      signal.addEventListener('abort', interrupt, { once: true });
      let buffer = '';
      proc.stdout.setEncoding('utf8');
      proc.stderr?.resume?.();
      proc.stdout.on('data', data => {
        buffer += data;
        let i;
        while ((i = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, i).trim();
          buffer = buffer.slice(i + 1);
          if (!line) continue;
          try {
            void incoming(JSON.parse(line)).catch(close);
          } catch {
            close(new Error('Invalid ACP response.'));
          }
        }
      });
      proc.on('error', close);
      proc.stdin.on('error', close);
      proc.on('close', () => close());
      timer = setTimeout(() => close(new Error('Antigravity initialization timed out.')), 30000);
      try {
        const init = await rpc('initialize', {
          protocolVersion: 1,
          clientInfo: { name: 'deep-ptc', version: '1' },
          clientCapabilities: {},
        });
        if (initialSessionId && !init?.agentCapabilities?.loadSession)
          throw new Error('Antigravity 不能恢复旧会话，请检查后重置连接。');
        const mcp = {
          name: 'deep_group',
          command: process.execPath,
          args: [MCP_SERVER_PATH],
          env: Object.entries(mcpServerEnv(bridge, sessionId, 'antigravity')).map(([name, value]) => ({ name, value })),
        };
        const session = await rpc(initialSessionId ? 'session/load' : 'session/new', {
          cwd,
          mcpServers: [mcp],
          ...(initialSessionId ? { sessionId: initialSessionId } : {}),
        });
        nativeSessionId = initialSessionId || session?.sessionId;
        if (!nativeSessionId) throw new Error('Missing Antigravity session id.');
        await configure(session, settings);
        clearTimeout(timer);
        signal.throwIfAborted();
        active = { signal, onDelta, onTool, text: '', tools: [], writable: settings.permission === 'auto' };
        const result = await rpc('session/prompt', {
          sessionId: nativeSessionId,
          prompt: [{ type: 'text', text: systemPrompt + '\n' + text }],
        });
        if (result.stopReason !== 'end_turn') throw new Error('Antigravity: ' + result.stopReason);
        return { nativeSessionId, text: active.text, tools: active.tools, interrupted: false };
      } finally {
        active = undefined;
        signal.removeEventListener('abort', interrupt);
        close();
      }
    },
  };
}
