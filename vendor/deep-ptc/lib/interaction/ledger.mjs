import { isSide, SIDE_READ_ONLY } from '../core/rc-host.mjs';
// Runtime for the interaction ledger: the session projection, the one card command, and the registry
// each card kind and each outside waiting source plugs into.
//
//   ledger      a profile-level session projection over the card records (ledger-state.mjs);
//   command     `deep-ptc-card-act`: every answer, button, close and "unanswered", for every kind;
//   handlers    per kind: what an answer, a close or "unanswered" does beyond recording it;
//   sources     outside things that wait for the user in a conversation (project proposals), so the
//               gate, the notices and "unanswered" see them exactly like cards.
//
// Order matters when a card is settled: the user's decision is handed to the agent before the card is
// recorded as settled, so a held step always wakes on the decision itself, never on a settled card
// with nothing to read (lib/interaction/gate.mjs).

import { bindRuntime, registerProjection, sessionRecords } from '../core/layer.mjs';
import { isSubagentSession, REPORT_TO_PARENT } from './subagent-interaction.mjs';
import { directRuntime } from './subagent-direct.mjs';
import { cardResult, sendResult } from './card-result.mjs';
import { readAnswer } from './bodies.mjs';
import { ANSWERED, LEDGER_EVENT, LEDGER_KEY, MAX_ID, UNANSWERED, archivedReason, blankLedger, foldLedger,
  isWaiting, latestOf, parseLedger, records, waiting } from './ledger-state.mjs';

export const CARD_COMMAND = 'deep-ptc-card-act';
const MAX_SESSION_ID = 200;

/** Shared with the preset rows (the question and task tools) and the other layers. */
export const ledgerRuntime = { store: undefined, handlers: new Map(), sources: new Set() };

const ARCHIVED = {
  unknown: 'Unknown card. / 未知的卡片。',
  superseded: 'This card has a newer version. / 这张卡片已有新版本。',
  dismissed: 'This card was closed. / 这张卡片已关闭。',
  'earlier-turn': 'This card belongs to an earlier turn and is archived. / 这张卡片属于之前的对话，已存档。',
  settled: 'This card was already handled. / 这张卡片已处理。',
  running: 'The action is still running. / 卡片操作仍在进行。',
  unanswered: 'The user wrote in the chat instead of answering this card. / 用户没有操作这张卡片，改在聊天中补充了信息。',
};
const ONLY_USER = 'Only the user can settle this card, from the card itself or by writing in the chat. / 只有用户本人能处理这张卡：在卡片上操作，或直接发消息。';
const TURNED_OFF = 'This feature is turned off in settings. / 该功能已在设置中关闭。';

/** Register what a card kind does when it is answered, closed or written past. Returns a disposer. */
export function registerHandler(kind, handler) {
  ledgerRuntime.handlers.set(kind, handler);
  return () => { if (ledgerRuntime.handlers.get(kind) === handler) ledgerRuntime.handlers.delete(kind); };
}

/**
 * Register an outside waiting source: `{ waiting(session) → [{ key, title }], unanswer(ctx, agent, session, rows) }`.
 * Returns a disposer.
 */
export function registerWaitingSource(source) {
  ledgerRuntime.sources.add(source);
  return () => { ledgerRuntime.sources.delete(source); };
}

const quietly = (fn, fallback) => { try { return fn() ?? fallback; } catch { return fallback; } };

/** Cards that wait in this conversation, of kinds whose feature is on. */
export function waitingCards(session, runtime = ledgerRuntime) {
  const store = runtime.store;
  if (store === undefined || !session) return [];
  return quietly(() => waiting(store.read(session)).filter(version => store.enabled(version.kind)), []);
}

/** Outside things that wait in this conversation. */
export function waitingElsewhere(session, runtime = ledgerRuntime) {
  return [...runtime.sources].flatMap(source => quietly(() => source.waiting(session), []));
}

/** Whether anything in this conversation waits for the user: the one answer every part reads. */
export const awaitingUser = (session, runtime = ledgerRuntime) => waitingCards(session, runtime).length > 0 || waitingElsewhere(session, runtime).length > 0;

/** Hand the user's decision to the agent as their card answer; false when the agent cannot take it. */
export const deliverDecision = sendResult;

/**
 * @param options - `{ enabled(kind) }`: whether the feature behind a card kind is on (the settings tree).
 */
