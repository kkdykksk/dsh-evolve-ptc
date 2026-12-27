// Package only reviewed manifests, then test the tarballs npm produced.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const archives = [];
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const staging = mkdtempSync(resolve('dist', 'verify-'));
try {
  for (const [source, folder] of [
    ['./dist/full', 'full'], ['.', 'standalone'], ['./vendor/deep-ptc', 'reference'], ['./dist/tui', 'terminal'],
  ]) {
    const dest = join('dist', 'packages', folder);
    mkdirSync(dest, { recursive: true });
    const [meta] = JSON.parse(execFileSync(process.execPath, [
      process.env.npm_execpath, 'pack', source, '--ignore-scripts', '--json', '--pack-destination', dest,
    ], { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 }));
    const archive = join(dest, meta.filename);
    const out = join(staging, folder);
    mkdirSync(out);
    execFileSync('tar', ['-xf', resolve(archive), '-C', out]);
    const base = join(out, 'package');
    const manifest = read(join(base, 'package.json'));
    assert.equal(manifest.name, meta.name);
    assert.equal(manifest.version, meta.version);
    assert(existsSync(join(base, 'LICENSE')));
    assert(existsSync(join(base, 'cordis.patch.yml')));
    for (const file of meta.files) {
      assert(!/^(?:\.git|\.reference|dist|test|vendor|node_modules)\//.test(file.path), file.path);
      assert.equal(hash(join(base, file.path)), hash(join(source, file.path)), file.path);
    }
    const require = createRequire(join(base, 'package.json'));
    for (const key of Object.keys(manifest.exports)) {
      const spec = manifest.name + key.slice(1);
      for (const lang of ['en', 'zh']) assert(existsSync(require.resolve(spec.replace('*', lang))));
    }
    if (folder === 'full' || folder === 'standalone') {
      const plugin = await import(pathToFileURL(require.resolve(manifest.name)));
      assert.equal(plugin.name, 'evolve-ptc-settings');
      assert.equal(Boolean(manifest.evolve?.deepVersion), folder === 'full');
    }
    if (folder === 'full') {
      const plugin = await import(pathToFileURL(require.resolve(manifest.name + '/deep')));
      assert.equal(plugin.name, 'deep-ptc-settings');
      assert(existsSync(join(base, 'deep', 'LICENSE')));
    }
    archives.push(hash(archive) + '  ' + folder + '/' + meta.filename);
    console.log('Verified', archive, meta.files.length, 'files');
  }
  for (const guide of ['docs/START-HERE.md', 'README.md', 'README.zh.md', 'docs/LOCAL-ACCEPTANCE.zh.md', 'docs/INTEGRATION.md', 'docs/DETAIL.md', 'docs/DETAIL.zh.md', 'CHANGELOG.md']) {
    const dest = guide === 'docs/START-HERE.md' ? 'START-HERE.md' : guide;
    mkdirSync(join('dist/packages', dest, '..'), { recursive: true });
    if (dest === 'START-HERE.md') {
      const guideText = readFileSync(guide, 'utf8').replaceAll('](../README', '](README').replace('](LOCAL-', '](docs/LOCAL-');
      writeFileSync(join('dist/packages', dest), guideText);
    } else copyFileSync(guide, join('dist/packages', dest));
  }
  writeFileSync('dist/packages/SHA256SUMS', archives.join('\n') + '\n');
} finally {
  rmSync(staging, { recursive: true, force: true });
}
