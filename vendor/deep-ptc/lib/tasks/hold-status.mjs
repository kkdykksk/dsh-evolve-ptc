// Shared by the model reminder, task read/pause and execution gates.
import { taskStatus } from './task-state.mjs';

export function holdStatus(state, waiting = []) {
  if (!state.hold) return undefined;
  const pending = waiting.some(card => card.to !== 'parent');
  const reconfirm = taskStatus(state) === 'was-confirmed';
  const blockedBy = pending ? 'waiting-card' : reconfirm ? 'need-reconfirm' : null;
  const next = [
    'Chat (including “continue” or “继续”) and card confirmation never release a hold.',
    blockedBy ? 'Resume is disabled. Do not ask the user to click it.' : 'Only the user can resume from the panel or TUI.',
    pending ? 'Wait for the pending card answer first. Do not send a duplicate card. Recheck with task action=read.' :
      reconfirm ? 'To continue, first use task action=keep for unchanged scope or task action=adjust for changes. Wait for the user to confirm or apply, then wait for their separate Resume.' : '',
  ].filter(Boolean).join(' ');
  return { paused: true, resumeEnabled: !blockedBy, blockedBy, next };
}
