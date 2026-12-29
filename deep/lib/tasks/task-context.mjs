import { isSide, SIDE_READ_ONLY } from '../core/rc-host.mjs';
// Runtime for the Deep task card.
//
// - A session projection folds the task records, the user's messages and card answers, so the card,
//   the tool, the prompt and the client read one state, rebuilt from the log after a restart.
// - The guidance is a system prompt section (frozen between compactions); the task card itself is a
//   runtime part (lib/context/context-parts.mjs): its changes are appended, and only after a compaction
//   is it re-sent whole, in its latest version.
// - Card answers apply through the ledger handlers (lib/tasks/task-handlers.mjs).
// - While the card is pending or was confirmed, tools that change something are refused.
// - A confirmed task continues by itself (lib/tasks/continuation.mjs), unless the user's hold lasts
//   (lib/tasks/execution-control.mjs: the hold gate and the user's pause/resume command).
// - A conversation from before 2.8.2 keeps its task brief, read-only (projection only).

import { gated } from '../core/gate.mjs';
import { bindRuntime, registerProjection, sessionRecords, startLayer } from '../core/layer.mjs';
import { isDeepPtcSession } from '../core/session-preset.mjs';
import { isSubagentSession } from '../interaction/subagent-interaction.mjs';
import { isMutating } from '../interaction/mutating.mjs';
import { awaitingUser, waitingCards } from '../interaction/ledger.mjs';
import { isBusy } from '../interaction/busy.mjs';
import { isUserChat } from '../interaction/sources.mjs';
import { registerPart } from '../context/context-parts.mjs';
import { BRIEF_KEY, foldBrief, parseBrief, briefView, parseBriefView } from './brief-state.mjs';
import { blankBrief } from './task-brief.mjs';
import { asksWork } from './brief-work.mjs';
import { TASK_EVENT, TASK_KEY, activeMessages, blankTask, currentVersion, foldTask, parseTask, taskStatus, taskView } from './task-state.mjs';
import { TASK_GUIDANCE, stateText } from './task-text.mjs';
import { taskRuntime } from './task-tool.mjs';
import { teamRuntime } from '../team/team-context.mjs';
import { registerTaskHandlers } from './task-handlers.mjs';
import { DEFAULT_CAP, installContinuation } from './continuation.mjs';
import { CONTROL_COMMAND, createControl, installExecutionGate } from './execution-control.mjs';

const SECTION_NAME = 'deep-ptc:task';
const SECTION_ORDER = 10198;
const STATE_ORDER = 125;
const REMINDER_ORDER = 124;

const PENDING = 'The task card is not confirmed yet. Nothing that changes files, runs commands or delegates work may run until the user confirms it: finish asking (task action=ask), file the items (task action=file) and post the card (task action=propose). Reading and searching are fine.';
const WAS_CONFIRMED = 'The user wrote after confirmation. Use task action=adjust to show changes side by side or task action=keep if unchanged. Wait for confirmation before continuing. Reading and searching are fine.';

/**
 * @param options - `{ enabled, watch, capOf, sleeping }`: the settings switch and its change
 *   subscription and deep sleep's round cap and state.
 */
