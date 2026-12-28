// What the user says to a subagent directly reaches its parent as an internal card: a record in the
// parent's log that enters the parent's context and is never drawn in the chat.
//
// - The subagent files it: `task report` with the user's instructions as checkable items.
// - If it does not within two steps, waits for the user on a card, or ends its turn first, the user's
//   words are passed on as they are, so the parent always learns about them in time.
// - Every live ancestor receives the card; one that is not loaded receives it when it next runs.

import { LEDGER_EVENT as CARDS_EVENT } from './ledger-state.mjs';
import { isSubagentSession } from './subagent-interaction.mjs';
import { hasDirectInput, ownSince } from './subagent-direct.mjs';
import { bindRuntime, registerProjection, sessionRecords, startLayer } from '../core/layer.mjs';
import { isDeepPtcSession } from '../core/session-preset.mjs';
import { registerPart } from '../context/context-parts.mjs';
import { CARD_SOURCE, quote } from '../cards/model-view.mjs';
import { messageText } from '../tasks/task-brief.mjs';

export const INTERVENTION_EVENT = 'plugin:dsh-deep-ptc-mode/intervention';
export const INTERVENTION_KEY = 'deepPtcInterventions';
const CONTEXT_ORDER = 127;
const REMINDER_ORDER = 128;
// Internal cards kept in the parent's context; older ones stay in the log.
const KEEP = 6;
const MAX_WORDS = 1200;
const FALLBACK_STEPS = 2;

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
// What the user chose, without the model-view scaffolding around it.
const answerOnly = text => text.split('\n').filter(line => /^\w+ = /u.test(line)).join('\n') || text;
const clip = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';

export const blankInterventions = () => ({ v: 1, next: 1, cards: [] });

/** Fold internal cards in the parent's log; a fork keeps its own list only. */
export function foldInterventions(state, event) {
  if (event?.type !== INTERVENTION_EVENT || !isRecord(event.data) || event.data.v !== 1 || event.seq < (state.own ?? 0)) return state;
  const { v: _v, ...card } = event.data;
  if (typeof card.child !== 'string' || !Array.isArray(card.words)) return state;
  // An organized card replaces the raw one for the same words.
  const cards = state.cards.filter(row => !(row.auto && row.child === card.child && row.key === card.key));
  return { ...state, next: state.next + 1, cards: [...cards, { ...card, id: `I${state.next}` }].slice(-KEEP) };
}

function parse(value) {
  if (!isRecord(value) || value.v !== 1 || !Array.isArray(value.cards)) throw new Error('Invalid Deep PTC interventions');
  return value;
}

/** The parent's view of the internal cards. */
export function interventionText(state) {
  if (!state?.cards?.length) return '';
  const lines = ['Internal cards: the user wrote to your subagents directly. These are the user’s words with full authority; the chat does not show these cards.',
    'Take them into account now: update the task card (task action=file, or adjust on a confirmed card), your plan and other subagents where they change scope, constraints or acceptance. Do not ask the user to repeat them, and do not undo them.'];
  for (const card of state.cards) {
    lines.push(`[${card.id}] subagent ${card.label ? `${quote(card.label)} ` : ''}${card.child}${card.title ? ` — ${card.title}` : ''}`);
    for (const words of card.words) lines.push(`  ${words.card ? 'card answer' : 'user'}: ${quote(words.text)}`);
    for (const item of card.items ?? []) lines.push(`  - ${item.section}: ${item.text}`);
    if (card.summary) lines.push(`  subagent: ${card.summary}`);
    if (card.auto) lines.push('  (passed on as written; the subagent has not organized it yet)');
  }
  return lines.join('\n');
}

/** The runtime task action=report uses; set once the layer is installed. */
export const interventionRuntime = { report: undefined };

export function apply(ctx, options = {}) {
  return startLayer(ctx, { name: 'deep-ptc-interventions', inject: ['sessionProjections', 'systemPrompt'], apply: child => install(child, options.records ?? sessionRecords) },
    'Deep PTC: direct messages to subagents are not passed to the parent (%s)');
}

