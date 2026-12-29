import { isSide, SIDE_READ_ONLY } from '../core/rc-host.mjs';
// Execution control (2.9.0, #93): whether Deep PTC may push work forward in a conversation by itself,
// kept apart from the task card's confirmation.
//
//   ready        nothing here stops it (authorization, preset and the task card are checked elsewhere);
//   paused       hold: a lasting pause the user asked for (a card option or button with effect "pause",
//                task action=pause at their request, or the panel); only their resume command ends it.
//                stopped: the user pressed stop; their next chat message or card answer ends it;
//   waiting      a card waits for the user, or long work the step waits for still runs;
//   unavailable  the task card runtime is off or unreadable: nothing may assume "ready".
//
// While a hold lasts: no continuation round, no turn that opens without the user (a job result, a
// member report, a session-auto-resume message waits at the gate), no tool that changes something,
// no delegation, no deep sleep card and no closing verdict. Reading, chatting and asking stay open.
// The hold is a record in the task card's projection, so it survives restarts; it is written before
// the card answer that set it is delivered, so there is no instant in which the run is free.
//
// The user resumes with `/deep-ptc-task-control {"op":"resume","sessionId":…,"rev":…,"via":"panel"}`.
// `via` names the surface; it is not an identity. A resume must name this conversation and the rev
// the user saw; a stale, repeated or concurrent resume changes nothing. One resume starts at most one
// continuation round, and never re-sends an old delegation or reopens a deep sleep run.

import { isMutating } from '../interaction/mutating.mjs';
import { awaitingUser, ledgerRuntime, waitingCards } from '../interaction/ledger.mjs';
import { isBusy } from '../interaction/busy.mjs';
import { coded, NO_SESSION, WRONG_MODE } from '../cards/model-view.mjs';
import { currentVersion, records, taskStatus, titleOf } from './task-state.mjs';
import { TASK_ADJUST, readAdjustInput } from './task-bodies.mjs';
import { taskRuntime } from './task-tool.mjs';
import { holdStatus } from './hold-status.mjs';

export const CONTROL_COMMAND = 'deep-ptc-task-control';
export const CONTROL_VIA = ['panel', 'tui'];
export const STATES = ['ready', 'paused', 'waiting', 'unavailable'];
const MAX_SESSION_ID = 200;
const MAX_REASON = 200;

export const HELD = 'Execution is paused: the user asked to wait. Nothing that changes files, runs commands, delegates work, starts deep sleep or closes the task may run until the user resumes it. Answer in the chat, read and search if needed, then end your turn.';

const quietly = (fn, fallback) => { try { return fn() ?? fallback; } catch { return fallback; } };

/**
 * Whether Deep PTC may push work forward in this conversation now. Synchronous.
 * @param deps - test seams: `{ tasks, awaiting, busy }`.
 * @returns `{ state, reason?, note?, rev? }`.
 */
export function readExecution(session, { tasks = taskRuntime, awaiting = awaitingUser, busy = isBusy } = {}) {
  if (!session) return { state: 'unavailable', reason: 'no-session' };
  const api = tasks.api;
  if (api === undefined) return { state: 'unavailable', reason: 'task-system-off' };
  let task;
  try { task = api.read(session); } catch { return { state: 'unavailable', reason: 'unreadable' }; }
  if (task?.hold) return { state: 'paused', reason: 'hold', rev: task.rev, ...task.hold.reason ? { note: task.hold.reason } : {} };
  if (task?.paused) return { state: 'paused', reason: 'stopped', rev: task.rev };
  if (quietly(() => awaiting(session), false)) return { state: 'waiting', reason: 'card' };
  if (quietly(() => busy(session), false)) return { state: 'waiting', reason: 'busy' };
  return { state: 'ready' };
}

/** Whether a lasting hold is in force (the user's stop alone is not one). */
export const isHeld = (session, tasks = taskRuntime) => quietly(() => tasks.api?.read(session)?.hold !== undefined, false);

