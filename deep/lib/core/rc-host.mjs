// Public capability boundary for the 0.3 RC host. Never use process.cwd() to guess a session.
import { isAbsolute, posix, win32 } from 'node:path';

export function sessionKind(session) {
  const h = session?.header;
  if (!h) return 'unknown';
  if (h.origin !== undefined) return ['side', 'subagent', 'rewind'].includes(h.origin) ? h.origin : 'unknown';
  if (h.delegationDepth > 0) return 'subagent';
  // Ordinary forks can retain their source id. Only an explicit zero disambiguates old headers.
  if (h.delegationDepth === 0) return 'main';
  return h.parentSession ? 'unknown' : 'main';
}

export const isSide = session => sessionKind(session) === 'side';
export const SIDE_READ_ONLY = 'Read-only here. Change the task in the main conversation. / 侧栏对话只读，请回主会话修改任务。';

export function workspace(ctx, session) {
  if (!session) return { kind: 'unknown' };
  try {
    const dirs = ctx.get('workingDirectory');
    const remote = ctx.get('toolExecHosts')?.selectionOf?.(session) ?? dirs?.host?.(session);
    if (remote != null) {
      const { cwd } = remote;
      const host = remote.host ?? remote.id;
      if (typeof host === 'string' && host.trim() && typeof cwd === 'string' &&
          (posix.isAbsolute(cwd) || win32.isAbsolute(cwd))) return { kind: 'remote', host, cwd };
      return { kind: 'unknown' };
    }
    const cwd = dirs?.get(session);
    if (typeof cwd === 'string' && isAbsolute(cwd)) return { kind: 'local', cwd };
  } catch { /* disposed service or unavailable session projection */ }
  return { kind: 'unknown' };
}

// A live ToolSource. Inclusion is synchronous and visible even on the first ToolStep.
// The host enumerates unscoped names for composition. Execution always requires an Agent.
export function offer(ctx, definition, allows) {
  let active = true;
  function allowed(agent) {
    try { return active && !!agent && allows(agent) === true; } catch { return false; }
  }
  const tool = { ...definition, execute(args, exec) {
    if (!allowed(exec?.agent)) throw new Error(definition.name + ' is unavailable in this session');
    return definition.execute(args, exec);
  } };
  const visible = scope => scope === undefined ? active : allowed(scope);
  const remove = ctx.tools.include({
    get: (name, scope) => name === tool.name && visible(scope) ? tool : undefined,
    getAll: scope => visible(scope) ? [tool] : [],
  });
  return () => {
    if (!active) return;
    active = false;
    remove();
  };
}

// Host-free fixtures and archived logs can lack a working-directory service.
export function projectDirectory(ctx, session) {
  try {
    const dirs = ctx?.get?.('workingDirectory');
    if (dirs?.get || dirs?.host || ctx?.get?.('toolExecHosts')?.selectionOf) {
      const current = workspace(ctx, session);
      return current.kind === 'local' ? current.cwd : undefined;
    }
    return session?.header?.cwd ?? session?.cwd;
  } catch { return undefined; }
}

export function hostCapabilities(ctx) {
  return { sessionKind, workspace: session => workspace(ctx, session), offer };
}
