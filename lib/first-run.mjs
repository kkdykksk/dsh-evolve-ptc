import { createHash } from 'node:crypto';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import manifest from '../package.json' with { type: 'json' };
import { modelState } from '../deep/lib/native/model-state.mjs';
import { evolveRoot } from './paths.mjs';

// A profile can serve several windows and change ports on restart. Only a visible
// desktop client claims the notice. Never write to the installation or settings.
export function claimFirstRun({
  root = evolveRoot(),
  profile = process.env.DSH_PROFILE_DIR || process.env.DSH_PROFILE || 'desktop',
  version = manifest.version,
  installed = statSync(new URL('../', import.meta.url)).birthtimeMs,
} = {}) {
  const dir = join(root, 'first-run');
  const key = createHash('sha256').update(JSON.stringify([profile, version, installed])).digest('hex');
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, key), version, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code === 'EEXIST') return { show: false };
    throw new Error('Cannot record the first-run notice');
  }
  return { show: true, version, concurrency: modelState('').policy.concurrency };
}
