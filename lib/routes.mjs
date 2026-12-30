import { realpathSync, statSync } from 'node:fs';
import { delimiter, isAbsolute, parse, relative, sep } from 'node:path';
import {
  readTask, checkAcceptance, pauseTask, resumeTask, cancelTask, renderTaskCard, pendingAcceptance,
} from './task-card.mjs';
import { readProjectCards, addProjectCardItem, renderProjectCards, PROJECT_FILE } from './project-cards.mjs';

export const ROUTE_PREFIX = '/evolve-ptc';
export const ROUTES = Object.freeze({
  status: ROUTE_PREFIX + '/status',
  diagnostics: ROUTE_PREFIX + '/diagnostics',
  firstRun: ROUTE_PREFIX + '/first-run',
  task: ROUTE_PREFIX + '/task/view',
  taskCheck: ROUTE_PREFIX + '/task/check',
  taskControl: ROUTE_PREFIX + '/task/control',
  project: ROUTE_PREFIX + '/project/cards',
  cardReceived: ROUTE_PREFIX + '/cards/received',
});
const MAX_BODY = 64 * 1024;
const controls = new Map([['pause', pauseTask], ['resume', resumeTask], ['cancel', cancelTask]]);
function fail(message, statusCode = 400) {
  throw Object.assign(new Error(message), { statusCode });
}

function localRequest(req) {
  const peer = req.socket?.remoteAddress;
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(peer)) return false;
  const { host, origin, 'sec-fetch-site': site } = req.headers;
  if (!/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(host)) return false;
  if (site && !['none', 'same-origin'].includes(site)) return false;
  if (origin === undefined) return true;
  const protocol = req.socket.encrypted ? 'https:' : 'http:';
  return origin === new URL(protocol + '//' + host).origin;
}

async function readBody(req) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) fail('Expected application/json', 415);
  if (Number(req.headers['content-length']) > MAX_BODY) {
    req.resume();
    fail('Request exceeds 64 KiB', 413);
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > MAX_BODY) {
      req.resume();
      fail('Request exceeds 64 KiB', 413);
    }
    chunks.push(chunk);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { fail('Invalid JSON'); }
  if (!body || Array.isArray(body) || typeof body !== 'object') fail('Expected a JSON object');
  return body;
}

function id(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 512 || /[\0-\x1f]/.test(value)) fail('sessionId is required');
  return value;
}

function workspace(cwd, sessionId) {
  if (typeof cwd !== 'string' || !isAbsolute(cwd)) fail('Absolute cwd is required');
  const windowsRemote = path => process.platform === 'win32' && /^[\\/]{2}/.test(path);
  if (windowsRemote(cwd)) fail('Remote paths are not supported', 403);
  const roots = (process.env.EVOLVE_PROJECT_ROOTS || process.cwd()).split(delimiter).filter(Boolean);
  const bound = sessionId && readTask(id(sessionId))?.workspace;
  function inside(root, path) {
    const diff = relative(root, path);
    return diff === '' || (!isAbsolute(diff) && diff !== '..' && !diff.startsWith('..' + sep));
  }
  const candidates = (bound ? [bound] : roots).filter(root => isAbsolute(root) && !windowsRemote(root) && inside(root, cwd));
  for (const root of candidates) {
    try {
      const real = realpathSync(root);
      if (real === parse(real).root || windowsRemote(real)) continue;
      const dir = realpathSync(cwd);
      if (inside(real, dir) && statSync(dir).isDirectory()) return dir;
    } catch { /* try the next allowed root */ }
  }
  fail('Outside the session or configured project roots', 403);
}

function view(sessionId, task) {
  return {
    sessionId, task, card: renderTaskCard(task), projectFile: PROJECT_FILE,
    pending: task ? pendingAcceptance(task).map(item => item.id) : [],
  };
}

