// Host capability adapters for Deep Group (2.9.0): session kind, workspace/execution host,
// and execution-control (pause/waiting) checks. Placed in its own module so live updates
// never alter the export surface of pre-existing modules.

import { workspaceRootOf } from '../project/project-workspace.mjs';
import { workspaceRows } from '../project/workspace-registry.mjs';

const VALID_SESSION_KINDS = new Set(['main', 'side', 'subagent', 'rewind', 'unknown']);
const VALID_EXECUTION_STATES = new Set(['ready', 'paused', 'waiting', 'unavailable']);

const clipText = value => typeof value === 'string' ? value.trim() : '';

/**
 * Normalize a workspace descriptor from `options.host.workspace(session)` into a safe runtime object.
 * Remote or unknown workspaces never fall back to `process.cwd()`.
 */
export function normalizeWorkspace(raw) {
  if (raw && typeof raw === 'object') {
    if (raw.kind === 'local') {
      const cwd = clipText(raw.cwd);
      if (cwd) {
        return {
          kind: 'local',
          cwd,
          host: '',
          key: `local:${cwd}`,
          localAvailable: true,
          reason: '',
        };
      }
      return {
        kind: 'unknown',
        cwd: '',
        host: '',
        key: 'unknown',
        localAvailable: false,
        reason: 'Local workspace directory is missing. / 当前本地工作目录缺失，未启动本地 CLI。',
      };
    }
    if (raw.kind === 'remote') {
      const host = clipText(raw.host) || 'remote';
      const cwd = clipText(raw.cwd);
      return {
        kind: 'remote',
        cwd,
        host,
        key: `remote:${host}:${cwd}`,
        localAvailable: false,
        reason: `Remote execution host (${host}) does not launch local Deep Group CLIs. / 当前会话运行在远程主机（${host}），不会误启动本地 CLI。`,
      };
    }
  }
  return {
    kind: 'unknown',
    cwd: '',
    host: '',
    key: 'unknown',
    localAvailable: false,
    reason: 'Workspace directory is unknown. / 当前工作目录不明，不会启动本地 CLI。',
  };
}

/**
 * Resolve the current session's workspace & execution host.
 * - When `host.workspace` is supplied (2.9.0 RC), it is authoritative and never falls back to `process.cwd()`.
 * - Without `host.workspace` (legacy callers/tests), falls back to session/registry metadata while still
 *   respecting explicit remote markers and refusing unknown/missing directories when strict.
 */
export function resolveWorkspaceInfo(ctx, session, host) {
  if (!session) return normalizeWorkspace({ kind: 'unknown' });
  if (typeof host?.workspace === 'function') {
    try {
      return normalizeWorkspace(host.workspace(session));
    } catch {
      return normalizeWorkspace({ kind: 'unknown' });
    }
  }
  if (session?.execHost?.kind === 'remote' || (typeof session?.remoteHost === 'string' && session.remoteHost.trim())) {
    return normalizeWorkspace({
      kind: 'remote',
      host: session?.execHost?.host ?? session?.remoteHost ?? 'remote',
      cwd: session?.execHost?.cwd ?? session?.header?.cwd ?? session?.cwd ?? '',
    });
  }
  const registered = workspaceRootOf(ctx, session);
  if (typeof registered === 'string' && registered.trim()) {
    return normalizeWorkspace({ kind: 'local', cwd: registered.trim() });
  }
  const id = session?.id;
  if (typeof id === 'string' && id) {
    const owner = workspaceRows(ctx).find(row => row.sessionIds.includes(id));
    if (owner) return normalizeWorkspace({ kind: 'local', cwd: owner.path.trim() });
  }
  const raw = session?.header?.cwd ?? session?.cwd;
  if (typeof raw === 'string' && raw.trim()) {
    return normalizeWorkspace({ kind: 'local', cwd: raw.trim() });
  }
  return normalizeWorkspace({ kind: 'unknown' });
}

/**
 * Determine whether `session` is an eligible main Evolve PTC session.
 * Uses `host.sessionKind(session)` when available (`side`, `subagent`, `rewind`, `unknown` are rejected),
 * always combined with `isDeepPtcSession(ctx, session)`.
 */
export function isMainDeepPtcSession(ctx, session, host, { isSubagentSession, isDeepPtcSession }) {
  if (!session) return false;
  if (!isDeepPtcSession(ctx, session)) return false;
  if (typeof host?.sessionKind === 'function') {
    try {
      const kind = host.sessionKind(session);
      if (!VALID_SESSION_KINDS.has(kind)) return false;
      return kind === 'main';
    } catch {
      return false;
    }
  }
  return !isSubagentSession(session);
}

/**
 * Read the current task execution control state via `options.readExecution(session)`.
 * Fails closed (`unavailable`) if the callback throws so auto-dispatch never bypasses pause.
 */
export function readExecutionState(readExecution, session) {
  if (typeof readExecution !== 'function') return { state: 'ready', reason: '' };
  if (!session) return { state: 'unavailable', reason: 'No active session.' };
  try {
    const raw = readExecution(session);
    const state = VALID_EXECUTION_STATES.has(raw?.state) ? raw.state : 'unavailable';
    const note = clipText(raw?.note);
    const code = clipText(raw?.reason);
    const reason = note || code;
    return { state, reason, ...(code ? { code } : {}), ...(note ? { note } : {}) };
  } catch (error) {
    return { state: 'unavailable', reason: clipText(error?.message) || 'Execution control unavailable.' };
  }
}
