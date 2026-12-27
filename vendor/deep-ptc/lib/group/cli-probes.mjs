import { spawn as nodeSpawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cliEnvironment, spawnSpecFor, terminateChild } from './cli-process.mjs';
import { parseCodexCatalog, parseAntigravityAcpCatalog, parseAntigravityModelsOutput, parseClaudeCatalog } from './cli-catalogs.mjs';

function execTextAsync(cli, args, { cwd, env, spawn = nodeSpawn, timeoutMs = 6000, signal }) {
  return new Promise(resolve => {
    if (signal?.aborted) {
      resolve({ ok: false, stdout: '', stderr: 'Probe aborted.', aborted: true });
      return;
    }
    let settled = false;
    let child;
    let stdout = '';
    let stderr = '';
    const onAbort = () => finish({ ok: false, stdout, stderr: stderr || 'Probe aborted.', aborted: true });
    const finish = result => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener?.('abort', onAbort);
      terminateChild(child, 800);
      resolve(result);
    };
    const timer = setTimeout(() => finish({ ok: false, stdout, stderr, timedOut: true }), timeoutMs);
    timer.unref?.();
    signal?.addEventListener?.('abort', onAbort, { once: true });
    try {
      const spec = spawnSpecFor(cli, args, { cwd, env });
      child = spawn(spec.command, spec.args, spec.options);
    } catch (error) {
      finish({ ok: false, stdout: '', stderr: String(error?.message ?? error) });
      return;
    }
    child.stdout?.setEncoding?.('utf8');
    child.stderr?.setEncoding?.('utf8');
    child.stdout?.on('data', chunk => { stdout += String(chunk); });
    child.stderr?.on('data', chunk => { stderr += String(chunk); });
    child.on('error', error => finish({ ok: false, stdout, stderr: stderr || String(error?.message ?? error) }));
    child.on('exit', code => finish({ ok: code === 0, code, stdout, stderr }));
    try { child.stdin?.end(); } catch { /* ignore */ }
  });
}

function queryRpc(cli, args, { cwd, env, spawn, timeoutMs, label, signal }, query) {
  return new Promise(resolve => {
    if (signal?.aborted) {
      resolve({ error: `${label} probe aborted.`, aborted: true });
      return;
    }
    let settled = false;
    let child;
    let buf = '';
    let stderr = '';
    let nextId = 1;
    const pending = new Map();
    const onAbort = () => finish({ error: `${label} probe aborted.`, aborted: true });

    const finish = value => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener?.('abort', onAbort);
      for (const waiter of pending.values()) waiter.reject(new Error('closed'));
      pending.clear();
      terminateChild(child, 800);
      resolve(value);
    };
    const timer = setTimeout(() => finish({ error: stderr.trim() || label + ' probe timed out.' }), timeoutMs);
    timer.unref?.();
    signal?.addEventListener?.('abort', onAbort, { once: true });

    try {
      const spec = spawnSpecFor(cli, args, { cwd, env });
      child = spawn(spec.command, spec.args, spec.options);
    } catch (error) {
      finish({ error: String(error?.message ?? error) });
      return;
    }

    const rpc = (method, params) => new Promise((res, rej) => {
      if (!child?.stdin?.writable) { rej(new Error('stdin closed')); return; }
      const id = nextId++;
      pending.set(id, { resolve: res, reject: rej });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });

    child.stdout?.setEncoding?.('utf8');
    child.stderr?.setEncoding?.('utf8');
    child.stderr?.on('data', chunk => { stderr = (stderr + String(chunk)).slice(-1500); });
    child.stdout?.on('data', chunk => {
      buf += String(chunk);
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        let msg;
        try { msg = JSON.parse(line); } catch { continue; }
        if (msg.id !== undefined && pending.has(msg.id)) {
          const waiter = pending.get(msg.id);
          pending.delete(msg.id);
          if (msg.error) waiter.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
          else waiter.resolve(msg.result);
        }
      }
    });
    child.on('error', error => finish({ error: String(error?.message ?? error) }));
    child.on('exit', code => finish({ error: stderr.trim() || `${label} exited (${code})` }));
    child.stdin?.on?.('error', error => finish({ error: error.message }));
    const notify = method => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method }) + '\n');
    query(rpc, notify).then(finish, error => finish({ error: String(error?.message ?? error) }));
  });
}

