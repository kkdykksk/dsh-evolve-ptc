import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { claimFirstRun } from '../lib/first-run.mjs';
import { modelState, foldModel, MODEL_EVENT } from '../deep/lib/native/model-state.mjs';
import { delegationPolicy } from '../deep/lib/native/delegation-policy.mjs';

test('new sessions start at four, respecting DSH limits and existing grants', () => {
  const state = modelState('demo');
  assert.equal(state.policy.concurrency, 4);
  assert.equal(state.policy.permission, 'consult');
  const limit = maxActiveSubagents => delegationPolicy({ get: () => ({ maxActiveSubagents }) }).limit(state.policy);
  assert.deepEqual([0, 1, 3, 8].map(limit), [0, 1, 3, 4]);
  const saved = { ...state.policy, rev: 1, concurrency: 2, mode: 'off' };
  assert.deepEqual(foldModel(state, {
    type: MODEL_EVENT, data: { v: 1, sessionId: 'demo', op: 'policy', policy: saved },
  }).policy, saved);
});

test('once per desktop profile, installation and version, independent of web origin', t => {
  const root = mkdtempSync(join(tmpdir(), 'evolve-first-run-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const claim = opts => claimFirstRun({ root, profile: 'alpha', installed: 10, version: '1.0', ...opts }).show;
  assert.equal(claim(), true);
  assert.equal(claim(), false);
  assert.equal(claim({ version: '1.1' }), true);
  assert.equal(claim({ version: '1.1' }), false);
  assert.equal(claim({ installed: 20 }), true);
  assert.equal(claim({ installed: 20 }), false);
  assert.equal(claim({ profile: 'beta' }), true);
  assert.equal(claim(), false);
});
