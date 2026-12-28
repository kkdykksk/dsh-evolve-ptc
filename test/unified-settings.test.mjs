// Real React reconciler, real generated web module and profile engine.
// DSH services and HTTP responses are isolated, no credentials or network.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { createEngine } from 'dsh-evolve-ptc';
import { DEFAULTS } from '../lib/config.mjs';
import { FEATURES } from '../deep/lib/core/features.mjs';
import { parseOfficialPreset } from '../deep/lib/preset/upstream.mjs';

const source = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8');
const official = parseOfficialPreset(readFileSync(new URL('fixtures/ptc-0.4.0-rc.1.patch.yml', import.meta.url), 'utf8'));
const release = () => () => {};
const tick = () => new Promise(done => setImmediate(done));
async function render(t, lang) {
  const previous = process.env.EVOLVE_ROOT;
  const tmp = mkdtempSync(join(tmpdir(), 'evolve-ui-'));
  process.env.EVOLVE_ROOT = tmp;
  const slots = new Map(), dictionaries = new Map(), subscribers = new Set();
  const cleanup = [], changes = [], forms = new Set(), requests = [];
  let mod, tree;
  const raw = { ...DEFAULTS, groupRatings: [], groupCliPaths: {}, toolOverrides: [], toolPreferences: [],
    shellChoices: [], disabledShellTools: [], hostPlatform: process.platform };
  let state = { status: 'ready', writable: true, revision: 1, value: { ...raw } };
  const form = {
    getSnapshot: () => state,
    subscribe(fn) { subscribers.add(fn); return () => subscribers.delete(fn); },
    async mutate(ops, revision) {
      assert.equal(revision, state.revision);
      for (const { op, path, value } of ops) {
        assert.equal(op, 'set');
        assert.equal(path.length, 1);
        raw[path[0]] = value;
        changes.push(path[0]);
      }
      state = { ...state, value: { ...raw }, revision: state.revision + 1 };
      for (const fn of [...subscribers]) fn();
      return true;
    },
  };
  t.after(async () => {
    if (tree) await act(async () => { tree.unmount(); });
    for (const fn of cleanup.reverse()) fn();
    if (previous === undefined) delete process.env.EVOLVE_ROOT;
    else process.env.EVOLVE_ROOT = previous;
    rmSync(tmp, { force: true, recursive: true });
    assert.equal(subscribers.size, 0);
    assert(!slots.has('settings.section'));
  });
  runInNewContext(source, {
    window: { __ModuleLoader__: { load(value) { assert(!mod); mod = value; } }, addEventListener() {}, removeEventListener() {} },
    fetch: async url => {
      requests.push(String(url));
      return { ok: true, json: async () => ({ ok: true, skills: [], sounds: [], registered: true, version: '0.6.0' }) };
    },
    AbortController, console, URL, TextEncoder, setInterval, clearInterval, setTimeout, clearTimeout,
  });
  const ctx = {
    effect(fn) { const off = fn(); if (typeof off === 'function') cleanup.push(off); },
    get(key) { return this[key]; },
    inject(keys, fn) { if (keys.every(key => this[key])) this.effect(() => fn(this)); },
    locale: {
      bind: ns => key => dictionaries.get(ns)?.[lang]?.[key] ?? key,
      register(ns, values) { dictionaries.set(ns, values); return () => dictionaries.delete(ns); },
      getSnapshot: () => ({ revision: 1 }), subscribe: release,
    },
    slots: {
      inject: (_, fn) => fn(),
      register(spec, component) {
        if (spec.name === 'settings.section') {
          assert.equal(spec.id, 'evolve-ptc');
          assert(!slots.has(spec.name));
        }
        slots.set(spec.name, component);
        return () => slots.delete(spec.name);
      },
    },
    configForms: {
      get(ns) { forms.add(ns); return form; },
      whileServed(keys, fn) { for (const key of keys) forms.add(key); return fn(); },
    },
    logger: { warn() {}, info() {}, error() {} },
    agentPresets: { readDocument: async id => id === 'ptc' ? { agentPreset: id, content: JSON.stringify(official.plugins) } : undefined },
  };
  assert.equal(mod.id, 'dsh-evolve-ptc');
  const client = mod.factory(name => {
    if (name === 'react') return React;
    throw new Error('Unsupported optional host module ' + name);
  });
  client.apply(ctx);
  const Page = slots.get('settings.section');
  assert(Page);
  await act(async () => { tree = TestRenderer.create(React.createElement(Page)); await tick(); });
  assert.deepEqual([...forms], ['evolve-ptc-settings']);
  const byRole = role => tree.root.findAll(node => typeof node.type === 'string' && node.props.role === role);
  const select = async index => {
    await act(async () => byRole('tab')[index].props.onClick());
    const panel = byRole('tabpanel').filter(node => !node.props.hidden);
    assert.equal(panel.length, 1);
    assert.equal(panel[0].props.id, byRole('tab')[index].props['aria-controls']);
  };
  const toggle = async key => {
    const area = tree.root.findAll(n => n.props['data-evolve-key'] === key).at(-1);
    assert(area, key);
    const button = area.findByProps({ role: 'switch' });
    assert(!button.props.disabled, key);
    const next = !button.props['aria-checked'];
    await act(async () => { button.props.onClick(); await tick(); });
    assert.equal(changes.at(-1), key);
    assert.equal(raw[key], next);
  };
  return { tree, select, byRole, toggle, changes, requests, engine: createEngine(ctx, raw) };
}

