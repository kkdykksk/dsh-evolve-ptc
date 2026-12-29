import { channelOf, sameRoute, routeKey } from './model-directory.mjs';
import { ownerOf } from '../project/workspace-owner.mjs';
import { digest } from '../group-system/rules.mjs';

// A CLI's plan agent is not a read-only sandbox.
const supportsConsult = cli => cli !== 'antigravity' && cli !== 'opencode';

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
    // This setting belongs to the host's own delegation tool. It can throw for
    // incomplete settings. Never turn that into a grant or hide the catalog.
    try {
      return { parent, fallback: preference?.defaultRoute?.() ?? parent, configured: preference?.allowedRoutes?.() };
    } catch {
      return { parent, fallback: parent, configured: [] };
    }
  };
  function available(session, route) {
    return api.enabled() && api.covers(session) && isRoute(route) &&
      (!channelOf(route.provider) || !!api.manager.workspaceInfoOf(session)?.localAvailable);
  }
  function allowed(session, route, policy = read(session)) {
    if (!available(session, route) || policy.mode === 'off') return false;
    if (policy.mode === 'selected') {
      if (!policy.routes.some(r => sameRoute(r, route))) return false;
      // Old selections were explicitly limited to the host list. Do not
      // reactivate a previously revoked route merely by upgrading the plugin.
      if (policy.scope === 'session') return true;
    } else if (channelOf(route.provider)) return false;
    return choices(session).configured?.some(r => sameRoute(r, route)) === true;
  }
  function routes(session) {
    const policy = read(session);
    const candidates = policy.mode === 'selected' ? policy.routes : choices(session).configured ?? [];
    return candidates.filter(r => allowed(session, r, policy)).map(({ provider, model }) => ({ provider, model }));
  }
  function permitted(session, route, permission) {
    if (!allowed(session, route))
      reject('本会话未授权该模型。请从 work.list 中选择已获许可的模型。 / Model not allowed. Choose from work.list.');
    if (permission === 'execute' && read(session).permission !== 'execute')
      reject('当前仅允许咨询。 / Consultation only.');
    if (permission === 'consult' && !supportsConsult(channelOf(route.provider))) {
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
          const entries = models.filter(row => typeof row?.id === 'string' && row.id.trim()).map(row => {
            const route = { provider: p.id, model: row.id };
            return {
              ...route,
              name: row.name || row.id,
              enabled: available(session, route),
              checked: state.mode === 'selected' && allowed(session, route, state),
              consult: supportsConsult(cli),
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
    const originalBinding = binding(session);
    if (mode === 'selected') {
      const llm = ctx.get('llm');
      const providers = new Set(llm.listProviders().map(p => p.id));
      const catalogs = new Map();
      for (const r of request.routes) {
        if (!available(session, r) || !providers.has(r.provider)) reject('当前渠道不可用。 / DSH provider unavailable.');
        if (permission === 'consult' && !supportsConsult(channelOf(r.provider)))
          reject('该渠道不支持严格只读。 / Read-only unavailable.');
        if (!catalogs.has(r.provider)) catalogs.set(r.provider, await llm.listModels(r.provider));
        if (!catalogs.get(r.provider).some(m => m.id === r.model))
          reject('模型不可用，请刷新后重新选择。 / DSH model unavailable.');
        selected.set(routeKey(r), { provider: r.provider, model: r.model });
      }
      if (originalBinding !== binding(session) || read(session).rev !== previous.rev)
        reject('工作区或授权已更新，请刷新。 / Stale model permissions.');
    }
    const policy = {
      rev: previous.rev + 1,
      mode: mode === 'selected' && !selected.size ? 'off' : mode,
      permission,
      concurrency,
      ...(selected.size ? { scope: 'session' } : {}),
      routes: [...selected.values()],
      binding: originalBinding,
    };
    await journal.record(session, { op: 'policy', policy });
    if (JSON.stringify(read(session)) !== JSON.stringify(policy)) reject('Stale model permissions.');
    return policy;
  }
  return { read, choices, allowed, routes, permitted, limit, set, directory };
}
