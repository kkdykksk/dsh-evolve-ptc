// The host route that carries a desktop notice's "continue this conversation" to the web client.
//
// A route of its own, next to the sound and skill routes: the plugin's HTTP surface stays split by
// purpose, and this module can wait for a web server that mounts after the plugin.

import { NOTICE_OPEN_PREFIX } from './notice-open.mjs';

export function installNoticeRoutes(ctx, opener, { logger = ctx.logger } = {}) {
  const server = ctx.get?.('webServer');
  if (typeof server?.register !== 'function') return () => {};
  return server.register({ kind: 'exact', path: `${NOTICE_OPEN_PREFIX}/open`, handler: (req, res) => {
    if (req.method !== 'GET') {
      res.writeHead(405, { Allow: 'GET' });
      res.end();
      return;
    }
    try { opener.attach(req, res); } catch (error) {
      logger?.warn?.('Deep PTC: notice open route failed (%s)', error?.message);
      try { res.destroy(); } catch { /* already closed */ }
    }
  } });
}