export function installRoutes(ctx, options = {}) {
  const received = new Map();
  // Count bytes across sessions too. Per-session limits alone can hold gigabytes.
  let receiptBytes = 0;
  const receiptSizes = new WeakMap();
  function dropFirst(key) {
    const entries = received.get(key);
    receiptBytes -= receiptSizes.get(entries.shift());
    if (!entries.length) received.delete(key);
  }
  let stopped = false;
  let release = null;

  async function dispatch(path, req) {
    const post = req.method === 'POST';
    const both = path === ROUTES.project || path === ROUTES.cardReceived;
    const write = path === ROUTES.taskCheck || path === ROUTES.taskControl || path === ROUTES.firstRun;
    if (!['GET', 'POST'].includes(req.method) || (!both && post !== write)) fail('Method not allowed', 405);
    const q = new URL(req.url, 'http://localhost').searchParams;
    const body = post ? await readBody(req) : null;
    if (stopped) fail('Plugin unloaded', 503);
    if (path === ROUTES.status) {
      return { routes: ROUTES, auth: 'none', ...options.status?.(), tasks: options.tasks?.() ?? [] };
    }
    if (path === ROUTES.diagnostics) return await options.diagnostics?.() ?? {};
    if (path === ROUTES.firstRun) {
      if (body.action !== 'claim') fail('Expected claim');
      return options.firstRun?.() ?? { show: false };
    }
    if (path === ROUTES.project) {
      const cwd = workspace(post ? body.cwd : q.get('cwd'), post ? body.sessionId : q.get('sessionId'));
      if (post) {
        const added = addProjectCardItem(cwd, body.kind, body.text);
        return { item: added.item, file: added.file, text: renderProjectCards(cwd) };
      }
      const cards = readProjectCards(cwd);
      return { cwd, file: PROJECT_FILE, cards, text: renderProjectCards(cards) };
    }
    const sessionId = id(post ? body.sessionId : q.get('sessionId') ?? q.get('session'));
    if (path === ROUTES.task) return view(sessionId, readTask(sessionId));
    if (write) {
      const { expected_revision, reason, confirm, acceptance_id, done, evidence } = body;
      if (path === ROUTES.taskCheck) {
        // 0.4 clients can still check items without passing a revision.
        return view(sessionId, checkAcceptance(sessionId, { expected_revision, acceptance_id, done, evidence }));
      }
      const action = controls.get(body.action);
      if (!action) fail('Expected pause, resume or cancel');
      if (!Number.isSafeInteger(expected_revision) || expected_revision < 0) fail('expected_revision is required');
      return view(sessionId, action(sessionId, { reason, confirm, expected_revision }));
    }
    if (!post) return { sessionId, received: received.get(sessionId) ?? [] };
    const entry = { ...body, receivedAt: new Date().toISOString() };
    const list = received.get(sessionId) ?? [];
    const bytes = Buffer.byteLength(JSON.stringify(entry));
    receiptSizes.set(entry, bytes);
    receiptBytes += bytes;
    list.push(entry);
    if (list.length > 200) dropFirst(sessionId);
    received.delete(sessionId);
    received.set(sessionId, list);
    while (received.size > 200 || receiptBytes > 4 * 1024 * 1024) dropFirst(received.keys().next().value);
    return { entry };
  }

  const handler = path => async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const send = (status, value) => {
      const data = JSON.stringify(value);
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
      res.end(data);
    };
    try {
      if (!localRequest(req)) fail('Same-origin loopback requests only', 403);
      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        return res.end();
      }
      send(200, { ok: true, ...await dispatch(path, req) });
    } catch (error) {
      if (res.headersSent || res.destroyed) return;
      const { code, revision, statusCode } = error;
      send(statusCode ?? (code ? 500 : 400), { ok: false, code, revision, error: error.message });
    }
  };

  function mount(server) {
    if (stopped || typeof server?.register !== 'function') return;
    release?.();
    const disposers = [];
    const cleanup = () => {
      for (const dispose of disposers.splice(0).reverse()) { try { dispose(); } catch {} }
      if (release === cleanup) release = null;
    };
    try {
      for (const path of Object.values(ROUTES)) {
        const route = server.register({ kind: 'exact', path, auth: 'anonymous', handler: handler(path) });
        if (typeof route === 'function') disposers.push(route);
        else if (route?.dispose) disposers.push(() => route.dispose());
      }
      release = cleanup;
      return cleanup;
    } catch (error) {
      cleanup();
      throw error;
    }
  }
  let server = options.webServer;
  try { server ??= ctx.get?.('webServer'); } catch {}
  if (server?.register) mount(server);
  else ctx.inject?.(['webServer'], child => {
    if (stopped) return;
    const cleanup = mount(child.webServer ?? child.get?.('webServer'));
    if (cleanup) child.effect?.(() => cleanup, 'evolve-ptc routes');
  });
  return {
    get installed() { return Boolean(release); },
    dispose() { stopped = true; release?.(); received.clear(); receiptBytes = 0; },
  };
}

export const name = 'evolve-ptc-routes';
export const inject = ['webServer'];
export function apply(ctx, config = {}) {
  const result = installRoutes(ctx, config);
  ctx.effect?.(() => () => result.dispose(), 'evolve-ptc routes');
}
export default { name, inject, apply };
