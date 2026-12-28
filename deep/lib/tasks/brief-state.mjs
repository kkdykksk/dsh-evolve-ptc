// Task brief state: its names, the fold over the session log (human messages, card answers and brief
// records), and the views the client and the tool read. Pure: no host service and no I/O.
// 2.8.2 keeps it to read a task brief from 2.8.1 and earlier: lib/tasks/task-context.mjs shows it read-only.
import { CARD_SOURCE } from '../cards/model-view.mjs';
import { MAX_MESSAGES, MAX_MESSAGE, SECTIONS, activeMessages, coverage, isPending, taskTitle } from './task-brief.mjs';
import { messageContent } from './brief-text.mjs';

export const BRIEF_KEY = 'deepPtcBrief';
export const BRIEF_EVENT = 'plugin:dsh-deep-ptc-mode/brief';
export const BRIEF_COMMAND = 'deep-ptc-brief';
export const BRIEF_TOOL = 'task_brief';
export const BRIEF_SOURCE = 'deep-ptc-brief';
export const REVISION_SOURCE = 'deep-ptc-brief-revision';
export const FEEDBACK_START = '\nUser feedback: ';

// Open items hold the review until the user has dealt with every item.
export const pendingItem = state => state.items.find(item => item.status === 'open' && item.basis !== 'confirmed');
export const needsApproval = state => !state.revising && !!pendingItem(state);

/** Mark messages for the next pre-step: their nodes become the brief stubs. The user's items become confirmed. */
function condenseMarks(brief, refs) {
  return { ...brief,
    items: brief.items.map(item => refs.has(item.from) && item.basis === 'user' ? { ...item, basis: 'confirmed' } : item),
    messages: brief.messages.map(message => refs.has(message.ref) ? { ...message, pending: 'condense' } : message) };
}

/**
 * Answering the last review item is the confirmation: the reviewed messages leave the model's context
 * at the next pre-step, exactly as the separate condense button did. The chat and the log keep the
 * originals, and restore still brings one back.
 */
export function condenseReviewed(brief) {
  const refs = new Set(activeMessages(brief).filter(message => !message.condensed && brief.items.some(item => item.from === message.ref)).map(message => message.ref));
  return refs.size === 0 ? brief : condenseMarks(brief, refs);
}

export const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

const appended = event => event?.type === 'user/message' && (event.surfaceOp === undefined || event.surfaceOp === 'append');

export const humanMessage = event => appended(event) && event.data?.source?.kind === 'user';

// Card answers and button choices are the user's words too: the brief can quote them.
const cardAnswer = event => appended(event) && event.data?.source?.kind === CARD_SOURCE;

