import assert from 'node:assert/strict';
import test from 'node:test';
import { cardsView, composeView, projectView, sleepView, skillsView, taskStatusOf, taskView } from '../lib/views.js';
import { taskMarkdown, statusMarkdown } from '../lib/panels.js';
import { adjustAnswer, adjustCardOf } from '../lib/scene-change.js';
import { createDialogs } from '../lib/dialogs.js';

const items = [
  { id: 'G1', section: 'goal', text: '跑一遍导入器冒烟测试', quote: '把导入器的冒烟测试跑一遍' },
  { id: 'C1', section: 'constraint', text: '只用 fixtures 目录' },
  { id: 'A1', section: 'acceptance', text: '报告行数和退出码', inferred: true },
];
const confirmed = { v: 1, versions: [{ v: 1, items, seq: 5, via: 'new' }], progress: { G1: { at: 6 } }, messages: [], rounds: 2, paused: false, tasks: [] };

test('the task view reads the card in force, its state and its checks the way the plugin does', () => {
  const view = taskView(confirmed, 's1');
  assert.equal(view.status, 'confirmed');
  assert.equal(view.label, '被确认');
  assert.equal(view.title, '跑一遍导入器冒烟测试');
  assert.equal(view.version, 1);
  assert.deepEqual(view.checks, { done: 1, total: 2, open: ['A1'] });
  assert.deepEqual(view.groups.map(group => group.section), ['goal', 'constraint', 'acceptance']);
  assert.equal(view.items.find(item => item.id === 'A1').inferred, true);
  assert.equal(taskStatusOf({ ...confirmed, demoted: 9 }), 'was-confirmed');
  assert.equal(taskStatusOf({ ...confirmed, draft: { items } }), 'pending');
  const draft = taskView({ ...confirmed, versions: [], draft: { items } }, 's1');
  assert.equal(draft.draft, true);
  assert.equal(draft.checks.done, 0, 'a draft has no progress');
  const closed = taskView({ ...confirmed, closed: { status: 'done', title: '导入器', summary: '1204 行', seq: 9 } }, 's1');
  assert.equal(closed.status, 'done');
  assert.equal(closed.closed.summary, '1204 行');
  assert.equal(taskView(undefined, 's1').available, false);
  assert.equal(taskStatusOf(undefined), 'none');
});

test('the card view lists the waiting cards oldest first, and keeps a question for the parent out of the dialogs', () => {
  const state = { versions: [
    { id: 'd1', rev: 1, kind: 'card', phase: 'open', title: '结果', posted: 1 },
    { id: 'q1', rev: 2, kind: 'question', phase: 'open', title: '用哪个？', to: 'parent', questions: [{ id: 'a', prompt: '用哪个？', options: [{ value: 'x', label: 'X' }] }], posted: 2 },
    { id: 't1', rev: 3, kind: 'task-confirm', phase: 'open', title: '导入器', items, mode: 'new', posted: 3 },
    { id: 'c1', rev: 4, kind: 'card', phase: 'open', title: '应用？', actions: [{ id: 'go', label: '开始' }], posted: 4 },
    { id: 'q2', rev: 5, kind: 'question', phase: 'open', questions: [{}], posted: 5 },
    { id: 'q2', rev: 6, kind: 'question', phase: 'answered', posted: 6, result: { answers: {} } },
  ] };
  const view = cardsView(state);
  assert.deepEqual(view.waiting.map(card => card.id), ['q1', 't1', 'c1'], 'a display card never waits; an answered version closes its card');
  assert.equal(view.latest.id, 't1', 'the parent answers its own question');
  assert.equal(view.latest.items.length, 3);
  assert.equal(view.all.find(card => card.id === 'q2').rev, 6);
  const fork = cardsView({ ...state, delegated: true, own: 3 });
  assert.deepEqual(fork.waiting.map(card => card.id), ['t1', 'c1'], 'a fork\'s inherited cards belong to its parent');
  assert.equal(cardsView(undefined).available, false);
});

