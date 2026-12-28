// Wires the team service into Deep Group: projection, local files, bridge access for paired and
// launched clients, browser routes, the DSH digest and the deep_group tool.
//
// Who acts is always derived here, never read from a request:
//   browser route        → user (private view, may pair/revoke/authorize repositories)
//   deep_group tool      → dsh
//   launched CLI process → its bridge credential (codex / claude / antigravity)
//   paired client        → the member whose credential hash matches (external)

import { registerProjection } from '../core/layer.mjs';
import { readJsonBody, sendJson } from '../core/http-json.mjs';
import { createTeamFiles } from './team-files.mjs';
import { createTeamGit } from './team-git.mjs';
import { createTeamService, teamOfToken } from './team-service.mjs';
import { TEAM_EVENT, TEAM_KEY, blankTeam, foldTeam, latestDelivery, openBlockers, parseTeam, phaseOf, teamView } from './team-state.mjs';
import { READ_OPS, WRITE_OPS } from './team-ops.mjs';
import { overview } from './coordination.mjs';
import { latestDecision } from './assignment.mjs';
import { capacity, deepSeekQuota } from './capacity.mjs';
import { monitorQuota, samples } from '../group-system/quota.mjs';
import { controlReads, controlWrites } from '../group-system/commands.mjs';
import { installDispatcher } from '../group-system/host.mjs';
import { livePlan } from '../group-system/schedule.mjs';
import { memberInput } from '../group-system/inputs.mjs';

export const TEAM_PATH = '/deep-ptc/group/team';
export const teamRuntime = { api: undefined };

const STATUS = { invalid: 400, forbidden: 403, blocked: 409, not_found: 404, conflict: 409, stale_delivery: 409, closed: 409, unavailable: 503 };
const statusOf = res => res.ok ? 200 : STATUS[res.error?.code] ?? 400;
const MAX_MEMBER_ID = /^x-[a-z0-9][a-z0-9-]{1,30}$/u;

/**
 * @param options - `{ appendPluginRecord, covers(session), enabled(), readExecution?, readTask?, files?, git?, manager?() }`.
 */