// Also refused while a hold lasts, though not while a card waits: send_message is how a subagent
// reports to its parent, and a Timeline task-tree write is planning, not authorization (it never
// starts, resumes or accepts work here).
const HOLD_ONLY = new Set(['send_message', 'timeline_tasks']);

/** Calls that push work forward: refused while a hold lasts. */
export function advancesWork(name, args) {
  return isMutating(name, args) || HOLD_ONLY.has(name);
}

/** Refuse calls that push work forward while the user's hold lasts. */
export function installExecutionGate(ctx, { applies, enabled = () => true, tasks = taskRuntime }) {
  return ctx.on('tools/pre-execute', (exec, next) => {
    const session = exec.agent?.session;
    if (!session || !quietly(() => enabled(), true) || !advancesWork(exec.name, exec.arguments) || !quietly(() => applies(session), false)) return next();
    if (isSide(session)) return { kind: 'deny', reason: SIDE_READ_ONLY };
    if (readExecution(session, { tasks }).state !== 'paused') return next();
    const hold = holdStatus(tasks.api.read(session), waitingCards(session));
    return { kind: 'deny', reason: hold?.blockedBy ? HELD + ' ' + hold.next : HELD };
  });
}

// ---- The user's control command ---------------------------------------------------------------

export function parseControl(rawInput) {
  let request;
  try { request = JSON.parse(String(rawInput ?? '')); } catch { return undefined; }
  if (request === null || typeof request !== 'object' || Array.isArray(request)) return undefined;
  if (!['pause', 'resume', 'request-drop'].includes(request.op)) return undefined;
  const sessionId = typeof request.sessionId === 'string' && request.sessionId !== '' && request.sessionId.length <= MAX_SESSION_ID ? request.sessionId : undefined;
  const via = CONTROL_VIA.includes(request.via) ? request.via : undefined;
  const rev = Number.isSafeInteger(request.rev) ? request.rev : undefined;
  const reason = typeof request.reason === 'string' ? request.reason.trim().slice(0, MAX_REASON) : '';
  return { op: request.op, sessionId, via, rev, reason };
}

const fail = (code, text) => ({ kind: 'error', text: coded(`task-control:${code}`, text) });

// The panel can propose cancellation even when the model is paused. It cannot
// close the task. Only the existing task-adjust handler applies a user's click.
async function requestDrop(session, state, request) {
  const version = currentVersion(state);
  if (!version || request.rev !== state.rev) return fail('stale', 'Task changed. / 任务已变化。');
  const store = ledgerRuntime.store;
  if (!store?.enabled(TASK_ADJUST)) return fail('unavailable', 'Task cards unavailable. / 任务卡不可用。');
  const pending = waitingCards(session).find(card => card.kind === TASK_ADJUST && card.base === version.v && card.rows.some(row => row.op === 'drop'));
  if (!pending) {
    const { card } = readAdjustInput({ title: titleOf(version.items), base: version.v, rows: [{ op: 'drop' }] });
    await store.post(session, 'cancel-task-v' + version.v, card);
  }
  return { kind: 'success', text: coded('task:confirm-drop', '请在调整卡上确认取消。 / Confirm on the adjustment card.') };
}

/**
 * @param deps - `{ tasks, covers(session), kick(session, lead) }`; the kick defaults to the one the
 *   continuation binds on taskRuntime (no new runtime bridge: lib/tasks/task-context.mjs).
 * @returns a command handler `({ agent, rawInput }) → { kind, text }`.
 */
