// What waits for the user in one conversation, in one shape.
//
// Every card that waits lives in one ledger and settles through one command (lib/interaction/ledger.mjs);
// project proposals are the one outside source, with their own command. The desktop notice
// (lib/notify/notify.mjs) and the DSH Go mirror (lib/notify/mobile-mirror.mjs) read them all through this module, and every answer goes back through the host command a click in the
// chat uses, so there is one set of rules.
//
// A decision: { key, group, since, kind, kicker, title, subtitle, blocks, note, fields, buttons, build, dismiss? }
//   key      changes whenever there is something new to decide;
//   group    stays the same while the user walks through one card's versions;
//   since    the log sequence at which it was asked;
//   fields   [{ id, prompt, type: single|multi|text|time|date|number, options, value, optional, custom, placeholder }];
//   buttons  [{ id, label, style, needs: [field ids] }]; the primary one submits;
//   build    (button, values) → { command, payload }.

import { decisionText, isPreview } from '../tasks/task-sections.mjs';
import { waiting } from '../interaction/ledger-state.mjs';
import { CARD_COMMAND } from './cards.mjs';
import { QUESTION_KIND } from './card-questions.mjs';
import { TASK_ADJUST, TASK_ASK, TASK_CONFIRM } from '../tasks/task-bodies.mjs';
import { SLEEP_CONFIRM } from '../sleep/sleep-body.mjs';

// The name lib/project/project-context.mjs registers.
const PROJECT_COMMAND = 'deep-ptc-project';
const PLACEHOLDERS = /\{([A-Za-z][A-Za-z0-9_]{0,23})\}/gu;

const WORDS = {
  zh: { question: '等待你的回答', card: '等待你的选择', task: '任务卡', taskAsk: '任务提问', taskConfirm: '确认任务卡', taskAdjust: '调整任务卡',
    hostWarning: '警告：我不能关闭或重启当前 DSH 宿主，否则对话会中断。请修改任务，例如改为由你手动重启。',
    sleep: '确认深度睡眠', project: '核对特点卡片', submit: '确定', send: '提交',
    confirm: '确认任务卡', apply: '应用调整', keepOld: '不调整', start: '开始深度睡眠', writeInstead: '或直接写下要改的地方',
    approve: '批准', reject: '不采用', merge: '按最新内容重新合并', stale: '原卡片已更新，需要先合并再批准。', stop: '停止',
    goal: '目标', constraint: '约束', acceptance: '验收', context: '背景', inferred: '推断',
    step: '执行步骤', deliverable: '交付物', preview: '步骤和交付物为预览，可在任务范围内微调。', more: '内容已缩略，请在对话中查看完整任务卡。' },
  en: { question: 'Waiting for your answer', card: 'Waiting for your choice', task: 'Task card', taskAsk: 'Task questions', taskConfirm: 'Confirm the task card', taskAdjust: 'Adjust the task card',
    hostWarning: 'Warning! I cannot close or restart the current DSH host. Please revise the task so you can restart it manually.',
    sleep: 'Confirm deep sleep', project: 'Review a project card', submit: 'Confirm', send: 'Submit',
    confirm: 'Confirm the task card', apply: 'Apply the change', keepOld: 'Keep as is', start: 'Start deep sleep', writeInstead: 'or write what to change',
    approve: 'Approve', reject: 'Do not adopt', merge: 'Merge onto the latest version', stale: 'The card changed since; merge before approving.', stop: 'Stop',
    goal: 'Goal', constraint: 'Constraint', acceptance: 'Acceptance', context: 'Context', inferred: 'inferred',
    step: 'Execution steps', deliverable: 'Deliverables', preview: 'Steps and deliverables are previews and may vary within scope.', more: 'Open the full card in chat to review all items.' },
};

/** The language of text the host itself writes for the user. */
export function hostLanguage() {
  try { return Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase().startsWith('zh') ? 'zh' : 'en'; } catch { return 'en'; }
}
const wordsOf = language => WORDS[language] ?? WORDS.en;

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const customOf = value => isRecord(value) && typeof value.custom === 'string' ? value.custom.trim() : '';
const filled = value => customOf(value) !== '' || (typeof value === 'string' && value.trim() !== '') || (Array.isArray(value) && value.length > 0);

