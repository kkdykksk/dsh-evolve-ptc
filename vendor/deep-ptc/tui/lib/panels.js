// The terminal side panel: four panels over the shared view store.
//
// Panels are display surfaces with a focused key handler (the host delivers onKey only while the
// panel has focus). Every line is built from the projection view; the components never read
// projections or commands themselves.

import { SECTION_LABEL } from './views.js';

const PANEL_ICON = { task: '◆', project: '▤', skills: '✦', status: '●' };
const PANEL_TITLE = { task: 'Deep PTC', project: '项目卡', skills: '技能', status: 'PTC 状态' };
const SECTION_ORDER = ['goal', 'constraint', 'acceptance', 'context'];
const KIND_LABEL = { question: '提问', 'task-ask': '任务提问', 'task-confirm': '任务确认', 'task-adjust': '任务调整', 'sleep-confirm': '深睡确认', card: '卡片' };

const truncate = (text, max) => text.length > max ? text.slice(0, max - 1) + '…' : text;
const oneLine = text => String(text ?? '').replace(/\s+/gu, ' ').trim();

/** The line budget for one panel body (the PanelBar takes the last row). */
function fit(text, height) {
  const lines = String(text).split('\n');
  const budget = Math.max(1, height - 1);
  if (lines.length <= budget) return text;
  return [...lines.slice(0, Math.max(1, budget - 1)), '…（终端太矮，放大侧栏或按 Ctrl+B 全屏）'].join('\n');
}

/** The cards that wait, as the web waiting dock lists them. */
function waitingLines(view) {
  const waiting = view?.cards?.waiting ?? [];
  if (waiting.length === 0) return [];
  const lines = ['', '### 等待中'];
  for (const card of waiting) {
    lines.push('- ' + (card.toParent ? '问主代理' : KIND_LABEL[card.kind] ?? '卡片') + ' · ' + truncate(oneLine(card.title), 60));
  }
  if (waiting.some(card => !card.toParent)) lines.push('按 **a** 逐张处理' + (waiting.some(card => card.kind === 'task-adjust') ? '，**c** 逐条选择调整' : ''));
  return lines;
}

export function taskMarkdown(view) {
  const task = view?.task;
  if (!task || !task.available || task.status === 'none') {
    return ['**Deep PTC**', '', '没有任务卡。', '', '在 Deep PTC 会话里发一条任务，模型会先提问、整理任务卡，你确认后才开始改动。', ...waitingLines(view)].join('\n');
  }
  const lines = ['**' + (task.title || '本次任务') + '**'];
  lines.push(task.label + (task.version ? ' · v' + task.version : '') + (task.delegated ? ' · 主代理分配' : '')
    + (task.checks.total ? ' · 验收 ' + task.checks.done + '/' + task.checks.total : ''));
  if (task.hold) {
    lines.push('', '**已暂停**（主任务仍有效）' + (task.hold.reason ? '：' + task.hold.reason : ''));
    if (!task.delegated && !task.side && !view?.side) {
      lines.push(task.status === 'was-confirmed' ? '需先重新确认任务卡，再按 **r** 或输入 `/ptc-resume` 恢复。' : '按 **r** 或输入 `/ptc-resume` 明确恢复（普通聊天不会解除暂停）。');
    }
  } else if (task.stopped) {
    lines.push('', '**已停止**（由停止键中止，主任务仍有效）');
  } else if (task.status === 'confirmed' && !task.delegated && !task.side && !view?.side) {
    lines.push('', '按 **h** 或输入 `/ptc-pause` 暂停推进。');
  }
  if (task.status === 'pending') lines.push('', task.draft ? '模型正在整理任务卡，确认后才开始改动。' : '等你确认任务卡。');
  if (task.status === 'was-confirmed') lines.push('', '你在确认之后又发了消息：任务卡需要重新确认。');
  if (task.closed) {
    lines.push('', task.closed.status === 'dropped' ? '任务已放弃。' : '任务已完成。');
    if (task.closed.summary) lines.push('> ' + truncate(task.closed.summary, 160));
  }
  for (const section of SECTION_ORDER) {
    const group = task.groups.find(row => row.section === section);
    if (group === undefined) continue;
    lines.push('', '### ' + (SECTION_LABEL[section] ?? section));
    for (const item of group.items) {
      const mark = item.done ? '✓' : '·';
      lines.push(mark + ' **' + item.id + '** ' + truncate(oneLine(item.text), 120) + (item.inferred ? '（推断）' : ''));
    }
  }
  lines.push(...waitingLines(view));
  return lines.join('\n');
}

