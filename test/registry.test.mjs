import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import yaml from 'js-yaml';
import { derivePreset, parsePatchDocument, parseRegistryDocument } from '../lib/derive.mjs';
import { normalizeConfig } from '../lib/config.mjs';
import { snapshotFile } from '../lib/paths.mjs';
import { apply, status } from '../lib/index.mjs';

const fixture = readFileSync(new URL('fixtures/ptc-0.3.0-rc.5.patch.yml', import.meta.url), 'utf8');
const { plugins } = parsePatchDocument(yaml, fixture, 'ptc');
const document = { agentPreset: 'ptc', content: JSON.stringify(plugins) };
function isolate(t) {
  const old = process.env.EVOLVE_ROOT;
  const tmp = mkdtempSync(join(tmpdir(), 'evolve-registry-'));
  process.env.EVOLVE_ROOT = tmp;
  t.after(() => {
    if (old === undefined) delete process.env.EVOLVE_ROOT;
    else process.env.EVOLVE_ROOT = old;
    rmSync(tmp, { recursive: true, force: true });
  });
}

test('bare rows require registry identity and invalid updates preserve a valid snapshot', async t => {
  isolate(t);
  assert.throws(() => parsePatchDocument(yaml, document.content, 'ptc'));
  assert.throws(() => parseRegistryDocument(yaml, document, 'cordis'));
  assert.deepEqual(parseRegistryDocument(yaml, document, 'ptc').plugins, plugins);
  const ctx = { agentPresets: { async readDocument() { return document; } } };
  const config = normalizeConfig({ creationMode: false });
  const result = await derivePreset(ctx, config);
  assert.equal(result.source, 'agentPresets.readDocument(ptc)');
  const before = readFileSync(snapshotFile(), 'utf8');
  const duplicate = { id: 'unrelated', name: 'third-party' };
  ctx.agentPresets.readDocument = () => ({ ...document, content: JSON.stringify([...plugins, duplicate, duplicate]) });
  const fallback = await derivePreset(ctx, config);
  assert.equal(fallback.source, 'snapshot');
  assert.equal(fallback.degraded, true);
  assert.deepEqual(result.definition, fallback.definition);
  assert.equal(readFileSync(snapshotFile(), 'utf8'), before);
});

test('disposal during initial registration releases a late result without leaving callbacks', async t => {
  isolate(t);
  let releaseCount = 0;
  const { promise: started, resolve: start } = Promise.withResolvers();
  const { promise: pending, resolve: finish } = Promise.withResolvers();
  const disposers = [];
  const ctx = {
    effect(fn) { disposers.push(fn()); },
    logger: { warn() {}, info() {}, error() {} },
    agentPresets: {
      readDocument: () => document,
      register() { start(); return pending; },
    },
  };
  const done = apply(ctx, { creationMode: false });
  await started;
  for (const dispose of disposers) dispose();
  finish(() => releaseCount++);
  await done;
  assert.equal(releaseCount, 1);
  assert.equal(status().registered, false);
  assert.equal(disposers.length, 1);
});
