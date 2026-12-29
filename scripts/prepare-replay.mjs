// Only invoked inside the disposable, pinned upstream checkout after its
// unmodified tests have passed. Use Evolve's actual compiled web app + engine.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { basename } from 'node:path';
import assert from 'node:assert/strict';
assert.equal(basename(process.cwd()), '.reference');

for (const file of readdirSync('test').filter(file => file.endsWith('.test.mjs'))) {
  let source = readFileSync('test/' + file, 'utf8')
    .replaceAll('settings.section#deep-ptc', 'settings.section#evolve-ptc')
    .replaceAll('settings.section.icon#deep-ptc', 'settings.section.icon#evolve-ptc')
    .replaceAll('deep-ptc-settings', 'evolve-ptc-settings')
    .replaceAll('Deep PTC session', 'Evolve PTC session')
    .replace(/dsh-deep-ptc-mode\/(terminal|executor|guard|jobs-tool|project-tool|question-tool|task-tool|skill-manager|environment|tool-overrides|ask-user|tool-compatibility|creative-tool|lab|bundled-skills|ptc-root)\b/g, 'dsh-evolve-ptc/deep/$1');
  if (file === 'panel-ui.test.mjs') {
    // The upstream sidebar kind and stored guide IDs stay stable.
    source = source.replace(/(agentPreset: |preset = |useProjection: \(\) => |renderBridge\()'deep-ptc'/g, "$1'evolve-ptc'")
      .replace("if (label === undefined ||", "if (label === undefined || label.endsWith(': settings slots') ||")
      // The integrated client adds Evolve's sidebar, translated navigation
      // label and a third form for its additional developer settings.
      .replace("[{ id: 'dsh-deep-ptc-mode', kind: 'deep-ptc', guide: [] }]",
        "[{ id: 'dsh-evolve-ptc', kind: 'dsh-evolve-ptc', guide: ['panel'] }, { id: 'dsh-deep-ptc-mode', kind: 'deep-ptc', guide: [] }]")
      .replace("f.tabTypes[0].title(), 'sideTitle'", "f.tabTypes[1].title(), 'sideTitle'")
      .replace("f.slots.get('settings.section#evolve-ptc').slot.label(), 'title'", "f.slots.get('settings.section#evolve-ptc').slot.label(), '进化 PTC'")
      .replace("view.root.findAllByType('form').length, 2, 'the environment form and the Deep Group CLI paths form'",
        "view.root.findAllByType('form').length, 3, 'environment, group paths and developer settings'");
  } else source = source.replaceAll("'deep-ptc'", "'evolve-ptc'");
  if (file === 'settings-ui.test.mjs') {
    // Five panels share the new page. Keep the WSL test specific to the
    // environment form. A stale draft cannot issue a write in Evolve.
    source = source.replaceAll('Deep PTC', 'Evolve PTC').replaceAll('深度 PTC', '进化 PTC')
      .replaceAll("view.root.findByType('select')", "view.root.findByProps({ id: 'deep-ptc-environment' })")
      .replaceAll("view.root.findByType('form')", "view.root.findByProps({ 'data-evolve-key': 'environment' }).findByType('form')")
      .replace("assert.equal(fixture.writes[0].revision, 4);\n  await act(async () => { view.unmount(); });",
        "assert.equal(fixture.writes.length, 0);\n  assert.equal(view.root.findByProps({ id: 'deep-ptc-environment' }).props.disabled, true);\n  await act(async () => { view.unmount(); });")
      .replace("'卡片功能管理', 'Deep Group']", "'卡片功能管理', 'Deep Group', '开发与纠错']")
      .replace(/(tabs\(\)\.map\(tab => tab\.props\['aria-selected'\]\), \[[a-z, ]+)\]/g, '$1, false]')
      .replace(/(panels\(\)\.map\(panel => panel\.props\.hidden\), \[[a-z, ]+)\]/g, '$1, true]');
  }
  if (file === 'preset-health.test.mjs') source = source.replaceAll('Deep PTC', 'Evolve PTC');
  if (file === 'rc-c-deep-group-host-lifecycle.test.mjs') source = source.replaceAll('main Deep PTC', 'main Evolve PTC');
  if (file === 'rc-c-pause-ui-and-slots.test.mjs') {
    // Keep the upstream dependency check and exercise the installed Evolve JS.
    source = source.replace('const { bundle, problems } = buildClient();',
      "const { problems } = buildClient(); const bundle = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8');");
  }
  // DSH supplies these browser globals to the added diagnostics panel.
  source = source.replaceAll("new URL('../lib/client.js', import.meta.url), 'utf8'), {",
    "new URL('../lib/client.js', import.meta.url), 'utf8'), { AbortController, setTimeout, clearTimeout,");
  writeFileSync('test/' + file, source);
}
// Direct source fixtures use the same session checks as the generated bundle.
for (const path of ['src/client/effects.js', 'src/client/model-console.js', 'src/client/group-header.js', 'src/client/group-ui.js', 'src/client/cast-panel.js']) {
  writeFileSync(path, readFileSync(path, 'utf8').replace(/([!=]==\s*)'deep-ptc'/g, "$1'evolve-ptc'"));
}

// Validate wrapped imports and file existence against the real Evolve package.
// The pristine run already verifies the reference package metadata.
const script = readFileSync('scripts/check.mjs', 'utf8')
  .replaceAll('dsh-deep-ptc-mode/', 'dsh-evolve-ptc/deep/')
  .replaceAll('dsh-deep-ptc-mode\\/', 'dsh-evolve-ptc\\/deep\\/')
  .replace("const manifest = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));\n  for (const row of derivedRows)",
    "const dist = new URL('../dist/full/', root);\n  const manifest = JSON.parse(readFileSync(new URL('package.json', dist), 'utf8'));\n  for (const row of derivedRows)")
  .replace("row.name.slice('dsh-evolve-ptc/deep/'.length)", "row.name.slice('dsh-evolve-ptc/'.length)")
  .replace("target.startsWith('./lib/')", "target.startsWith('./deep/lib/')")
  .replace('existsSync(new URL(target, root))', 'existsSync(new URL(target, dist))');
assert(script.includes('const dist =') && script.includes("target.startsWith('./deep/lib/')"));
writeFileSync('scripts/check.mjs', script);
