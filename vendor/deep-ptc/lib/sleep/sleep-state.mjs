// Deep sleep mode: a per-conversation switch the user flips in the side panel, and the unattended run
// it allows. Pure: no host service.
//
//   off      the switch is off.
//   idle     the switch is on; work runs on the task card as usual. Once the card is confirmed, the
//            model posts the deep sleep confirmation card (task action=sleep).
//   running  the user chose "start" on that card: the task continues by itself, and the model decides
//            new questions within the card instead of asking.
//   done     the sleep task finished or was cancelled, even if the run never started.
//
// A run ends by itself when the user writes in the chat (their message demotes the task card, so the
// run is void and a new confirmation is needed) or when the task closes. The switch stays locked
// from posting the first sleep card through any revisions, even while no run is active.
// All of it is folded from the log: the switch and start are records, the rest follows from events.

import { TASK_EVENT, RECORD_VERSION as TASK_VERSION } from '../tasks/task-state.mjs';
import { LEDGER_EVENT, RECORD_VERSION as LEDGER_VERSION } from '../interaction/ledger-state.mjs';
import { SLEEP_CONFIRM, readSleepConfirmInput } from './sleep-body.mjs';

export const SLEEP_EVENT = 'plugin:dsh-deep-ptc-mode/deep-sleep';
export const SLEEP_KEY = 'deepPtcSleep';
export const SLEEP_COMMAND = 'deep-ptc-sleep';
export const STATE_VERSION = 2;
export const SLEEP_PHASES = ['off', 'idle', 'running', 'done'];

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function blankSleep() {
  return { v: STATE_VERSION, on: false, phase: 'off', runs: 0, at: 0 };
}

export const records = {
  toggle: (on, at) => ({ v: STATE_VERSION, op: 'toggle', on: on === true, at }),
  /** The user started a run on the confirmation card: the task version, the round budget, the card. */
  start: ({ task, rounds, from, card, at }) => ({ v: STATE_VERSION, op: 'start', task, rounds, from, card, at }),
};

function interruptRun(state, reason) {
  if (state.phase !== 'running') return state;
  return { ...state, phase: 'idle', ended: reason };
}

export function foldSleep(state, event) {
  // The user's own message voids a run: the task card needs confirming again, and so does the run.
  if (event?.type === 'user/message' && event.data?.source?.kind === 'user' && (event.surfaceOp === undefined || event.surfaceOp === 'append')) {
    return interruptRun(state, 'void');
  }
  if (event?.type === LEDGER_EVENT && event.data?.v === LEDGER_VERSION && event.data.op === 'show' &&
      event.data.body?.kind === SLEEP_CONFIRM && readSleepConfirmInput(event.data.body).card) {
    if (state.phase === 'done') return { ...blankSleep(), on: true, phase: 'idle', at: state.at, runs: state.runs, taskOpen: true };
    return { ...state, taskOpen: true };
  }
  if (event?.type === TASK_EVENT && event.data?.v === TASK_VERSION && event.data.op === 'close' &&
      ['done', 'dropped'].includes(event.data.closed?.status)) {
    if (!state.taskOpen) return state;
    const { taskOpen, ...rest } = state;
    return state.on ? { ...rest, phase: 'done', ended: 'done' } : rest;
  }
  if (event?.type === TASK_EVENT && event.data?.op === 'draft' && event.data.draft?.requiresHostShutdown === true) {
    return interruptRun(state, 'changed');
  }
  // A new task version must never inherit another version's unattended budget.
  if (event?.type === TASK_EVENT && event.data?.op === 'confirm') return interruptRun(state, 'changed');
  if (event?.type !== SLEEP_EVENT || !isRecord(event.data)) return state;
  const record = event.data;
  const at = Number.isSafeInteger(record.at) && record.at > 0 ? record.at : state.at;
  // Releases before 2.8.2 wrote v1 records; only their switch carries over.
  if (record.op === 'toggle' && (record.v === 1 || record.v === STATE_VERSION)) {
    if (record.on === true) return state.on ? state : { ...state, on: true, phase: 'idle', at };
    const { ended: _e, task: _t, rounds: _r, from: _f, card: _c, ...rest } = state;
    return { ...rest, on: false, phase: 'off', at };
  }
  if (record.v !== STATE_VERSION) return state;
  if (record.op === 'start') {
    if (!state.on || !Number.isSafeInteger(record.task) || !Number.isSafeInteger(record.rounds)) return state;
    const { ended: _e, ...rest } = state;
    return { ...rest, phase: 'running', taskOpen: true, task: record.task, rounds: record.rounds, from: Number.isSafeInteger(record.from) ? record.from : 0,
      ...typeof record.card === 'string' ? { card: record.card } : {}, runs: state.runs + 1, at };
  }
  return state;
}

export function parseSleepState(value) {
  if (!isRecord(value) || value.v !== STATE_VERSION || typeof value.on !== 'boolean' || !SLEEP_PHASES.includes(value.phase)) throw new Error('Invalid deep sleep state');
  return value;
}

/** The continuation cap while running: the task's round count when the run started, plus its budget. */
export const runCap = state => state.phase === 'running' ? (state.from ?? 0) + state.rounds : undefined;
