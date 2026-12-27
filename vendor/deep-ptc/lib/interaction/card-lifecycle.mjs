// This pure module also ships in the client bundle. A session owns its ledger.
// id identifies the subject, rev identifies the issue, posted orders it against
// chat, and anchor only determines where to render it. Titles carry no identity.
export function createCardLifecycle() {
  const mainOnly = new Set(['task-ask', 'task-confirm', 'task-adjust', 'sleep-confirm']);
  const waitsFor = card => (card.kind ?? 'card') !== 'card' || !!card.actions?.length;
  const isWaiting = card => card.phase === 'stopping' || (card.phase === 'open' && !card.result && waitsFor(card));

  function latestVersions(state) {
    const latest = new Map();
    for (const card of state?.versions ?? []) {
      const prior = latest.get(card.id);
      if (!prior || card.rev > prior.rev) latest.set(card.id, card);
    }
    return latest;
  }

  function readOnly(state, card) {
    if ((state.side || state.delegated) && !(card.posted >= (state.own ?? 0))) return state.side ? 'side-inherited' : 'subagent';
    if (state.side && mainOnly.has(card.kind)) return 'side-readonly';
  }

  function archivedReason(state, card, latest = latestVersions(state)) {
    if (!card) return 'unknown';
    const reason = readOnly(state, card);
    if (reason) return reason;
    if (card.phase === 'unanswered') return 'unanswered';
    if (latest.get(card.id)?.rev !== card.rev) return 'superseded';
    if (card.phase === 'dismissed') return 'dismissed';
    if (card.turn !== state.turn && !isWaiting(card)) return 'earlier-turn';
    if (card.phase === 'stopping') return 'running';
    if (card.phase !== 'open') return 'settled';
  }

  function waiting(state) {
    return [...latestVersions(state).values()].filter(card => !readOnly(state, card) && isWaiting(card))
      .sort((a, b) => a.rev - b.rev);
  }

  // Only unanswered inputs are retired. A button that is already executing
  // must retain its real outcome, and a display remains visible.
  function interrupt(state, seq) {
    const pending = new Set(waiting(state).filter(card => card.phase === 'open' && card.posted < seq));
    if (!pending.size) return state;
    const interruption = { seq, cards: [...pending].map(({ id, rev, kind }) => ({ id, rev, kind })) };
    return { ...state, interruption, versions: state.versions.map(card => pending.has(card)
      ? { ...card, phase: 'unanswered', interruptedAt: seq } : card) };
  }

  function closeTask(state, closed) {
    // Leave the deciding card to record its own receipt. Unrelated questions
    // and already running actions are independent of the task's authority.
    const obsolete = new Set(waiting(state).filter(card => mainOnly.has(card.kind) && card.id !== closed.card));
    if (!obsolete.size) return state;
    return { ...state, versions: state.versions.map(card => obsolete.has(card) ? { ...card, phase: 'dismissed' } : card) };
  }

  return { waitsFor, isWaiting, latestVersions, archivedReason, waiting, interrupt, closeTask };
}
