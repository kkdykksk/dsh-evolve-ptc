// Local CLI discovery for Deep Group: finds Codex, Claude Code, Antigravity and OpenCode installed on
// this machine, on Windows and macOS/Linux. Purely injectable so tests run without touching the host
// filesystem, PATH, registry or package database.
//
// Discovery is layered, highest priority first:
//   1. an explicit override (DEEP_GROUP_<ID>_PATH env, then the persisted `customPaths` config) — the
//      guarantee for arbitrary custom install locations;
//   2. the process PATH;
//   3. the recovered real PATH (Windows registry user+machine; macOS path_helper / login shell) — covers
//      "installed but the GUI host was not restarted" and custom dirs added to PATH;
//   4. vendor default install dirs, the Codex desktop MSIX package, and the npm global prefix.
// Every probe is exception-free (see platform-probe.mjs), so detection can never crash a route or host.

import { accessSync, closeSync, constants, openSync, readSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, resolve, win32, posix } from 'node:path';
import { createRequire } from 'node:module';
import { defaultProbes } from './platform-probe.mjs';
import { CLI_MEMBER_IDS } from '../team/members.mjs';

// Build candidate paths with the TARGET platform's separator, not the host's, so discovery is correct
// (and unit-testable) when simulating another OS.
const joiner = platform => (platform === 'win32' ? win32.join : posix.join);

export const CLI_IDS = CLI_MEMBER_IDS;

export const CLI_META = Object.freeze({
  codex: { id: 'codex', name: 'Codex', tabZh: 'Codex 对话', tabEn: 'Codex Chat', vendor: 'OpenAI' },
  claude: { id: 'claude', name: 'Claude Code', tabZh: 'Claude 对话', tabEn: 'Claude Chat', vendor: 'Anthropic' },
  antigravity: { id: 'antigravity', name: 'Antigravity', tabZh: 'Antigravity 对话', tabEn: 'Antigravity Chat', vendor: 'Google' },
  opencode: { id: 'opencode', name: 'OpenCode', tabZh: 'OpenCode 对话', tabEn: 'OpenCode Chat', vendor: 'Anomaly' },
});

function isFile(path) {
  try {
    if (!statSync(path).isFile()) return false;
    accessSync(path, process.platform === 'win32' || transportFor(path) === 'node-script' ? constants.R_OK : constants.X_OK);
    return true;
  } catch { return false; }
}

