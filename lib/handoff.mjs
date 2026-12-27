/** 只导出可复核的任务字段。不会拼接工具参数、会话事件、检测器详情、规则或原始账本。 */
import { isDoneStatus } from './state.mjs';
import { pendingAcceptance } from './task-card.mjs';

// 遇到常见凭据格式时略去整个字段，避免只遮住多词或多行值的开头。
const sensitive = /(?:authorization|cookie|password|passwd|api[_-]?key|token|secret|密码|密钥|令牌)["']?\s*[:=]|\b(?:bearer|basic)\s+\S+|:\/\/[^/\s]+@|-----BEGIN [^\n]*PRIVATE KEY-----|\b(?:gh[pousr]_|github_pat_|sk-|AKIA)[\w-]{8,}/i;

function field(value, limit = 100) {
  const raw = String(value ?? '');
  if (sensitive.test(raw)) return '（已隐藏）';
  const text = raw.replace(/[\s\u0000-\u001f\u007f]+/g, ' ').trim().replace(/[\\*_\x60[\]<>|]/g, '\\$&');
  return text.length <= limit ? text : text.slice(0, limit - 1) + '…';
}

export function formatHandoff(state, task) {
  const inactive = task && task.status !== 'active';
  const open = state.steps.filter(step => !isDoneStatus(step.status));
  const pending = task ? pendingAcceptance(task) : [];
  const checks = task?.acceptance ?? [];
  const lines = ['# EVOLVE 交接', ''];
  if (task) {
    lines.push('- 目标：' + field(task.objective || task.title, 220));
    lines.push('- 任务：' + ({ active: '进行中', paused: '已暂停', cancelled: '已取消', completed: '已完成' }[task.status] ?? '未知') +
      ' · 验收 ' + (checks.length - pending.length) + '/' + checks.length);
  }
  lines.push('- 计划：' + (state.hasPlan ? state.done + '/' + state.total : '未登记'));
  if (state.phase) lines.push('- 阶段：' + field(state.phase, 140));

  function section(title, items, max, render) {
    if (!items.length) return;
    lines.push('', '## ' + title);
    for (const item of items.slice(0, max)) lines.push('- ' + render(item));
    if (items.length > max) lines.push('- 另有 ' + (items.length - max) + ' 项');
  }

  const describe = item => field(item.id, 24) + ' ' + field(item.text ?? item.title);
  if (inactive) {
    if (task.reason) lines.push('- 原因：' + field(task.reason, 140));
    if (task.status === 'paused') lines.push('- 等待明确恢复后再继续。');
    if (task.status === 'cancelled') lines.push('- 已终止，不再执行遗留步骤。');
  }
  if (!inactive && !open.length && pending.length) lines.push('- 下一步：逐项核对待验收内容并记录证据。');
  if (!inactive && !open.length && !pending.length) {
    const next = !state.hasPlan && !task ? '先登记计划或创建任务卡。'
      : task?.status === 'active' ? '复核交付物，再用 evolve_task complete 收尾。'
      : '复核交付物与证据。';
    lines.push('- 下一步：' + next);
  }
  section(inactive ? '未完成步骤（仅供查阅）' : '下一步', open, 5, step => describe(step) + '（' + field(step.status, 16) + '）');
  section(inactive ? '未验收记录' : '待验收', pending, 5, describe);
  section('约束', task?.constraints ?? [], 3, describe);
  section('步骤证据', state.steps.filter(step => step.evidence), 4,
    step => field(step.id, 24) + '（' + field(step.status, 16) + '） ' + field(step.evidence, 130));
  section('验收证据', checks.filter(item => item.status === 'done' && item.evidence), 4,
    item => field(item.id, 24) + ' ' + field(item.evidence, 130));
  return lines.join('\n').slice(0, 4096);
}
