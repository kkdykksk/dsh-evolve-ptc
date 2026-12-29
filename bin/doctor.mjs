#!/usr/bin/env node
// Read-only. Do not load user plugins, print profile paths, or probe arbitrary network targets.
import { existsSync, readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { join } from 'node:path';
import manifest from '../package.json' with { type: 'json' };
import { DEFAULTS, normalizeConfig, overrideFile } from '../lib/config.mjs';
import { resolveEnvironment } from '../lib/environment.mjs';
import { dshHome } from '../lib/paths.mjs';
import { createResolver } from '../lib/resolve.mjs';
import { composeDefinition, parsePatchDocument, validateDefinition } from '../lib/derive.mjs';
import yaml from 'js-yaml';
import { composeUnified } from '../lib/compose-unified.mjs';
import { deriveDeepPtc } from '../deep/lib/preset/model.mjs';

const { values } = parseArgs({ options: {
  json: { type: 'boolean' }, port: { type: 'string' }, preset: { type: 'string' }, help: { type: 'boolean', short: 'h' },
} });
if (values.help) {
  console.log('evolve-doctor [--json] [--preset ptc.patch.yml] [--port 1234]\n' +
    'Offline by default. --port checks only the local DSH diagnostics endpoint. Exit 1 indicates an error.');
  process.exit(0);
}

const checks = [];
function check(id, status, detail) { checks.push({ id, status, detail }); }
const profile = process.env.DSH_PROFILE_DIR || join(dshHome(), 'profiles', process.env.DSH_PROFILE || 'desktop');
const resolver = createResolver({ baseUrl: profile });
const bundled = manifest.evolve?.deepVersion;
const [major, minor, patch] = process.versions.node.split('.').map(Number);
const nodeOK = bundled
  ? (major === 24 && (minor > 22 || minor === 22 && patch >= 3)) || major > 26 || major === 26 && (minor > 13 || minor === 13 && patch >= 1)
  : major > 22 || major === 22 && minor >= 15;
check('node', nodeOK ? 'ok' : 'error', process.version + ' / ' + manifest.engines.node);
check('package', 'ok', manifest.name + '@' + manifest.version + (bundled ? ' + Deep ' + bundled : ' standalone'));
const missing = Object.values(manifest.exports).filter(path =>
  ['zh', 'en'].some(lang => !existsSync(new URL('../' + path.replace('*', lang), import.meta.url))));
check('exports', missing.length ? 'error' : 'ok', missing.length ? 'Missing package files. Reinstall the archive.' : 'All exported files present');
const external = resolver.resolve('dsh-deep-ptc-mode/package.json');
if (bundled && external) check('provider', 'warn', 'External Deep found. Ensure only one Deep provider is enabled in this profile.');
if (existsSync(overrideFile())) {
  try {
    const obj = JSON.parse(readFileSync(overrideFile(), 'utf8'));
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error();
    const keys = Object.keys(obj);
    const valid = keys.filter(k => Object.hasOwn(DEFAULTS, k));
    const unknown = keys.length - valid.length;
    check('overrides', unknown ? 'warn' : 'ok', 'Known keys: ' + valid.join(', ') + ' | unknown: ' + unknown);
  } catch { check('overrides', 'error', 'Cannot read config.json as a JSON object'); }
}
const config = normalizeConfig({});
try {
  const shell = resolveEnvironment(config.environment);
  check('shell', 'ok', process.platform + ' / ' + shell + ' (defaults and file overrides)');
} catch { check('shell', 'warn', 'Unsupported shell on this platform. Evolve will use auto.'); }
if (values.preset !== undefined) {
  try {
    const preset = parsePatchDocument(yaml, readFileSync(values.preset, 'utf8'), 'ptc');
    if (!preset.plugins.length) throw new Error();
    const env = { ctx: {}, yaml, resolver, note() {}, cordisRows: null };
    const composition = composeDefinition(preset, config, env);
    if (validateDefinition(composition, env).length) throw new Error();
    const { preset: native } = deriveDeepPtc(preset, config);
    const merged = composeUnified(native, config, env);
    const rows = new Set(merged.plugins.filter(row => !row.disabled).map(row => row.name));
    for (const name of ['runtime', 'task-tool', 'sleep-tool', 'deep/skill-manager', 'deep/task-tool', 'deep/question-tool']) {
      if (!rows.has(manifest.name + '/' + name)) throw new Error();
    }
    check('integration', 'ok', merged.id + ' / workflow, tasks, skill manager and cards present');
    check('preset', 'ok', preset.plugins.length + ' input rows, ' + merged.plugins.length + ' Evolve rows');
  } catch { check('preset', 'error', 'Expected a readable official PTC patch that derives a valid composition'); }
}
if (values.port !== undefined) {
  if (!/^[1-9]\d{0,4}$/.test(values.port) || Number(values.port) > 65535) {
    check('live', 'error', 'Use a port between 1 and 65535');
  } else {
    try {
      const response = await fetch('http://127.0.0.1:' + values.port + '/evolve-ptc/diagnostics', {
        redirect: 'error', signal: AbortSignal.timeout(3000),
      });
      if (!response.ok) throw new Error();
      const live = await response.json();
      if (live.ok !== true || live.presetId !== 'evolve-ptc') throw new Error();
      check('live', live.registered && !live.lastError ? live.degraded ? 'warn' : 'ok' : 'error',
        !live.registered || live.lastError ? 'Registration failed. Inspect status.log.' :
          live.degraded ? 'Fallback generation active. Inspect the host diagnostics.' : 'Evolve registered');
      if (manifest.version !== live.version) check('version', 'warn', 'Running version differs from this package');
      if (bundled) {
        if (live.integration?.competingPreset) {
          check('conflict', 'error', 'Both Deep and Evolve are registered. Enable only one provider in this profile.');
        }
        const published = live.integration?.published;
        if (published) {
          const tasks = [published.tasks, published.checklist && 'evolve_task'].filter(Boolean);
          check('published', published.workflow ? 'ok' : 'warn',
            'Questions: ' + (published.questions ?? 'off') + ' | Tasks: ' + (tasks.join(', ') || 'off') +
            ' | Skill manager: ' + (published.skills ? 'on' : 'off'));
        }
        const ready = live.integration?.mode === 'unified' && live.upstream?.registered === true && live.upstream.version === bundled && live.upstream.provider === 'bundled';
        check('engine', ready ? 'ok' : 'error', ready ? 'Evolve unified profile active' : 'Check profile, version and integration mode');
        const enabled = Object.entries(live.integration?.features ?? {}).filter(([, active]) => active === true);
        if (ready) check('features', live.integration?.safeMode ? 'warn' : 'ok',
          live.integration?.safeMode ? 'Safe mode is active. Inspect status.log.' : enabled.map(([key]) => key).join(', '));
      }
    } catch { check('live', 'error', 'Diagnostics unavailable. Check the port, active profile and plugin status.'); }
  }
}
const ok = !checks.some(item => item.status === 'error');
if (values.json) console.log(JSON.stringify({ ok, checks }, null, 2));
else for (const item of checks) console.log('[' + item.status.toUpperCase() + '] ' + item.id + '  ' + item.detail);
if (!ok) process.exitCode = 1;
