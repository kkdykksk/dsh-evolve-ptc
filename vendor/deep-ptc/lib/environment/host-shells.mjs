// The shells this machine offers, found once when the plugin loads: the executables of each family
// and the OpenSSH client. The settings page lists them; the preset resolves the selected one.
// Split from lib/index.mjs.
import { spawnSync } from 'node:child_process';
import { discoverShells, probeExecutable } from './shells.mjs';
import { findSshClient } from './ssh.mjs';

function whereExecutable(name) {
  try {
    const command = process.platform === 'win32' ? 'where.exe' : 'which';
    const result = spawnSync(command, [name], { encoding: 'utf8', timeout: 2000, windowsHide: true });
    if (result.status !== 0 || typeof result.stdout !== 'string') return [];
    return result.stdout.split(/\r?\n/u).map(line => line.trim()).filter(Boolean);
  } catch {
    return [];
  }
}

export const executableExists = path => probeExecutable(path) !== undefined;

export const discoveredShells = discoverShells({
  platform: process.platform,
  env: process.env,
  probe: probeExecutable,
  where: whereExecutable,
});

export const sshClient = findSshClient({ exists: executableExists });

export function shellFamily(environment) {
  return environment === 'powershell' || environment === 'bash' || environment === 'zsh' ? environment : '';
}
