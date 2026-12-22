/**
 * 执行环境解析（纯函数 + 少量探测）。派生层与执行器共享同一份口径：
 *   auto -> Windows PowerShell / macOS zsh / Linux bash；
 *   wsl  -> wsl.exe --distribution <distro> --cd <workdir> --exec bash -lc '<command>'；
 *   zsh  -> <zsh> -lc '<command>'；
 *   bash -> 原生 bash -c '<command>'（Windows 可指定 bash.exe / Git Bash 路径）；
 *   powershell -> 宿主官方 pwsh 执行器不变。
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const ENVIRONMENTS = ['auto', 'wsl', 'powershell', 'zsh', 'bash'];
export const MAPPED_ENVIRONMENTS = ['wsl', 'zsh', 'bash'];

export function availableEnvironments(platform = process.platform) {
  return platform === 'win32' ? ['auto', 'wsl', 'powershell', 'bash'] : ['auto', 'zsh', 'bash'];
}

export function resolveEnvironment(environment, platform = process.platform) {
  const raw = typeof environment === 'string' ? environment.trim().toLowerCase() : '';
  const value = raw === '' ? 'auto' : raw;
  if (!ENVIRONMENTS.includes(value)) {
    throw new Error(`未知执行环境 ${JSON.stringify(environment)}；可用：${availableEnvironments(platform).join(' / ')}`);
  }
  if (!availableEnvironments(platform).includes(value)) {
    throw new Error(`执行环境 ${value} 不适用于平台 ${platform}；可用：${availableEnvironments(platform).join(' / ')}`);
  }
  if (value !== 'auto') return value;
  if (platform === 'win32') return 'powershell';
  if (platform === 'darwin') return 'zsh';
  return 'bash';
}

/** WSL 发行版名只允许安全字符；空串表示使用 WSL 默认发行版。 */
export function normalizeDistribution(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text === '') return '';
  if (/[\u0000-\u001f\u007f]/.test(text)) throw new Error('wslDistribution 不能包含控制字符');
  if (text.startsWith('-')) throw new Error('wslDistribution 不能以 - 开头');
  return text;
}

/** 没显式配置时在 Windows 上找一份可用的原生 bash（Git Bash 常见路径 / PATH）。 */
export function findWindowsBash(env = process.env, platform = process.platform) {
  if (platform !== 'win32') return 'bash';
  const explicit = typeof env.EVOLVE_PTC_BASH === 'string' && env.EVOLVE_PTC_BASH.trim() !== '' ? env.EVOLVE_PTC_BASH.trim() : '';
  if (explicit) return explicit;
  const candidates = [];
  for (const key of ['ProgramFiles', 'ProgramFiles(x86)', 'ProgramW6432']) {
    const dir = env[key];
    if (dir) {
      candidates.push(join(dir, 'Git', 'bin', 'bash.exe'));
      candidates.push(join(dir, 'Git', 'usr', 'bin', 'bash.exe'));
    }
  }
  for (const dir of String(env.PATH ?? env.Path ?? '').split(';')) {
    const trimmed = dir.trim().replace(/^"|"$/g, '');
    if (trimmed) candidates.push(join(trimmed, 'bash.exe'));
  }
  for (const candidate of candidates) {
    try {
      if (existsSync(candidate)) return candidate;
    } catch {
      // 探测失败继续找。
    }
  }
  return 'bash';
}

/**
 * 生成某个环境里真正执行的 argv。workdir 只有在 wsl 环境会写进 argv（--cd）；
 * 其它环境由执行器的 spawn cwd 负责。
 */
export function shellArgv(environment, spec, distribution = '', platform = process.platform, executable = '') {
  const resolved = resolveEnvironment(environment, platform);
  const workdir = spec && typeof spec.workdir === 'string' ? spec.workdir : '';
  const command = spec && typeof spec.command === 'string' ? spec.command : '';
  if (resolved === 'wsl') {
    const distro = normalizeDistribution(distribution);
    const argv = ['wsl.exe'];
    if (distro) argv.push('--distribution', distro);
    if (workdir) argv.push('--cd', workdir);
    argv.push('--exec', 'bash', '-lc', command);
    return argv;
  }
  if (resolved === 'zsh') {
    const zsh = executable || (platform === 'darwin' ? '/bin/zsh' : 'zsh');
    return [zsh, '-lc', command];
  }
  if (resolved === 'bash') {
    const bash = executable || (platform === 'win32' ? findWindowsBash(process.env, platform) : 'bash');
    return [bash, '-c', command];
  }
  throw new Error(`${resolved} 使用宿主官方执行器，不需要 argv 映射`);
}

/**
 * WSL/Windows 原生 Bash 无法沿用宿主受限沙箱语义，非 danger-full-access 一律明确拒绝，
 * 绝不把未受限命令偷偷放进沙箱模式。zsh 在 Linux/macOS 上同样不保证沙箱可用，也拒绝。
 */
export function assertExecutionPolicy(environment, policy, platform = process.platform) {
  const resolved = resolveEnvironment(environment, platform);
  const mode = policy && typeof policy.mode === 'string' ? policy.mode : 'danger-full-access';
  if (mode === 'danger-full-access') return;
  if (resolved === 'wsl') throw new Error('WSL 执行器只支持 danger-full-access 沙箱模式');
  if (resolved === 'bash' && platform === 'win32') throw new Error('Windows 原生 Bash 执行器只支持 danger-full-access 沙箱模式');
  if (resolved === 'zsh') throw new Error('Zsh 执行器只支持 danger-full-access 沙箱模式');
}

export function environmentLabel(environment, platform = process.platform) {
  let resolved;
  try {
    resolved = resolveEnvironment(environment, platform);
  } catch {
    resolved = String(environment ?? 'auto');
  }
  return { auto: '自动', wsl: 'WSL', powershell: 'PowerShell', zsh: 'Zsh', bash: 'Bash' }[resolved] ?? resolved;
}

export function environmentText(environment, distribution = '', platform = process.platform, executable = '') {
  const resolved = resolveEnvironment(environment, platform);
  if (resolved === 'wsl') {
    const distro = normalizeDistribution(distribution);
    return [
      `执行环境：WSL（${distro || '默认发行版'}）。`,
      'bash / 命令工具经 wsl.exe 在 WSL 内执行；工作目录通过 --cd 传入；只支持 danger-full-access 模式。',
    ].join('\n');
  }
  if (resolved === 'zsh') {
    return [
      '执行环境：Zsh（命令工具名遵循宿主设置，shell 方言为 zsh）。',
      `命令经 ${executable || (platform === 'darwin' ? '/bin/zsh' : 'zsh')} -lc 执行；只支持 danger-full-access 模式。`,
    ].join('\n');
  }
  if (resolved === 'bash') {
    const bash = executable || (platform === 'win32' ? 'bash.exe（Windows 原生 Bash）' : 'bash');
    return [
      `执行环境：原生 Bash（${bash}）。`,
      '命令经 bash -c 执行；只支持 danger-full-access 模式。',
    ].join('\n');
  }
  return `执行环境：${resolved === 'powershell' ? 'Windows PowerShell' : resolved}（宿主官方执行器）。`;
}