export async function probeCodexOptions({ cli, cwd = process.cwd(), pathDirs = [], spawn = nodeSpawn, env = process.env, timeoutMs = 10_000, signal } = {}) {
  const probeEnv = cliEnvironment(env, pathDirs);
  const helpPromise = execTextAsync(cli, ['--help'], { cwd, env: probeEnv, spawn, timeoutMs: Math.min(5000, timeoutMs), signal });
  const rpcData = await queryRpc(cli, ['app-server', '--stdio'], {
    cwd, env: probeEnv, spawn, timeoutMs, label: 'Codex app-server', signal,
  }, async (rpc, notify) => {
    await rpc('initialize', {
      clientInfo: { name: 'deep-ptc-group-probe', title: 'Deep PTC Group Probe', version: '1.0.0' },
      capabilities: { experimentalApi: true, requestAttestation: false },
    });
    notify('initialized');
    const modelsData = [];
    let cursor;
    for (let page = 0; page < 5; page++) {
      const res = await rpc('model/list', cursor ? { cursor } : {});
      if (Array.isArray(res?.data)) modelsData.push(...res.data);
      if (!res?.nextCursor) break;
      cursor = res.nextCursor;
    }
    const configData = await rpc('config/read', {}).catch(() => ({}));
    const requirementsData = await rpc('configRequirements/read', {}).catch(() => ({}));
    return { modelsData, configData, requirementsData };
  });

  const helpRes = await helpPromise;
  const helpText = `${helpRes.stdout || ''}\n${helpRes.stderr || ''}`;
  const catalog = parseCodexCatalog({
    modelsData: rpcData.modelsData ?? [],
    configData: rpcData.configData,
    requirementsData: rpcData.requirementsData,
    helpText,
  });
  if (rpcData.error && catalog.models.length === 0) catalog.error = rpcData.error;
  return catalog;
}

export async function probeAntigravityOptions({ cli, cwd = process.cwd(), pathDirs = [], spawn = nodeSpawn, env = process.env, timeoutMs = 10_000, signal, native = false } = {}) {
  const probeEnv = cliEnvironment(env, pathDirs);
  const helpPromise = execTextAsync(cli, ['--help'], { cwd, env: probeEnv, spawn, timeoutMs: Math.min(5000, timeoutMs), signal });
  const acpSession = await queryRpc(cli, native ? ['acp','--sandbox','--include-default-customizations=false'] : ['acp'], {
    cwd, env: probeEnv, spawn, timeoutMs, label: 'Antigravity ACP', signal,
  }, async rpc => {
    await rpc('initialize', {
      protocolVersion: 1,
      clientInfo: { name: 'deep-ptc-group-probe', version: '1.0.0' },
      clientCapabilities: {},
    });
    return { sessionNew: await rpc('session/new', { cwd, mcpServers: [] }) };
  });
  const helpRes = await helpPromise;
  const helpText = `${helpRes.stdout || ''}\n${helpRes.stderr || ''}`;
  if (acpSession?.sessionNew) {
    const parsed = parseAntigravityAcpCatalog({ sessionNew: acpSession.sessionNew, helpText });
    if (parsed.models.length > 0) return parsed;
  }
  if (native) return { member:'antigravity', available:false, models:[], source:'unavailable' };
  if (signal?.aborted) {
    const fallback = parseAntigravityModelsOutput('', helpText);
    fallback.error = acpSession?.error || 'Antigravity probe aborted.';
    fallback.aborted = true;
    return fallback;
  }

  // Fallback to `agy models` TSV output if `agy acp` is unsupported or returned empty.
  const modelsRes = await execTextAsync(cli, ['models'], { cwd, env: probeEnv, spawn, timeoutMs: Math.min(8000, timeoutMs), signal });
  const fallback = parseAntigravityModelsOutput(modelsRes.stdout || '', helpText);
  if (!fallback.models.length && (acpSession?.error || modelsRes.stderr)) {
    fallback.error = acpSession?.error || modelsRes.stderr.trim();
  }
  return fallback;
}

