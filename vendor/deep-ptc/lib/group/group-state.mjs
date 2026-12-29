// Pure state, event folding, and model-facing formatting for Deep Group.
//
// Advanced teams and legacy CLI threads. Model selection and managed child work
// use the native model projection and the shared team journal respectively.

import { sourceOf } from '../team/coordination.mjs';
import { ALL_MEMBER_IDS, BUILTIN_MEMBERS, CLI_MEMBER_IDS } from '../team/members.mjs';
import { applyReceipt, inboxCard, grantsFor } from '../group-system/cards.mjs';

export const GROUP_KEY = 'deepPtcGroup';
export const GROUP_EVENT = 'plugin:dsh-deep-ptc-mode/group';
export const GROUP_COMMAND = 'deep-ptc-group';
export const GROUP_TOOL = 'deep_group';

export { ALL_MEMBER_IDS, CLI_MEMBER_IDS };
// cli_approval (2.8.7): a CLI asks the user to act outside its sandbox; only the user sees and decides it.
export const CARD_KINDS = Object.freeze(['reminder', 'bug_report', 'handoff', 'question', 'task_delegation', 'ui_card', 'cli_approval']);
export const CARD_PRIORITIES = Object.freeze(['normal', 'high']);
export const DELIVERY_STATES = Object.freeze(['recorded', 'queued', 'delivered', 'accepted', 'completed', 'failed']);

const MAX_THREAD_MESSAGES = 200;
const MAX_CARDS = 120;
const MAX_TEXT = 24_000;
const MAX_TITLE = 200;
const MAX_ITEMS = 40;

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const clip = (value, max = MAX_TEXT) => typeof value === 'string' ? value.trim().slice(0, max) : '';

/** Canonical pair key for session-scoped auto-delegation rules. */
export const pairKey = (from, to) => `${String(from)}->${String(to)}`;

/** Human-readable display label for any group participant. */
export function memberLabel(id) {
  if (Object.hasOwn(BUILTIN_MEMBERS, id)) return BUILTIN_MEMBERS[id].label;
  if (id === 'all') return 'All members';
  return String(id ?? '');
}

/** Blank projection state for one Deep PTC conversation. */
export function blankGroup() {
  return {
    v: 1,
    seq: 0,
    workspaceKey: '',
    contextEpoch: 0,
    members: {},
    threads: {},
    cards: [],
    authorizations: {},
    cursors: {},
  };
}

function defaultMember(id) {
  return {
    id,
    label: memberLabel(id),
    awake: false,
    status: 'sleeping', // sleeping | idle | running | error
    wokeAt: 0,
    nativeSessionId: '',
    cliPath: '',
    model: '',
    effort: '',
    permission: '',
    lastError: '',
    unread: 0,
  };
}

function sanitizeDeliveryEntry(raw) {
  if (!isRecord(raw)) return undefined;
  const state = DELIVERY_STATES.includes(raw.state) ? raw.state : 'recorded';
  return {
    state,
    ...(typeof raw.reason === 'string' && raw.reason.trim() ? { reason: clip(raw.reason, 400) } : {}),
    ...(typeof raw.turnId === 'string' && raw.turnId.trim() ? { turnId: clip(raw.turnId, 80) } : {}),
    ...(Number.isSafeInteger(raw.epoch) ? { epoch: raw.epoch } : {}),
    at: Number.isFinite(raw.at) ? raw.at : Date.now(),
  };
}

function sanitizeDeliveries(raw) {
  if (!isRecord(raw)) return {};
  const out = {};
  for (const [target, entry] of Object.entries(raw)) {
    if (!ALL_MEMBER_IDS.includes(target)) continue;
    const clean = sanitizeDeliveryEntry(entry);
    if (clean) out[target] = clean;
  }
  return out;
}