export function projectMarkdown(view) {
  if (!view || !view.project?.available) return '**项目卡**\n\n没有读到项目卡（请先绑定工作区并启用 Deep PTC）。';
  const project = view.project;
  if (project.migration) return '**项目卡**\n\n请在网页或桌面端核对旧项目卡的迁移来源。';
  const lines = ['**项目卡**', project.exists ? project.path : '尚未创建（' + (project.path || '未知工作区') + '）'];
  if (project.cards.length === 0) lines.push('', '还没有卡片。');
  for (const card of project.cards) {
    lines.push('', '- ' + truncate(oneLine(card.title), 60) + ' · ' + card.kind + ' · ' + card.count + ' 条');
  }
  if (project.pending) {
    lines.push('');
    lines.push('**提案待确认** ' + project.pending.id + '：' + truncate(oneLine(project.pending.title), 60));
    if (project.pending.stale) lines.push('原卡片已更新，需要先合并。');
    lines.push('按 **p** 处理提案');
  }
  return lines.join('\n');
}

export function skillsMarkdown(view) {
  if (!view || !view.skills?.available) return '**技能**\n\n没有读到技能状态（Deep PTC 未启用或还没有压缩过）。';
  const skills = view.skills;
  const lines = ['**技能**', '阶段：' + (skills.phase || '空闲') + ' · 已加载 ' + skills.skills.length];
  if (skills.skills.length === 0) lines.push('', '当前上下文没有加载插件技能。');
  for (const skill of skills.skills) lines.push('- ' + skill.name + (skill.decision ? ' · ' + skill.decision : ''));
  lines.push('', '技能可见性在普通版设置页管理；终端版只读显示。');
  return lines.join('\n');
}

export function statusMarkdown(view) {
  if (!view) return '**PTC 状态**\n\n还没有活动会话。';
  const lines = ['**PTC 状态**'];
  lines.push('会话：' + (view.sessionId || '未知'));
  if (!view.side) {
    lines.push('');
    lines.push('### 深度睡眠');
    if (view.sleep?.available) {
      const phase = { off: '关闭', idle: '已开启，等任务卡确认后启动', running: '运行中', done: '本轮已完成' }[view.sleep.phase] ?? view.sleep.phase;
      lines.push(phase + (view.sleep.phase === 'running' ? ' · 最多 ' + view.sleep.rounds + ' 轮' : ''));
      if (view.sleep.ended === 'void') lines.push('你发了消息，上次运行已结束；重新确认任务卡后可再次开始。');
    } else lines.push('不可用（Deep PTC 未启用）');
  }
  lines.push('', '### 执行状态');
  if (view.side) {
    lines.push('侧栏会话（独立提问可用；主任务控制与深睡已隐藏）');
  } else if (view.task?.hold) {
    lines.push('已暂停（主任务仍有效）' + (view.task.hold.reason ? ' · 原因：' + view.task.hold.reason : ''));
  } else if (view.execution?.kind === 'waiting') {
    lines.push('待用户回答（请先处理等待中的卡片）');
  } else if (view.task?.stopped) {
    lines.push('已停止（由停止键中止，主任务仍有效）');
  } else if (view.task?.status === 'confirmed') {
    lines.push('主任务生效中（按 h 暂停，或 /ptc-pause）');
  } else {
    lines.push('无生效中的主任务');
  }
  lines.push('', '### 余额');
  lines.push(view.balance?.note ?? '余额查询在 2.7.4 起已下线');
  lines.push('', '### 等待项');
  lines.push(view.waiting > 0 ? view.waiting + ' 项待处理（面板上按 a/c/p，或输入 /ptc）' : '没有等待项');
  if (view.forParent > 0) lines.push(view.forParent + ' 个问题在等主代理回答');
  return lines.join('\n');
}

