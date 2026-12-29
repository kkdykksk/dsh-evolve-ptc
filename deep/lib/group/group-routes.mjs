// HTTP + SSE routes mounted on DSH's webServer for the Deep Group client UI.

import { readJsonBody, sendJson } from '../core/http-json.mjs';
import { GROUP_OPTIONS_PATH } from './cli-options.mjs';
import { CLI_MEMBER_IDS } from './group-state.mjs';

export const GROUP_CLIS_PATH = '/deep-ptc/group/clis';
export const GROUP_STATE_PATH = '/deep-ptc/group/state';
export const GROUP_STREAM_PATH = '/deep-ptc/group/stream';
export const GROUP_ACTION_PATH = '/deep-ptc/group/action';

const MAX_ID = 200;
const validId = value => typeof value === 'string' && value.length > 0 && value.length <= MAX_ID;
const methodNotAllowed = (res, allow) => { res.writeHead(405, { Allow: allow }); res.end(); };

/**
 * Install Deep Group HTTP and SSE endpoints on `ctx.webServer`.
 * @param service - `{ enabled(), manager, sessionOf(sessionId) }`.
 */
export function installGroupRoutes(ctx, service, { logger = ctx.logger } = {}) {
  const server = ctx.get?.('webServer');
  if (typeof server?.register !== 'function') return () => {};
  const disposers = [];
  const sseClients = new Set();
  // Observational reads do not append a potentially large catalog to the session's command log.
  if (service.directory) disposers.push(server.register({
    kind:'exact', path:'/deep-ptc/group/models',
    handler: async (req,res) => {
      if (req.method !== 'GET') return methodNotAllowed(res,'GET');
      const params = new URL(req.url ?? '/', 'http://localhost').searchParams;
      const id = params.get('sessionId');
      const session = validId(id) && service.enabled() && service.sessionOf(id);
      if (!session) return sendJson(res,404,{ok:false,error:'Main session unavailable.'});
      try {
        const data = await service.directory(session, params.get('refresh')==='1', params.get('only')==='work');
        if (!data || service.sessionOf(id)!==session) return sendJson(res,409,{ok:false,error:'Model service unavailable.'});
        return sendJson(res,200,{ok:true,data});
      } catch (error) { return sendJson(res,409,{ok:false,error:error.message}); }
    },
  }));

  // Deep Group is an optional leaf feature: its routes must never throw into the host webServer. If the
  // manager is unavailable (core layer failed to start) or a probe errors, degrade to a graceful payload
  // so the client shows "not detected" and every other route/feature keeps working.
  const managerOf = () => { try { return service.manager; } catch { return undefined; } };
  // Detection runs off the host thread; this waits for it (2.8.7). A manager from before 2.8.7 (live
  // update) has only the synchronous listClis.
  const clisPayload = async refresh => {
    const manager = managerOf();
    if (!manager) return { ok: true, enabled: service.enabled(), clis: [] };
    try {
      const clis = typeof manager.loadClis === 'function' ? await manager.loadClis(refresh) : manager.listClis(refresh);
      return { ok: true, enabled: service.enabled(), clis };
    } catch (error) { logger?.warn?.('Deep Group clis probe failed: %s', error?.message ?? error); return { ok: true, enabled: service.enabled(), clis: [] }; }
  };
  const statePayload = sessionId => {
    const manager = managerOf();
    if (!manager) return { ok: true, enabled: service.enabled(), state: undefined };
    try { return { ok: true, enabled: service.enabled(), state: manager.snapshotOf(sessionId) }; }
    catch (error) { logger?.warn?.('Deep Group state failed: %s', error?.message ?? error); return { ok: true, enabled: service.enabled(), state: undefined }; }
  };

  disposers.push(server.register({
    kind: 'exact',
    path: GROUP_CLIS_PATH,
    handler: (req, res) => {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      if (!service.enabled()) return sendJson(res, 200, { ok: true, enabled: false, clis: [] });
      const url = new URL(req.url ?? '/', 'http://localhost');
      const refresh = url.searchParams.get('refresh') === '1';
      return clisPayload(refresh).then(payload => sendJson(res, 200, payload), () => sendJson(res, 200, { ok: true, enabled: service.enabled(), clis: [] }));
    },
  }));

  disposers.push(server.register({
    kind: 'exact',
    path: GROUP_OPTIONS_PATH,
    handler: (req, res) => {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      const url = new URL(req.url ?? '/', 'http://localhost');
      const member = url.searchParams.get('member') ?? '';
      if (!CLI_MEMBER_IDS.includes(member)) return sendJson(res, 400, { ok: false, error: 'invalid member' });
      const sessionId = url.searchParams.get('sessionId') ?? '';
      const refresh = url.searchParams.get('refresh') === '1';
      if (!service.enabled()) return sendJson(res, 403, { ok: false, error: 'Deep Group is disabled.' });
      const session = validId(sessionId) ? service.sessionOf?.(sessionId) : undefined;
      if (!session) return sendJson(res, 404, { ok: false, error: 'Unknown session.' });
      const manager = managerOf();
      if (!manager) return sendJson(res, 503, { ok: false, error: 'Deep Group manager unavailable.' });
      const ac = new AbortController();
      const onClose = () => ac.abort('client-disconnected');
      req.on?.('close', onClose);
      return Promise.resolve()
        .then(() => manager.loadCatalog(member, { session, refresh, signal: ac.signal }))
        .then(catalog => {
          req.off?.('close', onClose);
          if (!res.writableEnded && !res.destroyed) sendJson(res, 200, { ok: true, catalog });
        })
        .catch(error => {
          req.off?.('close', onClose);
          if (ac.signal.aborted || res.writableEnded || res.destroyed) return;
          logger?.warn?.('Deep Group options probe failed for %s: %s', member, error?.message ?? error);
          sendJson(res, 502, { ok: false, error: 'Unable to load CLI options.' });
        });
    },
  }));

  disposers.push(server.register({
    kind: 'exact',
    path: GROUP_STATE_PATH,
    handler: (req, res) => {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      const url = new URL(req.url ?? '/', 'http://localhost');
      const sessionId = url.searchParams.get('sessionId') ?? '';
      if (!validId(sessionId)) return sendJson(res, 400, { ok: false, error: 'invalid sessionId' });
      if (!service.enabled()) return sendJson(res, 403, { ok: false, error: 'Deep Group is disabled.' });
      if (typeof service.sessionOf === 'function' && !service.sessionOf(sessionId)) {
        return sendJson(res, 404, { ok: false, error: 'Unknown session.' });
      }
      return sendJson(res, 200, statePayload(sessionId));
    },
  }));

  disposers.push(server.register({
    kind: 'exact',
    path: GROUP_STREAM_PATH,
    handler: (req, res) => {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      const url = new URL(req.url ?? '/', 'http://localhost');
      const sessionId = url.searchParams.get('sessionId') ?? '';
      if (!validId(sessionId)) return sendJson(res, 400, { ok: false, error: 'invalid sessionId' });
      if (!service.enabled()) return sendJson(res, 403, { ok: false, error: 'Deep Group is disabled.' });
      if (typeof service.sessionOf === 'function' && !service.sessionOf(sessionId)) {
        return sendJson(res, 404, { ok: false, error: 'Unknown session.' });
      }
      res.writeHead(200, {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-cache, no-transform',
        connection: 'keep-alive',
      });
      let closed = false;
      let unsubscribe = () => {};
      let ping;
      const close = () => {
        if (closed) return;
        closed = true;
        if (ping !== undefined) clearInterval(ping);
        try { unsubscribe(); } catch { /* already gone */ }
        sseClients.delete(close);
        try { res.end(); } catch { /* already closed */ }
      };
      const write = payload => {
        if (closed || res.writableEnded || res.destroyed) { close(); return; }
        try { res.write(`data: ${JSON.stringify(payload)}\n\n`); }
        catch { close(); }
      };
      const manager = managerOf();
      write({ type: 'state', snapshot: statePayload(sessionId).state });
      if (!closed) {
        unsubscribe = manager ? manager.subscribe(sessionId, write) : () => {};
        ping = setInterval(() => {
          if (closed || res.writableEnded || res.destroyed) { close(); return; }
          try { res.write(': ping\n\n'); } catch { close(); }
        }, 20_000);
        ping.unref?.();
        sseClients.add(close);
        req.on?.('close', close);
        req.on?.('error', close);
        res.on?.('close', close);
        res.on?.('error', close);
      }
    },
  }));

  disposers.push(server.register({
    kind: 'exact',
    path: GROUP_ACTION_PATH,
    handler: (req, res) => {
      if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
      readJsonBody(req, 512 * 1024).then(async body => {
        if (!service.enabled()) return sendJson(res, 403, { ok: false, error: 'Deep Group is disabled in settings.' });
        const sessionId = body?.sessionId;
        if (!validId(sessionId)) return sendJson(res, 400, { ok: false, error: 'invalid sessionId' });
        const session = service.sessionOf?.(sessionId);
        if (!session) return sendJson(res, 404, { ok: false, error: 'session not active' });
        const manager = managerOf();
        if (!manager) return sendJson(res, 503, { ok: false, error: 'Deep Group manager unavailable.' });
        const op = body?.op;

        if (op === 'wake') {
          const state = await manager.wake(session, body.member);
          return sendJson(res, 200, { ok: true, state });
        }
        if (op === 'sleep') {
          const state = await manager.sleep(session, body.member);
          return sendJson(res, 200, { ok: true, state });
        }
        if (op === 'configure') {
          const state = await manager.configureMember(session, body.member, {
            model: body.model,
            effort: body.effort,
            permission: body.permission,
          });
          return sendJson(res, 200, { ok: true, state });
        }
        if (op === 'steer') {
          try {
            await manager.steerTurn(session, body.member, body.streamId, body.text);
            return sendJson(res, 200, { ok: true });
          } catch (error) {
            return sendJson(res, 409, { ok: false, error: String(error?.message ?? error) });
          }
        }
        if (op === 'send') {
          // What can be known now (busy, empty text, remote/unknown cwd) is answered here, so the view can show it.
          try { manager.checkSend?.(session, body.member, body.text, body); }
          catch (error) { return sendJson(res, 409, { ok: false, error: String(error?.message ?? error) }); }
          const settings = (typeof body.model === 'string' || typeof body.effort === 'string' || typeof body.permission === 'string')
            ? { model: body.model, effort: body.effort, permission: body.permission }
            : undefined;
          // Dispatch asynchronously so the HTTP call returns quickly while SSE streams tokens live.
          const pending = manager.sendToCli(session, body.member, body.text, { role: 'user', from: 'user', settings, taskVersion: body.taskVersion });
          pending.catch(error => logger?.warn?.('Deep Group send to %s failed: %s', body.member, error?.message ?? error));
          return sendJson(res, 202, { ok: true, accepted: true, state: manager.snapshotOf(sessionId) });
        }
        if (op === 'interrupt') {
          await manager.interrupt(session, body.member);
          return sendJson(res, 200, { ok: true, state: manager.snapshotOf(sessionId) });
        }
        if (op === 'clear') {
          const state = await manager.clearThread(session, body.member);
          return sendJson(res, 200, { ok: true, state });
        }
        if (op === 'send_card') {
          const result = await manager.sendGroupCard(session, 'user', body);
          return sendJson(res, 200, { ok: true, result, state: manager.snapshotOf(sessionId) });
        }
        if (op === 'delegate') {
          const result = await manager.delegateTask(session, 'user', body);
          return sendJson(res, 200, { ok: true, result, state: manager.snapshotOf(sessionId) });
        }
        if (op === 'decide') {
          const state = await manager.decideDelegation(session, body.cardId, body.decision);
          return sendJson(res, 200, { ok: true, state });
        }
        if (op === 'reply_card') {
          const result = await manager.replyCard(session, 'user', body);
          return sendJson(res, 200, { ok: true, result, state: manager.snapshotOf(sessionId) });
        }
        if (op === 'auth') {
          const state = await manager.setAuthorization(session, body.from, body.to, body.allow);
          return sendJson(res, 200, { ok: true, state });
        }
        return sendJson(res, 400, { ok: false, error: `Unknown Deep Group action: ${op}` });
      }).catch(error => {
        logger?.warn?.('Deep Group route error: %s', error?.message ?? error);
        try { sendJson(res, 400, { ok: false, error: String(error?.message ?? error) }); } catch { /* closed */ }
      });
    },
  }));

  return () => {
    for (const close of [...sseClients]) close();
    for (const dispose of disposers) { try { dispose?.(); } catch { /* already gone */ } }
  };
}
