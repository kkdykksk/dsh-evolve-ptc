// Task brief: the conversation's goals, constraints and acceptance criteria, filed by the model
// from the user's messages and checked by the user.
//
// Users write the way people talk: requests, limits and background mixed in one message and spread
// over several. The model files them into one brief with stable ids. Each item that restates the
// user carries a verbatim quote, checked against the message, so a misreading shows next to the
// words it came from. Implicit needs the model infers are marked as such.
//
// Coverage keeps the brief honest: every clause of a filed message is either quoted by an item or
// marked as carrying no task content, and whatever is left is shown as unfiled text. Filing a message leaves the
// user's words in the host's history unchanged.
//
// This module is pure. Since 2.8.2 the task system (lib/tasks/task-*.mjs) reuses its filing rules and limits;
// the brief's own prompt texts and card edits went with the brief tool.

import { readReview } from '../cards/review-versions.mjs';
import { acceptanceProgress } from './brief-progress.mjs';
import { messageContent } from './brief-text.mjs';

import { ITEM_PREFIX, ITEM_SECTIONS, nextIds } from './task-sections.mjs';

export const SECTIONS = [...ITEM_SECTIONS, 'question'];
export const PREFIX = { ...ITEM_PREFIX, question: 'O' };
const SECTION_OF = Object.fromEntries(Object.entries(PREFIX).map(([section, prefix]) => [prefix, section]));
export const SECTION_TITLES = {
  goal: 'Goals', constraint: 'Constraints', acceptance: 'Acceptance — verify each item as soon as its work is done and mark it done then, not only at the end',
  step: 'Execution steps (preview)', deliverable: 'Deliverables (preview)',
  context: 'Context', question: 'Open questions — settle with the user (ask_user)',
};
export const STATUSES = ['open', 'done', 'dropped'];
export const MAX_ITEMS = 200;
export const MAX_TEXT = 600;
export const MAX_QUOTE = 400;
export const MAX_MESSAGES = 16;
export const MAX_MESSAGE = 6000;
const MAX_SKIPS = 24;
const MIN_QUOTE = 2;
const ITEM_ID = /^[A-Z][1-9]\d{0,2}$/u;
export const REF = /^m\d{1,9}$/u;

const flat = value => typeof value === 'string' ? value.replace(/\s+/gu, ' ').trim() : '';
export const clip = (value, max) => flat(value).slice(0, max);
export const quoted = value => `«${flat(value)}»`;

/** Messages of the current task: those after the last archived task. Condensed ones stay listed elsewhere. */
export const activeMessages = brief => Number.isSafeInteger(brief.since) ? brief.messages.filter(message => !(message.seq <= brief.since)) : brief.messages;
/** An item that still waits for the user's review. */
export const isPending = item => item.status === 'open' && item.basis !== 'confirmed';
/** Every goal and acceptance item is finished (and there is at least one). */
export function allDone(brief) {
  const rows = brief.items.filter(item => (item.section === 'goal' || item.section === 'acceptance') && item.status !== 'dropped');
  return rows.length > 0 && rows.every(item => item.status === 'done');
}

/** A short name for the task: its first goal, else its first item. */
export function taskTitle(brief) {
  const live = brief.items.filter(item => item.status !== 'dropped');
  const first = live.find(item => item.section === 'goal') ?? live[0];
  return first ? clip(first.text, 60) : '';
}

export function blankBrief() {
  return { v: 1, rev: 0, turn: 0, updatedTurn: -1, next: { ...nextIds(), O: 1 }, items: [], messages: [], versions: [] };
}

// ---- Messages and coverage --------------------------------------------------------------------

/** The text the brief keeps: the first MAX_MESSAGE characters of a message. */
export const messageText = message => messageContent(message).slice(0, MAX_MESSAGE);

/** The message as the brief sees it: whitespace collapsed, so quotes match across line breaks. */
const normal = text => flat(text);

// A one-character revision can be a complete instruction. Never accept a
// single character picked out of a longer message as its evidence.
const wholeRevision = (message, needle) => message.revision && needle.length > 0 && normal(message.text) === needle;

// Clauses: split at sentence ends, line breaks and the commas people chain requests with.
// The dot ends a sentence only before whitespace or the end; testing one character at a time
// would see the end of that character and split every file name, decimal and version number.
// Colons are not delimiters: they belong to drive letters, URLs and times.
const CLAUSE_END = /[。！？!?；;\n，,、]|\.(?=\s|$)/gu;
// Characters that carry meaning; punctuation and spaces do not count toward coverage.
const MEANINGFUL = /[\p{L}\p{N}]/u;

