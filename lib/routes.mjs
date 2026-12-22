import { readTask, checkAcceptance, renderTaskCard, pendingAcceptance } from './task-card.mjs';
import { readProjectCards, addProjectCardItem, renderProjectCards, PROJECT_FILE } from './project-cards.mjs';

export const ROUTE_PREFIX = '/evolve-ptc';
export const ROUTES = {
  status: ROUTE_PREFIX + '/status',
  task: ROUTE_PREFIX + '/task/view',
  taskCheck: ROUTE_PREFIX + '/task/check',
  project: ROUTE_PREFIX + '/project/cards',
  cardReceived: ROUTE_PREFIX + '/cards/received',
};
const MAX_BODY = 64 * 1024;

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  res.setHeader('Cache-Control', 'no-store');
}

function sendJson(res, status, value) {
  cors(res);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('request body exceeds 64KB'));
        try { req.destroy(); } catch {}
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(new Error('invalid JSON body')); }
    });
    req.on('error', reject);
  });
}

function queryOf(req) {
  try {
    return new URL(req.url ?? '/', 'http://127.0.0.1').searchParams;
  } catch {
    return new URLSearchParams();
  }
}

/** 由宿主 webServer 原生注册：路由显式 auth:'anonymous' + CORS 头；但宿主 dsh-client-connection 的 webserver/authorize 会先拦截跨源 Origin（403），同源页面与无 Origin 的本机客户端可直接调用。 */
export function installRoutes(ctx, options = {}) {
  const received = new Map();
  const handlers = {
    [ROUTES.status](req, res) {
      if (req.method !== 'GET') return sendJson(res, 405, { ok: false, error: 'method not allowed' });
      let tasks = [];
      try { tasks = options.tasks?.() ?? []; } catch {}
      return sendJson(res, 200, { ok: true, routes: ROUTES, auth: 'none', ...(options.status?.() ?? {}), tasks });
    },
    [ROUTES.task](req, res) {
      if (req.method !== 'GET') return sendJson(res, 405, { ok: false, error: 'method not allowed' });
      const sessionId = queryOf(req).get('sessionId') ?? queryOf(req).get('session') ?? '';
      if (!sessionId) return sendJson(res, 400, { ok: false, error: 'sessionId is required' });
      const task = readTask(sessionId);
      return sendJson(res, 200, { ok: true, sessionId, task, card: renderTaskCard(task), pending: task ? pendingAcceptance(task).map(item => item.id) : [], projectFile: PROJECT_FILE });
    },
    async [ROUTES.taskCheck](req, res) {
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'method not allowed' });
      try {
        const body = await readJsonBody(req);
        if (!body.sessionId) return sendJson(res, 400, { ok: false, error: 'sessionId is required' });
        const task = checkAcceptance(body.sessionId, { acceptance_id: body.acceptance_id, done: body.done, evidence: body.evidence });
        return sendJson(res, 200, { ok: true, task, card: renderTaskCard(task), pending: pendingAcceptance(task).map(item => item.id) });
      } catch (error) {
        return sendJson(res, 400, { ok: false, error: error?.message ?? String(error) });
      }
    },
    [ROUTES.project](req, res) {
      const q = queryOf(req);
      const cwd = q.get('cwd') ?? '';
      if (req.method === 'GET') {
        if (!cwd) return sendJson(res, 400, { ok: false, error: 'cwd is required' });
        return sendJson(res, 200, { ok: true, cwd, file: PROJECT_FILE, cards: readProjectCards(cwd), text: renderProjectCards(cwd) });
      }
      if (req.method === 'POST') {
        return readJsonBody(req).then(body => {
          if (!body.cwd) return sendJson(res, 400, { ok: false, error: 'cwd is required' });
          const added = addProjectCardItem(body.cwd, body.kind, body.text);
          return sendJson(res, 200, { ok: true, item: added.item, file: added.file, text: renderProjectCards(body.cwd) });
        }, error => sendJson(res, 400, { ok: false, error: error?.message ?? String(error) }));
      }
      return sendJson(res, 405, { ok: false, error: 'method not allowed' });
    },
    async [ROUTES.cardReceived](req, res) {
      if (req.method === 'GET') {
        const sessionId = queryOf(req).get('sessionId') ?? '';
        return sendJson(res, 200, { ok: true, sessionId, received: received.get(sessionId) ?? [] });
      }
      if (req.method === 'POST') {
        try {
          const body = await readJsonBody(req);
          const sessionId = String(body.sessionId ?? '');
          if (!sessionId) return sendJson(res, 400, { ok: false, error: 'sessionId is required' });
          const entry = { ...body, receivedAt: new Date().toISOString() };
          const list = received.get(sessionId) ?? [];
          list.push(entry);
          if (list.length > 200) list.splice(0, list.length - 200);
          received.set(sessionId, list);
          return sendJson(res, 200, { ok: true, entry });
        } catch (error) {
          return sendJson(res, 400, { ok: false, error: error?.message ?? String(error) });
        }
      }
      return sendJson(res, 405, { ok: false, error: 'method not allowed' });
    },
  };
  const register = (server) => {
    const disposers = [];
    for (const [path, handler] of Object.entries(handlers)) {
      const registered = server.register({
        kind: 'exact',
        path,
        // 显式匿名：这两组路由供本地页面与任务卡直接调用，不依赖 DSH 的 Cookie/会话凭据。
        auth: 'anonymous',
        handler: async (req, res) => {
          if (req.method === 'OPTIONS') {
            cors(res);
            res.writeHead(204);
            res.end();
            return;
          }
          try {
            await handler(req, res);
          } catch (error) {
            if (!res.headersSent) sendJson(res, 500, { ok: false, error: error?.message ?? String(error) });
            else try { res.end(); } catch {}
          }
        },
      });
      if (typeof registered === 'function') disposers.push(registered);
      else if (registered && typeof registered.dispose === 'function') disposers.push(() => registered.dispose());
    }
    return () => { for (const dispose of disposers) { try { dispose(); } catch {} } };
  };
  let server = options.webServer;
  if (!server) {
    try { server = typeof ctx.get === 'function' ? ctx.get('webServer') : undefined; } catch { server = undefined; }
  }
  if (server && typeof server.register === 'function') return { installed: true, dispose: register(server) };
  if (typeof ctx.inject === 'function') {
    let dispose = null;
    let installed = false;
    try {
      ctx.inject(['webServer'], child => {
        const childServer = child.webServer ?? child.get?.('webServer');
        if (!childServer || typeof childServer.register !== 'function') return;
        installed = true;
        const d = register(childServer);
        dispose = () => { try { d(); } catch {} };
        // effect(callback) 会立即调用 callback 来取得清理函数；若直接把 dispose 当回调传进去，
        // 刚注册的路由会被当场注销（宿主表现为 404）。必须再包一层，让 dispose 在卸载时才执行。
        if (typeof child.effect === 'function') child.effect(() => () => dispose(), 'evolve-ptc routes');
      });
    } catch {}
    return { get installed() { return installed; }, dispose: () => { try { dispose?.(); } catch {} } };
  }
  return { installed: false, dispose() {} };
}

export const name = 'evolve-ptc-routes';
export const inject = ['webServer'];
export function apply(ctx, config = {}) {
  const result = installRoutes(ctx, config);
  ctx.effect?.(() => result.dispose?.(), 'evolve-ptc routes');
}
export default { name, inject, apply };