test('Evolve renders the five Chinese panels, searches by configuration key and updates all 16 feature switches', async t => {
  const { tree, byRole, toggle, select, changes, engine, requests } = await render(t, 'zh');
  assert.deepEqual(byRole('tab').map(node => node.children.join('')), ['基础设置', 'Skill 管理', '卡片功能管理', 'Deep Group', '开发与纠错']);
  for (const [i, keys] of [
    ['creativeMode', 'virtualDsh', 'deepGroup', 'sounds', 'notifySound', 'notifyDone'],
    ['autoKeepSkills'],
    ['conversationCards', 'questionCards', 'taskSystem', 'deepSleep', 'projectProposals', 'mobileCards', 'noticeAnswers', 'projectCards'],
    ['nativeText'],
  ].entries()) {
    await select(i);
    for (const key of keys) {
      await toggle(key);
      const snap = engine.inspect();
      assert.equal(snap.features[key] ?? snap[key], !FEATURES.includes(key), key);
      await toggle(key);
    }
  }
  assert.equal(new Set(changes).size, 16);
  assert(requests.some(url => url.includes('skill') && url.includes('list')));
  assert(requests.includes('/evolve-ptc/diagnostics'));
  await select(4);
  assert(byRole('tabpanel')[4].findAllByType('input').length >= 5);
  const search = tree.root.findByProps({ 'aria-label': '查找设置' });
  await act(async () => search.props.onChange({ target: { value: 'taskSystem' } }));
  await act(async () => search.props.onKeyDown({ key: 'Enter', preventDefault() {} }));
  assert.equal(byRole('tab')[2].props['aria-selected'], true);
});

test('English settings drive actual Evolve rows and restore child preferences after parent toggles', async t => {
  const { byRole, toggle, select, engine } = await render(t, 'en');
  assert.deepEqual(byRole('tab').map(node => node.children.join('')), ['Basic', 'Skills', 'Cards', 'Deep Group', 'Developer']);
  const names = async () => {
    const { definition, source } = await engine.derive();
    assert.equal(definition.id, 'evolve-ptc');
    assert.equal(source, 'agentPresets.readDocument(ptc)');
    return definition.plugins.filter(row => !row.disabled).map(row => row.name);
  };
  const task = 'dsh-evolve-ptc/deep/task-tool', ask = 'dsh-evolve-ptc/ask-tool';
  const before = await names();
  assert(before.includes(task) && before.includes('dsh-evolve-ptc/task-tool'));
  await select(2);
  await toggle('conversationCards');
  const disabled = await names();
  assert(!disabled.includes(task));
  assert(disabled.includes(ask));
  assert(!engine.inspect().features.deepSleep);
  assert(!engine.inspect().features.mobileCards);
  await toggle('conversationCards');
  assert((await names()).includes(task));
  assert(engine.inspect().features.deepSleep);
  await toggle('taskSystem');
  assert(!(await names()).includes(task));
  assert((await names()).includes('dsh-evolve-ptc/deep/question-tool'));
});
