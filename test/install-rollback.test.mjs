import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { cleanBundleResidue, installBundle, rollback, scaffold } from '../lib/install.mjs';
import { snapshotProfile } from '../lib/creation.mjs';

const name = 'rollback-probe';
const anchor = name + '-keep';
const read = path => fs.readFileSync(path, 'utf8');
const write = (path, text) => fs.writeFileSync(path, text, 'utf8');

async function fixture(t) {
  const temp = fs.realpathSync(tmpdir());
  const root = fs.mkdtempSync(join(temp, 'evolve-rollback-'));
  const profile = join(root, 'profile');
  const modules = join(profile, 'node_modules');
  const target = join(modules, name);
  const workspace = join(root, 'workspace');
  fs.mkdirSync(modules, { recursive: true });
  const env = { DSH_HOME: root, DSH_PROFILE_DIR: profile, EVOLVE_ROOT: join(root, 'evolve'), DSH_NODE: process.execPath };
  const saved = { ...process.env };
  Object.assign(process.env, env);
  t.after(() => {
    for (const key of Object.keys(env)) {
      if (saved[key] == null) delete process.env[key];
      else process.env[key] = saved[key];
    }
    assert.equal(dirname(fs.realpathSync(root)), temp);
    fs.rmSync(root, { recursive: true, force: true });
  });

  const manifest = join(profile, 'package.json');
  const patch = join(profile, 'cordis.patch.yml');
  const lock = join(profile, 'pnpm-lock.yaml');
  const base = { dependencies: { [anchor]: '1' }, dsh: { profile: { bundles: [anchor] } } };
  write(manifest, JSON.stringify(base));
  write(patch, '# original\r\n');
  write(lock, "# keep\r\npackages:\r\n  '" + name + "@file:../shared': {}\r\n");
  const image = () => [manifest, patch, lock].map(file => fs.existsSync(file) ? read(file) : null);
  assert.match(await scaffold({ workspace, name }), /✅/);
  const manager = {
    installBundle() {
      const pkg = JSON.parse(read(manifest));
      pkg.dependencies[name] = 'file:../new';
      pkg.dsh.profile.bundles.push(name);
      write(manifest, JSON.stringify(pkg));
      write(patch, '# change\n');
      fs.appendFileSync(lock, "  '" + name + "@file:../new': {}\nsnapshots:\n  '" + name + "@file:../new': {}\n");
      // The missing installed package forces a real post-install doctor failure.
      return { application: 'applied' };
    },
  };
  const ctx = { get: service => service === 'pluginManager' ? manager : undefined };
  const install = (autoRollback = true) => installBundle({ workspace, name, ctx, config: { autoRollback } });
  return { profile, target, modules, manifest, patch, lock, base, image, manager, ctx, install };
}

// A method double keeps link coverage deterministic on Windows without Developer Mode.
function linkDouble(t, path, original = null) {
  let link = original;
  const { lstatSync, readlinkSync, unlinkSync } = fs;
  t.mock.method(fs, 'lstatSync', (file, ...args) => file === path && link !== null
    ? { isSymbolicLink: () => true } : lstatSync(file, ...args));
  t.mock.method(fs, 'readlinkSync', (file, ...args) => file === path ? link : readlinkSync(file, ...args));
  t.mock.method(fs, 'unlinkSync', (file, ...args) => {
    if (file === path) link = null;
    else unlinkSync(file, ...args);
  });
  syncBuiltinESMExports();
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); });
  return { get: () => link, set: value => { link = value; } };
}

test('doctor failure restores exact lock bytes including existing file: rows and removes only the new link', async t => {
  const f = await fixture(t);
  const before = f.image();
  const link = linkDouble(t, f.target);
  const install = f.manager.installBundle;
  f.manager.installBundle = () => { link.set('new-link'); return install(); };
  assert.match(await f.install(), /自动回滚成功/);
  assert.deepEqual(f.image(), before);
  assert.equal(link.get(), null);
  assert.match(await rollback(), /✅/);
  assert.deepEqual(f.image(), before);
});

test('auto, unnamed and named rollback preserve physical directories and report residue', async t => {
  const f = await fixture(t);
  const before = f.image();
  const install = f.manager.installBundle;
  f.manager.installBundle = () => { fs.mkdirSync(f.target); write(join(f.target, 'keep'), 'untouched'); return install(); };
  for (const reply of [await f.install(), await rollback(), await rollback({ name })]) {
    assert.match(reply, /仍有残留.*真实目录/);
    assert.doesNotMatch(reply, /✅|自动回滚成功/);
  }
  assert.equal(read(join(f.target, 'keep')), 'untouched');
  assert.deepEqual(f.image(), before);
});

test('manual retry can identify the new link after the manifest was already restored', async t => {
  const f = await fixture(t);
  const link = linkDouble(t, f.target);
  const before = f.image();
  const install = f.manager.installBundle;
  f.manager.installBundle = () => { link.set('installed'); return install(); };
  await f.install(false);
  write(f.manifest, before[0]);
  write(f.patch, before[1]);
  assert.match(await rollback(), /✅/);
  assert.equal(link.get(), null);
  assert.deepEqual(f.image(), before);
});

