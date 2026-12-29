// Run against the staged standalone distribution, not the locked reference TUI.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createDialogs } from '../dist/tui/tui/lib/dialogs.js';
import { taskMarkdown } from '../dist/tui/tui/lib/panels.js';
import { taskView, cardsView } from '../dist/tui/tui/lib/views.js';
import { readAdjustInput } from '../dist/tui/deep/lib/tasks/task-bodies.mjs';

const items = [
  { id: 'G1', section: 'goal', text: '检查导入' },
  { id: 'A1', section: 'acceptance', text: '报告行号' },
  ...Array.from({ length: 6 }, (_, i) => ({ id: 'C' + (i + 1), section: 'constraint', text: '保留文件 ' + i })),
  { id: 'S1', section: 'step', text: '检查编码' },
  { id: 'S2', section: 'step', text: '检查表头' },
  { id: 'D1', section: 'deliverable', text: 'Markdown 报告' },
];

test('terminal panel preserves step order and only counts goal and acceptance', () => {
  const task = taskView({ draft: { items }, versions: [] });
  assert.deepEqual(task.checks.open, ['G1', 'A1']);
  assert.match(taskMarkdown({ task }), /执行步骤（预览）[\s\S]*检查编码[\s\S]*检查表头[\s\S]*交付物（预览）[\s\S]*Markdown 报告/);
});

test('terminal confirm and adjust menus keep both previews visible and inspection never submits a decision', async () => {
  const diff = readAdjustInput({ base: 1, title: '修改导入检查', rows: [
    { op: 'edit', id: 'G1', before: '检查导入', after: '检查导出' },
    { op: 'edit', id: 'S2', before: '检查表头', after: '对照列名' },
    { op: 'add', section: 'deliverable', after: '示例数据' },
  ] }).card;
  for (const card of [{ kind: 'task-confirm', title: '检查'.repeat(40), items }, diff]) {
    const calls = [], actions = [];
    const service = { async select(options) { calls.push(options); return ['details', 'line-0', undefined][calls.length - 1]; } };
    const cards = cardsView({ versions: [{ ...card, rev: 1, id: 'test', phase: 'open', posted: 2 }] });
    const runtime = { active: 's1', view: { cards }, receipt() {}, toast: assert.fail, action: (_, args) => actions.push(args) };
    await createDialogs({ get: () => service }, {}, runtime).pump();
    assert.equal(calls.length, 3);
    assert.match(calls[0].title, /执行步骤.*交付物/);
    assert.equal(calls[1].options.length, (card.rows ?? items).length);
    assert.match(calls[1].options.map(row => row.label).join('\n'), card === diff ? /检查表头 → 对照列名/ : /S2 执行步骤 检查表头/);
    assert.deepEqual(actions, []);
  }
});