export function apply(ctx, options = {}) {
  const enabled = () => { try { return options.enabled?.() !== false; } catch { return true; } };
  const covered = session => !!session && isDeepPtcSession(ctx, session);
  const main = session => covered(session) && !isSide(session) && !isSubagentSession(session);
  const runtime = startLayer(ctx, { name: 'deep-ptc-task-layer', inject: ['sessionProjections'],
    apply: child => install(child, sessionRecords, { ...options, enabled, main }) }, 'Deep PTC: the task card is off (%s)');
  const prompt = startLayer(ctx, { name: 'deep-ptc-task-prompt', inject: ['systemPrompt'], apply: child => {
    gated(child, enabled, options.watch, () => {
      const section = child.systemPrompt.section({ name: SECTION_NAME, order: SECTION_ORDER, interpolate: false,
        text: ({ agent }) => isSide(agent?.session) && covered(agent.session) ? SIDE_READ_ONLY : covered(agent?.session) ? TASK_GUIDANCE : '' });
      const state = registerPart(child, { name: 'deep-ptc:task-state', title: 'Task card', order: STATE_ORDER, required: true, interpolate: false,
        text: ({ agent }) => covered(agent?.session) ? safeText(ctx, () => {
          const task = read(agent.session);
          return stateText(task, task.hold ? waitingCards(agent.session) : []);
        }) : '' });
      const reminder = registerPart(child, { name: 'deep-ptc:task-reminder', title: 'Task card reminder', order: REMINDER_ORDER,
        text: ({ agent }) => main(agent?.session) ? safeText(ctx, () => reminderText(agent.session)) : '' });
      return () => { section?.(); state?.(); reminder?.(); };
    }, 'Deep PTC: task card prompt');
  } }, 'Deep PTC: the task card is not in the prompt (%s)');

  // A missing draft is not permission. A model can otherwise ignore both reminders
  // and start a shell before its first filing, including after a previous task closed.
  ctx.on('tools/pre-execute', (exec, next) => {
    const session = exec.agent?.session;
    if (!enabled() || !main(session) || !isMutating(exec.name, exec.arguments)) return next();
    let state;
    try { state = taskRuntime.api?.read(session); } catch { /* do not infer confirmation */ }
    if (!state) return { kind: 'deny', reason: 'Task state unavailable. Read the task card before proceeding.' };
    if (state.hold) return next(); // the hold gate explains how to resume
    const status = taskStatus(state);
    if (status === 'pending' || status === 'dropped' || status === 'done' ||
        (status === 'none' && activeMessages(state).some(m => !m.card))) {
      return { kind: 'deny', reason: PENDING };
    }
    if (status === 'was-confirmed') return { kind: 'deny', reason: WAS_CONFIRMED };
    return next();
  });

  // While the user's hold lasts, nothing that pushes work forward runs (#93).
  installExecutionGate(ctx, { applies: covered, enabled });

  // Subagents continue their confirmed card too (decision 21); deep sleep never covers them.
  const { maybeContinue } = installContinuation(ctx, { read, enabled, applies: session => covered(session) && !isSide(session),
    blocked: session => {
      const team = teamRuntime.api?.allowed?.(session) ? teamRuntime.api.store.read(session) : undefined;
      const plan = team?.system?.plan;
      // Revoking a plan stops automation. It must not restore the generic task
      // continuation for the same confirmed version, even if DSH now leads.
      const managed = plan?.scope?.sessionId === session.id && plan.scope.teamId === team.teamId &&
        plan.scope.taskVersion === currentVersion(read(session))?.v;
      return managed || teamRuntime.api?.waitingForChild?.(session) || (team?.leader && team.leader !== 'dsh') || awaitingUser(session) || isBusy(session);
    },
    capOf: session => { try { return options.capOf?.(session) ?? DEFAULT_CAP; } catch { return DEFAULT_CAP; } },
    sleeping: session => { try { return !isSubagentSession(session) && options.sleeping?.(session) === true; } catch { return false; } } });
  // A resume starts at most one round, through the same checks as any other round.
  bindRuntime(ctx, taskRuntime, { kick: (session, lead) => maybeContinue(session, undefined, lead),
    canGroup: session => {
      const state = read(session);
      return enabled() && main(session) && taskStatus(state) === 'confirmed' && !state.paused && !state.hold &&
        !awaitingUser(session) && !isBusy(session) && state.rounds < (options.capOf?.(session) ?? DEFAULT_CAP);
    } }, { kick: undefined, canGroup: undefined });
  const control = startLayer(ctx, { name: 'deep-ptc-task-control', inject: ['commands'], apply: child => {
    child.commands.register({ name: CONTROL_COMMAND, recordInput: false,
      description: '暂停或恢复深度 PTC 任务的自动执行 / Pause or resume the Deep PTC task run',
      handler: createControl({ covers: session => enabled() && main(session) }) });
  } }, 'Deep PTC: the task pause control is off (%s)');
  return Promise.all([runtime, prompt, control]);
}

function read(session) {
  const api = taskRuntime.api;
  return api === undefined ? blankTask() : api.read(session);
}

