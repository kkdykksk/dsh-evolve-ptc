// The task adjustment card as a full-screen scene: the web client draws its rows old beside new with
// checkboxes, and the terminal needs a keyboard surface for the same rows, so the plugin opens its own
// scene from the panel key, the command or the dialog.
//
// The scene never writes the task card itself; it answers the card through the one card command with
// the rows the user left unticked as `skip`, exactly as the web card does. Closing it decides nothing:
// the card keeps waiting.

const cut = (text, max) => {
  const flat = String(text ?? '').replace(/\s+/gu, ' ').trim();
  return flat.length > max ? flat.slice(0, max - 1) + '…' : flat;
};
const SECTION = { goal: '目标', constraint: '约束', acceptance: '验收', context: '背景' };
const OP = { edit: '~', remove: '−', add: '+', drop: '×' };

/** The waiting adjustment card the scene works on. */
export const adjustCardOf = view => view?.cards?.waiting?.find(card => card.kind === 'task-adjust' && !card.toParent);

/** The answer for the rows left ticked: every unticked row is skipped. */
export function adjustAnswer(card, ticked) {
  const skip = card.rows.filter(row => !ticked.has(row.key)).map(row => row.key);
  if (skip.length === card.rows.length) return undefined;
  return { decision: 'apply', ...skip.length ? { skip } : {} };
}

export function createChangeScene(ctx, config, runtime) {
  let scenes;
  try { scenes = ctx.get('tuiScenes', false); } catch { scenes = undefined; }
  if (scenes === undefined || typeof scenes.register !== 'function') {
    try { ctx.logger?.warn?.('Deep PTC TUI: tuiScenes is not available; the adjustment card falls back to the dialog'); } catch { /* no logger */ }
    return { dispose() {} };
  }
  const component = function ChangeScene(props) {
    const { React, ui, close } = props;
    const store = React.useSyncExternalStore(runtime.subscribe, runtime.snapshot, runtime.snapshot);
    const card = adjustCardOf(store.view);
    const rows = card?.rows ?? [];
    const [cursor, setCursor] = React.useState(0);
    const [ticked, setTicked] = React.useState(() => new Set(rows.map(row => row.key)));
    React.useEffect(() => { runtime.setSceneOpen(true); return () => { runtime.setSceneOpen(false); }; }, []);
    const send = async answers => {
      await runtime.action('deep-ptc-card-act', { id: card.id, rev: card.rev, ...(runtime.active ? { sessionId: runtime.active } : {}), via: 'tui', action: 'answer', answers });
      close();
    };
    ui.useInput((input, key) => {
      if (key.escape || input === 'q') { runtime.hooks.dismissChange?.(); close(); return; }
      if (!card) return;
      if (key.return) {
        const answers = adjustAnswer(card, ticked);
        if (answers === undefined) { runtime.toast('Deep PTC：至少保留一行，或按 x 不采用'); return; }
        void send(answers);
        return;
      }
      if (input === 'x') { void send({ decision: 'reject' }); return; }
      if (key.upArrow) { setCursor(index => Math.max(0, index - 1)); return; }
      if (key.downArrow) { setCursor(index => Math.min(Math.max(0, rows.length - 1), index + 1)); return; }
      if (input === ' ' && rows[cursor]) {
        const keyOf = rows[cursor].key;
        setTicked(previous => { const next = new Set(previous); if (next.has(keyOf)) next.delete(keyOf); else next.add(keyOf); return next; });
      }
    });
    if (!card) {
      return React.createElement(ui.Box, { flexDirection: 'column', padding: 1 },
        React.createElement(ui.Text, { bold: true }, 'Deep PTC · 调整任务卡'),
        React.createElement(ui.Text, null, '没有等待处理的调整卡（可能已经在别处处理）。'),
        React.createElement(ui.Text, { dimColor: true }, 'Esc 返回'));
    }
    const body = rows.map((row, index) => {
      const box = ticked.has(row.key) ? '[x]' : '[ ]';
      const section = SECTION[row.section] ?? '';
      const prefix = index === cursor ? '› ' : '  ';
      const change = row.op === 'drop' ? '放弃整个任务' : row.op === 'add' ? '新增' + section + '：' + cut(row.after, 60)
        : row.op === 'remove' ? '删除：' + cut(row.before, 60) : cut(row.before, 40) + ' → ' + cut(row.after, 40);
      return React.createElement(ui.Text, { key: row.key, color: index === cursor ? 'cyan' : undefined },
        prefix + box + ' ' + (OP[row.op] ?? '·') + ' ' + (row.id ?? '') + ' ' + change);
    });
    const reasons = rows.filter(row => row.because).map(row => '· ' + (row.id ?? row.key) + '：' + cut(row.because, 80));
    return React.createElement(ui.Box, { flexDirection: 'column', padding: 1 },
      React.createElement(ui.Text, { bold: true }, 'Deep PTC · ' + (card.blocked ? '有条目无法完成' : '调整任务卡') + ' · ' + cut(card.title, 60)),
      React.createElement(ui.Text, null, card.reason || '按下面的更改更新任务卡吗？'),
      React.createElement(ui.Text, { dimColor: true }, '空格勾选/取消 · ↑↓ 移动 · 回车应用勾选的行 · x 不采用 · Esc 关闭（卡片继续等待）'),
      React.createElement(ui.Box, { flexDirection: 'column', marginTop: 1 }, ...body),
      ...(reasons.length > 0 ? [React.createElement(ui.Text, { dimColor: true, key: 'why', marginTop: 1 }, '原因：'),
        ...reasons.map((line, index) => React.createElement(ui.Text, { key: 'why-' + index, dimColor: true }, line))] : []));
  };
  let dispose;
  try {
    dispose = scenes.register({ id: 'deep-ptc-change', title: 'Deep PTC 调整卡', component });
  } catch (error) {
    try { ctx.logger?.warn?.('Deep PTC TUI: the adjustment scene was refused (%s)', error?.message ?? error); } catch { /* no logger */ }
    dispose = undefined;
  }
  return { dispose() { try { dispose?.(); } catch { /* already gone */ } } };
}
