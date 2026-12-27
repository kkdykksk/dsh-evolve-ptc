// The Deep task card: its state folded from the session log. Pure: no host service and no I/O.
//
// A task has a draft and confirmed versions.
//   draft     what the model filed from the user's words, item by item, each item quoting the user or
//             marked inferred; it becomes a version only when the user confirms it on a card;
//   versions  every confirmed task card, newest last; the newest one is the task. A version is never
//             edited: a change the user approves (an adjustment, a reconfirmation) adds a version.
//
// The task card has three states the user can see, all derived from the log:
//   pending        待确认    a draft exists, or nothing is confirmed yet;
//   confirmed      被确认    the newest version is confirmed and the user has not written since;
//   was-confirmed  曾被确认  the user wrote in the chat after the last confirmation: their message may
//                            carry new requirements, so the card has to be confirmed again.
// Only the user's chat message demotes the card; a card answer never does (it is quotable, and a card
// answer that changes the task leads to an adjustment card). A closed task reads done or dropped
// until the next task is filed.
//
// The fold also keeps the user's recent messages (quotable, with coverage), the continuation rounds
// since the last confirmation, and whether the user stopped the run (paused until their next valid
// interaction).
//
// Execution has its own hold, apart from the task card's confirmation (2.9.0, #93):
//   paused  the user pressed stop; their next valid interaction (chat or card answer) ends it.
//   hold    a lasting pause: the user chose an option or button marked effect "pause", asked the model
//           to wait (task action=pause), or paused from the panel. It survives chat, card answers,
//           reconfirmations, a closed task and restarts; only a `release` record issued against the
//           current rev ends it (the user's resume command). The task version and its confirmation are
//           untouched: a held card stays confirmed and resumes where it stopped.

import { CARD_SOURCE, CHANNELS, SYSTEM_SOURCE, isValidInteraction } from '../interaction/sources.mjs';
import { MAX_MESSAGES, MAX_MESSAGE } from './task-brief.mjs';
import { messageContent } from './brief-text.mjs';
import { cardAnswerText } from './brief-state.mjs';
import { ITEM_SECTIONS } from './task-bodies.mjs';
import { pendingRevision, revisionText } from './task-revision.mjs';

export const TASK_EVENT = 'plugin:dsh-deep-ptc-mode/task';
export const TASK_KEY = 'deepPtcTask';
export const TASK_TOOL = 'task';
export const RECORD_VERSION = 1;
export const STATUSES = ['none', 'pending', 'confirmed', 'was-confirmed', 'done', 'dropped'];

const MAX_VERSIONS = 40;
const MAX_TASKS = 20;
const MAX_EVIDENCE = 400;
const ITEM_ID = /^[GCAK][1-9]\d{0,2}$/u;
const MARKS = ['skipped', 'condensed', 'pending', 'stubSeq'];

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const appended = event => event?.type === 'user/message' && (event.surfaceOp === undefined || event.surfaceOp === 'append');
const kindOf = event => event?.data?.source?.kind;

export const blankCounters = () => ({ G: 1, C: 1, A: 1, K: 1 });

export function blankTask() {
  return { v: RECORD_VERSION, turn: 0, rev: 0, draft: null, versions: [], progress: {}, messages: [], rounds: 0, paused: false, tasks: [] };
}

// ---- Derived views ---------------------------------------------------------------------------

/** The task in force: the newest confirmed version, unless the task was closed after it. */
export function currentVersion(state) {
  const latest = state.versions.at(-1);
  if (latest === undefined || (state.closed && state.closed.seq >= latest.seq)) return undefined;
  return latest;
}

/** One of STATUSES. */
export function taskStatus(state) {
  if (state.draft) return 'pending';
  const latest = state.versions.at(-1);
  if (state.closed && (latest === undefined || state.closed.seq >= latest.seq)) return state.closed.status;
  if (latest === undefined) return 'none';
  return state.demoted === undefined ? 'confirmed' : 'was-confirmed';
}

/** The items of the task in force with their progress. */
export function liveItems(state) {
  const version = currentVersion(state);
  if (version === undefined) return [];
  return version.items.map(item => state.progress[item.id] ? { ...item, done: state.progress[item.id] } : item);
}

