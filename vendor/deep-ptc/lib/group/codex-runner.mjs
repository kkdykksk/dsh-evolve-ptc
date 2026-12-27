import { spawn as nodeSpawn } from 'node:child_process';
import { buildCliSystemPrompt } from './group-bridge.mjs';
import { codexPermissionSpec } from './cli-options.mjs';
import { cliEnvironment, spawnSpecFor, terminateChild } from './cli-process.mjs';
import { BRIDGE_CLI_PATH, cliEnv, composeTurnInput, MCP_SERVER_PATH, mcpServerEnv } from './runner-context.mjs';

function tomlValue(value) {
  return JSON.stringify(value);
}

export function codexMcpOverrides(bridge, sessionId, versions = process.versions) {
  const env = mcpServerEnv(bridge, sessionId, 'codex', versions);
  return [
    '-c', `mcp_servers.deep_group.command=${tomlValue(process.execPath)}`,
    '-c', `mcp_servers.deep_group.args=${tomlValue([MCP_SERVER_PATH])}`,
    ...Object.entries(env).flatMap(([key, value]) => ['-c', `mcp_servers.deep_group.env.${key}=${tomlValue(value)}`]),
  ];
}

// Only trust the app-server's structured identity. Never parse the display message.
// Ordinary execution keeps the user's existing MCP behavior. Planning and silent
// execution use a narrower exception for the built-in team tool.
function allowTeamCall(params, scope) {
  const meta = params?._meta;
  if (params?.serverName !== 'deep_group' || meta?.tool_name !== 'deep_group_team') return false;
  const op = meta.tool_params?.op;
  if (typeof op !== 'string' || !op) return false;
  return scope === 'team' || ['native-plan','native-execute'].includes(scope) || (['propose', 'discussion'].includes(scope) && ['overview', 'system.guide', 'project.read'].includes(op)) ||
    (scope === 'propose' && op === 'task.propose');
}

export function codexElicitationResponse(params, scope) {
  if (params?._meta?.codex_approval_kind === 'mcp_tool_call' && (!scope || allowTeamCall(params, scope))) {
    return { action: 'accept', content: {}, _meta: null };
  }
  return { action: 'decline', content: null, _meta: null };
}

// Codex runs sandboxed (workspace-write) and asks before acting outside it. Since 2.8.7 each such request
// becomes a Deep Group card the user decides; these two translate between Codex's protocol (v2 and the
// legacy v1 requests) and the card's answers: 'once' | 'session' | 'reject' | 'cancel'.
export const CODEX_APPROVAL_METHODS = Object.freeze([
  'item/commandExecution/requestApproval', 'item/fileChange/requestApproval', 'item/permissions/requestApproval',
  'execCommandApproval', 'applyPatchApproval',
]);

/** What a Codex approval request asks for, as the card shows it. */
export function codexApprovalRequest(method, params = {}) {
  const text = value => (typeof value === 'string' ? value : '');
  if (method === 'item/commandExecution/requestApproval') {
    return { kind: 'command', command: text(params.command), cwd: text(params.cwd), reason: text(params.reason),
      network: params.networkApprovalContext ? true : undefined };
  }
  if (method === 'execCommandApproval') {
    return { kind: 'command', command: Array.isArray(params.command) ? params.command.join(' ') : text(params.command), cwd: text(params.cwd), reason: text(params.reason) };
  }
  if (method === 'item/fileChange/requestApproval') {
    return { kind: 'file', reason: text(params.reason), paths: params.grantRoot ? [text(params.grantRoot)] : [] };
  }
  if (method === 'applyPatchApproval') {
    const paths = Object.keys(params.fileChanges ?? {});
    return { kind: 'file', reason: text(params.reason), paths: params.grantRoot ? [text(params.grantRoot), ...paths] : paths };
  }
  const permissions = params.permissions ?? {};
  const fileSystem = permissions.fileSystem ?? {};
  const writes = [...(Array.isArray(fileSystem.write) ? fileSystem.write : []),
    ...(Array.isArray(fileSystem.entries) ? fileSystem.entries.filter(entry => entry?.access === 'write')
      .map(entry => text(entry.path?.path) || text(entry.path?.pattern) || JSON.stringify(entry.path?.value ?? '')).filter(Boolean) : [])];
  return { kind: 'permissions', cwd: text(params.cwd), reason: text(params.reason), paths: writes, network: permissions.network?.enabled === true || undefined };
}