function sanitizeCard(raw, seq) {
  if (!isRecord(raw)) return undefined;
  const kind = CARD_KINDS.includes(raw.kind) ? raw.kind : 'reminder';
  const from = ALL_MEMBER_IDS.includes(raw.from) || raw.from === 'user' ? raw.from : 'dsh';
  const to = ALL_MEMBER_IDS.includes(raw.to) || raw.to === 'all' || raw.to === 'user' ? raw.to : 'all';
  const id = clip(raw.id, 64) || `gc-${seq}`;
  const priority = raw.priority === 'high' || kind === 'bug_report' || kind === 'task_delegation' ? 'high' : 'normal';
  const tone = ['info', 'success', 'warn', 'danger'].includes(raw.tone)
    ? raw.tone
    : kind === 'bug_report' ? 'danger' : kind === 'task_delegation' ? 'warn' : 'info';
  const items = Array.isArray(raw.items)
    ? raw.items.slice(0, MAX_ITEMS).map(item => isRecord(item)
      ? { section: clip(item.section, 24) || 'G', text: clip(item.text, 600) }
      : { section: 'G', text: clip(String(item ?? ''), 600) }).filter(item => item.text !== '')
    : [];
  const blocks = Array.isArray(raw.blocks) ? raw.blocks.slice(0, 8) : undefined;
  const actions = Array.isArray(raw.actions) ? raw.actions.slice(0, 4) : undefined;
  const deliveries = sanitizeDeliveries(raw.deliveries);
  return {
    id,
    seq,
    kind,
    from,
    source: sourceOf(from),
    ...(Number.isSafeInteger(raw.leaderRev) ? { leaderRev: raw.leaderRev, taskVersion: raw.taskVersion } : {}),
    to,
    priority,
    tone,
    title: clip(raw.title, MAX_TITLE) || kind,
    subtitle: clip(raw.subtitle, 240),
    summary: clip(raw.summary, 4000),
    severity: clip(raw.severity, 32),
    repro: clip(raw.repro, 2000),
    items,
    note: clip(raw.note, 600),
    ...(blocks ? { blocks } : {}),
    ...(actions ? { actions } : {}),
    status: clip(raw.status, 32) || (kind === 'task_delegation' ? 'pending_auth' : 'open'),
    authRule: clip(raw.authRule, 24),
    ledgerCardId: clip(raw.ledgerCardId, 80),
    ...(Number.isSafeInteger(raw.ledgerRev) ? { ledgerRev:raw.ledgerRev } : {}),
    ...(Number.isSafeInteger(raw.epoch) ? { epoch: raw.epoch } : {}),
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
    updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now(),
    deliveredTo: Array.isArray(raw.deliveredTo) ? raw.deliveredTo.filter(Boolean) : [],
    deliveries,
    replies: Array.isArray(raw.replies) ? raw.replies.slice(-20) : [],
  };
}

function sanitizeMessage(raw, seq) {
  if (!isRecord(raw)) return undefined;
  const role = ['user', 'assistant', 'system', 'card'].includes(raw.role) ? raw.role : 'assistant';
  return {
    id: clip(raw.id, 64) || `gm-${seq}`,
    seq,
    role,
    source: role === 'system' ? { kind: 'system', id: 'deep-group' } : sourceOf(role === 'user' ? 'user' : clip(raw.from, 32)),
    from: clip(raw.from, 32),
    to: clip(raw.to, 32),
    text: clip(raw.text, MAX_TEXT),
    cardId: clip(raw.cardId, 64),
    at: Number.isFinite(raw.at) ? raw.at : Date.now(),
    ...(Array.isArray(raw.tools) && raw.tools.length ? { tools: raw.tools.slice(-16) } : {}),
  };
}