/** Clause ranges of a normalized text: `{ start, end, size }`, size counting meaningful characters. */
export function clauses(text) {
  const out = [];
  let start = 0;
  const push = end => {
    const slice = text.slice(start, end);
    const size = [...slice].filter(char => MEANINGFUL.test(char)).length;
    if (size > 0) out.push({ start, end, size });
  };
  for (const match of text.matchAll(CLAUSE_END)) {
    const end = match.index + match[0].length;
    push(end);
    start = end;
  }
  if (start < text.length) push(text.length);
  return out;
}

/** Where a quote occurs in a normalized message text, or -1. */
export function locate(text, quote) {
  const needle = normal(quote);
  return needle.length < MIN_QUOTE ? -1 : text.indexOf(needle);
}

/**
 * Which clauses of a message the brief accounts for. A clause counts only when every meaningful
 * character falls inside a quote of an item or a skip. A partially quoted clause stays visible:
 * a file suffix or a word after the quoted part must never be condensed away.
 * @returns `{ total, covered, unfiled }`: clause counts and the unfiled text, merged and verbatim.
 */
export function coverage(message, items) {
  const text = normal(message.text);
  const marked = new Uint8Array(text.length);
  const spans = [...items.filter(item => item.from === message.ref && item.quote && item.status !== 'dropped').map(item => item.quote), ...message.skipped ?? []];
  for (const span of spans) {
    const needle = normal(span);
    if (needle.length < MIN_QUOTE && !wholeRevision(message, needle)) continue;
    for (let at = text.indexOf(needle); at >= 0; at = text.indexOf(needle, at + 1)) marked.fill(1, at, at + needle.length);
  }
  const all = clauses(text);
  const covered = all.filter(clause => {
    for (let index = clause.start; index < clause.end; index++) {
      if (!marked[index] && MEANINGFUL.test(text[index])) return false;
    }
    return true;
  }).length;
  // Report the unquoted characters themselves, not the whole clause: the model sees the file
  // suffix or word that the quote left out, without re-reading the part it already filed.
  const unfiled = [];
  let run;
  for (let index = 0; index < text.length; index++) {
    if (marked[index]) {
      if (run !== undefined) { unfiled.push(run); run = undefined; }
      continue;
    }
    if (MEANINGFUL.test(text[index])) {
      if (run === undefined) run = { start: index, end: index + 1 };
      else run.end = index + 1;
    } else if (run !== undefined) {
      run.end = index + 1;
    }
  }
  if (run !== undefined) unfiled.push(run);
  return { total: all.length, covered,
    unfiled: unfiled.map(range => text.slice(range.start, range.end).replace(/^[\s，,、：:；;]+|[\s，,、：:；;]+$/gu, '')).filter(Boolean) };
}

// ---- Updates ----------------------------------------------------------------------------------

/** Find the message a quote comes from: the named one, else the newest message containing it. */
function sourceOf(brief, quote, from) {
  const active = activeMessages(brief);
  const pool = typeof from === 'string' && REF.test(from) ? active.filter(message => message.ref === from) : [...active].reverse();
  return pool.find(message => quote.length < MIN_QUOTE ? wholeRevision(message, quote) : locate(normal(message.text), quote) >= 0);
}

const changeText = changes => [...changes.added.map(id => `+${id}`), ...changes.changed.map(id => `~${id}`), ...changes.done.map(id => `✓${id}`),
  ...changes.removed.map(id => `−${id}`)].join(' ');

/**
 * Apply the model's update. Items it does not mention stay. Invalid entries are reported and left
 * out; the rest applies, so one bad quote does not cost the whole update.
 * @param args - `{ items?, remove?, done?, skip? }` from the task_brief tool.
 * @returns `{ brief, changes, rejected, text }`.
 */
