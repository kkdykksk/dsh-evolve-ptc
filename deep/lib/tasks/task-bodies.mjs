// The bodies of the three task cards, and the answers each one takes. Pure: the ledger re-reads stored
// bodies with these same readers, so the tool, the projection and the client agree on one shape.
//
//   task-ask      questions about the task's goals, details and requirements, in those groups;
//   task-confirm  the whole task card for the user to confirm, every item beside the words it quotes;
//   task-adjust   a change to a confirmed task card: each row old beside new, each row the user can keep out.
//
// The confirm and adjust bodies are built by the server from the task state (lib/tasks/task-tool.mjs),
// never copied from the model's arguments: what the user confirms is exactly what gets recorded.

import { ITEM_SECTIONS, isPreview, itemSection } from './task-sections.mjs';
import { objects, text } from '../cards/card-blocks.mjs';
import { QUESTION_KIND, readAnswers, readQuestionInput, storedAnswers } from '../cards/card-questions.mjs';

export const TASK_ASK = 'task-ask';
export const TASK_CONFIRM = 'task-confirm';
export const TASK_ADJUST = 'task-adjust';
export const TASK_KINDS = [TASK_ASK, TASK_CONFIRM, TASK_ADJUST];

/** Question groups of a task-ask card, in the order the card shows them. */
export const ASK_GROUPS = ['goal', 'detail', 'requirement'];
/** Item sections a task card holds (task-brief.mjs SECTIONS without open questions). */
export { ITEM_SECTIONS };
/** What a confirm card is for: a new task, confirming again after the user wrote, or keeping the card as it is. */
export const CONFIRM_MODES = ['new', 'reconfirm', 'keep'];
export const ADJUST_OPS = ['add', 'edit', 'remove', 'drop'];

const MAX_TITLE = 120;
const MAX_NOTE = 600;
const MAX_ITEMS = 200;
const MAX_ROWS = 40;
const MAX_ITEM = 600;

// ---- task-ask --------------------------------------------------------------------------------

/** A question card whose questions each name a group. */
export function readAskInput(value) {
  if (!objects(value)) return { issues: ['expected an object'] };
  const parsed = readQuestionInput({ title: value.title, subtitle: value.subtitle, questions: value.questions });
  if (parsed.issues) return parsed;
  const issues = [];
  const groups = (Array.isArray(value.questions) ? value.questions : []).map((question, index) => {
    const group = objects(question) ? question.group : undefined;
    if (group === undefined) return 'detail';
    if (!ASK_GROUPS.includes(group)) issues.push(`questions.${index}.group: use ${ASK_GROUPS.join(', ')}`);
    return group;
  });
  if (issues.length) return { issues };
  const { kind: _kind, ...card } = parsed.card;
  return { card: { ...card, kind: TASK_ASK, questions: card.questions.map((question, index) => ({ ...question, group: groups[index] })) } };
}

/** Answers to a task-ask card: the question card rules. */
export const readAskAnswers = readAnswers;
export const storedAskAnswers = storedAnswers;

// ---- task-confirm ----------------------------------------------------------------------------

function readItem(value, path, issues) {
  if (!objects(value)) { issues.push(path + ': expected an object'); return undefined; }
  const id = text(value.id, 5);
  const section = ITEM_SECTIONS.includes(value.section) ? value.section : undefined;
  if (!section || itemSection(id) !== section) issues.push(path + '.id: match the section (G1, C1, S1, D1, A1 or K1)');
  if (section === undefined) issues.push(path + '.section: use ' + ITEM_SECTIONS.join(', '));
  const body = text(value.text, MAX_ITEM);
  if (body === '') issues.push(path + '.text: required');
  const item = { id, section, text: body };
  const quote = text(value.quote, 400);
  if (quote !== '') item.quote = quote;
  if (value.inferred === true) item.inferred = true;
  if (value.status === 'done' || value.status === 'dropped') item.status = value.status;
  return item;
}

function readItems(value, path, issues) {
  if (!Array.isArray(value) || value.length === 0) { issues.push(path + ': at least one item'); return []; }
  if (value.length > MAX_ITEMS) { issues.push(path + ': at most ' + MAX_ITEMS + ' items'); return []; }
  return value.map((row, index) => readItem(row, `${path}.${index}`, issues)).filter(Boolean);
}

export function readConfirmInput(value) {
  if (!objects(value)) return { issues: ['expected an object'] };
  const issues = [];
  const card = { kind: TASK_CONFIRM, title: text(value.title, MAX_TITLE) };
  if (card.title === '') issues.push('title: required');
  card.mode = CONFIRM_MODES.includes(value.mode) ? value.mode : 'new';
  if (value.requiresHostShutdown === true) card.requiresHostShutdown = true;
  if (typeof value.coordinator === 'string' && Number.isSafeInteger(value.leaderRev)) {
    card.coordinator = value.coordinator;
    card.leaderRev = value.leaderRev;
  }
  if (!Number.isSafeInteger(value.draft) || value.draft < 1) issues.push('draft: the task revision this card confirms');
  else card.draft = value.draft;
  card.items = card.requiresHostShutdown && Array.isArray(value.items) && !value.items.length ? [] : readItems(value.items, 'items', issues);
  const note = text(value.note, MAX_NOTE);
  if (note !== '') card.note = note;
  return issues.length ? { issues } : { card };
}

