// What kind of conversation a session is, from its immutable header.
//
// A file of its own: after a live update, modules of the previous version may still be in memory
// (scripts/check-live-update.mjs), so new names never join an existing file. subagent-interaction.mjs
// keeps exporting isSubagentSession for code that imports it from there.

import { sessionKind } from './rc-host.mjs';

// Very old delegated logs had only a parent. An explicit origin always wins.
export function isSubagentSession(session) {
  const kind = sessionKind(session);
  return kind === 'subagent' ||
    (kind === 'unknown' && session?.header?.origin === undefined && !!session?.header?.parentSession);
}
