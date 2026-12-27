// Skill resources belong to the session's current checkout and execution host.
export async function lookupOf(ctx, agent, signal) {
  const dirs = ctx.get?.('workingDirectory') ?? ctx.workingDirectory;
  const remote = agent && dirs?.host?.(agent.session);
  if (remote) return { cwd: remote.cwd, host: remote.id, signal, scope: agent };
  const cwd = agent && dirs ? await dirs.ensure(agent, signal) : undefined;
  return { cwd, signal, scope: agent };
}

export function usable(ctx, lookup, skill) {
  if (!lookup.host || ctx.get?.('toolExecHosts')?.allowHostSwitch !== false) return true;
  const base = skill.resourceBase;
  return !base || base.kind === 'url' || (base.kind === 'directory' && base.host === lookup.host);
}
