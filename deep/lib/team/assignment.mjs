import { taskRuntime, taskToolDefinition } from '../tasks/task-tool.mjs';
import { ITEM_SECTIONS } from '../tasks/task-bodies.mjs';
import { fileDraft } from '../tasks/task-draft.mjs';
import { taskView, currentVersion, liveItems } from '../tasks/task-state.mjs';
import { ledgerRuntime } from '../interaction/ledger.mjs';
import { projectRuntime } from '../project/project-context.mjs';
import { cardsPath } from '../project/project-state.mjs';
import { outstanding, workGate } from './coordination.mjs';
import { redactPaths } from './team-ops.mjs';

// Never share task.messages (chat), drafts, source quotes or unapproved project proposals.
export function taskSummary(session) {
  const api = taskRuntime.api;
  if (!api) return { status: 'unavailable', version: 0 };
  const state = api.read(session);
  return { status: taskView(state).status, version: currentVersion(state)?.v ?? 0, rev: state.rev,
    enabled: api.enabled(), items: liveItems(state).map(({ id, section, text, done }) =>
      ({ id, section, text: redactPaths(text), done: !!done })) };
}

export function sharedProject(ctx, session) {
  const api = projectRuntime.api;
  if (!api?.store || api.enabled?.() === false) return [];
  const path = cardsPath(ctx, api.store, session);
  const doc = path && api.store.read(path)?.doc;
  return (doc?.cards ?? []).map(card => ({ id: card.id, title: redactPaths(card.title), kind: card.kind,
    items: (card.items ?? []).map(({ id, text, status }) => ({ id, text: redactPaths(text), status })) }));
}

export function latestDecision(session, leader, leaderRev) {
  if (!leader) return;
  const card = ledgerRuntime.store?.read?.(session)?.versions?.findLast(v => v.kind === 'task-confirm' &&
    v.coordinator === leader && v.leaderRev === leaderRev);
  if (card) return { id: card.id, rev: card.rev, phase: card.phase, ...(card.result?.answers
    ? { source: { kind: 'user', id: 'user' }, answers: card.result.answers } : {}) };
}

// A member can propose inferred items, never quote chat on behalf of a user, confirm
// a card, release a hold, assign DSH children or operate a different agent's tools.
export async function coordinateTask(ctx, session, actor, input, { task, execution }, team) {
  const agent = ctx.get('agents')?.get(session.id);
  if (!agent || agent.session !== session || !task?.enabled) throw new Error('Task system unavailable.');
  if (task.rev !== input.taskRev) throw new Error('Task changed. Read overview and use task.rev as taskRev.');
  const tool = taskToolDefinition();
  const exec = { agent, coordinator: actor.id, leaderRev: team.leaderRev };
  if (input.op === 'task.propose') {
    if (execution?.state !== 'ready') throw new Error('Wait for the outstanding decision or resume.');
    if (input.requiresHostShutdown === true) return tool.execute({ action: 'propose', requiresHostShutdown: true, reason: input.reason }, exec);
    const items = Array.isArray(input.items) ? input.items.map(item => ({
      section: item?.section, text: typeof item?.text === 'string' ? item.text.trim() : '', inferred: true,
    })) : [];
    if (!items.length || items.length > 40 || items.some(i => !i.text || i.text.length > 600 ||
      !ITEM_SECTIONS.includes(i.section)) ||
      !items.some(i => i.section === 'goal') || !items.some(i => i.section === 'acceptance')) {
      throw new Error('Propose the full task including a goal and acceptance check (1–40 items).');
    }
    const before = taskRuntime.api.read(session);
    const previous = before.draft?.items ?? currentVersion(before)?.items ?? [];
    const filing = { action: 'file', items, remove: previous.map(i => i.id) };
    const preview = fileDraft(before, filing);
    if (preview.rejected.length || preview.draft.items.length !== items.length) throw new Error('Invalid task draft. No changes made.');
    const filed = await tool.execute(filing, exec);
    if (filed.rejected?.length || filed.items !== items.length) throw new Error('Draft incomplete. Check items before proposing.');
    if (taskRuntime.api.read(session).draft?.rev !== filed.draft) throw new Error('Draft changed. Read overview.');
    return tool.execute({ action: 'propose', title: input.title, note: input.note }, exec);
  }
  if (workGate(execution, task) || task.status !== 'confirmed') throw new Error('Confirmed, running task required.');
  if (input.op === 'task.progress') return tool.execute({ action: 'progress', done: input.done }, exec);
  if (input.op !== 'task.complete') throw new Error('Unsupported task action.');
  const unresolved = outstanding(team, task.version);
  if (input.verdicts && unresolved.length) throw new Error('Outstanding team work: ' + unresolved.map(i => i.id).join(', '));
  return tool.execute({ action: 'complete', title: input.title, summary: input.summary, verdicts: input.verdicts }, exec);
}