/** Goal and acceptance items not yet marked done. */
export const openChecks = state => liveItems(state).filter(item => (item.section === 'goal' || item.section === 'acceptance') && !item.done);

/** A short name for a task: its first goal, else its first item. */
export function titleOf(items) {
  const first = items.find(item => item.section === 'goal') ?? items[0];
  return first ? first.text.replace(/\s+/gu, ' ').trim().slice(0, 60) : '';
}

/** Messages of the current task: those after the last closed task. */
export const activeMessages = state => Number.isSafeInteger(state.since) ? state.messages.filter(message => !(message.seq <= state.since)) : state.messages;

/** The next free id per section after these items. */
export function countersOf(items) {
  const next = blankCounters();
  for (const item of items) {
    const prefix = item.id?.[0], number = Number(item.id?.slice(1));
    if (next[prefix] !== undefined && Number.isSafeInteger(number) && number >= next[prefix]) next[prefix] = number + 1;
  }
  return next;
}

// ---- Records -----------------------------------------------------------------------------------
// The runtime builds records; only the fold interprets them. Message marks (skipped spans, condensed
// messages) travel with the records that change them.

const marksOf = messages => Object.fromEntries(messages.map(message => [message.ref,
  Object.fromEntries(MARKS.filter(key => message[key] !== undefined).map(key => [key, message[key]]))]).filter(([, mark]) => Object.keys(mark).length));

export const records = {
  /** The model's draft as it stands now (`null` drops it), with the message marks. */
  draft: (draft, messages) => ({ v: RECORD_VERSION, op: 'draft', draft, marks: marksOf(messages) }),
  /** A confirmed version: `via` new, reconfirm, keep, adjust, assign or direct (a subagent filing the user's words). */
  confirm: (items, via, extra = {}) => ({ v: RECORD_VERSION, op: 'confirm', items, via, ...extra }),
  progress: done => ({ v: RECORD_VERSION, op: 'progress', done }),
  close: closed => ({ v: RECORD_VERSION, op: 'close', closed }),
  marks: messages => ({ v: RECORD_VERSION, op: 'marks', marks: marksOf(messages) }),
  /** A lasting pause: `source` card, model, panel or tui; `card` and `option` when a card set it. */
  hold: ({ reason, source, card, option }) => ({ v: RECORD_VERSION, op: 'hold', hold: { reason, source,
    ...typeof card === 'string' ? { card } : {}, ...typeof option === 'string' ? { option } : {} } }),
  /** The user's resume, issued against the rev they saw; a stale rev changes nothing. */
  release: ({ rev, via }) => ({ v: RECORD_VERSION, op: 'release', rev, via }),
};

export const HOLD_SOURCES = ['card', 'model', 'panel', 'tui'];
const MAX_HOLD_REASON = 200;

function readHold(state, record, seq) {
  if (state.hold) return state; // already held: a retry or a second card changes nothing
  const hold = record.hold;
  if (!isRecord(hold) || !HOLD_SOURCES.includes(hold.source)) return state;
  const reason = typeof hold.reason === 'string' ? hold.reason.replace(/\s+/gu, ' ').trim().slice(0, MAX_HOLD_REASON) : '';
  const task = currentVersion(state)?.v;
  return { ...state, rev: state.rev + 1, hold: { reason, source: hold.source, seq, ...Number.isSafeInteger(task) ? { task } : {},
    ...typeof hold.card === 'string' ? { card: hold.card.slice(0, 64) } : {}, ...typeof hold.option === 'string' ? { option: hold.option.slice(0, 60) } : {} } };
}

function readRelease(state, record, seq) {
  if ((!state.hold && !state.paused) || record.rev !== state.rev) return state;
  const { hold: _h, ...rest } = state;
  return { ...rest, rev: state.rev + 1, paused: false, resumed: { seq, ...typeof record.via === 'string' ? { via: record.via.slice(0, 16) } : {} } };
}

// ---- Fold --------------------------------------------------------------------------------------