export async function installTeam(ctx, options) {
  const projection = await registerProjection(ctx, {
    key: TEAM_KEY,
    stateVersion: 2,
    stateSchema: { parse: parseTeam },
    init: header => ({ ...blankTeam(), ...(header?.id ? { sessionId:header.id } : {}) }),
    apply: foldTeam,
    wire: { viewSchema: { parse: value => value }, view: state => teamView(state), summary: false },
  });
  const files = options.files ?? createTeamFiles();
  const store = {
    read: session => projection.stateOf(session) ?? blankTeam(),
    async append(session, record) {
      await options.appendPluginRecord(session, TEAM_EVENT, record);
      // Session append updates projections synchronously. Ask the host's durable writer
      // to flush before an external client is told the operation has been saved.
      return await ctx.get?.('sessions')?.flush?.(session);
    },
  };
  const manager = () => { try { return options.manager?.(); } catch { return undefined; } };
  const quotas = monitorQuota({ service: () => service, notify: session => {
    manager()?.notify?.(session.id);
    runtime.signal?.(session);
  } });
  const runtime = {
    group: options.readGroup,
    ready: session => typeof ctx.get?.('sessions')?.flush === 'function' && !!manager()?.ownsTurn &&
      ctx.get?.('agents')?.get?.(session.id)?.session === session,
  };
  const service = createTeamService({
    runtime,
    store,
    git: options.git === false ? undefined : (options.git ?? createTeamGit()),
    readExecution: options.readExecution,
    readTask: options.readTask,
    ratings: options.ratings, projects: options.projects, assignment: options.assignment, latestDecision,
    cliMembers: options.cliMembers, quotas: quotas.current,
    onPresence: session => manager()?.notify?.(session.id),
    onChange: session => {
      const teamId = store.read(session).teamId;
      if (teamId) { try { files.remember(teamId, session.id); } catch (error) { ctx.logger?.warn?.('Deep Group: team index not written (%s)', error?.message ?? error); } }
      manager()?.recheck?.(session);
      runtime.signal?.(session);
    },
  });

  const allowed = session => { try { return Boolean(session) && options.enabled() && options.covers(session); } catch { return false; } };
  Object.assign(runtime, installDispatcher(ctx, { service, manager, allowed, enabled: options.enabled, readGroup: options.readGroup }));
  ctx.effect?.(() => () => service.dispose());
  ctx.on?.('session/disposed', session => { service.release(session.id); quotas.release(session); });

  /** A live or resumable main Evolve PTC session. Resuming mounts the agent; it never runs a model turn. */
  async function sessionFor(sessionId) {
    if (typeof sessionId !== 'string' || !sessionId) return undefined;
    let session = ctx.get?.('agents')?.get?.(sessionId)?.session;
    if (!session) {
      const resolved = await ctx.get?.('sessionController')?.resolveAgent?.(sessionId).catch(() => undefined);
      session = resolved?.agent?.session;
    }
    return allowed(session) ? session : undefined;
  }

  async function authenticate(token) {
    const teamId = teamOfToken(token);
    if (!teamId) return undefined;
    const sessionId = files.teams()[teamId];
    const session = await sessionFor(sessionId);
    return session ? service.authenticate(session, token) : undefined;
  }

  /** One bridge request, from a launched CLI or a paired client. */
  async function bridge(grant, { method, query, body, signal }) {
    const session = await sessionFor(grant.sessionId);
    if (!session) return [503, { ok: false, error: { code: 'unavailable', message: 'The Deep PTC conversation for this team is not available on the host.' } }];
    const actor = service.actorFor(session, grant.member);
    if (method === 'POST' && body?.op === 'quota.report') {
      if (actor?.kind !== 'external' || !actor.scopes.includes('report') || (body.member && body.member !== actor.id)) {
        return [403, { ok: false, error: { code: 'forbidden', message: 'Only a paired member may report its own remaining percentage.' } }];
      }
      const q = capacity(body.value, 'percent', 'member');
      if (!q) return [400, { ok: false, error: { code: 'invalid', message: 'Expected a percentage in [0,100].' } }];
      await quotas.update(session, actor.id, [q]);
      return [200, { ok: true, result: { id: actor.id, until: q.until } }];
    }
    const res = method === 'GET'
      ? await service.read(session, actor, readArgs(query, signal))
      : await service.write(session, actor, body ?? {});
    return [statusOf(res), res];
  }

  async function ensureEndpoint() {
    const bridgeInstance = await manager()?.ensureBridge?.();
    if (bridgeInstance?.url) {
      files.publishEndpoint(bridgeInstance.url);
      return bridgeInstance.url;
    }
    return '';
  }

  async function pair(session, { id, label, scopes }) {
    if (!MAX_MEMBER_ID.test(String(id ?? ''))) return { ok: false, error: { code: 'invalid', message: 'Member ids look like x-name (lower case, 2–31 characters).' } };
    const res = await service.pair(session, { id, label, scopes });
    if (!res.ok) return res;
    files.remember(res.teamId, session.id);
    const url = await ensureEndpoint().catch(error => { ctx.logger?.warn?.('Deep Group: bridge did not start (%s)', error?.message ?? error); return ''; });
    const file = files.writePairing({ teamId: res.teamId, member: id, label, token: res.token });
    return { ok: true, result: { memberId: id, teamId: res.teamId, pairingFile: file, token: res.token, endpointReady: Boolean(url) } };
  }


  const api = {
    service,
    signal: runtime.signal,
    governs: session => !!livePlan(store.read(session), service.environment(session)),
    store,
    files,
    sessionFor,
    authenticate,
    bridge,
    pair,
    ensureEndpoint,
    sendConsultation(session, id) {
      const state = store.read(session);
      const request = state.requests[id];
      const approval = state.help?.[request?.approval];
      if (approval?.status === 'approved' && approval.taskVersion === service.authority(session).task?.version &&
          approval.requestId === id && state.leaderRev === approval.leaderRev) manager()?.consult?.(session, request);
    },
    quota: (session, id, info) => quotas.update(session, id, samples(id, info, Date.now()), info ? undefined : 'all')
      .catch(error => ctx.logger?.warn?.('Group System: quota update failed (%s)', error.message)),
    async setCapacity(session, input) {
      const id = input.member;
      if (!service.view(session).roster?.some(row => row.id === id)) return { ok: false, error: { code: 'invalid', message: 'Unknown member.' } };
      if (input.op === 'quota.refresh' && id !== 'dsh') return { ok: false, error: { code: 'invalid', message: 'Only DeepSeek account refresh is available.' } };
      const q = input.op === 'quota.refresh' ? await deepSeekQuota(ctx).catch(() => undefined)
        : capacity(input.value, input.unit, 'user');
      if (!q && input.op === 'quota.set' && input.value !== null) return { ok: false, error: { code: 'invalid', message: 'Invalid capacity.' } };
      await quotas.update(session, id, q ? [q] : [], !q && input.op === 'quota.set' ? 'user' : undefined);
      return { ok: true, result: { available: !!q } };
    },
    allowed,
    /** After the manager exists: clients that paired before a restart can reconnect right away. */
    start() {
      let url = '';
      if (Object.keys(files.teams()).length) {
        void ensureEndpoint().then(u => { url = u; }).catch(error => ctx.logger?.warn?.('Deep Group: team endpoint not published (%s)', error?.message ?? error));
      }
      return () => { if (url) { try { files.withdrawEndpoint(url); } catch { /* ignore */ } } };
    },
    view: session => service.view(session, 'user'),
    overview: (session, id) => overview(service.view(session, id)),
    digest: session => {
      const state = store.read(session);
      if (!state.teamId) return '';
      const board = overview(service.view(session, 'dsh'));
      if (board.system?.status === 'active') return 'Group System · use team overview on demand; wait by ending your turn.';
      return [digestFor(state, 'dsh'), memberInput(board, 'dsh')].filter(Boolean).join('\n');
    },
    /** deep_group action=team for DSH's own model. */
    async tool(session, args) {
      const op = String(args.op ?? 'list');
      const input = typeof args.args === 'object' && args.args ? args.args : {};
      const actor = service.actorFor(session, 'dsh');
      if (Object.hasOwn(input, 'op')) return { ok: false, error: { code: 'invalid', message: 'Specify op only at the top level.' } };
      if (READ_OPS.includes(op) || controlReads.includes(op)) return service.read(session, actor, readArgs({ ...input, op }));
      if (!WRITE_OPS.includes(op) && !controlWrites.includes(op) && !op.startsWith('task.')) return { ok: false, error: { code: 'invalid', message: `Unknown team op ${op}.` } };
      return service.write(session, actor, { ...input, op });
    },
  };
  return api;
}