test('a failed host removal falls back locally and restores absent files as absent', async t => {
  const f = await fixture(t);
  fs.unlinkSync(f.patch);
  fs.unlinkSync(f.lock);
  const before = f.image();
  f.manager.removeBundle = () => { throw new Error('mock removal offline'); };
  const reply = await f.install();
  assert.match(reply, /自动回滚成功/);
  assert.match(reply, /mock removal offline/);
  assert.deepEqual(f.image(), before);
});

test('existing dependencies, prior links and unrelated package data survive installation failure', async t => {
  const f = await fixture(t);
  const link = linkDouble(t, f.target, 'prior');
  write(f.manifest, JSON.stringify({ ...f.base, optionalDependencies: { [name]: '1.0.0' } }));
  const before = f.image();
  let calls = 0;
  f.manager.removeBundle = () => { calls++; };
  assert.match(await f.install(), /自动回滚成功/);
  assert.equal(calls, 0);
  assert.equal(link.get(), 'prior');
  assert.deepEqual(f.image(), before);
  assert.ok(cleanBundleResidue({ dir: f.profile, packageName: name }).errors.length);
  assert.equal(link.get(), 'prior');
});

test('later edits to any tracked file or a replaced link block all rollback writes and host removal', async t => {
  const f = await fixture(t);
  const link = linkDouble(t, f.target);
  let calls = 0;
  f.manager.removeBundle = () => { calls++; };
  await f.install(false);
  for (const path of [f.manifest, f.patch, f.lock]) {
    const original = read(path);
    fs.appendFileSync(path, '\n');
    const changed = f.image();
    assert.match(await rollback({ ctx: f.ctx }), /未记录的变动/);
    assert.deepEqual(f.image(), changed);
    write(path, original);
  }
  link.set('new owner');
  const changed = f.image();
  assert.match(await rollback({ ctx: f.ctx }), /链接已被替换/);
  assert.equal(link.get(), 'new owner');
  assert.deepEqual(f.image(), changed);
  assert.equal(calls, 0);
});

test('invalid package names and linked ancestors cannot redirect cleanup', async t => {
  const f = await fixture(t);
  const before = f.image();
  const link = linkDouble(t, f.modules, 'elsewhere');
  for (const packageName of ['../outside', '/absolute', 'C:\\test', '@scope/../outside', 'a\\b', name]) {
    assert.ok(cleanBundleResidue({ dir: f.profile, packageName }).errors.length);
  }
  assert.match(await f.install(), /拒绝穿过链接目录/);
  assert.equal(link.get(), 'elsewhere');
  assert.deepEqual(f.image(), before);
});

test('a v1 snapshot removes one new importer dependency and preserves other importers', async t => {
  const f = await fixture(t);
  const outDir = resolve(process.env.EVOLVE_ROOT, 'profile-snapshots');
  assert.ok(snapshotProfile({ profileDir: f.profile, outDir }).ok);
  const before = f.image();
  f.manager.installBundle();
  write(f.patch, before[1]);
  const importer = '    dependencies:\n      ' + name + ':\n        version: link:../demo\n';
  write(f.lock, 'importers:\n  .:\n' + importer + '  other:\n' + importer);
  const result = await rollback();
  assert.match(result, /旧快照缺少锁文件基线/);
  assert.equal(read(f.manifest), before[0]);
  assert.equal(read(f.lock), 'importers:\n  .:\n    dependencies:\n  other:\n' + importer);
});

test('a malformed post-install manifest is recoverable when it is the exact recorded output', async t => {
  const f = await fixture(t);
  const before = f.image();
  const install = f.manager.installBundle;
  f.manager.installBundle = () => {
    const result = install();
    write(f.manifest, '{malformed');
    return result;
  };
  assert.match(await f.install(), /自动回滚成功/);
  assert.deepEqual(f.image(), before);
});

test('edits made while awaiting a host uninstall stop local writes', async t => {
  const f = await fixture(t);
  await f.install(false);
  const expected = f.image();
  expected[2] += '# concurrent edit\n';
  f.manager.removeBundle = async () => {
    write(f.lock, expected[2]);
    return { application: 'applied' };
  };
  assert.match(await rollback({ ctx: f.ctx }), /pnpm-lock.yaml.*未记录的变动/);
  assert.deepEqual(f.image(), expected);
});

test('old snapshots cannot remove links of unknown origin or apply unrelated edits', async t => {
  const f = await fixture(t);
  const link = linkDouble(t, f.target, 'prior');
  const outDir = resolve(process.env.EVOLVE_ROOT, 'profile-snapshots');
  assert.ok(snapshotProfile({ profileDir: f.profile, outDir }).ok);
  const before = f.image();
  f.manager.installBundle();
  write(f.patch, before[1]);
  const modified = f.image();
  write(f.manifest, JSON.stringify({ ...JSON.parse(modified[0]), unrelated: true }));
  const changed = f.image();
  assert.match(await rollback(), /无关清单变动/);
  assert.deepEqual(f.image(), changed);
  write(f.manifest, modified[0]);
  assert.match(await rollback(), /仍有残留/);
  assert.equal(link.get(), 'prior');
  assert.equal(read(f.manifest), before[0]);
});
