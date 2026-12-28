// Cross-platform discovery helpers for Deep Group CLI detection. Every function here is best-effort:
// it never throws, is bounded by a timeout, and returns a fallback (empty string / empty array) on any
// failure. This keeps `detectClis` exception-free so a Deep Group probe can never crash a route or the
// host. All helpers are injectable so unit tests run without touching the real filesystem, PATH, registry
// or package database.
//
// Why these exist:
//   - A GUI-launched host (Windows app, macOS Finder/Dock) inherits a PATH snapshot from launch time, so
//     `where`/`which` misses CLIs installed afterwards or added to PATH by a shell rc. We recover the real
//     PATH from the Windows registry (user + machine) and from macOS path_helper / the login shell.
//   - The Codex desktop app ships its CLI inside an MSIX package that is not on PATH and has no execution
//     alias; we resolve it through Get-AppxPackage at probe time (the path carries a version that changes
//     on update, so it is never hardcoded).

import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

const DEFAULT_TIMEOUT = 2500;

function run(command, args, { timeout = DEFAULT_TIMEOUT } = {}) {
  try {
    const result = spawnSync(command, args, { encoding: 'utf8', timeout, windowsHide: true });
    if (result.status !== 0 || typeof result.stdout !== 'string') return '';
    return result.stdout;
  } catch {
    return '';
  }
}

const firstLine = text => String(text ?? '').split(/\r?\n/u).map(line => line.trim()).filter(Boolean)[0] ?? '';
const unique = list => [...new Set(list.filter(item => typeof item === 'string' && item.trim() !== ''))];

/**
 * Windows: recover the persisted user + machine PATH from the registry. Covers "installed but the host
 * was not restarted" and custom install dirs that the installer added to PATH (e.g. `agy install --dir`).
 * @returns {string[]} directory list, empty on any failure.
 */
export function windowsPathDirs({ env = process.env } = {}) {
  const dirs = [];
  const queries = [
    ['HKCU\\Environment', 'Path'],
    ['HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment', 'Path'],
  ];
  for (const [key, value] of queries) {
    const out = run('reg.exe', ['query', key, '/v', value]);
    for (const line of out.split(/\r?\n/u)) {
      const match = line.match(/^\s*Path\s+REG_(?:EXPAND_)?SZ\s+(.*)$/iu);
      if (!match) continue;
      const expanded = match[1].trim().replace(/%([^%]+)%/gu, (_, name) =>
        env[name] ?? env[name.toUpperCase()] ?? env[name.toLowerCase()] ?? `%${name}%`);
      for (const dir of expanded.split(';')) dirs.push(dir.trim());
    }
  }
  return unique(dirs);
}

/**
 * macOS: recover PATH from path_helper (/etc/paths + /etc/paths.d), the Homebrew prefix (by arch), and
 * the login shell PATH (best-effort, bounded). A Finder/Dock-launched host otherwise sees only the minimal
 * launchd PATH, so `which` misses Homebrew/npm CLIs.
 * @returns {string[]} directory list, empty on any failure.
 */
export function macPathDirs({ env = process.env, home = homedir(), arch = process.arch } = {}) {
  const dirs = [];
  const helper = run('/usr/libexec/path_helper', ['-s']);
  const helperMatch = helper.match(/PATH="([^"]*)"/u);
  if (helperMatch) for (const dir of helperMatch[1].split(':')) dirs.push(dir.trim());
  dirs.push(arch === 'arm64' ? '/opt/homebrew/bin' : '/usr/local/bin');
  dirs.push(join(home, '.local', 'bin'));
  // Login shell PATH: rc files may print noise, so only accept a line that looks like an absolute PATH.
  const shell = env.SHELL || '/bin/zsh';
  const login = run(shell, ['-lic', 'printf %s "$PATH"'], { timeout: 3000 });
  const loginPath = login.split(/\r?\n/u).map(line => line.trim()).filter(line => line.startsWith('/')).pop();
  if (loginPath) for (const dir of loginPath.split(':')) dirs.push(dir.trim());
  return unique(dirs);
}

/**
 * Windows: resolve the Codex CLI bundled inside the Codex desktop MSIX package. The package install
 * location carries a version, so it is queried live rather than hardcoded.
 * @returns {string} absolute path to codex.exe, or '' when not installed / on any failure.
 */
export function msixCodexPath() {
  const out = run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    '(Get-AppxPackage OpenAI.Codex).InstallLocation']);
  const location = firstLine(out);
  if (!location) return '';
  return join(location, 'app', 'resources', 'codex.exe');
}

/**
 * The npm global prefix, respecting a custom prefix. Reads the fast env hint first; only spawns npm on
 * POSIX (where `npm` is directly spawnable). On Windows the standard %APPDATA%\\npm default and the
 * registry PATH fallback already cover the common cases, so no fragile npm.cmd spawn is needed.
 * @returns {string} prefix directory, or '' when unknown.
 */
export function npmGlobalRoot({ env = process.env, platform = process.platform } = {}) {
  const hint = env.npm_config_prefix || env.PREFIX || '';
  if (hint.trim()) return hint.trim();
  if (platform === 'win32') return '';
  return firstLine(run('npm', ['prefix', '-g'], { timeout: 4000 }));
}

/**
 * Build an augmented PATH for spawned CLIs: the host PATH plus discovered directories plus platform
 * defaults, de-duplicated and order-preserving. On a GUI-launched host this lets the CLI's own subprocess
 * calls (node, git, ripgrep, ...) resolve even when the inherited PATH is minimal.
 * @returns {string} a PATH string.
 */
export function augmentedPath({ platform = process.platform, env = process.env, pathDirs = [] } = {}) {
  const separator = platform === 'win32' ? ';' : ':';
  const current = String(env.PATH ?? env.Path ?? '');
  const defaults = platform === 'win32'
    ? [join(env.LOCALAPPDATA || '', 'agy', 'bin'), join(env.APPDATA || '', 'npm')]
    : ['/opt/homebrew/bin', '/usr/local/bin', join(homedir(), '.local', 'bin')];
  const parts = [...current.split(separator), ...pathDirs, ...defaults];
  return unique(parts.map(part => part.trim())).join(separator);
}

export const defaultProbes = Object.freeze({ windowsPathDirs, macPathDirs, msixCodexPath, npmGlobalRoot });