function readItems(value) {
  if (!Array.isArray(value)) return undefined;
  const items = value.filter(item => isRecord(item) && ITEM_ID.test(item.id) && ITEM_SECTIONS.includes(item.section) && typeof item.text === 'string')
    .map(({ id, section, text, quote, from, inferred }) => ({ id, section, text,
      ...typeof quote === 'string' && quote ? { quote } : {}, ...typeof from === 'string' && from ? { from } : {}, ...inferred === true ? { inferred: true } : {} }));
  return items;
}

function withMarks(messages, marks) {
  if (!isRecord(marks)) return messages;
  return messages.map(message => {
    const rest = Object.fromEntries(Object.entries(message).filter(([key]) => !MARKS.includes(key)));
    const mark = isRecord(marks[message.ref]) ? marks[message.ref] : {};
    return { ...rest, ...Array.isArray(mark.skipped) ? { skipped: mark.skipped.filter(span => typeof span === 'string') } : {},
      ...mark.condensed === true ? { condensed: true } : {}, ...mark.pending === 'condense' || mark.pending === 'restore' ? { pending: mark.pending } : {},
      ...Number.isSafeInteger(mark.stubSeq) ? { stubSeq: mark.stubSeq } : {} };
  });
}

// Keep the newest messages, but never drop one the task still quotes or needs to revise.
function trimMessages(messages, state) {
  if (messages.length <= MAX_MESSAGES) return messages;
  const used = new Set([...state.draft?.items ?? [], ...currentVersion(state)?.items ?? []].map(item => item.from));
  const revision = pendingRevision({ ...state, messages });
  if (revision) used.add(revision.ref);
  const out = [];
  let budget = messages.length - MAX_MESSAGES;
  for (const message of messages) {
    if (budget > 0 && !used.has(message.ref) && !message.condensed) { budget--; continue; }
    out.push(message);
  }
  return out;
}

/** A task assignment a parent sent this subagent: its items, or undefined. */
export function readAssignment(text) {
  if (typeof text !== 'string' || !text.startsWith('[Deep PTC task assignment]')) return undefined;
  const items = [];
  for (const line of text.split('\n')) {
    const match = /^- ([GCAK][1-9]\d{0,2}) (goal|constraint|acceptance|context): (.+)$/u.exec(line.trim());
    if (match) items.push({ id: match[1], section: match[2], text: match[3].trim() });
  }
  return items.some(item => item.section === 'goal') ? items : undefined;
}

function foldMessage(state, event) {
  const kind = kindOf(event);
  const content = messageContent(event.data);
  // A subagent's assignment arrives as its parent's message, or as the prompt that started it: the
  // task card is confirmed as sent. What the parent writes is never the user's word here.
  const fromParent = kind === 'agent-message' || ((kind === 'user' || kind === undefined) && !event.data?.source?.rpcId);
  if (state.delegated && fromParent) {
    const items = readAssignment(content);
    if (items) return confirmVersion(state, { items, via: 'assign' }, event.seq);
    return state;
  }
  // A continuation round the plugin started counts against the cap.
  if (kind === SYSTEM_SOURCE && event.data?.source?.channel === CHANNELS.continue) return { ...state, rounds: state.rounds + 1 };
  if (!isValidInteraction(event.data)) return state;
  let next = state.paused ? { ...state, paused: false } : state;
  // The user's own chat message after the last confirmation demotes the card; a card answer does not.
  // In a subagent the user's words take effect at once and are filed on the card (task action=report).
  if (kind === 'user' && !next.delegated && currentVersion(next) && next.demoted === undefined && !next.draft) next = { ...next, demoted: event.seq };
  if (kind !== 'user' && kind !== CARD_SOURCE) return next;
  const ref = `m${event.seq}`;
  if (next.messages.some(message => message.ref === ref)) return next;
  const card = kind === CARD_SOURCE;
  const revision = card ? revisionText(event.data, content) : undefined;
  const text = revision ?? (card ? cardAnswerText(content) : content);
  if (text.trim() === '') return next;
  const kept = text.slice(0, MAX_MESSAGE);
  const message = { ref, seq: event.seq, turn: next.turn, text: kept, ...text.length > kept.length ? { fullLength: text.length } : {},
    ...card ? { card: true } : {}, ...revision ? { revision: true } : {} };
  return { ...next, messages: trimMessages([...next.messages, message], next) };
}

