import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, existsSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installRoutes, ROUTES } from '../lib/routes.mjs';
import { claimFirstRun } from '../lib/first-run.mjs';
import { createTask } from '../lib/task-card.mjs';

test('local HTTP, concurrency, project boundaries and receipts', async t => {
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'evolve-http-')));
  const cwd = join(tmp, 'allowed');
  const other = join(tmp, 'elsewhere');
  mkdirSync(cwd);
  mkdirSync(other);
  const old = { EVOLVE_ROOT: process.env.EVOLVE_ROOT, EVOLVE_PROJECT_ROOTS: process.env.EVOLVE_PROJECT_ROOTS };
  process.env.EVOLVE_ROOT = join(tmp, 'state');
  process.env.EVOLVE_PROJECT_ROOTS = cwd;
  const routes = new Map();
  const handle = installRoutes({}, {
    webServer: { register({ path, handler }) { routes.set(path, handler); return () => routes.delete(path); } },
    diagnostics: () => ({ generation: 12 }),
    firstRun: () => claimFirstRun({ root: tmp }),
  });
  const server = createServer((req, res) => routes.get(req.url.split('?')[0])(req, res));
  t.after(async () => {
    handle.dispose();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    for (const [key, value] of Object.entries(old)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    rmSync(tmp, { recursive: true, force: true });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  const get = (path, headers = {}) => fetch(url + path, { headers });
  const post = (path, body, headers = {}) => fetch(url + path, {
    method: 'POST', body: JSON.stringify(body), headers: { origin: url, 'content-type': 'application/json', ...headers },
  });
  assert.equal((await get(ROUTES.diagnostics).then(r => r.json())).generation, 12);
  const claim = () => post(ROUTES.firstRun, { action: 'claim' }).then(r => r.json());
  assert.equal((await get(ROUTES.firstRun)).status, 405);
  assert.equal((await post(ROUTES.firstRun, {})).status, 400);
  assert.equal((await post(ROUTES.firstRun, { action: 'claim' }, { origin: 'https://untrusted.invalid' })).status, 403);
  const windows = await Promise.all([claim(), claim()]);
  assert.equal(windows.filter(item => item.show).length, 1);
  assert.equal(windows.find(item => item.show).concurrency, 4);
  assert.equal((await claim()).show, false);
  assert.equal((await get(ROUTES.status, { origin: 'https://untrusted.invalid' })).status, 403);
  assert.equal((await get(ROUTES.status, { origin: 'null' })).status, 403);
  assert.equal((await get(ROUTES.status)).headers.get('access-control-allow-origin'), null);
  assert.equal((await post(ROUTES.taskCheck, {}, { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await post(ROUTES.cardReceived, { data: '界'.repeat(23000) })).status, 413);
  assert.equal((await post(ROUTES.taskControl, [])).status, 400);
  const sessionId = 'test-1';
  const task = createTask(sessionId, { cwd, objective: 'Ship', acceptance: ['test'], require_evidence: true });
  const input = { sessionId, expected_revision: task.revision, acceptance_id: 'A1', done: true };
  assert.equal((await post(ROUTES.taskCheck, input)).status, 400);
  const replies = await Promise.all(['one', 'two'].map(evidence => post(ROUTES.taskCheck, { ...input, evidence })));
  assert.deepEqual(replies.map(r => r.status).sort(), [200, 409]);
  const conflict = await replies.find(r => r.status === 409).json();
  assert.equal(conflict.code, 'REVISION_CONFLICT');
  const change = (action, revision, confirm) => post(ROUTES.taskControl, { sessionId, action, expected_revision: revision, confirm });
  assert.equal((await change('pause')).status, 400);
  let revision = conflict.revision;
  for (const action of ['pause', 'resume', 'cancel']) {
    if (action === 'cancel') assert.equal((await change(action, revision)).status, 400);
    const result = await change(action, revision, true).then(r => r.json());
    assert.equal(result.task.revision, ++revision);
    assert.deepEqual(result.pending, []);
  }
  assert.equal((await get(ROUTES.task + '?sessionId=' + sessionId).then(r => r.json())).task.status, 'cancelled');
  const add = cwd => post(ROUTES.project, { cwd, sessionId, kind: 'rule', text: 'npm test' });
  assert.equal((await add(cwd)).status, 200);
  assert.equal((await add(other)).status, 403);
  assert.equal((await get(ROUTES.project + '?cwd=' + encodeURIComponent(other))).status, 403);
  const link = join(cwd, 'linked');
  symlinkSync(other, link, process.platform === 'win32' ? 'junction' : 'dir');
  assert.equal((await add(link)).status, 403);
  assert(!existsSync(join(other, 'PROJECT-CARDS.md')));
  assert.equal((await post(ROUTES.cardReceived, { sessionId, card: 1 })).status, 200);
  assert.equal((await get(ROUTES.cardReceived + '?sessionId=' + sessionId).then(r => r.json())).received[0].card, 1);
  for (let i = 0; i < 70; i++) {
    const response = await post(ROUTES.cardReceived, { sessionId: 'large', i, data: 'a'.repeat(62000) });
    assert.equal(response.status, 200);
    await response.arrayBuffer();
  }
  const large = await get(ROUTES.cardReceived + '?sessionId=large').then(r => r.json());
  assert(large.received.length < 70);
  assert.equal(large.received.at(-1).i, 69);
  handle.dispose();
  assert.equal(routes.size, 0);
  assert.equal(handle.installed, false);
});

test('late injection and partial registration are reversible', () => {
  let attach, count = 0;
  const handle = installRoutes({ inject(_, cb) { attach = cb; } });
  handle.dispose();
  const webServer = { register() {
    if (count === 2) throw new Error('duplicate');
    count++;
    return () => count--;
  } };
  attach({ webServer });
  assert.equal(count, 0);
  assert.throws(() => installRoutes({}, { webServer }), /duplicate/);
  assert.equal(count, 0);
});
