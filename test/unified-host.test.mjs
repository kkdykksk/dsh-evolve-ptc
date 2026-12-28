import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseOfficialPreset } from '../deep/lib/preset/upstream.mjs';
import { isDeepPtcSession } from '../deep/lib/core/session-preset.mjs';
import { DEFAULTS } from '../lib/config.mjs';
import { isMutating } from '../deep/lib/interaction/mutating.mjs';

const fixture = parseOfficialPreset(readFileSync(new URL('fixtures/ptc-0.3.0-rc.5.patch.yml', import.meta.url), 'utf8'));
const session = agentPreset => ({ header: { agentPreset, delegationDepth: 0 } });
test('session projections, actual preset identity and mutation gate', () => {
  assert.equal(isDeepPtcSession({}, session('evolve-ptc')), true);
  for (const other of ['deep-ptc', 'ptc', 'standard', undefined]) assert.equal(isDeepPtcSession({}, session(other)), false);
  assert.equal(isDeepPtcSession({ agentPresets: { presetForSession: () => 'evolve-ptc' } }, session('ptc')), true);
  assert.equal(isDeepPtcSession({ agentPresets: { presetForSession: () => undefined } }, session('evolve-ptc')), false);
  for (const action of ['project_card', 'check', 'create', 'complete']) assert(isMutating('evolve_task', { action }));
  assert(!isMutating('evolve_task', { action: 'read' }));
  assert(isMutating('evolve', { action: 'plugin', op: 'install' }));
});

test('real package apply on a simulated RC host registers only Evolve, handles live settings and unloads', async t => {
  // Only the host version and service registry are simulated. Run the installed
  // entry, volatile bindings, composition, routes and lifecycle without a DSH binary.
  const dir = mkdtempSync(join(tmpdir(), 'evolve-profile-'));
  const old = { DSH_HOME: process.env.DSH_HOME, EVOLVE_ROOT: process.env.EVOLVE_ROOT };
  process.env.DSH_HOME = dir;
  process.env.EVOLVE_ROOT = join(dir, 'state');
  const file = join(dir, 'package.json');
  writeFileSync(file, JSON.stringify({ name: '@deepseek-ai/dsh-base', version: '0.3.0-rc.5' }));
  const hooks = registerHooks({ resolve(specifier, context, next) {
    if (specifier === '@deepseek-ai/dsh-base/package.json') return { url: pathToFileURL(file).href, shortCircuit: true };
    return next(specifier, context);
  } });
  const effects = [], handlers = new Map(), layers = [], routes = new Map(), active = new Map();
  const release = async () => { for (const effect of effects.splice(0).reverse()) await effect(); };
  t.after(async () => {
    try { await release(); } finally {
      hooks.deregister();
      for (const [key, value] of Object.entries(old)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
      rmSync(dir, { recursive: true, force: true });
    }
  });
  const api = await import('dsh-evolve-ptc');
  const original = async id => active.get(id);
  const errors = [];
  const ctx = {
    logger: { info() {}, warn() {}, debug() {}, error(line) { errors.push(line); } },
    on(name, handler) {
      if (!handlers.has(name)) handlers.set(name, new Set());
      handlers.get(name).add(handler);
      return () => handlers.get(name).delete(handler);
    },
    plugin(layer) { layers.push(layer.name); return { await: async () => {}, dispose() {} }; },
    effect(fn) { const clean = fn(); if (typeof clean === 'function') effects.push(clean); },
    get(name) { return this[name]; },
    inject(keys, fn) { if (keys.every(key => this[key])) this.effect(() => fn(this)); },
    webServer: { register(spec) {
      if (routes.has(spec.path)) throw new Error('duplicate route ' + spec.path);
      routes.set(spec.path, spec);
      return () => routes.delete(spec.path);
    } },
    agentPresets: {
      readDocument: async id => id === 'ptc' ? { agentPreset: id, content: JSON.stringify(fixture.plugins) } : undefined,
      register(preset) {
        if (active.has(preset.id)) throw new Error('duplicate ' + preset.id);
        active.set(preset.id, preset);
        return () => active.delete(preset.id);
      },
      list: () => [...active.values()],
      resolve: original,
      compositionInventory: () => [],
    },
  };
  const values = { ...DEFAULTS, toolOverrides: [], disabledShellTools: [], toolPreferences: [] };
  const config = Object.fromEntries([...Object.keys(values), 'taskSystem', 'conversationCards', 'questionCards']
    .map(key => [key, { get: () => values[key] }]));
  await api.apply(ctx, config);
  const resolve = () => ctx.agentPresets.resolve('evolve-ptc');
  const first = await resolve();
  assert.deepEqual(errors, []);
  assert.deepEqual([...active.keys()], ['evolve-ptc']);
  assert.equal(first.id, 'evolve-ptc');
  const has = (preset, name) => preset.plugins.some(row => row.name === 'dsh-evolve-ptc/' + name && !row.disabled);
  assert(has(first, 'deep/task-tool') && has(first, 'task-tool') && has(first, 'runtime'));
  for (const layer of ['group-layer', 'skill-context-layer', 'project-layer', 'task-layer', 'sleep-layer', 'virtual-dsh']) {
    assert(layers.includes('deep-ptc-' + layer), layer);
  }
  assert(routes.has('/evolve-ptc/diagnostics'));
  assert(routes.has('/deep-ptc/skills'));
  const generation = api.status().generation;
  values.conversationCards = false;
  for (const listener of handlers.get('loader/volatile-update')) listener([['conversationCards']]);
  const second = await resolve();
  assert(has(second, 'ask-tool') && !has(second, 'deep/task-tool'));
  assert(has(first, 'deep/task-tool'), 'existing lease was mutated');
  assert.equal(api.status().generation, generation + 1);
  await release();
  assert.equal(active.size, 0);
  assert.equal(api.status().registered, false);
  assert.equal(ctx.agentPresets.resolve, original);
  assert.equal(routes.size, 0);
});
