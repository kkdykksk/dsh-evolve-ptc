import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { pathToFileURL } from 'node:url';
import yaml from 'js-yaml';
import { parseOfficialPreset } from '../vendor/deep-ptc/lib/preset/upstream.mjs';
import { deriveDeepPtc as original } from '../vendor/deep-ptc/lib/preset/model.mjs';
import { composeUnified } from '../dist/full/lib/compose-unified.mjs';
import { DEFAULTS } from '../dist/full/lib/config.mjs';
import { deriveDeepPtc as bundled } from '../dist/full/deep/lib/preset/model.mjs';
import manifest from '../dist/full/package.json' with { type: 'json' };

const root = new URL('../dist/full/', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const require = createRequire(new URL('package.json', root));
for (const [id, path] of Object.entries(manifest.exports)) {
  const name = (manifest.name + id.slice(1)).replace('*', 'zh');
  assert(existsSync(new URL(path.replace('*', 'zh'), root)), name);
  assert.equal(pathToFileURL(require.resolve(name)).href, new URL(path.replace('*', 'zh'), root).href);
}
const rows = yaml.load(read('cordis.patch.yml')).flatMap(p => p.insert);
assert.deepEqual(rows.map(row => row.id), ['evolve-ptc-settings']);
for (const row of rows) {
  const mod = await import(pathToFileURL(require.resolve(row.name)));
  assert.equal(mod.name, row.id);
  assert.equal(typeof mod.apply, 'function');
}
const clients = [];
runInNewContext(read('lib/client.js'), {
  window: { addEventListener() {}, removeEventListener() {}, __ModuleLoader__: { load(module) { clients.push(module); } } },
  console, setTimeout, clearTimeout, setInterval, clearInterval, URL, AbortController, TextEncoder,
});
assert.equal(clients.length, 1);
assert.equal(clients[0].id, manifest.name);
const client = clients[0].factory(require);
assert.equal(typeof client.apply, 'function');
assert(client.inject.includes('slots'));

let cases = 0;
const inventory = new Set();
const normalize = result => JSON.parse(JSON.stringify(result)
  .replaceAll('dsh-evolve-ptc/deep/', 'dsh-deep-ptc-mode/')
  .replaceAll('"evolve-ptc"', '"deep-ptc"')
  .replaceAll('Evolve PTC', 'Deep PTC'));
const collect = rows => rows.flatMap(row => row.group ? collect(row.config) : [row]);
for (const version of ['0.3.0-rc.5', '0.4.0-rc.1']) {
  const preset = parseOfficialPreset(read('../../test/fixtures/ptc-' + version + '.patch.yml'));
  for (const [platform, environments] of Object.entries({
    win32: ['auto', 'wsl', 'bash', 'powershell'], linux: ['auto', 'zsh', 'bash'], darwin: ['auto', 'zsh', 'bash'],
  })) for (const environment of environments) for (const features of [
    {}, { safeMode: true }, { safeMode: true, safeKeepsExecution: true },
    { pluginLab: true, questionCards: true, taskSystem: true, projectCards: true },
    { questionCards: false, projectCards: false, taskSystem: false, toolCompatibility: false },
    { mappedExecutor: false, foregroundSeconds: 9, wslDistribution: 'Ubuntu' },
  ]) {
    const options = { ...features, environment };
    const expected = original(structuredClone(preset), options, platform);
    const actual = bundled(structuredClone(preset), options, platform);
    assert.deepEqual(normalize(actual), normalize(expected));
    const definition = composeUnified(actual.preset, { ...DEFAULTS, environment }, { safeMode: features.safeMode });
    assert.equal(definition.id, 'evolve-ptc');
    const all = collect(definition.plugins);
    const active = all.filter(row => row.disabled !== true);
    const has = name => active.some(row => row.name === 'dsh-evolve-ptc/' + name);
    const upstreamRows = collect(expected.preset.plugins).filter(row => !row.disabled);
    for (const row of upstreamRows) {
      const mapped = row.name.replace(/^dsh-deep-ptc-mode\//, 'dsh-evolve-ptc/deep/');
      if (mapped === 'dsh-evolve-ptc/deep/ask-user') {
        assert(has('ask-tool'));
      } else {
        assert(active.some(item => item.name === mapped), 'Missing active upstream module ' + mapped);
      }
    }
    if (!features.safeMode) {
      for (const key of ['runtime', 'task-tool', 'sleep-tool', 'deep/skill-manager', 'deep/guard']) assert(has(key), key);
      assert.equal(has('deep/question-tool'), features.questionCards !== false);
      assert.equal(has('deep/task-tool'), features.taskSystem !== false);
      assert.equal(has('deep/project-tool'), features.projectCards !== false);
      assert.equal(has('ask-tool'), !has('deep/question-tool'));
    } else {
      assert(!has('deep/task-tool'));
    }
    assert.equal(new Set(all.map(row => row.id)).size, all.length);
    for (const key of JSON.stringify(definition).match(/dsh-evolve-ptc\/deep\/[\w-]+/g) || []) inventory.add(key);
    assert(!JSON.stringify(actual.preset).includes('"dsh-deep-ptc-mode/'));
    cases++;
  }
}
assert(inventory.size >= 10);
for (const specifier of inventory) assert(require.resolve(specifier));
console.log('%d matching preset/report pairs, %d resolved Deep modules, one Evolve preset, one settings row and one client', cases, inventory.size);

function mountClients(formsAvailable) {
  const ids = new Set();
  const stack = [];
  const ctx = {
    effect(fn) { const clean = fn(); if (typeof clean === 'function') stack.push(clean); },
    get(key) { return this[key]; },
    inject(keys, fn) { if (keys.every(k => this[k])) this.effect(() => fn(this)); },
    locale: { bind: () => key => key, register: () => () => {} },
    slots: {
      inject: (_, fn) => fn(),
      register(spec) {
        if (spec.name !== 'settings.section') return () => {};
        assert(!ids.has(spec.id));
        ids.add(spec.id);
        return () => ids.delete(spec.id);
      },
    },
    configForms: formsAvailable ? { get() { return {}; }, whileServed: (_, fn) => fn() } : undefined,
  };
  client.apply(ctx);
  assert.deepEqual([...ids].sort(), ['evolve-ptc']);
  for (const clean of stack.reverse()) clean();
  assert.equal(ids.size, 0);
}
mountClients(true);
mountClients(false);
console.log('Settings registrations and disposal verified with both full and reduced host services');
