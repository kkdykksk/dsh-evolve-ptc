import { ITEM_PREFIX, PREVIEW_GUIDANCE, previewHint } from './task-sections.mjs';
import { isSide, SIDE_READ_ONLY } from '../core/rc-host.mjs';
// The `task` tool: how the model keeps the task card. Bound to the installed runtime at call time
// (lib/tasks/task-context.mjs sets `taskRuntime.api`; a Deep PTC preset row registers the tool).
//
//   ask       post a task-ask card: questions grouped as goal, detail or requirement
//   file      add, reword or remove draft items (quoting the user or marked inferred), skip text
//   propose   post the whole draft on a task-confirm card
//   keep      the user wrote after confirming but changed nothing: post a light confirm card
//   adjust    post a task-adjust card for a confirmed card: rows old beside new; blocked when an item
//             cannot be met
//   progress  record acceptance checks done, each with its evidence
//   read      the card, the draft, coverage; source: a user message's original text
//   complete  without verdicts: the checklist; with a verdict for every check: close the task
//   assign    send a confirmed task card to a direct subagent, or return it as a new subagent’s prompt;
//             report: a subagent tells its parent what the user said and files it on its own card
//   sleep     post the deep sleep confirmation card for the confirmed task (lib/sleep)
//
// Cards are built by the server from the task state, never copied from the arguments: what the user
// confirms is exactly what is recorded.

import { postCard, questionSchema } from '../cards/card-tools.mjs';
import { waitingCards } from '../interaction/ledger.mjs';
import { isSubagentSession, REPORT_TO_PARENT } from '../interaction/subagent-interaction.mjs';
import { interventionRuntime } from '../interaction/intervention.mjs';
import { SLEEP_CONFIRM } from '../sleep/sleep-body.mjs';
import { messageContent } from './brief-text.mjs';
import { MAX_MESSAGE, MAX_TEXT, REF, clip, openCoverage } from './task-brief.mjs';
import { ASK_GROUPS, ITEM_SECTIONS, TASK_ADJUST, TASK_ASK, TASK_CONFIRM, readAdjustInput, readAskInput, readConfirmInput } from './task-bodies.mjs';
import { TASK_TOOL, countersOf, currentVersion, liveItems, records, taskStatus, titleOf } from './task-state.mjs';
import { revisionText } from './task-revision.mjs';
import { draftBase, fileDraft } from './task-draft.mjs';
import { holdStatus } from './hold-status.mjs';
import { checklist, unfiledText } from './task-text.mjs';
import { recordCompleted } from './task-archive.mjs';

/** Set by lib/tasks/task-context.mjs; `sleep` by the deep sleep layer: `{ confirm(exec, args) }`. */
export const taskRuntime = { api: undefined, sleep: undefined, kick: undefined };

const MAX_EVIDENCE = 400;
const TASK_CARDS = new Set([TASK_ASK, TASK_CONFIRM, TASK_ADJUST, SLEEP_CONFIRM]);

const ready = (runtime, exec) => {
  const api = runtime.api;
  if (api === undefined) throw new Error('The task card is not ready yet; try again in a moment');
  if (!api.enabled()) throw new Error('The task system is turned off in settings');
  const session = exec.agent?.session;
  if (!session) throw new Error('No active conversation');
  return { api, session };
};

/** A task or deep-sleep confirmation card that still waits for the user, if any. */
function waitingTaskCard(session) {
  return waitingCards(session).find(version => TASK_CARDS.has(version.kind));
}

function noCardWaiting(session) {
  const card = waitingTaskCard(session);
  if (card) throw new Error(`The task card «${card.title}» (${card.id}) waits for the user. Finish this program; the next step starts with their answer.`);
}

async function stored(api, session, record, check) {
  await api.append(session, record);
  const state = api.read(session);
  if (!check(state)) throw new Error('The task card could not be stored: the conversation state did not advance. Tell the user in text what you meant to record; do not repeat the call.');
  return state;
}

// ---- Actions ---------------------------------------------------------------------------------

