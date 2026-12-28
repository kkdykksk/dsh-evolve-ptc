import { channelOf, sameRoute, routeKey } from './model-directory.mjs';
import { ownerOf } from '../project/workspace-owner.mjs';
import { digest } from '../group-system/rules.mjs';

const isRoute = route =>
  typeof route?.provider === 'string' && !!route.provider && typeof route.model === 'string' && !!route.model;
const reject = message => {
  throw new Error(message);
};

export function delegationPolicy(ctx, api, journal) {
  const root = session => ctx.get('agents')?.get(session.id);
  const settings = () => ctx.get('subagentModelSelection');
  const binding = session => digest([session.id, ownerOf(ctx, session)?.id, api.manager.workspaceInfoOf(session)?.key]);
  const read = session => {
    const saved = journal.read(session).policy;
    return saved.mode === 'selected' && saved.binding !== binding(session)
      ? { ...saved, mode: 'off', routes: [], expired: true }
      : saved;
  };
  const current = session => root(session)?.model?.current?.();
  const limit = policy => Math.max(0, Math.min(ctx.get('subagents')?.maxActiveSubagents ?? 1, policy.concurrency));
  const choices = session => {
    const parent = current(session);
    const preference = settings();
    const configured = preference?.allowedRoutes?.();
    const fallback = preference?.defaultRoute?.() ?? parent;
    // Explicit requests always need the global allowlist. With it off, DSH's implicit
    // default remains available only to the existing unmodified host delegation flow.
    return { parent, fallback, configured };
  };
  function allowed(session, route, policy = read(session)) {
    if (!api.enabled() || !api.covers(session) || !isRoute(route) || policy.mode === 'off') return false;
    const { configured } = choices(session);
    if (!configured?.some(r => sameRoute(r, route))) return false;
    if (channelOf(route.provider) && !api.manager.workspaceInfoOf(session)?.localAvailable) return false;
    return policy.mode === 'selected' ? policy.routes.some(r => sameRoute(r, route)) : !channelOf(route.provider);
  }
  function routes(session) {
    const { configured } = choices(session);
    return (configured ?? []).filter(r => allowed(session, r)).map(({ provider, model }) => ({ provider, model }));
  }
  function permitted(session, route, permission) {
    if (!allowed(session, route))
      reject('未授权该子代理模型。请检查官方子代理设置与本会话的 Deep Group。 / Model not allowed.');
    if (permission === 'execute' && read(session).permission !== 'execute')
      reject('当前仅允许咨询。 / Consultation only.');
    if (permission === 'consult' && channelOf(route.provider) === 'antigravity') {
      reject('此 CLI 无法保证严格只读，不能用于只读咨询。 / Read-only execution unavailable.');
    }
  }
  async function directory(session, refresh) {
    if (refresh) api.native.refresh();
    const { parent, configured, fallback } = choices(session);
    const state = read(session);
    const local = api.manager.workspaceInfoOf(session)?.localAvailable;
    const llm = ctx.get('llm');
    const errors = [];
    const groups = await Promise.all(
      llm.listProviders().map(async p => {
        const cli = channelOf(p.id);
        try {
          const models = !local && cli ? [] : await llm.listModels(p.id);
          const entries = models.map(row => {
            const route = { provider: p.id, model: row.id };
            return {
              ...route,
              name: row.name,
              enabled: configured?.some(r => sameRoute(r, route)) === true,
              checked: allowed(session, route, state),
              consult: cli !== 'antigravity',
            };
          });
          if (!entries.length && cli)
            errors.push({
              name: p.name,
              reason: local ? api.native.directory.errors.get(cli) : 'Remote workspace / 远程工作区',
            });
          return { id: p.id, name: p.name, cli, entries };
        } catch {
          errors.push({ name: p.name, reason: 'Model list unavailable / 暂时无法读取' });
          return;
        }
      })
    );
    const uncertain =
      !api.native.turns.active(session) &&
      Object.values(journal.read(session).threads).some(row => row.phase === 'running' || row.phase === 'unknown');
    return {
      main: parent && { provider: parent.provider, model: parent.model },
      fallback,
      enabled: configured !== undefined,
      uncertain,
      groups: groups.filter(g => g?.entries.length),
      errors,
      policy: state,
      limit: limit(state),
      hostLimit: ctx.get('subagents')?.maxActiveSubagents ?? 1,
    };
  }

  async function set(session, request) {
    const previous = read(session);
    if (previous.rev !== request.rev) reject('会话授权已更新，请刷新。 / Stale model permissions.');
    const { mode, permission, concurrency } = request;
    if (
      !['off', 'inherit', 'selected'].includes(mode) ||
      !['consult', 'execute'].includes(permission) ||
      !Number.isSafeInteger(concurrency) ||
      concurrency < 1 ||
      concurrency > 32 ||
      !Array.isArray(request.routes)
    )
      reject('Invalid delegation settings.');
    const selected = new Map();
    if (mode === 'selected')
      for (const r of request.routes) {
        if (!isRoute(r) || !choices(session).configured?.some(item => sameRoute(item, r)))
          reject('官方设置尚未授权此模型。 / Check DSH model permissions.');
        if (channelOf(r.provider) && !api.manager.workspaceInfoOf(session)?.localAvailable)
          reject('Local CLI unavailable.');
        if (permission === 'consult' && channelOf(r.provider) === 'antigravity')
          reject('该渠道不支持严格只读。 / Read-only unavailable.');
        selected.set(routeKey(r), { provider: r.provider, model: r.model });
      }
    const policy = {
      rev: previous.rev + 1,
      mode: mode === 'selected' && !selected.size ? 'off' : mode,
      permission,
      concurrency,
      routes: [...selected.values()],
      binding: binding(session),
    };
    await journal.record(session, { op: 'policy', policy });
    if (JSON.stringify(read(session)) !== JSON.stringify(policy)) reject('Stale model permissions.');
    return policy;
  }
  return { read, choices, allowed, routes, permitted, limit, set, directory };
}
