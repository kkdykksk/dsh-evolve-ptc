// Open-session requests from a desktop notice to the browser that shows the conversation.
//
// The notice process runs on the host and the window lives in the web client. The notice asks to
// continue a conversation; the host keeps the latest request and an SSE route (lib/notice-routes.mjs)
// carries it to the client, which selects that conversation (src/client/notice-open.js). A file of
// its own: new names never join a module an older live version still has in memory.

export const NOTICE_OPEN_PREFIX = '/deep-ptc/notices';
const KEEPALIVE_MS = 15_000;
export const NOTICE_OPEN_TTL_MS = 30_000;

/** One SSE message; the default event name keeps EventSource.onmessage as the single listener. */
export function openFrame(request) {
  return `data: ${JSON.stringify({ sessionId: request.sessionId, token: request.token })}\n\n`;
}

export function createNoticeOpener({ now = Date.now, ttlMs = NOTICE_OPEN_TTL_MS } = {}) {
  const clients = new Set();
  let pending;
  let serial = 0;
  const write = (res, request) => { try { res.write(openFrame(request)); } catch { /* the client went away */ } };
  function publish(sessionId) {
    if (typeof sessionId !== 'string' || sessionId === '') return undefined;
    pending = { sessionId, token: ++serial, at: now() };
    for (const res of clients) write(res, pending);
    return pending;
  }
  function attach(req, res) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(': deep-ptc notice stream\n\n');
    clients.add(res);
    if (pending !== undefined && now() - pending.at <= ttlMs) write(res, pending);
    const keepalive = setInterval(() => { try { res.write(': keepalive\n\n'); } catch { /* closed */ } }, KEEPALIVE_MS);
    keepalive.unref?.();
    const done = () => { clearInterval(keepalive); clients.delete(res); };
    req.on('close', done);
    res.on('close', done);
    res.on('error', done);
  }
  function stop() {
    for (const res of clients) { try { res.end(); } catch { /* already gone */ } }
    clients.clear();
    pending = undefined;
  }
  return { publish, attach, stop, clientCount: () => clients.size, pending: () => pending };
}
