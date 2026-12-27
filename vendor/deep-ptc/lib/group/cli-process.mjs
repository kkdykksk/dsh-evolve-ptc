// Discovery and chat must launch the same executable with the same search path.
import { augmentedPath } from './platform-probe.mjs';

export function cliEnvironment(env = process.env, pathDirs = []) {
  const path = augmentedPath({ env, pathDirs });
  const pathKey = process.platform === 'win32' && env.Path !== undefined && env.PATH === undefined ? 'Path' : 'PATH';
  return { ...env, [pathKey]: path };
}


export function spawnSpecFor(cli, args, { cwd, env, platform = process.platform }) {
  const options = { cwd, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] };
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
