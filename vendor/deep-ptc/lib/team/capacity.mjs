import { readFileSync } from 'node:fs';
import { resolveHost } from '../core/host.mjs';
import { ALL_MEMBER_IDS } from './members.mjs';

// Only short-lived, normalized figures. Raw account responses never enter the team log.
const MAX_AGE = 15 * 60_000;
export function capacity(value, unit, source, at = Date.now(), reset) {
  if (!Number.isFinite(value) || !['CNY','percent'].includes(unit) || (unit === 'percent' && (value < 0 || value > 100))) return;
  const until = Number.isFinite(reset) ? Math.min(at + MAX_AGE, reset) : at + MAX_AGE;
  if (until <= at) return;
  const level = value <= 0 ? 'empty' : value >= (unit === 'CNY' ? 5 : 20) ? 'ample' : 'low';
  return { value, unit, source, level, at, until };
}

export function nativeQuota(member, info, at = Date.now()) {
  if (member === 'codex') {
    const windows = [info?.primary, info?.secondary].filter(w => Number.isFinite(w?.usedPercent) &&
      w.usedPercent >= 0 && w.usedPercent <= 100 && (!w.resetsAt || w.resetsAt * 1000 > at));
    const tightest = windows.sort((a,b) => b.usedPercent - a.usedPercent)[0];
    if (tightest) return capacity(100 - tightest.usedPercent, 'percent', 'codex', at, tightest.resetsAt * 1000);
  }
  if (member === 'claude' && Number.isFinite(info?.utilization) && info.utilization >= 0 && info.utilization <= 1) {
    return capacity(Math.round((1 - info.utilization) * 1000) / 10, 'percent', 'claude', at, info.resetsAt * 1000);
  }
}

export async function deepSeekQuota(ctx, version) {
  if (!version) {
    const url = resolveHost('@deepseek-ai/dsh-base/package.json');
    if (!url) return;
    version = JSON.parse(readFileSync(new URL(url), 'utf8')).version;
  }
  const result = await ctx.get?.('deepseekAccount')?.getBalance?.({
    version, locale: Intl.DateTimeFormat().resolvedOptions().locale, timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
  });
  if (result?.status !== 'ready') return;
  const wallets = [...result.value, ...result.bonusWallets ?? []].filter(w => w.currency === 'CNY');
  if (!wallets.length || wallets.some(w => typeof w.balance !== 'string' || !w.balance.trim())) return;
  return capacity(wallets.reduce((sum, w) => sum + Number(w.balance), 0), 'CNY', 'deepseek-account');
}

export function rosterOf(state, cli, presence, quotas, now) {
  const ids = [...ALL_MEMBER_IDS, ...Object.values(state.members).filter(m => m.pairing).map(m => m.id)];
  return ids.map(id => {
    const paired = state.members[id]?.pairing;
    const awake = id === 'dsh' || (paired ? !paired.revokedAt && !!presence[id]?.online : cli?.[id]?.awake === true);
    const scopes = state.members[id]?.scopes;
    const q = quotas?.[id];
    return { id, awake, eligible: awake && (!paired || scopes.includes('report')),
      canReview: awake && (!paired || scopes.includes('review')), busy: cli?.[id]?.status === 'running',
      ...(q?.until > now ? { quota: q } : {}) };
  });
}
