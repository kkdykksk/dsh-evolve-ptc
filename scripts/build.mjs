// Reproducible offline assembly. Original distributions remain immutable.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import yaml from 'js-yaml';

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
stage(root, full, target);
stage(vendor, deep, source);
stage(join(vendor, 'tui'), tui, json(join(vendor, 'tui/package.json')));
cpSync(join(root, 'LICENSE'), join(full, 'LICENSE'));
for (const dest of [deep, tui]) cpSync(join(vendor, 'LICENSE'), join(dest, 'LICENSE'));

// Keep independent settings, state, event names, command and preset IDs.
// Only host module resolution crosses the package boundary.
const prefix = target.name + '/deep';
for (const [key, path] of Object.entries(source.exports)) {
  const out = './deep' + key.slice(1);
  assert(!Object.hasOwn(target.exports, out));
  target.exports[out] = './deep/' + path.slice(2);
}
for (const key of ['engines', 'dependencies', 'peerDependencies', 'peerDependenciesMeta']) {
  target[key] = { ...target[key], ...source[key] };
}
target.dsh.client.inject = [...new Set([...target.dsh.client.inject, ...source.dsh.client.inject])];
target.files.push('deep');
target.evolve = { deepVersion: source.version, deepCommit: lock.commit };
target.description = 'Evolve PTC + Deep PTC ' + source.version + ' for DSH. Choose the preset per session.';
delete target.scripts;
delete target.devDependencies;
writeFileSync(join(full, 'package.json'), JSON.stringify(target, null, 2) + '\n');
const patch = yaml.load(read(join(deep, 'cordis.patch.yml')));
assert.equal(patch[0].insert[0].name, source.name);
patch[0].insert[0].name = prefix;
const bundle = join(full, 'cordis.patch.yml');
writeFileSync(bundle, read(bundle).trimEnd() + '\n' + yaml.dump(patch));

function transform(file, rewrite) {
  const path = join(deep, 'lib', file);
  const original = read(path);
  const updated = rewrite(original);
  assert.notEqual(updated, original, 'Review upstream integration in ' + file);
  writeFileSync(path, updated);
}
transform('preset/model.mjs', text => text.replace(/'dsh-deep-ptc-mode\/([\w-]+)'/g, (_, key) => {
  assert(Object.hasOwn(source.exports, './' + key), 'Unexported upstream module ' + key);
  return "'" + prefix + '/' + key + "'";
}));
transform('preset/preset-health.mjs', text => text.replaceAll('dsh-deep-ptc-mode\\/', 'dsh-evolve-ptc\\/deep\\/'));
transform('tools/official-names.mjs', text => text.replace("const OWN_PACKAGE = 'dsh-deep-ptc-mode'", "const OWN_PACKAGE = 'dsh-evolve-ptc'"));

function descriptor(dir, id) {
  const text = read(join(dir, 'lib/client.js')).trim();
  const token = 'window.__ModuleLoader__.load({';
  const offset = text.indexOf(token);
  assert(offset >= 0 && text.endsWith(');') && text.includes("id: '" + id + "'"));
  return text.slice(offset + token.length - 1, -2);
}
const client = [
  'window.__ModuleLoader__.load({ id: "dsh-evolve-ptc", factory: require => {',
  '  const evolve = (' + descriptor(full, target.name) + ').factory(require);',
  '  const deep = (' + descriptor(deep, source.name) + ').factory(require);',
  '  return { inject: evolve.inject, apply(ctx) {',
  '    ctx.inject(deep.inject, child => deep.apply(child));',
  '    return evolve.apply(ctx);',
  '  } };',
  '} });', '',
].join('\n');
new Script(client);
writeFileSync(join(full, 'lib/client.js'), client);
console.log('Built dist/full and dist/tui');
