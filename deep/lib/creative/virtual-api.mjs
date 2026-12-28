// The virtual DSH's control surface: start, stop, restart, the launcher's state file, extra plugins,
// configuration, the DSH CLI inside the virtual home, test chats and the interface bridge.
// Every change happens in the virtual DSH's own temporary home; the user's real DSH is never touched.
// Split from lib/virtual-dsh.mjs, which still exports createApi.
import { fork, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROFILE, alive, cliCommand, killTree, virtualEnv } from './preview.mjs';
// Read as a namespace: a live update from a release before 2.5.7 links against a preview.mjs without
// removeTree, and a missing name there must skip the delete (the sweep below follows), not fail the import.
import * as previewModule from './preview.mjs';
import { sweepAll } from './virtual-home.mjs';
import { cancel as cancelTurn, chat, connect, sessions as listSessions, transcript } from './virtual-client.mjs';
import { answer as answerTurn, describePending, openInbox } from './virtual-inbox.mjs';
import { createUi } from './virtual-ui.mjs';
import { guarded, quietly, warnWith } from '../core/quiet.mjs';
import { APPROVAL_PREFIX } from './virtual-names.mjs';
import { LIVE, stateFile, readState, addedFile, readAdded, readStatus } from './virtual-status.mjs';
import { hostPath, stagePackage } from './virtual-package.mjs';

const PREVIEW = fileURLToPath(new URL('./preview.mjs', import.meta.url));

// Startup trouble worth telling the tester about; notices every DSH on this machine prints are left out.
const TROUBLE = /failed to import|startup failed|did not activate|cannot find (?:package|module)|\bError:|unhandled/iu;

function troubleIn(log) {
  return [...new Set(log.split(/\r?\n/u).filter(line => TROUBLE.test(line) && !/disabling profile plugin row/iu.test(line)).map(line => line.trim().slice(0, 300)))].slice(0, 8);
}

