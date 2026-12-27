// The wire field "path" is an opaque workspace key in new snapshots. Never interpret it as a local file.
import { createHash } from 'node:crypto';
import { GUIDE_EVENT, foldGuide } from './project-guide.mjs';
import { ownerOf } from './workspace-owner.mjs';

export const PROJECT_KEY = 'deepPtcProject';
export const PROJECT_EVENT = 'plugin:dsh-deep-ptc-mode/project';
export const PROJECT_COMMAND = 'deep-ptc-project';
export const PROJECT_TOOL = 'project_cards';
export const PROPOSAL_EVENT = 'plugin:dsh-deep-ptc-mode/project-proposal';


export const cardsPath = (ctx, store, session) => store.bind(ownerOf(ctx, session));

export const cardVersion = card => createHash('sha256').update(JSON.stringify(card ?? null)).digest('hex');

export function setupStatus(store, path) {
  const status = store.setup(path)?.status;
  if (status === 'deferred') return status;
  return store.proposals(path).length ? 'pending' : status;
}

export const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function blankProject() {
  return { v: 1, turn: 0, hash: '', fileVersion: null, path: '', exists: false, cards: [], warnings: [], proposals: [], settled: [], history: {} };
}

export function parseProject(value) {
  if (value === null || typeof value !== 'object' || value.v !== 1 || !Array.isArray(value.cards)) throw new Error('Invalid Deep PTC project state');
  return value;
}

/**
 * Fold one session event into the project view. Turn starts track the card's turn, settled
 * approvals stay in the log so the chat can show them as read-only history, and a workspace
 * snapshot keeps both through later publishes.
 */
export function foldProject(state, event) {
  if (event?.type === 'turn/start') {
    const turn = event.data?.turn;
    if (!Number.isSafeInteger(turn) || turn <= (state.turn ?? 0)) return state;
    // A setup guide can finish before the parent chat has its first turn.
    const settled = (state.settled ?? []).map(row => row.turn === 0 ? { ...row, turn } : row);
    return { ...state, turn, settled };
  }
  if (event?.type === PROPOSAL_EVENT) {
    const data = event.data;
    if (!isRecord(data) || data.v !== 1 || typeof data.id !== 'string' || !['approved', 'rejected', 'returned'].includes(data.outcome)) return state;
    const settled = Array.isArray(state.settled) ? state.settled : [];
    const prior = state.proposals?.find(item => item.id === data.id);
    const row = { ...data, anchor: prior?.anchor ?? data.anchor ?? event.seq, turn: Number.isSafeInteger(data.turn) ? data.turn : state.turn ?? 0 };
    return { ...state, ...(row.outcome === 'returned' && row.requiresRevision ? { revising: row } : {}), settled: [...settled.filter(item => item.id !== row.id), row] };
  }
  if (event?.type === GUIDE_EVENT) return foldGuide(state, event);
  // Old access choices are history only. No linked cards are read.
  if (event?.type === 'plugin:dsh-deep-ptc-mode/project-access') return { ...state, legacyScope: true };
  if (event?.type !== PROJECT_EVENT) return state;
  try {
    const { access, family, ...base } = parseProject(event.data);
    const changed = state.path !== base.path;
    const same = !changed || !state.path;
    const previous = new Map((same ? state.proposals ?? [] : []).map(row => [row.originalId ?? row.id, row.anchor]));
    const proposals = (base.proposals ?? []).map(row => ({ ...row, anchor: previous.get(row.originalId ?? row.id) ?? event.seq }));
    // A rewritten proposal keeps the returned card's place ahead of any later queued card.
    proposals.sort((a, b) => (a.reviewOrder ?? a.anchor) - (b.reviewOrder ?? b.anchor));
    const waiting = same && state.revising && !proposals.some(row => row.revises === state.revising.id);
    return { ...base, proposals, ...(waiting ? { revising: state.revising } : {}), turn: state.turn ?? 0, settled: same && Array.isArray(state.settled) ? state.settled : [],
      ...same && state.guide ? { guide: state.guide } : {}, ...state.legacyScope || access ? { legacyScope: true } : {} };
  } catch { return state; }
}