async function ask(api, exec, session, args) {
  noCardWaiting(session);
  const parsed = readAskInput({ title: args.title, subtitle: args.subtitle, questions: args.questions });
  if (parsed.issues) throw new Error(parsed.issues.join('; '));
  const { version, next } = await postCard(exec, undefined, parsed.card);
  return { card: version.id, status: 'posted, waiting for the user', next: next + ' File their answers with task action=file (quote the chosen option or their text).' };
}

async function file(api, session, state, args) {
  noCardWaiting(session);
  const result = fileDraft(state, args);
  let after = state;
  if (result.changed) {
    const before = state.rev;
    after = await stored(api, session, records.draft(result.draft, result.messages), now => now.rev > before && now.draft !== null);
  }
  const missingGoal = !after.draft.items.some(item => item.section === 'goal');
  const missingAcceptance = !after.draft.items.some(item => item.section === 'acceptance');
  const unfiled = unfiledText(after);
  const hint = previewHint(after.draft.items);
  const incomplete = missingGoal || missingAcceptance || unfiled.length || result.rejected.length;
  return { draft: after.draft.rev, changes: result.text || 'none', items: after.draft.items.length,
    ...result.rejected.length ? { rejected: result.rejected } : {},
    ...missingGoal ? { missingGoal: 'Add at least one goal.' } : {},
    ...missingAcceptance ? { missingAcceptance: 'Add the check the result must pass (quote the user or mark it inferred).' } : {},
    ...unfiled.length ? { unfiled } : {},
    next: incomplete
      ? 'Use task action=file to correct rejected items and fill gaps. Get exact quotes with action=source using refs from action=read. Skip only text with no remaining task content. Ask if unclear.'
      : hint || 'Post this draft with task action=propose. Wait for user confirmation.' };
}

// Also works mid-task. Persist the pending draft before posting so that a dismissal,
// interruption or restart cannot silently resume an already confirmed assignment.
async function requestHostRevision(api, exec, session, state, args) {
  noCardWaiting(session);
  const filing = args.action === 'file' ? fileDraft(state, args) : undefined;
  if (filing?.changed || !state.draft?.requiresHostShutdown) {
    const draft = { ...filing?.draft ?? draftBase(state), requiresHostShutdown: true };
    state = await stored(api, session, records.draft(draft, filing?.messages ?? state.messages), now => now.draft?.requiresHostShutdown);
  }
  const draft = state.draft;
  const parsed = readConfirmInput({ title: clip(args.title, 120) || titleOf(draft.items) || 'DSH',
    mode: draft.base ? 'reconfirm' : 'new', draft: draft.rev, items: draft.items,
    requiresHostShutdown: true, note: args.reason || args.note, coordinator: exec.coordinator, leaderRev: exec.leaderRev });
  if (parsed.issues) throw new Error(parsed.issues.join('; '));
  const { version } = await postCard(exec, undefined, parsed.card);
  return { card: version.id, draft: draft.rev, status: 'refused: current DSH host shutdown',
    ...filing?.rejected.length ? { rejected: filing.rejected } : {},
    next: 'Stop. I cannot close or restart this DSH host. Wait for changes, file the revised scope and ask for fresh confirmation.' };
}

async function propose(api, exec, session, state, args) {
  noCardWaiting(session);
  const draft = state.draft;
  if (!draft || !draft.items.length) throw new Error('There is no draft. File the items with task action=file first.');
  if (!draft.items.some(item => item.section === 'goal')) throw new Error('The draft needs at least one goal.');
  if (!draft.items.some(item => item.section === 'acceptance')) throw new Error('The draft needs at least one acceptance check: how the user will know the work is done.');
  const unfiled = unfiledText(state);
  if (unfiled.length) throw new Error(`File or skip the remaining text first: ${unfiled.map(row => `${row.ref} ${row.unfiled.join(' / ')}`).join('; ')}`);
  const parsed = readConfirmInput({ title: clip(args.title, 120) || titleOf(draft.items), mode: draft.base ? 'reconfirm' : 'new', draft: draft.rev,
    items: draft.items, note: args.note, coordinator: exec.coordinator, leaderRev: exec.leaderRev });
  if (parsed.issues) throw new Error(parsed.issues.join('; '));
  const { version, next } = await postCard(exec, undefined, parsed.card);
  return { card: version.id, draft: draft.rev, status: 'posted, waiting for the user to confirm', next };
}

