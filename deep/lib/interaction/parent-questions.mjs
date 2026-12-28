// A subagent's questions to its parent, as cards (design decision 19).
//
// A subagent the user is not talking to asks its parent, never the user: ask_user posts the question
// card in the subagent's own conversation, marked `to: 'parent'`, and tells the parent with a Deep PTC
// notice. The card waits like any other, so the subagent's next step is held at its gate until the
// parent answers with answer_subagent. The parent's answer settles the card and reaches the subagent
// as information from the parent: it releases the card, but it is not the user's word.
//
// The notice reaches the parent through the outbox, so a parent with a card of its own waiting for the
// user reads it only after the user's decision. Deep sleep never covers subagents: the parent may and
// should answer whenever it runs.
//
// A file of its own: after a live update, modules of the previous version may still be in memory, so
// new names never join an existing file (scripts/check-live-update.mjs).

import { isSubagentSession } from '../core/session-kind.mjs';
import { ledgerRuntime } from './ledger.mjs';
import { ANSWERED, archivedReason, latestVersions, isWaiting, records } from './ledger-state.mjs';
import { outboxRuntime } from './outbox.mjs';
import { buildMessage, steer } from './sources.mjs';
import { QUESTION_KIND, answerMessage, readAnswers } from '../cards/card-questions.mjs';

export const PARENT = 'parent';
export const ANSWER_TOOL = 'answer_subagent';
/** Who the parent's answer comes from: information for the subagent, never a user decision. */
export const PARENT_SOURCE = 'deep-ptc-parent';
const NOTICE_CHANNEL = 'subagent';

/** Shared with the tools: the host context, for the agents and subagents services. */
export const parentRuntime = { ctx: undefined };

const service = name => { try { return parentRuntime.ctx?.get?.(name); } catch { return undefined; } };
const agentOf = id => { try { return service('agents')?.get?.(id); } catch { return undefined; } };
const labelOf = session => String(session?.header?.label ?? session?.header?.agentName ?? session?.header?.title ?? '').trim().slice(0, 80);

/** The name the parent gave this child (the host's subagent catalog on the parent), or its own label. */
export async function nameOf(parent, session) {
  try {
    const rows = await service('subagents')?.listDescendants?.(parent.session.id);
    const entry = Array.isArray(rows) ? rows.find(row => row?.kind === 'child' && row.id === session.id) : undefined;
    if (typeof entry?.name === 'string' && entry.name.trim()) return entry.name.trim().slice(0, 80);
  } catch { /* the catalog is unreadable: fall back to the child's own label */ }
  return labelOf(session);
}

/** Whether a card is a subagent's question to its parent. */
export const toParent = version => version?.to === PARENT;

/** The parent's live agent, or undefined when it is not running. */
export function parentAgent(session) {
  const id = session?.header?.parentSession;
  return typeof id === 'string' ? agentOf(id) : undefined;
}

/** What the parent reads: the questions, and how to answer. */
export function questionNotice(child, version, name = labelOf(child.session)) {
  const lines = [`Your subagent ${name ? `«${name}» ` : ''}(${child.session.id}) asks you on card ${version.id}: ${version.title}`];
  if (version.subtitle) lines.push(version.subtitle);
  for (const question of version.questions ?? []) {
    const options = question.options?.length ? ` Options: ${question.options.map(option => `${option.value}${option.label && option.label !== option.value ? ` (${option.label})` : ''}`).join(', ')}.` : '';
    const recommended = question.recommended !== undefined ? ` Recommended: ${[question.recommended].flat().join(', ')}.` : '';
    lines.push(`- ${question.id} [${question.type}]: ${question.prompt}${options}${recommended}`);
  }
  lines.push(`Its next step waits for your answer. Answer with ${ANSWER_TOOL} (agent, card ${version.id}, answers by question id). Decide within the user's instructions; ask the user yourself only when their decision is required.`);
  return lines.join('\n');
}

/**
 * Post a question card for the parent and tell the parent. Called by ask_user in a subagent the user
 * is not talking to.
 */
