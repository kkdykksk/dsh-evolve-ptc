// Deep Group CLI detection off the host's event loop (2.8.7). detectClis spawns where.exe, reg.exe and
// PowerShell synchronously (about a second on Windows); run on the host thread that froze every
// conversation once a minute while Deep Group was in use. Here the same detection runs in a worker
// thread and the host only awaits its answer.
//
// A file of its own: after a live update, modules of the previous version may still be in memory
// (scripts/check-live-update.mjs), so new names never join an existing file.

import { Worker } from 'node:worker_threads';
import { detectClis } from './cli-detect.mjs';

const WORKER_URL = new URL('./cli-detect-worker.mjs', import.meta.url);
const DEFAULT_TIMEOUT_MS = 20_000;

/**
 * Detect the Deep Group CLIs in a worker thread.
 * @param options - `{ customPaths, timeoutMs, createWorker }`; `createWorker(url, init)` is for tests.
 * @returns the same rows as detectClis; rejects when the worker fails or times out.
 */
export function detectClisAsync({ customPaths = {}, timeoutMs = DEFAULT_TIMEOUT_MS, signal, createWorker = (url, init) => new Worker(url, init) } = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Deep Group CLI detection aborted.'));
      return;
    }
    let worker;
    try {
      // Desktop can bootstrap via --input-type=module --eval. Those flags reject a file worker (#113).
      worker = createWorker(WORKER_URL, { execArgv: [], workerData: { customPaths: plainPaths(customPaths) } });
    } catch (error) {
      reject(error);
      return;
    }
    let settled = false;
    const onAbort = () => finish(new Error('Deep Group CLI detection aborted.'));
    const finish = (error, rows) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener?.('abort', onAbort);
      try { void worker.terminate?.(); } catch { /* already gone */ }
      if (error) reject(error);
      else resolve(rows);
    };
    const timer = setTimeout(() => finish(new Error('Deep Group CLI detection timed out.')), timeoutMs);
    timer.unref?.();
    signal?.addEventListener?.('abort', onAbort, { once: true });
    worker.once('message', message => {
      if (Array.isArray(message?.clis)) finish(undefined, message.clis);
      else finish(new Error(String(message?.error ?? 'Deep Group CLI detection failed.')));
    });
    worker.once('error', error => finish(error));
    worker.once('exit', code => finish(new Error(`Deep Group CLI detection stopped (exit ${code}).`)));
  });
}

/** The worker side: one detection, posted back as `{ clis }` or `{ error }`. */
export function runDetection(customPaths) {
  try { return { clis: detectClis({ customPaths: plainPaths(customPaths) }) }; }
  catch (error) { return { error: String(error?.message ?? error) }; }
}

function plainPaths(value) {
  const out = {};
  if (value === null || typeof value !== 'object') return out;
  for (const [key, path] of Object.entries(value)) if (typeof path === 'string') out[key] = path;
  return out;
}