async function keep(api, exec, session, state, args) {
  noCardWaiting(session);
  const version = currentVersion(state);
  if (taskStatus(state) !== 'was-confirmed' || !version) throw new Error('keep is for a task card the user wrote after confirming. Use propose for a draft.');
  const parsed = readConfirmInput({ title: clip(args.title, 120) || titleOf(version.items), mode: 'keep', draft: version.v, items: version.items, note: args.note });
  if (parsed.issues) throw new Error(parsed.issues.join('; '));
  const { version: card, next } = await postCard(exec, undefined, parsed.card);
  return { card: card.id, status: 'posted, waiting for the user', next };
}

async function adjust(api, exec, session, state, args) {
  noCardWaiting(session);
  if (state.draft) throw new Error('A draft is open: finish it with task action=file then task action=propose instead of adjusting.');
  const version = currentVersion(state);
  if (!version) throw new Error('There is no confirmed task card to adjust. File and propose a draft instead.');
  const rows = (Array.isArray(args.rows) ? args.rows : []).map((row, index) => {
    if (row?.op === 'drop' || row?.op === 'add') return { op: row.op, section: row.section, after: row.op === 'drop' ? undefined : row.text, because: row.because };
    const item = version.items.find(entry => entry.id === row?.id);
    if (item === undefined) throw new Error(`rows.${index}: unknown item ${row?.id}`);
    return { op: row.op, id: item.id, before: item.text, ...row.op === 'edit' ? { after: row.text } : {}, because: row.because };
  });
  const parsed = readAdjustInput({ title: clip(args.title, 120) || titleOf(version.items), base: version.v, reason: args.reason, blocked: args.blocked === true, rows });
  if (parsed.issues) throw new Error(parsed.issues.join('; '));
  const { version: card, next } = await postCard(exec, undefined, parsed.card);
  return { card: card.id, base: version.v, status: 'posted, waiting for the user', next: next + ' The task card stays as it is until they apply it.' };
}

async function progress(api, session, state, args) {
  const version = currentVersion(state);
  if (!version) throw new Error('There is no confirmed task card.');
  const done = (Array.isArray(args.done) ? args.done : []).map((row, index) => {
    const id = typeof row === 'string' ? row : row?.id;
    if (!version.items.some(item => item.id === id)) throw new Error(`done.${index}: unknown item ${id}`);
    const evidence = clip(typeof row === 'string' ? '' : row?.evidence, MAX_EVIDENCE);
    if (!evidence) throw new Error(`done.${index}: give evidence for ${id} before marking it done.`);
    return { id, ...evidence ? { evidence } : {} };
  });
  if (!done.length) throw new Error('done: the items finished, each with its evidence');
  const before = state.rev;
  const after = await stored(api, session, records.progress(done), now => now.rev > before);
  const open = liveItems(after).filter(item => (item.section === 'goal' || item.section === 'acceptance') && !item.done).map(item => item.id);
  return { marked: done.map(row => row.id), open, ...open.length ? {} : { next: 'Every check is marked. Verify the whole result, then call task action=complete for the checklist.' } };
}

