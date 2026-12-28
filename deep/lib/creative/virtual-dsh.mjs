// Virtual DSH control: the side panel's button and the model's virtual_dsh tool share this runtime.
//
// The panel starts, stops and opens a virtual DSH (lib/preview.mjs). The tool also installs and
// removes extra plugins, reads and writes its configuration, restarts it and reads its log. Every
// change happens inside the virtual DSH's own temporary home; the user's real DSH is never touched.
// One state file is shared with a virtual DSH the model started through the shell.
//
// The tool posts an approval card in the chat for a start count the user can adjust; the click grants
// a quota of uses. One use is from opening the virtual DSH to closing it: restarts and new builds in
// between cost nothing. The side panel's button is the user's own channel and spends none of it; what the
// user opened there, this conversation's model may test in but not close. Only one exists at a time. The launcher
// is a child of the host, stopped when the host stops; anything a hard stop leaves behind is swept on
// the next start or load.
//
// Nothing here waits inside run_code, whose budget an approval, an install or a test turn outlasts. Work
// that takes longer than a moment becomes an operation: the call returns, the next step waits for it
// (lib/interaction/busy.mjs) like it does for a card, and the result arrives as a message.
import { isSubagentSession } from '../interaction/subagent-interaction.mjs';
import { creativeOn, creativeReady } from './creative-state.mjs';
import { gated } from '../core/gate.mjs';
import { NO_SESSION, WRONG_MODE, coded } from '../cards/model-view.mjs';
import { sweepAll } from './virtual-home.mjs';
import { isDeepPtcSession } from '../core/session-preset.mjs';
import { offer, isSide } from '../core/rc-host.mjs';
import { importHost } from '../core/host.mjs';
import { registerProjection, startLayer } from '../core/layer.mjs';
import { VIRTUAL_COMMAND, VIRTUAL_TOOL, VIRTUAL_KEY, VIRTUAL_EVENT } from './virtual-names.mjs';
import { LIVE, stateFile, readStatus } from './virtual-status.mjs';
import { createOperations, VIRTUAL_SOURCE } from './virtual-operations.mjs';
import { hostPath, stagePackage } from './virtual-package.mjs';
import { createApi } from './virtual-api.mjs';
import { NEEDS_GRANT, NOT_AUTHORIZED, grantFor } from './virtual-approval.mjs';

// The parts live in virtual-names, -status, -operations, -package, -api and -approval; the names this
// file exported before the split are still exported here for importers and older releases in memory.
export { VIRTUAL_COMMAND, VIRTUAL_TOOL, VIRTUAL_KEY, VIRTUAL_EVENT, stateFile, readStatus, VIRTUAL_SOURCE, createOperations,
  hostPath, stagePackage, createApi };

/** The runtime the preset row's tool uses; set once the profile-level layer is installed. */
export const virtualRuntime = { api: undefined, operations: undefined };

/**
 * @param options - `{ enabled, watch, spawn, stateFile, run }`: the deep creative mode setting, its
 *   subscription, and test seams for starting the launcher and running the DSH CLI.
 */
