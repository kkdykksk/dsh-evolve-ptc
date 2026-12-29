// Filing the model's draft of the task card. Pure.
//
// The quote check, the coverage of the user's messages and the skip marks are the task brief's
// (lib/tasks/task-brief.mjs applyUpdate): every item that restates the user quotes them exactly, an
// implicit need is marked inferred, and text with no task content is skipped, so nothing the user
// said goes missing. A draft starts from the task in force, so a reconfirmation shows the whole card.

import { isPreview } from './task-sections.mjs';
import { applyUpdate } from './task-brief.mjs';
import { ITEM_SECTIONS } from './task-bodies.mjs';
import { blankCounters, countersOf, currentVersion } from './task-state.mjs';

const toBrief = item => ({ ...item, basis: item.inferred ? 'inferred' : 'user', status: 'open' });
const fromBrief = ({ id, section, text, quote, from, basis }) => ({ id, section, text,
  ...basis !== 'inferred' && quote ? { quote, from } : {}, ...basis === 'inferred' ? { inferred: true } : {} });

/** The draft the next filing starts from: the open draft, else a copy of the task in force. */
export function draftBase(state) {
  if (state.draft) return state.draft;
  const version = currentVersion(state);
  return version ? { items: version.items, next: countersOf(version.items), base: version.v } : { items: [], next: blankCounters() };
}

/**
 * Apply one `task action=file` call.
 * @param args - `{ items?, remove?, skip? }`.
 * @returns `{ draft, messages, changed, text, rejected }`.
 */
export function fileDraft(state, args) {
  const base = draftBase(state);
  const brief = { rev: 0, next: { ...base.next, O: 1 }, items: base.items.map(toBrief), messages: state.messages, since: state.since };
  const result = applyUpdate(brief, { items: args.items, remove: args.remove, skip: args.skip }, state.turn, ITEM_SECTIONS);
  const { O: _o, ...next } = result.brief.next;
  const draft = { items: result.brief.items.map(fromBrief), next, ...base.base ? { base: base.base } : {} };
  // A changed quote, source mark, preview or context note alone cannot release a refused task.
  if (base.requiresHostShutdown) {
    const scope = rows => JSON.stringify(rows.filter(row => row.section !== 'context' && !isPreview(row.section))
      .map(row => [row.section, row.text.trim().replace(/\s+/gu, ' ')]).sort());
    if (scope(base.items) === scope(draft.items)) draft.requiresHostShutdown = true;
  }
  const changed = result.brief !== brief || !state.draft;
  return { draft, messages: result.brief.messages, changed, text: result.text, rejected: result.rejected };
}
