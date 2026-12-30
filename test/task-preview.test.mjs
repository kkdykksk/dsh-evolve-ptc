import test from 'node:test';
import assert from 'node:assert/strict';
import { cardDecisions } from '../deep/lib/cards/decisions.mjs';
import { mirrorRequest } from '../deep/lib/notify/mobile-mirror.mjs';
import { act, ledgerRuntime } from '../deep/lib/interaction/ledger.mjs';
import { LEDGER_EVENT, blankLedger, foldLedger, latestOf, parseLedger, records as cards } from '../deep/lib/interaction/ledger-state.mjs';
import { interventionRuntime } from '../deep/lib/interaction/intervention.mjs';
import { readAdjustInput, readConfirmInput, readConfirmAnswer } from '../deep/lib/tasks/task-bodies.mjs';
import { applyUpdate, blankBrief, sectionOfId } from '../deep/lib/tasks/task-brief.mjs';
import { apply as applyTasks } from '../deep/lib/tasks/task-context.mjs';
import { fileDraft } from '../deep/lib/tasks/task-draft.mjs';
import { applyRows, registerTaskHandlers } from '../deep/lib/tasks/task-handlers.mjs';
import { TASK_EVENT, blankTask, currentVersion, foldTask, openChecks, parseTask, readAssignment, records, taskStatus } from '../deep/lib/tasks/task-state.mjs';
import { TASK_GUIDANCE, checklist, stateText } from '../deep/lib/tasks/task-text.mjs';
import { taskRuntime, taskToolDefinition } from '../deep/lib/tasks/task-tool.mjs';
import { coordinateTask } from '../deep/lib/team/assignment.mjs';

const inferred = (section, text) => ({ section, text, inferred: true });
const scope = [inferred('goal', '检查导入器'), inferred('constraint', '保留原始数据'),
  inferred('acceptance', '说明失败行号'), inferred('context', '输入为 CSV')];
const preview = [inferred('step', '读取导入逻辑'), inferred('step', '复现失败样例'), inferred('deliverable', '一份 Markdown 诊断报告')];
const items = [...scope, ...preview];
const ids = rows => rows.map(row => row.id);
const stored = (state, data, seq = state.rev + 1) => foldTask(state, { seq, type: TASK_EVENT, data });
const checks = ['G1', 'A1'];
const verdicts = checks.map(id => ({ id, pass: true, evidence: 'checked ' + id }));

test('task schema, prompts and card readers agree on preview sections, IDs and limits', () => {
  const tool = taskToolDefinition();
  const { items, rows } = tool.parameters.properties;
  for (const field of [items, rows]) {
    const allowed = field.items.properties.section.enum;
    assert.deepEqual([...allowed].sort(), ['acceptance', 'constraint', 'context', 'deliverable', 'goal', 'step']);
    for (const invalid of ['question', 'steps', 'output', '']) assert(!allowed.includes(invalid));
  }
  for (const guidance of [TASK_GUIDANCE, tool.description]) {
    assert.match(guidance, /action=file.*2–6 step.*verb.*1–3 deliverable.*format/);
    assert.match(guidance, /inferred:true/);
    assert.match(guidance, /Only goal and acceptance.*previews.*action=adjust/);
  }
  const card = { title: '检查', draft: 1 };
  const rowsOf = items => readAdjustInput({ title: '调整', base: 1, rows: items });
  for (const [id, section] of [['S1', 'step'], ['D999', 'deliverable']]) {
    const value = { ...inferred(section, '预览文字'), id };
    assert.equal(sectionOfId(id), section);
    assert.deepEqual(readConfirmInput({ ...card, items: [value] }).card.items, [value]);
    assert.equal(rowsOf([{ op: 'add', section, after: value.text }]).card.rows[0].section, section);
    assert.equal(rowsOf([{ op: 'remove', id, before: value.text }]).card.rows[0].section, section);
  }
  assert.equal(sectionOfId('O1'), 'question');
  for (const [id, section] of [['G1', 'step'], ['D1', 'goal'], ['S1', 'steps'], ['X1', 'step'],
    ['O1', 'question'], ['S0', 'step'], ['S000', 'step'], ['D1000', 'deliverable']]) {
    assert(readConfirmInput({ ...card, items: [{ id, section, text: 'x' }] }).issues);
  }
  assert(rowsOf([{ op: 'add', section: 'output', after: 'x' }]).issues);
  assert(rowsOf([{ op: 'edit', id: 'S0', before: 'x', after: 'y' }]).issues);
  assert.equal(fileDraft(blankTask(), { items: [inferred('output', 'x'), inferred('step', ''), { section: 'deliverable', text: 'x' }] }).rejected.length, 3);
});