/** Codex's response to an approval request, for the user's answer. */
export function codexApprovalResponse(method, params = {}, answer = 'reject') {
  const yes = answer === 'once' || answer === 'session';
  if (method === 'item/permissions/requestApproval') {
    const asked = params.permissions ?? {};
    const granted = yes ? { ...(asked.network ? { network: asked.network } : {}), ...(asked.fileSystem ? { fileSystem: asked.fileSystem } : {}) } : {};
    return { permissions: granted, scope: answer === 'session' ? 'session' : 'turn' };
  }
  if (method === 'execCommandApproval' || method === 'applyPatchApproval') {
    const decision = answer === 'once' ? 'approved' : answer === 'session' ? 'approved_for_session'
      : answer === 'cancel' ? 'abort' : { denied: { rejection: 'The user declined this request.' } };
    return { decision };
  }
  const decision = answer === 'once' ? 'accept' : answer === 'session' ? 'acceptForSession' : answer === 'cancel' ? 'cancel' : 'decline';
  return { decision };
}

// Items Codex reports that are not tool use.
const CODEX_NON_TOOL_ITEMS = new Set(['agentMessage', 'userMessage', 'reasoning']);
const SANDBOX_TYPE = { 'read-only': 'readOnly', 'workspace-write': 'workspaceWrite', 'danger-full-access': 'dangerFullAccess' };

