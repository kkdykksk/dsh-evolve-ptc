// Account responses stay in memory. Persist just the outstanding restriction for
// each source/window, independent of the display cache. No provider polling.
import { capacity, nativeQuota } from '../team/capacity.mjs';
import { patch } from './commands.mjs';

export function samples(id, info, at) {
  if (!info) return [];
  if (id === 'codex') return ['primary','secondary'].flatMap(key => {
    const w = info[key];
    const q = nativeQuota(id, { [key]:w }, at);
    return q ? [{ ...q, window: key, ...(w.resetsAt ? { resetAt: w.resetsAt * 1000 } : {}) }] : [];
  });
  if (id === 'claude') {
    const quota = nativeQuota(id, info, at);
    const blocked = ['rejected','blocked'].includes(info.status);
    const q = blocked ? capacity(0,'percent','claude',at) : quota;
    if (!q) return [];
    const window = typeof info.rateLimitType === 'string' && /^[\w-]{1,40}$/u.test(info.rateLimitType) ? info.rateLimitType : 'main';
    return [{ ...q, window, ...(Number.isFinite(info.resetsAt) ? { resetAt: info.resetsAt * 1000 } : {}) }];
  }
  return [];
}

export function monitorQuota({ service, notify, now = () => Date.now() }) {
  const all = new WeakMap();
  function table(session) {
    let cache = all.get(session);
    if (!cache) all.set(session, cache = new Map());
    return cache;
  }
  function current(session) {
    const result = {};
    const time = now();
    for (const [member, entries] of table(session)) {
      const list = [...entries.values()].filter(q => q.until > time);
      // A tight window wins. Never add different units.
      const bySeverity = { empty:0, low:1, ample:2 };
      const choices = list.sort((a,b) => bySeverity[a.level] - bySeverity[b.level] ||
        (a.unit === b.unit ? a.value - b.value : 0) || b.at - a.at);
      if (choices.length) result[member] = { ...choices[0], until: Math.min(...choices.map(q => q.until)), windows: choices };
    }
    return result;
  }
  async function update(session, id, observations = [], clear) {
    const cache = table(session);
    const rows = cache.get(id) ?? new Map();
    cache.set(id, rows);
    if (clear) for (const [key, q] of rows) if (clear === 'all' || clear === q.source) rows.delete(key);
    const changes = [];
    for (const q of observations) {
      if (!q || q.at > now() || q.until <= now()) continue;
      const key = q.source + ':' + (q.window ?? 'main');
      const prior = rows.get(key);
      if (prior && prior.at > q.at) continue;
      rows.set(key, q);
      changes.push({ key, q });
    }
    if (changes.length) await service().transact(session, 'system.limit', state => {
      const previous = state.system?.limits?.[id] ?? {};
      const next = { ...previous };
      for (const { key, q } of changes) {
        if (next[key]?.at > q.at) continue;
        if (q.level === 'empty') {
          const retryAt = Math.max(next[key]?.retryAt ?? 0, q.resetAt ?? 0);
          if (!next[key] || next[key].retryAt !== retryAt) next[key] = { at: q.at, retryAt };
        } else if (next[key] && q.at >= next[key].retryAt) delete next[key];
      }
      if (JSON.stringify(previous) === JSON.stringify(next)) return;
      return { changes: [patch('limits', id, next)] };
    });
    notify(session);
  }
  return { current, update, release: session => all.delete(session) };
}
