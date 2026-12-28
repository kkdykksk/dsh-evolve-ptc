// Calls whose failure must never escape: timer callbacks, host event listeners and fire-and-forget
// record writes.
//
// `Promise.resolve(write()).catch(…)` only catches a rejected promise. The host's appendPluginRecord
// throws synchronously ("cannot append outside a SessionStore"), and inside a timer that uncaught
// throw ended the whole host process (#49). These helpers catch both.
//
// A file of its own: after a live update, modules of the previous version may still be in memory
// (scripts/check-live-update.mjs), so new names never join an existing file.

function report(onError, error) {
  try { onError?.(error); } catch { /* the report must not throw either */ }
}

/**
 * Start `run` and settle quietly: a synchronous throw and a rejection both go to `onError`.
 * @returns a promise that never rejects (undefined after a failure).
 */
export function quietly(run, onError) {
  try {
    return Promise.resolve(run()).catch(error => { report(onError, error); return undefined; });
  } catch (error) {
    report(onError, error);
    return Promise.resolve(undefined);
  }
}

/** Run `run` now; a synchronous throw goes to `onError` instead of the caller (timer callbacks). */
export function guarded(run, onError) {
  try {
    return run();
  } catch (error) {
    report(onError, error);
    return undefined;
  }
}

/** A logger callback for `quietly` / `guarded`: `Deep PTC: <what> (<message>)` at warn level. */
export const warnWith = (logger, what) => error => logger?.warn?.('Deep PTC: %s (%s)', what, error?.message ?? String(error));
