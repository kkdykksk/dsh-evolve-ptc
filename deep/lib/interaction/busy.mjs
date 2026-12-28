// Work the conversation waits for that is not the user: a long virtual DSH operation started from
// run_code. While it runs, the next model step waits for its result (or for the user's own message),
// the way the step after a card waits for the user (lib/interaction/gate.mjs). Nothing here blocks
// tools: only a card that waits for the user does.

export const busyRuntime = { sources: new Set() };

/** Register `sessionId → boolean`: whether that source still works for the conversation. Returns a disposer. */
export function registerBusy(source) {
  busyRuntime.sources.add(source);
  return () => { busyRuntime.sources.delete(source); };
}

export function isBusy(session, runtime = busyRuntime) {
  for (const source of runtime.sources) {
    try { if (source(session.id)) return true; } catch { /* a failing source holds nothing */ }
  }
  return false;
}