async function complete(api, exec, session, state, args) {
  const version = currentVersion(state);
  if (!version) throw new Error('There is no confirmed task card to complete.');
  const list = checklist(state);
  if (!Array.isArray(args.verdicts)) {
    return { checklist: list, next: 'Check every item against the actual result, then call task action=complete with verdicts: one { id, pass, evidence } per item.' };
  }
  // Validate the whole review before appending any progress. Existing preview rows
  // are informational. An unknown ID can indicate a review of an older task card.
  const expected = new Set(list.map(item => item.id));
  const known = new Set(version.items.map(item => item.id));
  const verdicts = new Map();
  for (const row of args.verdicts) {
    if (!known.has(row?.id)) {
      throw new Error('Unknown task item ' + String(row?.id).slice(0, 32) + '. Read the current checklist and retry. / 编号不在当前任务卡中，请重新核对验收清单。');
    }
    if (!expected.has(row.id)) continue;
    if (verdicts.has(row.id)) {
      throw new Error('Duplicate verdict for ' + row.id + '. Reconcile the results before retrying. / 同一验收项有多条判定，请核对后只提交一条。');
    }
    verdicts.set(row.id, row);
  }
  const missing = list.filter(item => !verdicts.has(item.id)).map(item => item.id);
  if (missing.length) throw new Error(`Give a verdict for every goal and acceptance item; missing ${missing.join(' ')}.`);
  const failed = list.filter(item => verdicts.get(item.id).pass !== true).map(item => item.id);
  if (failed.length) {
    throw new Error(`Not complete: ${failed.join(' ')} did not pass. Finish them, or post task action=adjust (blocked:true) to tell the user what cannot be met.`);
  }
  const done = list.map(item => ({ id: item.id, evidence: clip(verdicts.get(item.id).evidence, MAX_EVIDENCE) || state.progress[item.id]?.evidence }));
  const unsupported = done.filter(row => !row.evidence);
  if (unsupported.length) throw new Error('Give evidence for ' + unsupported.map(row => row.id).join(' ') + ' before closing the task.');
  await api.append(session, records.progress(done));
  const title = clip(args.title, 60) || titleOf(version.items);
  const summary = clip(args.summary, 200);
  const record = isSubagentSession(session) ? undefined : await recordCompleted(api, exec.agent, { title, summary, status: 'done' });
  const before = state.rev;
  await stored(api, session, records.close({ status: 'done', title, ...summary ? { summary } : {}, v: version.v, at: new Date().toISOString(), ...record ? { record } : {} }),
    now => now.rev > before && taskStatus(now) === 'done');
  return { closed: version.v, status: 'done', title, archived: record ?? 'in this conversation', next: 'The task is closed. Report the result to the user.' };
}

// The user asked the model to wait (#93): a lasting hold. The model can only pause, never resume.
async function pause(api, session, state, args) {
  if (!state.hold) {
    const reason = typeof args.reason === 'string' && args.reason.trim() ? args.reason.trim() : 'the user asked to wait';
    await api.append(session, records.hold({ source: 'model', reason }));
  }
  const after = api.read(session);
  if (!after.hold) throw new Error('The pause could not be recorded; tell the user to pause from the panel.');
  const hold = holdStatus(after, waitingCards(session));
  return { ...hold, rev: after.rev, next: 'Execution is on hold. Acknowledge in one line and end your turn. ' + hold.next };
}

function read(state, session) {
  const version = currentVersion(state);
  return { status: taskStatus(state), ...version ? { version: version.v, items: liveItems(state) } : {},
    ...state.hold ? holdStatus(state, waitingCards(session)) : {},
    ...state.draft ? { draft: { rev: state.draft.rev, items: state.draft.items,
      ...state.draft.requiresHostShutdown ? { requiresHostShutdown: true } : {} } } : {}, unfiled: unfiledText(state),
    messages: state.messages.map(message => ({ ref: message.ref, turn: message.turn, ...message.card ? { card: true } : {}, ...message.condensed ? { condensed: true } : {} })),
    rounds: state.rounds, ...state.tasks.length ? { closed: state.tasks.slice(-5).map(({ title, status, at }) => ({ title, status, at })) } : {},
    ...legacyOf(session) };
}

// A conversation from before 2.8.2 may hold a task brief: shown read-only, never in force.
function legacyOf(session) {
  try {
    const brief = taskRuntime.api?.legacy?.(session);
    const items = brief?.items?.filter(item => item.status !== 'dropped');
    return items?.length ? { legacyBrief: { note: 'A task brief from an earlier release, read-only. File what still applies on the task card.', items: items.map(({ id, section, text, status }) => ({ id, section, text, status })),
      coverage: openCoverage(brief) } } : {};
  } catch { return {}; }
}

