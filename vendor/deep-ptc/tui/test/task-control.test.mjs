// 2.9.0 TUI pause/resume integration tests: projection view states, /deep-ptc-task-control
// command channel, duplicate-request lock, subagent/was-confirmed/waiting guards, and
// read-only degradation when the command channel is unavailable.
import test from 'node:test';
import assert from 'node:assert/strict';

import { composeView, KEYS, taskView } from '../lib/views.js';
import { createRuntime } from '../lib/runtime.js';
import { installCommands } from '../lib/commands.js';
import { apply } from '../lib/index.js';
import { statusMarkdown, taskMarkdown } from '../lib/panels.js';
import { installStatus } from '../lib/status.js';

test('late command service attaches once and disposes independently of panels', () => {
  const registered = new Set();
  const service = { register({ name }) { registered.add(name); return () => registered.delete(name); } };
  let attach, dispose, detach;
  const ctx = { get() {}, on() {}, effect(fn) { dispose = fn(); },
    inject(names, fn) { if (names.includes('commands')) attach = fn; } };
  apply(ctx);
  try {
    assert.equal(registered.size, 0);
    for (let i = 0; i < 2; i++) {
      attach({ get: name => name === 'commands' ? service : undefined, effect(fn) { detach = fn(); } });
      assert.deepEqual([...registered], ['ptc', 'ptc-change', 'ptc-project', 'ptc-card', 'ptc-pause', 'ptc-resume']);
      detach();
      assert.equal(registered.size, 0);
    }
  } finally { dispose(); }
  attach = undefined;
  apply(ctx, { commands: false });
  dispose();
  assert.equal(attach, undefined);
});

function confirmedTask(overrides = {}) {
  return {
    v: 1,
    rev: 19,
    paused: false,
    versions: [{
      v: 4,
      seq: 5,
      items: [
        { id: 'G1', section: 'goal', text: 'Verify TUI pause and resume' },
        { id: 'A1', section: 'acceptance', text: 'Send /deep-ptc-task-control' },
      ],
    }],
    progress: {},
    ...overrides,
  };
}

function makeTuiHarness({ taskState, cardsState, withCommands = true, executeImpl } = {}) {
  const executed = [];
  const toasts = [];
  const registeredCommands = new Map();
  let statusText = '';
  const session = { id: 's1' };
  const values = {
    [KEYS.task]: taskState,
    ...(cardsState ? { [KEYS.cards]: cardsState } : {}),
  };
  const ctx = {
    on() {},
    effect() {},
    get(name) {
      if (name === 'sessionProjections') return { snapshot: () => ({ values }) };
      if (name === 'agents') return { get: id => id === 's1' ? { session } : undefined };
      if (name === 'tuiToast') return { show: msg => { toasts.push(msg); return true; } };
      if (name === 'tuiStatus') return { set: (_k, text) => { statusText = text; return () => { statusText = ''; }; } };
      if (name === 'commands' && withCommands) {
        return {
          register: def => { registeredCommands.set(def.name, def); return () => registeredCommands.delete(def.name); },
          async execute(agent, line, attachments, signal) {
            executed.push({ sessionId: agent?.session?.id, line });
            if (executeImpl) return executeImpl(agent, line, attachments, signal);
            return { result: { kind: 'success', text: 'ok' } };
          },
        };
      }
      return undefined;
    },
  };
  const runtime = createRuntime(ctx);
  runtime.setActive('s1');
  runtime.refresh();
  return {
    ctx, runtime, executed, toasts, registeredCommands,
    getStatus: () => statusText,
    setTask(next) { values[KEYS.task] = next; runtime.refresh(); },
  };
}

test('TUI views and markdown distinguish waiting, paused (hold), stopped (paused), and active confirmed tasks', () => {
  const held = composeView({
    [KEYS.task]: confirmedTask({ paused: true, hold: { reason: '等待用户测试', source: 'card' } }),
  }, 's1');
  assert.equal(held.execution.kind, 'paused');
  assert.equal(held.task.hold.reason, '等待用户测试');
  assert.equal(held.task.stopped, false);
  assert.match(taskMarkdown(held), /已暂停.*主任务仍有效.*等待用户测试/u);
  assert.match(statusMarkdown(held), /已暂停.*等待用户测试/u);

  const stopped = composeView({ [KEYS.task]: confirmedTask({ paused: true }) }, 's1');
  assert.equal(stopped.execution.kind, 'stopped');
  assert.equal(stopped.task.stopped, true);
  assert.match(taskMarkdown(stopped), /已停止/u);

  const waiting = composeView({
    [KEYS.task]: confirmedTask(),
    [KEYS.cards]: { versions: [{ id: 'q1', rev: 1, kind: 'question', title: 'Which mode?', phase: 'open' }] },
  }, 's1');
  assert.equal(waiting.execution.kind, 'waiting');
  assert.match(statusMarkdown(waiting), /待用户回答/u);

  // Legacy state (no hold field, no rev) works cleanly
  const legacy = taskView({ versions: [{ v: 1, seq: 1, items: [{ id: 'G1', section: 'goal', text: 'Old' }] }] }, 's-old');
  assert.equal(legacy.status, 'confirmed');
  assert.equal(legacy.hold, undefined);
  assert.equal(legacy.rev, 0);
});

