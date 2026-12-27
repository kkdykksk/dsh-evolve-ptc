import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  cancelTask, checkAcceptance, completeTask, createTask, listTasks, pauseTask,
  readTask, resumeTask, taskFilePath, updateTask,
} from '../lib/task-card.mjs';
import { executeTask } from '../lib/task-tool.mjs';
import { addProjectCardItem, projectFilePath, readProjectCards } from '../lib/project-cards.mjs';

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'evolve-task-'));
  const oldRoot = process.env.EVOLVE_ROOT;
  process.env.EVOLVE_ROOT = join(cwd, 'state');
  t.after(() => {
    if (oldRoot === undefined) delete process.env.EVOLVE_ROOT;
    else process.env.EVOLVE_ROOT = oldRoot;
    rmSync(cwd, { recursive: true, force: true });
  });
  return cwd;
}

test('pause, resume and confirmed cancellation persist and gate edits', t => {
  fixture(t);
  const id = 'lifecycle';
  const task = createTask(id, { objective: 'Build', acceptance: ['Ship'], expected_revision: 0 });
  assert.equal(task.revision, 1);
  assert.equal(pauseTask(id, { reason: 'Blocked', expected_revision: 1 }).status, 'paused');
  assert.equal(readTask(id).reason, 'Blocked');
  assert.equal(listTasks()[0].revision, 2);
  for (const fn of [updateTask, checkAcceptance, completeTask, pauseTask]) {
    assert.throws(() => fn(id), { code: 'INVALID_TASK_STATE' });
  }
  assert.equal(resumeTask(id, { expected_revision: 2 }).status, 'active');
  assert.throws(() => cancelTask(id, { confirm: 'true' }), /confirm/);
  const cancelled = cancelTask(id, { confirm: true, reason: 'Superseded', expected_revision: 3 });
  assert.equal(cancelled.status, 'cancelled');
  assert.equal(readTask(id).revision, 4);
  assert.throws(() => resumeTask(id), { code: 'INVALID_TASK_STATE' });
  assert.equal(createTask(id, { objective: 'Next', expected_revision: 4 }).revision, 5);
});

test('all mutations reject stale revisions before touching task or project files', t => {
  const cwd = fixture(t);
  const id = 'conflict';
  const task = createTask(id, { objective: 'Build' });
  for (const change of [createTask, updateTask, checkAcceptance, pauseTask, resumeTask, cancelTask, completeTask]) {
    assert.throws(() => change(id, { cwd, expected_revision: 0 }), {
      code: 'REVISION_CONFLICT', statusCode: 409, revision: 1,
    });
  }
  assert.deepEqual(readTask(id), task);
  assert.equal(existsSync(projectFilePath(cwd)), false);
  delete task.revision;
  writeFileSync(taskFilePath(id), JSON.stringify(task));
  assert.equal(readTask(id).revision, 0);
  assert.equal(updateTask(id, { title: 'Legacy', expected_revision: 0 }).revision, 1);
});

test('strict evidence is opt-in and unchecked items must be verified again', t => {
  fixture(t);
  const id = 'evidence';
  createTask(id, { objective: 'Build', acceptance: ['Works'], require_evidence: true });
  const check = args => checkAcceptance(id, { acceptance_id: 'A1', ...args });
  assert.throws(() => check({ evidence: ' ' }), /evidence/);
  assert.equal(completeTask(id).ok, false);
  assert.equal(check({ evidence: 'CI passed' }).revision, 2);
  check({ done: false });
  assert.throws(() => check({}), /evidence/);
  check({ evidence: 'CI rerun passed' });
  assert.equal(completeTask(id).ok, true);
  createTask(id, { objective: 'Build again', acceptance: ['Works'] });
  assert.equal(check({}).acceptance[0].status, 'done');
});

test('workspace-bound completion preserves user notes and is retry-safe', t => {
  const cwd = fixture(t);
  const exec = { cwd, agent: { id: 'cards' } };
  const run = args => executeTask(args, exec);
  const { task } = run({ action: 'create', objective: 'Demo' });
  assert.equal(task.workspace, realpathSync(cwd));
  assert.throws(() => run({ action: 'project_card', cwd: '..', kind: 'rule', text: 'No' }), /workspace/);
  assert.throws(() => completeTask('cards', { cwd: tmpdir() }), /workspace/);
  const file = projectFilePath(cwd);
  writeFileSync(file, '# Personal notes\n');
  assert.throws(() => run({ action: 'complete' }), /unmanaged/);
  assert.equal(readFileSync(file, 'utf8'), '# Personal notes\n');
  assert.deepEqual(readTask('cards'), task);
  rmSync(file);
  const item = addProjectCardItem(cwd, 'rule', 'Keep notes').item;
  const notes = '\r\n## Notes\r\n  Preserve this spacing.  \r\n';
  writeFileSync(file, readFileSync(file, 'utf8').replaceAll('\n', '\r\n') + notes);
  assert.deepEqual(addProjectCardItem(cwd, 'rule', 'Keep notes').item, item);
  const done = run({ action: 'complete', feature: 'Works' });
  assert.equal(done.task.status, 'completed');
  const before = readFileSync(file, 'utf8');
  assert.ok(before.endsWith(notes));
  assert.equal(run({ action: 'complete', feature: 'Works' }).task.revision, done.task.revision);
  assert.equal(readFileSync(file, 'utf8'), before);
  const { items } = readProjectCards(cwd);
  assert.deepEqual(items.task, [done.projectItem]);
  assert.deepEqual(items.feature, [done.featureItem]);
  assert.deepEqual(items.rule, [item]);
});

test('corrupt task files and colliding session filenames cannot be overwritten', t => {
  fixture(t);
  const id = 'group/a';
  const saved = createTask(id, { objective: 'Keep' });
  assert.throws(() => createTask('group-a', { objective: 'Replace' }), /session/);
  assert.deepEqual(readTask(id), saved);
  writeFileSync(taskFilePath(id), '{bad');
  assert.throws(() => updateTask(id, { objective: 'Replace' }), SyntaxError);
  assert.equal(readFileSync(taskFilePath(id), 'utf8'), '{bad');
});
