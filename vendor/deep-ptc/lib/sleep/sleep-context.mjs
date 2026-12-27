import { installRecovery } from './recovery.mjs';
import { isSide, SIDE_READ_ONLY } from '../core/rc-host.mjs';
// Runtime for deep sleep mode (lib/sleep/sleep-state.mjs).
//
// - The side-panel switch is the `deep-ptc-sleep` command. Flipping it never wakes the model: the
//   notice waits behind the user's next valid interaction (lib/interaction/outbox.mjs).
// - Once the task card is confirmed, the model posts the deep sleep confirmation card
//   (task action=sleep). The user's "start" on it begins the run; nothing else does.
// - While the run goes, the task continues by itself (lib/tasks/continuation.mjs) up to the card's
//   round budget, and the tools that ask the user are refused: the model decides within the card.
// - The rules are a system prompt section while the switch is on (frozen between compactions like
//   every section); the run's state is a runtime part.

import { isDeepPtcSession } from '../core/session-preset.mjs';
import { isSubagentSession } from '../interaction/subagent-interaction.mjs';
import { registerPart } from '../context/context-parts.mjs';
import { bindRuntime, registerProjection, sessionRecords, startLayer } from '../core/layer.mjs';
import { coded, NO_SESSION, WRONG_MODE, quote } from '../cards/model-view.mjs';
import { postCard } from '../cards/card-tools.mjs';
import { registerHandler } from '../interaction/ledger.mjs';
import { outboxRuntime } from '../interaction/outbox.mjs';
import { CHANNELS } from '../interaction/sources.mjs';
import { taskRuntime } from '../tasks/task-tool.mjs';
import { currentVersion, taskStatus } from '../tasks/task-state.mjs';
import * as sleepQuota from '../creative/sleep-virtual-quota.mjs';
import { SLEEP_CONFIRM, readSleepConfirmInput } from './sleep-body.mjs';
import { SLEEP_COMMAND, SLEEP_EVENT, SLEEP_KEY, blankSleep, foldSleep, parseSleepState, records, runCap } from './sleep-state.mjs';

export const name = 'deep-ptc-deep-sleep';

/** Read by other layers (the skill card skips its question during a run). */
export const sleepRuntime = { read: () => blankSleep() };

const SECTION_NAME = 'deep-ptc:deep-sleep';
const SECTION_ORDER = 10199;
const STATE_ORDER = 126;
const ASKS = new Set(['ask_user', 'ask_user_question']);

export const SLEEP_RULES = [
  '# Deep sleep mode is on',
  'The user turned this on in the side panel and is stepping away. The task card is still the plan: ask, file and confirm it as usual while the user is here.',
  '- Once the task card is confirmed, post the deep sleep confirmation card with task action=sleep: summaryRows state the goal, the route, the constraints, the acceptance and the deliverable; rounds is the round budget (default 256); quota asks for virtual DSH uses (default 20, request 3x your estimate, at most 200). Only the user\'s "start" on that card begins the run.',
  '- While the run goes, the conversation continues by itself. Do not ask: decide every new question within the card\'s goals and constraints, prefer the smallest reversible option, and note each decision in your progress. If an item cannot be met, post task action=adjust with blocked:true; it waits for the user.',
  '- Stop only for a destructive or irreversible action the user has not authorized, and say exactly what you need.',
  '- If the user writes, the run is void: their message may change the task. Confirm the task card again (file and propose, or keep), then post a new deep sleep confirmation card.',
  '- Finish with task action=complete once every check passes, then write the closing summary: the outcome, the evidence, the files or commits, and what the user should review.',
].join('\n');

function stateLine(state, task) {
  if (!state.on) return '';
  if (task?.hold || task?.paused) return 'Deep sleep is paused. Only the user can resume this task.';
  if (state.phase === 'running') return `Deep sleep: the run on task card v${state.task} is going (round budget ${state.rounds}). Decide within the card; do not ask.`;
  const status = taskStatus(task);
  const tail = state.ended === 'changed' ? 'Task version changed. Ask for fresh sleep confirmation before continuing unattended. '
    : state.ended === 'void' ? 'The user wrote, so the last run is void. ' : state.phase === 'done' ? 'The last run finished. ' : '';
  return `Deep sleep: switched on, no run going. ${tail}${status === 'confirmed' ? 'The task card is confirmed: post the deep sleep confirmation card (task action=sleep).' : 'Confirm the task card first, then post the deep sleep confirmation card (task action=sleep).'}`;
}