function source(state, session, args) {
  if (typeof args.ref !== 'string' || !REF.test(args.ref)) throw new Error('source needs ref, e.g. m42');
  const message = state.messages.find(row => row.ref === args.ref);
  let text = message?.text;
  try {
    const original = session.eventAt(Number(args.ref.slice(1)))?.data;
    if (original !== undefined) text = revisionText(original) ?? (messageContent(original) || text);
  } catch { /* the folded copy */ }
  if (!text) throw new Error(`Unknown message ${args.ref}. Use task action=read for available message refs.`);
  const offset = Number.isSafeInteger(args.offset) && args.offset > 0 ? args.offset : 0;
  const page = text.slice(offset, offset + MAX_MESSAGE);
  const next = offset + page.length < text.length ? offset + page.length : undefined;
  return { ref: args.ref, text: page, offset, total: text.length,
    ...next === undefined ? {} : { nextOffset: next, next: `Read the rest with task action=source ref=${args.ref} offset=${next}.` } };
}

async function assign(api, exec, args) {
  const target = typeof args.child === 'string' ? args.child.trim() : '';
  const title = clip(args.title, 120);
  if (!title || !Array.isArray(args.items) || !args.items.length || args.items.length > 40) throw new Error('assign needs a title and 1–40 items.');
  const next = countersOf([]);
  const lines = args.items.map(item => {
    const text = clip(item?.text, MAX_TEXT);
    if (!text || !ITEM_SECTIONS.includes(item?.section)) throw new Error('Each item needs text and a section from ' + ITEM_SECTIONS.join(', ') + '.');
    const prefix = ITEM_PREFIX[item.section];
    return `- ${prefix}${next[prefix]++} ${item.section}: ${text}`;
  });
  if (next.G === 1) throw new Error('Give the child at least one goal.');
  const text = ['[Deep PTC task assignment]', title, ...lines, 'This task card is confirmed: work on it, record progress with task action=progress and close it with task action=complete.'].join('\n');
  // Without a child: the card as the start of a new subagent's prompt, confirmed when it arrives.
  if (!target) return { prompt: text, next: 'Start the subagent with this text at the very beginning of its prompt (add anything else after it); the subagent receives it as its confirmed task card.' };
  const host = api.ctx.get('subagents');
  if (typeof host?.sendMessage !== 'function') throw new Error('Subagent message delivery is unavailable.');
  const childId = typeof host.resolveName === 'function' ? await host.resolveName(exec.agent, target, exec.signal) : target;
  const children = typeof host.listChildren === 'function' ? await host.listChildren(exec.agent.id, exec.signal)
    : (await host.listDescendants(exec.agent.id, exec.signal)).filter(row => row.depth === 1);
  if (!children.some(row => row.id === childId && row.mode === 'continuable')) throw new Error('Choose one of your direct continuable subagents from list_agents.');
  const messageId = await host.sendMessage(exec.agent, childId, [{ type: 'text', text }], { signal: exec.signal });
  return { child: childId, messageId, status: 'assigned, confirmed on the child' };
}

async function report(api, exec, args) {
  const session = exec.agent.session;
  if (!isSubagentSession(session)) throw new Error('report is for subagents.');
  if (interventionRuntime.report === undefined) throw new Error('Reports are not ready yet; use send_message to tell the parent');
  const items = (Array.isArray(args.items) ? args.items : []).slice(0, 40).flatMap(item => {
    const text = clip(item?.text, MAX_TEXT);
    return text ? [{ section: ITEM_SECTIONS.includes(item.section) ? item.section : 'context', text }] : [];
  });
  const result = await interventionRuntime.report(session, { title: clip(args.title, 120), items, summary: clip(args.summary, 400) });
  // The user's words take effect at once: they join this subagent's own task card as a new version.
  const filed = items.length ? await fileDirect(api, session, items) : undefined;
  return { ...result, ...filed ? { card: `v${filed}` } : {}, next: 'The parent sees this internal card' + (filed ? ' and your task card has the user’s items' : '') + '. Now do what the user asked, and answer them here.' };
}

