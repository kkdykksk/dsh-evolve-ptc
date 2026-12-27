import { registerProjection } from '../core/layer.mjs';

export const MODEL_EVENT = 'plugin:dsh-deep-ptc-mode/model';
export const MODEL_VIEW = 'deepPtcModel';
export function modelState(id) {
  return {
    v: 1,
    id,
    threads: {},
    policy: { rev: 0, mode: 'inherit', routes: [], permission: 'consult', concurrency: 2 },
  };
}

// Fork replay carries the parent's records. Native threads and consent must never follow it.
export function foldModel(state, event) {
  const row = event?.data;
  if (event?.type !== MODEL_EVENT || !row || row.v !== 1 || !row.sessionId || row.sessionId !== state.id) return state;
  if (row.op === 'policy' && row.policy?.rev === state.policy.rev + 1) return { ...state, policy: row.policy };
  if (row.op === 'forget') return { ...state, threads: {} };
  if (!/^[a-f0-9]{64}$/u.test(row.key)) return state;
  const prior = state.threads[row.key];
  if (row.op === 'start') {
    const entry = {
      ...prior,
      provider: row.provider,
      model: row.model,
      includeHistory: row.includeHistory,
      pending: row.input,
      attempt: row.attempt,
      phase: 'running',
      tools: [],
    };
    return { ...state, threads: { ...state.threads, [row.key]: entry } };
  }
  if (!prior || prior.attempt !== row.attempt || prior.phase !== 'running') return state;
  if (row.op === 'tool')
    return {
      ...state,
      threads: {
        ...state.threads,
        [row.key]: {
          ...prior,
          tools: [...prior.tools, row.label].slice(-16),
        },
      },
    };
  if (!['finished', 'unknown', 'stopped'].includes(row.op)) return state;
  const { pending, ...entry } = prior;
  return {
    ...state,
    threads: {
      ...state.threads,
      [row.key]: {
        ...entry,
        phase: row.op,
        last: pending,
        nativeSessionId: row.op === 'finished' ? row.nativeSessionId : '',
      },
    },
  };
}

export async function modelJournal(ctx, append) {
  const projection = await registerProjection(ctx, {
    key: MODEL_VIEW,
    stateVersion: 1,
    stateSchema: {
      parse: s => {
        if (s?.v !== 1 || !s.policy || !s.threads) throw new Error('Invalid Deep Group model state.');
        return s;
      },
    },
    init: header => modelState(header.id),
    apply: foldModel,
    wire: {
      summary: false,
      viewSchema: { parse: x => x },
      view: state => ({
        policy: state.policy,
        channels: Object.values(state.threads).map(({ provider, model, phase, tools }) => ({
          provider,
          model,
          phase,
          tools,
        })),
      }),
    },
  });
  return {
    read: session => {
      const value = projection.stateOf(session);
      // A cached parent projection is never a new child's permission grant.
      return value?.id === session.id ? value : modelState(session.id);
    },
    async record(session, data) {
      await append(session, MODEL_EVENT, { ...data, sessionId: session.id, v: 1 });
    },
  };
}