/** Run the DSH CLI against the virtual home without blocking the host. */
function runCli(args, root, timeoutMs = 300_000) {
  const cli = cliCommand(undefined);
  const quote = value => /[\s"&|<>^]/u.test(value) ? `"${value.replace(/"/gu, '""')}"` : value;
  const all = [...cli.args, ...args];
  return new Promise(done => {
    const childProcess = spawn(cli.shell ? quote(cli.command) : cli.command, cli.shell ? all.map(quote) : all,
      { cwd: join(root, 'workspace'), env: virtualEnv(root), shell: cli.shell, windowsHide: true });
    let output = '';
    const keep = chunk => { output = (output + chunk.toString()).slice(-20_000); };
    childProcess.stdout.on('data', keep);
    childProcess.stderr.on('data', keep);
    const timer = setTimeout(() => killTree(childProcess.pid), timeoutMs);
    childProcess.on('error', error => { clearTimeout(timer); done({ status: 1, output: String(error.message) }); });
    childProcess.on('exit', status => { clearTimeout(timer); done({ status: status ?? 1, output }); });
  });
}

export function createApi(options = {}) {
  const file = options.stateFile ?? stateFile();
  const start = options.spawn ?? ((script, argv, opts) => fork(script, argv, opts));
  const cliRun = options.run ?? runCli;
  // `options.process`: a launcher already running (tests).
  const runtime = { process: options.process };
  // The model's authorization is a quota of uses, granted on the approval card. A side-panel start
  // shares that one run with its conversation and grants no uses.
  const quotas = new Map();
  let shared;
  let owner = 'user';
  const usedCards = new Map();
  let approvalSeq = 0;

  function launch(extra) {
    let cli;
    try { cli = cliCommand(undefined); } catch (error) { throw new Error(String(error.message)); }
    const args = ['--state', file, '--cli', cli.args[0] ?? cli.command, ...extra];
    // The host may be Electron running as Node: the child needs the same mode to run a script.
    runtime.process = start(PREVIEW, args, { cwd: dirname(PREVIEW), env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, stdio: ['ignore', 'ignore', 'ignore', 'ipc'], windowsHide: true });
    const current = runtime.process;
    current.on?.('error', error => {
      if (runtime.process !== current) return;
      runtime.process = undefined;
      const failure = { state: 'failed', error: String(error.message), root: null, url: null };
      try {
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, JSON.stringify(failure));
      } catch (writeError) {
        options.logger?.warn?.('Virtual DSH launch failed (%s), status unavailable (%s)', error.message, writeError.message);
      }
    });
    current.on?.('exit', () => { if (runtime.process === current) runtime.process = undefined; });
    // Until the launcher writes its own state, the file must not show how the previous run ended.
    if (Number.isSafeInteger(current?.pid)) { try { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify({ state: 'preparing', pid: current.pid, childPid: null, root: null, url: null, error: null })); } catch { /* the launcher writes it */ } }
  }

  async function waitFor(states, timeoutMs = 240_000) {
    const until = Date.now() + timeoutMs;
    for (;;) {
      const status = readStatus(file);
      if (states.includes(status.state) || ['failed', 'stopped'].includes(status.state)) return status;
      if (Date.now() > until) return { ...status, error: status.error ?? 'timed out waiting for the virtual DSH' };
      await new Promise(done => setTimeout(done, 1500));
    }
  }

  // Sessions whose side panel shows the virtual DSH: each gets the status as it changes, pushed through
  // a session projection, whoever started the virtual DSH (the button, the tool or the shell).
  const watchers = new Set();
  let timer;
  let pushed;
  let shown;
  // The conversation whose model started it: its user gets the virtual DSH opened in the sidebar.
  let opener;
  // Runs from a timer: nothing may escape it, and a session the host refuses a record for (it threw,
  // synchronously or not) stops being watched (#49).
  const tick = () => guarded(() => {
    const current = readStatus(file);
    const status = opener && current.state !== 'stopped' ? { ...current, open: opener } : current;
    const hash = JSON.stringify(status);
    for (const session of watchers) {
      if (guarded(() => shown?.(session), () => watchers.delete(session)) === hash) continue;
      void quietly(() => pushed?.(session, status, hash), () => watchers.delete(session));
    }
  }, warnWith(options.logger, 'virtual DSH status update failed'));
  let client;
  const virtualClient = async () => {
    const status = readStatus(file);
    if (status.state !== 'running' || !status.url) throw new Error(`The virtual DSH is ${status.state}. Start it and wait for running first.`);
    if (client?.url !== status.url) {
      client?.inbox?.close();
      client = { url: status.url, connection: await connect(status.url) };
    }
    return client.connection;
  };
  // Opened with the first test message, so a question or approval raised there is seen and answerable.
  const inbox = async () => {
    const connection = await virtualClient();
    if (client.inbox === undefined || client.inbox.closed) client.inbox = (options.openInbox ?? openInbox)(connection);
    await client.inbox.ready;
    return client.inbox;
  };
  const withPending = async result => {
    if (result.outcome !== 'input-required') return result;
    let waiting = [];
    try {
      const box = await inbox();
      for (let attempt = 0; attempt < 10 && waiting.length === 0; attempt++) {
        waiting = box.list(result.session);
        if (waiting.length === 0) await new Promise(done => setTimeout(done, 200));
      }
    } catch { /* the conversation is still readable */ }
    return { ...result, waiting: waiting.map(describePending), next: 'Answer with virtual_dsh answer (session and answers or decision), or operate the interface with ui.' };
  };
  const ui = (options.createUi ?? createUi)(() => {
    const status = readStatus(file);
    if (status.state !== 'running' || !status.url || !status.root) throw new Error(`The virtual DSH is ${status.state}. Start it first.`);
    return { url: status.url, root: status.root };
  });

  const api = {
    /** Push status changes to `push(session, status, hash)` for subscribed sessions. */
    watch(current, push) { shown = current; pushed = push; },
    subscribe(session) {
      if (!session || watchers.has(session)) return;
      if (watchers.size >= 32) watchers.delete(watchers.values().next().value);
      watchers.add(session);
      timer ??= setInterval(tick, 2000);
      timer.unref?.();
      tick();
    },
    close() { if (timer) clearInterval(timer); timer = undefined; watchers.clear(); ui.close(); client?.inbox?.close(); },
    status: () => readStatus(file),
    /** The user opened it from this conversation's side panel: its model may test in that run. */
    share(sessionId) { shared = sessionId; owner = 'user'; },
    sharedWith: sessionId => !!sessionId && shared === sessionId,
    /** Who opened the running one: `user` (the side panel or the shell) or `model`. */
    openedBy: () => owner,
    quota(sessionId) { return sessionId ? quotas.get(sessionId) : undefined; },
    setQuota(sessionId, total, cardId = null) {
      if (!sessionId) return undefined;
      const quota = { total, remaining: total, cardId, at: Date.now() };
      quotas.set(sessionId, quota);
      return quota;
    },
    spend(sessionId) { const quota = quotas.get(sessionId); if (quota && quota.remaining > 0) quota.remaining -= 1; return quota; },
    cardUsed(sessionId, cardId) { return !!usedCards.get(sessionId)?.has(cardId); },
    markCard(sessionId, cardId) {
      if (!sessionId || !cardId) return;
      let used = usedCards.get(sessionId);
      if (used === undefined) { used = new Set(); usedCards.set(sessionId, used); }
      used.add(cardId);
    },
    nextApprovalId() { return APPROVAL_PREFIX + Date.now().toString(36) + '-' + (++approvalSeq); },

    /** Talk to the virtual DSH as a user would: a message in a (new) session, then the turn's events. */
    async chat(args) {
      const connection = await virtualClient();
      await inbox().catch(() => {});
      return withPending(await chat(connection, { ...args, cwd: args.cwd ?? (readStatus(file).root ? join(readStatus(file).root, 'workspace') : undefined) }));
    },
    /** Answer the question or approval that waits in a session there. */
    async answer(args) {
      if (!args.session) throw new Error('session: the session that waits');
      return withPending(await answerTurn(await virtualClient(), await inbox(), args));
    },
    /** One step in its web interface. */
    ui: args => ui.step(args),
    /** Open it in this conversation's sidebar once it runs. */
    showTo(session) { if (session?.id) { opener = { session: session.id, at: Date.now() }; api.subscribe(session); tick(); } },

    /** How a start or restart ended, with what the tester needs next. */
    report(status = readStatus(file)) {
      const log = (() => { try { return readFileSync(join(status.root, 'dsh.log'), 'utf8'); } catch { return ''; } })();
      if (status.state !== 'running') return { state: status.state, error: status.error ?? 'It did not reach running.', problems: troubleIn(log), next: 'Read logs for the full startup output, fix the cause, then start again.' };
      let deps = {};
      try { deps = JSON.parse(readFileSync(join(status.root, '.dsh', 'profiles', PROFILE, 'package.json'), 'utf8')).dependencies ?? {}; } catch { /* unknown */ }
      const name = status.package ? installedName(status.root, status.package) : null;
      const version = name && (() => { try { return JSON.parse(readFileSync(join(status.root, '.dsh', 'profiles', PROFILE, 'node_modules', name, 'package.json'), 'utf8')).version; } catch { return deps[name] ?? null; } })();
      return { state: 'running', ...name ? { testing: { name, version } } : {}, added: status.added ?? [], problems: troubleIn(log),
        next: 'Test with chat (preset evolve-ptc for an Evolve PTC conversation), answer what waits with answer, operate the interface with ui. It opens in the user’s right sidebar.' };
    },
    /** Wait for a start under way to settle. */
    async settled(timeoutMs) { return waitFor(['running'], timeoutMs); },
    async transcript(sessionId, limit) { if (!sessionId) throw new Error('session: a session id from chat or sessions'); return transcript(await virtualClient(), sessionId, limit); },
    async sessions() { return { sessions: await listSessions(await virtualClient()) }; },
    async cancel(sessionId) { if (!sessionId) throw new Error('session: the session to cancel'); return cancelTurn(await virtualClient(), sessionId); },

    /** Start a fresh virtual DSH, unless one is already running. */
    start({ package: pkg, credentials = true, by = 'user' } = {}) {
      const current = readStatus(file);
      if (!['stopped', 'failed'].includes(current.state)) return current;
      owner = by;
      if (by === 'model') shared = undefined;
      launch([...pkg ? ['--package', resolve(hostPath(pkg))] : [], ...credentials === false ? ['--no-credentials'] : []]);
      return { state: 'preparing' };
    },

    /** Stop it; `keep` leaves the environment for a restart. */
    stop({ keep = false } = {}) {
      const current = runtime.process;
      runtime.process = undefined;
      opener = undefined;
      shared = undefined;
      owner = 'user';
      ui.close();
      client?.inbox?.close();
      client = undefined;
      if (current?.connected) { try { current.send({ type: 'stop', keep }); return { state: keep ? 'restarting' : 'stopping' }; } catch { /* hard stop */ } }
      const state = readState(file);
      if (!state) return { state: 'stopped' };
      // The launcher first: otherwise it records its DSH's end as a failure.
      if (state.pid && alive(state.pid)) killTree(state.pid);
      if (state.childPid && LIVE.includes(state.state)) killTree(state.childPid);
      if (!keep) { try { writeFileSync(file, JSON.stringify({ ...state, state: 'stopped', url: null, error: null })); } catch { /* read as stopped: its process is gone */ } }
      // A hard stop skips the launcher's cleanup: forget the credentials now, sweep the rest.
      if (!keep && state.root) {
        for (const entry of ['.credentials.yaml', 'llm-deepseek']) { try { previewModule.removeTree?.(join(state.root, '.dsh', entry)); } catch { /* swept later */ } }
        setTimeout(() => { try { sweepAll(); } catch { /* next start */ } }, 2000).unref?.();
      }
      return { state: keep ? 'restarting' : 'stopping' };
    },

    /** Restart the running virtual DSH with its current environment and port. */
    async restart() {
      const state = readState(file);
      const status = readStatus(file);
      if (!status.root) throw new Error('No virtual DSH is running. Start one first.');
      if (runtime.process?.connected) runtime.process.send({ type: 'restart' });
      else {
        // Started elsewhere (the shell): replace its launcher, keeping the directory and the port.
        if (state.childPid) killTree(state.childPid);
        if (state.pid) killTree(state.pid);
        await new Promise(done => setTimeout(done, 1500));
        launch(['--reuse', status.root, ...state.port ? ['--port', String(state.port)] : []]);
      }
      await new Promise(done => setTimeout(done, 1000));
      return waitFor(['running']);
    },

    /** Install an extra plugin (a .tgz, a directory or an npm spec) and restart. */
    async addPlugin(spec) {
      const status = readStatus(file);
      if (!status.root) throw new Error('No virtual DSH is running. Start one first.');
      if (typeof spec !== 'string' || spec.trim() === '') throw new Error('spec: a .tgz path, a plugin directory or an npm package name');
      const path = hostPath(spec);
      const local = isAbsolute(path) || /^\.{1,2}[\\/]/u.test(path) ? await (options.stage ?? stagePackage)(path) : undefined;
      const target = local ?? spec.trim();
      const result = await cliRun(['plugin', '--profile', PROFILE, 'add', target], status.root);
      if (result.status !== 0) throw new Error(`Installing ${target} failed:\n${result.output.slice(-1500)}`);
      const name = installedName(status.root, target);
      writeFileSync(addedFile(status.root), JSON.stringify([...readAdded(status.root).filter(row => row.name !== name), { name, spec: target }], null, 1));
      return { ...await api.restart(), installed: name };
    },

    /** Remove a plugin from the virtual DSH and restart. */
    async removePlugin(name) {
      const status = readStatus(file);
      if (!status.root) throw new Error('No virtual DSH is running. Start one first.');
      if (typeof name !== 'string' || !/^(@[\w.-]+\/)?[\w.-]+$/u.test(name)) throw new Error('name: the installed package name');
      const result = await cliRun(['plugin', '--profile', PROFILE, 'remove', name], status.root);
      if (result.status !== 0) throw new Error(`Removing ${name} failed:\n${result.output.slice(-1500)}`);
      writeFileSync(addedFile(status.root), JSON.stringify(readAdded(status.root).filter(row => row.name !== name), null, 1));
      return { ...await api.restart(), removed: name };
    },

    /** The plugins the virtual DSH's profile depends on, and which of them were added here. */
    plugins() {
      const status = readStatus(file);
      if (!status.root) throw new Error('No virtual DSH is running. Start one first.');
      const pkg = JSON.parse(readFileSync(join(status.root, '.dsh', 'profiles', PROFILE, 'package.json'), 'utf8'));
      const added = new Set(readAdded(status.root).map(row => row.name));
      return { bundles: pkg.dsh?.profile?.bundles ?? [],
        plugins: Object.entries(pkg.dependencies ?? {}).map(([name, version]) => ({ name, version, added: added.has(name) })) };
    },

    /** The virtual DSH's configuration: the profile's cordis.patch.yml and the home's. */
    readConfig() {
      const status = readStatus(file);
      if (!status.root) throw new Error('No virtual DSH is running. Start one first.');
      const read = path => { try { return readFileSync(path, 'utf8'); } catch { return ''; } };
      return { profile: read(configPath(status.root, 'profile')), home: read(configPath(status.root, 'home')) };
    },

    /** Replace one configuration file after checking it parses as YAML, then restart. */
    async writeConfig(which, content) {
      const status = readStatus(file);
      if (!status.root) throw new Error('No virtual DSH is running. Start one first.');
      if (which !== 'profile' && which !== 'home') throw new Error('file: profile or home');
      if (typeof content !== 'string') throw new Error('content: the whole YAML file');
      try { yaml().load(content); } catch (error) { throw new Error(`Not valid YAML: ${error.message}`); }
      writeFileSync(configPath(status.root, which), content);
      return { ...await api.restart(), written: which };
    },

    /** The end of the virtual DSH's log. */
    logs(lines = 80) {
      const status = readStatus(file);
      if (!status.root) throw new Error('No virtual DSH is running. Start one first.');
      let text = '';
      try { text = readFileSync(join(status.root, 'dsh.log'), 'utf8'); } catch { /* nothing yet */ }
      const count = Number.isSafeInteger(lines) ? Math.min(Math.max(lines, 1), 400) : 80;
      return { log: text.split(/\r?\n/u).slice(-count).join('\n') };
    },
  };
  return api;
}

const configPath = (root, which) => which === 'profile' ? join(root, '.dsh', 'profiles', PROFILE, 'cordis.patch.yml') : join(root, '.dsh', 'cordis.patch.yml');

let yamlModule;

const yaml = () => (yamlModule ??= createRequire(import.meta.url)('js-yaml'));

/** The package name an add installed: read from the archive name, the directory or the spec. */
function installedName(root, target) {
  try {
    if (existsSync(join(target, 'package.json'))) return JSON.parse(readFileSync(join(target, 'package.json'), 'utf8')).name;
  } catch { /* fall through */ }
  const deps = (() => { try { return JSON.parse(readFileSync(join(root, '.dsh', 'profiles', PROFILE, 'package.json'), 'utf8')).dependencies ?? {}; } catch { return {}; } })();
  for (const [name, value] of Object.entries(deps)) if (String(value).includes(basename(target))) return name;
  return target.replace(/@[^@/]+$/u, '');
}