export async function askParent(exec, id, card, post) {
  const session = exec.agent?.session;
  const parent = parentAgent(session);
  if (!isSubagentSession(session) || parent === undefined) throw new Error('Your parent is not running; tell it with send_message instead.');
  const { version } = await post(exec, id, card, { extra: { to: PARENT } });
  const notify = outboxRuntime.notify;
  const text = questionNotice(exec.agent, version, await nameOf(parent, session));
  if (typeof notify === 'function') await notify(parent, NOTICE_CHANNEL, text, `子代理提问 · ${version.title}`, { key: `ask:${session.id}:${version.id}` });
  else steer(parent, await buildMessage(`[Deep PTC · ${NOTICE_CHANNEL}]\n${text}`, { kind: 'deep-ptc-system', channel: NOTICE_CHANNEL, form: 'notice' }));
  return { id: version.id, rev: version.rev, status: 'posted to your parent, waiting for its answer',
    next: 'The question went to your parent. Finish this program without changing anything; your next step starts with its answer.' };
}

/** A child's open question cards for its parent, newest versions only. */
export function openQuestions(session, runtime = ledgerRuntime) {
  const store = runtime.store;
  if (store === undefined || !session) return [];
  try {
    const state = store.read(session);
    return [...latestVersions(state).values()].filter(version => toParent(version) && isWaiting(version) && version.kind === QUESTION_KIND
      && (!state.delegated || version.posted >= (state.own ?? 0)));
  } catch { return []; }
}

async function childOf(parent, name, signal) {
  const host = service('subagents');
  let id = name;
  try { if (typeof host?.resolveName === 'function') id = await host.resolveName(parent, name, signal); } catch { id = name; }
  const child = agentOf(id);
  if (!isSubagentSession(child?.session) || child.session.header.parentSession !== parent.session?.id) {
    throw new Error('Choose one of your direct subagents that is running (list_agents).');
  }
  return child;
}

/** The answer_subagent tool: the parent answers a subagent's question card. */
export function answerToolDefinition(runtime = ledgerRuntime) {
  return {
    name: ANSWER_TOOL,
    resident: true,
    description: 'Answer a question card one of your subagents sent you. Its next step waits for this answer. Give the subagent (name or id), the card id from the notice, and answers keyed by question id: an option value (single), a list of values (multi), text (text), or {custom:"..."} for an answer outside the options.',
    parameters: { type: 'object', additionalProperties: false, required: ['agent', 'answers'], properties: {
      agent: { type: 'string', description: 'The subagent\'s name or id.' },
      card: { type: 'string', description: 'The card id from the notice; may be left out when the subagent has one open question card.' },
      answers: { type: 'object', description: 'Answers keyed by question id.' },
      note: { type: 'string', description: 'Optional context for the subagent.' },
    } },
    output: { schema: {}, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }] },
    async execute(args, exec) {
      const store = runtime.store;
      if (store === undefined) throw new Error('Cards are not ready yet; try again in a moment');
      if (!store.enabled(QUESTION_KIND)) throw new Error('Question cards are turned off in settings; reply with send_message');
      const child = await childOf(exec.agent, String(args.agent ?? ''), exec.signal);
      const open = openQuestions(child.session, runtime);
      const card = typeof args.card === 'string' && args.card ? latestVersions(store.read(child.session)).get(args.card) : open.length === 1 ? open[0] : undefined;
      if (card === undefined) throw new Error(open.length ? `Name the card: ${open.map(row => row.id).join(', ')}` : 'This subagent has no open question for you.');
      if (!toParent(card)) throw new Error('That card asks the user, not you.');
      const archived = archivedReason(store.read(child.session), card);
      if (archived === 'unanswered') throw new Error('The user wrote to this subagent directly, which settled the question.');
      if (archived !== undefined) throw new Error('That question is already settled.');
      const checked = readAnswers(card, args.answers);
      if (checked.error !== undefined) throw new Error(checked.error);
      const note = typeof args.note === 'string' && args.note.trim() ? `\n${args.note.trim().slice(0, 800)}` : '';
      // The answer first, then the record that settles the card: the held step wakes with the answer in its inbox.
      const message = await buildMessage(`[Deep PTC · parent answer] card ${card.id}\n${answerMessage(card, checked.answers)}${note}`,
        { kind: PARENT_SOURCE, form: 'notice', summary: `主代理回答 · ${card.title}` });
      if (!steer(child, message)) throw new Error('The subagent cannot take messages now; use send_message.');
      await store.append(child.session, records.phase(card, ANSWERED, { answers: checked.answers, at: Date.now(), via: PARENT }));
      return { child: child.session.id, card: card.id, status: 'answered; the subagent continues with it' };
    },
  };
}
