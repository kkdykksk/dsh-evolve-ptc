import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, lstatSync, statSync, rmSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

export const PREFIX = 'deep-ptc-preview-';

export const alive = pid => {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; }
};

export function killTree(pid) {
  if (!alive(pid)) return;
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true });
  else { try { process.kill(-pid, 'SIGTERM'); } catch { try { process.kill(pid, 'SIGTERM'); } catch { /* already gone */ } } }
}

/**
 * Unlink every reparse point (NTFS junction / symlink) inside a tree without
 * following it. Electron's recursive rmSync follows junctions on Windows, so
 * deleting a virtual home that links a real plugin would otherwise delete the
 * plugin's files.
 */
export function cutReparsePoints(dir) {
  let entries;
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch (error) {
    if (error?.code === 'ENOENT') return;
    throw error;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    let stat;
    try { stat = lstatSync(path); } catch (error) {
      if (error?.code === 'ENOENT') continue;
      throw error;
    }
    if (stat.isSymbolicLink()) { unlinkSync(path); continue; }
    if (stat.isDirectory()) cutReparsePoints(path);
  }
}

/**
 * Remove a tree after unlinking the reparse points inside it. A link that cannot
 * be removed aborts the delete: leaving the temporary home is better than
 * following a link into the real plugin. The path itself may be a file (the
 * copied .credentials.yaml) or a link (a copied entry that was a link in the
 * real home): a file is deleted as is, and a link loses only the link.
 */
export function removeTree(dir, options = {}) {
  let stat;
  try { stat = lstatSync(dir); } catch (error) {
    if (error?.code === 'ENOENT') return;
    throw error;
  }
  if (stat.isSymbolicLink()) { unlinkSync(dir); return; }
  if (stat.isDirectory()) cutReparsePoints(dir);
  rmSync(dir, { recursive: true, force: true, ...options });
}

/**
 * Remove virtual homes left by earlier runs whose process is gone; stop their DSH if it survived.
 * A directory without state is left alone for ten minutes (it may be starting).
 * @returns the removed directories.
 */
export function sweep(base = tmpdir(), { now = Date.now() } = {}) {
  const removed = [];
  let entries = [];
  try { entries = readdirSync(base).filter(name => name.startsWith(PREFIX)); } catch { return removed; }
  for (const name of entries) {
    const dir = join(base, name);
    let state;
    try { state = JSON.parse(readFileSync(join(dir, 'preview.json'), 'utf8')); } catch { /* unreadable or missing */ }
    if (state && alive(state.pid)) continue;
    if (!state) {
      try { if (now - statSync(dir).mtimeMs < 10 * 60_000) continue; } catch { continue; }
    }
    if (state?.childPid) killTree(state.childPid);
    try { removeTree(dir, { maxRetries: 3 }); removed.push(dir); } catch { /* in use; next sweep */ }
  }
  return removed;
}