export async function probeClaudeOptions({
  cli,
  native = false,
  cwd = process.cwd(),
  pathDirs = [],
  spawn = nodeSpawn,
  env = process.env,
  home = homedir(),
  readFile = p => readFileSync(p, 'utf8'),
  timeoutMs = 10_000,
  signal,
} = {}) {
  const probeEnv = cliEnvironment(env, pathDirs);
  let userSettings = {};
  try {
    userSettings = JSON.parse(readFile(join(home, '.claude', 'settings.json')));
  } catch { /* optional user settings */ }

  const helpPromise = execTextAsync(cli, ['--help'], { cwd, env: probeEnv, spawn, timeoutMs: Math.min(5000, timeoutMs), signal });

  const controlRes = await new Promise(resolve => {
    if (signal?.aborted) {
      resolve({ error: 'Claude initialize probe aborted.', aborted: true });
      return;
    }
    let settled = false;
    let child;
    let buf = '';
    let stderr = '';
    const onAbort = () => finish({ error: 'Claude initialize probe aborted.', aborted: true });

    const finish = value => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener?.('abort', onAbort);
      terminateChild(child, 800);
      resolve(value);
    };
    const timer = setTimeout(() => finish({ error: stderr.trim() || 'Claude initialize probe timed out.' }), timeoutMs);
    timer.unref?.();
    signal?.addEventListener?.('abort', onAbort, { once: true });

    try {
      const spec = spawnSpecFor(cli, ['--print', '--verbose', '--input-format', 'stream-json', '--output-format', 'stream-json',
        ...native ? ['--restricted','--strict-mcp-config','--no-session-persistence','--disable-slash-commands','--tools',''] : []], { cwd, env: probeEnv });
      child = spawn(spec.command, spec.args, spec.options);
    } catch (error) {
      finish({ error: String(error?.message ?? error) });
      return;
    }

    child.stdout?.setEncoding?.('utf8');
    child.stderr?.setEncoding?.('utf8');
    child.stderr?.on('data', chunk => { stderr = (stderr + String(chunk)).slice(-1500); });
    child.stdout?.on('data', chunk => {
      buf += String(chunk);
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        let msg;
        try { msg = JSON.parse(line); } catch { continue; }
        if (msg?.type === 'control_response' || Array.isArray(msg?.response?.models) || Array.isArray(msg?.models)) {
          finish({ initResponse: msg.response ?? msg });
          return;
        }
      }
    });
    child.on('error', error => finish({ error: String(error?.message ?? error) }));
    child.stdin?.on?.('error', error => finish({ error: error.message }));
    child.on('exit', code => finish({ error: stderr.trim() || `Claude probe exited (${code})` }));

    try {
      child.stdin?.write(JSON.stringify({
        type: 'control_request',
        request_id: 'deep-group-init',
        request: { subtype: 'initialize' },
      }) + '\n');
    } catch (error) {
      finish({ error: String(error?.message ?? error) });
    }
  });

  const helpRes = await helpPromise;
  const helpText = `${helpRes.stdout || ''}\n${helpRes.stderr || ''}`;
  const catalog = parseClaudeCatalog({
    initResponse: controlRes.initResponse,
    helpText,
    userSettings,
  });
  if (controlRes.error && catalog.models.length === 0) catalog.error = controlRes.error;
  return catalog;
}