/** Fold one plugin record into the session's Deep Group projection state. */
export function foldGroup(previous, event) {
  const state = isRecord(previous) && previous.v === 1 ? previous : blankGroup();
  if (event?.type !== GROUP_EVENT || !isRecord(event.data) || event.data.v !== 1) return state;
  const op = event.data.op;
  const seq = Number.isSafeInteger(event.seq) ? event.seq : state.seq + 1;

  if (op === 'wake') {
    const id = event.data.member;
    if (!CLI_MEMBER_IDS.includes(id)) return state;
    const prev = state.members[id] ?? defaultMember(id);
    const next = {
      ...prev,
      awake: true,
      status: prev.status === 'running' ? 'running' : 'idle',
      wokeAt: prev.wokeAt || (Number.isFinite(event.data.at) ? event.data.at : Date.now()),
      cliPath: clip(event.data.cliPath, 400) || prev.cliPath,
      lastError: '',
    };
    return { ...state, seq, members: { ...state.members, [id]: next } };
  }

  if (op === 'sleep') {
    const id = event.data.member;
    if (!CLI_MEMBER_IDS.includes(id) || !state.members[id]) return state;
    const next = { ...state.members[id], awake: false, status: 'sleeping', lastError: '' };
    return { ...state, seq, members: { ...state.members, [id]: next } };
  }

  if (op === 'member_state') {
    const id = event.data.member;
    if (!CLI_MEMBER_IDS.includes(id)) return state;
    const prev = state.members[id] ?? defaultMember(id);
    const status = ['sleeping', 'idle', 'running', 'error'].includes(event.data.status) ? event.data.status : prev.status;
    const next = {
      ...prev,
      status,
      ...(typeof event.data.nativeSessionId === 'string' && event.data.nativeSessionId !== '' ? { nativeSessionId: event.data.nativeSessionId.slice(0, 160) } : {}),
      ...(typeof event.data.lastError === 'string' ? { lastError: event.data.lastError.slice(0, 600) } : {}),
      ...(Number.isSafeInteger(event.data.unread) ? { unread: Math.max(0, event.data.unread) } : {}),
      ...(typeof event.data.model === 'string' ? { model: clip(event.data.model, 160) } : {}),
      ...(typeof event.data.effort === 'string' ? { effort: clip(event.data.effort, 48) } : {}),
      ...(typeof event.data.permission === 'string' ? { permission: clip(event.data.permission, 64) } : {}),
    };
    return { ...state, seq, members: { ...state.members, [id]: next } };
  }

  if (op === 'message') {
    const member = event.data.member;
    if (!CLI_MEMBER_IDS.includes(member)) return state;
    const message = sanitizeMessage(event.data.message, seq);
    if (!message || (!message.text && !message.cardId)) return state;
    const current = Array.isArray(state.threads[member]) ? state.threads[member] : [];
    const existing = current.findIndex(item => item.id === message.id);
    const nextThread = existing >= 0
      ? current.map((item, index) => index === existing ? { ...item, ...message } : item)
      : [...current, message].slice(-MAX_THREAD_MESSAGES);
    return { ...state, seq, threads: { ...state.threads, [member]: nextThread } };
  }

  // 2.9.0: a launched CLI moved to another worktree; its native thread and cursor do not follow.
  if (op === 'member_context') {
    const member = event.data.member;
    if (!CLI_MEMBER_IDS.includes(member) || !state.members[member]) return state;
    const cursors = { ...state.cursors };
    delete cursors[member];
    const previous = state.members[member];
    const next = {
      ...previous, nativeSessionId: '', memberKey: clip(event.data.key, 600),
      cliPath: clip(event.data.cliPath, 400) || previous.cliPath,
      status: previous.status === 'running' ? 'running' : previous.awake ? 'idle' : 'sleeping',
    };
    return { ...state, seq, cursors, members: { ...state.members, [member]: next } };
  }

  if (op === 'clear_thread') {
    const member = event.data.member;
    if (!CLI_MEMBER_IDS.includes(member)) return state;
    const prev = state.members[member] ?? defaultMember(member);
    const cursors = { ...state.cursors };
    delete cursors[member];
    return {
      ...state,
      seq,
      cursors,
      threads: { ...state.threads, [member]: [] },
      members: { ...state.members, [member]: { ...prev, generation: (prev.generation ?? 0) + 1, status: prev.awake ? 'idle' : 'sleeping', nativeSessionId: '', lastError: '' } },
    };
  }

  if (op === 'card_add') {
    const card = sanitizeCard(event.data.card, seq);
    if (!card) return state;
    const rows = [...state.cards.filter(item => item.id !== card.id), card];
    // Preserve outstanding approvals instead of stranding a blocked native turn.
    const cards = rows.filter((row, idx) => idx >= rows.length - MAX_CARDS || row.status === 'pending_auth');
    // Also attach a card reference into involved CLI threads so both sides see it inline.
    const threads = { ...state.threads };
    for (const member of CLI_MEMBER_IDS) {
      const involved = card.from === member || card.to === member || (card.to === 'all' && Object.hasOwn(card.deliveries, member));
      if (!involved) continue;
      const list = Array.isArray(threads[member]) ? threads[member] : [];
      if (list.some(row => row.role === 'card' && row.cardId === card.id)) continue;
      threads[member] = [...list, {
        id: `gm-card-${card.id}`,
        seq,
        role: 'card',
        source: sourceOf(card.from),
        from: card.from,
        to: card.to,
        text: card.title,
        cardId: card.id,
        at: card.createdAt,
      }].slice(-MAX_THREAD_MESSAGES);
    }
    return { ...state, seq, cards, threads };
  }

  if (op === 'workspace_bind') {
    const workspaceKey = clip(event.data.workspaceKey, 600);
    if (!workspaceKey || state.workspaceKey === workspaceKey) return state;
    if (!state.workspaceKey) return { ...state, seq, workspaceKey };
    return state;
  }

  if (op === 'context_reset') {
    const workspaceKey = clip(event.data.workspaceKey, 600);
    const nextEpoch = (Number.isSafeInteger(state.contextEpoch) ? state.contextEpoch : 0) + 1;
    const members = {};
    for (const [id, prev] of Object.entries(state.members ?? {})) {
      members[id] = {
        ...prev,
        status: prev.awake ? 'idle' : 'sleeping',
        nativeSessionId: '',
        lastError: '',
      };
    }
    const cards = (state.cards ?? []).map(card => (
      (card.kind === 'task_delegation' || card.kind === 'cli_approval') && card.status === 'pending_auth'
        ? { ...card, status: 'expired', updatedAt: Number.isFinite(event.data.at) ? event.data.at : Date.now() }
        : card
    ));
    return {
      ...state,
      seq,
      workspaceKey,
      contextEpoch: nextEpoch,
      members,
      cards,
      authorizations: {},
      cursors: {},
    };
  }

  if (op === 'card_update') {
    const id = clip(event.data.id, 64);
    if (!id) return state;
    const idx = state.cards.findIndex(item => item.id === id);
    if (idx < 0) return state;
    const prev = state.cards[idx];
    const patch = isRecord(event.data.patch) ? event.data.patch : {};
    const nextDeliveries = { ...(isRecord(prev.deliveries) ? prev.deliveries : {}) };
    const extraDelivered = [];
    if (isRecord(patch.deliveries)) {
      for (const [target, entry] of Object.entries(patch.deliveries)) {
        if (!ALL_MEMBER_IDS.includes(target)) continue;
        const clean = sanitizeDeliveryEntry(entry);
        if (!clean) continue;
        nextDeliveries[target] = clean;
        if (clean.state === 'delivered' || clean.state === 'accepted' || clean.state === 'completed') {
          extraDelivered.push(target);
        }
      }
    }
    const deliveredTo = (Array.isArray(patch.deliveredTo) || extraDelivered.length)
      ? [...new Set([...(prev.deliveredTo ?? []), ...(Array.isArray(patch.deliveredTo) ? patch.deliveredTo.filter(Boolean) : []), ...extraDelivered])]
      : prev.deliveredTo;
    let replies = prev.replies ?? [];
    if (patch.reply && isRecord(patch.reply)) {
      const nextReply = {
        ...(typeof patch.reply.replyId === 'string' && patch.reply.replyId.trim() ? { replyId: clip(patch.reply.replyId, 80) } : {}),
        from: clip(patch.reply.from, 32) || 'dsh',
        source: sourceOf(clip(patch.reply.from, 32) || 'dsh'),
        text: clip(patch.reply.text, 2000),
        status: clip(patch.reply.status ?? patch.status, 32),
        at: Number.isFinite(patch.reply.at) ? patch.reply.at : Date.now(),
      };
      const duplicate = replies.some(existing => (
        (nextReply.replyId && existing.replyId === nextReply.replyId && existing.from === nextReply.from)
        || (existing.from === nextReply.from && existing.status === nextReply.status && existing.text === nextReply.text)
      ));
      if (!duplicate) {
        replies = [...replies, nextReply].slice(-20);
      }
    }
    let nextCard = {
      ...prev,
      ...(typeof patch.status === 'string' && patch.status ? { status: clip(patch.status, 32) } : {}),
      ...(typeof patch.authRule === 'string' ? { authRule: clip(patch.authRule, 24) } : {}),
      ...(typeof patch.ledgerCardId === 'string' && patch.ledgerCardId ? { ledgerCardId: clip(patch.ledgerCardId, 80) } : {}),
      deliveredTo,
      deliveries: nextDeliveries,
      replies,
      updatedAt: Number.isFinite(event.data.at) ? event.data.at : Date.now(),
    };
    if (patch.reply && isRecord(patch.reply)) {
      // A sender follow-up or a transport completion cannot settle other recipients.
      nextCard = applyReceipt({ ...nextCard, status: prev.status }, replies.at(-1) ?? {});
    }
    const cards = state.cards.map((item, i) => i === idx ? nextCard : item);
    return { ...state, seq, cards };
  }

  if (op === 'auth_set') {
    const from = event.data.from;
    const to = event.data.to;
    if (!ALL_MEMBER_IDS.includes(from) || !ALL_MEMBER_IDS.includes(to) || from === to) return state;
    const key = pairKey(from, to);
    const authorizations = { ...state.authorizations };
    if (event.data.allow === false) {
      delete authorizations[key];
    } else {
      authorizations[key] = { from, to, scope: 'session', grantedAt: Number.isFinite(event.data.at) ? event.data.at : Date.now() };
    }
    return { ...state, seq, authorizations };
  }

  if (op === 'cursor') {
    const member = event.data.member;
    if (!ALL_MEMBER_IDS.includes(member) || !isRecord(event.data.cursor)) return state;
    return {
      ...state,
      seq,
      cursors: { ...state.cursors, [member]: { ...(state.cursors[member] ?? {}), ...event.data.cursor } },
    };
  }

  return state;
}