export function createCodexRunner({ cli, cwd, sessionId, bridge, initialSessionId = '', initialSettings = {}, pathDirs = [], spawn = nodeSpawn, requestApproval, onQuota, onMcpStatus, strictResume = false, isolatedText = false, systemPrompt = buildCliSystemPrompt('codex', BRIDGE_CLI_PATH) }) {
  if (isolatedText && (bridge || initialSessionId)) throw new Error('Text-only calls cannot share a bridge or a thread.');
  let child;
  let threadId = initialSessionId || '';
  let systemSent = Boolean(initialSessionId);
  let currentSettings = { ...initialSettings };
  let appliedThreadKey = '';
  let overrideSandbox = false;
  let supportsApprovalsReviewer = true;
  let nextRpcId = 1;
  const pending = new Map();
  let activeTurn;
  let stderrTail = '';
  let mcpStatus = 'unknown';
  function setMcpStatus(value) {
    if (mcpStatus === value) return;
    mcpStatus = value;
    onMcpStatus?.(value);
  }

  function rejectAll(error) {
    for (const entry of pending.values()) entry.reject(error);
    pending.clear();
    if (activeTurn) {
      const turn = activeTurn;
      activeTurn = undefined;
      turn.reject(error);
    }
  }

  function closeProcess(error) {
    const current = child;
    child = undefined;
    setMcpStatus('unknown');
    rejectAll(error);
    terminateChild(current);
  }

  function sendRpc(method, params) {
    if (!child?.stdin?.writable) return Promise.reject(new Error('Codex app-server is not running.'));
    const id = nextRpcId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject, turn: method === 'turn/start' ? activeTurn : undefined });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }

  function sendNotification(method, params) {
    if (!child?.stdin?.writable) return;
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, ...(params === undefined ? {} : { params }) }) + '\n');
  }

  function respondServerRequest(id, result) {
    if (!child?.stdin?.writable) return;
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, result }) + '\n');
  }

  function handleLine(line) {
    let msg;
    try { msg = JSON.parse(line); } catch { return; }
    if (msg.method === 'account/rateLimits/updated') onQuota?.(msg.params?.rateLimits);
    if (msg.method === 'mcpServer/startupStatus/updated' && msg.params?.name === 'deep_group') {
      const status = msg.params.status;
      if (['starting', 'ready', 'failed', 'cancelled'].includes(status)) setMcpStatus(status === 'cancelled' ? 'failed' : status);
    }
    if (msg.id !== undefined && !msg.method) {
      const waiter = pending.get(msg.id);
      if (!waiter) return;
      pending.delete(msg.id);
      if (msg.error) waiter.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      else {
        // A response and an approval can be in the same stdout chunk. Bind the
        // turn synchronously before reading the next line, ahead of promise callbacks.
        if (waiter.turn && waiter.turn === activeTurn) rememberTurnId(msg.result?.turn?.id);
        waiter.resolve(msg.result);
      }
      return;
    }
    if (msg.id !== undefined && msg.method) {
      // Server-initiated approval / input requests: allow workspace operations smoothly or decline unsafe ones.
      if (CODEX_APPROVAL_METHODS.includes(msg.method)) {
        if (!activeTurn || (activeTurn.mcpScope && activeTurn.mcpScope !== 'native-execute') || activeTurn.signal?.aborted) {
          respondServerRequest(msg.id, codexApprovalResponse(msg.method, msg.params, 'reject'));
          return;
        }
        // The user decides on a card; without a way to ask, the request is declined.
        const request = codexApprovalRequest(msg.method, msg.params);
        activeTurn?.onTool?.('approval');
        void Promise.resolve()
          .then(() => (typeof requestApproval === 'function' ? requestApproval(request) : 'reject'))
          .catch(() => 'reject')
          .then(answer => respondServerRequest(msg.id, codexApprovalResponse(msg.method, msg.params, answer)));
      } else if (msg.method === 'item/tool/requestUserInput') {
        respondServerRequest(msg.id, { answers: {} });
      } else if (msg.method === 'mcpServer/elicitation/request') {
        const params = msg.params;
        const live = activeTurn && !activeTurn.signal?.aborted &&
          (params?.threadId === threadId || (!activeTurn.mcpScope && !params?.threadId)) &&
          ((activeTurn.turnId && params?.turnId === activeTurn.turnId) || (!activeTurn.mcpScope && !params?.turnId));
        const response = codexElicitationResponse(live ? params : undefined, activeTurn?.mcpScope);
        if (live && params?.serverName === 'deep_group' && response.action === 'decline') setMcpStatus('denied');
        respondServerRequest(msg.id, response);
      } else {
        respondServerRequest(msg.id, { action: 'decline', content: null, _meta: null });
      }
      return;
    }
    if (!msg.method || !activeTurn) return;
    const params = msg.params ?? {};
    if (msg.method === 'turn/started') {
      rememberTurnId(params.turn?.id);
      return;
    }
    if (msg.method === 'item/agentMessage/delta' || msg.method === 'agentMessage/delta') {
      const delta = typeof params.delta === 'string' ? params.delta : typeof params.text === 'string' ? params.text : '';
      if (delta) {
        activeTurn.streamed += delta;
        activeTurn.onDelta?.(delta, activeTurn.streamed);
      }
      return;
    }
    if (msg.method === 'item/started' && params.item?.type && !CODEX_NON_TOOL_ITEMS.has(params.item.type)) {
      const label = String(params.item.tool || params.item.name || params.item.type);
      activeTurn.tools.push(label);
      activeTurn.onTool?.(label);
      return;
    }
    if (msg.method === 'item/completed') {
      const item = params.item;
      if (item?.type === 'mcpToolCall' && item.server === 'deep_group') {
        if (item.status === 'completed' && !item.error && !item.result?.isError) setMcpStatus('ready');
        else if (item.error || item.status === 'failed' || item.result?.isError) {
          const denied = /approval|declined|permission denied/iu.test(item.error?.message ?? '');
          setMcpStatus(denied || mcpStatus === 'denied' ? 'denied' : 'callFailed');
        }
      }
      if (item?.type === 'agentMessage' && typeof item.text === 'string') {
        if (item.phase === 'final_answer') activeTurn.finalAnswer = item.text;
        else if (item.phase === 'partial_answer') activeTurn.partialAnswer = item.text;
        else if (item.phase == null) activeTurn.unphasedAnswer = item.text;
      }
      return;
    }
    if (msg.method === 'turn/completed') {
      const turn = activeTurn;
      activeTurn = undefined;
      const status = params.turn?.status;
      const answer = turn.finalAnswer ?? turn.partialAnswer ?? turn.unphasedAnswer ?? turn.streamed;
      if (status === 'failed') {
        const errMsg = params.turn?.error?.message || params.turn?.error?.codexErrorInfo || 'Codex turn failed';
        turn.reject(new Error(String(errMsg)));
      } else {
        turn.resolve({
          text: String(answer ?? '').trim(),
          nativeSessionId: threadId,
          interrupted: status === 'interrupted',
          tools: turn.tools,
        });
      }
    }
  }

  function rememberTurnId(id) {
    if (!activeTurn || !id || activeTurn.turnId) return;
    activeTurn.turnId = id;
    activeTurn.onTurnReady?.();
    if (activeTurn.signal?.aborted) void sendRpc('turn/interrupt', { threadId, turnId: id }).catch(() => {});
  }

  function threadSpecOf(settings, mcpScope) {
    const perm = codexPermissionSpec(settings?.permission);
    if (mcpScope === 'team') {
      perm.approvalPolicy = 'on-request';
      perm.approvalsReviewer = 'user';
    }
    const model = typeof settings?.model === 'string' ? settings.model.trim() : '';
    const effort = typeof settings?.effort === 'string' ? settings.effort.trim() : '';
    return {
      perm,
      model,
      effort,
      key: JSON.stringify({ cwd, model, permission: perm.id, policy: perm.approvalPolicy }),
      threadParams: includeReviewer => ({
        cwd,
        ...(model ? { model } : {}),
        approvalPolicy: perm.approvalPolicy,
        ...(includeReviewer && perm.approvalsReviewer ? { approvalsReviewer: perm.approvalsReviewer } : {}),
        sandbox: perm.sandbox,
      }),
      turnParams: (input, includeReviewer) => ({
        threadId,
        // A live thread/resume can report its previous sandbox. The actual
        // transition belongs to turn/start, including the return to discussion.
        ...(perm.sandbox === 'read-only' || overrideSandbox ? { sandboxPolicy: { type: SANDBOX_TYPE[perm.sandbox] } } : {}),
        input: [{ type: 'text', text: input, text_elements: [] }],
        ...(model ? { model } : {}),
        ...(effort ? { effort } : {}),
        approvalPolicy: perm.approvalPolicy,
        ...(includeReviewer && perm.approvalsReviewer ? { approvalsReviewer: perm.approvalsReviewer } : {}),
      }),
    };
  }

  const isReviewerFieldError = error =>
    /approvalsReviewer|approvals_reviewer|unknown field|invalid params/iu.test(String(error?.message ?? error));

  async function sendThreadRpc(method, extra, spec) {
    const include = supportsApprovalsReviewer && Boolean(spec.perm.approvalsReviewer);
    try {
      return await sendRpc(method, { ...extra, ...spec.threadParams(include) });
    } catch (error) {
      if (include && isReviewerFieldError(error)) {
        supportsApprovalsReviewer = false;
        return sendRpc(method, { ...extra, ...spec.threadParams(false) });
      }
      throw error;
    }
  }

  async function ensureStarted(onSessionId, spec) {
    if (child && mcpStatus === 'failed') closeProcess(new Error('Restarting the failed MCP connection.'));
    if (child && child.exitCode === null && threadId) {
      if (appliedThreadKey === spec.key) return;
      const resumed = await sendThreadRpc('thread/resume', { threadId, excludeTurns: true }, spec);
      if (resumed?.thread?.id) threadId = resumed.thread.id;
      appliedThreadKey = spec.key;
      overrideSandbox = resumed?.sandbox?.type !== SANDBOX_TYPE[spec.perm.sandbox];
      return;
    }
    stderrTail = '';
    setMcpStatus('starting');
    const args = [...isolatedText ? [] : codexMcpOverrides(bridge, sessionId), 'app-server', '--stdio'];
    const env = isolatedText ? cliEnvironment(process.env, pathDirs) : cliEnv(bridge, sessionId, 'codex', pathDirs);
    if (isolatedText) for (const key of Object.keys(env)) if (key.startsWith('DEEP_GROUP_')) delete env[key];
    const spawnSpec = spawnSpecFor(cli, args, { cwd, env });
    child = spawn(spawnSpec.command, spawnSpec.args, spawnSpec.options);

    const processForThread = child;
    const failed = error => {
      if (child !== processForThread) return;
      closeProcess(error);
    };
    child.stdin?.on?.('error', failed);
    let buf = '';
    child.stdout?.setEncoding?.('utf8');
    child.stdout?.on('data', chunk => {
      if (child !== processForThread) return;
      buf += String(chunk);
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (line) handleLine(line);
      }
    });
    child.stderr?.setEncoding?.('utf8');
    child.stderr?.on('data', chunk => {
      stderrTail = (stderrTail + String(chunk)).slice(-2000);
    });
    child.on('error', failed);
    child.on('exit', (code, signal) => {
      if (child !== processForThread) return;
      const reason = stderrTail.trim() || `Codex app-server exited (code=${code}, signal=${signal})`;
      rejectAll(new Error(reason));
      child = undefined;
      setMcpStatus('failed');
    });

    await sendRpc('initialize', {
      clientInfo: { name: 'deep-ptc-group', title: 'Deep PTC Group', version: '1.0.0' },
      capabilities: { experimentalApi: isolatedText, requestAttestation: false },
    });
    sendNotification('initialized');

    if (isolatedText) {
      const result = await sendRpc('thread/start', { model:spec.model, ephemeral:true, isolatedDynamicTools:true,
        environments:[], selectedCapabilityRoots:[], dynamicTools:[], baseInstructions:'Text only.', developerInstructions:systemPrompt });
      if (result?.isolatedDynamicTools !== true || result.thread?.ephemeral !== true || !result.thread?.id ||
          result.model !== spec.model || result.sandbox?.type !== 'readOnly' || result.instructionSources?.length) {
        throw new Error('Codex did not confirm an isolated tool-free model. / Codex 未确认无工具隔离，未发送任务。');
      }
      threadId = result.thread.id;
      systemSent = true;
      return;
    }

    if (threadId) {
      let resumed;
      try {
        resumed = await sendThreadRpc('thread/resume', { threadId }, spec);
      } catch (error) {
        if (appliedThreadKey || strictResume) throw error;
        threadId = '';
      }
      overrideSandbox = resumed?.sandbox?.type !== SANDBOX_TYPE[spec.perm.sandbox];
      if (resumed?.thread?.id) threadId = resumed.thread.id;
      if (threadId) appliedThreadKey = spec.key;
    }
    if (!threadId) {
      const started = await sendThreadRpc('thread/start', { ephemeral: false }, spec);
      overrideSandbox = false;
      threadId = started?.thread?.id || '';
      if (!threadId) throw new Error('Codex app-server did not return a thread id.');
      appliedThreadKey = spec.key;
      systemSent = false;
    }
    onSessionId?.(threadId);
  }

  return {
    id: 'codex',
    get cwd() { return cwd; },
    get nativeSessionId() { return threadId; },
    get mcpStatus() { return mcpStatus; },
    configure(settings = {}) {
      currentSettings = { ...currentSettings, ...settings };
    },
    async steer(text) {
      const turn = activeTurn;
      if (!turn?.turnId || turn.signal?.aborted) throw new Error('Codex turn is no longer active.');
      await sendRpc('turn/steer', {
        threadId, expectedTurnId: turn.turnId,
        input: [{ type: 'text', text, text_elements: [] }],
      });
    },
    async send(text, { deltaText = '', onDelta, onTool, onSessionId, onTurnReady, settings, signal, mcpScope } = {}) {
      if (settings) currentSettings = { ...currentSettings, ...settings };
      // Configuration changes during initialization apply to the following turn.
      const spec = threadSpecOf(currentSettings, mcpScope);
      signal?.throwIfAborted();
      // A turn has no ID during initialization. Abort the handshake itself if
      // stopped, including when the app-server never responds.
      const cancelStartup = () => closeProcess(new Error('Codex startup interrupted.'));
      signal?.addEventListener('abort', cancelStartup, { once: true });
      try { await ensureStarted(onSessionId, spec); }
      catch (error) {
        cancelStartup();
        if (!signal?.aborted) setMcpStatus('failed');
        throw error;
      } finally {
        signal?.removeEventListener('abort', cancelStartup);
      }
      signal?.throwIfAborted();
      const input = isolatedText ? text : composeTurnInput(text, { systemPrompt, deltaText, includeSystem: !systemSent });
      systemSent = true;
      return new Promise((resolve, reject) => {
        const turn = { signal, resolve, reject, onDelta, onTool, onTurnReady, mcpScope, streamed: '', tools: [], turnId: undefined };
        activeTurn = turn;
        const include = supportsApprovalsReviewer && Boolean(spec.perm.approvalsReviewer);
        sendRpc('turn/start', isolatedText ? {threadId,input:[{type:'text',text:input,text_elements:[]}],
          ...spec.effort ? {effort:spec.effort} : {} } : spec.turnParams(input, include))
          .catch(error => {
            if (!isolatedText && include && isReviewerFieldError(error)) {
              supportsApprovalsReviewer = false;
              return sendRpc('turn/start', spec.turnParams(input, false));
            }
            throw error;
          })
          .catch(error => {
            if (activeTurn === turn) {
              activeTurn = undefined;
              turn.reject(error);
            }
          });
      });
    },
    interrupt() {
      if (activeTurn?.turnId && threadId) {
        void sendRpc('turn/interrupt', { threadId, turnId: activeTurn.turnId }).catch(() => {});
      }
    },
    stop() { closeProcess(new Error('Codex runner stopped.')); },
  };
}
