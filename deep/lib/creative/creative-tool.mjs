// Deep PTC preset row for the conversation-scoped deep creative mode.
//
// The profile-level layer normally installs first. This row is the same installation at preset scope:
// it guarantees the command and projection exist in every Evolve PTC session even when the profile
// child is not ready at boot. Whichever installs first owns the global handle; the other is a no-op.

import { creativeReady, installRoot } from './creative-state.mjs';
import { sessionRecords } from '../tools/tool-state.mjs';

export const name = 'deep-ptc-creative-tool';
export const inject = ['commands', 'sessionProjections'];

export function apply(ctx) {
  if (creativeReady()) return;
  void installRoot(ctx, sessionRecords).catch(error => ctx.logger?.warn?.('Deep PTC: the conversation creative layer is off (%s)', error.message));
}
