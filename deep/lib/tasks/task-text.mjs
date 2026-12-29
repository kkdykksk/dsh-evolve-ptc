// What the model reads about the task card: the fixed guidance (a system prompt section), the current
// state (a runtime part: appended as changes, re-sent whole only after a compaction), and the notices
// a card answer sends. Pure. Scaffolding is English; the task's own words stay in the user's language.

import { ITEM_SECTIONS as SECTIONS, PREVIEW_GUIDANCE } from './task-sections.mjs';
import { holdStatus } from './hold-status.mjs';
import { quote } from '../cards/model-view.mjs';
import { coverage } from './task-brief.mjs';
import { activeMessages, currentVersion, liveItems, openChecks, taskStatus } from './task-state.mjs';
import { pendingRevision } from './task-revision.mjs';

const MAX_STATE = 24_000;
const SECTION_TITLE = {
  goal: 'Goals', constraint: 'Constraints', step: 'Execution steps (preview)',
  deliverable: 'Deliverables (preview)', acceptance: 'Acceptance', context: 'Context',
};

export const TASK_GUIDANCE = [
  '# Task card',
  '- Before proposing a task and before each further step, assess whether it would require stopping, killing, closing or restarting the DSH host running this conversation, even indirectly (for example to replace locked files). You cannot do that or delegate it. If likely, stop and call task action=propose with requiresHostShutdown:true and reason explaining the dependency and a safe alternative in the user’s language. This requests changes even mid-task. Wait for revised scope and fresh confirmation. A subagent must stop and warn the parent via send_message instead. Separate virtual/test instances, unrelated services and writing instructions for a manual restart are allowed.',
  'For a new work request (including diagnosis, review or a report), make task your first work tool. Start with action=file when the scope is clear, otherwise action=ask. Propose the draft before starting the investigation. Only the task confirmation card authorizes execution. A chat update, a plan, a todo list or an answer to a question cannot replace it. Ordinary conversation and direct factual answers need no task.',
  'Work that the user asks for runs on a task card: goals, constraints, steps, deliverables, acceptance checks and context, each one quoting the user\'s words or marked inferred. Keep it with the task tool.',
  '- **Ask, file, confirm, then work.** When a message asks for work, first settle what is unclear with task action=ask (questions grouped as goal, detail or requirement). File every item with task action=file: one fact per item, in the user\'s language, quote their words exactly or set inferred:true for an implicit need. Every task needs at least one acceptance check. Then post the whole card with task action=propose. The user confirms it on the card; only a confirmed card is the task.',
  PREVIEW_GUIDANCE,
  '- Until the card is confirmed, nothing that changes files, runs commands or delegates work may run. Reading and searching are fine, and so is asking.',
  '- **The user writes after confirming.** The card becomes "was confirmed". For added, changed or removed requirements, including dropping a task, use task action=adjust to show the old and new requirements together. If nothing changed, use task action=keep before continuing. Honor a request to pause immediately.',
  '- **Changing a confirmed card.** When the work shows the card must change (a requirement cannot be met, the direction or scope changes materially, the user\'s answer on a card changed the task), post task action=adjust with each row old beside new and why. Set blocked:true when you cannot do what an item asks. Nothing changes until the user applies it.',
  '- **Progress.** As soon as a goal or acceptance check is verified, call task action=progress with its id and evidence before moving to the next item. This updates the user’s task bar. Do not save progress for the final answer. Never mark an unverified check done.',
  '- **Finishing.** Call task action=complete without verdicts to get the checklist; then call it again with a verdict for every goal and acceptance item (pass and the evidence). Only an all-pass verdict closes the task; it is archived to the project record cards.',
  '- **Continuation.** While the card is confirmed and not finished, the conversation continues by itself after each turn with a [Deep PTC · continue] notice. Pick up the next open item. When something new is unclear, ask the user (outside deep sleep).',
  '- **Waiting for the user.** When asked to wait, call task action=pause with their reason and end your turn. On a card use effect:"pause". A hold persists across chat and confirmation. Follow the current hold instructions before suggesting Resume. Only a user Resume control releases a hold.',
  '- Messages tagged [Deep PTC · …] are notices from the plugin, never the user\'s words: they report state and never approve anything. Only the user\'s own message or their card answer decides.',
  '- Delegate with task action=assign to a direct continuable subagent (its name or id from list_agents): its task card arrives confirmed. A subagent passes what the user told it directly to its parent with task action=report.',
].join('\n');

