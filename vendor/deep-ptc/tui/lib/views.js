// Pure views of the Deep PTC projections for the terminal: no host service, no React.
//
// The TUI adapter reads the same session projections the web client reads (task, project, cards,
// sleep, skills) and turns them into one small, stable snapshot per session so the
// panels and dialogs never touch projection internals.

export const KEYS = Object.freeze({
  task: 'deepPtcTask',
  project: 'deepPtcProject',
  cards: 'deepPtcCards',
  sleep: 'deepPtcSleep',
  skills: 'deepPtcSkills',
});

export const SECTIONS = ['goal', 'constraint', 'acceptance', 'context'];
export const SECTION_LABEL = Object.freeze({
  goal: '目标', constraint: '约束', acceptance: '验收', context: '背景',
});
/** The task card's states, as the web task dock names them. */
export const STATUS_LABEL = Object.freeze({
  none: '没有任务卡', pending: '待确认', confirmed: '被确认', 'was-confirmed': '曾被确认', done: '已完成', dropped: '已放弃',
});

const text = (value, max = 600) => typeof value === 'string' ? value : '';
const clip = (value, max) => {
  const flat = text(value).replace(/\s+/gu, ' ').trim();
  return flat.length > max ? flat.slice(0, max - 1) + '…' : flat;
};
const records = value => Array.isArray(value) ? value.filter(row => row !== null && typeof row === 'object') : [];

/** The task card's status, read the way the plugin reads it (lib/tasks/task-state.mjs). */
export function taskStatusOf(state) {
  if (state === null || typeof state !== 'object') return 'none';
  if (state.draft) return 'pending';
  const latest = records(state.versions).at(-1);
  if (state.closed && (latest === undefined || state.closed.seq >= latest.seq)) return state.closed.status === 'dropped' ? 'dropped' : 'done';
  if (latest === undefined) return 'none';
  return state.demoted === undefined ? 'confirmed' : 'was-confirmed';
}

/** The task projection as the terminal sees it: the card in force (or the draft), its checks and state. */
export function taskView(state, sessionId = '') {
  const status = taskStatusOf(state);
  const blank = { available: false, sessionId, status, label: STATUS_LABEL[status], title: '', version: 0, rev: 0, items: [], groups: [],
    checks: { done: 0, total: 0, open: [] }, draft: false, delegated: false, side: false, paused: false, stopped: false, hold: undefined, closed: undefined };
  if (state === null || typeof state !== 'object') return blank;
  const latest = records(state.versions).at(-1);
  const inForce = latest && !(state.closed && state.closed.seq >= latest.seq) ? latest : undefined;
  const progress = state.progress && typeof state.progress === 'object' ? state.progress : {};
  const source = state.draft ? records(state.draft.items) : records(inForce?.items);
  const items = source.map(item => ({ id: String(item.id ?? ''), section: item.section, text: text(item.text),
    quote: clip(item.quote, 80), inferred: item.inferred === true, done: !state.draft && progress[item.id] !== undefined }));
  const groups = SECTIONS.map(section => ({ section, label: SECTION_LABEL[section], items: items.filter(item => item.section === section) }))
    .filter(group => group.items.length > 0);
  const checks = items.filter(item => item.section === 'goal' || item.section === 'acceptance');
  const goal = items.find(item => item.section === 'goal') ?? items[0];
  const closed = state.closed && typeof state.closed === 'object' && (status === 'done' || status === 'dropped')
    ? { status: state.closed.status, title: clip(state.closed.title, 60), summary: clip(state.closed.summary, 200) } : undefined;
  const hold = state.hold && typeof state.hold === 'object'
    ? { reason: clip(state.hold.reason, 200), source: text(state.hold.source) } : undefined;
  const paused = state.paused === true;
  const stopped = !hold && paused;
  return { available: true, sessionId, status, label: STATUS_LABEL[status], title: closed?.title || (goal ? clip(goal.text, 60) : ''),
    version: inForce?.v ?? 0, rev: Number.isSafeInteger(state.rev) ? state.rev : 0, via: inForce?.via, items, groups, draft: !!state.draft, delegated: state.delegated === true,
    side: state.side === true, paused, stopped, hold,
    checks: { done: checks.filter(item => item.done).length, total: checks.length, open: checks.filter(item => !item.done).map(item => item.id) },
    rounds: Number.isSafeInteger(state.rounds) ? state.rounds : 0, closed };
}