export function parseGroup(value) {
  if (!isRecord(value) || value.v !== 1 || !isRecord(value.members) || !Array.isArray(value.cards)) {
    throw new Error('Invalid Deep Group state');
  }
  return value;
}

/** Compact view pushed through the session projection to the web client. */
export function groupView(state) {
  const current = isRecord(state) && state.v === 1 ? state : blankGroup();
  const awake = CLI_MEMBER_IDS.filter(id => current.members[id]?.awake === true);
  const pendingAuth = current.cards.filter(card => (card.kind === 'task_delegation' || card.kind === 'cli_approval') && card.status === 'pending_auth').length;
  return {
    v: 1,
    seq: current.seq,
    ...(current.sessionId ? { sessionId:current.sessionId } : {}),
    workspaceKey: current.workspaceKey ?? '',
    contextEpoch: Number.isSafeInteger(current.contextEpoch) ? current.contextEpoch : 0,
    awake,
    pendingAuth,
    members: current.members,
    threads: current.threads,
    cards: current.cards,
    authorizations: current.authorizations,
  };
}

/** Whether any CLI is awake or any group card exists in this conversation. */
export function hasGroupActivity(state) {
  if (!isRecord(state)) return false;
  if (CLI_MEMBER_IDS.some(id => state.members?.[id]?.awake === true)) return true;
  return Array.isArray(state.cards) && state.cards.length > 0;
}