test('v1 drafts restore missing counters, preserve ID high-water marks and never sort steps lexically', () => {
  const legacy = { G: 4, C: 2, A: 2, K: 2 };
  const old = { items: fileDraft(blankTask(), { items: scope }).draft.items, next: legacy };
  const record = { v: 1, op: 'draft', draft: old, marks: {} };
  const restored = stored(blankTask(), record);
  assert.deepEqual(restored.draft.next, { ...legacy, S: 1, D: 1 });
  assert.equal(taskStatus(restored), 'pending');
  assert.doesNotMatch(stateText(restored), /Execution steps|Deliverables/);
  const snapshot = parseTask({ ...restored, draft: { ...restored.draft, next: legacy } });
  const added = fileDraft(snapshot, { items: [...preview, inferred('goal', '列出建议')] });
  assert.deepEqual(ids(added.draft.items), ['G1', 'C1', 'A1', 'K1', 'S1', 'S2', 'D1', 'G4']);
  assert.deepEqual(ids(applyUpdate({ ...blankBrief(), next: { ...legacy, O: 1 } }, { items: preview }, 1).brief.items), ['S1', 'S2', 'D1']);
  const stale = stored(restored, records.draft({ ...added.draft, next: { S: 1, D: 6 } }, []));
  assert.deepEqual(stale.draft.next, { G: 5, C: 2, A: 2, K: 2, S: 3, D: 6 });
  const more = Array.from({ length: 9 }, (_, index) => inferred('step', '检查 ' + (index + 3)));
  const next = fileDraft(stale, { items: [...more, preview[2]], remove: ['S1'] });
  const folded = stored(stale, records.draft(next.draft, []));
  assert.deepEqual(ids(folded.draft.items).slice(-3), ['S10', 'S11', 'D6']);
  assert.match(stateText(folded), /Execution steps \(preview\)[\s\S]*S2 [\s\S]*S9 [\s\S]*S10 [\s\S]*Deliverables \(preview\)[\s\S]*D6 /);
  const confirmed = stored(folded, records.confirm(folded.draft.items, 'new'));
  assert.deepEqual(ids(openChecks(confirmed)), ['G1', 'A1', 'G4']);
  assert.equal(confirmed.versions[0].items.find(row => row.id === 'S2').inferred, true);
  assert.deepEqual(ids(applyRows(currentVersion(confirmed).items, [
    { op: 'add', section: 'step', after: '提交' }, { op: 'add', section: 'deliverable', after: '补丁' },
  ])).slice(-2), ['S12', 'D7']);
});

