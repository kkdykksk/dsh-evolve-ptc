import { readFileSync } from 'node:fs';
import { resolveHost } from './host.mjs';

// DSH's semver check includes prereleases. A minimum alone admits alpha, beta and stable.
export function supportsHost(version) {
  const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)-rc\.([1-9]\d*)(?:\+[a-zA-Z0-9.-]+)?$/u.exec(version);
  return !!match && (Number(match[1]) > 0 || Number(match[2]) >= 3);
}

export function assertRcHost() {
  const url = resolveHost('@deepseek-ai/dsh-base/package.json');
  const version = url && JSON.parse(readFileSync(new URL(url), 'utf8')).version;
  if (!supportsHost(version)) throw new Error('Deep PTC 2.9 requires a DSH RC starting at 0.3.0-rc.1. Detected: ' + (version ?? 'unknown'));
}