/** Cards addressed to `memberId` (or `'all'`) that are still active / unread by `memberId`. */
export function inboxCardsFor(state, memberId) {
  if (!isRecord(state) || !Array.isArray(state.cards)) return [];
  return state.cards.filter(card => inboxCard(card, memberId, state.contextEpoch));
}

/** Format the Deep Group state part for DSH's own Deep PTC model (append-only context part). */
export function groupContextText(state) {
  if (!hasGroupActivity(state)) return '';
  const lines = ['# Deep Group (peer multi-CLI collaboration)'];
  const rules = grantsFor(state, 'dsh');
  if (rules.length) {
    lines.push(`Session auto-delegation authorized: ${rules.map(r => `${r.from} → ${r.to}`).join(', ')}`);
  }
  const inbox = inboxCardsFor(state, 'dsh');
  if (inbox.length) {
    lines.push('Incoming cards for dsh (acknowledge or reply with deep_group action=reply_card):');
    for (const card of inbox.slice(-8)) {
      lines.push(JSON.stringify({ source: sourceOf(card.from), to: card.to, id: card.id, kind: card.kind,
        priority: card.priority, status: card.status, title: card.title, summary: card.summary?.slice(0,400),
        items: card.items?.slice(0,8), repro: card.repro?.slice(0,300) }));
    }
  }
  return lines.length > 1 ? lines.join('\n') : '';
}

/** Record builders for appendPluginRecord(session, GROUP_EVENT, ...). */
export const groupRecords = {
  wake: (member, cliPath = '') => ({ v: 1, op: 'wake', member, cliPath, at: Date.now() }),
  sleep: member => ({ v: 1, op: 'sleep', member, at: Date.now() }),
  memberState: (member, patch) => ({ v: 1, op: 'member_state', member, ...patch, at: Date.now() }),
  message: (member, message) => ({ v: 1, op: 'message', member, message, at: Date.now() }),
  clearThread: member => ({ v: 1, op: 'clear_thread', member, at: Date.now() }),
  addCard: card => ({ v: 1, op: 'card_add', card, at: Date.now() }),
  updateCard: (id, patch) => ({ v: 1, op: 'card_update', id, patch, at: Date.now() }),
  setAuth: (from, to, allow) => ({ v: 1, op: 'auth_set', from, to, allow, at: Date.now() }),
  cursor: (member, cursor) => ({ v: 1, op: 'cursor', member, cursor, at: Date.now() }),
  workspaceBind: (workspaceKey = '') => ({ v: 1, op: 'workspace_bind', workspaceKey, at: Date.now() }),
  contextReset: (workspaceKey = '', reason = '') => ({ v: 1, op: 'context_reset', workspaceKey, reason, at: Date.now() }),
};
