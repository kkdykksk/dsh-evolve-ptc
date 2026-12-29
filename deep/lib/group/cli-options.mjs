// Session settings, defaults and launch arguments for Deep Group.
import { workspaceRootOf } from '../project/project-workspace.mjs';
import { workspaceRows } from '../project/workspace-registry.mjs';
import { probeCodexOptions, probeAntigravityOptions, probeClaudeOptions } from './cli-probes.mjs';
import { probeOpenCodeOptions } from './opencode.mjs';

export const GROUP_OPTIONS_PATH = '/deep-ptc/group/options';

export const DEFAULT_AUTO_REVIEW_PERMISSION = Object.freeze({
  codex: 'auto-review',
  antigravity: 'auto',
  claude: 'auto',
  opencode: 'plan',
});

/** Default permission or agent mode for a given CLI member. */
export function defaultPermissionFor(member) {
  return DEFAULT_AUTO_REVIEW_PERMISSION[member] ?? 'auto';
}

/**
 * Resolve the canonical workspace directory of the main DSH conversation so every Deep Group CLI
 * session automatically binds to the exact same workspace.
 */
export function resolveSessionWorkspace(ctx, session) {
  const registered = workspaceRootOf(ctx, session);
  if (typeof registered === 'string' && registered.trim()) return registered.trim();
  const id = session?.id;
  if (typeof id === 'string' && id) {
    const owner = workspaceRows(ctx).find(row => row.sessionIds.includes(id));
    if (owner) return owner.path.trim();
  }
  const raw = session?.header?.cwd ?? session?.cwd;
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  return process.cwd();
}

// Prefer saved choices, then CLI defaults, then the first supported option.
function pickId(options, ...choices) {
  if (!options.length) return choices.find(Boolean) || '';
  return choices.find(id => options.some(option => option.id === id)) || options[0].id;
}

/**
 * Resolve effective `{ model, effort, permission }` for a CLI member given saved session memberState
 * and any dynamically probed CLI catalog.
 */
export function resolveEffectiveSettings(member, memberState, catalog) {
  if (catalog?.permissionBlocked) throw new Error('No compatible permission mode. / 当前限制下没有可用的权限模式。');
  const models = catalog?.models ?? [];
  const permissions = catalog?.permissions ?? [];
  const saved = memberState ?? {};
  if (member === 'opencode') {
    if (saved.model && models.length && !models.some(m => m.id === saved.model))
      throw new Error('OpenCode 模型不可用，请重新选择。 / OpenCode model unavailable.');
    if (saved.permission && permissions.length && !permissions.some(p => p.id === saved.permission))
      throw new Error('OpenCode 模式不可用。 / OpenCode mode unavailable.');
  }
  const model = pickId(models, saved.model, catalog?.defaultModel);
  const entry = models.find(item => item.id === model);
  const effort = entry
    ? pickId(entry.efforts ?? [], saved.effort, entry.defaultEffort, catalog?.defaultEffort)
    : saved.effort || catalog?.defaultEffort || '';
  const fallback = catalog?.defaultPermission || defaultPermissionFor(member);
  const permission = pickId(permissions, saved.permission, fallback);
  return { model, effort: entry && !entry.efforts?.length ? '' : effort, permission };
}

/** Map a Codex permission option id onto `codex app-server` thread/turn parameters. */
export function codexPermissionSpec(permissionId) {
  const id = permissionId || 'auto-review';
  if (id === 'workspace-write') {
    return { id, approvalPolicy: 'on-request', approvalsReviewer: 'user', sandbox: 'workspace-write' };
  }
  if (id === 'read-only-silent') {
    return { id, approvalPolicy: 'never', sandbox: 'read-only' };
  }
  if (id === 'read-only') {
    return { id, approvalPolicy: 'on-request', approvalsReviewer: 'user', sandbox: 'read-only' };
  }
  if (id === 'never') {
    return { id, approvalPolicy: 'never', approvalsReviewer: undefined, sandbox: 'workspace-write' };
  }
  if (id === 'danger-full-access') {
    return { id, approvalPolicy: 'never', approvalsReviewer: undefined, sandbox: 'danger-full-access' };
  }
  return { id: 'auto-review', approvalPolicy: 'on-request', approvalsReviewer: 'auto_review', sandbox: 'workspace-write' };
}

/** Map Antigravity `{ model, effort, permission }` settings onto `agy --print` CLI arguments. */
export function antigravityRunnerFlags(settings = {}) {
  const perm = settings?.permission || 'auto';
  const flags = [];
  if (perm === 'sandbox-auto') {
    flags.push('--sandbox', '--mode', 'auto');
  } else if (perm === 'accept-edits') {
    flags.push('--mode', 'accept-edits');
  } else if (perm === 'plan') {
    flags.push('--mode', 'plan');
  } else if (perm === 'danger-full-access') {
    flags.push('--dangerously-skip-permissions', '--mode', 'auto');
  } else {
    flags.push('--mode', 'auto');
  }
  if (typeof settings?.model === 'string' && settings.model.trim()) {
    flags.push('--model', settings.model.trim());
  }
  if (typeof settings?.effort === 'string' && settings.effort.trim()) {
    flags.push('--effort', settings.effort.trim());
  }
  return flags;
}

/** Map Claude Code `{ model, effort, permission }` settings onto `claude --print` CLI arguments. */
export function claudeRunnerFlags(settings = {}) {
  const validModes = new Set(['auto', 'acceptEdits', 'plan', 'dontAsk', 'bypassPermissions', 'default']);
  const perm = validModes.has(settings?.permission) ? settings.permission : 'auto';
  const flags = ['--permission-mode', perm];
  if (perm === 'bypassPermissions') {
    flags.push('--dangerously-skip-permissions');
  }
  if (typeof settings?.model === 'string' && settings.model.trim()) {
    flags.push('--model', settings.model.trim());
  }
  if (typeof settings?.effort === 'string' && settings.effort.trim()) {
    flags.push('--effort', settings.effort.trim());
  }
  return flags;
}

/**
 * Dynamically probe available models, per-model reasoning efforts, and permission options for a CLI member.
 */
export async function probeCliOptions(member, options = {}) {
  const cli = options.cli;
  if (!cli || !cli.available || !cli.path) {
    const defPerm = defaultPermissionFor(member);
    return {
      member,
      available: false,
      source: 'unavailable',
      fetchedAt: Date.now(),
      models: [],
      defaultModel: '',
      defaultEffort: '',
      permissions: member === 'opencode' ? [] : [{ id: defPerm, name: 'Auto-review', description: '', isAutoReview: true }],
      defaultPermission: defPerm,
      error: cli?.note || `${member} CLI is not installed.`,
    };
  }
  if (member === 'codex') return probeCodexOptions(options);
  if (member === 'antigravity') return probeAntigravityOptions(options);
  if (member === 'claude') return probeClaudeOptions(options);
  if (member === 'opencode') return probeOpenCodeOptions(options);
  throw new Error(`Unsupported Deep Group CLI member: ${member}`);
}
