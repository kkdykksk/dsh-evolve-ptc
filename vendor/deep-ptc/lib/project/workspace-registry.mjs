// The one place that reads the host's workspace registry (@deepseek-ai/dsh-workspace).
//
// DSH 0.4.0 moved a workspace's directory off its record: `path` is gone and `defaultEnvironmentId`
// names an environment whose main directory is where the workspace starts. Hosts before 0.4.0 keep
// the directory in `path`. Callers get the same plain rows from both.

const SERVICE = 'workspaceRegistry';

function directoryOf(registry, row) {
  if (typeof row?.path === 'string') return row.path;
  if (row?.defaultEnvironmentId === undefined) return undefined;
  // An environment that is missing or half-written hides its own workspace, never the others.
  try { return registry.environments?.mainDirectory?.(row.defaultEnvironmentId); } catch { return undefined; }
}

// The session can follow an environment without appearing in sessionIds (e.g. a forked subagent).
function followedEnvironment(session) {
  try {
    const entry = session?.readonlyView?.()?.getState?.('environment');
    if (!entry?.meta?.error && entry?.meta?.registered !== false && typeof entry?.value?.id === 'string') return entry.value.id;
  } catch { /* Older sessions have only their registry attachment. */ }
}

function resourcePaths(registry, id) {
  try {
    const resources = registry.environments?.get?.(id)?.resources;
    if (Array.isArray(resources)) return resources.filter(r => r?.kind === 'dir' && typeof r.path === 'string' && r.path.trim()).map(r => r.path);
  } catch { /* Still use the main directory. */ }
  return [];
}

/**
 * Every registered workspace with a directory, in registry order.
 * @param ctx - plugin context; the registry service is read optionally.
 * @param session - optional, include additional directories only for the session's own environment.
 * @returns `[{ path, title, sessionIds, ownerDirectories? }]`; empty without a registry or while it is not ready.
 */
export function workspaceRows(ctx, session) {
  try {
    const registry = ctx?.get?.(SERVICE);
    const rows = registry?.list?.();
    if (!Array.isArray(rows)) return [];
    const followed = followedEnvironment(session);
    return rows.flatMap(row => {
      const path = directoryOf(registry, row);
      if (typeof path !== 'string' || path.trim() === '') return [];
      const sessionIds = Array.isArray(row.sessionIds) ? row.sessionIds : [];
      const result = { path, title: row.title, sessionIds };
      if (typeof session?.id === 'string') {
        const id = row.defaultEnvironmentId;
        const owns = followed && id !== undefined ? followed === id : sessionIds.includes(session.id);
        if (owns) result.ownerDirectories = id === undefined ? [] : resourcePaths(registry, id);
      }
      return [result];
    });
  } catch { return []; }
}
