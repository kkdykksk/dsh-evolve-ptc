// What the user does on a conversation card or a question card, as ledger handlers
// (lib/interaction/ledger.mjs records the result and hands the decision to the agent).
//
//   card      a button: record the choice, run its command and/or delete schedules under host policy,
//             and tell the model what was chosen and how it went;
//   question  an answer: the model reads every question with the user's answer.

import { fillPlaceholders, readValues } from './card-blocks.mjs';
import { runCardCommand } from './card-runner.mjs';
import { QUESTION_KIND } from './card-questions.mjs';
import { answerView, replyView } from './model-view.mjs';
import { CARD_KIND } from '../interaction/bodies.mjs';
import { FAILED, STOPPED, STOPPING, records } from '../interaction/ledger-state.mjs';
import { deliverDecision, registerHandler } from '../interaction/ledger.mjs';
import { holdFromCard } from '../tasks/execution-control.mjs';
import { taskRuntime } from '../tasks/task-tool.mjs';
import { pauseChoices } from './card-effects.mjs';
import { cardResult } from '../interaction/card-result.mjs';
import { runButton } from '../interaction/card-execution.mjs';

const MAX_REASON = 300;

export function registerCardHandlers() {
  const off = [
    registerHandler(QUESTION_KIND, { answer: answerQuestion }),
    registerHandler(CARD_KIND, { act: pressButton }),
  ];
  return () => { for (const dispose of off) dispose(); };
}

/**
 * A question answer. An option marked effect "pause" puts execution on hold before the answer is
 * delivered (the ledger then records the card answered): no instant in between lets the run go on.
 * A failed hold throws, so the card stays open and nothing was sent.
 */
async function answerQuestion({ session, version, answer }) {
  const pauses = pauseChoices(version, answer);
  const held = pauses.length > 0
    && await holdFromCard(session, { card: version.id, option: pauses[0].value, reason: pauses.map(row => row.label).join(' · ') }) === 'held';
  const view = answerView(version, answer, { held, pausable: taskRuntime.api !== undefined });
  return held ? { ...view, event: 'paused', details: { continue: false } } : view;
}

/** One button press. A reply-only button records the choice; a running one shows its state meanwhile. */
async function pressButton({ ctx, agent, session, store, version, via, invocation, key, values }) {
  const action = (version.actions ?? []).find(row => row.id === key);
  if (action === undefined) return { kind: 'error', text: 'Unknown card button. / 未知的卡片按钮。' };
  const checked = readValues(version, values);
  if (checked.error !== undefined) return { kind: 'error', text: checked.error };
  const command = action.run?.command === undefined ? undefined : fillPlaceholders(action.run.command, checked.values);
  if (command?.missing !== undefined) return { kind: 'error', text: 'Missing: ' + command.missing.join(', ') + ' / 请先填写：' + command.missing.join('、') };
  const settled = { action: action.id, ...action.label ? { label: action.label } : {},
    ...Object.keys(checked.values).length ? { values: checked.values } : {}, at: Date.now(), via };
  if (action.run === undefined) {
    // A pause button holds execution first; if that cannot be recorded the card stays open.
    let held = false;
    if (action.effect === 'pause') {
      try { held = await holdFromCard(session, { card: version.id, option: action.id, reason: action.label ?? action.id }) === 'held'; } catch (error) {
        return { kind: 'error', text: String(error?.message ?? error) };
      }
    }
    // The user's choice reaches the model before the card counts as settled (the gate wakes on it).
    const sent = await deliver(ctx, agent, { ...replyView(version, action, checked.values, { held }),
      receipt: cardResult(version, via, held ? 'paused' : 'selected', settled) });
    await store.append(session, records.phase(version, STOPPED, settled));
    return { kind: 'success', text: sent ? 'Choice sent to the model. / 已把选择发给模型。' : 'Choice recorded. / 已记录选择。' };
  }
  await store.append(session, records.phase(version, STOPPING, settled));
  const result = { ...settled, schedules: [] };
  const errors = [];
  if (command !== undefined) {
    try {
      Object.assign(result, await runButton(agent, invocation.commandId, version, command.text, () =>
        runCardCommand(ctx, { agent, commandId: invocation.commandId, signal: invocation.signal, command: command.text, description: action.label ?? version.title })));
    } catch (error) {
      result.command = 'failed';
      errors.push('command: ' + reason(error));
      ctx.logger?.warn?.('Deep PTC: card command failed (%s)', error?.message);
    }
  }
  const schedule = action.run.schedules === undefined ? undefined : service(ctx, 'schedule');
  for (const id of errors.length === 0 ? action.run.schedules ?? [] : []) {
    if (invocation.signal?.aborted) { errors.push('Action cancelled / 操作已取消'); break; }
    if (schedule === undefined) { errors.push('schedule service unavailable'); break; }
    try {
      await schedule.edit({ id, action: 'delete' }, session.id);
      result.schedules.push(id);
    } catch (error) {
      errors.push('schedule ' + id + ': ' + reason(error));
    }
  }
  if (errors.length) result.errors = errors;
  // Every pressed button of a card that waited is the user's decision: the model hears the outcome.
  const view = replyView(version, action, checked.values);
  view.receipt = cardResult(version, via, errors.length ? 'failed' : result.jobId ? 'started' : 'completed', result);
  view.text += `\noutcome = ${errors.length ? `failed: ${errors.join(' · ')}` : result.jobId ? `running as background job ${result.jobId}` : 'done'}`;
  const sent = await deliver(ctx, agent, view);
  // Only settle the version this action started on; a newer version owns the card now.
  const current = store.read(session).versions.find(row => row.id === version.id && row.rev === version.rev);
  if (current?.phase === STOPPING) await store.append(session, records.phase(version, errors.length ? FAILED : STOPPED, result));
  if (errors.length) return { kind: 'error', text: errors.join(' · ') };
  return { kind: 'success', text: sent ? 'Card action completed and reported to the model. / 卡片操作已完成并告知模型。'
    : result.jobId ? `Background job / 后台任务: ${result.jobId}` : 'Card action completed. / 卡片操作已完成。' };
}

async function deliver(ctx, agent, view) {
  try { return await deliverDecision(agent, view); } catch (error) {
    ctx.logger?.warn?.('Deep PTC: card reply not delivered (%s)', error?.message);
    return false;
  }
}

const service = (ctx, name) => { try { return ctx.get?.(name); } catch { return undefined; } };
const reason = error => String(error?.message ?? error).trim().slice(0, MAX_REASON);
