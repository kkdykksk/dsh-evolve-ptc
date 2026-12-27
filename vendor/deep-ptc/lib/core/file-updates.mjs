import { setTimeout as delay } from 'node:timers/promises';
import { RENAME_RETRY_MS } from './files.mjs';

// Serialize read/modify/replace per file. Retry the whole operation so a lock
// never leaves us holding stale contents while another writer changes the file.
// The operation must have no external side effects before the final rename.
const pending = new Map();
const transient = new Set(['EPERM', 'EACCES', 'EBUSY']);

export function updateFile(path, update, { platform = process.platform, wait = delay } = {}) {
  const previous = pending.get(path) ?? Promise.resolve();
  const next = previous.catch(() => {}).then(async () => {
    for (let attempt = 0; ; attempt++) {
      try { return update({ delays: [] }); }
      catch (error) {
        if (platform !== 'win32' || !transient.has(error.code) || attempt >= RENAME_RETRY_MS.length) throw error;
        await wait(RENAME_RETRY_MS[attempt]);
      }
    }
  }).finally(() => {
    if (pending.get(path) === next) pending.delete(path);
  });
  pending.set(path, next);
  return next;
}
