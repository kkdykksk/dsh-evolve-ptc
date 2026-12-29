import test from 'node:test';
import assert from 'node:assert/strict';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

test('doctor checks offline composition, private overrides and a live profile without writing files', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'evolve-doctor-'));
  let competingPreset = false;
  const server = createServer((req, res) => {
    assert.equal(req.url, '/evolve-ptc/diagnostics');
    res.end(JSON.stringify({ ok: true, presetId: 'evolve-ptc', registered: true, upstream: { provider: 'bundled', registered: true, version: '3.7.0' }, integration: { mode: 'unified', features: { taskSystem: true }, competingPreset,
      published: { workflow: true, skills: true, questions: 'ask_user', tasks: 'task', checklist: true } } }));
  });
  t.after(() => {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  async function run(...args) {
    const cli = fileURLToPath(new URL('../bin/doctor.mjs', import.meta.url));
    const options = { env: { ...process.env, EVOLVE_ROOT: dir } };
    const { stdout, code } = await promisify(execFile)(process.execPath, [cli, '--json', ...args], options)
      .catch(error => { if (error.code !== 1) throw error; return error; });
    assert(!stdout.includes(dir) && !stdout.includes('PRIVATE_VALUE'));
    const report = JSON.parse(stdout);
    assert.equal(report.ok, code !== 1);
    return report;
  }
  writeFileSync(join(dir, 'config.json'), '{"wslDistribution":"PRIVATE_VALUE","PRIVATE_VALUE":true}');
  const report = await run('--preset', 'test/fixtures/ptc-0.3.0-rc.5.patch.yml', '--port', String(server.address().port));
  assert.equal(report.ok, true);
  assert(report.checks.some(c => c.id === 'overrides' && c.status === 'warn'));
  assert(report.checks.some(c => c.id === 'live' && c.status === 'ok'));
  assert(report.checks.some(c => c.id === 'published' && c.detail.includes('ask_user') && c.detail.includes('evolve_task')));
  competingPreset = true;
  const conflict = await run('--port', String(server.address().port));
  assert.equal(conflict.ok, false);
  assert(conflict.checks.some(c => c.id === 'conflict' && c.status === 'error'));
  assert.equal((await run('--port', '1234/redirect')).ok, false);
  writeFileSync(join(dir, 'config.json'), 'not json');
  assert.equal((await run()).ok, false);
  assert.deepEqual(readdirSync(dir), ['config.json']);
});