/** A card answer as quotable text: `prompt：value` per answer, without the model-view scaffolding. */
export function cardAnswerText(text) {
  const lines = [];
  for (const line of text.split('\n')) {
    const match = /^[A-Za-z][\w]* = (.*?)(?:\s{2,}# (.*))?$/u.exec(line);
    if (!match) continue;
    const words = [...match[1].matchAll(/«([^»]*)»/gu)].map(found => found[1]);
    const value = words.length ? words.join('、') : match[1].replace(/^\[|\]$/gu, '');
    lines.push(match[2] ? `${match[2]}：${value}` : value);
  }
  return lines.join('\n');
}

// ---- State ------------------------------------------------------------------------------------

/** The card rows of one brief version: items and the source messages with their coverage. */
function viewRows(state) {
  const filed = activeMessages(state).filter(message => message.condensed || message.pending || message.skipped?.length || state.items.some(item => item.from === message.ref));
  return { items: state.items, messages: filed.map(message => ({ ref: message.ref, turn: message.turn, preview: message.text.slice(0, 160),
    ...coverage(message, state.items), ...message.condensed ? { condensed: true } : {}, ...message.pending ? { pending: message.pending } : {} })) };
}

/** One card version, kept for the turn it was current: history renders from these. */
function versionOf(state) {
  const rows = viewRows(state);
  return { rev: state.rev, turn: state.updatedTurn, items: rows.items, messages: rows.messages };
}

// Keep the newest messages, but never drop one the brief still points at.
function trimMessages(messages, items) {
  if (messages.length <= MAX_MESSAGES) return messages;
  const used = new Set(items.map(item => item.from));
  const out = [];
  let budget = messages.length - MAX_MESSAGES;
  for (const message of messages) {
    if (budget > 0 && !used.has(message.ref) && !message.condensed) { budget--; continue; }
    out.push(message);
  }
  return out;
}

const MARKS = ['skipped', 'condensed', 'pending', 'stubSeq'];

function marksOf(message) {
  return Object.fromEntries(MARKS.filter(key => message[key] !== undefined).map(key => [key, message[key]]));
}

/**
 * A record carries the brief and each message's marks; message text is folded from the log.
 * One review round keeps one chat node: while a round is open, every record names its anchor, so the
 * next item replaces the decided one in the same card instead of opening a node further down.
 * @param extra - `{ completed }` when the record archives the task.
 */
export function briefRecord(brief, feedback, extra = {}) {
  const prior = brief.versions?.at(-1);
  const open = prior?.round && !prior.settled;
  // A settled change keeps the node its proposal opened; every other record starts its own node.
  const anchor = extra.anchor ?? (open && !extra.completed ? prior.anchor ?? prior.rev : brief.rev);
  return { v: 1, single: true, rev: brief.rev, anchor, ...(brief.revising ? { revising: brief.revising } : {}), ...(feedback ? { feedback } : {}),
    ...(brief.proposal ? { proposal: brief.proposal } : {}), ...(extra.changeSettled ? { changeSettled: extra.changeSettled } : {}),
    ...(extra.reviewSettled ? { reviewSettled: extra.reviewSettled } : {}),
    ...(Number.isSafeInteger(brief.since) ? { since: brief.since } : {}), ...(extra.completed ? { completed: extra.completed } : {}),
    updatedTurn: brief.updatedTurn, next: brief.next, items: brief.items,
    marks: Object.fromEntries(brief.messages.filter(message => Object.keys(marksOf(message)).length).map(message => [message.ref, marksOf(message)])) };
}

// The user's decisions a record makes: items that waited for review before it and no longer do.
function decisionsOf(state, next, record) {
  if (state.revising) return [];
  const out = [];
  for (const item of state.items.filter(isPending)) {
    const after = next.items.find(row => row.id === item.id);
    if (after && isPending(after)) continue;
    if (next.revising?.item?.id === item.id) out.push({ item, outcome: 'returned', feedback: record.feedback ?? next.revising.feedback });
    else out.push({ item: after ?? item, outcome: after ? 'confirmed' : 'declined' });
  }
  return out;
}

// A later decision on the same item replaces the earlier one; a returned item keeps the user's note.
function mergeDecisions(list = [], entries) {
  const out = [...list];
  for (const entry of entries) {
    const at = out.findIndex(row => row.item.id === entry.item.id);
    if (at < 0) { out.push(entry); continue; }
    out[at] = { ...entry, ...(out[at].feedback && !entry.feedback ? { feedback: out[at].feedback } : {}) };
  }
  return out;
}

export function foldBrief(state, event) {
  if (event?.type === 'turn/start') {
    const turn = event.data?.turn;
    return Number.isSafeInteger(turn) && turn > state.turn ? { ...state, turn } : state;
  }
  const revisionNotice = appended(event) && event.data?.source?.kind === REVISION_SOURCE;
  if ((humanMessage(event) || cardAnswer(event) || revisionNotice) && Number.isSafeInteger(event.seq)) {
    const ref = `m${event.seq}`;
    if (state.messages.some(message => message.ref === ref)) return state;
    const card = cardAnswer(event);
    const content = messageContent(event.data);
    const text = revisionNotice ? content.slice(content.indexOf(FEEDBACK_START) + FEEDBACK_START.length) : card ? cardAnswerText(content) : content;
    if (text.trim() === '') return state;
    const kept = text.slice(0, MAX_MESSAGE);
    return { ...state, messages: trimMessages([...state.messages, { ref, seq: event.seq, turn: state.turn, text: kept,
      ...text.length > kept.length ? { fullLength: text.length } : {}, ...card ? { card: true } : {} }], state.items) };
  }
  if (event?.type !== BRIEF_EVENT || !isRecord(event.data) || event.data.v !== 1) return state;
  const record = event.data;
  if (!Array.isArray(record.items) || !isRecord(record.next) || !Number.isSafeInteger(record.rev)) return state;
  const marks = isRecord(record.marks) ? record.marks : {};
  const messages = state.messages.map(message => {
    const { skipped: _s, condensed: _c, pending: _p, stubSeq: _q, ...rest } = message;
    const mark = isRecord(marks[message.ref]) ? marks[message.ref] : {};
    return { ...rest, ...Array.isArray(mark.skipped) ? { skipped: mark.skipped.filter(span => typeof span === 'string') } : {},
      ...mark.condensed === true ? { condensed: true } : {}, ...mark.pending === 'condense' || mark.pending === 'restore' ? { pending: mark.pending } : {},
      ...Number.isSafeInteger(mark.stubSeq) ? { stubSeq: mark.stubSeq } : {} };
  });
  const items = record.items.filter(item => isRecord(item) && typeof item.id === 'string' && SECTIONS.includes(item.section) && typeof item.text === 'string');
  const next = { ...state, rev: record.rev, updatedTurn: Number.isSafeInteger(record.updatedTurn) ? record.updatedTurn : state.turn, next: record.next, items, messages };
  if (isRecord(record.reviewSettled)) next.reviewSettled = record.reviewSettled;
  else if (isRecord(next.reviewSettled) && record.rev > next.reviewSettled.rev) delete next.reviewSettled;
  if (record.single) {
    if (record.revising) next.revising = record.revising;
    else delete next.revising;
    if (isRecord(record.proposal)) next.proposal = record.proposal;
    else delete next.proposal;
    if (Number.isSafeInteger(record.since)) next.since = record.since;
    const history = [...(state.versions ?? [])];
    if (record.rev < state.rev) return state;
    if (record.rev === state.rev) return { ...next, versions: history };
    const prior = history.at(-1);
    const round = prior?.round && !prior.settled ? prior : undefined;
    const decided = decisionsOf(state, next, record);
    // One chat node per change: the proposal record opens it, the decision settles it in place. The
    // card keeps its anchor, so the user's answer lands on the card that asked.
    const change = isRecord(record.proposal) ? record.proposal : undefined;
    const settledChange = isRecord(record.changeSettled) ? record.changeSettled : undefined;
    if (change || settledChange) {
      const id = change?.id ?? settledChange.id;
      const at = history.findIndex(row => row.change?.id === id);
      if (at >= 0) {
        if (settledChange) history[at] = { ...history[at], rev: next.rev, settled: true, outcome: settledChange.outcome,
          ...(isRecord(settledChange.applied) ? { applied: settledChange.applied } : {}) };
        else if (change) history[at] = { ...history[at], rev: next.rev, change };
      } else if (change) {
        history.push({ change, anchor: record.anchor ?? next.rev, rev: next.rev, turn: next.updatedTurn, askedSeq: event.seq, settled: false });
      }
    }
    // Completing archives the task: the open round closes and a receipt takes its own node.
    if (isRecord(record.completed)) {
      if (round) {
        const entry = { ...round, rev: next.rev, items: [], queue: [], decided: mergeDecisions(round.decided, decided), settled: true };
        delete entry.waiting;
        history[history.length - 1] = entry;
      }
      history.push({ completed: record.completed, rev: next.rev, ...(record.anchor === undefined ? {} : { anchor: record.anchor }), turn: next.updatedTurn, items: [], messages: [] });
      return { ...next, tasks: [...(state.tasks ?? []), record.completed].slice(-20), versions: history };
    }
    const head = !next.revising && pendingItem(next);
    const queue = next.items.filter(isPending).map(item => item.id);
    if (head || next.revising) {
      const fields = { rev: next.rev, items: head ? [head] : [], queue };
      if (next.revising) fields.waiting = next.revising.item.id;
      if (round) {
        const entry = { ...round, ...fields, decided: mergeDecisions(round.decided, decided),
          askedSeq: head && head.id === round.items[0]?.id ? round.askedSeq : event.seq };
        if (!next.revising) delete entry.waiting;
        history[history.length - 1] = entry;
      } else {
        history.push({ round: true, ...(record.anchor === undefined ? {} : { anchor: record.anchor }), turn: next.updatedTurn, askedSeq: event.seq, messages: [], ...fields, decided });
      }
    } else if (round) {
      const entry = { ...round, rev: next.rev, items: [], queue: [], decided: mergeDecisions(round.decided, decided), settled: true };
      delete entry.waiting;
      history[history.length - 1] = entry;
    }
    return { ...next, versions: history };
  }
  const versions = Array.isArray(state.versions) ? state.versions : [];
  const last = versions[versions.length - 1];
  // Replace the draft as it changes. A settled approval is immutable, including when a
  // second approval is requested later in the very same turn.
  const history = versions.slice();
  if (!last || next.rev > last.rev) {
    const draft = last && !last.settled && needsApproval(last);
    const version = { ...versionOf(next), anchor: record.anchor ?? (draft ? last.anchor ?? last.rev : next.rev) };
    if (draft) {
      history.pop();
      version.turn = last.turn;
      if (!needsApproval(next)) version.settled = true;
    } else if (last && !last.settled && last.turn === next.updatedTurn) {
      history.pop();
    }
    if (record.feedback && draft) Object.assign(version, { items: last.items, messages: last.messages, feedback: record.feedback, settled: true });
    history.push(version);
  }
  return { ...next, versions: history };
}

export function parseBrief(value) {
  if (!isRecord(value) || value.v !== 1 || !Array.isArray(value.items) || !Array.isArray(value.messages)) throw new Error('Invalid Deep PTC task brief');
  return { ...value, versions: Array.isArray(value.versions) ? value.versions : [] };
}

/** What the card reads: the brief, each filed message with its coverage, and the per-turn history. */
export function briefView(state) {
  const rows = viewRows(state);
  return { ...(state.delegated ? { delegated: true } : {}), v: 1, rev: state.rev, ...(state.revising ? { revising: state.revising } : {}), ...(state.proposal ? { proposal: state.proposal } : {}), ...(state.reviewSettled ? { reviewSettled: state.reviewSettled } : {}), turn: state.turn, updatedTurn: state.updatedTurn, items: rows.items, messages: rows.messages,
    title: taskTitle(state), tasks: Array.isArray(state.tasks) ? state.tasks.slice(-8) : [], versions: Array.isArray(state.versions) ? state.versions : [] };
}

export function parseBriefView(value) {
  if (!isRecord(value) || value.v !== 1 || !Array.isArray(value.items) || !Array.isArray(value.messages)) throw new Error('Invalid Deep PTC task brief view');
  return { ...value, versions: Array.isArray(value.versions) ? value.versions : [] };
}

// ---- Runtime ----------------------------------------------------------------------------------