/** @param options - `{ enabled }`: the settings switch (the feature tree). */
export function apply(ctx, { enabled = () => true } = {}) {
  const on = () => { try { return enabled() !== false; } catch { return true; } };
  const main = session => !!session && !isSide(session) && !isSubagentSession(session) && isDeepPtcSession(ctx, session);
  const read = session => sleepRuntime.read(session);
  installRecovery(ctx, { main, enabled: on, sleep: read, task: session => taskRuntime.api?.read(session) });
  // Asking would stop an unattended run: the model decides instead.
  ctx.on('tools/pre-execute', (exec, next) => {
    const session = exec.agent?.session;
    if (!on() || !main(session) || !(ASKS.has(exec.name) || (exec.name === 'task' && exec.arguments?.action === 'ask'))) return next();
    let state;
    try { state = read(session); } catch { return next(); }
    return state.phase === 'running' ? { kind: 'deny', reason: 'Deep sleep run: do not ask the user. Decide within the task card\'s goals and constraints, and note the decision.' } : next();
  });
  void startLayer(ctx, { name: 'deep-ptc-sleep-layer', inject: ['sessionProjections', 'commands', 'systemPrompt'],
    apply: child => install(child, sessionRecords, { enabled: on, main }) }, 'Deep PTC: deep sleep mode is off (%s)');
}

export async function install(ctx, records_ = sessionRecords, { enabled = () => true, main = () => true } = {}) {
  const appendPluginRecord = await records_();
  const schema = { parse: parseSleepState };
  const projection = await registerProjection(ctx, { key: SLEEP_KEY, stateVersion: 6, stateSchema: schema,
    init: () => blankSleep(), apply: foldSleep, wire: { viewSchema: schema, view: state => state, summary: false } });
  const read = session => projection.stateOf(session) ?? blankSleep();
  const append = (session, record) => appendPluginRecord(session, SLEEP_EVENT, record);
  bindRuntime(ctx, sleepRuntime, { read }, { read: () => blankSleep() });

  // Do not let a concurrent off command slip between checking the switch and posting the card.
  const changing = new Set();
  // task action=sleep: the confirmation card, built from the confirmed task.
  const hooks = {
    async confirm(exec, args) {
      const session = exec.agent.session;
      if (!enabled() || !read(session).on) throw new Error('Deep sleep mode is off in this conversation; the user turns it on in the side panel.');
      const rows = Array.isArray(args.summaryRows) ? args.summaryRows : [];
      const parsed = readSleepConfirmInput({ title: args.title || '开始深度睡眠？', task: args.version.v, rows, rounds: args.rounds, quota: args.quota });
      if (parsed.issues) throw new Error(parsed.issues.join('; '));
      if (changing.has(session.id)) throw new Error('Deep sleep is changing. Check its status before retrying.');
      changing.add(session.id);
      try {
        const { version, next } = await postCard(exec, undefined, parsed.card);
        return { card: version.id, status: 'posted, waiting for the user to start the run', next };
      } finally { changing.delete(session.id); }
    },
  };
  bindRuntime(ctx, taskRuntime, { sleep: hooks }, { sleep: undefined });

  ctx.effect(() => registerHandler(SLEEP_CONFIRM, { async answer({ session, version: card, answer }) {
    if (answer.decision !== 'start') {
      return { text: `[Card answer: ${card.id} ${quote(card.title)}] The user did not start the run${answer.note ? `: ${quote(answer.note)}` : '.'} Revise what they ask (adjust the task card if it changes), then post a new deep sleep confirmation card.`,
        event: 'declined', summary: `深度睡眠 · 未开始 · ${card.title}` };
    }
    const task = taskRuntime.api?.read(session);
    const version = task && currentVersion(task);
    if (task?.hold || task?.paused || isSide(session)) throw new Error('Return to the main task and resume it before starting deep sleep.');
    if (!read(session).on) throw new Error('Turn deep sleep back on in the side panel, or cancel the task. / 请在侧栏重新开启深睡后再开始，或在任务栏取消任务。');
    if (!version || version.v !== card.task || taskStatus(task) !== 'confirmed') {
      throw new Error('The task card changed since this card was posted; ask the model to confirm it again. / 任务卡已变化，请让模型重新确认。');
    }
    await append(session, records.start({ task: card.task, rounds: card.rounds, from: task.rounds, card: card.id, at: Date.now() }));
    sleepQuota.begin(session);
    if (answer.quota !== undefined) sleepQuota.grant(session, answer.quota);
    return { text: `[Card answer: ${card.id} ${quote(card.title)}] The user started the deep sleep run on task card v${card.task} (round budget ${card.rounds}). Work without asking; the conversation continues by itself.`,
      event: 'started', details: { rounds: card.rounds }, summary: `深度睡眠 · 开始运行 · ${card.title}` };
  } }), 'Deep PTC: deep sleep card');

  ctx.commands.register({ name: SLEEP_COMMAND, recordInput: false,
    description: '深度睡眠模式的开关与状态 / Toggle deep sleep mode and read its state',
    handler: request => runCommand(ctx, request, { read, append, enabled, changing }) });

  ctx.effect(() => ctx.systemPrompt.section({ name: SECTION_NAME, order: SECTION_ORDER, interpolate: false,
    text: ({ agent }) => enabled() && main(agent?.session) && read(agent.session).on ? SLEEP_RULES : '' }), 'Deep PTC: deep sleep rules');
  registerPart(ctx, { name: 'deep-ptc:deep-sleep', title: 'Deep sleep mode', order: STATE_ORDER, interpolate: false,
    text: ({ agent }) => {
      if (!enabled() || !main(agent?.session)) return '';
      try { return stateLine(read(agent.session), taskRuntime.api?.read(agent.session) ?? { versions: [], messages: [] }); } catch { return ''; }
    } });
  // The run's virtual DSH quota ends with the run, however it ends.
  const running = new Set();
  ctx.on('session/event', session => {
    let phase;
    try { phase = read(session).phase; } catch { return; }
    if (phase === 'running') running.add(session.id);
    else if (running.delete(session.id)) sleepQuota.finish(session);
  });
}

