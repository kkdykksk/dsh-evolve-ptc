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
    .replaceAll('deep-ptc-settings-tab-', 'evolve-ptc-settings-tab-')
    .replaceAll('Deep PTC session', 'Evolve PTC session')
    .replace(/dsh-deep-ptc-mode\/(terminal|executor|guard|jobs-tool|project-tool)\b/g, 'dsh-evolve-ptc/deep/$1');
  if (file === 'panel-ui.test.mjs') {
    // The upstream sidebar kind and stored guide IDs stay stable.
    source = source.replace(/(preset = |useProjection: \(\) => |renderBridge\()'deep-ptc'/g, "$1'evolve-ptc'")
      .replace("if (label === undefined ||", "if (label === undefined || label.endsWith(': settings slots') ||");
  } else source = source.replaceAll("'deep-ptc'", "'evolve-ptc'");
  // DSH supplies these browser globals to the added diagnostics panel.
  source = source.replaceAll("new URL('../lib/client.js', import.meta.url), 'utf8'), {",
    "new URL('../lib/client.js', import.meta.url), 'utf8'), { AbortController, setTimeout, clearTimeout,");
  writeFileSync('test/' + file, source);
}
// Two test modules import original unbundled UI functions directly.
for (const path of ['src/client/group-ui.js', 'src/client/cast-panel.js']) {
  writeFileSync(path, readFileSync(path, 'utf8').replace(/([!=]==\s*)'deep-ptc'/g, "$1'evolve-ptc'"));
}
