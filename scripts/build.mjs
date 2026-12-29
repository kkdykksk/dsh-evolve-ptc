// Reproducible offline assembly. Original distributions remain immutable.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import yaml from 'js-yaml';
import { adaptTaskPreview } from './task-preview.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const vendor = join(root, 'vendor/deep-ptc');
const full = join(root, 'dist/full');
const deep = join(full, 'deep');
const tui = join(root, 'dist/tui');
const read = path => readFileSync(path, 'utf8');
const json = path => JSON.parse(read(path));
const lock = json(vendor + '.lock.json');
const files = readdirSync(vendor, { recursive: true, withFileTypes: true });
for (const file of files) {
  assert(file.isFile() || file.isDirectory(), 'Unexpected link in vendor: ' + file.name);
  if (file.isDirectory()) continue;
  const path = join(file.parentPath, file.name).slice(vendor.length + 1).replaceAll('\\', '/');
  const bytes = readFileSync(join(vendor, path));
  const hash = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  assert.equal(hash, lock.files[path], 'Upstream drift: ' + path);
}
assert.equal(files.filter(f => f.isFile()).length, Object.keys(lock.files).length, 'Incomplete upstream tree');
console.log('Verified %d Git objects from %s at %s', Object.keys(lock.files).length, lock.repository, lock.commit);
const source = json(join(vendor, 'package.json'));
const target = json(join(root, 'package.json'));
assert.equal(source.version, lock.version);
assert.equal(source.license, 'MIT');

function stage(from, to, manifest) {
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  for (const entry of [...manifest.files, 'package.json']) {
    assert(resolve(from, entry).startsWith(resolve(from) + (process.platform === 'win32' ? '\\' : '/')));
    const dest = join(to, entry);
    mkdirSync(dirname(dest), { recursive: true });
    cpSync(join(from, entry), dest, { recursive: true });
  }
}
assert.equal(lock.commit, target.evolve.deepCommit);
assert.equal(source.version, target.evolve.deepVersion);
execFileSync(process.execPath, ['scripts/generate.mjs', '--check'], { cwd: root, stdio: 'inherit' });
stage(root, full, target);
cpSync(join(root, 'LICENSE'), join(full, 'LICENSE'));
delete target.scripts;
delete target.devDependencies;
const writeJSON = (dir, path, value) => writeFileSync(join(dir, path), JSON.stringify(value, null, 2) + '\n');
writeJSON(full, 'package.json', target);

// The terminal distribution contains the very same Evolve engine. No separate
// Deep provider or unpublished npm version is needed in a TUI profile.
stage(root, tui, target);
cpSync(join(root, 'LICENSE'), join(tui, 'LICENSE'));
const terminal = join(tui, 'tui');
cpSync(join(vendor, 'tui/lib'), join(terminal, 'lib'), { recursive: true });
cpSync(join(vendor, 'tui/test'), join(terminal, 'test'), { recursive: true });
cpSync(join(vendor, 'LICENSE'), join(terminal, 'LICENSE'));
const patch = yaml.load(read(join(vendor, 'tui/cordis.patch.yml')));
Object.assign(patch[0].insert[0], { id: 'evolve-ptc-settings', name: target.name });
Object.assign(patch[0].insert[1], { id: 'evolve-ptc-tui', name: target.name + '/tui' });
writeFileSync(join(tui, 'cordis.patch.yml'), yaml.dump(patch));
for (const file of readdirSync(join(terminal, 'lib')).filter(path => path.endsWith('.js'))) {
  const path = join(terminal, 'lib', file);
  writeFileSync(path, adaptTaskPreview('tui/lib/' + file, read(path)).replaceAll('dsh-deep-ptc-mode/presence', 'dsh-evolve-ptc/deep/presence')
    .replaceAll("'deep-ptc-tui'", "'evolve-ptc-tui'").replaceAll('Deep PTC', 'Evolve PTC'));
}
target.version += '-tui';
delete target.dsh.client;
target.exports['./tui'] = './tui/lib/index.js';
target.files.push('tui/lib', 'tui/LICENSE', 'dsh-plugin.json');
const community = json(join(vendor, 'tui/dsh-plugin.json'));
Object.assign(community, { name: 'Evolve PTC for dsh-TUI', id: target.name, version: target.version });
community.facets.host.entry = 'tui/lib/index.js';
writeJSON(tui, 'dsh-plugin.json', community);
writeJSON(tui, 'package.json', target);
console.log('Built Evolve desktop and terminal distributions.');
