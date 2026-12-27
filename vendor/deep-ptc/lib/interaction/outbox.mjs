// Deep PTC's notices to the model, queued behind the user.
//
// A notice that may wake the agent (a task reminder, a continuation round) is sent at once when
// nothing waits for the user. While a card waits it is queued, and reaches the model right after the
// user's decision. A notice that must never wake the agent (a mode switch) always waits for the user's
// next valid interaction and travels right behind it (2.7.9).
//
// The queue lives in memory: a notice is a consequence of state the plugin records elsewhere (the
// switch, the task card), so a restart loses no decision, only a duplicate reminder.

import { noticeMessage, steer } from './sources.mjs';

/** Shared with the layers that notify the model; set once the gate is installed. */
export const outboxRuntime = { notify: undefined };

/**
 * @param awaiting - `session → boolean`: whether something waits for the user.
 */
export function createOutbox({ awaiting }) {
  const queues = new Map();
  const queue = sessionId => {
    let rows = queues.get(sessionId);
    if (!rows) queues.set(sessionId, rows = []);
    return rows;
  };
  return {
    /**
     * Send or queue one notice.
     * @param options - `{ wake }` (default true): false never opens a turn; `key` replaces a queued
     *   notice with the same key instead of adding a second one.
     * @returns 'sent' or 'queued'.
     */
    async notify(agent, channel, text, summary, { wake = true, key } = {}) {
      const session = agent?.session;
      const message = await noticeMessage(channel, text, summary);
      if (wake && session && !awaiting(session) && steer(agent, message)) return 'sent';
      if (!session) return 'queued';
      const rows = queue(session.id);
      const index = key === undefined ? -1 : rows.findIndex(row => row.key === key);
      const row = { message, wake, ...key === undefined ? {} : { key } };
      if (index >= 0) rows[index] = row;
      else rows.push(row);
      return 'queued';
    },
    /**
     * Take the notices that may go now: every one when the step carries a valid interaction, else only
     * those that may wake the agent. Order is kept.
     */
    drain(sessionId, valid) {
      const rows = queues.get(sessionId);
      if (!rows?.length) return [];
      const out = [], kept = [];
      for (const row of rows) (valid || row.wake ? out : kept).push(row.message);
      if (kept.length) queues.set(sessionId, rows.filter(row => !(valid || row.wake)));
      else queues.delete(sessionId);
      return out;
    },
    pending: sessionId => queues.get(sessionId)?.length ?? 0,
    forget: sessionId => { queues.delete(sessionId); },
  };
}
