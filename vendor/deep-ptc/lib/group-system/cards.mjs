// Card acknowledgements are independent of transport, ACLs and work-item verdicts.
const terminal = new Set(['cancelled', 'rejected', 'expired', 'dismissed']);
const level = { open: 0, acknowledged: 1, completed: 2 };

export function targetsOf(card) {
  return card.to === 'all' ? Object.keys(card.deliveries ?? {}).filter(id => id !== card.from) : [card.to];
}

export function visibleCard(card, member, epoch) {
  return card.kind !== 'cli_approval' && (card.epoch === undefined || epoch === undefined || card.epoch === epoch) &&
    (card.from === member || card.to === member || (card.to === 'all' && targetsOf(card).includes(member)));
}

export function inboxCard(card, member, epoch) {
  if (!visibleCard(card, member, epoch) || card.from === member || terminal.has(card.status) ||
    card.status === 'pending_auth') return false;
  if (card.receipts?.[member]) return false;
  return card.to === 'all' || !['completed', 'acknowledged'].includes(card.status);
}

export function applyReceipt(card, reply) {
  const ids = targetsOf(card);
  if (terminal.has(card.status) || !ids.includes(reply.from) || !level[reply.status]) return card;
  const previous = card.receipts?.[reply.from];
  if (previous && level[previous.status] >= level[reply.status]) return card;
  const receipts = { ...card.receipts, [reply.from]: { status: reply.status, at: reply.at } };
  const status = ids.every(id => receipts[id]?.status === 'completed') ? 'completed'
    : ids.every(id => receipts[id]) ? 'acknowledged' : card.to === 'all' ? 'open' : card.status;
  return { ...card, receipts, status };
}

export function cardsFor(state, member) {
  return (state?.cards ?? []).filter(c => visibleCard(c, member, state.contextEpoch));
}

export function grantsFor(state, member) {
  return Object.values(state?.authorizations ?? {}).filter(r => r.from === member || r.to === member);
}

// The native ledger owns UI decisions. Joining immutable references at read time
// keeps the board truthful even after reconnect without re-running a button.
export function withLedger(state, ledger) {
  if (!ledger || !state.cards.some(c => c.ledgerRev)) return state;
  const latest = new Map(ledger.versions.map(v => [v.id,v]));
  const cards = state.cards.map(c => {
    if (!c.ledgerRev) return c;
    const entry = latest.get(c.ledgerCardId);
    if (entry?.rev !== c.ledgerRev || c.epoch !== state.contextEpoch) return { ...c, status:'expired' };
    if (entry.phase === 'stopped' || entry.phase === 'answered') {
      return { ...c, status:'completed', receipts:{ user:{ status:'completed' } } };
    }
    if (entry.phase === 'failed') return { ...c, status:'failed' };
    if (['dismissed','unanswered'].includes(entry.phase)) return { ...c, status:'cancelled' };
    return c;
  });
  return { ...state, cards };
}