export function apply(ctx, options = {}) {
  return startLayer(ctx, { name: 'deep-ptc-virtual-dsh', inject: ['commands', 'sessionProjections'], apply: async child => {
    // Leftovers from a run the host could not stop cleanly.
    try { sweepAll(); } catch (error) { child.logger?.warn?.('Deep PTC: virtual DSH sweep failed (%s)', error.message); }
    const records = options.records ?? (await importHost('@deepseek-ai/dsh-session-store')).appendPluginRecord;
    const parse = value => { if (value === null || typeof value !== 'object' || value.v !== 1) throw new Error('Invalid virtual DSH state'); return value; };
    const projection = await registerProjection(child, { key: VIRTUAL_KEY, stateVersion: 1, stateSchema: { parse },
      init: () => ({ v: 1, status: { state: 'unknown' }, hash: '' }),
      apply: (state, event) => event.type === VIRTUAL_EVENT && event.data?.v === 1 ? event.data : state,
      wire: { viewSchema: { parse }, view: state => state, summary: false } });
    const api = createApi({ logger: child.logger, ...options });
    api.watch(session => projection.stateOf(session)?.hash, (session, status, hash) => records(session, VIRTUAL_EVENT, { v: 1, status, hash }));
    virtualRuntime.api = api;
    const operations = createOperations({ logger: child.logger });
    virtualRuntime.operations = operations;
    child.effect(() => () => { api.close(); api.stop(); operations.dispose(); if (virtualRuntime.api === api) virtualRuntime.api = undefined; });
    child.effect(() => child.on('session/event', (session, event) => {
      if (event?.type === 'turn/end' && event.data?.reason?.kind === 'aborted') virtualRuntime.operations.mute(session.id);
    }));
    gated(child, options.enabled, options.watch, () => child.commands.register({ name: VIRTUAL_COMMAND, recordInput: false,
      description: '虚拟 DSH 环境 / Virtual DSH',
      handler: ({ agent, rawInput }) => command(child, api, agent, rawInput) }), 'Deep PTC: virtual DSH');
    // Profile-level, so switching deep creative mode on gives running Deep PTC conversations the tool too.
    child.inject(['tools'], scope => gated(scope, options.enabled, options.watch, () => offer(scope,
      virtualToolDefinition(virtualRuntime, { approval: () => scope.get?.('approval') }),
      agent => !isSide(agent?.session) && isDeepPtcSession(scope, agent?.session) && !isSubagentSession(agent.session) && (!creativeReady() || creativeOn(agent?.session))), 'Deep PTC: virtual DSH tool'));
  } }, 'Deep PTC: the virtual DSH controls are off (%s)');
}

const answer = status => ({ kind: 'success', text: coded('virtual', JSON.stringify(status)) });

/** The panel's command: status, start and stop. */
export function command(ctx, api, agent, rawInput) {
  if (!agent?.session) return { kind: 'error', text: NO_SESSION };
  if (isSide(agent.session) || !isDeepPtcSession(ctx, agent.session)) return { kind: 'error', text: WRONG_MODE };
  if (creativeReady() && !creativeOn(agent.session)) return { kind: 'error', text: 'Deep creative mode is off in this conversation. Turn it on in the side panel first.' };
  let request;
  try { request = JSON.parse(String(rawInput ?? '')); } catch { return { kind: 'error', text: 'Invalid request. / 无效的请求。' }; }
  api.subscribe?.(agent.session);
  try {
    if (request?.op === 'status') return answer(api.status());
    if (request?.op === 'stop') return answer(api.stop());
    if (request?.op === 'start') {
      const before = api.status?.().state;
      const status = api.start({ credentials: request.credentials !== false });
      // The user's own channel: the model may test in this run, and its granted uses stay untouched.
      if (before === undefined || before === 'stopped' || before === 'failed') api.share?.(agent.session.id);
      return answer(status);
    }
  } catch (error) { return { kind: 'error', text: String(error?.message ?? error) }; }
  return { kind: 'error', text: 'Invalid request. / 无效的请求。' };
}

const LABELS = { start: 'start', restart: 'restart', add_plugin: 'add plugin', remove_plugin: 'remove plugin', write_config: 'write configuration', chat: 'chat', answer: 'answer', ui: 'interface step', cancel: 'cancel' };
// The host accepts lossless JSON only: undefined fields are left out.
const lossless = value => value === undefined ? null : JSON.parse(JSON.stringify(value));