export async function install(ctx, records = sessionRecords) {
  const append = await records();
  const projection = await registerProjection(ctx, { key: INTERVENTION_KEY, stateVersion: 1, stateSchema: { parse },
    init: (_header, inherited) => ({ ...blankInterventions(), own: Number(inherited ?? 0) }), apply: foldInterventions });
  // Per subagent: the user's words not yet reported, and the model steps since the first of them.
  const open = new WeakMap();
  // Cards for an ancestor that is not loaded, by session id.
  const waiting = new Map();
  const flushing = new Set();
  const agentOf = id => { try { return ctx.get('agents')?.get?.(id); } catch { return undefined; } };
  // A fork can itself delegate work. Stop at that fork, not its source conversation.
  const parentOf = session => isSubagentSession(session) ? session.header.parentSession : undefined;

  async function store(id, card) {
    const session = agentOf(id)?.session;
    if (session === undefined) { waiting.set(id, [...waiting.get(id) ?? [], card]); return; }
    await append(session, INTERVENTION_EVENT, card);
  }
  async function flush(session) {
    const cards = waiting.get(session.id);
    if (cards === undefined || flushing.has(session.id)) return;
    flushing.add(session.id);
    try {
      while (cards.length > 0) {
        await append(session, INTERVENTION_EVENT, cards[0]);
        cards.shift();
      }
      if (waiting.get(session.id) === cards) waiting.delete(session.id);
    } finally {
      flushing.delete(session.id);
    }
  }
  function ancestors(session) {
    const out = [];
    for (let id = parentOf(session); typeof id === 'string' && !out.includes(id) && out.length < 8; id = parentOf(agentOf(id)?.session)) out.push(id);
    return out;
  }
  const labelOf = session => clip(session?.header?.label ?? session?.header?.agentName ?? session?.header?.title, 120);

  async function send(session, row, filed = {}) {
    const card = { v: 1, child: session.id, ...labelOf(session) ? { label: labelOf(session) } : {}, key: row.key, words: row.words, ...filed };
    for (const id of ancestors(session)) {
      // A fresh snapshot per record: the log keeps its own copy.
      try { await store(id, structuredClone(card)); } catch (error) { ctx.logger?.warn?.('Deep PTC: an internal card did not reach %s (%s)', id, error?.message); }
    }
  }
  async function passOn(session, row) {
    if (row.passed === row.words.length) return;
    row.passed = row.words.length;
    await send(session, row, { auto: true });
  }

  // The session's append guard is still held while session/event callbacks run: defer writes.
  const defer = (fn, label) => queueMicrotask(() => { void fn().catch(error => ctx.logger?.warn?.('Deep PTC: %s (%s)', label, error?.message)); });

  ctx.effect(() => ctx.on('session/event', (session, event) => {
    if (waiting.has(session.id)) defer(() => flush(session), 'internal cards not stored');
    if (!isSubagentSession(session) || !isDeepPtcSession(ctx, session) || event?.seq < ownSince(session)) return;
    const row = open.get(session);
    if (event.type === 'user/message') {
      const card = event.data?.source?.kind === CARD_SOURCE;
      if (!hasDirectInput(event) && !card) return;
      const text = clip(card ? answerOnly(messageText(event.data)) : messageText(event.data), MAX_WORDS);
      if (text === '') return;
      const words = [...row?.words ?? [], { text, ...card ? { card: true } : {} }];
      open.set(session, { key: row?.key ?? `m${event.seq}`, steps: row?.steps ?? 0, passed: row?.passed ?? 0, words: words.slice(-8) });
    } else if (row !== undefined && event.type === CARDS_EVENT && event.data?.op === 'show') {
      defer(() => passOn(session, row), 'internal card pass-on failed');
    } else if (row !== undefined && event.type === 'assistant/message') {
      row.steps += 1;
      if (row.steps >= FALLBACK_STEPS) defer(() => passOn(session, row), 'internal card pass-on failed');
    } else if (row !== undefined && event.type === 'turn/end') {
      open.delete(session);
      defer(() => passOn(session, row), 'internal card pass-on failed');
    }
  }));

  registerPart(ctx, { name: 'deep-ptc:interventions', title: 'What the user told your subagents', order: CONTEXT_ORDER, required: true, interpolate: false, text: ({ agent }) => {
    try { return isDeepPtcSession(ctx, agent?.session) ? interventionText(projection.stateOf(agent.session)) : ''; } catch { return ''; }
  } });
  registerPart(ctx, { name: 'deep-ptc:report-intervention', title: 'Report to the parent', order: REMINDER_ORDER, text: ({ agent }) => {
    const row = agent?.session && open.get(agent.session);
    return row && row.reported !== row.words.length
      ? 'The user wrote to you directly. Before your next other tool call, tell the parent with task action=report (or send_message when you have no task tool): title, the user’s instructions as items (quote their words), and summary (how it changes your assignment and what you will do). Then follow the user.' : '';
  } });

  const runtime = {
    /** task action=report, called by the subagent. */
    async report(session, { title, items, summary }) {
      const row = open.get(session);
      if (row === undefined) throw new Error('There is no new message from the user in this conversation to report.');
      row.reported = row.words.length;
      row.passed = row.words.length;
      await send(session, row, { ...title ? { title } : {}, ...items.length ? { items } : {}, ...summary ? { summary } : {} });
      return { reported: ancestors(session).length, words: row.words.length };
    },
  };
  bindRuntime(ctx, interventionRuntime, { report: runtime.report });
}