export async function install(ctx, records_ = sessionRecords, { enabled = () => true } = {}) {
  const appendPluginRecord = await records_();
  const schema = { parse: parseLedger };
  const projection = await registerProjection(ctx, { key: LEDGER_KEY, stateVersion: 11, stateSchema: schema,
    init: (header, inherited) => ({ ...blankLedger(), ...(header?.id ? { sessionId: header.id } : {}), ...(isSide({ header }) ? { side: true, own: Number(inherited ?? 0) } :
      isSubagentSession({ header }) ? { delegated: true, own: Number(inherited ?? 0) } : {}) }),
    apply: foldLedger, wire: { viewSchema: schema, view: state => state, summary: false } });
  const store = {
    enabled,
    read: session => projection.stateOf(session) ?? blankLedger(),
    append: (session, record) => appendPluginRecord(session, LEDGER_EVENT, record),
    /** Post one version and read it back: the fold runs as the record is appended. */
    async post(session, id, body, extra = {}) {
      const before = store.read(session);
      await store.append(session, records.show(before, id, body, extra));
      const state = store.read(session);
      const version = latestOf(state, id);
      if (version === undefined || version.rev <= before.seq) {
        throw new Error('The card could not be stored: the conversation state did not advance. Tell the user in text what the card asks; do not post it again.');
      }
      return { state, version };
    },
  };
  bindRuntime(ctx, ledgerRuntime, { store }, { store: undefined });
  bindRuntime(ctx, directRuntime, { read: store.read });

  ctx.commands.register({ name: CARD_COMMAND, recordInput: false,
    description: '处理对话卡片上的一个操作 / Apply one action to a conversation card',
    handler: request => act(ctx, request, store) });
  return store;
}

// A revision remains visibly open while its decision is being delivered. Multiple
// surfaces share this store, so reserve it before any asynchronous side effects.
const decisions = new WeakMap();

/** Apply one user action to a card. Exported for tests. */
export async function act(ctx, invocation, store, runtime = ledgerRuntime) {
  const { agent, rawInput } = invocation;
  const session = agent?.session;
  if (!session) return { kind: 'error', text: 'No active conversation. / 当前没有活动对话。' };
  const request = parseCommand(rawInput);
  if (request === undefined) return { kind: 'error', text: 'Invalid card action. / 无效的卡片操作。' };
  if (request.sessionId !== undefined && request.sessionId !== session.id) {
    return { kind: 'error', text: 'This card belongs to another conversation. / 这张卡属于另一个对话。' };
  }
  // Only the user settles a card: a click on a surface that names itself, or their chat message
  // (via=message on older clients). Anything else is refused and logged.
  if (request.via === undefined || (request.action === 'unanswer') !== (request.via === 'message')) {
    ctx.logger?.warn?.('Deep PTC: refused a card %s without a user surface (card %s, via %s)', request.action, request.id, request.via ?? 'none');
    return { kind: 'error', text: ONLY_USER };
  }
  let pending = decisions.get(store);
  if (!pending) decisions.set(store, pending = new Set());
  const key = JSON.stringify([session.id, request.id, request.rev]);
  if (pending.has(key)) return { kind: 'error', text: 'Card action in progress. / 正在处理此卡片。' };
  pending.add(key);
  try {
    return await applyDecision(ctx, invocation, store, runtime, session, request);
  } finally {
    pending.delete(key);
  }
}

