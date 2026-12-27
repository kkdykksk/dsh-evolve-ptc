import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { formatHandoff } from '../lib/handoff.mjs';
import { apply } from '../lib/runtime.mjs';
import { appendLedger, ledgerState, readLedger } from '../lib/state.mjs';
import { checkAcceptance, createTask } from '../lib/task-card.mjs';

function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'evolve-progress-'));
  const env = { EVOLVE_ROOT: root, EVOLVE_PTC_ALLOW_RAW_DEFINE: '1' };
  for (const [key, value] of Object.entries(env)) {
    const original = process.env[key];
    process.env[key] = value;
    t.after(() => {
      if (original === undefined) delete process.env[key];
      else process.env[key] = original;
    });
  }
  t.after(() => rmSync(root, { recursive: true, force: true }));
}

const session = id => ({ agent: { cwd: '/workspace/' + id, session: { id, events: [] } } });

async function runtime(t, config = {}) {
  sandbox(t);
  const listeners = new Map();
  const commands = new Map();
  let tool, guard, section;
  await apply({
    logger: { warn() {} },
    tools: {
      register(def) { tool = def; },
      guard(fn) { guard = fn; },
    },
    get: name => name === 'commands' ? { register(def) { commands.set(def.name, def); } } : undefined,
    systemPrompt: { section(def) { section = def; } },
    on(name, fn) { listeners.set(name, fn); },
    effect(fn) { t.after(fn()); },
  }, config);
  return {
    guard, commands,
    run: (exec, args) => tool.execute(args, exec),
    prompt: exec => section.text(exec),
    emit: (name, ...args) => listeners.get(name)(...args),
    step: exec => listeners.get('agent/pre-step')(exec, async () => ({ kind: 'enter' })),
  };
}

test('the current plan and notes survive compaction, then a new plan resets reused ids', t => {
  sandbox(t);
  const add = entry => appendLedger('long', entry);
  add({ k: 'plan', steps: [{ id: '1', title: 'old' }] });
  add({ k: 'note', step: '1', status: 'done', evidence: 'recorded' });
  add({ k: 'phase', text: 'release' });
  for (let i = 0; i < 450; i++) add({ k: 'signal', code: 'spin' });
  assert.equal(ledgerState('long').done, 1);
  add({ k: 'signal', detail: 'x'.repeat(512 * 1024) });
  add({ k: 'signal', code: 'spin' });
  const compact = ledgerState('long');
  assert.ok(readLedger('long', 0).length < 450);
  assert.equal(compact.phase, 'release');
  assert.equal(compact.steps[0].evidence, 'recorded');
  add({ k: 'plan', steps: [{ id: '1', title: 'new' }] });
  const fresh = ledgerState('long');
  assert.equal(fresh.done, 0);
  assert.equal(fresh.steps[0].evidence, '');
  assert.equal(fresh.phase, '');
  assert.equal(fresh.lastNoteAt, null);
});

test('handoff is bounded, read-only, session-specific and omits activity and credentials', async t => {
  const { commands, run } = await runtime(t);
  const a = session('a');
  const b = session('b');
  createTask('a', { objective: 'ship module', constraints: ['API_KEY=leaked'], acceptance: ['compile', 'run tests'] });
  checkAcceptance('a', { id: 'A1', evidence: 'compiled' });
  await run(a, { action: 'plan', steps: [{ title: 'prepare' }, { title: 'publish' }] });
  await run(a, { action: 'note', step: '1', status: 'done', evidence: 'reviewed' });
  await run(a, { action: 'phase', text: 'staging' });
  appendLedger('a', { k: 'signal', detail: 'sensitive raw arguments' });
  const before = readLedger('a');
  const md = await run(a, { action: 'handoff' });
  for (const expected of ['ship module', '1/2', 'publish', 'staging', 'A2 run tests', 'compiled', 'reviewed']) {
    assert.ok(md.includes(expected), expected + ' missing in ' + md);
  }
  assert.doesNotMatch(md, /leaked|sensitive raw arguments/);
  assert.equal(commands.get('evolve-handoff').handler(a).text, md);
  assert.deepEqual(readLedger('a'), before);
  assert.doesNotMatch(await run(b, { action: 'handoff' }), /ship module|publish|compiled/);
  await run(a, { action: 'plan', steps: Array.from({ length: 50 }, () => ({ title: 'x'.repeat(1000) })) });
  const long = await run(a, { action: 'handoff' });
  assert.match(long, /0\/50/);
  assert.ok(long.length <= 4096);
});

test('prompt cadence is per session, with live warnings and refreshed scope rules', async t => {
  const { prompt, step, run, emit } = await runtime(t, { injectionEvery: 2 });
  const a = session('a');
  const b = session('b');
  await run(a, { action: 'reflect', lesson: 'project A' });
  await step(a);
  assert.match(prompt(a), /project A/);
  appendLedger('a', { k: 'phase', text: 'external update' });
  await step(b);
  assert.doesNotMatch(prompt(b), /project A/);
  await step(a);
  emit('agent/inbox/inserted', a);
  assert.match(prompt(a), /用户新消息/);
  assert.doesNotMatch(prompt(a), /external update/);
  await step(a);
  assert.match(prompt(a), /external update/);
  await run(b, { action: 'reflect', lesson: 'project B' });
  assert.match(prompt(b), /project B/);
  assert.doesNotMatch(prompt(a), /project B/);
  assert.doesNotMatch(await run({ session: b.agent.session }, { action: 'handoff' }), /external update/);
});

test('out-of-order results match call ids, and replayed receipts do not advance the detector', async t => {
  const { emit, run, step, guard } = await runtime(t, { hardBlockAfter: 2 });
  const a = session('a');
  const calls = [1, 2, 3, 4].map(callId => ({ ...a, name: 'write', callId, arguments: { callId } }));
  for (const call of calls.slice(0, 3)) await emit('tools/pre-execute', call, async () => {});
  const result = (i, isError) => emit('tools/result', calls[i], { isError });
  result(0, false);
  result(2, true);
  result(1, true);
  assert.match(await run(a, { action: 'check' }), /repeatFailure/);
  await step(a);
  result(1, true);
  await step(a);
  assert.equal(guard(calls[0]), undefined);
  await emit('tools/pre-execute', calls[3], async () => {});
  result(3, true);
  await step(a);
  assert.match(guard(calls[0]), /硬拦截/);
  assert.equal(guard({ name: 'write' }, session('b')), undefined);
});

test('paused and terminal handoffs never present historical steps as instructions', () => {
  for (const [status, label] of Object.entries({ paused: '已暂停', cancelled: '已取消', completed: '已完成' })) {
    const text = formatHandoff({ steps: [{ status: 'open', title: 'old step' }] }, {
      status, reason: 'token=PRIVATE', objective: 'demo', acceptance: [{ id: 'A1', status: 'pending' }],
    });
    assert.ok(text.includes(label));
    assert.doesNotMatch(text, /下一步|进行中|PRIVATE/);
  }
});
