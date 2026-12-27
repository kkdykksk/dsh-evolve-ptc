// File writes shared by the stores under $DSH_HOME/storages (project cards, skills, sounds).
//
// A file of its own: after a live update, modules of the previous version may still be in memory
// (scripts/check-live-update.mjs), so new names never join an existing file.
import { randomUUID } from 'node:crypto';
import { mkdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

// Windows refuses a rename over a file another process holds open for a moment, typically an antivirus
// scan or the search indexer right after the previous write: EPERM, EACCES or EBUSY. Those clear within
// milliseconds, so the rename is retried briefly before the write fails. Elsewhere these codes mean a
// real permission problem and fail at once, as before.
const TRANSIENT = new Set(['EPERM', 'EACCES', 'EBUSY']);
export const RENAME_RETRY_MS = [10, 20, 40, 80, 160, 250];
const pause = ms => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };

/**
 * renameSync that rides out a transient Windows lock on the target.
 * @param options - test seams: `rename`, `wait`, `delays`, `platform`.
 */
export function renameRetrying(from, to, { rename = renameSync, wait = pause, delays = RENAME_RETRY_MS, platform = process.platform } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      return rename(from, to);
    } catch (error) {
      if (platform !== 'win32' || !TRANSIENT.has(error?.code) || attempt >= delays.length) throw error;
      wait(delays[attempt]);
    }
  }
}

/** Write `text` to a fresh temporary file beside `path`, then rename it over `path`. */
export function atomicWrite(path, text, options) {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = path + '.' + randomUUID() + '.tmp';
  writeFileSync(temporary, text, { encoding: 'utf8', flag: 'wx' });
  try { renameRetrying(temporary, path, options); }
  catch (error) { try { unlinkSync(temporary); } catch { /* the rename failed first */ } throw error; }
}
