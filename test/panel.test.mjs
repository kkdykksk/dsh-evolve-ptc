import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../src/evolve-client.js', import.meta.url), 'utf8');
const sessionId = 'a/b 字';
const task = {
  sessionId, revision: 4, status: 'active', title: 'Release', objective: 'Run checks', requireEvidence: true,
  constraints: [{ id: 'C1', text: 'Offline' }],
  acceptance: [{ id: 'A1', text: 'Tests', status: 'pending', evidence: '' }],
};
const response = (data, status = 200) => ({
  ok: status === 200, status, json: async () => ({ ok: status === 200, ...data }),
});
const view = (overrides = {}) => response({ sessionId, task: { ...task, ...overrides } });
const settle = () => new Promise(resolve => setImmediate(resolve));

// Mount one component at a time, reached through real registered DSH slots.
// Keep effects, timers and fetch under test control, without a DOM dependency.
function host(language = 'en') {
  let module, dictionaries, cursor = 0, root;
  const requests = [], replies = [], hooks = [], slots = new Map(), intervals = new Set();
  const React = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    useSyncExternalStore: (_, read) => read(),
    useCallback: callback => callback,
    useMemo: create => React.useRef(create()).current,
    useRef(initial) { return hooks[cursor++] ??= { current: initial }; },
    useState(initial) {
      const ref = React.useRef(typeof initial === 'function' ? initial() : initial);
      return [ref.current, next => { ref.current = typeof next === 'function' ? next(ref.current) : next; }];
    },
    useEffect(effect, deps) {
      const ref = React.useRef();
      if (ref.current && deps.every((value, index) => Object.is(value, ref.current.deps[index]))) return;
      ref.current?.cleanup?.();
      ref.current = { deps, cleanup: effect() };
    },
  };
  const context = {
    window: { __ModuleLoader__: { load: spec => { module = spec; } } },
    AbortController, setTimeout, clearTimeout,
    setInterval(fn) { intervals.add(fn); return fn; },
    clearInterval(fn) { intervals.delete(fn); },
    async fetch(path, init) {
      requests.push({ path, method: init.method || 'GET', body: init.body && JSON.parse(init.body), signal: init.signal });
      return replies.shift() ?? view();
    },
  };
  runInNewContext(source, context);
  assert.equal(module.id, 'dsh-evolve-ptc');
  const plugin = module.factory(id => { assert.equal(id, 'react'); return React; });
  assert.deepEqual([...plugin.inject], ['slots', 'locale']);
  plugin.apply({
    locale: {
      bind: () => key => dictionaries[language][key],
      register: (_, data) => { dictionaries = data; },
    },
    slots: {
      inject: (_, register) => register(),
      register: (slot, render) => slots.set(slot.name, render),
    },
    inject: (_, callback) => callback({
      sidebarRightTabs: { register() {} },
      slots: { inject: (_, fn) => fn(), register: (slot, render) => slots.set(slot.name, render) },
    }),
  });
  assert.deepEqual(Object.keys(dictionaries.zh).sort(), Object.keys(dictionaries.en).sort());
  const invoke = node => node.type(node.props);
  const sidebar = invoke(slots.get('sidebar.right.pane.tab')({ sessionId }));
  const children = invoke(sidebar).props.children;
  hooks.length = 0; // Subsequent renders belong to the selected child.
  const component = name => children.find(node => node?.type?.name === name);
  const settings = form => invoke(slots.get('plugins.bundle.config')({ form }));
  function render(node = root) {
    root = node;
    cursor = 0;
    const tree = invoke(root);
    const nodes = [];
    function visit(element) {
      if (!element?.props) return;
      nodes.push(element);
      element.props.children.forEach(visit);
    }
    visit(tree);
    const get = (type, text) => nodes.find(node =>
      (node.type === type || node.type.name === type) && (!text || node.props.children.includes(text)))?.props;
    return { nodes, get, text: nodes.flatMap(node => node.props.children).filter(value => typeof value === 'string').join(' ') };
  }
  return { component, render, settings, replies, requests, intervals,
    unmount() { hooks.forEach(hook => hook.current?.cleanup?.()); } };
}

