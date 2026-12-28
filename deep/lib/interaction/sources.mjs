// Where a message the model reads comes from, and who may decide anything through it.
//
// Two sources carry the user's authority, and only these two are valid interactions:
//   user         the user wrote in the chat (the host's own source kind);
//   card answer  the user answered or operated a card; the card command checked the surface it came
//                from (lib/interaction/ledger.mjs), so nothing else can produce one. A project card
//                proposal the user approved or rejected is one too (its own command, the same rule).
// Everything else is information: Deep PTC's own notices (task reminders, mode switches, continuation
// rounds), and the host's job completions, subagent reports and schedules. Information never answers
// a card and never approves anything; the prompt says so and the gate (lib/interaction/gate.mjs)
// enforces it.
//
// Deep PTC builds every message it sends the model here: one tag format and one source kind per
// purpose. Whether a notice may wake the agent or waits behind the user is decided in one place
// (lib/interaction/outbox.mjs).

import { randomUUID } from 'node:crypto';
import { importHost } from '../core/host.mjs';

export const USER_SOURCE = 'user';
export const CARD_SOURCE = 'deep-ptc-card';
export const SYSTEM_SOURCE = 'deep-ptc-system';
export const PROJECT_SOURCE = 'deep-ptc-project';
/** Decisions recorded by releases before 2.8.2 (the task brief); read only when an old log is folded. */
export const LEGACY_DECISION_SOURCES = ['deep-ptc-brief', 'deep-ptc-brief-revision'];

/** Deep PTC notice channels. Each one names its first line, so the model can always tell them apart. */
export const CHANNELS = {
  task: 'task',
  toggle: 'switch',
  continue: 'continue',
  reminder: 'reminder',
  notice: 'notice',
};

const DECIDING = new Set([USER_SOURCE, CARD_SOURCE, PROJECT_SOURCE, ...LEGACY_DECISION_SOURCES]);

const kindOf = message => message?.source?.kind;

/** The user's own chat message: typed by them, not a notice the plugin or the host wrote. */
export const isUserChat = message => kindOf(message) === USER_SOURCE;

/** A valid interaction: the user's chat message or their card decision. */
export const isValidInteraction = message => DECIDING.has(kindOf(message));

/** The first line every Deep PTC notice starts with. */
export const tagLine = channel => `[Deep PTC · ${CHANNELS[channel] ?? channel}]`;

let createMessage;
function messageFactory() {
  createMessage ??= importHost('@deepseek-ai/dsh-llm').then(module => module.createUserMessage).catch(() => undefined);
  return createMessage;
}

/** Build one message with the host's factory when it is there, so the log carries the host's shape. */
export async function buildMessage(text, source) {
  const content = [{ type: 'text', text }];
  const create = await messageFactory();
  return typeof create === 'function' ? create({ content, source }) : { id: randomUUID(), role: 'user', content, source };
}

/** A Deep PTC notice: the channel's tag line, then the text. */
export function noticeMessage(channel, text, summary) {
  return buildMessage(`${tagLine(channel)}\n${text}`, { kind: SYSTEM_SOURCE, channel, form: 'notice', ...summary ? { summary } : {} });
}

/**
 * Hand a message to the agent: it enters the nearest step boundary, or opens a turn when the agent is
 * idle. Returns false when the agent cannot take it, so the caller can fall back.
 */
export function steer(agent, message) {
  if (typeof agent?.steer !== 'function') return false;
  agent.steer(message);
  return true;
}