// ---- Cards ------------------------------------------------------------------------------------

const target = version => ({ id: version.id, rev: version.rev });
const answerWith = (version, answers) => ({ command: CARD_COMMAND, payload: { ...target(version), action: 'answer', codedReceipt: true, answers } });
const dismissOf = version => ({ command: CARD_COMMAND, payload: { ...target(version), action: 'dismiss' } });
const keyOf = version => `card:${version.id}:${version.rev}`;

function questionDecision(version, w, kicker = w.question) {
  const questions = version.questions ?? [];
  return {
    key: keyOf(version), group: `card:${version.series ?? version.id}`, since: version.posted, kind: 'question',
    kicker, title: version.title, subtitle: version.subtitle ?? '', blocks: [], note: '',
    fields: questions.map(question => ({ id: question.id, prompt: question.prompt, type: question.type, options: question.options ?? [],
      value: question.recommended, recommended: question.recommended, optional: question.optional === true,
      custom: question.type !== 'text', placeholder: question.placeholder ?? '' })),
    buttons: [{ id: 'answer', label: w.send, style: 'primary', needs: questions.filter(question => question.optional !== true).map(question => question.id) }],
    build: (_button, values) => answerWith(version, values),
    dismiss: dismissOf(version),
  };
}

/**
 * A card answered by one choice, or by the user's own words instead: the task confirmation, the task
 * adjustment and the deep sleep confirmation. Written words always mean "change this".
 */
function choiceDecision(version, { kind, kicker, text, choices, build }) {
  return {
    key: keyOf(version), group: `card:${version.id}`, since: version.posted, kind,
    kicker, title: version.title, subtitle: version.subtitle ?? '',
    blocks: text ? [{ type: 'text', text: text.slice(0, 900) }] : [], note: '',
    fields: [{ id: 'decision', prompt: '', type: 'single', value: choices[0].value, optional: false, custom: true, placeholder: '', options: choices }],
    buttons: [{ id: 'submit', label: choices[0].label, style: 'primary', needs: ['decision'] }],
    build: (_button, values) => answerWith(version, build(values.decision)),
    dismiss: dismissOf(version),
  };
}

function confirmDecision(version, w) {
  if (version.requiresHostShutdown) return {
    key: keyOf(version), group: `card:${version.id}`, since: version.posted, kind: 'task', tone: 'danger',
    kicker: w.taskAdjust, title: version.title, subtitle: version.note ?? '', blocks: [], note: '',
    fields: [{ id: 'revision', prompt: w.hostWarning, type: 'text', options: [], optional: false, custom: false, placeholder: '' }],
    buttons: [{ id: 'revise', label: w.send, style: 'primary', needs: ['revision'] }],
    build: (_button, values) => answerWith(version, { decision: 'revise', note: values.revision }),
    dismiss: dismissOf(version),
  };
  const line = item => `${item.id} ${w[item.section] ?? item.section}${item.inferred ? `（${w.inferred}）` : ''}：${item.text}`;
  return choiceDecision(version, { kind: 'task', kicker: `${w.task} · ${w.taskConfirm}`, text: decisionText(version.items ?? [], line, w),
    choices: [{ value: 'confirm', label: w.confirm, hint: w.writeInstead }],
    build: answer => customOf(answer) ? { decision: 'revise', note: customOf(answer) } : { decision: 'confirm' } });
}

function adjustDecision(version, w) {
  const line = row => {
    const label = isPreview(row.section) ? w[row.section] + ' ' : '';
    return row.op === 'add' ? `+ ${label}${row.after}` : row.op === 'remove' ? `− ${row.id} ${label}${row.before}`
      : row.op === 'drop' ? `− ${version.title}` : `~ ${row.id} ${label}${row.before} → ${row.after}`;
  };
  return choiceDecision(version, { kind: 'task', kicker: `${w.task} · ${w.taskAdjust}`,
    text: decisionText(version.rows ?? [], line, w, version.reason),
    choices: [{ value: 'apply', label: w.apply }, { value: 'reject', label: w.keepOld }],
    build: answer => customOf(answer) ? { decision: 'reject', note: customOf(answer) } : { decision: answer === 'reject' ? 'reject' : 'apply' } });
}