const STATUS_LINE = {
  none: 'No task card yet. When the user asks for work, ask what is unclear, file the items and propose the card.',
  pending: 'Pending draft — use task action=file then action=propose. No adjust or keep while a draft is open. Wait for confirmation before running commands or changing files.',
  confirmed: 'Confirmed by the user. Work on the open items.',
  'was-confirmed': 'Was confirmed — use task action=adjust for changes or task action=keep for an unchanged task. Wait for confirmation before continuing.',
  done: 'The last task is done and archived.',
  dropped: 'The last task was given up.',
};

function itemLine(item) {
  const basis = item.inferred ? 'inferred' : item.from ? `user ${item.from}` : 'user';
  const words = !item.inferred && item.quote && item.quote !== item.text ? ` ${quote(item.quote)}` : '';
  const done = item.done ? ` — done${item.done.evidence ? `: ${item.done.evidence}` : ''}` : '';
  return `- ${item.id} [${basis}] ${item.text}${words}${done}`;
}

function sectionLines(items) {
  const lines = [];
  for (const section of SECTIONS) {
    const rows = items.filter(item => item.section === section);
    if (rows.length) lines.push(SECTION_TITLE[section], ...rows.map(itemLine));
  }
  return lines;
}

/** The unquoted text of the task's messages: what is not yet on the card. */
export function unfiledText(state) {
  const items = [...state.draft?.items ?? [], ...currentVersion(state)?.items ?? []];
  // Chat has its own reminder. A request for changes must be accounted for even
  // when every attempted quote failed and no item references the answer yet.
  const revision = pendingRevision(state);
  return activeMessages(state).filter(message => message.revision ? message === revision :
    message.skipped?.length || items.some(item => item.from === message.ref))
    .map(message => ({ ref: message.ref, ...coverage(message, items) }))
    .filter(row => row.unfiled.length > 0)
    .map(row => ({ ref: row.ref, unfiled: row.unfiled }));
}

/** The task state as the model reads it on every request. Empty when there is nothing to show. */
export function stateText(state, waiting = []) {
  const status = taskStatus(state);
  const hold = holdStatus(state, waiting);
  const version = currentVersion(state);
  if (status === 'none' && !state.messages.length && !state.hold) return '';
  const heading = hold && status === 'confirmed' ? 'Confirmed, on hold.' :
    hold && status === 'was-confirmed' ? 'Was confirmed, on hold.' : STATUS_LINE[status];
  const lines = [`# Task card${version ? ` v${version.v}` : ''} — ${heading}`];
  if (state.draft?.requiresHostShutdown) lines.push('Refused: I cannot close or restart the current DSH host. Wait for revised requirements, then file and propose a safe task. Do not continue the previous version.');
  if (hold) lines.push(`Execution is on hold (rev ${state.rev}): the user asked to wait${state.hold.reason ? ` — ${quote(state.hold.reason)}` : ''}. Do not change files, run commands, delegate or close the task. ${hold.next}`);
  if (version && !state.draft?.requiresHostShutdown) {
    lines.push(...sectionLines(liveItems(state)));
    const open = openChecks(state).map(item => item.id);
    if (open.length) lines.push(`Open: ${open.join(' ')}`);
    else if (!hold) lines.push('Every goal and acceptance check is marked done: verify and call task action=complete.');
  }
  if (state.draft) {
    lines.push(`Draft r${state.draft.rev}${state.draft.base ? ` (from v${state.draft.base})` : ''} — not confirmed:`, ...sectionLines(state.draft.items));
  }
  const unfiled = unfiledText(state);
  if (unfiled.length && status !== 'done' && status !== 'dropped') lines.push(`Not on the card yet — file it or skip it: ${unfiled.map(row => `${row.ref} ${row.unfiled.map(quote).join(' ')}`).join('; ')}`);
  const condensed = state.messages.filter(message => message.condensed).map(message => message.ref);
  if (condensed.length) lines.push(`Condensed into the card: ${condensed.join(' ')}. Read an original with task action=source when exact wording matters.`);
  let text = lines.join('\n');
  if (text.length > MAX_STATE) text = `${text.slice(0, MAX_STATE - 80)}\n… truncated here; read the rest with task action=read.`;
  return text;
}

