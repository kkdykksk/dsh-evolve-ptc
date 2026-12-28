// The plugin's own routes for cards.
//
// Two jobs:
//  - The conversation view reports that it is open and which cards it drew (lib/interaction/presence.mjs).
//    Cards never depend on it; only a question that should not wait for nobody reads it.
//  - A view whose session projection stopped advancing can ask for the current task card directly
//    instead of waiting for a frame that may never come.
//
// A route of its own, next to the notice, sound and skill routes: the plugin's HTTP surface stays split
// by purpose, and this module waits for a web server that mounts after the plugin.
import { readJsonBody as readJson, sendJson as json } from '../core/http-json.mjs';

export const CARDS_RECEIVED_PATH = '/deep-ptc/cards/received';
export const TASK_VIEW_PATH = '/deep-ptc/task/view';
const MAX_FIELD = 200;
const validField = field => typeof field === 'string' && field.length > 0 && field.length <= MAX_FIELD;

const methodNotAllowed = (res, allow) => { res.writeHead(405, { Allow: allow }); res.end(); };

/**
 * @param service - `{ viewing(sessionId), received(sessionId, key), viewTask(sessionId) }`.
 */
export function installCardRoutes(ctx, service, { logger = ctx.logger } = {}) {
  const server = ctx.get?.('webServer');
  if (typeof server?.register !== 'function') return () => {};
  const disposers = [];
  const warn = (message, error) => logger?.warn?.(message, error?.message);

  disposers.push(server.register({ kind: 'exact', path: CARDS_RECEIVED_PATH, handler: (req, res) => {
    if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
    readJson(req).then(body => {
      const { sessionId, key, viewing } = body ?? {};
      const validReport = viewing === true ? key === undefined : validField(key);
      if (!validField(sessionId) || !validReport) return json(res, 400, { error: 'invalid card report' });
      // A browser announcing its presence has not acknowledged any card.
      if (viewing === true) service.viewing?.(sessionId);
      else service.received(sessionId, key);
      json(res, 200, { ok: true });
    }).catch(error => {
      warn('Deep PTC: a card receipt was unreadable (%s)', error);
      try { json(res, 400, { error: 'bad request' }); } catch { /* already closed */ }
    });
  } }));

  disposers.push(server.register({ kind: 'exact', path: TASK_VIEW_PATH, handler: (req, res) => {
    if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
    let sessionId = '';
    try { sessionId = new URL(req.url ?? '/', 'http://localhost').searchParams.get('sessionId') ?? ''; } catch { /* empty */ }
    if (!validField(sessionId)) return json(res, 400, { error: 'invalid sessionId' });
    let view;
    try { view = service.viewTask(sessionId); } catch (error) { warn('Deep PTC: a task view read failed (%s)', error); }
    if (view === undefined) return json(res, 404, { error: 'unknown session' });
    return json(res, 200, { ok: true, view });
  } }));

  return () => { for (const dispose of disposers) { try { dispose?.(); } catch { /* already gone */ } } };
}