/** confirm, or revise with notes per item and/or one overall note. */
export function readConfirmAnswer(card, raw) {
  if (!objects(raw)) return { error: 'No answer. / 没有收到回答。' };
  if (card.requiresHostShutdown && raw.decision !== 'revise') {
    return { error: 'I cannot close or restart the current DSH host. Please revise this task. / 我不能关闭或重启当前 DSH 宿主，请修改任务。' };
  }
  if (raw.decision === 'confirm') return { answer: { decision: 'confirm' } };
  if (raw.decision !== 'revise') return { error: 'Choose confirm or revise. / 请选择确认或修改。' };
  const known = new Set(card.items.map(item => item.id));
  const notes = {};
  if (objects(raw.notes)) for (const [id, note] of Object.entries(raw.notes)) {
    const clean = text(note, MAX_NOTE);
    if (known.has(id) && clean !== '') notes[id] = clean;
  }
  const note = text(raw.note, MAX_NOTE);
  if (note === '' && Object.keys(notes).length === 0) return { error: 'Say what to change. / 请写下要修改的地方。' };
  return { answer: { decision: 'revise', ...note ? { note } : {}, ...Object.keys(notes).length ? { notes } : {} } };
}

// ---- task-adjust -----------------------------------------------------------------------------

function readRow(value, index, issues) {
  const path = `rows.${index}`;
  if (!objects(value)) { issues.push(path + ': expected an object'); return undefined; }
  const op = ADJUST_OPS.includes(value.op) ? value.op : undefined;
  if (op === undefined) { issues.push(path + '.op: use ' + ADJUST_OPS.join(', ')); return undefined; }
  const row = { key: 'r' + (index + 1), op };
  if (op !== 'drop') {
    if (op !== 'add') {
      const id = text(value.id, 5);
      const section = itemSection(id);
      if (!section) issues.push(path + '.id: the item this row changes');
      else {
        row.id = id;
        if (isPreview(section)) row.section = section;
      }
    }
    if (op === 'add') {
      if (!ITEM_SECTIONS.includes(value.section)) issues.push(path + '.section: use ' + ITEM_SECTIONS.join(', '));
      else row.section = value.section;
    }
    const before = text(value.before, MAX_ITEM);
    const after = text(value.after, MAX_ITEM);
    if (op !== 'add' && before === '') issues.push(path + '.before: the current wording');
    if (op !== 'remove' && after === '') issues.push(path + '.after: the new wording');
    if (before !== '') row.before = before;
    if (after !== '') row.after = after;
  }
  const because = text(value.because, 300);
  if (because !== '') row.because = because;
  return row;
}

export function readAdjustInput(value) {
  if (!objects(value)) return { issues: ['expected an object'] };
  const issues = [];
  const card = { kind: TASK_ADJUST, title: text(value.title, MAX_TITLE) };
  if (card.title === '') issues.push('title: required');
  if (!Number.isSafeInteger(value.base) || value.base < 1) issues.push('base: the task card version this changes');
  else card.base = value.base;
  const reason = text(value.reason, MAX_NOTE);
  if (reason !== '') card.reason = reason;
  if (value.blocked === true) card.blocked = true;
  if (!Array.isArray(value.rows) || value.rows.length === 0 || value.rows.length > MAX_ROWS) issues.push(`rows: 1-${MAX_ROWS} rows`);
  else card.rows = value.rows.map((row, index) => readRow(row, index, issues)).filter(Boolean);
  if (card.rows?.some(row => row.op === 'drop') && card.rows.length > 1) issues.push('rows: dropping the whole task is a row of its own');
  return issues.length ? { issues } : { card };
}

/** apply (keeping every row not listed in `skip`), or reject with an optional note. */
export function readAdjustAnswer(card, raw) {
  if (!objects(raw)) return { error: 'No answer. / 没有收到回答。' };
  const note = text(raw.note, MAX_NOTE);
  if (raw.decision === 'reject') return { answer: { decision: 'reject', ...note ? { note } : {} } };
  if (raw.decision !== 'apply') return { error: 'Choose apply or reject. / 请选择应用或拒绝。' };
  const keys = new Set(card.rows.map(row => row.key));
  const skip = Array.isArray(raw.skip) ? [...new Set(raw.skip.filter(key => keys.has(key)))] : [];
  if (skip.length === card.rows.length) return { error: 'Keep at least one row, or reject. / 至少保留一行，或选择拒绝。' };
  return { answer: { decision: 'apply', ...skip.length ? { skip } : {}, ...note ? { note } : {} } };
}

// ---- stored answers --------------------------------------------------------------------------

/** A stored answer re-read for the projection, by card kind; undefined drops it. */
export function storedTaskAnswer(card, value) {
  if (!objects(value)) return undefined;
  if (card.kind === TASK_ASK) return storedAnswers({ ...card, kind: QUESTION_KIND }, value);
  const checked = card.kind === TASK_CONFIRM ? readConfirmAnswer(card, value) : card.kind === TASK_ADJUST ? readAdjustAnswer(card, value) : undefined;
  return checked?.answer;
}
