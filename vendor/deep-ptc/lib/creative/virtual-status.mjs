// The virtual DSH's state file as the panel and the tool read it: where it is, what it says, and the
// correction when the recorded process is gone.
// Split from lib/virtual-dsh.mjs, which still exports readStatus and stateFile.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { alive, dshHome } from './preview.mjs';

export const LIVE = ['preparing', 'installing', 'adding package', 'starting', 'running', 'restarting'];
export const stateFile = (home = dshHome()) => join(home, 'storages', 'deep-ptc-virtual-dsh.json');

export function readState(file) {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return undefined; }
}

export const addedFile = root => join(root, 'added.json');
export const readAdded = root => { try { return JSON.parse(readFileSync(addedFile(root), 'utf8')); } catch { return []; } };

/** What the panel and the tool see: the state file, corrected when its process is gone. */
export function readStatus(file = stateFile()) {
  const state = readState(file);
  if (state === undefined) return { state: 'stopped' };
  const live = LIVE.includes(state.state);
  if (live && !alive(state.pid)) return { state: state.error ? 'failed' : 'stopped', error: state.error ?? null };
  const root = live && state.root && existsSync(state.root) ? state.root : null;
  return { state: state.state ?? 'stopped', url: live ? state.url ?? null : null, error: state.error ?? null,
    package: state.package ?? null, root, added: root ? readAdded(root) : [] };
}