function readArgs(query = {}, signal) {
  const get = key => typeof query.get === 'function' ? query.get(key) : query[key];
  const num = key => { const v = Number(get(key)); return Number.isFinite(v) ? v : undefined; };
  return { op: get('op') ?? 'list', since: num('since'), itemId: get('itemId') ?? undefined, filter: get('filter') ?? undefined,
    domain: get('domain'), minimum: num('minimum'), waitMs: (num('wait') ?? 0) * 1000, signal };
}

/** What DSH's model sees: only what concerns it, without clocks, so unchanged state adds nothing. */
export function digestFor(state, member) {
  if (!state?.teamId || !Object.keys(state.items ?? {}).length) return '';
  const items = Object.values(state.items).filter(i => !i.closedAt);
  const mine = items.filter(i => i.owner === member || i.reviewers?.includes(member));
  const asks = Object.values(state.requests ?? {}).filter(r => r.status === 'open' && r.recipients?.[member] && !['done'].includes(r.recipients[member].state));
  if (!mine.length && !asks.length) return '';
  const lines = [`# Deep Group team ${state.teamId}: ${mine.length} assigned item(s), ${mine.reduce((n, i) => n + openBlockers(i).length, 0)} blocker(s)`];
  lines.push('Read details with deep_group action=team op=list|changes|get; it never wakes anyone.');
  for (const item of mine.slice(0, 8)) {
    const d = latestDelivery(item);
    const last = (item.progress ?? []).at(-1);
    lines.push(`- ${item.id} [${phaseOf(item)}] ${item.title} — owner ${item.owner}${item.reviewers?.length ? `, review ${item.reviewers.join('/')}` : ''}${d ? `; delivery v${d.version} ${d.status}${d.git?.commit ? ` @${d.git.commit.slice(0, 12)}` : ''}` : ''}${last?.next ? `; next: ${last.next.slice(0, 120)}` : ''}`);
  }
  for (const r of asks.slice(0, 6)) lines.push(`- ${r.id} ${r.kind} from ${r.from}: ${r.title} [your receipt: ${r.recipients[member].state}${r.version ? `, v${r.version}` : ''}]`);
  return lines.join('\n');
}