test('the project view keeps this session proposals and reports stale ones', () => {
  const state = { path: 'D:\\p\\PROJECT-CARDS.md', exists: true, cards: [{ id: 'c1', kind: 'setting', title: '技术栈', items: ['a', 'b'] }],
    proposals: [
      { id: 'P1', card: 'c1', title: '运行时', session: 's1', review: { options: [{ value: 'v1', label: 'A' }] } },
      { id: 'P2', card: 'c1', title: '外来的', session: 'other' },
    ] };
  const view = projectView(state, 's1');
  assert.equal(view.cards[0].count, 2);
  assert.deepEqual(view.proposals.map(p => p.id), ['P1']);
  assert.deepEqual(view.pending.options.map(o => o.value), ['v1']);
  assert.equal(projectView(undefined, 's1').available, false);
});

test('sleep, skills, the composed waiting count and the panels', () => {
  assert.deepEqual(sleepView({ on: true, phase: 'running', rounds: 40, runs: 1 }), { available: true, on: true, phase: 'running', rounds: 40, runs: 1, ended: '' });
  assert.deepEqual(skillsView({ phase: 'deciding', skills: [{ name: 'a' }, { name: 'b', decision: 'keep' }] }).skills.map(s => s.decision), ['', 'keep']);
  const view = composeView({
    deepPtcTask: confirmed,
    deepPtcProject: { path: 'p', exists: true, cards: [], proposals: [{ id: 'P1', card: 'c1', title: 'T', session: '' }] },
    deepPtcCards: { versions: [{ id: 'q1', rev: 1, kind: 'question', phase: 'open', questions: [{}], posted: 1 },
      { id: 'q2', rev: 2, kind: 'question', phase: 'open', to: 'parent', questions: [{}], posted: 2 }] },
    deepPtcSleep: { on: true, phase: 'running', rounds: 40 },
  }, 's1');
  assert.equal(view.waiting, 2);
  assert.equal(view.forParent, 1);
  const panel = taskMarkdown(view);
  assert.match(panel, /被确认 · v1 · 验收 1\/2/u);
  assert.match(panel, /✓ \*\*G1\*\*/u);
  assert.match(panel, /问主代理 · /u);
  assert.match(statusMarkdown(view), /运行中 · 最多 40 轮[\s\S]*1 个问题在等主代理回答/u);
  assert.match(taskMarkdown(composeView({}, 's1')), /没有任务卡/u);
});

test('the adjustment scene answers with the rows left unticked as skip', () => {
  const card = adjustCardOf({ cards: { waiting: [{ kind: 'task-adjust', toParent: false, rows: [{ key: 'r1' }, { key: 'r2' }] }] } });
  assert.deepEqual(adjustAnswer(card, new Set(['r1', 'r2'])), { decision: 'apply' });
  assert.deepEqual(adjustAnswer(card, new Set(['r2'])), { decision: 'apply', skip: ['r1'] });
  assert.equal(adjustAnswer(card, new Set()), undefined, 'keep at least one row, or reject');
});

// The dialogs over a scripted dialog service: every kind answers through the one card command.
function dialogHarness(view, script) {
  const actions = [];
  const service = {
    select: async ({ options }) => { const next = script.shift(); return typeof next === 'function' ? next(options) : next; },
    input: async () => script.shift(),
    confirm: async () => script.shift(),
  };
  const runtime = { active: 's1', view, receipt() {}, toast() {}, openScene: () => false, sceneOpen: false,
    action: async (command, payload) => { actions.push([command, payload]); } };
  const dialogs = createDialogs({ get: name => name === 'tuiDialogs' ? service : undefined }, { dialogs: true }, runtime);
  return { dialogs, actions };
}

const waitingView = card => ({ cards: { latest: card, waiting: [card] }, project: {} });