test('native sidebar preserves its surfaces and prevents editing an unversioned task', async () => {
  const app = host('zh');
  for (const name of ['EnvironmentSection', 'AgentsSection', 'JobsSection', 'OutputsSection', 'SshSection', 'ToolStateSection']) {
    assert.ok(app.component(name));
  }
  app.replies.push(view({ revision: undefined }));
  const card = app.component('TaskCardSection');
  assert.equal(card.props.key, sessionId);
  app.render(card);
  await settle();
  assert.equal(app.requests[0].path, '/evolve-ptc/task/view?sessionId=' + encodeURIComponent(sessionId));
  const screen = app.render();
  assert.match(screen.text, /只能查看/);
  assert.match(screen.text, /已通过 0\/1/);
  assert.equal(screen.get('button', '编辑验收 A1'), undefined);
  app.unmount();
  assert.equal(app.intervals.size, 0);
});

test('require evidence, reject duplicate submits and render the server result', async () => {
  const app = host();
  app.render(app.component('TaskCardSection'));
  await settle();
  app.render().get('button', 'Edit check A1').onClick();
  app.render().get('input').onChange({ target: { checked: true } });
  assert.ok(app.render().get('button', 'Save check').disabled);
  app.render().get('textarea').onChange({ target: { value: '  18 tests passed  ' } });
  app.replies.push(view({ revision: 5, acceptance: [{ ...task.acceptance[0], status: 'done', evidence: '18 tests passed' }] }));
  const submit = app.render().get('button', 'Save check');
  assert.equal(submit.disabled, false);
  await Promise.all([submit.onClick(), submit.onClick()]);
  assert.equal(app.requests.length, 2);
  const post = app.requests[1];
  assert.equal(post.path, '/evolve-ptc/task/check');
  assert.equal(post.method, 'POST');
  assert.deepEqual(post.body, { sessionId, expected_revision: 4, acceptance_id: 'A1', done: true, evidence: '18 tests passed' });
  assert.equal(app.render().get('progress').value, 1);
  assert.match(app.render().text, /18 tests passed/);
  app.unmount();
});

test('409 preserves the draft and reloads once without replaying the edit', async () => {
  const app = host();
  app.render(app.component('TaskCardSection'));
  await settle();
  app.render().get('button', 'Edit check A1').onClick();
  app.render().get('textarea').onChange({ target: { value: 'my draft' } });
  app.replies.push(response({ error: 'stale' }, 409), view({ revision: 5, title: 'New task' }));
  await app.render().get('button', 'Save check').onClick();
  app.render();
  await settle();
  const updated = app.render();
  assert.match(updated.text, /task changed/);
  assert.match(updated.text, /New task/);
  assert.equal(updated.get('textarea').value, 'my draft');
  assert.ok(updated.get('button', 'Save check').disabled);
  updated.get('button', 'Discard edits').onClick();
  assert.ok(app.render().get('button', 'Edit check A1'));
  assert.equal(app.requests.filter(request => request.method === 'POST').length, 1);
  app.unmount();
});

test('polling cannot silently rebase a draft or a cancellation', async () => {
  const app = host();
  app.render(app.component('TaskCardSection'));
  await settle();
  app.render().get('button', 'Cancel card').onClick();
  assert.equal(app.requests.length, 1);
  app.replies.push(view({ revision: 5 }));
  for (const poll of app.intervals) poll();
  await settle();
  assert.equal(app.render().get('button', 'Confirm cancellation').disabled, true);
  app.render().get('button', 'Keep card').onClick();
  app.replies.push(view({ revision: 6, status: 'paused' }), view({ revision: 7 }), view({ revision: 8, status: 'cancelled' }));
  await app.render().get('button', 'Pause card').onClick();
  assert.equal(app.render().get('button', 'Edit check A1'), undefined);
  await app.render().get('button', 'Resume card').onClick();
  app.render().get('button', 'Cancel card').onClick();
  await app.render().get('button', 'Confirm cancellation').onClick();
  assert.match(app.render().text, /Cancelled/);
  assert.equal(app.render().get('button', 'Cancel card'), undefined);
  assert.deepEqual(app.requests.filter(request => request.path.endsWith('/control')).map(request => request.body), [
    { sessionId, action: 'pause', expected_revision: 5 },
    { sessionId, action: 'resume', expected_revision: 6 },
    { sessionId, action: 'cancel', expected_revision: 7, confirm: true },
  ]);
  app.unmount();
});