function sleepDecision(version, w) {
  return choiceDecision(version, { kind: 'sleep', kicker: w.sleep,
    text: (version.rows ?? []).map(row => `${row.label}：${row.value}`).join('\n'),
    choices: [{ value: 'start', label: w.start, hint: w.writeInstead }],
    build: answer => customOf(answer) ? { decision: 'revise', note: customOf(answer) } : { decision: 'start' } });
}

// Names a button substitutes: it cannot be pressed without them.
const needsOf = action => [...new Set([action.run?.command, typeof action.reply === 'string' ? action.reply : undefined]
  .filter(Boolean).flatMap(template => [...template.matchAll(PLACEHOLDERS)].map(match => match[1])))];

function cardDecision(version, w) {
  const actions = version.actions ?? [];
  const isInput = block => block.type === 'choice' || block.type === 'field';
  // A written answer must never reach a command, so it is offered only where no command reads it.
  const bound = name => actions.some(action => action.run?.command?.includes('{' + name + '}'));
  const required = new Set(actions.flatMap(needsOf));
  return {
    key: keyOf(version), group: `card:${version.id}`, since: version.posted, kind: 'card',
    kicker: w.card, title: version.title, subtitle: version.subtitle ?? '', ...version.tone ? { tone: version.tone } : {},
    blocks: (version.blocks ?? []).filter(block => !isInput(block)), note: version.note ?? '',
    fields: (version.blocks ?? []).filter(isInput).map(block => ({ id: block.name, prompt: block.label ?? block.name,
      type: block.type === 'choice' ? (block.multiple ? 'multi' : 'single') : block.kind, options: block.options ?? [], value: block.value,
      optional: !required.has(block.name), ...block.unit ? { unit: block.unit } : {},
      custom: block.type === 'choice' && !block.multiple && !bound(block.name), placeholder: '' })),
    buttons: actions.map(action => ({ id: action.id, label: action.label ?? w.stop, style: action.style ?? 'default', needs: needsOf(action) })),
    build: (button, values) => ({ command: CARD_COMMAND, payload: { ...target(version), action: 'act', key: button, codedReceipt: true,
      values: Object.fromEntries(Object.entries(values).map(([name, value]) => [name, customOf(value) || value])) } }),
    dismiss: dismissOf(version),
  };
}

const DECISION_OF = {
  [QUESTION_KIND]: questionDecision,
  [TASK_ASK]: (version, w) => questionDecision(version, w, `${w.task} · ${w.taskAsk}`),
  [TASK_CONFIRM]: confirmDecision,
  [TASK_ADJUST]: adjustDecision,
  [SLEEP_CONFIRM]: sleepDecision,
};

/**
 * The cards of a conversation that wait for the user, oldest first. A button card whose command still
 * runs waits too, but there is nothing left to press: it is not offered.
 * @param enabled - `kind → boolean`: cards of a feature that is off are not offered.
 */
export function cardDecisions(state, language = hostLanguage(), enabled = () => true) {
  if (!Array.isArray(state?.versions)) return [];
  const w = wordsOf(language);
  // A subagent's question to its parent waits for the parent, never the user's desktop or phone notices.
  return waiting(state).filter(version => version.phase === 'open' && version.to !== 'parent' && enabled(version.kind))
    .map(version => (DECISION_OF[version.kind] ?? cardDecision)(version, w));
}

// ---- Project cards ----------------------------------------------------------------------------

// What a proposal changes, one line per entry; a new card lists all its entries.
function changeLines(before = [], after = []) {
  const old = new Map(before.map(item => [item.id, item.text]));
  const kept = new Set(after.map(item => item.id));
  return [...after.filter(item => old.get(item.id) !== item.text).map(item => `${old.has(item.id) ? '~' : '+'} ${item.text}`),
    ...before.filter(item => !kept.has(item.id)).map(item => `- ${item.text}`)];
}

