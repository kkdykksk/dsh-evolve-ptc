// A directory is a resource, never a project identity. DSH may register it more than once.
import { isAbsolute, join, normalize } from 'node:path';
import { projectDirectory, sessionKind } from '../core/rc-host.mjs';
import { scanLegacy } from './workspace-import.mjs';
import { PROJECT_FILE } from './project-cards.mjs';

const label = row => (typeof row.title === 'string' && row.title.trim() ? row.title.trim() : row.id);
const usable = row => typeof row?.id === 'string' && row.id.trim() && row.id.length <= 512;
const keyOf = path => (process.platform === 'win32' ? normalize(path).toLowerCase() : normalize(path));

function registered(ctx) {
  try {
    return ctx?.get?.('workspaceRegistry');
  } catch {
    return undefined;
  }
}

function identity(registry, session, rows) {
  if (!session || typeof session.id !== 'string' || !session.id) return;
  // The registry is authoritative even if a session's old environment is still in its log.
  const lookup = id => {
    if (typeof registry.resolveBySession === 'function') return registry.resolveBySession(id);
    const candidates = rows.filter(r => Array.isArray(r.sessionIds) && r.sessionIds.includes(id));
    return candidates.length === 1 ? candidates[0] : undefined;
  };
  const own = lookup(session.id);
  if (own) return own;
  if (!['side', 'subagent'].includes(sessionKind(session))) return;
  const parent = session.header.parentSession;
  const parentId = typeof parent === 'string' ? parent : (parent?.sessionId ?? parent?.id);
  const inherited = parentId && lookup(parentId);
  const state = session.readonlyView?.()?.getState?.('environment');
  const id = state?.meta?.error || state?.meta?.registered === false ? undefined : state?.value?.id;
  if (!id) return inherited;
  const matches = rows.filter(r => r.defaultEnvironmentId === id);
  if (matches.length !== 1 || (inherited && matches[0].id !== inherited.id)) return;
  return matches[0];
}

export function ownerOf(ctx, session) {
  const registry = registered(ctx);
  if (!registry) return;
  try {
    const rows =
      typeof registry.resolveBySession === 'function' && sessionKind(session) === 'main'
        ? []
        : (registry.list?.() ?? []);
    const row = identity(registry, session, rows);
    if (!usable(row)) return;
    return { id: row.id, title: label(row), legacy: () => legacyCandidates(registry, row, registry.list?.() ?? [row]) };
  } catch {
    return undefined;
  }
}

export function workspaceChoices(ctx) {
  try {
    return (registered(ctx)?.list?.() ?? []).filter(usable).map(row => ({ id: row.id, title: label(row) }));
  } catch {
    return [];
  }
}

// Explicit portability only for a host that cannot provide an id. Never search parent
// directories, trust a client-supplied path, or let this document become a model prompt.
export function legacyExport(ctx, session) {
  const dir = projectDirectory(ctx, session);
  if (!dir || !isAbsolute(dir) || ownerOf(ctx, session)) return;
  const path = join(dir, PROJECT_FILE);
  return scanLegacy({ legacy: () => [{ path }] }, undefined, () => true)[0]?.source;
}

// Only the explicit, session-scoped user command may attach a previously unbound conversation.
export async function attachWorkspace(ctx, session, workspaceId) {
  const registry = registered(ctx);
  const row = registry?.get?.(workspaceId);
  if (
    !usable(row) ||
    ownerOf(ctx, session) ||
    sessionKind(session) !== 'main' ||
    typeof row.attachSession !== 'function'
  ) {
    throw new Error('Workspace changed or unavailable. / 工作区已变化或不可用。');
  }
  await row.attachSession(session.id);
  if (ownerOf(ctx, session)?.id !== workspaceId) throw new Error('Workspace attachment was not confirmed.');
}

// Read the declared resources once at migration time, never walk a parent tree.
function legacyCandidates(registry, owner, rows) {
  const files = new Map();
  for (const row of rows) {
    const env = row.defaultEnvironmentId;
    let main = row.path,
      dirs = [];
    if (env !== undefined) {
      try {
        main = registry.environments.mainDirectory(env);
        dirs =
          registry.environments
            .get?.(env)
            ?.resources?.filter(r => r.kind === 'dir')
            .map(r => r.path) ?? [];
      } catch {
        if (row.id === owner.id) throw new Error('Workspace environment unavailable. / 工作区环境尚未就绪。');
        continue;
      }
    }
    for (const dir of [main, ...dirs]) {
      if (typeof dir !== 'string' || !isAbsolute(dir)) continue;
      const path = join(dir, PROJECT_FILE),
        key = keyOf(path);
      const entry = files.get(key) ?? { path, owners: new Set() };
      entry.owners.add(row.id);
      if (row.id === owner.id && dir === main) entry.main = true;
      files.set(key, entry);
    }
  }
  return [...files.values()]
    .filter(item => item.owners.has(owner.id))
    .map(item => ({ path: item.path, main: !!item.main, shared: item.owners.size > 1 }));
}
