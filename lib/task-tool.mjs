import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { importHost } from './host.mjs';
import { sessionKeyOf, resolveCwd } from './session-util.mjs';
import { readTask, createTask, updateTask, checkAcceptance, pauseTask, resumeTask, cancelTask, completeTask, renderTaskCard, pendingAcceptance } from './task-card.mjs';
import { addProjectCardItem, readProjectCards, renderProjectCards, projectFilePath, PROJECT_FILE } from './project-cards.mjs';

export const TASK_TOOL = 'evolve_task';

const taskActions = { create: createTask, update: updateTask, read: readTask, check: checkAcceptance, pause: pauseTask, resume: resumeTask, cancel: cancelTask };

export function executeTask(args, exec) {
  const sessionId = sessionKeyOf(exec?.agent, exec);
  const cwd = realpathSync(resolveCwd(exec?.agent, exec));
  const requested = String(args?.cwd ?? '').trim();
  if (requested && realpathSync(resolve(cwd, requested)) !== cwd) throw new Error('cwd must match the session workspace');
  const action = String(args?.action ?? '').trim();
  if (Object.hasOwn(taskActions, action)) {
    const task = taskActions[action](sessionId, { ...args, cwd });
    const result = { ok: true, task, card: renderTaskCard(task) };
    if (action === 'check') result.pending = pendingAcceptance(task).map(item => item.id);
    return result;
  }
  if (action === 'complete') {
    const result = completeTask(sessionId, { ...args, cwd });
    return { ...result, card: renderTaskCard(result.task), projectFile: PROJECT_FILE };
  }
  if (action === 'project_read') {
    const cards = readProjectCards(cwd);
    return { ok: true, file: PROJECT_FILE, path: projectFilePath(cwd), cards, text: renderProjectCards(cards) };
  }
  if (action === 'project_card') {
    const added = addProjectCardItem(cwd, args.kind, args.text);
    return { ok: true, item: added.item, file: added.file, text: renderProjectCards(cwd) };
  }
  throw new Error('未知 evolve_task action：' + JSON.stringify(action));
}

export function registerTaskTool(ctx, config = {}) {
  return importHost(ctx, '@deepseek-ai/dsh-tools').then(({ defineTool }) => {
    if (!defineTool) throw new Error('@deepseek-ai/dsh-tools 缺少 defineTool');
    const tool = defineTool({
      name: TASK_TOOL,
      description: config.companion
        ? 'Maintain an existing Evolve checklist or an explicitly requested file-based workflow. Use task for interactive confirmation. Avoid duplicating its card. Access PROJECT-CARDS.md with project_read and project_card.'
        : 'Manage the session task card and PROJECT-CARDS.md. Create each objective with constraints and acceptance criteria, check items with evidence, and complete after all pass.',
      parameters: {
        action: { type: 'string', required: true, enum: [...Object.keys(taskActions), 'complete', 'project_read', 'project_card'], description: 'create/update/read/check/pause/resume/cancel/complete task card; project_read reads PROJECT-CARDS.md; project_card appends a rule/feature/task item.' },
        expected_revision: { type: 'number', description: 'Optional task revision from read. A stale revision rejects the edit. Use 0 for a missing or legacy card.' },
        require_evidence: { type: 'boolean', description: 'On create, require evidence for each checked acceptance item.' },
        reason: { type: 'string', description: 'Optional reason for pause, resume or cancel.' },
        confirm: { type: 'boolean', description: 'Set true only when cancellation is confirmed.' },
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
        cwd: { type: 'string', description: 'Optional workspace root. Must resolve to the session cwd.' },
      },
      output: {
        schema: { type: 'json' },
        render: (_args, value) => [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }],
      },
      execute: executeTask,
    });
    const dispose = ctx.tools.register(tool);
    return () => { try { dispose?.(); } catch {} };
  });
}

export function taskSectionText(ctx, exec, config = {}) {
  const sessionId = sessionKeyOf(exec?.agent, exec);
  const task = readTask(sessionId);
  const cwd = resolveCwd(exec?.agent, exec);
  const lines = ['[EVOLVE 任务卡]'];
  if (config.companion) {
    lines.push('交互任务由 task 确认和验收。仅在维护现有 Evolve 清单或用户要求文件工作流时使用 evolve_task，避免重复建卡。');
  }
  if (!task) {
    if (!config.companion) lines.push('当前会话还没有任务卡。用户给出多步骤/明确验收标准的任务时，先用 evolve_task action=create 把目标、约束、验收标准整理成条目。');
  } else {
    lines.push(renderTaskCard(task));
    const pending = pendingAcceptance(task);
    if (task.status === 'paused') {
      lines.push('任务已暂停，用户要求继续时再 resume。');
    } else if (task.status === 'cancelled') {
      lines.push('任务已取消。');
    } else if (task.status === 'active' && pending.length > 0) {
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
export async function apply(ctx, config = {}) {
  const dispose = await registerTaskTool(ctx, config);
  let sectionDispose = null;
  try {
    sectionDispose = ctx.systemPrompt?.section?.({
      name: 'evolve-ptc:task-card',
      order: 10197,
      text: (context) => taskSectionText(ctx, context, config),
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
