import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apply } from '../lib/runtime.mjs';
import { appendLedger, recordLesson, scopeForCwd } from '../lib/state.mjs';

const steps = Array.from({ length: 48 }, (_, i) => ({
  id: String(i + 1), title: '检查数据字段、校验格式和预期行号，定位无效列名与不符合规范的空行，保留样本 ' + (i + 1),
}));

async function setup(t, config = {}, fail = false) {
  const dir = mkdtempSync(join(tmpdir(), 'evolve-context-'));
  const env = { EVOLVE_ROOT: dir, DSH_HOME: dir, DSH_PROFILE_DIR: dir, EVOLVE_PTC_ALLOW_RAW_DEFINE: '1' };
  const before = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]));
  const hooks = {};
  const dispose = [];
  let render, tool;
  t.after(() => {
    for (const fn of dispose.reverse()) fn?.();
    for (const [key, value] of Object.entries(before)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    rmSync(dir, { recursive: true, force: true });
  });
  Object.assign(process.env, env);
  await apply({
    on(name, handler) { hooks[name] = handler; },
    logger: { warn() {}, error() {} },
    effect(fn) { dispose.push(fn()); },
    tools: { register(value) {
      if (fail) throw new Error('测试注册失败'.repeat(50));
      tool = value;
    } },
    systemPrompt: { section(section) { render = section.text; } },
  }, config);
  const session = (id, project = 'source') => ({ agent: { session: { id, header: { cwd: join(dir, project) }, events: [] } } });
  return { hooks, render, tool, main: session('main'), peer: session('peer'), other: session('other', 'other') };
}

test('a long plan preserves progress, phase, reflection and ranked rules without leaking across sessions', async t => {
  const { render, tool, main, peer, other } = await setup(t, { injectionEvery: 5 });
  const lesson = '检查列名和编码';
  const topRule = '先读取首行';
  const scope = scopeForCwd(main.agent.session.header.cwd);
  recordLesson(scope, topRule, { win: true });
  await tool.execute({ action: 'plan', steps }, main);
  await tool.execute({ action: 'phase', text: '验证' }, main);
  await tool.execute({ action: 'note', step: '1', status: 'done', evidence: '首行测试通过' }, main);
  assert(!render(peer).includes(lesson));
  await tool.execute({ action: 'reflect', lesson }, main);
  const prompt = render(main);
  assert(prompt.length <= 1200);
  assert.match(prompt, /计划 1\/48/);
  assert.match(prompt, /阶段：验证/);
  assert.match(prompt, /最近教训：检查列名和编码/);
  assert.match(prompt, /规则（2）：\n  - 先读取首行/);
  const rows = prompt.split('\n').filter(line => line.startsWith('  ○'));
  assert(rows.length > 0);
  assert.deepEqual(rows, steps.slice(1, rows.length + 1).map(step => '  ○ ' + step.id + '. ' + step.title));
  assert(prompt.includes('另有 ' + (47 - rows.length) + ' 步未展开'));
  assert(render(peer).includes(lesson));
  assert.doesNotMatch(render(peer), /计划 1\/48|最近教训|阶段：验证/);
  assert(!render(other).includes(topRule));
  assert(!render(other).includes(lesson));
  assert.equal(render(main), prompt);
});

test('cached progress reflows on steering, even with registration, guard and correction warnings', async t => {
  const { render, hooks, main } = await setup(t, { injectionEvery: 10, hardBlockAfter: 2 }, true);
  const { id, header, events } = main.agent.session;
  appendLedger(id, { k: 'plan', steps });
  appendLedger(id, { k: 'phase', text: '整理'.repeat(100) });
  appendLedger(id, { k: 'reflect', lesson: '复盘'.repeat(100) });
  const scope = scopeForCwd(header.cwd);
  recordLesson(scope, '优先'.repeat(90), { win: true });
  for (let i = 0; i < 5; i++) recordLesson(scope, '次要'.repeat(90) + i);
  const initial = render(main);
  for (let i = 0; i < 3; i++) {
    events.push({ type: 'tool/call', data: { callId: i, name: 'write', args: { i } } });
    events.push({ type: 'tool/result', data: { message: { callId: i, isError: true, error: '示例错误'.repeat(80) } } });
    await hooks['agent/pre-step'](main, async () => {});
  }
  const incoming = { ...main, message: { source: { kind: 'user' } } };
  hooks['agent/inbox/inserted'](incoming);
  const limited = render(main);
  assert(limited.length <= 1200);
  for (const label of ['等待上限', '【用户新消息】', '【硬拦截】', '【工具注册失败】', '【纠错】', '计划 0/48',
    '  ○ 1. ' + steps[0].title, '步未展开', '阶段：整理', '最近教训：复盘', '  - 优先']) assert(limited.includes(label), label);
  hooks['agent/inbox/claimed'](incoming);
  assert(!render(main).includes('【用户新消息】'));
  assert(initial.length <= 1200);
  assert(!initial.includes('【硬拦截】'));
});

test('a short plan needs no omission notice and rulesInjection still controls shared rules', async t => {
  const { main, render, tool } = await setup(t, { rulesInjection: false });
  recordLesson(scopeForCwd(main.agent.session.header.cwd), '不应注入');
  const id = 'preserve-this-full-step-identifier-in-status';
  await tool.execute({ action: 'plan', steps: [{ ...steps[0], id }, steps[1]] }, main);
  assert((await tool.execute({ action: 'status' }, main)).includes(id));
  const prompt = render(main);
  assert.match(prompt, /计划 0\/2/);
  assert(prompt.includes(steps[1].title));
  assert.doesNotMatch(prompt, /步未展开|不应注入/);
});
