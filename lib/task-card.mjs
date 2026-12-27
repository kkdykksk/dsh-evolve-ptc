/** 任务卡状态：工作区持久化 session 的当前任务（目标 / 约束 / 验收条目）。 */
import { existsSync, readdirSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { evolveRoot, safeName } from './paths.mjs';
import { readText, replaceText, withTaskLock } from './task-storage.mjs';
import { addProjectCardItems } from './project-cards.mjs';

export function listTasks() {
  const dir = join(evolveRoot(), 'tasks');
  try {
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
      .filter(name => name.endsWith('.json'))
      .map(name => {
        try {
          const raw = JSON.parse(readText(join(dir, name)));
          if (!raw || typeof raw !== 'object') return null;
          const task = normalizeTask(raw, name.replace(/\.json$/, ''));
          const { sessionId, title, status, objective, revision, updatedAt } = task;
          return { sessionId, title, status, objective, revision, pending: pendingAcceptance(task).map(item => item.id), updatedAt: updatedAt ?? null };
        } catch { return null; }
      })
      .filter(Boolean);
  } catch { return []; }
}

export function taskFilePath(sessionId) {
  return join(evolveRoot(), 'tasks', safeName(String(sessionId || 'unbound')) + '.json');
}

export function blankTask(sessionId) {
  const now = new Date().toISOString();
  return {
    version: 1,
    revision: 0,
    requireEvidence: false,
    sessionId: String(sessionId || 'unbound'),
    title: '',
    objective: '',
    constraints: [],
    acceptance: [],
    status: 'active',
    createdAt: now,
    updatedAt: now,
  };
}

export function normalizeTask(raw, sessionId) {
  const task = raw && typeof raw === 'object' ? raw : blankTask(sessionId);
  task.version = 1;
  task.sessionId = String(task.sessionId || sessionId || 'unbound');
  task.title = typeof task.title === 'string' ? task.title : '';
  task.objective = typeof task.objective === 'string' ? task.objective : '';
  task.status = ['active', 'paused', 'cancelled', 'completed'].includes(task.status) ? task.status : 'active';
  task.requireEvidence = task.requireEvidence === true;
  task.revision ??= 0;
  if (!Number.isSafeInteger(task.revision) || task.revision < 0) throw new Error('Invalid task revision');
  task.constraints = Array.isArray(task.constraints) ? task.constraints : [];
  task.acceptance = Array.isArray(task.acceptance) ? task.acceptance : [];
  for (const item of task.constraints) {
    item.id = String(item.id || '');
    item.text = String(item.text || '');
  }
  for (const item of task.acceptance) {
    item.id = String(item.id || '');
    item.text = String(item.text || '');
    item.status = item.status === 'done' ? 'done' : 'pending';
    item.evidence = typeof item.evidence === 'string' ? item.evidence : '';
  }
  return task;
}

export function readTask(sessionId) {
  const text = readText(taskFilePath(sessionId));
  if (text === null) return null;
  const raw = JSON.parse(text);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Invalid task file');
  const task = normalizeTask(raw, sessionId);
  if (task.sessionId !== String(sessionId || 'unbound')) throw new Error('Task belongs to another session');
  return task;
}

function mutate(sessionId, args, change) {
  const file = taskFilePath(sessionId);
  return withTaskLock(file, () => {
    const current = readTask(sessionId);
    const revision = current?.revision ?? 0;
    if (args.expected_revision !== undefined && args.expected_revision !== revision) {
      throw Object.assign(new Error('Task changed. Read the current revision before retrying.'), {
        statusCode: 409, code: 'REVISION_CONFLICT', revision,
      });
    }
    if (revision === Number.MAX_SAFE_INTEGER) throw new Error('Task revision exhausted');
    const cwd = args.cwd ? realpathSync(args.cwd) : null;
    if (current?.workspace && cwd && current.workspace !== cwd) {
      throw new Error('Task belongs to another workspace');
    }
    const result = change(current, cwd);
    if (!result.ok || result.unchanged) return result;
    const { task } = result;
    if (cwd) task.workspace = cwd;
    task.revision = revision + 1;
    task.updatedAt = new Date().toISOString();
    replaceText(file, JSON.stringify(task, null, 2));
    return result;
  });
}

export function writeTask(task, args = {}) {
  mutate(task.sessionId, args, () => ({ ok: true, task }));
  return taskFilePath(task.sessionId);
}

function requireStatus(task, ...allowed) {
  if (!task) throw new Error('当前会话还没有任务卡；先用 evolve_task action=create 创建');
  if (!allowed.includes(task.status)) {
    throw Object.assign(new Error('Task is ' + task.status + ', expected ' + allowed.join(' or ')), {
      statusCode: 409, code: 'INVALID_TASK_STATE', revision: task.revision,
    });
  }
}

function nextId(items, prefix) {
  let max = 0;
  for (const item of items) {
    const match = String(item.id).match(new RegExp('^' + prefix + '(\\d+)$'));
    if (match) max = Math.max(max, Number(match[1]));
  }
  return prefix + (max + 1);
}

function toEntries(input, prefix, items) {
  const list = Array.isArray(input) ? input : (typeof input === 'string' && input.trim() !== '' ? [input] : []);
  const out = [];
  for (const entry of list) {
    const text = typeof entry === 'string' ? entry.trim() : String(entry?.text ?? '').trim();
    if (text === '') continue;
    out.push({ id: nextId(items.concat(out), prefix), text });
  }
  return out;
}

function newTask(sessionId, args) {
  const task = blankTask(sessionId);
  task.title = String(args.title ?? args.objective ?? '').trim().slice(0, 120);
  task.objective = String(args.objective ?? '').trim();
  if (!task.objective) throw new Error('任务卡需要 objective（目标）');
  task.requireEvidence = args.require_evidence === true;
  return task;
}

function appendEntries(task, args) {
  const constraints = toEntries(args.constraints, 'C', task.constraints);
  const acceptance = toEntries(args.acceptance, 'A', task.acceptance);
  task.constraints.push(...constraints.map(item => ({ ...item, status: 'open' })));
  task.acceptance.push(...acceptance.map(item => ({ ...item, status: 'pending', evidence: '' })));
  return { ok: true, task };
}

export function createTask(sessionId, args = {}) {
  return mutate(sessionId, args, () => appendEntries(newTask(sessionId, args), args)).task;
}

export function updateTask(sessionId, args = {}) {
  return mutate(sessionId, args, current => {
    const task = current ?? newTask(sessionId, { ...args, objective: args.objective ?? '（未命名任务）' });
    requireStatus(task, 'active');
    if (args.title !== undefined) task.title = String(args.title).trim().slice(0, 120);
    if (args.objective !== undefined && String(args.objective).trim() !== '') task.objective = String(args.objective).trim();
    return appendEntries(task, args);
  }).task;
}

function transition(sessionId, args, status, ...from) {
  return mutate(sessionId, args, task => {
    requireStatus(task, ...from);
    if (status === 'cancelled' && args.confirm !== true) throw new Error('Cancellation requires confirm: true');
    task.status = status;
    task.reason = String(args.reason ?? '').trim();
    return { ok: true, task };
  }).task;
}

export function pauseTask(sessionId, args = {}) {
  return transition(sessionId, args, 'paused', 'active');
}

export function resumeTask(sessionId, args = {}) {
  return transition(sessionId, args, 'active', 'paused');
}

export function cancelTask(sessionId, args = {}) {
  return transition(sessionId, args, 'cancelled', 'active', 'paused');
}

const NO_EVIDENCE = '（未记录证据）';

export function checkAcceptance(sessionId, args = {}) {
  return mutate(sessionId, args, task => {
    requireStatus(task, 'active');
    const id = String(args.acceptance_id ?? args.id ?? '').trim();
    if (!id) throw new Error('check 需要 acceptance_id（例如 A1）');
    const item = task.acceptance.find(entry => entry.id === id);
    if (!item) throw new Error('任务卡没有验收条目 ' + id + '；现有：' + task.acceptance.map(entry => entry.id).join(', '));
    if (args.done !== undefined && typeof args.done !== 'boolean') throw new Error('done must be a boolean');
    const done = args.done !== false;
    const evidence = typeof args.evidence === 'string' ? args.evidence.trim() : '';
    if (done && task.requireEvidence && (!evidence || evidence === NO_EVIDENCE)) {
      throw new Error('Acceptance ' + id + ' requires evidence');
    }
    item.status = done ? 'done' : 'pending';
    item.evidence = done ? evidence || item.evidence || NO_EVIDENCE : evidence;
    return { ok: true, task };
  }).task;
}

export function pendingAcceptance(task) {
  return task.acceptance.filter(item => item.status !== 'done' ||
    (task.requireEvidence && (!item.evidence?.trim() || item.evidence === NO_EVIDENCE)));
}

export function completeTask(sessionId, args = {}) {
  return mutate(sessionId, args, (task, cwd) => {
    requireStatus(task, 'active', 'completed');
    if (task.status === 'completed') {
      return { ok: true, task, unchanged: true, projectItem: task.projectItem ?? null, featureItem: task.featureItem ?? null };
    }
    const pending = pendingAcceptance(task);
    if (pending.length) {
      return { ok: false, task, error: '还有未核对的验收条目：' + pending.map(item => item.id + ' ' + item.text).join('；') + '。逐项 check 完成后再 complete。' };
    }
    // Commit the project entries together before marking the task complete. A retry
    // after interruption reuses the same entries if the task file was not saved.
    if (cwd) {
      const text = (task.title || task.objective) + (task.acceptance.length ? '（验收 ' + task.acceptance.map(item => item.id).join('/') + ' 全部通过）' : '');
      const entries = [{ kind: 'task', text }];
      if (typeof args.feature === 'string' && args.feature.trim()) entries.push({ kind: 'feature', text: args.feature });
      const { items } = addProjectCardItems(cwd, entries);
      task.projectItem = items[0];
      task.featureItem = items[1] ?? null;
    }
    task.status = 'completed';
    return { ok: true, task, projectItem: task.projectItem ?? null, featureItem: task.featureItem ?? null };
  });
}

export function renderTaskCard(task) {
  if (!task) return '当前会话还没有任务卡。';
  const lines = [];
  lines.push('任务卡：' + (task.title || '（未命名）') + '  [' + task.status + ']');
  lines.push('修订：' + (task.revision ?? 0) + (task.requireEvidence ? '（核对时必须提供证据）' : ''));
  if (task.reason) lines.push('原因：' + task.reason);
  lines.push('目标：' + (task.objective || '（空）'));
  lines.push('约束：');
  if (task.constraints.length === 0) lines.push('  - （暂无）');
  for (const item of task.constraints) lines.push('  - ' + item.id + ' ' + item.text + (item.status === 'done' ? ' [done]' : ''));
  lines.push('验收：');
  if (task.acceptance.length === 0) lines.push('  - （暂无）');
  for (const item of task.acceptance) {
    lines.push('  - [' + (item.status === 'done' ? 'x' : ' ') + '] ' + item.id + ' ' + item.text + (item.status === 'done' ? ' — ' + (item.evidence || '已核对') : ''));
  }
  const pending = pendingAcceptance(task);
  if (task.status !== 'completed' && pending.length > 0) lines.push('待核对：' + pending.map(item => item.id).join(', '));
  return lines.join('\n');
}
