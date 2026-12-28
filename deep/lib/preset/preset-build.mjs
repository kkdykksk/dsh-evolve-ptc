// Build the Deep PTC preset: read the official PTC preset the installed Harness declares and derive
// Deep PTC from it (lib/model.mjs) with the selected shell, so an official change is inherited instead
// of leaving a stale frozen row behind. The bundled snapshot is only a fallback.
// Split from lib/index.mjs.
import snapshot from './preset.json' with { type: 'json' };
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extensible } from '../environment/mapped-shell.mjs';
import { BASE_SNAPSHOT, deriveDeepPtc, resolveEnvironment } from './model.mjs';
import { resolveShellExecutable, resolveWindowsBash, shellNote } from '../environment/shells.mjs';
import { BASE_DECLARATION_SPECIFIER, loadCreativePreset, loadCurrentPreset, parseOfficialExecutors } from './upstream.mjs';
import { importHost, pluginOf, resolveHost } from '../core/host.mjs';
import { readSshHosts, sshGuidance } from '../environment/ssh.mjs';
import { executableExists, discoveredShells, sshClient, shellFamily } from '../environment/host-shells.mjs';
import { settingsOf } from '../core/settings.mjs';
import { configFeatures } from '../core/features.mjs';

// The shell the selected environment runs: environment, WSL distribution and executable. The
// preset's shell rows and the card buttons both use it, so a choice holds everywhere it applies.
function shellSelection(ctx, settings, warn = true) {
  const environment = resolveEnvironment(settings.environment);
  const family = shellFamily(environment);
  if (!family) return { environment, distribution: settings.wslDistribution, executable: '' };
  const requested = typeof settings.shellExecutable === 'string' ? settings.shellExecutable : '';
  const windowsBash = process.platform === 'win32' && environment === 'bash';
  const resolved = windowsBash ? resolveWindowsBash(requested, executableExists)
    : resolveShellExecutable(requested, { family, discovered: discoveredShells, exists: executableExists });
  if (warn && windowsBash && !resolved) {
    ctx.logger.warn('Deep PTC: Windows Bash requires an available absolute path to bash.exe; retaining the official shell rows');
  } else if (warn && requested && requested !== 'auto' && !resolved) {
    ctx.logger.warn('Deep PTC: selected shell %s is not available; using the automatic executable', requested);
  }
  return { environment, distribution: settings.wslDistribution, executable: resolved,
    note: shellNote({ family, executable: resolved }) };
}

// The shell executors the installed Harness declares in its base deployment, by kind.
function officialExecutors(ctx) {
  try {
    const url = resolveHost(BASE_DECLARATION_SPECIFIER);
    if (url === undefined) throw new Error(`cannot resolve ${BASE_DECLARATION_SPECIFIER}`);
    const executors = parseOfficialExecutors(readFileSync(fileURLToPath(url), 'utf8'));
    for (const kind of ['bash', 'pwsh']) if (executors[kind] === undefined)
      ctx.logger.warn('Deep PTC: %s declares no %s executor; using the bundled snapshot entry', url, kind);
    return { ...BASE_SNAPSHOT, ...executors };
  } catch (error) {
    ctx.logger.warn('Deep PTC: official executors unavailable (%s); using the bundled snapshot', error.message);
    return BASE_SNAPSHOT;
  }
}

// WSL and Zsh extend the official bash executor class. Probe it before choosing that path so an
// incompatible Harness falls back to the official shell rows instead of a preset that cannot mount.
async function canExtend(ctx, executor) {
  try {
    const Base = pluginOf(await importHost(executor.name));
    if (extensible(Base)) return true;
    ctx.logger.warn('Deep PTC: %s no longer exposes the executor API WSL/Zsh extend', executor.name);
  } catch (error) {
    ctx.logger.warn('Deep PTC: cannot load %s (%s)', executor.name, error.message);
  }
  return false;
}

// Derive Deep PTC from the PTC preset the installed Harness declares, so an
// official change is inherited instead of leaving a stale frozen row behind.
// The bundled snapshot is only a fallback when the installed declaration
// cannot be read or cannot be composed.
/** The deep creative lab belongs to the desktop/web composition only (project policy R34). */
export function creativeLabEnabled(config, safeMode = false) {
  return safeMode !== true && config?.surface?.get?.() !== 'tui' && configFeatures(config).effective('creativeMode');
}

// The bundled PTC fallback includes the progress plugin introduced in 0.4.
// Older hosts can still run the remaining rows when their declaration is unavailable.
function fallbackPreset() {
  const progress = '@deepseek-ai/dsh-progress-updates';
  return resolveHost(progress) ? snapshot : { ...snapshot, plugins: snapshot.plugins.filter(row => row.name !== progress) };
}

export async function buildPreset(ctx, config, health, input = {}) {
  const safeMode = health.safeMode;
  const settings = { ...settingsOf(ctx, config), safeMode, safeModeReason: health.reason,
    safeKeepsExecution: health.keepsExecution === true };
  const executors = officialExecutors(ctx);
  const selected = shellSelection(ctx, settings);
  const environment = selected.environment;
  settings.shellExecutable = selected.executable;
  if (selected.note) settings.shellNote = selected.note;
  if (environment === 'wsl' || environment === 'zsh' || (environment === 'bash' && settings.shellExecutable)) {
    settings.mappedExecutor = await canExtend(ctx, executors.bash);
  }
  // The deep creative mode and its plugin lab are desktop/web features: the TUI composition never
  // builds them (project policy R34). Safe mode drops the lab everywhere.
  settings.pluginLab = creativeLabEnabled(config, safeMode);
  if (settings.pluginLab) {
    try {
      const creative = await loadCreativePreset(ctx.agentPresets);
      settings.creativePlugins = creative.plugins;
      settings.creativeRoot = creative.root;
      ctx.logger.info('Deep PTC: plugin lab reading %s', creative.source);
    } catch (error) {
      settings.pluginLab = false;
      ctx.logger.warn('Deep PTC: creative preset unavailable (%s); continuing with the PTC tools', error.message);
    }
  }
  settings.executors = executors;
  settings.sshGuidance = sshGuidance({ environment, client: sshClient, hosts: readSshHosts() });
  let upstream;
  let source = 'bundled snapshot';
  try {
    const official = input.preset ? input : await loadCurrentPreset(ctx.agentPresets);
    upstream = official.preset;
    source = official.source;
  } catch (error) {
    ctx.logger.warn('Deep PTC: official PTC preset unavailable (%s); deriving from the bundled snapshot', error.message);
    upstream = fallbackPreset();
  }
  try {
    const { preset, report } = deriveDeepPtc(upstream, settings);
    ctx.logger.info(
      'Deep PTC preset derived from %s: %d official rows; persona %s; environment %s; shell rows [%s]; wrapped [%s]; skipped [%s]',
      source, report.upstreamRows, report.persona, report.environment,
      report.replacedShellRows.join('; ') || '-', report.wrapped.join(', ') || '-', report.skipped.join('; ') || '-',
    );
    input.source = source;
    if (source === 'bundled snapshot') input.degraded = true;
    return preset;
  } catch (error) {
    if (source === 'bundled snapshot') throw error;
    ctx.logger.warn('Deep PTC: deriving from %s failed (%s); deriving from the bundled snapshot', source, error.message);
    input.source = 'bundled snapshot';
    input.degraded = true;
    return deriveDeepPtc(fallbackPreset(), settings).preset;
  }
}