test('TUI taskControl calls /deep-ptc-task-control with via=tui, prevents duplicate sends, and honors guards', async () => {
  let finish;
  const h = makeTuiHarness({
    taskState: confirmedTask({ paused: true, hold: { reason: '等待用户测试', source: 'card' } }),
    executeImpl: () => new Promise(resolve => { finish = resolve; }),
  });
  const offCmds = installCommands(h.ctx, {}, h.runtime);
  const offStatus = installStatus(h.ctx, {}, h.runtime);
  try {
    assert.ok(h.registeredCommands.has('ptc-pause'));
    assert.ok(h.registeredCommands.has('ptc-resume'));
    assert.match(h.getStatus(), /已暂停/u);

    // Concurrent calls only send ONE command
    const p1 = h.runtime.taskControl('resume');
    const p2 = h.runtime.taskControl('resume');
    assert.equal(h.executed.length, 1);
    assert.equal(h.executed[0].sessionId, 's1');
    assert.ok(h.executed[0].line.startsWith('/deep-ptc-task-control '));
    assert.deepEqual(JSON.parse(h.executed[0].line.slice('/deep-ptc-task-control '.length)), {
      op: 'resume', sessionId: 's1', rev: 19, via: 'tui',
    });
    finish({ result: { kind: 'success', text: 'ok' } });
    await Promise.all([p1, p2]);

    // Subagent delegated task refused
    h.setTask(confirmedTask({ delegated: true, hold: { reason: 'paused', source: 'panel' } }));
    await h.runtime.taskControl('resume');
    assert.equal(h.executed.length, 1);
    assert.ok(h.toasts.some(m => m.includes('子代理')));

    // was-confirmed task refuses resume until reconfirmed
    h.setTask(confirmedTask({ demoted: 9, hold: { reason: 'paused', source: 'panel' } }));
    await h.runtime.taskControl('resume');
    assert.equal(h.executed.length, 1);
    assert.ok(h.toasts.some(m => m.includes('重新确认')));
  } finally {
    offStatus();
    offCmds();
    h.runtime.dispose();
  }
});

test('TUI displays hold state and reports limitation cleanly when command channel is unavailable', async () => {
  const h = makeTuiHarness({
    taskState: confirmedTask({ paused: true, hold: { reason: '外部测试中', source: 'card' } }),
    withCommands: false,
  });
  const offStatus = installStatus(h.ctx, {}, h.runtime);
  try {
    assert.equal(h.runtime.canControlTask(), false);
    assert.match(h.getStatus(), /已暂停/u);
    assert.match(taskMarkdown(h.runtime.view), /外部测试中/u);
    const res = await h.runtime.taskControl('resume');
    assert.equal(res, undefined);
    assert.ok(h.toasts.some(m => m.includes('命令通道')));
  } finally {
    offStatus();
    h.runtime.dispose();
  }
});

test('TUI /side sessions hide deep sleep & pause/resume controls, ignore inherited cards (posted < own), and keep own questions', async () => {
  const h = makeTuiHarness({
    taskState: confirmedTask({ side: true, paused: true, hold: { reason: '主任务暂停', source: 'card' } }),
    cardsState: {
      side: true,
      own: 10,
      versions: [
        { id: 'old-q', rev: 1, posted: 4, kind: 'question', title: 'Inherited question', phase: 'open' },
        { id: 'side-task', rev: 2, posted: 11, kind: 'task-confirm', title: 'Main task confirm', phase: 'open' },
        { id: 'own-q', rev: 3, posted: 12, kind: 'question', title: 'Own side question', phase: 'open' },
      ],
    },
  });
  try {
    assert.equal(h.runtime.view.side, true);
    assert.deepEqual(h.runtime.view.cards.waiting.map(c => c.id), ['own-q']);
    assert.doesNotMatch(taskMarkdown(h.runtime.view), /\/ptc-resume/u);
    assert.doesNotMatch(statusMarkdown(h.runtime.view), /### 深度睡眠/u);
    assert.match(statusMarkdown(h.runtime.view), /侧栏会话/u);
    await h.runtime.taskControl('resume');
    assert.equal(h.executed.length, 0);
    assert.ok(h.toasts.some(m => m.includes('侧栏会话')));
  } finally {
    h.runtime.dispose();
  }
});