// In-memory RC conversation. Exercise the actual pre-execute handlers, tool,
// ledger command and both projections in event order, without a DSH profile.
async function conversation(t, { delegated = false } = {}) {
  const gates = [];
  await applyTasks({ get() {}, effect() {}, plugin: () => ({ await: async () => {} }),
    on(name, fn) { if (name === 'tools/pre-execute') gates.push(fn); } });
  const session = { id: 'test', header: { agentPreset: 'evolve-ptc', ...(delegated ? { origin: 'subagent' } : {}) } };
  const agent = { id: 'agent', session, steer() {} };
  const log = [];
  let task = { ...blankTask(), delegated }, ledger = blankLedger();
  const event = (type, data) => {
    const row = { type, seq: log.length + 1, data };
    log.push(row);
    task = foldTask(task, row);
    ledger = foldLedger(ledger, row);
  };
  const store = {
    enabled: () => true, read: () => ledger,
    async append(_, data) { event(LEDGER_EVENT, data); },
    async post(_, id, body, extra) {
      event(LEDGER_EVENT, cards.show(ledger, id, body, extra));
      return { state: ledger, version: latestOf(ledger, id) };
    },
  };
  const ctx = { get: key => key === 'agents' ? new Map([[session.id, agent]]) : undefined, logger: { warn() {} } };
  const prior = { store: ledgerRuntime.store, api: taskRuntime.api, report: interventionRuntime.report };
  const off = registerTaskHandlers();
  t.after(() => {
    off();
    taskRuntime.api = prior.api;
    ledgerRuntime.store = prior.store;
    interventionRuntime.report = prior.report;
  });
  ledgerRuntime.store = store;
  taskRuntime.api = { ctx, enabled: () => true, read: () => task, async append(_, data) { event(TASK_EVENT, data); } };
  const tool = taskToolDefinition();
  return {
    session, ctx, log, event, state: () => task, ledger: () => ledger, version: id => latestOf(ledger, id),
    say(text, source = { kind: 'user', rpcId: 'chat' }) { event('user/message', { role: 'user', source, content: [{ type: 'text', text }] }); },
    gate: (name, args = {}) => gates.reduceRight((next, fn) => () => fn({ agent, name, arguments: args }, next), () => ({ kind: 'allow' }))().kind,
    call: args => tool.execute(args, { agent, rootCallId: 'test' }),
    answer: (id, answers) => act(ctx, { agent, rawInput: JSON.stringify({ id, rev: latestOf(ledger, id).rev,
      action: 'answer', sessionId: session.id, via: 'chat', answers }) }, store),
  };
}

function checkLabels(ledger, expected) {
  for (const [lang, labels] of [['zh', ['执行步骤', '交付物']], ['en', ['Execution steps', 'Deliverables']]]) {
    const [decision] = cardDecisions(ledger, lang);
    const text = decision.blocks[0].text;
    assert(text.length <= 900);
    const detail = mirrorRequest(decision, lang).questions[0].detail;
    for (const label of [...labels, ...expected]) {
      assert(text.includes(label), label + ' missing from ' + text);
      assert(detail.includes(label), label + ' missing from mobile question');
    }
  }
}

