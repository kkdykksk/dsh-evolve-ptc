/** 任务卡状态：工作区持久化 session 的当前任务（目标 / 约束 / 验收条目）。 */
import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { evolveRoot, safeName } from './paths.mjs';
import { addProjectCardItem } from './project-cards.mjs';

export function listTasks() {
  const dir = join(evolveRoot(), 'tasks');
  try {
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
      .filter(name => name.endsWith('.json'))
      .map(name => {
        try {
          const raw = JSON.parse(readFileSync(join(dir, name), 'utf8'));
          return { sessionId: raw.sessionId ?? name.replace(/\.json$/, ''), title: raw.title ?? '', status: raw.status ?? 'active', objective: raw.objective ?? '', pending: Array.isArray(raw.acceptance) ? raw.acceptance.filter(item => item.status !== 'done').map(item => item.id) : [], updatedAt: raw.updatedAt ?? null };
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
  task.status = task.status === 'completed' ? 'completed' : 'active';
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
  const file = taskFilePath(sessionId);
  try {
    if (!existsSync(file)) return null;
    return normalizeTask(JSON.parse(readFileSync(file, 'utf8')), sessionId);
  } catch {
    return null;
  }
}

export function writeTask(task) {
  const file = taskFilePath(task.sessionId);
  mkdirSync(dirname(file), { recursive: true });
  const temp = file + '.tmp';
  writeFileSync(temp, JSON.stringify(task, null, 2), 'utf8');
  renameSync(temp, file);
  return file;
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

export function createTask(sessionId, args = {}) {
  const task = blankTask(sessionId);
  task.title = String(args.title ?? args.objective ?? '').trim().slice(0, 120);
  task.objective = String(args.objective ?? '').trim();
  if (task.objective === '') throw new Error('任务卡需要 objective（目标）');
  task.constraints = toEntries(args.constraints, 'C', []).map(item => ({ ...item, status: 'open' }));
  task.acceptance = toEntries(args.acceptance, 'A', []).map(item => ({ ...item, status: 'pending', evidence: '' }));
  writeTask(task);
  return task;
}

export function updateTask(sessionId, args = {}) {
  const task = readTask(sessionId) || createTask(sessionId, { objective: args.objective ?? '（未命名任务）' });
  if (args.title !== undefined) task.title = String(args.title).trim().slice(0, 120);
  if (args.objective !== undefined && String(args.objective).trim() !== '') task.objective = String(args.objective).trim();
  if (args.constraints !== undefined) {
    const added = toEntries(args.constraints, 'C', task.constraints).map(item => ({ ...item, status: 'open' }));
    task.constraints.push(...added);
  }
  if (args.acceptance !== undefined) {
    const added = toEntries(args.acceptance, 'A', task.acceptance).map(item => ({ ...item, status: 'pending', evidence: '' }));
    task.acceptance.push(...added);
  }
  task.updatedAt = new Date().toISOString();
  writeTask(task);
  return task;
}

export function checkAcceptance(sessionId, args = {}) {
  const task = readTask(sessionId);
  if (!task) throw new Error('当前会话还没有任务卡；先用 evolve_task action=create 创建');
  const id = String(args.acceptance_id ?? args.id ?? '').trim();
  if (!id) throw new Error('check 需要 acceptance_id（例如 A1）');
  const item = task.acceptance.find(entry => entry.id === id);
  if (!item) throw new Error('任务卡没有验收条目 ' + id + '；现有：' + task.acceptance.map(entry => entry.id).join(', '));
  const done = args.done === undefined ? true : Boolean(args.done);
  item.status = done ? 'done' : 'pending';
  item.evidence = String(args.evidence ?? item.evidence ?? '').trim();
  if (done && item.evidence === '') item.evidence = '（未记录证据）';
  task.updatedAt = new Date().toISOString();
  writeTask(task);
  return task;
}

export function pendingAcceptance(task) {
  return task.acceptance.filter(item => item.status !== 'done');
}

export function completeTask(sessionId, args = {}) {
  const task = readTask(sessionId);
  if (!task) throw new Error('当前会话还没有任务卡；先用 evolve_task action=create 创建');
  const pending = pendingAcceptance(task);
  if (pending.length > 0) {
    return {
      ok: false,
      error: '还有未核对的验收条目：' + pending.map(item => item.id + ' ' + item.text).join('；') + '。逐项 check 完成后再 complete。',
      task,
    };
  }
  task.status = 'completed';
  task.updatedAt = new Date().toISOString();
  writeTask(task);
  let projectItem = null;
  if (args.cwd) {
    try {
      projectItem = addProjectCardItem(args.cwd, 'task', (task.title || task.objective) + (task.acceptance.length ? '（验收 ' + task.acceptance.map(item => item.id).join('/') + ' 全部通过）' : '')).item;
    } catch {
      projectItem = null;
    }
  }
  return { ok: true, task, projectItem };
}

export function renderTaskCard(task) {
  if (!task) return '当前会话还没有任务卡。';
  const lines = [];
  lines.push('任务卡：' + (task.title || '（未命名）') + '  [' + task.status + ']');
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
