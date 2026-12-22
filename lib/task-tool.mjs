import { importHost } from './host.mjs';
import { sessionKeyOf, resolveCwd } from './session-util.mjs';
import { readTask, createTask, updateTask, checkAcceptance, completeTask, renderTaskCard, pendingAcceptance } from './task-card.mjs';
import { addProjectCardItem, readProjectCards, renderProjectCards, PROJECT_FILE } from './project-cards.mjs';

export const TASK_TOOL = 'evolve_task';

export function registerTaskTool(ctx) {
  return importHost(ctx, '@deepseek-ai/dsh-tools').then(({ defineTool }) => {
    if (!defineTool) throw new Error('@deepseek-ai/dsh-tools 缺少 defineTool');
    const tool = defineTool({
      name: TASK_TOOL,
      description: 'Manage this session task card (objective, constraints, acceptance criteria) and the workspace attitude/feature card file PROJECT-CARDS.md. Create a card from the user request, check each acceptance item with evidence as soon as the work is done, and complete only after every acceptance item is checked. Completed tasks and implemented features/rules are written to PROJECT-CARDS.md so people and every tool can read them directly.',
      parameters: {
        action: { type: 'string', required: true, enum: ['create', 'update', 'read', 'check', 'complete', 'project_read', 'project_card'], description: 'create/update/read/check/complete task card; project_read reads PROJECT-CARDS.md; project_card appends a rule/feature/task item.' },
        title: { type: 'string', description: 'Task title.' },
        objective: { type: 'string', description: 'Objective from the user request.' },
        constraints: { type: 'array', items: { type: 'string' }, description: 'Constraints to add (array of text).' },
        acceptance: { type: 'array', items: { type: 'string' }, description: 'Acceptance criteria to add (array of text).' },
        acceptance_id: { type: 'string', description: 'Acceptance item id such as A1.' },
        done: { type: 'boolean', description: 'Whether the acceptance item is verified done (default true).' },
        evidence: { type: 'string', description: 'Evidence for a checked acceptance item.' },
        kind: { type: 'string', enum: ['rule', 'feature', 'task'], description: 'PROJECT-CARDS.md item kind.' },
        text: { type: 'string', description: 'Item text for project_card.' },
        feature: { type: 'string', description: 'Optional implemented-feature text appended to PROJECT-CARDS.md when completing.' },
        cwd: { type: 'string', description: 'Workspace root for PROJECT-CARDS.md (defaults to session cwd).' },
      },
      output: {
        schema: { type: 'json' },
        render: (_args, value) => [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }],
      },
      execute(args, exec) {
        const sessionId = sessionKeyOf(exec?.agent, exec);
        const cwd = String(args?.cwd ?? '').trim() || resolveCwd(exec?.agent, exec);
        const action = String(args?.action ?? '').trim();
        if (action === 'create') {
          const task = createTask(sessionId, { title: args.title, objective: args.objective, constraints: args.constraints, acceptance: args.acceptance });
          return { ok: true, task, card: renderTaskCard(task) };
        }
        if (action === 'update') {
          const task = updateTask(sessionId, { title: args.title, objective: args.objective, constraints: args.constraints, acceptance: args.acceptance });
          return { ok: true, task, card: renderTaskCard(task) };
        }
        if (action === 'read') {
          const task = readTask(sessionId);
          return { ok: true, task, card: renderTaskCard(task) };
        }
        if (action === 'check') {
          const task = checkAcceptance(sessionId, { acceptance_id: args.acceptance_id, done: args.done, evidence: args.evidence });
          return { ok: true, task, card: renderTaskCard(task), pending: pendingAcceptance(task).map(item => item.id) };
        }
        if (action === 'complete') {
          const result = completeTask(sessionId, { cwd });
          let featureItem = null;
          if (result.ok) {
            if (typeof args.feature === 'string' && args.feature.trim() !== '') {
              try {
                featureItem = addProjectCardItem(cwd, 'feature', args.feature.trim()).item;
              } catch {
                featureItem = null;
              }
            }
            return { ...result, card: renderTaskCard(result.task), featureItem, projectFile: PROJECT_FILE };
          }
          return { ...result, card: renderTaskCard(result.task) };
        }
        if (action === 'project_read') {
          return { ok: true, file: PROJECT_FILE, path: cwd + '/' + PROJECT_FILE, cards: readProjectCards(cwd), text: renderProjectCards(cwd) };
        }
        if (action === 'project_card') {
          const added = addProjectCardItem(cwd, args.kind, args.text);
          return { ok: true, item: added.item, file: added.file, text: renderProjectCards(cwd) };
        }
        throw new Error('未知 evolve_task action：' + JSON.stringify(action));
      },
    });
    const dispose = ctx.tools.register(tool);
    return () => { try { dispose?.(); } catch {} };
  });
}

export function taskSectionText(ctx, exec) {
  const sessionId = sessionKeyOf(exec?.agent, exec);
  const task = readTask(sessionId);
  const cwd = resolveCwd(exec?.agent, exec);
  const lines = ['[EVOLVE 任务卡]'];
  if (!task) {
    lines.push('当前会话还没有任务卡。用户给出多步骤/明确验收标准的任务时，先用 evolve_task action=create 把目标、约束、验收标准整理成条目。');
  } else {
    lines.push(renderTaskCard(task));
    const pending = pendingAcceptance(task);
    if (task.status !== 'completed' && pending.length > 0) {
      lines.push('每项工作完成时立即用 evolve_task action=check 核对对应验收（acceptance_id + evidence）；全部 done 后再 complete。');
    } else if (task.status === 'completed') {
      lines.push('任务卡已完成。');
    }
  }
  try {
    const doc = readProjectCards(cwd);
    const count = doc.items.rule.length + doc.items.feature.length + doc.items.task.length;
    if (count > 0) lines.push('', renderProjectCards(doc));
  } catch {}
  return lines.join('\n');
}

export const name = 'evolve-ptc-task-tool';
export const inject = ['tools', 'systemPrompt'];
export async function apply(ctx) {
  const dispose = await registerTaskTool(ctx);
  let sectionDispose = null;
  try {
    sectionDispose = ctx.systemPrompt?.section?.({
      name: 'evolve-ptc:task-card',
      order: 10197,
      text: (context) => taskSectionText(ctx, context),
    });
  } catch {}
  // Cordis 的 effect(callback) 会立即调用 callback 来取得清理函数；必须返回 disposer，
  // 不能在这里直接调用 dispose——否则刚注册的 evolve_task 和任务卡系统提示会被当场移除。
  ctx.effect?.(() => () => {
    try { dispose?.(); } catch {}
    try { sectionDispose?.(); } catch {}
  }, 'evolve-ptc task tool');
}
export default { name, inject, apply };