function confirmVersion(state, record, seq) {
  const items = readItems(record.items);
  if (!items?.length) return state;
  const v = (state.versions.at(-1)?.v ?? 0) + 1;
  const prior = currentVersion(state);
  // Progress carries over for items the new version keeps word for word.
  const progress = Object.fromEntries(Object.entries(state.progress).filter(([id]) =>
    prior?.items.find(item => item.id === id)?.text === items.find(item => item.id === id)?.text));
  const version = { v, items, seq, turn: state.turn, via: typeof record.via === 'string' ? record.via : 'new',
    ...typeof record.note === 'string' && record.note ? { note: record.note } : {}, ...typeof record.card === 'string' ? { card: record.card } : {} };
  const { demoted: _d, closed: _c, ...rest } = state;
  return { ...rest, rev: state.rev + 1, draft: null, progress: prior ? progress : {}, rounds: 0, paused: false,
    versions: [...state.versions, version].slice(-MAX_VERSIONS) };
}

export function foldTask(state, event) {
  if (event?.type === 'turn/start') {
    const turn = event.data?.turn;
    return Number.isSafeInteger(turn) && turn > state.turn ? { ...state, turn } : state;
  }
  // The user stopped the run: no continuation until their next valid interaction.
  if (event?.type === 'turn/end') {
    const reason = event.data?.reason;
    return reason?.kind === 'aborted' && reason.reason?.kind === 'user' && !state.paused ? { ...state, paused: true } : state;
  }
  if (appended(event) && Number.isSafeInteger(event.seq)) return foldMessage(state, event);
  if (event?.type !== TASK_EVENT || !isRecord(event.data) || event.data.v !== RECORD_VERSION) return state;
  const record = event.data;
  switch (record.op) {
    case 'draft': {
      const messages = withMarks(state.messages, record.marks);
      if (record.draft === null) return { ...state, rev: state.rev + 1, draft: null, messages };
      if (!isRecord(record.draft)) return state;
      const items = readItems(record.draft.items) ?? [];
      const next = isRecord(record.draft.next) ? record.draft.next : blankCounters();
      return { ...state, rev: state.rev + 1, draft: { rev: state.rev + 1, items, next,
        ...record.draft.requiresHostShutdown === true ? { requiresHostShutdown: true } : {},
        ...Number.isSafeInteger(record.draft.base) ? { base: record.draft.base } : {} }, messages };
    }
    case 'confirm':
      return confirmVersion(state, record, event.seq);
    case 'progress': {
      if (!Array.isArray(record.done) || currentVersion(state) === undefined) return state;
      const progress = { ...state.progress };
      for (const row of record.done) {
        if (!isRecord(row) || typeof row.id !== 'string') continue;
        progress[row.id] = { at: event.seq, ...typeof row.evidence === 'string' && row.evidence ? { evidence: row.evidence.slice(0, MAX_EVIDENCE) } : {} };
      }
      return { ...state, rev: state.rev + 1, progress };
    }
    case 'close': {
      const closed = record.closed;
      if (!isRecord(closed) || (closed.status !== 'done' && closed.status !== 'dropped')) return state;
      const entry = { ...closed, seq: event.seq };
      return { ...state, rev: state.rev + 1, draft: null, closed: entry, since: event.seq, progress: {}, rounds: 0,
        tasks: [...state.tasks, entry].slice(-MAX_TASKS) };
    }
    case 'marks':
      return { ...state, messages: withMarks(state.messages, record.marks) };
    case 'hold':
      return readHold(state, record, event.seq);
    case 'release':
      return readRelease(state, record, event.seq);
    default:
      return state;
  }
}

export function parseTask(value) {
  if (!isRecord(value) || value.v !== RECORD_VERSION || !Array.isArray(value.versions) || !Array.isArray(value.messages)) throw new Error('Invalid Deep PTC task state');
  return value;
}

/** What the client reads: the state plus the derived status and the task in force. */
export function taskView(state) {
  const version = currentVersion(state);
  return { ...state, status: taskStatus(state), current: version?.v ?? null, title: titleOf(version?.items ?? state.draft?.items ?? []) };
}