export function applyUpdate(brief, args, turn, sections = SECTIONS) {
  const rejected = [];
  const next = { ...brief.next, ...nextIds(brief.items, brief.next) };
  let items = brief.items.map(item => ({ ...item }));
  const changes = { added: [], changed: [], removed: [], done: [] };
  const byId = id => items.find(item => item.id === id);
  for (const [index, raw] of (Array.isArray(args.items) ? args.items : []).entries()) {
    const at = `items.${index}`;
    const text = clip(raw?.text, MAX_TEXT);
    if (text === '') { rejected.push(`${at}: text required`); continue; }
    const current = typeof raw?.id === 'string' ? byId(raw.id) : undefined;
    if (raw?.id !== undefined && current === undefined) { rejected.push(`${at}: unknown id ${raw.id}; omit id for a new item`); continue; }
    if (current?.basis === 'confirmed' && current.text !== text) { rejected.push(`${at}: ${current.id} was confirmed by the user; change it only when the user asks, or add a new item`); continue; }
    if (current?.basis === 'confirmed') {
      if (raw.question !== undefined || raw.versions !== undefined) rejected.push(at + ': propose alternatives as a new item');
      continue;
    }
    const section = current?.section ?? raw?.section;
    if (!sections.includes(section) || (raw?.section !== undefined && !sections.includes(raw.section))) {
      rejected.push(`${at}: section must be one of ${sections.join(', ')}` + (raw?.section === 'question' ? '; ask open questions with task action=ask' : ''));
      continue;
    }
    let basis = 'inferred';
    let quote;
    let from;
    if (raw?.inferred !== true) {
      const wanted = clip(raw?.quote, MAX_QUOTE);
      const source = sourceOf(brief, wanted, raw?.from);
      if (!source && wanted.length < MIN_QUOTE) { rejected.push(`${at}: quote the user's words verbatim, or set inferred:true for an implicit need`); continue; }
      if (source === undefined) { rejected.push(`${at}: quote ${quoted(wanted)} is not in ${raw?.from ?? 'the recent user messages'}; copy the words exactly`); continue; }
      basis = current?.basis === 'confirmed' ? 'confirmed' : 'user';
      quote = wanted;
      from = source.ref;
    }
    let review;
    try {
      review = readReview(raw, option => {
        if (typeof option.text !== 'string' || !option.text.trim() || option.text.trim().length > MAX_TEXT) throw new Error('versions.text: expected a complete task item up to ' + MAX_TEXT + ' characters');
        return { text: option.text.trim() };
      });
    } catch (error) { rejected.push(at + ': ' + error.message); continue; }
    const item = { id: current?.id, section, text, ...(review ? { review } : {}), basis, ...quote ? { quote, from } : {}, status: current?.status ?? 'open', turn };
    if (current === undefined) {
      if (items.length >= MAX_ITEMS) { rejected.push(`${at}: the brief holds at most ${MAX_ITEMS} items; remove or merge some`); continue; }
      const prefix = PREFIX[section];
      item.id = `${prefix}${next[prefix]}`;
      next[prefix] += 1;
      items.push(item);
      changes.added.push(item.id);
    } else if (JSON.stringify({ ...current, turn }) !== JSON.stringify(item)) {
      items = items.map(row => row.id === current.id ? item : row);
      changes.changed.push(item.id);
    }
  }
  for (const id of Array.isArray(args.done) ? args.done : []) {
    const item = byId(id);
    if (item === undefined) { rejected.push(`done: unknown id ${id}`); continue; }
    if (item.status !== 'done') { items = items.map(row => row.id === id ? { ...row, status: 'done', turn } : row); changes.done.push(id); }
  }
  for (const id of Array.isArray(args.remove) ? args.remove : []) {
    const item = byId(id);
    if (item === undefined) { rejected.push(`remove: unknown id ${id}`); continue; }
    if (item.basis === 'confirmed') { rejected.push(`remove: ${id} was confirmed by the user; propose it with task_brief action=change so they confirm on the card`); continue; }
    items = items.filter(row => row.id !== id);
    changes.removed.push(id);
  }
  let messages = brief.messages;
  for (const [index, raw] of (Array.isArray(args.skip) ? args.skip : []).entries()) {
    const wanted = clip(typeof raw === 'string' ? raw : raw?.quote, MAX_QUOTE);
    const source = sourceOf({ messages, since: brief.since }, wanted, raw?.from);
    if (source === undefined) { rejected.push(`skip.${index}: ${quoted(wanted)} is not in the recent user messages`); continue; }
    messages = messages.map(message => message.ref === source.ref
      ? { ...message, skipped: [...(message.skipped ?? []).filter(span => span !== wanted), wanted].slice(-MAX_SKIPS) } : message);
  }
  const changed = Object.values(changes).some(list => list.length > 0) || messages !== brief.messages;
  const result = changed ? { ...brief, rev: brief.rev + 1, updatedTurn: turn, next, items, messages } : brief;
  return { brief: result, changes, rejected, text: changeText(changes) };
}

/** The coverage report the tool returns: only messages with something left to file. */
export function openCoverage(brief) {
  return activeMessages(brief).filter(message => message.filed || brief.items.some(item => item.from === message.ref) || message.skipped?.length)
    .map(message => ({ ref: message.ref, ...coverage(message, brief.items) }))
    .filter(row => row.unfiled.length > 0)
    .map(row => ({ ref: row.ref, covered: `${row.covered}/${row.total}`, unfiled: row.unfiled }));
}

/** Whether a message has task content worth filing: long, several clauses, or a rule word. */
export function substantive(text) {
  const plain = normal(text);
  if (plain.length >= 60) return true;
  if (clauses(plain).length >= 3) return true;
  return /必须|不要|不能|别|只能|只要|务必|一定|禁止|保留|不用|要求|\bmust\b|\bdon'?t\b|\bnever\b|\bonly\b|\bkeep\b/iu.test(plain);
}

/** Item id → section, for readers that only have the id. */
export const sectionOfId = id => ITEM_ID.test(id) ? SECTION_OF[id[0]] : undefined;