const PHASE_LABELS = { off: '已关闭', idle: '已开启', running: '无人值守运行中', done: '运行已结束' };

function parseCommand(rawInput) {
  const raw = String(rawInput ?? '').trim();
  if (raw === '') return 'toggle';
  if (['on', 'off', 'status', 'toggle'].includes(raw)) return raw;
  try {
    const value = JSON.parse(raw);
    const wanted = typeof value?.action === 'string' ? value.action : value?.on === true ? 'on' : value?.on === false ? 'off' : 'toggle';
    if (['on', 'off', 'status', 'toggle'].includes(wanted)) return wanted;
  } catch { /* plain words were tried first */ }
  return undefined;
}

async function runCommand(ctx, request, { read, append, enabled, changing }) {
  const agent = request.agent;
  const session = agent?.session;
  if (!session) return { kind: 'error', text: NO_SESSION };
  if (isSide(session)) return { kind: 'error', text: SIDE_READ_ONLY };
  if (!isDeepPtcSession(ctx, session)) return { kind: 'error', text: WRONG_MODE };
  const action = parseCommand(request.rawInput);
  if (action === undefined) return { kind: 'error', text: 'Use on, off or status. / 请使用 on、off 或 status。' };
  const state = read(session);
  const label = state => coded('sleep:' + state.phase, PHASE_LABELS[state.phase] ?? state.phase);
  if (action === 'status') return { kind: 'success', text: label(state) };
  const next = action === 'on' ? true : action === 'off' ? false : !state.on;
  if (next === state.on) return { kind: 'success', text: label(state) };
  if (next && !enabled()) return { kind: 'error', text: 'Deep sleep mode is turned off in the Deep PTC settings. / 深度睡眠模式已在深度 PTC 设置中关闭，请先在设置里打开。' };
  if (!next && (state.taskOpen || state.phase === 'running')) {
    return { kind: 'error', text: '深睡任务尚未结束。请等待完成，或先在任务栏选择“取消任务”并确认。 / Wait for completion or confirm task cancellation before turning off deep sleep.' };
  }
  if (changing.has(session.id)) return { kind: 'error', text: '深睡状态更新中，请稍后重试。 / Deep sleep is changing. Try again.' };
  changing.add(session.id);
  try { await append(session, records.toggle(next, Date.now())); }
  finally { changing.delete(session.id); }
  // The switch alone never starts a turn: the notice travels behind the user's next valid interaction.
  await outboxRuntime.notify?.(agent, CHANNELS.toggle, next
    ? 'The user switched deep sleep mode on. Once the task card is confirmed, post the deep sleep confirmation card (task action=sleep).'
    : 'The user switched deep sleep mode off. Any unattended run has ended; work with the user as usual.',
  next ? '深度睡眠已开启' : '深度睡眠已关闭', { wake: false, key: 'deep-sleep-switch' });
  return { kind: 'success', text: coded(next ? 'sleep:on' : 'sleep:off', next ? '深度睡眠模式已开启。' : '深度睡眠模式已关闭。') };
}