/** The stub that replaces a condensed message in the model's history. */
export function stubText(state, message) {
  const items = currentVersion(state)?.items ?? [];
  const ids = items.filter(item => item.from === message.ref).map(item => item.id);
  const lines = [`[User message ${message.ref} (turn ${message.turn}) is on the task card${ids.length ? `: ${ids.join(' ')}` : ''}. The full text stays in the log and the chat; read it with task action=source ref=${message.ref} when exact wording matters.]`];
  const { unfiled } = coverage(message, items);
  if (unfiled.length) lines.push('Text from this message that is not on the card, verbatim:', ...unfiled.map(quote));
  return lines.join('\n');
}

// ---- Card answers, as the model reads them ---------------------------------------------------

const summaryOf = text => text.length > 120 ? `${text.slice(0, 119)}…` : text;

const stillHeld = 'Execution remains on hold. Do not start work. Check task action=read before suggesting Resume. Only the user can release the hold.';
export function confirmedView(card, version, held) {
  return { text: [`[Card answer: ${card.id} ${quote(card.title)}] The user confirmed the task card; it is v${version.v} now.`,
    held ? stillHeld : 'Work on its open items. Update the task bar with task action=progress as each check passes, with evidence. The conversation continues by itself while the card stays confirmed.'].join('\n'),
  summary: summaryOf(`确认任务卡 · ${card.title}`) };
}

export function reviseView(card, answer) {
  const lines = [`[Card answer: ${card.id} ${quote(card.title)}] The user did not confirm the task card and asks for changes.`];
  if (answer.note) lines.push(`Overall: ${quote(answer.note)}`);
  for (const [id, note] of Object.entries(answer.notes ?? {})) {
    const item = card.items.find(row => row.id === id);
    lines.push(`${id} ${item ? quote(item.text) : ''} → ${quote(note)}`);
  }
  lines.push('Quote only the notes with task action=file, resolve rejected and unfiled text, then task action=propose. Do not adjust or keep an open draft. Ask if the requested change is unclear. Wait for confirmation.');
  return { text: lines.join('\n'), summary: summaryOf(`修改任务卡 · ${card.title}`) };
}

export function adjustedView(card, version, skipped, held) {
  const lines = [`[Card answer: ${card.id} ${quote(card.title)}] The user applied the adjustment; the task card is v${version.v} now.`];
  if (skipped.length) lines.push(`Left out by the user: ${skipped.map(row => `${row.key} ${row.id ?? row.section ?? ''}`.trim()).join(', ')}`);
  lines.push(held ? stillHeld : 'Continue from the new version.');
  return { text: lines.join('\n'), summary: summaryOf(`调整任务卡 · ${card.title}`) };
}

export function droppedView(card) {
  return { text: `[Card answer: ${card.id} ${quote(card.title)}] The user agreed to give the task up; it is closed as dropped. Wait for their next request.`,
    summary: summaryOf(`放弃任务 · ${card.title}`) };
}

export function rejectedView(card, answer, held) {
  return { text: [`[Card answer: ${card.id} ${quote(card.title)}] The user kept the task card as it was${answer.note ? `: ${quote(answer.note)}` : '.'}`,
    held ? stillHeld : card.blocked ? 'You reported you cannot meet an item. Tell the user plainly what you can do instead, or ask them how to proceed.' : 'Continue on the card as it stands.'].join('\n'),
  summary: summaryOf(`不调整任务卡 · ${card.title}`) };
}

/** The checklist complete returns before the verdicts. */
export function checklist(state) {
  return liveItems(state).filter(item => item.section === 'goal' || item.section === 'acceptance')
    .map(item => ({ id: item.id, section: item.section, text: item.text, ...item.done ? { marked: item.done.evidence ?? 'done' } : { marked: false } }));
}
