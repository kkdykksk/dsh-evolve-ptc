// JSON over the host's web server, for the plugin's own routes (skills, sounds).
//
// A file of its own: after a live update, modules of the previous version may still be in memory
// (scripts/check-live-update.mjs), so new names never join an existing file.

export const MAX_JSON_BODY = 64 * 1024;

export function sendJson(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

/** The request body as JSON (`{}` when empty); larger than `limit` bytes rejects and closes the request. */
export function readJsonBody(req, limit = MAX_JSON_BODY) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > limit) { reject(new Error('body too large')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (error) { reject(error); } });
    req.on('error', reject);
  });
}
