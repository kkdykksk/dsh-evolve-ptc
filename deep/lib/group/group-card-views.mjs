import { readCardInput } from '../cards/cards.mjs';
import { memberLabel } from './group-state.mjs';

const APPROVAL_TITLES = {
  command: '请求在沙箱外运行命令 / Run a command outside the sandbox',
  file: '请求修改沙箱外的文件 / Change files outside the sandbox',
  permissions: '请求额外权限 / Extra permissions',
};

// The card a CLI's approval request becomes: the user decides once, for the session, or rejects.
export function approvalCard(cardId, member, request) {
  const lines = [];
  if (request.command) lines.push(`$ ${request.command}`);
  if (request.cwd) lines.push(`cwd: ${request.cwd}`);
  for (const path of request.paths ?? []) lines.push(`write: ${path}`);
  if (request.network) lines.push('network: on');
  return {
    id: cardId,
    kind: 'cli_approval',
    from: member,
    to: 'user',
    priority: 'high',
    tone: 'warn',
    title: `${memberLabel(member)} · ${APPROVAL_TITLES[request.kind] ?? APPROVAL_TITLES.command}`,
    // What is asked (command | file | permissions): the view titles the card in its own language.
    severity: APPROVAL_TITLES[request.kind] ? request.kind : 'command',
    summary: String(request.reason ?? '').trim(),
    repro: lines.join('\n'),
    items: [],
    status: 'pending_auth',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function formatIncomingCardPrompt(card) {
  const lines = [
    `[Deep Group Card ${card.id} · ${card.kind}${card.priority === 'high' ? ' · HIGH PRIORITY' : ''}]`,
    `From: ${memberLabel(card.from)} (${card.from}) → To: ${memberLabel(card.to)} (${card.to})`,
    JSON.stringify({ source: { kind: card.from === 'user' ? 'user' : 'agent', id: card.from }, title: card.title,
      summary: card.summary, severity: card.severity, repro: card.repro, items: card.items }),
  ];
  lines.push(`When done or acknowledged, call deep_group_reply_card with cardId="${card.id}".`);
  return lines.join('\n');
}

export function buildDelegationUiCard(card) {
  const rows = [
    { label: '派发方 / From', value: memberLabel(card.from) },
    { label: '接收方 / To', value: memberLabel(card.to) },
    { label: '任务卡片 / Card', value: card.id },
  ];
  const blocks = [{ type: 'rows', items: rows }];
  if (card.summary) blocks.push({ type: 'text', text: card.summary.slice(0, 600) });
  if (card.items?.length) {
    blocks.push({
      type: 'steps',
      items: card.items.slice(0, 12).map(item => ({
        label: `[${item.section}] ${item.text}`,
        status: card.status === 'approved' ? 'active' : card.status === 'completed' ? 'done' : card.status === 'rejected' ? 'failed' : 'todo',
      })),
    });
  }
  const parsed = readCardInput({
    id: `deep-group-${card.id}`,
    title: `Deep Group 任务委派 · ${card.title}`,
    subtitle: card.status === 'pending_auth'
      ? `${memberLabel(card.from)} 请求向 ${memberLabel(card.to)} 下发任务（可在 Deep Group 面板或对应对话页批准）`
      : card.status === 'approved'
        ? `已授权派发（${card.authRule === 'session' ? '本会话自动授权' : '单次授权'}）`
        : card.status === 'rejected' ? '用户已拒绝该委派' : '已完成',
    icon: 'task',
    tone: card.status === 'rejected' ? 'danger' : card.status === 'approved' ? 'success' : 'warn',
    blocks,
    note: card.status === 'pending_auth' ? '在顶栏「Deep Group」或对应 CLI 对话标签页中点击批准/拒绝。' : undefined,
  });
  return parsed.issues ? undefined : parsed.card;
}

export function buildInterAgentUiCard(card) {
  const rows = [
    { label: '类型 / Kind', value: card.kind },
    { label: '发送方 / From', value: memberLabel(card.from) },
    { label: '接收方 / To', value: memberLabel(card.to) },
  ];
  if (card.severity) rows.push({ label: '严重程度 / Severity', value: card.severity });
  const blocks = [{ type: 'rows', items: rows }];
  if (card.summary) blocks.push({ type: 'text', text: card.summary.slice(0, 800) });
  if (card.repro) blocks.push({ type: 'callout', tone: 'warn', text: card.repro.slice(0, 600) });
  if (card.items?.length) {
    blocks.push({
      type: 'steps',
      items: card.items.slice(0, 10).map(item => ({ label: `[${item.section}] ${item.text}`, status: 'todo' })),
    });
  }
  const parsed = readCardInput({
    id: `deep-group-${card.id}`,
    title: card.kind === 'bug_report' ? `Bug 报告 · ${card.title}`
      : card.kind === 'reminder' ? `提醒 · ${card.title}`
      : `Deep Group · ${card.title}`,
    subtitle: `${memberLabel(card.from)} → ${memberLabel(card.to)} (${card.id})`,
    icon: card.kind === 'bug_report' ? 'alert' : card.kind === 'reminder' ? 'clock' : 'flow',
    tone: card.tone,
    blocks,
  });
  return parsed.issues ? undefined : parsed.card;
}