// Keep Unicode paths intact, including on Windows hosts with a non-UTF-8 console.
// Never pick up a workspace-local namesake through an empty or relative PATH entry.
function absolutePath(raw, platform, home) {
  if (typeof raw !== 'string') return '';
  let value = raw.trim().replace(/^(["'])(.*)\1$/u, '$2');
  if (home && /^~[\\/]/u.test(value)) value = home + value.slice(1);
  if (platform === 'win32') return /^(?:[A-Za-z]:[\\/]|[\\/]{2}[^\\/])/u.test(value) ? value : '';
  return posix.isAbsolute(value) ? value : '';
}

function dshCodexCandidates({ env, home, platform }) {
  const out = [];
  const join = joiner(platform);
  // 1. Package-local @openai/codex inside current Node module tree (e.g. DSH desktop profile).
  try {
    const req = createRequire(import.meta.url);
    const pkgPath = req.resolve('@openai/codex/package.json');
    out.push({ path: resolve(dirname(pkgPath), 'bin', 'codex.js'), transport: 'node-script', source: 'dsh-bundled' });
  } catch { /* not in immediate node_modules */ }
  // 2. DSH_HOME profiles (desktop / web) where @deepseek-ai/dsh-subagent-codex installs @openai/codex.
  const dshHome = env.DSH_HOME || join(home, '.dsh');
  for (const profile of ['desktop', 'web']) {
    const base = join(dshHome, 'profiles', profile, 'node_modules');
    if (platform === 'win32') {
      out.push({ path: join(base, '@openai', 'codex-win32-x64', 'vendor', 'x86_64-pc-windows-msvc', 'bin', 'codex.exe'), transport: 'binary', source: 'dsh-profile' });
      out.push({ path: join(base, '@openai', 'codex', 'bin', 'codex.js'), transport: 'node-script', source: 'dsh-profile' });
      out.push({ path: join(base, '.bin', 'codex.cmd'), transport: 'binary', source: 'dsh-profile' });
    } else {
      out.push({ path: join(base, '@openai', 'codex', 'bin', 'codex.js'), transport: 'node-script', source: 'dsh-profile' });
      out.push({ path: join(base, '.bin', 'codex'), transport: 'binary', source: 'dsh-profile' });
    }
  }
  return out;
}

const winSuffixes = ['.exe', '.cmd', '.bat', ''];
const posixSuffixes = [''];
const suffixesFor = platform => (platform === 'win32' ? winSuffixes : posixSuffixes);
const namesFor = id => id === 'antigravity' ? ['agy', 'antigravity'] : [id];

function overridesFor(id, { env, customPaths, platform, home }) {
  const candidates = [];
  for (const [source, raw] of [['env', env['DEEP_GROUP_' + id.toUpperCase() + '_PATH']], ['config', customPaths?.[id]]]) {
    const path = absolutePath(raw, platform, home);
    if (!path) continue;
    candidates.push({ path, source });
    // Only inspect the selected directory and its bin child. Do not scan unrelated folders.
    const dirs = [path, joiner(platform)(path, 'bin')];
    for (const name of namesFor(id)) candidates.push({ name, dirs, source });
  }
  return candidates;
}

function candidateList(id, { platform, env, home, pathDirs, msixCodex, npmRoot }) {
  const candidates = [];
  const join = joiner(platform);
  const localAppData = env.LOCALAPPDATA || join(home, 'AppData', 'Local');
  const appData = env.APPDATA || join(home, 'AppData', 'Roaming');
  const win = platform === 'win32';
  const names = namesFor(id);
  const npmBin = npmRoot ? (win ? join(npmRoot, `${id === 'antigravity' ? 'agy' : id}.cmd`) : join(npmRoot, 'bin', id === 'antigravity' ? 'agy' : id)) : '';

  // Process PATH first, then the recovered real PATH directories.
  for (const name of names) candidates.push({ name, source: 'path' });
  if (pathDirs.length) for (const name of names) candidates.push({ name, dirs: pathDirs, source: 'path-registry' });

  if (id === 'codex') {
    if (win && msixCodex !== '') candidates.push({ path: msixCodex, transport: 'binary', source: 'msix-desktop' });
    candidates.push(...dshCodexCandidates({ env, home, platform }));
    if (npmBin) candidates.push({ path: npmBin, transport: win ? 'binary' : 'binary', source: 'npm-global' });
    if (win) {
      candidates.push(
        { path: join(appData, 'npm', 'codex.cmd'), transport: 'binary', source: 'npm-global' },
        { path: join(appData, 'npm', 'node_modules', '@openai', 'codex', 'bin', 'codex.js'), transport: 'node-script', source: 'npm-global' },
        { path: join(home, '.local', 'bin', 'codex.exe'), transport: 'binary', source: 'local-bin' },
      );
    } else {
      candidates.push(
        { path: join(home, '.local', 'bin', 'codex'), transport: 'binary', source: 'local-bin' },
        { path: '/usr/local/bin/codex', transport: 'binary', source: 'system' },
        { path: '/opt/homebrew/bin/codex', transport: 'binary', source: 'homebrew' },
      );
    }
  } else if (id === 'claude') {
    if (npmBin) candidates.push({ path: npmBin, transport: 'binary', source: 'npm-global' });
    if (win) {
      candidates.push(
        { path: join(home, '.local', 'bin', 'claude.exe'), transport: 'binary', source: 'local-bin' },
        { path: join(home, '.claude', 'local', 'claude.exe'), transport: 'binary', source: 'claude-local' },
        { path: join(appData, 'npm', 'claude.cmd'), transport: 'binary', source: 'npm-global' },
        { path: join(appData, 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js'), transport: 'node-script', source: 'npm-global' },
      );
    } else {
      candidates.push(
        { path: join(home, '.local', 'bin', 'claude'), transport: 'binary', source: 'local-bin' },
        { path: join(home, '.claude', 'local', 'claude'), transport: 'binary', source: 'claude-local' },
        { path: '/usr/local/bin/claude', transport: 'binary', source: 'system' },
        { path: '/opt/homebrew/bin/claude', transport: 'binary', source: 'homebrew' },
      );
    }
  } else if (id === 'opencode') {
    const command = win ? 'opencode.exe' : 'opencode';
    candidates.push({ path: join(home, '.opencode', 'bin', command), source: 'opencode-home' });
    if (npmBin) candidates.push({ path: npmBin, source: 'npm-global' });
    candidates.push({ path: join(home, '.local', 'bin', command), source: 'local-bin' });
    if (win) {
      candidates.push(
        { path: join(appData, 'npm', 'opencode.cmd'), source: 'npm-global' },
        { path: join(home, 'scoop', 'shims', command), source: 'scoop' },
        { path: join(localAppData, 'Microsoft', 'WinGet', 'Links', command), source: 'winget' },
      );
    } else {
      candidates.push(
        { path: '/usr/local/bin/opencode', source: 'system' },
        { path: '/opt/homebrew/bin/opencode', source: 'homebrew' },
      );
    }
  } else if (id === 'antigravity') {
    if (win) {
      candidates.push(
        { path: join(localAppData, 'agy', 'bin', 'agy.exe'), transport: 'binary', source: 'agy-default' },
        { path: join(home, '.local', 'bin', 'agy.exe'), transport: 'binary', source: 'local-bin' },
        { path: join(home, '.gemini', 'antigravity', 'bin', 'agy.exe'), transport: 'binary', source: 'agy-home' },
        { path: join(home, '.gemini', 'antigravity', 'bin', 'agy.cmd'), transport: 'binary', source: 'agy-home' },
        { path: join(localAppData, 'Programs', 'antigravity', 'bin', 'agy.exe'), transport: 'binary', source: 'agy-app' },
        { path: join(localAppData, 'Programs', 'antigravity', 'bin', 'antigravity.cmd'), transport: 'binary', source: 'agy-app' },
        { path: join(appData, 'npm', 'agy.cmd'), transport: 'binary', source: 'npm-global' },
        { path: join(localAppData, 'Programs', 'antigravity', 'Antigravity.exe'), transport: 'desktop-app', source: 'agy-desktop', appOnly: true },
      );
    } else {
      candidates.push(
        { path: join(home, '.local', 'bin', 'agy'), transport: 'binary', source: 'local-bin' },
        { path: join(home, '.gemini', 'antigravity', 'bin', 'agy'), transport: 'binary', source: 'agy-home' },
        { path: '/usr/local/bin/agy', transport: 'binary', source: 'system' },
        { path: '/opt/homebrew/bin/agy', transport: 'binary', source: 'homebrew' },
      );
    }
    if (npmBin) candidates.push({ path: npmBin, transport: 'binary', source: 'npm-global' });
  }
  return candidates;
}

function transportFor(path) {
  return /\.(c|m)?js$/iu.test(path) ? 'node-script' : 'binary';
}

function readHeader(path) {
  const fd = openSync(path, 'r');
  try {
    const bytes = Buffer.alloc(4096);
    return bytes.subarray(0, readSync(fd, bytes));
  } finally { closeSync(fd); }
}

// Both npm packages expose the same shim. Follow only its declared native target so a
// second installation cannot silently switch versions or require an extra cmd.exe process.
function openCodeNpmEntry(path, exists, header) {
  const target = header.toString('utf8').match(/^@?"(?:%~dp0|%dp0%\\)((?:node_modules|\.\.)\\(?:@opencode\\cli|opencode-ai)\\bin\\opencode\.exe)"\s+%\*\s*$/imu);
  if (!target) return path;
  const exe = win32.join(win32.dirname(path), target[1]);
  return exists(exe) ? exe : path;
}

// PE32 and PE32+ both place Subsystem at byte 68 of the optional header.
function windowsSubsystem(bytes) {
  if (bytes.length < 64 || bytes.readUInt16LE(0) !== 0x5a4d) return;
  const pe = bytes.readUInt32LE(0x3c);
  const offset = pe + 4 + 20 + 68;
  if (offset + 2 <= bytes.length && bytes.readUInt32LE(pe) === 0x4550) return bytes.readUInt16LE(offset);
}

// Windows Desktop used the same executable name as the standalone CLI. Do not launch
// it to test its version. Prefer the separately named CLI if the install includes one.
function openCodeEntry(path, platform, exists, headerOf) {
  if (platform !== 'win32') return /\/OpenCode\.app\/Contents\/MacOS\/opencode(?:-desktop)?$/iu.test(path) ? '' : path;
  const file = win32.basename(path).toLowerCase();
  if (!['opencode.exe', 'opencode-desktop.exe', 'opencode.cmd'].includes(file)) return path;
  let header;
  try { header = headerOf(path); } catch { header = Buffer.alloc(0); }
  if (file === 'opencode.cmd') return openCodeNpmEntry(path, exists, header);
  const subsystem = windowsSubsystem(header);
  if (subsystem === 3 && file === 'opencode.exe') return path;
  const dir = win32.dirname(path);
  const bundled = [win32.join(dir, 'opencode-cli.exe'), win32.join(dir, 'resources', 'opencode-cli.exe')].find(exists);
  if (bundled) return bundled;
  if (subsystem === 2 || file === 'opencode-desktop.exe') return '';
  if (/[\\/](?:Programs[\\/](?:OpenCode|@opencodedesktop|ai\.opencode\.desktop)|AppData[\\/]Local[\\/]OpenCode)$/iu.test(dir)) return '';
  return path;
}

/**
 * Probe one CLI. Never throws: an unknown id is the only error.
 * @returns `{ id, name, tabZh, tabEn, vendor, available, appOnly, path, transport, source, note }`.
 */
export function detectCli(id, {
  platform = process.platform, env = process.env, home = homedir(), exists = isFile, where,
  customPaths = {}, probes = defaultProbes, pathDirs, msixCodex, npmRoot,
  headerOf = exists === isFile ? readHeader : () => Buffer.alloc(0),
} = {}) {
  const meta = CLI_META[id];
  if (!meta) throw new Error(`Unknown Deep Group CLI: ${id}`);

  // Shared probe results may be precomputed by detectClis (so probes run once for all CLIs).
  let dirs = pathDirs;
  let msix = msixCodex;
  let npm = npmRoot;
  try {
    if (dirs === undefined) dirs = platform === 'win32' ? probes.windowsPathDirs({ env }) : platform === 'darwin' ? probes.macPathDirs({ env, home }) : [];
    if (npm === undefined) npm = probes.npmGlobalRoot({ env, platform });
  } catch { dirs = dirs ?? []; msix = msix ?? ''; npm = npm ?? ''; }
  dirs = Array.isArray(dirs) ? dirs : [];

  const overrides = overridesFor(id, { env, customPaths, platform, home });

  const list = [...overrides, ...candidateList(id, { platform, env, home, pathDirs: dirs, msixCodex: msix, npmRoot: npm })];
  const suffixes = suffixesFor(platform);
  const pjoin = joiner(platform);

  let appFallback;
  const pathDirsFromEnv = String(env.PATH ?? env.Path ?? '').split(platform === 'win32' ? ';' : ':');
  function* paths(entry) {
    if (entry.source === 'msix-desktop' && entry.path === undefined) {
      try { yield probes.msixCodexPath(); } catch { /* continue with npm candidates */ }
      return;
    }
    if (!entry.name) { yield entry.path; return; }
    if (!entry.dirs && where) { yield* where(entry.name, platform) ?? []; return; }
    for (const raw of entry.dirs ?? pathDirsFromEnv) {
      const dir = absolutePath(raw, platform, home);
      if (dir) for (const suffix of suffixes) yield pjoin(dir, entry.name + suffix);
    }
  }
  for (const entry of list) {
    for (const found of paths(entry)) {
      if (!found || !exists(found)) continue;
      const path = id === 'opencode' ? openCodeEntry(found, platform, exists, headerOf) : found;
      if (!path || entry.appOnly || (id === 'antigravity' && /(?:^|[\\/])antigravity\.exe$/iu.test(found))) {
        appFallback ??= { path: found, transport: 'desktop-app', source: entry.source };
        continue;
      }
      return { ...meta, available: true, appOnly: false, path, transport: transportFor(path), source: entry.source, note: '' };
    }
  }
  if (appFallback) {
    return {
      ...meta, available: false, appOnly: true, path: appFallback.path, transport: appFallback.transport, source: appFallback.source,
      note: id === 'opencode'
        ? 'Detected OpenCode Desktop only. Install the OpenCode CLI or set DEEP_GROUP_OPENCODE_PATH to its executable.'
        : 'Detected Antigravity desktop app only; install the `agy` CLI (or set DEEP_GROUP_ANTIGRAVITY_PATH) to chat headlessly.',
    };
  }
  const configured = [env['DEEP_GROUP_' + id.toUpperCase() + '_PATH'], customPaths?.[id]]
    .some(value => typeof value === 'string' && value.trim());
  return { ...meta, available: false, appOnly: false, path: '', transport: '',
    source: configured ? 'invalid-path' : '', note: configured ? 'Check the configured CLI file or installation directory.' : '' };
}

/** Probe all supported CLIs in canonical order. Shared probes run once; never throws. */
export function detectClis(options = {}) {
  const { platform = process.platform, env = process.env, home = homedir(), probes = defaultProbes } = options;
  let pathDirs = [];
  let npmRoot = '';
  try {
    pathDirs = platform === 'win32' ? probes.windowsPathDirs({ env }) : platform === 'darwin' ? probes.macPathDirs({ env, home }) : [];
    npmRoot = probes.npmGlobalRoot({ env, platform });
  } catch { /* best-effort: fall back to PATH + default dirs */ }
  const shared = { ...options, pathDirs, npmRoot };
  return CLI_IDS.map(id => {
    try { return detectCli(id, shared); } catch { return { ...CLI_META[id], available: false, appOnly: false, path: '', transport: '', source: '', note: '' }; }
  });
}