/** Add the user's items to a subagent's task card as a confirmed version; returns its number. */
async function fileDirect(api, session, items) {
  const current = currentVersion(api.read(session))?.items ?? [];
  const next = countersOf(current);
  const added = items.map(item => {
    const prefix = ITEM_PREFIX[item.section];
    return { id: `${prefix}${next[prefix]++}`, section: item.section, text: item.text, quote: item.text };
  });
  await api.append(session, records.confirm([...current, ...added], 'direct'));
  return currentVersion(api.read(session))?.v;
}

// ---- Definition --------------------------------------------------------------------------------

export function taskToolDefinition(runtime = taskRuntime) {
  const item = { type: 'object', additionalProperties: false, required: ['text'], properties: {
    id: { type: 'string', description: 'file: an existing draft item (G1, C2, S1, D1, …) to reword; omit for a new item.' },
    section: { type: 'string', enum: ITEM_SECTIONS, description: 'New items: goal, constraint, step, deliverable, acceptance or context. Keep steps in execution order. Describe the content and format of each deliverable.' },
    text: { type: 'string', description: 'One self-contained fact in the user\'s language.' },
    quote: { type: 'string', description: 'The user\'s words this item restates, copied exactly.' },
    from: { type: 'string', description: 'Message ref (m…) the quote is from; default: the newest message containing it.' },
    inferred: { type: 'boolean', description: 'true for an implicit need the user did not state; no quote.' },
  } };
  const questions = { ...questionSchema, items: { ...questionSchema.items, properties: { ...questionSchema.items.properties,
    group: { type: 'string', enum: ASK_GROUPS, description: 'goal, detail (default) or requirement.' } } } };
  return {
    name: TASK_TOOL,
    resident: true,
    description: 'Keep this conversation\'s task card. ask posts questions grouped as goal, detail or requirement. file adds, rewords or removes draft items (quote the user exactly, or inferred:true) and skips text with no task content. ' + PREVIEW_GUIDANCE + ' propose posts the whole draft for the user to confirm. keep re-confirms the card after the user wrote without changing anything. adjust proposes rows old beside new on a confirmed card (blocked:true when an item cannot be met; op drop gives the task up). progress records finished checks with evidence. read returns the card, the draft and coverage; source returns a user message\'s original text. complete returns the checklist, then closes the task once every goal and acceptance item has a passing verdict. assign sends a confirmed task card to a direct continuable subagent (child), or without child returns it as the start of a new subagent’s prompt; report (subagents) passes what the user told you to the parent. sleep posts the deep sleep confirmation card for the confirmed task. pause puts execution on hold when the user asks you to wait (reason: their words); only the user resumes it.',
    parameters: { type: 'object', additionalProperties: false, required: ['action'], properties: {
      action: { type: 'string', enum: ['ask', 'file', 'propose', 'keep', 'adjust', 'progress', 'read', 'source', 'complete', 'assign', 'report', 'sleep', 'pause'] },
      title: { type: 'string', description: 'ask, propose, keep, adjust: the card title. assign: the assignment. complete: the task in one line. report: the user\'s request.' },
      subtitle: { type: 'string', description: 'ask: one line of context.' },
      questions,
      items: { type: 'array', items: item, description: 'file: draft items. assign, report: the items to send.' },
      remove: { type: 'array', items: { type: 'string' }, description: 'file: draft item ids no longer wanted.' },
      skip: { type: 'array', description: 'file: spans of user text with no task content.', items: { type: 'object', additionalProperties: false, required: ['quote'],
        properties: { quote: { type: 'string' }, from: { type: 'string' } } } },
      note: { type: 'string', description: 'propose, keep: one line the card shows under the items.' },
      reason: { type: 'string', description: 'adjust: why the card should change. pause: what the user asked to wait for.' },
      blocked: { type: 'boolean', description: 'adjust: true when you cannot do what an item asks.' },
      requiresHostShutdown: { type: 'boolean', description: 'Set true on file or propose if any next step may require closing or restarting the DSH host running this conversation. Refuses the task and requests a revision, even after confirmation. Excludes independent test hosts.' },
      rows: { type: 'array', description: 'adjust: 1–40 rows.', items: { type: 'object', additionalProperties: false, required: ['op'], properties: {
        op: { type: 'string', enum: ['add', 'edit', 'remove', 'drop'] },
        id: { type: 'string', description: 'edit, remove: the item.' },
        section: { type: 'string', enum: ITEM_SECTIONS, description: 'add: the section.' },
        text: { type: 'string', description: 'add, edit: the new wording.' },
        because: { type: 'string', description: 'Why; the card shows it.' },
      } } },
      done: { type: 'array', description: 'progress: finished items.', items: { type: 'object', additionalProperties: false, required: ['id'],
        properties: { id: { type: 'string' }, evidence: { type: 'string', description: 'How you verified it.' } } } },
      verdicts: { type: 'array', description: 'complete: one verdict per goal and acceptance item only. Never score a preview.', items: { type: 'object', additionalProperties: false, required: ['id', 'pass'],
        properties: { id: { type: 'string' }, pass: { type: 'boolean' }, evidence: { type: 'string' } } } },
      summary: { type: 'string', description: 'complete: the outcome in one line. report: how the user\'s words change the assignment.' },
      ref: { type: 'string', description: 'source: the message ref (m…).' },
      offset: { type: 'integer', description: 'source: character offset in a long message.' },
      child: { type: 'string', description: 'assign: name or id of your continuable direct subagent; leave out to get the card as a new subagent\'s prompt.' },
      rounds: { type: 'integer', description: 'sleep: the round cap for the unattended run.' },
      quota: { type: 'integer', description: 'sleep: virtual DSH uses the run may spend.' },
      summaryRows: { type: 'array', description: 'sleep: rows the confirmation card shows.', items: { type: 'object', additionalProperties: false, required: ['label', 'value'],
        properties: { label: { type: 'string' }, value: { type: 'string' } } } },
    } },
    output: { schema: {}, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }] },
    async execute(args, exec) {
      const { api, session } = ready(runtime, exec);
      if (isSide(session) && !['read', 'source'].includes(args.action)) throw new Error(SIDE_READ_ONLY);
      if (args.requiresHostShutdown === true && isSubagentSession(session)) {
        throw new Error('Do not stop this DSH host. Report the risk to the parent with send_message and request a task revision.');
      }
      if (args.action === 'report') return report(api, exec, args);
      // A subagent never questions or confirms the card its parent gave it.
      const delegated = isSubagentSession(session);
      if (delegated && !['read', 'source', 'progress', 'complete', 'assign'].includes(args.action)) throw new Error(REPORT_TO_PARENT);
      const state = api.read(session);
      if (args.requiresHostShutdown === true) return requestHostRevision(api, exec, session, state, args);
      if (state.draft?.requiresHostShutdown) {
        if (args.action === 'propose') return requestHostRevision(api, exec, session, state, args);
        if (!['file', 'read', 'source', 'ask', 'pause'].includes(args.action)) {
          throw new Error('Cannot close the current DSH host. File a revised task and obtain confirmation first.');
        }
      }
      if (args.action === 'progress' || args.action === 'complete') {
        if (taskStatus(state) !== 'confirmed') throw new Error('Confirm the latest task card before recording progress or completing it.');
        noCardWaiting(session);
      }
      switch (args.action) {
        case 'ask': return ask(api, exec, session, args);
        case 'file': return file(api, session, state, args);
        case 'propose': return propose(api, exec, session, state, args);
        case 'keep': return keep(api, exec, session, state, args);
        case 'adjust': return adjust(api, exec, session, state, args);
        case 'progress': return progress(api, session, state, args);
        case 'complete': return complete(api, exec, session, state, args);
        case 'read': return read(state, session);
        case 'source': return source(state, session, args);
        case 'assign': return assign(api, exec, args);
        case 'pause': return pause(api, session, state, args);
        case 'sleep': {
          if (runtime.sleep === undefined) throw new Error('Deep sleep mode is turned off in settings.');
          if (taskStatus(state) !== 'confirmed') throw new Error('Deep sleep starts from a confirmed task card: propose it and wait for the user to confirm first.');
          return runtime.sleep.confirm(exec, { ...args, version: currentVersion(state) });
        }
        default: throw new Error('Unknown action');
      }
    },
  };
}