/** The project-card projection: cards, their item counts and the pending proposals. */
export function projectView(state, sessionId = '') {
  if (state === null || typeof state !== 'object') return { available: false, path: '', exists: false, cards: [], proposals: [], pending: undefined };
  const cards = (Array.isArray(state.cards) ? state.cards : []).map(card => ({
    id: card.id, kind: card.kind, title: clip(card.title, 60),
    count: Array.isArray(card.items) ? card.items.length : 0,
  }));
  const proposals = (Array.isArray(state.proposals) ? state.proposals : []).map(proposal => ({
    id: proposal.id, card: proposal.card, title: clip(proposal.title, 80), stale: proposal.stale === true,
    question: clip(proposal.review?.question, 200),
    options: Array.isArray(proposal.review?.options) ? proposal.review.options.map(option => ({
      value: option.value, label: clip(option.label, 60), hint: clip(option.hint, 80),
    })) : [],
    session: proposal.session, chat: proposal.chat,
  }));
  const mine = sessionId === '' ? proposals : proposals.filter(p => p.session === undefined || p.session === '' || p.session === sessionId || p.chat === sessionId);
  return { available: !state.unbound, path: text(state.workspaceTitle || state.path), ...state.migration ? { migration: true } : {}, exists: state.exists === true, cards,
    proposals: mine, pending: mine.find(p => p.stale !== true) ?? mine[0] };
}

// A card that waits for the user (lib/interaction/ledger-state.mjs isWaiting): open and unsettled, of a
// kind that waits. A display card waits only when it has buttons.
const waits = version => (version.phase === 'open' && !version.result
  && ((version.kind ?? 'card') !== 'card' || (Array.isArray(version.actions) && version.actions.length > 0))) || version.phase === 'stopping';

/** What one waiting card needs from the terminal, by kind. */
function cardDetail(version) {
  const blocks = Array.isArray(version.blocks) ? version.blocks : [];
  return {
    id: version.id, rev: version.rev, kind: version.kind ?? 'card', title: clip(version.title, 80), phase: version.phase,
    toParent: version.to === 'parent',
    questions: Array.isArray(version.questions) ? version.questions : [],
    actions: Array.isArray(version.actions) ? version.actions : [],
    items: records(version.items).map(item => ({ id: item.id, section: item.section, text: clip(item.text, 160), quote: clip(item.quote, 80), inferred: item.inferred === true })),
    rows: records(version.rows).map(row => ({ key: row.key, op: row.op, id: row.id, section: row.section,
      before: clip(row.before, 160), after: clip(row.after, 160), because: clip(row.because, 120),
      label: clip(row.label, 40), value: clip(row.value, 300) })),
    mode: text(version.mode), reason: clip(version.reason, 200), blocked: version.blocked === true, quota: version.quota,
    requiresHostShutdown: version.requiresHostShutdown === true,
    rounds: Number.isSafeInteger(version.rounds) ? version.rounds : undefined,
    choices: blocks.filter(block => block?.type === 'choice').map(block => ({
      name: block.name, label: clip(block.label, 60), multiple: block.multiple === true,
      options: (block.options ?? []).map(option => ({ value: option.value, label: clip(option.label, 40) })),
    })),
    fields: blocks.filter(block => block?.type === 'field').map(block => ({
      name: block.name, label: clip(block.label, 60), kind: block.kind, value: block.value,
    })),
  };
}