test('file → propose → confirm → keep → partial adjustment preserves gates and only G/A require evidence', async t => {
  const c = await conversation(t);
  c.say('检查导入器');
  const filed = await c.call({ action: 'file', items: [{ section: 'goal', text: '检查导入器', quote: '检查导入器' }, ...items.slice(1)] });
  assert.equal(filed.rejected, undefined);
  assert.match(filed.changes, /\+S1 \+S2 \+D1/);
  assert.match(filed.next, /^Post this draft/);
  assert.equal(c.gate('read'), 'allow');
  for (const name of ['write', 'bash', 'apply_patch', 'evolve_task']) assert.equal(c.gate(name), 'deny');
  assert.equal(c.gate('task', { action: 'assign' }), 'deny');
  const proposal = await c.call({ action: 'propose' });
  const card = c.version(proposal.card);
  assert.equal(card.mode, 'new');
  assert.deepEqual(ids(card.items), ['G1', 'C1', 'A1', 'K1', 'S1', 'S2', 'D1']);
  assert.deepEqual(readConfirmAnswer(card, { decision: 'revise', notes: { S1: '先复现', D1: '加行号' } }).answer.notes,
    { S1: '先复现', D1: '加行号' });
  checkLabels(parseLedger(JSON.parse(JSON.stringify(c.ledger()))), preview.map(row => row.text));
  assert.equal(taskStatus(c.state()), 'pending');
  assert.equal(c.gate('bash'), 'deny');
  for (const action of ['progress', 'complete']) await assert.rejects(c.call({ action }), /Confirm/);
  assert.equal((await c.answer(card.id, { decision: 'confirm' })).kind, 'success');
  assert.equal(taskStatus(c.state()), 'confirmed');
  assert.equal(c.gate('bash'), 'allow');
  assert.equal(currentVersion(c.state()).items[0].from, 'm1');
  assert.match(stateText(c.state()), /读取导入逻辑[\s\S]*复现失败样例[\s\S]*Markdown 诊断报告[\s\S]*Open: G1 A1/);
  assert.deepEqual((await c.call({ action: 'progress', done: [{ id: 'G1', evidence: '运行导入测试' }] })).open, ['A1']);
  c.say('继续');
  assert.equal(taskStatus(c.state()), 'was-confirmed');
  assert.equal(c.gate('write'), 'deny');
  const kept = await c.call({ action: 'keep' });
  assert.equal(c.version(kept.card).mode, 'keep');
  checkLabels(c.ledger(), ['S1', 'D1']);
  assert.equal((await c.answer(kept.card, { decision: 'confirm' })).kind, 'success');
  const change = await c.call({ action: 'adjust', rows: [
    { op: 'edit', id: 'S1', text: '先读取配置' }, { op: 'remove', id: 'D1' },
    { op: 'add', section: 'deliverable', text: '一张 CSV 结果表' }, { op: 'add', section: 'step', text: '生成结果表' },
  ] });
  const diff = c.version(change.card);
  assert.deepEqual(diff.rows.map(row => row.section), ['step', 'deliverable', 'deliverable', 'step']);
  checkLabels(c.ledger(), ['读取导入逻辑 → 先读取配置', 'Markdown 诊断报告', 'CSV 结果表', '生成结果表']);
  assert.equal(currentVersion(c.state()).v, 2);
  await assert.rejects(c.call({ action: 'complete', verdicts }), /waits/);
  assert.equal((await c.answer(diff.id, { decision: 'apply', skip: ['r2'] })).kind, 'success');
  const now = currentVersion(c.state());
  assert.equal(now.v, 3);
  assert.deepEqual(ids(now.items).slice(-5), ['S1', 'S2', 'D1', 'D2', 'S3']);
  assert.match(stateText(c.state()), /先读取配置[\s\S]*复现失败样例[\s\S]*生成结果表[\s\S]*Markdown[\s\S]*CSV 结果表/);
  assert.deepEqual(ids((await c.call({ action: 'read' })).items), ids(now.items));
  const list = (await c.call({ action: 'complete' })).checklist;
  assert.deepEqual(ids(list), checks);
  assert.equal(list[0].marked, '运行导入测试');
  const beforeInvalid = c.log.length;
  const failedReview = { id: 'A1', pass: false, evidence: 'second reviewer found a regression' };
  for (const review of [[failedReview, ...verdicts], [...verdicts, failedReview], [...verdicts, verdicts[1]]]) {
    await assert.rejects(c.call({ action: 'complete', verdicts: review }), /Duplicate verdict for A1/);
  }
  await assert.rejects(c.call({ action: 'complete', verdicts: [...verdicts, { id: 'A99', pass: false }] }), /Unknown task item A99/);
  assert.equal(c.log.length, beforeInvalid, 'invalid reviews never record progress or close the task');
  await assert.rejects(c.call({ action: 'complete', verdicts: [verdicts[0]] }), /missing A1/);
  await assert.rejects(c.call({ action: 'complete', verdicts: [verdicts[0], { id: 'A1', pass: false }] }), /A1 did not pass/);
  await assert.rejects(c.call({ action: 'complete', verdicts: [verdicts[0], { id: 'A1', pass: true }] }), /evidence for A1/);
  const closed = await c.call({ action: 'complete', verdicts: [...verdicts, { id: 'S1', pass: false }, { id: 'D1', pass: false }] });
  assert.equal(closed.status, 'done');
  assert.equal(c.gate('bash'), 'deny');
  assert.deepEqual(ids(c.log.findLast(row => row.data.op === 'progress').data.done), checks);
  assert.equal(taskStatus(c.log.reduce(foldTask, blankTask())), 'done');
  assert.deepEqual(c.log.reduce(foldLedger, blankLedger()), c.ledger());
});

test('previews cannot clear a host refusal, even on a retry or after removing every preview', async t => {
  const c = await conversation(t);
  const first = await c.call({ action: 'file', items: scope, requiresHostShutdown: true });
  assert.equal((await c.answer(first.card, { decision: 'confirm' })).kind, 'error');
  assert.equal((await c.answer(first.card, { decision: 'revise', note: '只准备更新包' })).kind, 'success');
  for (const delta of [{ items: preview }, { items: [{ ...preview[0], id: 'S1', text: '准备更新' }] }, { remove: ['S1', 'S2', 'D1'] }]) {
    await c.call({ action: 'file', ...delta });
    assert.equal(c.state().draft.requiresHostShutdown, true);
    assert.equal(c.gate('write'), 'deny');
  }
  const retry = await c.call({ action: 'propose' });
  assert.equal(c.version(retry.card).requiresHostShutdown, true);
  assert.deepEqual(cardDecisions(c.ledger(), 'zh')[0].buttons.map(button => button.id), ['revise']);
  assert.equal(currentVersion(c.state()), undefined);
});

