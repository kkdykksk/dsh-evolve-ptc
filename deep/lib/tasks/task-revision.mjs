// Read task revisions independently of the human-readable card layout.
import { CARD_SOURCE } from '../interaction/sources.mjs';
import { TASK_CONFIRM } from './task-bodies.mjs';
import { messageContent } from './brief-text.mjs';

const RESULT_PREFIX = '[Deep PTC result] ';

/** Only the second line is the receipt. Never scan user-entered answers for tags. */
function readReceipt(text) {
  const line = text.split('\n', 2)[1];
  if (!line?.startsWith(RESULT_PREFIX)) return undefined;
  try {
    const receipt = JSON.parse(line.slice(RESULT_PREFIX.length));
    return receipt?.v === 1 ? receipt : undefined;
  } catch { return undefined; }
}

// The displayed revision also contains old task text and instructions. Only the
// validated answers from a card-source receipt are the user's own words.
export function revisionText(data, content = messageContent(data)) {
  if (data?.source?.kind !== CARD_SOURCE) return undefined;
  const receipt = readReceipt(content);
  if (receipt?.kind !== TASK_CONFIRM || receipt.event !== 'revision-requested' || receipt.answers?.decision !== 'revise') return undefined;
  const { note, notes } = receipt.answers;
  const perItem = notes && typeof notes === 'object' && !Array.isArray(notes) ? Object.values(notes) : [];
  return [note, ...perItem].filter(value => typeof value === 'string' && value.trim()).join('\n');
}

/** The latest request for changes remains actionable until the next confirmation or close. */
export function pendingRevision(state) {
  const since = Math.max(state.since ?? -1, state.versions.at(-1)?.seq ?? -1);
  return state.messages.findLast(message => message.revision && message.seq > since);
}