/** The work behind one action, run inside an operation. */
async function perform(api, args, exec, options) {
  const session = exec.agent.session;
  // One use is from opening to closing, so only opening spends: what changes a running one is free.
  const uses = () => { const quota = api.quota?.(session.id); return quota ? { uses_left: quota.remaining } : {}; };
  const opened = status => { if (status?.state === 'running') api.spend?.(session.id); return { ...api.report(status), ...uses() }; };
  const reported = async result => ({ ...api.report(result), ...result.installed ? { installed: result.installed } : {}, ...result.removed ? { removed: result.removed } : {}, ...result.written ? { written: result.written } : {} });
  switch (args.action) {
    case 'start': {
      const before = api.status();
      const staged = args.package === undefined ? undefined : await (options.stage ?? stagePackage)(args.package);
      if (before.state === 'running') {
        api.showTo(session);
        // A running virtual DSH takes the new build in place instead of being started over.
        return staged === undefined ? { ...api.report(before), opened_by: api.openedBy?.() ?? 'user', ...uses() } : reported(await api.addPlugin(staged));
      }
      if (!LIVE.includes(before.state)) { api.start({ package: staged, credentials: args.credentials, by: 'model' }); api.showTo(session); return opened(await api.settled()); }
      // Someone is opening it already: join that run.
      api.showTo(session);
      return api.report(await api.settled());
    }
    case 'restart': return reported(await api.restart());
    case 'add_plugin': return reported(await api.addPlugin(args.spec));
    case 'remove_plugin': return reported(await api.removePlugin(args.name));
    case 'write_config': return reported(await api.writeConfig(args.file, args.content));
    case 'chat': return api.chat({ message: args.message, session: args.session, preset: args.preset, waitSeconds: args.wait_seconds });
    case 'answer': return api.answer({ session: args.session, decision: args.decision, answers: args.answers, waitSeconds: args.wait_seconds });
    case 'ui': return api.ui({ do: args.do, session: args.session, ref: args.ref, text: args.text, key: args.key });
    case 'cancel': return api.cancel(args.session);
    default: throw new Error('Unknown action');
  }
}