async function applyDecision(ctx, invocation, store, runtime, session, request) {
  const { agent } = invocation;
  const state = store.read(session);
  const version = state.versions.find(row => row.id === request.id && row.rev === request.rev);
  // A fork's copy of its parent's card is answered in the parent's conversation.
  if (isSide(session) && !(version?.posted >= (state.own ?? session.inheritedEventCount ?? 0))) return { kind: 'error', text: SIDE_READ_ONLY };
  if (isSubagentSession(session) && !(version?.posted >= (state.own ?? 0))) return { kind: 'error', text: REPORT_TO_PARENT };
  if (version !== undefined && !store.enabled(version.kind)) return { kind: 'error', text: TURNED_OFF };
  const archived = archivedReason(state, version);
  if (archived !== undefined) return { kind: 'error', text: ARCHIVED[archived] ?? SIDE_READ_ONLY };
  const handler = runtime.handlers.get(version.kind) ?? {};
  const scope = { ctx, agent, session, store, version, via: request.via };

  if (request.action === 'unanswer') {
    await store.append(session, records.phase(version, UNANSWERED, { via: request.via }));
    await quietlyAsync(ctx, () => handler.unanswer?.(scope));
    return { kind: 'success', text: 'Card marked unanswered. / 卡片已标记为未回答。' };
  }
  if (request.action === 'dismiss') {
    const asked = isWaiting(version);
    const view = asked ? (request.said ? writtenDismissView(version, request.said) : (await handler.dismiss?.(scope)) ?? closedView(version)) : undefined;
    const sent = view ? await send(ctx, agent, { ...view, receipt: cardResult(version, request.via, 'dismissed',
      request.said ? { comment: request.said } : {}) }) : false;
    await store.append(session, records.dismiss(version));
    return { kind: 'success', text: sent ? 'Card closed and reported to the model. / 卡片已关闭并告知模型。' : 'Card closed. / 卡片已关闭。' };
  }
  if (request.action === 'act') {
    if (typeof handler.act !== 'function') return { kind: 'error', text: 'This card has no buttons. / 这张卡片没有按钮。' };
    return handler.act({ ...scope, invocation, key: request.key, values: request.values });
  }
  // answer
  const checked = readAnswer(version, request.answers);
  if (checked.error !== undefined) return { kind: 'error', text: checked.error };
  const result = { answers: checked.answer, at: Date.now(), via: request.via };
  // A handler that cannot apply the answer leaves the card open: the user sees why and may try again.
  let view;
  try { view = await handler.answer?.({ ...scope, answer: checked.answer }); } catch (error) {
    ctx.logger?.warn?.('Deep PTC: a card answer was not applied (%s)', error?.message ?? error);
    return { kind: 'error', text: String(error?.message ?? error) };
  }
  // External coordinators consume this durable decision through their authenticated overview.
  const sent = view && (!version.coordinator || version.coordinator === 'dsh') ? await send(ctx, agent, { ...view, receipt: cardResult(version, request.via,
    view.event ?? 'answered', { answers: checked.answer, ...view.details }) }) : false;
  await store.append(session, records.phase(version, ANSWERED, result));
  await quietlyAsync(ctx, () => handler.settled?.({ ...scope, answer: checked.answer }));
  return { kind: 'success', text: sent ? 'Answer sent to the model. / 已把回答发给模型。' : 'Answer recorded. / 已记录回答。' };
}

const closedView = version => ({ text: `[Card closed: ${version.id}] The user closed «${version.title}» without answering. Nothing on it was decided.`, summary: `关闭 · ${version.title}` });
const writtenDismissView = (version, said) => ({ text: `The user commented on «${version.title}»: «${said}». This is not approval. Ask again on a fresh card.`, summary: version.title });

async function send(ctx, agent, view) {
  try { return await deliverDecision(agent, view); } catch (error) {
    ctx.logger?.warn?.('Deep PTC: a card decision was not delivered (%s)', error?.message ?? error);
    return false;
  }
}

async function quietlyAsync(ctx, fn) {
  try { await fn(); } catch (error) { ctx.logger?.warn?.('Deep PTC: a card handler failed (%s)', error?.message ?? error); }
}

function parseCommand(rawInput) {
  let request;
  try { request = JSON.parse(String(rawInput ?? '')); } catch { return undefined; }
  if (request === null || typeof request !== 'object' || Array.isArray(request)) return undefined;
  const id = typeof request.id === 'string' ? request.id : '';
  if (id === '' || id.length > MAX_ID) return undefined;
  // 2.0.0 clients sent `revision`; the card's version number is the same counter.
  const rev = Number.isSafeInteger(request.rev) ? request.rev : Number.isSafeInteger(request.revision) ? request.revision : undefined;
  if (rev === undefined) return undefined;
  // The conversation id is compared whole: cutting it short would turn a long id into a mismatch.
  const sessionId = typeof request.sessionId === 'string' && request.sessionId !== '' && request.sessionId.length <= MAX_SESSION_ID ? request.sessionId : undefined;
  const via = typeof request.via === 'string' && request.via !== '' ? request.via.slice(0, 16) : undefined;
  const meta = { id, rev, ...(sessionId === undefined ? {} : { sessionId }), ...(via === undefined ? {} : { via }) };
  if (request.action === 'unanswer') return { ...meta, action: request.action };
  if (request.action === 'dismiss') {
    const said = typeof request.said === 'string' && request.said.trim() !== '' ? request.said.trim().slice(0, 600) : undefined;
    return { ...meta, action: 'dismiss', ...(said === undefined ? {} : { said }) };
  }
  if (request.action === 'answer') return { ...meta, action: 'answer', answers: request.answers };
  if (request.action !== 'act' || typeof request.key !== 'string' || request.key === '') return undefined;
  return { ...meta, action: 'act', key: request.key.slice(0, 24), values: request.values };
}