/** Browser routes. The browser is the user; it gets the private view and the pairing operations. */
export function installTeamRoutes(ctx, { team, sessionOf, logger = ctx.logger }) {
  const server = ctx.get?.('webServer');
  if (typeof server?.register !== 'function') return () => {};
  return server.register({
    kind: 'exact',
    path: TEAM_PATH,
    handler: (req, res) => {
      const api = (() => { try { return team(); } catch { return undefined; } })();
      if (!api) return sendJson(res, 503, { ok: false, error: { code: 'unavailable', message: 'Team progress is not available.' } });
      if (req.method === 'GET') {
        const url = new URL(req.url ?? '/', 'http://127.0.0.1');
        const session = sessionOf(url.searchParams.get('sessionId') ?? '');
        if (!session) return sendJson(res, 404, { ok: false, error: { code: 'not_found', message: 'session not active' } });
        return api.service.read(session, api.service.actorFor(session, 'user'), readArgs(url.searchParams))
          .then(out => sendJson(res, statusOf(out), out))
          .catch(error => sendJson(res, 500, { ok: false, error: { code: 'unavailable', message: String(error?.message ?? error) } }));
      }
      if (req.method !== 'POST') { res.writeHead(405, { Allow: 'GET, POST' }); res.end(); return undefined; }
      readJsonBody(req, 256 * 1024).then(async body => {
        const session = sessionOf(body?.sessionId ?? '');
        if (!session) return sendJson(res, 404, { ok: false, error: { code: 'not_found', message: 'session not active' } });
        const { sessionId: _ignored, ...input } = body;
        let out;
        if (input.op === 'pair') out = await api.pair(session, input);
        else if (['quota.refresh','quota.set'].includes(input.op)) out = await api.setCapacity(session, input);
        else {
          out = await api.service.write(session, api.service.actorFor(session, 'user'), input);
          if (out.ok && !out.duplicate && input.op === 'help.decide' && out.result.requestId) api.sendConsultation(session, out.result.requestId);
          if (out.ok && input.op === 'member.revoke') api.files.dropPairing(api.store.read(session).teamId, input.id);
        }
        return sendJson(res, statusOf(out), { ...out, view: api.view(session) });
      }).catch(error => {
        logger?.warn?.('Deep Group team route error: %s', error?.message ?? error);
        try { sendJson(res, 400, { ok: false, error: { code: 'invalid', message: String(error?.message ?? error) } }); } catch { /* closed */ }
      });
      return undefined;
    },
  });
}
