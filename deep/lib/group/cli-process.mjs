// Discovery and chat must launch the same executable with the same search path.
import { augmentedPath } from './platform-probe.mjs';
import { existsSync } from 'node:fs';
import { win32 } from 'node:path';

export function cliEnvironment(env = process.env, pathDirs = []) {
  const path = augmentedPath({ env, pathDirs });
  const pathKey = process.platform === 'win32' && env.Path !== undefined && env.PATH === undefined ? 'Path' : 'PATH';
  return { ...env, [pathKey]: path };
}


// npm's Codex JS launcher creates a second process without inheriting windowsHide.
// Only unwrap known package layouts, and keep the bundled helper tools on PATH.
function windowsCodex(path, arch, exists) {
  const triple = { x64: 'x86_64-pc-windows-msvc', arm64: 'aarch64-pc-windows-msvc' }[arch];
  if (!triple || !win32.isAbsolute(path)) return;
  const dir = win32.dirname(path);
  const packages = /[\\/]@openai[\\/]codex[\\/]bin[\\/]codex\.js$/iu.test(path)
    ? [win32.dirname(dir)]
    : win32.basename(path).toLowerCase() === 'codex.cmd'
      ? [win32.join(dir, 'node_modules', '@openai', 'codex'), win32.join(dir, '..', '@openai', 'codex')]
      : [];
  for (const root of packages) {
    if (!exists(win32.join(root, 'bin', 'codex.js'))) continue;
    const binary = 'codex-win32-' + arch;
    for (const pkg of [win32.join(root, 'node_modules', '@openai', binary), win32.join(root, '..', binary), root]) {
      const vendor = win32.join(pkg, 'vendor', triple);
      for (const folder of ['bin', 'codex']) {
        const command = win32.join(vendor, folder, 'codex.exe');
        if (exists(command)) return { command, helper: win32.join(vendor, 'path') };
      }
    }
  }
}

export function spawnSpecFor(cli, args, { cwd, env, platform = process.platform, arch = process.arch, exists = existsSync }) {
  const options = { cwd, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] };
  if (platform === 'win32') {
    const native = windowsCodex(cli.path, arch, exists);
    if (native) {
      const source = env ?? process.env;
      const key = Object.keys(source).find(k => k.toUpperCase() === 'PATH') ?? 'PATH';
      options.env = { ...source, CODEX_MANAGED_BY_NPM: '1' };
      if (exists(native.helper)) options.env[key] = [native.helper, source[key]].filter(Boolean).join(';');
      return { command: native.command, args, options };
    }
  }
  if (cli.transport === 'node-script' || /\.(c|m)?js$/iu.test(cli.path)) {
    if (process.versions.electron) options.env = { ...env, ELECTRON_RUN_AS_NODE:'1' };
    return { command: process.execPath, args: [cli.path, ...args], options };
  }
  if (platform === 'win32' && /\.(cmd|bat)$/iu.test(cli.path)) {
    return { command: 'cmd.exe', args: ['/d', '/s', '/c', cli.path, ...args], options };
  }
  return { command: cli.path, args, options };
}

export function terminateChild(child, graceMs = 2000) {
  if (!child || child.killed) return;
  try { child.kill('SIGTERM'); } catch { return; }
  // killed means the signal was sent. Only exitCode or signalCode confirms exit.
  setTimeout(() => {
    if (child.exitCode !== null || child.signalCode != null) return;
    try { child.kill('SIGKILL'); } catch { /* already stopped */ }
  }, graceMs).unref?.();
}