function safeText(ctx, fn) {
  try { return fn(); } catch (error) { ctx.logger?.warn?.('Deep PTC: task card unreadable (%s)', error?.message); return ''; }
}

// Steps since the user's latest message, per live session, for the reminder.
const pace = new WeakMap();

function reminderText(session) {
  const row = pace.get(session);
  if (row === undefined || row.shown >= 2) return '';
  const state = read(session);
  const status = taskStatus(state);
  if (state.hold || state.draft?.requiresHostShutdown || status === 'confirmed') return '';
  const message = state.messages.find(item => item.ref === row.ref);
  if (message === undefined || !asksWork(message.text) || message.skipped?.length) return '';
  if ([...state.draft?.items ?? [], ...currentVersion(state)?.items ?? []].some(item => item.from === message.ref)) return '';
  row.shown += 1;
  const lead = row.steps === 0 ? `Before your first tool call: the user's latest message ${message.ref} is not on the task card.`
    : `The user's latest message ${message.ref} is still not on the task card.`;
  if (status === 'was-confirmed') return `${lead} ${WAS_CONFIRMED}`;
  return `${lead} For work, including an investigation or report, use task action=file now with goals, constraints, acceptance checks, 2–6 ordered steps and 1–3 deliverables, then task action=propose and wait for confirmation. If a requirement is unclear, use task action=ask first. An ordinary question card cannot confirm a task. For chat without work, answer directly.`;
}

const REGISTER_ATTEMPTS = 4;
const REGISTER_BACKOFF_MS = 120;

export async function install(ctx, records_ = sessionRecords, options = {}) {
  const appendPluginRecord = await records_();
  const retry = { attempts: REGISTER_ATTEMPTS, backoffMs: Number.isFinite(options.installRetryMs) ? options.installRetryMs : REGISTER_BACKOFF_MS,
    onRetry: (error, attempt, attempts, wait) => ctx.logger?.warn?.('Deep PTC: the task projection did not register (attempt %d/%d: %s); retrying in %d ms', attempt, attempts, error.message, wait) };
  // Rebuild per-section draft counters from v1 records, including four-section drafts.
  const projection = await registerProjection(ctx, { key: TASK_KEY, stateVersion: 5, stateSchema: { parse: parseTask },
    init: header => ({ ...blankTask(), ...isSide({ header }) ? { side: true } : isSubagentSession({ header }) ? { delegated: true } : {} }), apply: foldTask,
    wire: { viewSchema: { parse: value => value }, view: taskView, summary: false } }, retry);
  // Conversations from before 2.8.2: their task brief stays readable, never in force.
  let legacy;
  try {
    legacy = await registerProjection(ctx, { key: BRIEF_KEY, stateVersion: 10, stateSchema: { parse: parseBrief },
      init: header => ({ ...blankBrief(), ...isSubagentSession({ header }) ? { delegated: true } : {} }), apply: foldBrief,
      wire: { viewSchema: { parse: parseBriefView }, view: state => ({ ...briefView(state), legacy: true }), summary: false } });
  } catch (error) { ctx.logger?.warn?.('Deep PTC: earlier task briefs are not shown (%s)', error.message); }
  const enabled = () => { try { return options.enabled?.() !== false; } catch { return true; } };
  const api = {
    ctx, enabled,
    read: session => projection.stateOf(session) ?? blankTask(),
    append: (session, record) => appendPluginRecord(session, TASK_EVENT, record),
    legacy: session => legacy?.stateOf(session),
  };
  bindRuntime(ctx, taskRuntime, { api });
  ctx.effect(() => registerTaskHandlers(), 'Deep PTC: task card handlers');

  ctx.effect(() => ctx.on('session/event', (session, event) => {
    if (event?.type === 'user/message' && isUserChat(event.data) && Number.isSafeInteger(event.seq)) pace.set(session, { ref: `m${event.seq}`, steps: 0, shown: 0 });
    else if (event?.type === 'assistant/message') { const row = pace.get(session); if (row) row.steps += 1; }
  }));
}

// Retain the old export for live updates. A task card never replaces user messages.
export async function condense() {}
