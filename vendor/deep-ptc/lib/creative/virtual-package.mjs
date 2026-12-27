// Test packages for the virtual DSH: pack a plugin directory with npm, or copy a .tgz, into the
// virtual home's package folder.
// Split from lib/virtual-dsh.mjs, which still exports hostPath and stagePackage.
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { virtualBase } from './virtual-home.mjs';

/** A path as this host opens it: WSL's /mnt/d/x and Git Bash's /d/x name Windows drives. */
export function hostPath(value, platform = process.platform) {
  const text = String(value ?? '').trim().replace(/^file:(?:\/\/\/?)?/u, '');
  if (platform !== 'win32') return text;
  const match = /^\/(?:mnt\/)?([a-zA-Z])\/(.*)$/u.exec(text);
  return match ? `${match[1].toUpperCase()}:\\${match[2].replaceAll('/', '\\')}` : text;
}

function pack(directory, target) {
  return new Promise((done, fail) => {
    const child = spawn(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['pack', '--silent', '--pack-destination', `"${target}"`], { cwd: directory, shell: true, windowsHide: true, env: npmEnv() });
    let output = '';
    const keep = chunk => { output = (output + chunk).slice(-4000); };
    child.stdout.on('data', keep);
    child.stderr.on('data', keep);
    child.on('error', error => fail(new Error(`npm pack could not run: ${error.message}. Pack the plugin yourself and pass the .tgz.`)));
    child.on('exit', code => {
      const file = readdirSync(target).filter(name => name.endsWith('.tgz')).map(name => join(target, name)).sort((left, right) => statSync(right).mtimeMs - statSync(left).mtimeMs)[0];
      if (code === 0 && file) done(file); else fail(new Error(`npm pack failed in ${directory}:\n${output.slice(-1500)}`));
    });
  });
}

function npmEnv() {
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  return env;
}

/**
 * The archive to install for a package argument: a .tgz, or a plugin directory, which is packed first.
 * Each build gets its own short name, so a rebuilt archive at the same path is never mistaken for the
 * one already installed, and an unusual source path never reaches the package manager.
 */
export async function stagePackage(spec, { packer = pack, root = join(virtualBase(), 'deep-ptc-packages') } = {}) {
  const source = resolve(hostPath(spec));
  if (!existsSync(source)) throw new Error(`${source} does not exist. Pass a built .tgz or the plugin's directory.`);
  mkdirSync(root, { recursive: true });
  // Archives of earlier runs.
  for (const name of readdirSync(root)) { try { if (Date.now() - statSync(join(root, name)).mtimeMs > 864e5) rmSync(join(root, name), { recursive: true, force: true }); } catch { /* in use */ } }
  let file = source;
  if (statSync(source).isDirectory()) {
    if (!existsSync(join(source, 'package.json'))) throw new Error(`${source} has no package.json.`);
    const target = join(root, `pack-${Date.now().toString(36)}`);
    mkdirSync(target, { recursive: true });
    file = await packer(source, target);
  } else if (!/\.(tgz|tar\.gz)$/iu.test(source)) throw new Error('package: a .tgz archive or a plugin directory');
  const hash = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 10);
  const staged = join(root, `${basename(file).replace(/\.(tgz|tar\.gz)$/iu, '').replace(/[^\w.-]/gu, '_')}-${hash}.tgz`);
  copyFileSync(file, staged);
  return staged;
}