test('a question card is answered in the ledger format, with "其他" as free text', async () => {
  const card = { id: 'q1', rev: 3, kind: 'question', questions: [
    { id: 'dir', prompt: '哪个目录？', options: [{ value: 'small', label: '小' }, { value: 'full', label: '全' }], recommended: 'small' },
    { id: 'why', prompt: '原因？', type: 'text' },
    { id: 'more', prompt: '还有？', options: [{ value: 'a', label: 'A' }] }], actions: [], choices: [], fields: [], items: [], rows: [] };
  const { dialogs, actions } = dialogHarness(waitingView(card), [
    options => { assert.match(options[0].label, /推荐/u); return 'v:full'; }, '边界情况多', 'other', '都要']);
  await dialogs.pump();
  assert.deepEqual(actions, [['deep-ptc-card-act', { id: 'q1', rev: 3, sessionId: 's1', via: 'tui', action: 'answer',
    answers: { dir: 'full', why: '边界情况多', more: { custom: '都要' } } }]]);
});

test('task confirmation, adjustment and the deep sleep card each answer with their own decision', async () => {
  const base = { rev: 1, questions: [], actions: [], choices: [], fields: [], items, rows: [] };
  let h = dialogHarness(waitingView({ ...base, id: 't1', kind: 'task-confirm', mode: 'new', title: '导入器' }), ['confirm']);
  await h.dialogs.pump();
  assert.deepEqual(h.actions[0][1].answers, { decision: 'confirm' });
  h = dialogHarness(waitingView({ ...base, id: 't1', kind: 'task-confirm', requiresHostShutdown: true }), ['只准备更新包']);
  await h.dialogs.pump();
  assert.deepEqual(h.actions[0][1].answers, { decision: 'revise', note: '只准备更新包' });
  h = dialogHarness(waitingView({ ...base, id: 't1', kind: 'task-confirm', mode: 'new', title: '导入器' }), ['revise', '还要检查日志']);
  await h.dialogs.pump();
  assert.deepEqual(h.actions[0][1].answers, { decision: 'revise', note: '还要检查日志' });
  h = dialogHarness(waitingView({ ...base, id: 't1', kind: 'task-confirm', mode: 'new', title: '导入器' }), [undefined]);
  await h.dialogs.pump();
  assert.equal(h.actions.length, 0, 'closing the dialog decides nothing');

  const adjust = { ...base, id: 'a1', kind: 'task-adjust', title: '调整', reason: '目录搬了', rows: [{ key: 'r1', op: 'edit', id: 'C1', before: 'x', after: 'y' }, { key: 'r2', op: 'add', section: 'acceptance', after: 'z' }] };
  h = dialogHarness(waitingView(adjust), ['apply']);
  await h.dialogs.pump();
  assert.deepEqual(h.actions[0][1].answers, { decision: 'apply' });
  h = dialogHarness(waitingView(adjust), ['reject', '']);
  await h.dialogs.pump();
  assert.deepEqual(h.actions[0][1].answers, { decision: 'reject' });

  h = dialogHarness(waitingView({ ...base, id: 's1', kind: 'sleep-confirm', title: '深睡', rounds: 64, rows: [{ label: '任务', value: '导入器' }] }),
    [options => { assert.equal(options[0].id, 'start'); return 'start'; }]);
  await h.dialogs.pump();
  assert.deepEqual(h.actions[0][1].answers, { decision: 'start' });
});

test('a card with buttons acts through the same command', async () => {
  const card = { id: 'c1', rev: 2, kind: 'card', questions: [], items: [], rows: [], fields: [],
    choices: [{ name: 'mode', label: '模式', options: [{ value: 'fast', label: '快' }] }], actions: [{ id: 'go', label: '开始' }] };
  const { dialogs, actions } = dialogHarness(waitingView(card), ['fast']);
  await dialogs.pump();
  assert.deepEqual(actions[0][1], { id: 'c1', rev: 2, sessionId: 's1', via: 'tui', action: 'act', key: 'go', values: { mode: 'fast' } });
});
