// Continuation: a confirmed task keeps running by itself, in normal mode and in deep sleep alike.
//
// After a turn ends, the next round starts with a [Deep PTC · continue] notice when all of these hold:
//   - the turn ended normally (not stopped by the user, not an error);
//   - the conversation is idle (nothing queued that opens the next turn anyway);
//   - the task card is confirmed (the user has not written since) and not closed;
//   - nothing waits for the user (no card, no project proposal) and no long operation runs;
//   - the round cap is not reached, the user did not stop the run, and no hold lasts (the user asked
//     to wait: lib/tasks/execution-control.mjs; answering a card is not enough to lift it, #93).
// The difference between the modes is in what the model does with a new question: in normal mode it
// asks (and the conversation waits), in deep sleep it decides within the card (lib/sleep).
// Subagents continue their confirmed card too (decision 21); deep sleep never covers them, so their
// rounds always ask when something new is unclear (their parent, or the user they are talking to).

import { CHANNELS, noticeMessage } from '../interaction/sources.mjs';
import { currentVersion, openChecks, taskStatus } from './task-state.mjs';

export const DEFAULT_CAP = 256;
// A queued message or a finished job opens the next turn on its own: wait a moment before deciding.
const IDLE_MS = 700;

const ENDED_BADLY = new Set(['aborted', 'error', 'interrupted', 'blocked']);

function roundText(state, cap, sleeping, lead) {
  const version = currentVersion(state);
  const open = openChecks(state).map(item => item.id);
  return [...lead ? [lead] : [], `Round ${state.rounds + 1}/${cap}. Task card v${version.v} is confirmed and not finished.`,
    open.length ? `Open: ${open.join(' ')}. Continue with the next one.` : 'Every check is marked done: verify the whole result and call task action=complete.',
    sleeping ? 'Deep sleep: decide anything new yourself within the card\'s goals and constraints, and note the decision; do not ask.'
      : 'If something new is unclear, ask the user on a card; the conversation waits for their answer.'].join(' ');
}

/**
 * @param options - `{ read(session), applies(session), blocked(session), capOf(session), sleeping(session), enabled() }`:
 *   the task state, whether the conversation is covered, whether something waits or runs, the round
 *   cap, whether deep sleep runs, and the settings switch.
 */
export function installContinuation(ctx, { read, applies, blocked, capOf = () => DEFAULT_CAP, sleeping = () => false, enabled = () => true }) {
  const pending = new Map();
  let disposed = false;
  function cancel(id) {
    clearTimeout(pending.get(id)?.timer);
    pending.delete(id);
  }
  ctx.effect?.(() => () => {
    disposed = true;
    for (const id of pending.keys()) cancel(id);
  });
  const agentOf = id => { try { return ctx.get?.('agents')?.get?.(id); } catch { return undefined; } };

  /** Start the next round when every condition holds; true when a round was handed to the agent. */
  async function maybeContinue(session, ticket, lead) {
    if (!enabled() || !applies(session)) return false;
    const agent = agentOf(session.id);
    if (agent === undefined || agent.status === 'running' || agent.inbox?.hasPending) return false;
    const state = read(session);
    if (taskStatus(state) !== 'confirmed' || state.paused || state.hold || blocked(session)) return false;
    const cap = capOf(session);
    if (state.rounds >= cap) return false;
    const message = await noticeMessage(CHANNELS.continue, roundText(state, cap, sleeping(session), lead), `继续 · 第 ${state.rounds + 1} 轮`);
    // Building a host message can load modules. A new turn, a hold or an answer may have come meanwhile.
    if (disposed || (ticket && pending.get(session.id) !== ticket)) return false;
    const current = read(session);
    if (!enabled() || !applies(session) || agentOf(session.id) !== agent || agent.status === 'running'
      || agent.inbox?.hasPending || blocked(session) || current.paused || current.hold || taskStatus(current) !== 'confirmed'
      || current.rounds !== state.rounds || current.rev !== state.rev || current.rounds >= capOf(session)) return false;
    if (typeof agent.followup === 'function') agent.followup(message);
    else if (typeof agent.steer === 'function') agent.steer(message);
    else return false;
    return true;
  }

  ctx.on('session/disposed', session => cancel(session.id));
  ctx.on('session/event', (session, event) => {
    if (disposed || !session || !['turn/start', 'turn/end'].includes(event?.type)) return;
    cancel(session.id);
    if (event.type === 'turn/start' || ENDED_BADLY.has(event.data?.reason?.kind)) return;
    const ticket = {};
    ticket.timer = setTimeout(() => {
      maybeContinue(session, ticket)
        .catch(error => ctx.logger?.warn?.('Deep PTC: the next round did not start (%s)', error?.message ?? error))
        .finally(() => { if (pending.get(session.id) === ticket) pending.delete(session.id); });
    }, IDLE_MS);
    ticket.timer.unref?.();
    pending.set(session.id, ticket);
  });
  return { maybeContinue };
}
