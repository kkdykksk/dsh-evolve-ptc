import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { composeUnified } from '../lib/compose-unified.mjs';
import { buildContract } from '../lib/persona.mjs';
import { DEFAULTS } from '../lib/config.mjs';
import { taskSectionText } from '../lib/task-tool.mjs';
import { transformGuard } from '../scripts/unified-guard.mjs';

const root = 'dsh-evolve-ptc/';
const deep = root + 'deep/';
const config = { ...DEFAULTS, maxPauseSeconds: 9, askTimeoutSeconds: 6, maxPollsPerProgram: 4 };
const preset = (cards = true) => ({
  id: 'deep-ptc', name: 'Deep PTC', description: 'Deep PTC · Bash', order: 5,
  plugins: [
    { id: 'persona', name: '@deepseek-ai/dsh-persona', config: { prefix: 'Original instructions', suffix: 'Keep suffix' } },
    { id: 'execution', name: 'cordis:group', group: true, isolate: { shell: true, deepPtcCardShell: true }, config: [
      { id: 'tool-bash', name: deep + 'terminal' },
      { id: 'env', name: deep + 'environment', config: { environment: 'bash' } },
    ] },
    { id: 'reachability', name: deep + 'guard', config: { foregroundSeconds: 30, questionCards: cards } },
    { id: 'tool-goal', name: '@deepseek-ai/dsh-tool-goal', disabled: cards },
    { id: 'prompt', name: 'cordis:group', group: true, config: [
      { id: 'renamed-ask', name: deep + 'ask-user', disabled: cards, config: { upstream: '@deepseek-ai/dsh-tool-ask-user' } },
    ] },
    { id: 'skill-manager', name: deep + 'skill-manager' },
    ...cards ? [
      { id: 'question-cards', name: deep + 'question-tool' },
      { id: 'task-system', name: deep + 'task-tool' },
    ] : [],
  ],
});
const get = (result, id) => result.plugins.find(row => row.id === id);

test('one Evolve identity keeps card shell, goals policy and original instructions without editing the input', () => {
  const input = preset();
  const result = composeUnified(input, config);
  assert.deepEqual(input, preset());
  assert.equal(result.id, 'evolve-ptc');
  assert.equal(result.description, 'Evolve PTC · Bash');
  assert.deepEqual(get(result, 'execution'), get(input, 'execution'));
  assert.equal(get(result, 'tool-goal').disabled, true);
  assert.deepEqual(get(result, 'prompt'), get(input, 'prompt'));
  assert(!result.plugins.some(row => row.name === root + 'ask-tool'));
  assert.equal(get(result, 'evolve-runtime').config.askTool, 'ask_user');
  assert.equal(get(result, 'evolve-runtime').config.resolvedEnvironment, 'bash');
  assert.equal(get(result, 'evolve-task').config.companion, true);
  assert.equal(get(result, 'evolve-sleep').name, root + 'sleep-tool');
  const persona = get(result, 'persona').config;
  assert.equal(persona.suffix, 'Keep suffix');
  assert.match(persona.prefix, /^Original instructions/);
  assert.match(persona.prefix, /工作契约/);
  assert.match(persona.prefix, /ask_user 提交/);
  assert.doesNotMatch(persona.prefix, /evolve_task action=create/);
  assert.deepEqual(get(result, 'reachability').config, {
    foregroundSeconds: 30, questionCards: true, maxPauseSeconds: 9, maxQuestionSeconds: 6, maxPollsPerProgram: 4,
  });
});

test('turning cards off restores interruptible host asks and leaves explicit tool overrides disabled', () => {
  const input = preset(false);
  input.plugins.push({ id: 'evolve-task', name: 'third-party/extension' });
  const result = composeUnified(input, { ...config, waitGuards: false });
  assert.deepEqual(get(result, 'prompt').config[0], {
    id: 'renamed-ask', name: root + 'ask-tool', disabled: false, config: { askTimeoutSeconds: 6 },
  });
  assert.equal(get(result, 'evolve-task-2').config.companion, false);
  assert.equal(get(result, 'tool-goal').disabled, false);
  assert.equal(get(result, 'evolve-runtime').config.waitGuards, false);
  assert.equal(get(result, 'evolve-runtime').config.askTool, 'ask_user_question');
  assert.deepEqual(get(result, 'reachability'), get(input, 'reachability'));
  const hidden = preset(false);
  get(hidden, 'prompt').config[0].disabled = true;
  assert.equal(get(composeUnified(hidden, config), 'evolve-runtime').config.askTool, null);
  get(hidden, 'prompt').config = [];
  assert.equal(get(composeUnified(hidden, config), 'evolve-ask').config.askTimeoutSeconds, 6);
});

