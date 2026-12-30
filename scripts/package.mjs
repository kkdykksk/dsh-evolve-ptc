// Package only reviewed manifests, then test the tarballs npm produced.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const archives = [];
const payloads = {};
// Git can store execute bits that a Windows checkout does not carry. Only
// the CLI entry is a program. Normalize the disposable npm staging copy.
function normalizeModes(path) {
  if (process.platform === 'win32') return;
  for (const entry of readdirSync(path, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = join(entry.parentPath, entry.name);
    chmodSync(file, resolve(file) === resolve(path, 'bin', 'doctor.mjs') ? 0o755 : 0o644);
  }
}
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const staging = mkdtempSync(resolve('dist', 'verify-'));
try {
  for (const [source, folder] of [
    ['./dist/full', 'desktop'], ['./dist/tui', 'terminal'],
  ]) {
    const dest = join('dist', 'packages', folder);
    mkdirSync(dest, { recursive: true });
    normalizeModes(source);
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
    const files = [];
    for (const file of meta.files) {
      assert(!/^(?:\.git|\.reference|dist|test|vendor|node_modules)\//.test(file.path), file.path);
      const digest = hash(join(base, file.path));
      assert.equal(digest, hash(join(source, file.path)), file.path);
      files.push(digest + '  ' + file.path.replaceAll('\\', '/'));
    }
    const listing = files.sort().join('\n') + '\n';
    const payload = createHash('sha256').update(listing).digest('hex');
    writeFileSync(join(dest, 'CONTENTS.sha256'), listing);
    payloads[folder] = { archive: meta.filename, sha256: hash(archive), files: files.length, contentSha256: payload };
    console.log('Extracted payload', folder, payload);
    const require = createRequire(join(base, 'package.json'));
    for (const key of Object.keys(manifest.exports)) {
      const spec = manifest.name + key.slice(1);
      for (const lang of ['en', 'zh']) assert(existsSync(require.resolve(spec.replace('*', lang))));
    }
    const plugin = await import(pathToFileURL(require.resolve(manifest.name)));
    assert.equal(plugin.name, 'evolve-ptc-settings');
    assert.equal(manifest.evolve.integration, 'unified');
    assert.equal(typeof plugin.createEngine, 'function');
    assert(existsSync(join(base, 'deep', 'LICENSE')));
    if (folder === 'terminal') {
      const ui = await import(pathToFileURL(require.resolve(manifest.name + '/tui')));
      assert.equal(ui.name, 'evolve-ptc-tui');
    }
    archives.push(hash(archive) + '  ' + folder + '/' + meta.filename);
    console.log('Verified', archive, meta.files.length, 'files');
  }
  const { version, evolve } = read('dist/full/package.json');
  for (const guide of ['docs/START-HERE.md', 'README.md', 'README.zh.md', 'docs/LOCAL-ACCEPTANCE.zh.md', 'docs/INTEGRATION.md', 'docs/DETAIL.md', 'docs/DETAIL.zh.md', 'CHANGELOG.md']) {
    const dest = guide === 'docs/START-HERE.md' ? 'START-HERE.md' : guide;
    mkdirSync(join('dist/packages', dest, '..'), { recursive: true });
    const text = readFileSync(guide, 'utf8');
    if (['START-HERE.md', 'README.md', 'README.zh.md'].includes(dest)) {
      for (const [folder, { archive }] of Object.entries(payloads)) {
        assert(text.includes(folder + '/' + archive), guide + ' must reference ' + folder + '/' + archive);
      }
    }
    if (dest !== 'CHANGELOG.md') {
      const names = new Set(Object.values(payloads).map(item => item.archive));
      for (const [archive] of text.matchAll(/dsh-evolve-ptc-[\w.+-]+\.tgz/g)) {
        assert(names.has(archive), guide + ' references an outdated archive: ' + archive);
      }
    }
    if (dest === 'START-HERE.md') {
      const guideText = text.replaceAll('](../README', '](README').replace('](LOCAL-', '](docs/LOCAL-');
      writeFileSync(join('dist/packages', dest), guideText);
    } else copyFileSync(guide, join('dist/packages', dest));
  }
  writeFileSync('dist/packages/SHA256SUMS', archives.join('\n') + '\n');
  console.log(archives.join('\n'));
  const { GITHUB_SHA } = process.env;
  const revision = /^[0-9a-f]{40}$/.test(GITHUB_SHA ?? '') ? GITHUB_SHA : undefined;
  writeFileSync('dist/packages/BUILD.json', JSON.stringify({ version, revision, evolve, payloads }, null, 2) + '\n');
} finally {
  rmSync(staging, { recursive: true, force: true });
}