const MARKDOWN = { task: taskMarkdown, project: projectMarkdown, skills: skillsMarkdown, status: statusMarkdown };

/**
 * Register the four side panels.
 * @param ctx - the TUI plugin context.
 * @param config - resolved TUI config.
 * @param runtime - the shared terminal runtime.
 * @returns a disposer for every registration.
 */
export function createPanels(ctx, config, runtime) {
  let panels;
  try { panels = ctx.get('tuiPanels', false); } catch { panels = undefined; }
  if (panels === undefined || typeof panels.register !== 'function') {
    try { ctx.logger?.warn?.('Deep PTC TUI: tuiPanels is not available; side panels are off'); } catch { /* no logger */ }
    return () => {};
  }
  const disposers = [];
  const order = { task: 40, project: 41, skills: 42, status: 43 };
  for (const id of ['task', 'project', 'skills', 'status']) {
    // `brief` was this panel's switch before 2.8.2.
    if (config.panels?.[id] === false || (id === 'task' && config.panels?.brief === false)) continue;
    try {
      const dispose = panels.register({
        apiVersion: 1, id, title: PANEL_TITLE[id], icon: PANEL_ICON[id], order: order[id],
        minColumns: 24, component: makePanel(id, runtime),
      });
      if (typeof dispose === 'function') disposers.push(dispose);
    } catch (error) {
      try { ctx.logger?.warn?.('Deep PTC TUI: panel %s was refused (%s)', id, error?.message ?? error); } catch { /* no logger */ }
    }
  }
  return () => { for (const dispose of disposers.reverse()) { try { dispose(); } catch { /* already gone */ } } };
}

/** One panel component per id; all four share the store, the active-session effect and the keys. */
function makePanel(id, runtime) {
  return function DeepPtcPanel(props) {
    const { React, ui, host, width, height, focused, visible } = props;
    const store = React.useSyncExternalStore(runtime.subscribe, runtime.snapshot, runtime.snapshot);
    const view = store.view;
    const sessionId = host.snapshot().sessionId;

    React.useEffect(() => { if (sessionId) runtime.setActive(sessionId); }, [sessionId]);
    React.useEffect(() => {
      if (!focused || !visible) return undefined;
      return host.onKey(event => {
        const input = event.input;
        if (input === 'c') { event.preventDefault(); runtime.hooks.change?.(); return; }
        if (input === 'p') { event.preventDefault(); runtime.hooks.project?.(); return; }
        if (input === 'a') { event.preventDefault(); runtime.hooks.card?.(); return; }
        if (input === 'h') { event.preventDefault(); void runtime.taskControl?.('pause'); return; }
        if (input === 'r') { event.preventDefault(); void runtime.taskControl?.('resume'); return; }
        if (input === '?') { event.preventDefault(); runtime.toast('Deep PTC：a 处理等待的卡 · c 逐条选择调整 · p 项目卡提案 · h 暂停 · r 恢复'); return; }
      });
    }, [focused, visible, host, sessionId]);

    const warning = id === 'task' && view?.cards?.waiting?.some(card => card.requiresHostShutdown && !card.toParent)
      ? React.createElement(ui.Text, { color: 'red', wrap: 'wrap' }, '警告：我不能关闭或重启当前 DSH 宿主，请修改任务。') : null;
    const body = MARKDOWN[id](view);
    const text = fit(body, height);
    const content = typeof ui.Markdown === 'function'
      ? React.createElement(ui.Markdown, null, text)
      : React.createElement(ui.Text, { wrap: 'wrap' }, text);
    return React.createElement(ui.Box, { flexDirection: 'column', width, height, overflow: 'hidden' }, warning, content);
  };
}