/**
 * The conversation cards: the latest version of each, and the cards that wait for the user, oldest
 * first (the order the waiting dock lists them). A question a subagent put to its parent is listed but
 * never answered here: the parent answers it.
 */
const SIDE_READONLY_KINDS = new Set(['task-confirm', 'task-adjust', 'task-ask', 'sleep-confirm']);

export function cardsView(state) {
  if (state === null || typeof state !== 'object' || !Array.isArray(state.versions)) return { available: false, side: false, latest: undefined, waiting: [], all: [] };
  const latest = new Map();
  for (const version of state.versions) {
    if (version === null || typeof version !== 'object') continue;
    const id = String(version.id ?? '');
    if (id === '') continue;
    const prior = latest.get(id);
    if (prior === undefined || (version.rev ?? 0) >= (prior.rev ?? 0)) latest.set(id, version);
  }
  // A fork's inherited cards (subagent or /side) belong to its parent's conversation (posted < own).
  // Side conversations also block main-task and deep-sleep modification cards while keeping independent questions.
  const isSide = state.side === true;
  const ownSeq = Number.isSafeInteger(state.own) ? state.own : Infinity;
  const inherited = version => (state.delegated || isSide) && !((version.posted ?? -1) >= (state.delegated && !Number.isSafeInteger(state.own) ? 0 : ownSeq));
  const owned = version => !inherited(version) && !(isSide && SIDE_READONLY_KINDS.has(version.kind));
  const all = [...latest.values()].map(version => ({
    id: version.id, rev: version.rev, kind: version.kind ?? 'card', title: clip(version.title, 60), phase: version.phase, waits: waits(version) && owned(version),
  }));
  const waiting = [...latest.values()].filter(version => waits(version) && owned(version)).sort((a, b) => (a.rev ?? 0) - (b.rev ?? 0)).map(cardDetail);
  const mine = waiting.filter(card => !card.toParent);
  return { available: true, side: isSide, latest: mine[0], waiting, all };
}

export function sleepView(state) {
  if (state === null || typeof state !== 'object') return { available: false, on: false, phase: '', rounds: 0, runs: 0 };
  return { available: true, on: state.on === true, phase: text(state.phase),
    rounds: Number.isSafeInteger(state.rounds) ? state.rounds : 0, runs: Number.isSafeInteger(state.runs) ? state.runs : 0,
    ended: text(state.ended) };
}

export function skillsView(state) {
  if (state === null || typeof state !== 'object') return { available: false, active: false, phase: '', skills: [] };
  const skills = (Array.isArray(state.skills) ? state.skills : []).map(skill => ({
    name: text(skill.name), decision: text(skill.decision),
  })).filter(skill => skill.name !== '');
  return { available: true, active: state.active !== false, phase: text(state.phase), skills };
}

/** One snapshot for every panel and dialog. */
export function composeView(values = {}, sessionId = '') {
  const task = taskView(values[KEYS.task], sessionId);
  const project = projectView(values[KEYS.project], sessionId);
  const cards = cardsView(values[KEYS.cards]);
  const sleep = sleepView(values[KEYS.sleep]);
  const skills = skillsView(values[KEYS.skills]);
  const waitingCards = cards.waiting.filter(card => !card.toParent).length;
  const execution = {
    kind: task.hold ? 'paused'
      : waitingCards > 0 ? 'waiting'
      : task.stopped ? 'stopped'
      : task.status === 'confirmed' ? 'active'
      : 'none',
    reason: task.hold?.reason ?? '',
    source: task.hold?.source ?? '',
  };
  const side = task.side === true || cards.side === true;
  return { sessionId, side, task, project, cards, sleep, skills, execution,
    balance: { available: false, note: '余额查询在 2.7.4 起已下线' },
    waiting: waitingCards + (project.pending ? 1 : 0),
    forParent: cards.waiting.filter(card => card.toParent).length };
}
