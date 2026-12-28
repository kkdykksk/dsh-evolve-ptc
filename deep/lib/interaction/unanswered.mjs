// The ledger locks its cards synchronously in foldLedger. Other owners, such
// as workspace proposals, need a write after the session append guard exits.
// Capture their identities now: an answer or reissue may arrive in between.
import { isUserChat } from './sources.mjs';
import { ledgerRuntime } from './ledger.mjs';

export function installUnanswered(ctx, { applies }) {
  ctx.effect(() => ctx.on('session/event', (session, event) => {
    if (!session || event?.type !== 'user/message' || !isUserChat(event.data) ||
        (event.surfaceOp !== undefined && event.surfaceOp !== 'append') || !applies(session)) return;
    const pending = [];
    for (const source of ledgerRuntime.sources) {
      const rows = source.waiting(session);
      if (rows.length) pending.push({ source, rows });
    }
    if (pending.length) queueMicrotask(() => { void settle(ctx, session, pending); });
  }));
}

export async function settle(ctx, session, pending) {
  const agent = ctx.get('agents')?.get(session.id);
  if (!agent) return;
  for (const { source, rows } of pending) {
    try { await source.unanswer?.(ctx, agent, session, rows); }
    catch (error) { ctx.logger?.warn?.('Deep PTC: could not retire a pending decision (%s)', error.message); }
  }
}