test('stored four-section draft and pending card still confirm, adjust and close without previews', async t => {
  const c = await conversation(t);
  const old = scope.map((item, index) => ({ ...item, id: ['G1', 'C1', 'A1', 'K1'][index] }));
  c.event(TASK_EVENT, { v: 1, op: 'draft', draft: { items: old, next: { G: 2, C: 2, A: 2, K: 2 } }, marks: {} });
  c.event(LEDGER_EVENT, { v: 2, op: 'show', id: 'old', rev: 1, turn: 0, body: {
    kind: 'task-confirm', mode: 'new', title: '旧任务', draft: 1, items: old,
  } });
  assert.deepEqual(c.version('old').items, old);
  assert.equal((await c.answer('old', { decision: 'confirm' })).kind, 'success');
  const updated = await c.call({ action: 'adjust', rows: [{ op: 'edit', id: 'K1', text: '输入为 TSV' }] });
  assert.equal((await c.answer(updated.card, { decision: 'apply' })).kind, 'success');
  assert.equal(currentVersion(c.state()).items.at(-1).text, '输入为 TSV');
  assert.deepEqual(ids(checklist(c.state())), checks);
  assert.equal((await c.call({ action: 'complete', verdicts })).status, 'done');
  const filed = await c.call({ action: 'file', items: scope });
  assert.match(filed.next, /2–6 ordered steps.*1–3 deliverables/);
  assert.equal(c.version((await c.call({ action: 'propose' })).card).items.length, 4);
});

test('assignment round-trip and direct report continue S/D counters without adding verdicts', async t => {
  const c = await conversation(t, { delegated: true });
  const { prompt } = await c.call({ action: 'assign', title: '导入器', items });
  assert.deepEqual(ids(readAssignment(prompt)), ['G1', 'C1', 'A1', 'K1', 'S1', 'S2', 'D1']);
  assert.deepEqual(ids(readAssignment(prompt + '\n- S3 goal: bad\n- D3 wrong: bad\n- O1 question: bad')), ids(readAssignment(prompt)));
  await assert.rejects(c.call({ action: 'assign', title: '任务', items: preview }), /at least one goal/);
  await assert.rejects(c.call({ action: 'assign', title: '任务', items: [scope[0], inferred('steps', 'x')] }), /section/);
  c.say(prompt, { kind: 'agent-message' });
  assert.equal(taskStatus(c.state()), 'confirmed');
  const reports = [];
  interventionRuntime.report = async (_, value) => { reports.push(value); return { ok: true }; };
  const changes = [{ section: 'step', text: '检查空行' }, { section: 'deliverable', text: '示例 CSV 文件' }];
  const result = await c.call({ action: 'report', title: '增补', items: changes });
  assert.deepEqual(reports[0].items, changes);
  assert.equal(result.card, 'v2');
  assert.deepEqual(ids(currentVersion(c.state()).items).slice(-2), ['S3', 'D2']);
  assert.deepEqual(ids(checklist(c.state())), checks);
  assert.equal((await c.call({ action: 'complete', verdicts })).status, 'done');
});

test('leader proposals include previews and long native notices reserve room for both labels', async t => {
  const c = await conversation(t);
  const long = [...scope.map(item => ({ ...item, text: item.text.repeat(70) })), ...preview];
  const proposed = await coordinateTask(c.ctx, c.session, { id: 'lead' }, { op: 'task.propose', taskRev: 0, items: long },
    { task: { enabled: true, rev: 0 }, execution: { state: 'ready' } }, { leaderRev: 1 });
  assert.equal(c.version(proposed.card).coordinator, 'lead');
  assert.equal(c.gate('bash'), 'deny');
  checkLabels(c.ledger(), [preview[0].text, preview[2].text]);
});