/** Proposals for project cards that belong to this conversation. */
export function projectDecisions(state, sessionId, language = hostLanguage()) {
  if (!Array.isArray(state?.proposals)) return [];
  const w = wordsOf(language);
  return state.proposals.filter(row => (row.chat ?? row.session) === sessionId).map(proposal => {
    const versions = proposal.review?.options;
    const current = state.cards?.find(card => card.id === proposal.card);
    const title = proposal.title ?? current?.title ?? proposal.card ?? '';
    const lines = draft => changeLines(current?.items, draft.preview ?? draft.items);
    const mergeable = proposal.stale && proposal.delta;
    const options = proposal.stale ? (mergeable ? [{ value: ':merge', label: w.merge }] : []) : versions
      ? versions.map(option => ({ value: option.value, label: option.label, hint: [option.hint, lines(option).join('\n').slice(0, 400)].filter(Boolean).join('\n') }))
      : [{ value: 'yes', label: w.approve }];
    const choices = [...options, { value: 'no', label: w.reject }];
    const text = versions ? '' : lines(proposal).join('\n').slice(0, 600);
    return {
      key: `project:${proposal.id}:${proposal.stale ? 'stale' : ''}`, group: `project:${proposal.originalId ?? proposal.id}`, since: proposal.anchor, kind: 'project',
      kicker: `${w.project} · ${title}`, title: proposal.review?.question ?? title, subtitle: proposal.reason ?? '',
      blocks: text ? [{ type: 'text', text }] : [], note: proposal.stale ? w.stale : '',
      fields: [{ id: 'decision', prompt: '', type: 'single', value: choices[0].value, optional: false, custom: !proposal.stale, placeholder: '', options: choices }],
      buttons: [{ id: 'submit', label: w.submit, style: 'primary', needs: ['decision'] }],
      build: (_button, values) => {
        const answer = values.decision;
        const payload = customOf(answer) ? { op: 'rethink', feedback: customOf(answer) }
          : answer === 'no' ? { op: 'reject' } : answer === ':merge' ? { op: 'rebase' }
          : { op: 'approve', ...versions ? { choice: answer } : {} };
        return { command: PROJECT_COMMAND, payload: { ...payload, proposal: proposal.id, serverNotice: true } };
      },
    };
  });
}

// ---- Answers ----------------------------------------------------------------------------------

/**
 * The host command line for one answer. Only the decision's own fields and buttons are passed on; the
 * command checks the values again.
 * @param raw - field id → option value, list of values, text, or `{ custom: text }`.
 * @returns `{ line }` or `{ error }`.
 */
export function commandFor(decision, buttonId, raw, context = {}) {
  const button = decision.buttons.find(row => row.id === buttonId);
  if (button === undefined) return { error: 'Unknown button / 未知的按钮' };
  const values = {};
  for (const field of decision.fields) {
    const value = raw?.[field.id];
    if (!filled(value)) continue;
    const written = customOf(value);
    if (written && !field.custom && field.type !== 'text') return { error: `${field.prompt}: not one of the options / 请从选项中选择` };
    values[field.id] = written ? (field.type === 'text' ? written : { custom: written }) : value;
  }
  const missing = button.needs.filter(id => !filled(values[id]));
  if (missing.length > 0) return { error: `Not filled in / 还没有填写：${missing.map(id => decision.fields.find(field => field.id === id)?.prompt || id).join('、')}` };
  const { command, payload } = decision.build(buttonId, values);
  const envelope = { ...payload,
    ...(typeof context.sessionId === 'string' && context.sessionId !== '' ? { sessionId: context.sessionId } : {}),
    ...(typeof context.via === 'string' && context.via !== '' ? { via: context.via } : {}) };
  return { line: `/${command} ${JSON.stringify(envelope)}` };
}

/**
 * The host command line that closes the decision without choosing, when it can be closed. A card's
 * line names the conversation and the surface, like an answer (cards refuse a close without them).
 */
export const dismissLine = (decision, context = {}) => decision.dismiss && `/${decision.dismiss.command} ${JSON.stringify(
  decision.dismiss.command === CARD_COMMAND ? { ...decision.dismiss.payload,
    ...(typeof context.sessionId === 'string' && context.sessionId !== '' ? { sessionId: context.sessionId } : {}),
    ...(typeof context.via === 'string' && context.via !== '' ? { via: context.via } : {}),
    ...(typeof context.said === 'string' && context.said.trim() !== '' ? { said: context.said.trim().slice(0, 600) } : {}) } : decision.dismiss.payload)}`;
