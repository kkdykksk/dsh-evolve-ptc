/** 用户插话即可结束等待：监听 session inbox 的真实用户消息，唤醒正在等待的 shell/job/提问。 */
import { AsyncLocalStorage } from 'node:async_hooks';

export const YIELD_GRACE_MS = 2000;
const calls = new AsyncLocalStorage();

export function steeringPending(agent) {
  const nextStep = agent?.inbox?.nextStep;
  if (!nextStep || typeof nextStep.some !== 'function') return false;
  return nextStep.some(message => message?.source?.kind === 'user');
}

export function steeringWatch(ctx) {
  const waiters = new Map();
  const wake = agentId => {
    const set = waiters.get(agentId);
    if (!set) return;
    for (const fn of [...set]) {
      try {
        fn();
      } catch {
        // 单个等待唤醒失败不影响其它等待。
      }
    }
  };
  try {
    const off = ctx.on('agent/inbox/inserted', payload => {
      const message = payload?.message;
      const agent = payload?.agent;
      if (!agent || !message) return;
      if (message?.source?.kind !== 'user') return;
      const next = agent.inbox?.nextStep;
      const pending = next && typeof next.some === 'function' ? next.some(entry => entry === message || entry?.id === message.id) : true;
      if (pending) wake(agent.id);
    });
    const dispose = () => {
      try {
        if (typeof off === 'function') off();
      } catch {
        // 已释放。
      }
      waiters.clear();
    };
    return {
      next(agent) {
        let resolveFn;
        const promise = new Promise(resolve => {
          resolveFn = resolve;
        });
        const entry = () => resolveFn();
        const id = agent?.id;
        if (id === undefined || id === null) return { promise, dispose() {} };
        let set = waiters.get(id);
        if (!set) {
          set = new Set();
          waiters.set(id, set);
        }
        set.add(entry);
        return {
          promise,
          dispose() {
            const current = waiters.get(id);
            if (!current) return;
            current.delete(entry);
            if (current.size === 0) waiters.delete(id);
          },
        };
      },
      dispose,
    };
  } catch {
    return { next: () => ({ promise: new Promise(() => {}), dispose() {} }), dispose() {} };
  }
}

/** 在 tool.execute 外包一层 AsyncLocalStorage，让 jobs 代理认得「这是本工具自己的等待」。 */
export function steerableTool(definition, finish = value => value) {
  if (!definition || typeof definition.execute !== 'function') return definition;
  return {
    ...definition,
    async execute(args, exec) {
      const call = { exec, started: Date.now(), yieldedAt: undefined };
      const value = await calls.run(call, () => definition.execute(args, exec));
      return call.yieldedAt === undefined ? value : finish(value, call.yieldedAt - call.started);
    },
  };
}

/** 被用户插话提前 promoted 的前台命令报告真实已等时间，而不是完整 timeout。 */
export function finishPromoted(value, elapsedMs) {
  return value?.kind === 'promoted' ? { ...value, timeoutMs: Math.max(1, elapsedMs) } : value;
}

export function steerableJobs(jobs, watch) {
  if (!jobs || typeof jobs.wait !== 'function' || !watch) return jobs;
  return new Proxy(jobs, {
    get(target, key) {
      if (key === 'wait') {
        return (id, timeoutMs, owner, signal) => steerableWait(target, watch, id, timeoutMs, owner, signal);
      }
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

async function steerableWait(jobs, watch, id, timeoutMs, owner, signal) {
  const call = calls.getStore();
  const agent = call?.exec?.agent;
  // 杀掉命令后的收尾等待没有 signal，保持原语义。
  if (agent === undefined || signal === undefined || signal !== call.exec.signal || agent.id !== owner) {
    return jobs.wait(id, timeoutMs, owner, signal);
  }
  const yieldToUser = () => {
    call.yieldedAt ??= Date.now();
    return jobs.wait(id, Math.min(timeoutMs, YIELD_GRACE_MS), owner, signal);
  };
  if (steeringPending(agent)) return yieldToUser();
  const local = new AbortController();
  const forward = () => local.abort(signal.reason);
  signal.addEventListener?.('abort', forward, { once: true });
  const steered = watch.next(agent);
  try {
    const waited = Promise.resolve(jobs.wait(id, timeoutMs, owner, local.signal)).then(view => ({ view }));
    waited.catch(() => {});
    const outcome = await Promise.race([waited, steered.promise.then(() => ({ steered: true }))]);
    if (!outcome.steered) return outcome.view;
    local.abort('user message');
    return yieldToUser();
  } finally {
    steered.dispose();
    signal.removeEventListener?.('abort', forward);
  }
}