/** The virtual_dsh tool, bound to the shared runtime at call time. */
export function virtualToolDefinition(runtime = virtualRuntime, options = {}) {
  let fallback;
  return {
    name: VIRTUAL_TOOL,
    resident: true,
    description: 'Start, operate and test in the virtual DSH: a fresh DSH with the same host version, plugins, skills and settings as the user\'s, without their sessions or memory. start boots it and waits until it runs; pass package (a .tgz or a plugin directory, which is packed for you) to test a build, also while it is running to replace the build. restart, add_plugin, remove_plugin, list_plugins, read_config, write_config, logs, stop. chat sends a message as the user would and returns that turn: replies, tool calls, results, errors, and what waits for an answer; answer replies to a question or approval that waits there; transcript, sessions and cancel inspect and stop its conversations. ui operates its web interface in a browser: do open, read, click, type, press, screenshot. The first start posts an approval card with a number of uses the user can adjust. One use is from start to stop; restarts and new builds in between are free. Debugging usually takes several, so ask for enough at once (starts). Only one virtual DSH exists at a time; the user may open one from the side panel, which costs you nothing and is theirs to close. A call that takes longer than a moment returns an operation: end the program; the next step waits and starts with the result. Never poll. The user sees it in the side panel and it opens in their right sidebar.',
    parameters: { type: 'object', additionalProperties: false, required: ['action'], properties: {
      action: { type: 'string', enum: ['status', 'start', 'stop', 'restart', 'add_plugin', 'remove_plugin', 'list_plugins', 'read_config', 'write_config', 'logs', 'chat', 'answer', 'ui', 'transcript', 'sessions', 'cancel'] },
      package: { type: 'string', description: 'start: absolute path of a built .tgz or of the plugin\'s directory.' },
      credentials: { type: 'boolean', description: 'start: false to start it signed out (default: copy the user\'s sign-in).' },
      starts: { type: 'integer', description: 'start: how many uses to ask for (default 10, max 50); the user can change it on the card.' },
      spec: { type: 'string', description: 'add_plugin: .tgz path, plugin directory or npm package spec.' },
      name: { type: 'string', description: 'remove_plugin: the installed package name.' },
      file: { type: 'string', enum: ['profile', 'home'], description: 'write_config: which cordis.patch.yml to replace.' },
      content: { type: 'string', description: 'write_config: the complete YAML file.' },
      lines: { type: 'integer', description: 'logs and transcript: how many lines, up to 400.' },
      message: { type: 'string', description: 'chat: what to send, as a user would type it.' },
      session: { type: 'string', description: 'chat, answer, transcript, cancel, ui open: a session id in the virtual DSH; chat starts a new session without it.' },
      preset: { type: 'string', description: 'chat: agent preset for a new session, e.g. evolve-ptc (default: the virtual DSH\'s default).' },
      wait_seconds: { type: 'integer', description: 'chat and answer: how long the turn may take, up to 1800 (default 300; 0 returns at once).' },
      decision: { type: 'string', enum: ['allow', 'reject'], description: 'answer: for an approval.' },
      answers: { type: 'array', description: 'answer: one entry per question, in order.', items: { type: 'object', additionalProperties: false, properties: {
        question: { type: 'string', description: 'The question id; optional when the order matches.' },
        choose: { type: 'array', items: { type: 'string' }, description: 'Option labels exactly as listed.' },
        text: { type: 'string', description: 'A written answer.' } } } },
      do: { type: 'string', enum: ['open', 'reload', 'read', 'click', 'type', 'press', 'screenshot'], description: 'ui: the step. open shows a session; read lists the visible text and controls with refs.' },
      ref: { type: 'string', description: 'ui click, type: a control ref from the last read (e12).' },
      text: { type: 'string', description: 'ui click: a control\'s visible name instead of a ref. ui type: the text.' },
      key: { type: 'string', description: 'ui press, or after type: Enter, Escape, Tab, Backspace, Space or an arrow key.' },
    } },
    output: { schema: {}, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }] },
    async execute(args, exec) {
      const api = runtime.api;
      if (api === undefined) throw new Error('The virtual DSH is not ready yet; try again in a moment');
      const session = exec.agent?.session;
      if (!session) throw new Error('No active conversation');
      if (creativeReady() && !creativeOn(session)) throw new Error('Deep creative mode is off in this conversation. Turn it on in the side panel first.');
      const operations = runtime.operations ?? options.operations ?? (fallback ??= createOperations({}));
      // The side panel of this conversation follows the virtual DSH from now on.
      api.subscribe?.(session);
      const busy = operations.current(session.id);
      switch (args.action) {
        case 'status': return lossless({ ...api.status(), ...busy ? { operation: { id: busy.id, doing: busy.label, stage: busy.stage }, next: 'End this program: the next step waits for the operation and starts with its result.' } : {} });
        case 'stop':
          if (LIVE.includes(api.status().state) && api.openedBy?.() === 'user') throw new Error('The user opened this virtual DSH themselves, so closing it is theirs to do in the side panel. Only one can exist at a time: test in it, or ask them to close it.');
          if (api.status().state !== 'stopped' && api.quota?.(session.id) === undefined) throw new Error(NOT_AUTHORIZED);
          return lossless({ ...api.stop(), uses_left: api.quota?.(session.id)?.remaining });
        case 'list_plugins': return lossless(api.plugins());
        case 'read_config': return lossless(api.readConfig());
        case 'logs': return lossless(api.logs(args.lines));
        case 'transcript': return lossless(await api.transcript(args.session, args.lines));
        case 'sessions': return lossless(await api.sessions());
        default: break;
      }
      if (!NEEDS_GRANT.has(args.action)) throw new Error('Unknown action');
      if (busy && !(args.action === 'cancel')) {
        throw new Error(`The virtual DSH is busy with ${busy.label} (${busy.stage}). End this program; the turn continues with its result.`);
      }
      const grant = await grantFor(runtime, exec, options.approval, args);
      return lossless(await operations.run(exec, LABELS[args.action], async op => {
        if (grant !== undefined) { await grant(op); op.stage = 'working'; }
        return lossless(await perform(api, args, exec, options));
      }, { waitsForUser: grant !== undefined }));
    },
  };
}
