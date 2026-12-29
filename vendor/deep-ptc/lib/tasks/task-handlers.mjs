// What the user's answer on a task card does (lib/interaction/ledger.mjs records the answer and hands
// the returned view to the model). The task record is written here, before the view is delivered, so
// the step that reads the answer already sees the new task state.

import { answerView } from '../cards/model-view.mjs';
import { registerHandler } from '../interaction/ledger.mjs';
import { TASK_ADJUST, TASK_ASK, TASK_CONFIRM } from './task-bodies.mjs';
import { countersOf, currentVersion, records, taskStatus } from './task-state.mjs';
import { adjustedView, confirmedView, droppedView, rejectedView, reviseView } from './task-text.mjs';
import { taskRuntime } from './task-tool.mjs';
import { teamRuntime } from '../team/team-context.mjs';

const PREFIX = { goal: 'G', constraint: 'C', acceptance: 'A', context: 'K' };
// A task question's answers are the user's words to file; the card is not confirmed yet, so there is
// nothing to continue or pause.
export const TASK_ASK_NEXT = 'File what these answers settle with task action=file (quote the chosen option or their text), then propose the card.';

function api() {
  const value = taskRuntime.api;
  if (value === undefined) throw new Error('The task card is not ready yet. / 任务卡尚未就绪。');
  return value;
}

// The words each item quotes come from the draft (or the version kept); the card itself shows them.
function withSources(items, state) {
  const known = [...state.draft?.items ?? [], ...currentVersion(state)?.items ?? []];
  return items.map(item => {
    const source = known.find(row => row.id === item.id && row.text === item.text);
    return { id: item.id, section: item.section, text: item.text, ...item.quote ? { quote: item.quote } : {},
      ...source?.from ? { from: source.from } : {}, ...item.inferred ? { inferred: true } : {} };
  });
}

async function confirmAnswer({ session, version: card, answer }) {
  if (answer.decision !== 'confirm') return { ...reviseView(card, answer), event: 'revision-requested' };
  if (card.coordinator) {
    const team = teamRuntime.api?.store.read(session);
    if (team?.leader !== card.coordinator || team.leaderRev !== card.leaderRev) throw new Error('Leader changed. Request a fresh task card. / 负责人已更换，请修改并重新发卡。');
  }
  const tasks = api();
  const state = tasks.read(session);
  if (state.draft?.requiresHostShutdown) throw new Error('Host shutdown requires task revision. / 请先修改任务，不能关闭当前宿主。');
  const expected = card.mode === 'keep' ? currentVersion(state)?.v : state.draft?.rev;
  if (expected !== undefined && card.draft !== expected) throw new Error('The task draft has changed. / 任务草稿已更新，请确认新版卡片。');
  await tasks.append(session, records.confirm(withSources(card.items, state), card.mode, { card: card.id }));
  const after = tasks.read(session);
  if (taskStatus(after) !== 'confirmed') throw new Error('The task card could not be confirmed. / 任务卡未能确认。');
  return { ...confirmedView(card, after.versions.at(-1), after.hold), event: 'confirmed', details: { taskVersion: after.versions.at(-1).v } };
}

/** The items after applying the rows the user kept. */
export function applyRows(items, rows) {
  const next = countersOf(items);
  let out = items.map(item => ({ ...item }));
  for (const row of rows) {
    if (row.op === 'edit') out = out.map(item => item.id === row.id ? { id: item.id, section: item.section, text: row.after } : item);
    else if (row.op === 'remove') out = out.filter(item => item.id !== row.id);
    else if (row.op === 'add') {
      const prefix = PREFIX[row.section];
      out.push({ id: `${prefix}${next[prefix]}`, section: row.section, text: row.after });
      next[prefix] += 1;
    }
  }
  return out;
}

const MAX_SKIPS = 24;

/** Mark quotes of edited or removed items as skipped so retired wording never returns as unfiled text. */
function skippedMessages(messages, items, rows) {
  const retired = rows.filter(row => row.op === 'remove' || row.op === 'edit')
    .map(row => items.find(item => item.id === row.id))
    .filter(item => item?.from && item.quote);
  if (!retired.length) return undefined;
  let changed = false;
  const next = messages.map(message => {
    const quotes = retired.filter(item => item.from === message.ref).map(item => item.quote);
    if (!quotes.length) return message;
    let skipped = message.skipped ?? [];
    for (const span of quotes) skipped = [...skipped.filter(existing => existing !== span), span].slice(-MAX_SKIPS);
    changed = true;
    return { ...message, skipped };
  });
  return changed ? next : undefined;
}

async function adjustAnswer({ session, version: card, answer }) {
  if (answer.decision !== 'apply') return { ...rejectedView(card, answer, api().read(session).hold), event: 'retained' };
  const tasks = api();
  const state = tasks.read(session);
  const current = currentVersion(state);
  if (state.draft?.requiresHostShutdown && !card.rows.every(row => row.op === 'drop')) throw new Error('Please revise the pending task. / 请先修改待确认的任务。');
  if (!current || current.v !== card.base) throw new Error('The task card changed since this adjustment was posted; ask the model to post it again. / 任务卡已有新版本，请让模型重新发调整卡。');
  const skip = new Set(answer.skip ?? []);
  const kept = card.rows.filter(row => !skip.has(row.key));
  if (kept.some(row => row.op === 'drop')) {
    await tasks.append(session, records.close({ status: 'dropped', title: card.title, v: current.v, card: card.id, at: new Date().toISOString(), ...answer.note ? { summary: answer.note } : {} }));
    return { ...droppedView(card), event: 'cancelled', details: { status: 'dropped', continue: false } };
  }
  const nextItems = applyRows(current.items, kept);
  if (!nextItems.length || !nextItems.some(item => item.section === 'goal')) {
    throw new Error('This adjustment would leave no goals on the task card; drop the task instead or keep a goal. / 这项调整会让任务卡没有剩余目标，请改为放弃任务或保留至少一个目标。');
  }
  if (!nextItems.some(item => item.section === 'acceptance')) {
    throw new Error('Keep at least one acceptance check. / 请至少保留一项验收条件。');
  }
  const marks = skippedMessages(state.messages, current.items, kept);
  // An adjusted item is the model's wording the user approved; it quotes nobody.
  await tasks.append(session, records.confirm(nextItems, 'adjust', { card: card.id, ...answer.note ? { note: answer.note } : {} }));
  const after = tasks.read(session);
  if (currentVersion(after)?.v !== current.v + 1) throw new Error('The task adjustment could not be applied. / 任务调整未能生效。');
  if (marks !== undefined) await tasks.append(session, records.marks(marks));
  return { ...adjustedView(card, after.versions.at(-1), card.rows.filter(row => skip.has(row.key)), after.hold),
    event: 'adjusted', details: { taskVersion: current.v + 1, previousVersion: current.v } };
}

export function registerTaskHandlers() {
  const off = [
    // Task questions read like any question card; the answers are the user's words to file.
    registerHandler(TASK_ASK, { answer: ({ version, answer }) => answerView(version, answer, { next: TASK_ASK_NEXT }) }),
    registerHandler(TASK_CONFIRM, { answer: confirmAnswer }),
    registerHandler(TASK_ADJUST, { answer: adjustAnswer }),
  ];
  return () => { for (const dispose of off) dispose(); };
}