export function createControl({ tasks = taskRuntime, covers = () => true, kick = (...args) => tasks.kick?.(...args) } = {}) {
  const busy = new Set();
  return async function control({ agent, rawInput }) {
    const session = agent?.session;
    if (!session) return { kind: 'error', text: NO_SESSION };
    if (!quietly(() => covers(session), false)) return { kind: 'error', text: WRONG_MODE };
    const request = parseControl(rawInput);
    if (request === undefined) return fail('invalid', 'Invalid task control. / 无效的任务操作。');
    if (request.sessionId !== session.id) return fail('wrong-session', 'This control belongs to another conversation. / 该操作属于另一个对话。');
    if (request.via === undefined) return fail('no-surface', 'Pause and resume come from the panel or the TUI only. / 暂停与恢复只能从面板或 TUI 发起。');
    const api = tasks.api;
    if (api === undefined) return fail('unavailable', 'The task card is not ready. / 任务卡尚未就绪。');
    if (busy.has(session.id)) return fail('in-progress', 'Another pause or resume is being applied. / 正在处理另一个暂停或恢复操作。');
    busy.add(session.id);
    try {
      const state = api.read(session);
      if (request.op === 'request-drop') return await requestDrop(session, state, request);
      if (request.op === 'pause') {
        // Pausing is the safe direction: a stale rev still pauses, and a second pause changes nothing.
        if (!state.hold) await api.append(session, records.hold({ source: request.via, reason: request.reason || 'paused by the user' }));
        const after = api.read(session);
        if (!after.hold) return fail('not-applied', 'The pause was not recorded. / 暂停未能记录。');
        return { kind: 'success', text: coded('task:held', `已暂停（rev ${after.rev}）。 / Paused.`) };
      }
      if (request.rev === undefined) return fail('invalid', 'A resume names the rev it was issued against. / 恢复请求缺少 rev。');
      if (!state.hold && !state.paused) return fail('not-paused', 'Nothing is paused. / 当前没有暂停。');
      if (request.rev !== state.rev) return fail('stale', `The task changed (rev ${state.rev}); look again before resuming. / 任务状态已变化，请刷新后再恢复。`);
      const hold = holdStatus(state, waitingCards(session));
      if (hold?.blockedBy === 'waiting-card') return fail(hold.blockedBy, '请先处理待回答的卡片。 / Answer the pending card first.');
      if (hold?.blockedBy === 'need-reconfirm') return fail(hold.blockedBy, '请先重新确认任务卡，再恢复。 / Reconfirm the task first.');
      await api.append(session, records.release({ rev: request.rev, via: request.via }));
      const after = api.read(session);
      if (after.hold || after.paused || after.rev === state.rev) return fail('not-applied', 'The resume was not recorded. / 恢复未能记录。');
      const status = taskStatus(after);
      if (status !== 'confirmed') {
        return { kind: 'success', text: coded('task:resumed', `已恢复（rev ${after.rev}）。任务卡需要先重新确认才会继续执行。 / Resumed; the task card must be confirmed again before work goes on.`) };
      }
      let started = false;
      try { started = (await kick(session, `The user resumed execution from the ${request.via}.`)) === true; } catch { started = false; }
      return { kind: 'success', text: coded('task:resumed', `已恢复（rev ${after.rev}）${started ? '，已继续下一轮' : ''}。 / Resumed.`) };
    } finally {
      busy.delete(session.id);
    }
  };
}

/**
 * Record the hold a card answer asked for, before the answer is delivered. Throws when the record
 * cannot be written, so the card stays open and the user may try again (lib/interaction/ledger.mjs).
 * @returns 'held' (recorded or already held) or 'unavailable' (the task card is off: there is no
 *   continuation to stop either, so the answer still goes through with its wait wording).
 */
export async function holdFromCard(session, { card, option, reason }, tasks = taskRuntime) {
  const api = tasks.api;
  if (!api || isSide(session) || session?.header?.origin === 'subagent' || api.enabled?.() === false) return 'unavailable';
  if (api.read(session).hold) return 'held';
  await api.append(session, records.hold({ source: 'card', card, option, reason }));
  if (!api.read(session).hold) throw new Error('The pause could not be recorded; nothing was sent. Try again. / 暂停未能记录，回答没有发送，请重试。');
  return 'held';
}
