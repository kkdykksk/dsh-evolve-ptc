// A single model-facing receipt for an explicit user decision. The host owns
// the source tag; an identical string typed into chat has no special authority.
import { buildMessage, CARD_SOURCE, steer } from './sources.mjs';

export function cardResult(card, via, event, data = {}) {
  return { kind: card.kind ?? 'card', id: card.id, rev: card.rev, via, event,
    ...card.base !== undefined ? { taskVersion: card.base } : {},
    ...card.task !== undefined ? { taskVersion: card.task } : {}, ...data };
}

export function resultText(text, receipt) {
  if (!receipt) return text;
  const line = '[Deep PTC result] ' + JSON.stringify({ v: 1, ...receipt });
  // Preserve the old first-line anchor, quotable answers and terminal guidance.
  const [first, ...rest] = text.split('\n');
  return [first, line, ...rest].join('\n');
}

export async function sendResult(agent, { text, summary, receipt }, source = CARD_SOURCE) {
  if (!agent) return false;
  const message = await buildMessage(resultText(text, receipt),
    { kind: source, form: 'notice', ...summary ? { summary } : {} });
  // An idle task cancellation belongs in the next model input. Persist it on
  // the session surface without starting a new model round just to say goodbye.
  const appendable = typeof agent.session?.append === 'function';
  const defer = receipt?.event === 'cancelled' && agent.status === 'idle' && appendable;
  if (!defer && steer(agent, message)) return true;
  if (!appendable) return false;
  await agent.session.append('user/message', message, { surfaceOp: 'append' });
  return true;
}