test('safe mode is the native fallback, non-strict creation additions avoid duplicate skill loaders', () => {
  const input = preset();
  const safe = composeUnified(input, config, { safeMode: true });
  assert.equal(safe.id, 'evolve-ptc');
  assert.deepEqual(safe.plugins, input.plugins);
  const options = {
    resolver: { resolve: spec => /dsh-tool-(?:cordis|skill)/.test(spec) ? 'installed' : null },
    cordisRows: new Map([['present', { id: 'present', name: 'host/present' }]]),
  };
  assert.equal(get(composeUnified(input, config, options), 'tool-cordis'), undefined);
  const created = composeUnified(input, { ...config, strictSurface: false }, options);
  assert(get(created, 'tool-cordis'));
  assert(get(created, 'present'));
  assert(get(created, 'skill-manager'));
  assert.equal(get(created, 'tool-skill'), undefined);
  assert.match(get(created, 'persona').config.prefix, /你同时处于创造模式/);
});

test('companion task prompt advises a single native confirmation and preserves standalone behavior', t => {
  const old = process.env.EVOLVE_ROOT;
  const cwd = mkdtempSync(join(tmpdir(), 'evolve-companion-'));
  process.env.EVOLVE_ROOT = cwd;
  t.after(() => {
    if (old === undefined) delete process.env.EVOLVE_ROOT;
    else process.env.EVOLVE_ROOT = old;
    rmSync(cwd, { force: true, recursive: true });
  });
  const exec = { cwd, agent: { session: { id: 'companion-test' } } };
  assert.match(taskSectionText({}, exec), /evolve_task action=create/);
  const companion = taskSectionText({}, exec, { companion: true });
  assert.match(companion, /交互任务由 task 确认/);
  assert.doesNotMatch(companion, /action=create/);
});

const adapted = path => transformGuard(path, readFileSync(new URL('../vendor/deep-ptc/' + path, import.meta.url), 'utf8'));
const moduleUrl = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');

test('native reachability uses the same configurable wait limits across shell, TypeScript and Python', async () => {
  const lint = moduleUrl(adapted('lib/environment/sleep-lint.mjs'));
  const rules = adapted('lib/environment/rules.mjs')
    .replace('./sleep-lint.mjs', lint)
    .replace('./reachable.mjs', moduleUrl('export const steeringPending = () => false;'));
  const { reachabilityGuard, reachabilityText } = await import(moduleUrl(rules));
  const settings = get(composeUnified(preset(false), config), 'reachability').config;
  assert.match(reachabilityText(settings), /longer than 9 s/);
  const guard = reachabilityGuard(settings);
  const python = reachabilityGuard(settings, undefined, () => 'python');
  const run = code => ({ name: 'run_code', arguments: { code } });
  const bash = command => ({ name: 'bash', arguments: { command } });
  assert.equal(guard(bash('sleep 8')), undefined);
  assert(guard(bash('sleep 10')));
  assert(guard(run('Atomics.wait(x, 0, 0, 10000)')));
  assert.equal(guard(run('Atomics.wait(x, 0, 0, 8000)')), undefined);
  assert(python(run('time.sleep(10)')));
  assert.equal(python(run('time.sleep(8)')), undefined);
  assert(guard({ name: 'ask_user_question', arguments: { timeout: 7 } }));
  assert(reachabilityGuard({})(bash('sleep 8')));
  assert.match(adapted('lib/environment/guard.mjs'), /maxPauseSeconds/);
});

test('native confirmation policy also covers Evolve workspace changes and unattended starts', async () => {
  const { isMutating } = await import(moduleUrl(adapted('lib/interaction/mutating.mjs')));
  assert(isMutating('evolve_task', { action: 'project_card' }));
  assert(isMutating('evolve_sleep', { action: 'start' }));
  assert(isMutating('evolve', { action: 'plugin', op: 'install' }));
  assert(!isMutating('evolve_task', { action: 'project_read' }));
  assert(!isMutating('evolve_sleep', { action: 'pause' }));
  assert(!isMutating('evolve', { action: 'status' }));
  assert(isMutating('bash', {}));
});

test('the integrated workflow respects exact session grants and persistent holds', () => {
  const text = get(composeUnified(preset(), config), 'persona').config.prefix;
  assert.match(text, /work\.list.*当前会话.*provider.*model.*并发上限/);
  assert.match(text, /授权撤销时停止委派/);
  assert.doesNotMatch(text, /子代理数量同样不限量/);
  assert.match(text, /持续暂停.*重新确认.*用户在面板或终端单独恢复/);
});
test('a host without a persona keeps one question and task flow in the runtime fallback', () => {
  for (const cards of [true, false]) {
    const base = preset(cards);
    base.plugins = base.plugins.filter(row => row.id !== 'persona');
    const { config: runtime } = get(composeUnified(base, config), 'evolve-runtime');
    assert.equal(runtime.contractFallback, true);
    assert.deepEqual(runtime.workflow, { unified: true, questions: cards, tasks: cards, askDisabled: false });
    const contract = buildContract(runtime, runtime.workflow);
    assert.equal(contract.includes('ask_user 提交'), cards);
    assert.equal(contract.includes('evolve_task action=create'), !cards);
    assert.equal(contract.includes('持续暂停'), cards);
  }
});