test('server diagnostics take precedence over browser defaults and expose failures', async () => {
  const app = host();
  app.replies.push(response({
    registered: true, version: '1.0', generation: 2, node: 'v22', overrideKeys: ['waitGuards'],
    environment: { platform: 'win32', effective: 'powershell' },
    upstream: { provider: 'bundled', version: '3.5.0', registered: true, target: '3.5.0' },
    config: { environment: 'auto', foregroundSeconds: 15, waitGuards: true, correctiveBlocks: false },
    lastError: 'upstream unavailable',
  }));
  app.render(app.component('EnvironmentSection'));
  await settle();
  assert.equal(app.requests[0].path, '/evolve-ptc/diagnostics');
  const screen = app.render();
  for (const token of ['PowerShell', 'win32', 'Bundled', '3.5.0', 'waitGuards', 'upstream unavailable']) {
    assert.ok(screen.text.includes(token), token);
  }
  app.replies.push(response({ error: 'offline' }, 503));
  screen.get('button', 'Refresh').onClick();
  app.render();
  await settle();
  assert.match(app.render().text, /offline/);
  app.unmount();
});

test('settings send only changed keys, validate integers and refuse stale saves', async () => {
  const app = host();
  const calls = [];
  let snapshot = { status: 'ready', value: { waitGuards: true }, revision: 1 };
  const form = {
    getSnapshot: () => snapshot, subscribe() {},
    async mutate(ops, revision) { calls.push({ ops: JSON.parse(JSON.stringify(ops)), revision }); return true; },
  };
  app.render(app.settings(form));
  const field = key => app.render().nodes.find(node => node.props.id?.endsWith('-' + key)).props;
  field('maxPauseSeconds').onChange('0');
  assert.ok(app.render().get('button', 'Save').disabled);
  field('maxPauseSeconds').onChange('4.1');
  assert.ok(app.render().get('button', 'Save').disabled);
  field('maxPauseSeconds').onChange('4');
  snapshot = { ...snapshot, revision: 2 };
  assert.match(app.render().text, /changed elsewhere/);
  await app.render().get('form').onSubmit({ preventDefault() {} });
  assert.equal(calls.length, 0);
  app.render().get('button', 'Discard edits').onClick();
  field('waitGuards').onChange(false);
  await app.render().get('form').onSubmit({ preventDefault() {} });
  assert.deepEqual(calls, [{ revision: 2, ops: [{ op: 'set', path: ['waitGuards'], value: false }] }]);
  app.unmount();
});

test('a late poll cannot revert a successful write, and failed reads prevent further edits', async () => {
  const app = host();
  app.render(app.component('TaskCardSection'));
  await settle();
  let resolvePoll;
  app.replies.push(new Promise(resolve => { resolvePoll = resolve; }), view({ status: 'paused', revision: 5 }));
  for (const poll of app.intervals) poll();
  await app.render().get('button', 'Pause card').onClick();
  assert.equal(app.requests[1].signal.aborted, true);
  resolvePoll(view());
  await settle();
  assert.ok(app.render().get('button', 'Resume card'));
  app.replies.push(response({ error: 'unavailable' }, 503));
  for (const poll of app.intervals) poll();
  await settle();
  assert.match(app.render().text, /unavailable/);
  assert.ok(app.render().get('button', 'Resume card').disabled);
  app.unmount();
});

test('legacy evidence remains optional on revisioned cards', async () => {
  const app = host();
  app.replies.push(view({ requireEvidence: undefined }));
  app.render(app.component('TaskCardSection'));
  await settle();
  app.render().get('button', 'Edit check A1').onClick();
  app.render().get('input').onChange({ target: { checked: true } });
  assert.equal(app.render().get('button', 'Save check').disabled, false);
  app.unmount();
});
