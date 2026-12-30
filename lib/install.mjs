/**
 * 创造模式的「装」这一半：把 `lib/creation.mjs`（只会造/验/试跑）接到宿主上。
 *
 * 为什么要这一层：
 * - creation.mjs 是纯函数式工具（`scaffold({root,name,template})`、`validateBundle(dir)`…），
 *   不碰宿主；而 `evolve` 工具传进来的是 `{cwd, workspace, config, ctx, path, name, template}`。
 * - 安装与回滚必须动 profile（`package.json` + `dsh.profile.bundles`），这只有宿主的
 *   `pluginManager` 服务能做。服务拿不到时**不假装成功**，而是退回「快照 + 让模型调
 *   plugin_manager 工具 + 事后 doctor 校验」，并在结果里写清楚为什么。
 *
 * 所有导出都是「对象参数」形态，与 runtime.mjs 的调用一一对应。
 */
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { existsSync, lstatSync, readFileSync, readdirSync, readlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { dshHome, profileSnapshotDir } from './paths.mjs';

const clip = (value, limit) => {
  const text = String(value ?? '');
  return text.length <= limit ? text : `${text.slice(0, Math.max(0, limit - 1))}…`;
};
const describe = error => (error instanceof Error ? error.message : String(error));
const lines = parts => (Array.isArray(parts) ? parts : [parts]).filter(part => part !== '' && part !== null && part !== undefined).join('\n');
const isInside = (root, target) => {
  const rel = relative(resolve(root), resolve(target));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
};

/** 把 creation.profileDoctor 的 `{name, ok, detail}` 统一成安装流程使用的 `{id,name,status,detail}`。 */
function doctorChecks(doctor) {
  return (doctor?.checks ?? []).map(check => ({
    id: check.id ?? check.name ?? '?',
    name: check.name ?? check.id ?? '?',
    status: check.status ?? (check.ok === false ? 'fail' : check.skipped ? 'skip' : 'pass'),
    detail: check.detail ?? check.message ?? '',
  }));
}

/** profile 目录：环境变量优先（宿主注入），否则按 DSH_HOME 推。 */
export function profileDir() {
  const explicit = process.env.DSH_PROFILE_DIR;
  // 显式指定就按指定来：静默退回 desktop 会把快照/安装写到另一个 profile。
  if (explicit && explicit.trim() !== '') return resolve(explicit.trim());
  const name = process.env.DSH_PROFILE || 'desktop';
  return resolve(dshHome(), 'profiles', name);
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

const MANIFEST = 'package.json';
const PATCH = 'cordis.patch.yml';
const LOCK = 'pnpm-lock.yaml';
const FILES = [MANIFEST, PATCH, LOCK];
const validName = name => typeof name === 'string' && /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/i.test(name)
  && !name.split('/').some(part => part.endsWith('.'));
const groups = ['dependencies', 'optionalDependencies', 'devDependencies', 'peerDependencies'];
const packageNames = pkg => new Set([
  ...groups.flatMap(key => Object.keys(pkg?.[key] ?? {})),
  ...(Array.isArray(pkg?.dsh?.profile?.bundles) ? pkg.dsh.profile.bundles.map(String) : []),
]);

// Never follow a linked scope or node_modules directory. Links at the leaf
// are recorded separately so a later replacement is never unlinked.
function packagePath(dir, name) {
  if (!validName(name)) throw new Error('包名不安全，拒绝操作');
  const file = join(dir, 'node_modules', name);
  for (const parent of new Set([dir, join(dir, 'node_modules'), dirname(file)])) {
    if (lstatSync(parent, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error(`拒绝穿过链接目录：${parent}`);
  }
  return file;
}

function linkState(dir, name) {
  const file = packagePath(dir, name);
  const entry = lstatSync(file, { throwIfNoEntry: false });
  return !entry ? null : entry.isSymbolicLink() ? readlinkSync(file) : false;
}

function profileFile(dir, name) {
  const file = join(dir, name);
  const entry = lstatSync(file, { throwIfNoEntry: false });
  if (!entry) return null;
  if (!entry.isFile() || entry.nlink > 1) throw new Error(`拒绝读写链接或特殊文件：${file}`);
  return readFileSync(file, 'utf8');
}

const digest = text => text === null ? null : createHash('sha256').update(text).digest('hex');
function recordInstall(file, snapshot, dir, name, complete = false) {
  const link = linkState(dir, name);
  if (!complete) {
    // Preserve the v1 envelope. Only the installation path needs lock contents.
    snapshot.install = { name, link, lock: profileFile(dir, LOCK) };
  } else {
    snapshot.install.after = { link, ...Object.fromEntries(FILES.map(key => [key, digest(profileFile(dir, key))])) };
  }
  writeFileSync(file, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');
}

export function bundleResidue({ dir = profileDir(), packageName = '' } = {}) {
  const name = String(packageName ?? '').trim();
  const result = {
    packageJson: false,
    nodeModules: false,
    lock: false,
    nodeModulesPath: join(dir, 'node_modules', name || '.'),
    lockFile: join(dir, 'pnpm-lock.yaml'),
    total: 0,
  };
  if (!validName(name)) return result;
  result.packageJson = packageNames(readJson(join(dir, MANIFEST))).has(name);
  try {
    result.nodeModules = linkState(dir, name) !== null;
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    result.lock = new RegExp(`^\\s*['"]?${escaped}(?:@[^\\s'"]+)?['"]?\\s*:`, 'm').test(profileFile(dir, LOCK) ?? '');
  } catch {
    // Be conservative when the layout cannot be inspected safely.
    result.nodeModules = true;
  }
  result.total = ['packageJson', 'nodeModules', 'lock'].filter(key => result[key]).length;
  return result;
}

// Old snapshots lack lock provenance. Only a root importer's direct dependency
// can be attributed to the manifest. Keep shared packages and other importers.
function withoutRootDependency(text, name) {
  const keys = [];
  const rows = text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
  let skip = -1;
  return rows.filter(line => {
    const key = /^( *)['"]?([^:'"\s]+)['"]?:/.exec(line);
    if (!key) return true;
    const indent = key[1].length;
    if (skip >= 0 && indent > skip) return false;
    skip = -1;
    while (keys.length && keys.at(-1).indent >= indent) keys.pop();
    if (key[2] === name && isDeepStrictEqual(keys.map(k => k.key), ['importers', '.', 'dependencies'])) {
      skip = indent;
      return false;
    }
    keys.push({ indent, key: key[2] });
    return true;
  }).join('');
}

export function cleanBundleResidue({ dir = profileDir(), packageName = '', lock = true, removeLink = true } = {}) {
  const name = String(packageName ?? '').trim();
  const cleaned = [];
  const errors = [];
  if (name === '') return { cleaned, errors };
  try {
    const linkPath = packagePath(dir, name);
    const manifest = JSON.parse(profileFile(dir, MANIFEST) ?? 'null');
    if (!manifest || packageNames(manifest).has(name)) throw new Error('清单不可读或仍引用该包，跳过清理');
    const link = linkState(dir, name);
    if (removeLink && typeof link === 'string') {
      unlinkSync(linkPath);
      cleaned.push(`node_modules/${name}（链接）`);
    } else if (link === false) {
      errors.push(`node_modules/${name} 是真实目录或文件，未自动删除`);
    }
    const text = lock ? profileFile(dir, LOCK) : null;
    const kept = text === null ? null : withoutRootDependency(text, name);
    if (kept !== text) {
      writeFileSync(join(dir, LOCK), kept, 'utf8');
      cleaned.push(LOCK);
    }
  } catch (error) {
    errors.push(describe(error));
  }
  return { cleaned, errors };
}

/** `path` / `name` 两种写法都接受：给了 path 就用它（绝对或相对工作区），否则 workspace/name。 */
function targetDir({ path, name, workspace, cwd }) {
  const pathText = String(path ?? '').trim();
  if (pathText !== '') return isAbsolute(pathText) ? resolve(pathText) : resolve(workspace ?? cwd ?? process.cwd(), pathText);
  const nameText = String(name ?? '').trim();
  if (nameText === '') return '';
  return resolve(workspace ?? cwd ?? process.cwd(), nameText);
}

/** 让 creation 的 `root + name` 形态与 targetDir 对齐。 */
function splitTarget(dir) {
  return { root: dirname(dir), name: basename(dir) };
}

async function creation() {
  return import('./creation.mjs');
}

const output = (value, limit = 3800) => clip(value, limit);

// ── new ────────────────────────────────────────────────────────────────────
export async function scaffold({ path, name, template, text, overwrite: overwriteRequested, workspace, cwd, logger }) {
  const creationModule = await creation();
  const templateName = String(template ?? 'tool').trim() || 'tool';
  const dir = targetDir({ path, name, workspace, cwd });
  if (dir === '') return 'plugin new 需要 name 或 path（name 是插件目录名）。';
  const workspaceRoot = resolve(workspace ?? cwd ?? process.cwd());
  if (!isInside(workspaceRoot, dir)) {
    return output(`❌ plugin new 拒绝写入工作区之外的路径：${dir}（工作区 ${workspaceRoot}）`);
  }
  const { root, name: leaf } = splitTarget(dir);
  const overwrite = overwriteRequested === true;
  const result = creationModule.scaffold({ root, name: leaf, template: templateName, overwrite });
  if (!result?.ok) {
    return output(lines([`❌ plugin new 失败（模板 ${templateName}，目标 ${dir}）`, ...(result?.errors ?? ['未知错误'])].join('\n')));
  }
  logger?.info?.(`[evolve-ptc] scaffold ${dir} (${templateName})`);
  return output(
    lines([
      `✅ plugin new：${dir}`,
      `模板 ${templateName}，写入 ${result.created.length} 个文件：${result.created.join(', ')}`,
      ...(result.warnings?.length ? [`warnings：${result.warnings.join('；')}`] : []),
      '',
      '下一步固定顺序：plugin validate → plugin test → plugin install（install 前会自动快照 profile）。',
    ]),
  );
}

// ── validate ───────────────────────────────────────────────────────────────
export async function validateBundle({ path, name, workspace, cwd }) {
  const creationModule = await creation();
  const dir = targetDir({ path, name, workspace, cwd });
  if (dir === '') return 'plugin validate 需要 path 或 name。';
  const result = creationModule.validateBundle(dir);
  const head = result.ok
    ? `✅ validate ${dir}`
    : `❌ validate ${dir}：${result.errors.length} 项错误`;
  const manifest = result.manifest ?? {};
  return output(
    lines([
      head,
      `name=${manifest.name ?? '?'} preset=${manifest.hasPreset ? manifest.presetIds.join('|') : '无'} client=${manifest.hasClient ? 'yes' : 'no'} patch=${manifest.patchPath ?? '无'}`,
      ...(result.errors?.length ? ['错误：', ...result.errors.map(item => `  - ${item}`)] : []),
      ...(result.warnings?.length ? ['警告：', ...result.warnings.map(item => `  - ${item}`)] : []),
      result.ok ? '下一步：plugin test（在沙箱里真跑一次 apply，看工具能不能注册）。' : '先按上面的错误改文件，再 validate。',
    ]),
  );
}

// ── test ───────────────────────────────────────────────────────────────────
export async function smokeTest({ path, name, workspace, cwd }) {
  const creationModule = await creation();
  const dir = targetDir({ path, name, workspace, cwd });
  if (dir === '') return 'plugin test 需要 path 或 name。';
  const result = creationModule.smokeTest(dir, { timeoutMs: 20000 });
  const tools = (result.tools ?? []).map(tool => String(tool?.name ?? '?'));
  return output(
    lines([
      result.ok ? `✅ test ${dir}` : `❌ test ${dir}`,
      `entry=${result.entry ?? '?'} name=${result.exports?.name ?? '?'} apply=${result.exports?.hasApply ? 'yes' : 'no'} tools=[${tools.join(', ')}]`,
      ...(result.warnings?.length ? [`warnings：${result.warnings.join('；')}`] : []),
      result.ok ? '' : `日志尾部：\n${clip(result.log ?? '', 1600)}`,
      result.ok ? '下一步：plugin install（会自动快照 profile；失败自动回滚）。' : '修完再 test；不要用 install 赌运气。',
    ]),
  );
}

// ── install ────────────────────────────────────────────────────────────────
export async function installBundle({ path, name, workspace, cwd, config, ctx, logger }) {
  const creationModule = await creation();
  const dir = targetDir({ path, name, workspace, cwd });
  if (dir === '') return 'plugin install 需要 path 或 name。';
  const pkg = readJson(join(dir, 'package.json'));
  if (!pkg) return `plugin install 失败：${join(dir, 'package.json')} 不存在或不是合法 JSON。`;
  const packageName = typeof pkg.name === 'string' ? pkg.name : '';
  if (packageName === '') return 'plugin install 失败：package.json 没有 name。';
  const notes = [];

  const report = creationModule.validateBundle(dir);
  if (!report.ok) {
    return output(lines([`❌ 安装前校验不通过（${packageName}），一个字节都没动：`, ...report.errors.map(item => `  - ${item}`)].join('\n')));
  }
  if (report.warnings?.length) notes.push(`校验警告：${report.warnings.join('；')}`);

  const profile = profileDir();
  try {
    packagePath(profile, packageName);
    for (const key of FILES) profileFile(profile, key);
  } catch (error) {
    return `❌ 安装中止：${describe(error)}`;
  }

  // 1) 快照
  let snapshot = null;
  let data;
  if (config?.snapshotBeforeInstall !== false) {
    snapshot = creationModule.snapshotProfile({ profileDir: profile, outDir: profileSnapshotDir() });
    if (!snapshot.ok) {
      const reason = (snapshot.errors ?? []).join('；');
      if (config?.autoRollback !== false) return `❌ 快照失败，安装中止（没有快照就没有回滚）：${reason}`;
      notes.push(`快照失败（autoRollback 已关，继续）：${reason}`);
    } else {
      try {
        data = readJson(snapshot.file);
        recordInstall(snapshot.file, data, profile, packageName);
      } catch (error) {
        return `❌ 快照不完整，安装中止：${describe(error)}`;
      }
      notes.push(`快照：${snapshot.file}`);
    }
  }

  // 2) 安装：优先宿主服务，其次退回工具调用
  let installed = false;
  let managerAttempted = false;
  let outcome = '';
  /** 宿主 installBundle 的原始返回：失败时要把宿主自己的诊断透出来，而不是只报 operation-error。 */
  let hostResult = null;
  try {
    const manager = typeof ctx?.get === 'function' ? ctx.get('pluginManager') : undefined;
    if (manager && typeof manager.installBundle === 'function') {
      managerAttempted = true;
      const result = await manager.installBundle(dir, {});
      hostResult = result;
      // 宿主的 ChangeResult 用 application 表达结论；await 成功只代表「流程跑完」，
      // 不代表「装上了」。把 failed/cancelled 当成成功会让人以为 profile 变了。
      const application = typeof result?.application === 'string' ? result.application : '';
      // await 成功只代表流程跑完；application 为空/undefined 绝不能当成「已应用」，
      // 否则宿主什么都没做也被报告成功（v0.1.3 实测）。
      const applied = application === 'applied' || application === 'restart-required';
      if (!applied) {
        const reason = result?.error?.message ?? result?.error?.code ?? application ?? '无返回值';
        notes.push(`宿主安装未生效（application=${application || '空'}）：${reason}`);
      } else {
        installed = true;
        outcome = `宿主 pluginManager 安装完成；application=${application}`;
        if (result?.warnings?.length) notes.push(`宿主警告：${result.warnings.join('；')}`);
      }
    }
  } catch (error) {
    notes.push(`pluginManager 调用失败（${describe(error)}）`);
  }

  if (data) {
    try {
      if (managerAttempted) {
        recordInstall(snapshot.file, data, profile, packageName, true);
      } else {
        // A later external install has no recorded post-image. Keep v1 behavior.
        delete data.install;
        writeFileSync(snapshot.file, JSON.stringify(data, null, 2) + '\n', 'utf8');
      }
    } catch (error) {
      return `⚠ 宿主可能已写入，无法记录安装后状态，未覆盖磁盘：${describe(error)}\n快照：${snapshot.file}`;
    }
  }
  if (!installed) {
    const residue = packageName === '' ? null : bundleResidue({ dir: profile, packageName });
    const errorCode = typeof hostResult?.error?.code === 'string' ? hostResult.error.code : '';
    const diagnostic = typeof hostResult?.error?.diagnostic === 'string' ? hostResult.error.diagnostic.trim() : '';
    const nextStep = typeof hostResult?.nextStep === 'string' ? hostResult.nextStep.trim() : '';
    // 宿主说 failed、磁盘却已经写进去了（实测）：两种情况都必须说清楚，不能让模型以为「什么都没发生」。
    const onDisk = (residue?.total ?? 0) > 0;
    const alreadyThere = errorCode === 'already-installed' || onDisk;
    return output(
      lines([
        managerAttempted
          ? alreadyThere
            ? `⚠ plugin install 报告失败，但 profile 磁盘上已经有这个包（${errorCode || 'application 非 applied'}）。`
            : '❌ plugin install 未生效：宿主 pluginManager 返回失败。'
          : '⚠ plugin install 未执行（本会话拿不到宿主 pluginManager 服务）。',
        `目标：${dir}`,
        `包名：${packageName}`,
        ...(diagnostic !== '' ? ['宿主诊断：', ...diagnostic.split(/\r?\n/).map(item => `  ${item}`)] : []),
        ...(nextStep !== '' ? [`宿主 nextStep：${nextStep}`] : []),
        ...(residue
          ? [onDisk
              ? `磁盘实际状态：已改动（package.json=${residue.packageJson ? '有' : '无'}，node_modules=${residue.nodeModules ? '有' : '无'}，pnpm-lock=${residue.lock ? '有' : '无'}）`
              : '磁盘实际状态：package.json / node_modules / pnpm-lock 都没有这个包（确实没装）。']
          : []),
        ...(managerAttempted && !alreadyThere ? ['先看上面的宿主诊断；修好后重试。'] : []),
        ...(managerAttempted && alreadyThere
          ? [
              '不要重复 install（宿主会报 already-installed）。二选一：',
              `  · 保留：evolve({ action: "plugin", op: "doctor", name: ${JSON.stringify(basename(dir))} }) 确认落点；`,
              '  · 撤销：evolve({ action: "plugin", op: "rollback" })（会顺带清理 node_modules 与 pnpm-lock 残留）。',
            ]
          : []),
        ...(!managerAttempted
          ? ['', '请直接调用宿主工具完成安装（这一步不能被我代劳）：', `  plugin_manager({ action: "install_bundle", target: ${JSON.stringify(dir)} })`, '装完再回来执行：', `  evolve({ action: "plugin", op: "doctor", name: ${JSON.stringify(basename(dir))} })`]
          : []),
        ...notes.map(item => `· ${item}`),
      ]),
    );
  }

  // 3) 安装后体检；失败则回滚
  const doctor = creationModule.profileDoctor({ profileDir: profile, packageName });
  const checks = doctorChecks(doctor);
  const failedChecks = checks.filter(check => check.status === 'fail');
  if (failedChecks.length > 0 && config?.autoRollback !== false && snapshot?.ok) {
    const restored = await restoreInstall({ file: snapshot.file, snapshot: data, dir: profile, ctx, config });
    return output(lines([
      `❌ 安装后体检有 ${failedChecks.length} 项失败，自动回滚${restored.startsWith('✅') ? '成功' : '未完成'}。`,
      restored,
      ...failedChecks.map(check => `  - ${check.id}: ${clip(check.detail, 200)}`),
    ]));
  }

  return output(
    lines([
      `${doctor.ok ? '✅' : '⚠'} plugin install：${packageName}${doctor.ok ? '' : '（体检未通过，见下）'}`,
      outcome,
      doctor.ok ? `体检 ${checks.length} 项全部通过` : `体检仍未通过：${failedChecks.map(check => check.id).join(', ')}${config?.autoRollback === false ? '；autoRollback=false，未回滚' : ''}`,
      ...checks.filter(check => check.status !== 'pass').map(check => `  · ${check.id}: ${check.status} ${clip(check.detail ?? '', 160)}`),
      '',
      '生效条件：装的是新 bundle 时通常要新开一次会话（或重启 DSH）才会出现新模式与工具。',
      ...notes.map(item => `· ${item}`),
    ]),
  );
}

// ── doctor ─────────────────────────────────────────────────────────────────
export async function profileDoctor({ path, name, workspace, cwd }) {
  const creationModule = await creation();
  const dir = targetDir({ path, name, workspace, cwd });
  const pkg = dir === '' ? null : readJson(join(dir, 'package.json'));
  let packageName = '';
  if (typeof pkg?.name === 'string') packageName = pkg.name;
  else if (String(name ?? '').trim() !== '') packageName = String(name).trim();
  else packageName = 'dsh-evolve-ptc'; // 不带参数 = 体检本插件自身
  if (dir !== '' && !pkg && String(name ?? '').trim() === '' && String(path ?? '').trim() !== '') {
    return `❌ doctor：${dir} 下没有可读的 package.json。`;
  }
  const doctor = creationModule.profileDoctor({ profileDir: profileDir(), packageName });
  const checks = doctorChecks(doctor);
  return output(
    lines([
      doctor.ok ? `✅ doctor（profile ${profileDir()}，包 ${packageName}）` : `❌ doctor（profile ${profileDir()}，包 ${packageName}）`,
      ...checks.map(check => `${check.status === 'pass' ? '✔' : check.status === 'skip' ? '○' : '✘'} ${check.id}: ${clip(check.detail ?? '', 180)}`),
      ...(doctor.errors?.length ? ['错误：', ...doctor.errors.map(item => `  - ${item}`)] : []),
    ]),
  );
}

/**
 * 请宿主把包从 profile 里卸掉（best-effort）。
 *
 * 回滚是在「package.json 快照写回」之后才查残留的，那时宿主 catalog 里已经没有这个包，
 * removeBundle 就清不到 node_modules / pnpm-lock。所以在快照写回**之前**先调一次，
 * 趁包还在 catalog 里让宿主自己清依赖；调用失败也不阻塞回滚，后面还有本地兜底清理。
 * @param {{ ctx?: *, packageName?: string, logger?: Function }} options
 * @returns {Promise<{ attempted: boolean, ok: boolean, detail: string }>}
 */
async function uninstallViaHost({ ctx, packageName, logger } = {}) {
  if (!packageName) return { attempted: false, ok: false, detail: '包名未知，跳过宿主卸载' }
  let manager = null
  try {
    manager = ctx && typeof ctx.get === 'function' ? ctx.get('pluginManager') : null
  } catch (error) {
    return { attempted: false, ok: false, detail: `拿不到 pluginManager：${describe(error)}` }
  }
  if (!manager || typeof manager.removeBundle !== 'function') {
    return { attempted: false, ok: false, detail: '本会话没有 pluginManager.removeBundle' }
  }
  try {
    const result = await manager.removeBundle(packageName)
    if (result && result.application && result.application !== 'applied' && result.application !== 'restart-required') {
      const detail = result?.error?.message ? `${result.application}：${result.error.message}` : String(result.application)
      return { attempted: true, ok: false, detail }
    }
    return { attempted: true, ok: true, detail: '宿主已卸载（node_modules / pnpm-lock 由宿主清理）' }
  } catch (error) {
    if (typeof logger === 'function') logger(`[evolve] rollback: removeBundle 失败：${describe(error)}`)
    return { attempted: true, ok: false, detail: describe(error) }
  }
}


// ── rollback ───────────────────────────────────────────────────────────────
// v1 has no post-image. Accept one unambiguous newly added dependency only.
// Never infer that an unrelated manifest edit belongs to an older installation.
function legacyTarget(before, current, requested) {
  const prior = packageNames(before);
  const added = [...packageNames(current)].filter(key => !prior.has(key));
  if (added.length !== 1 || (requested && added[0] !== requested)) throw new Error('旧快照无法确定唯一新增包，未处理依赖');
  const [name] = added;
  for (const group of groups) {
    delete current[group]?.[name];
    if (!before[group] && current[group] && !Object.keys(current[group]).length) delete current[group];
  }
  if (Array.isArray(current.dsh?.profile?.bundles)) {
    current.dsh.profile.bundles = current.dsh.profile.bundles.filter(key => key !== name);
  }
  if (!isDeepStrictEqual(before, current)) throw new Error('旧快照存在无关清单变动，未覆盖');
  return name;
}

async function restoreInstall({ file, snapshot, dir, requested, ctx, config }) {
  try {
    const { install, files } = snapshot;
    if (snapshot.kind !== 'dsh-evolve-ptc/profile-snapshot' || !snapshot.profileDir
      || relative(dir, resolve(snapshot.profileDir)) !== '' || !Array.isArray(files)
      || files.some(row => ![MANIFEST, PATCH].includes(row.name) || typeof row.content !== 'string')) {
      throw new Error('快照内容或 profile 不匹配');
    }
    const before = Object.fromEntries(files.map(row => [row.name, row.content]));
    const pkg = JSON.parse(before[MANIFEST]);
    const manifest = () => readJson(join(dir, MANIFEST));
    const name = install ? install.name : legacyTarget(pkg, manifest(), requested);
    if (!validName(name) || (requested && name !== requested)) throw new Error('包名不安全或不匹配');
    const previous = packageNames(pkg).has(name);
    const tracked = install ? FILES : [MANIFEST, PATCH];
    before[PATCH] ??= null;
    if (install) {
      if (!install.after || !(install.lock === null || typeof install.lock === 'string')) throw new Error('安装后快照不完整');
      before[LOCK] = install.lock;
    }
    const checkFile = key => {
      const current = profileFile(dir, key);
      if (current === before[key]) return false;
      if (install ? digest(current) !== install.after[key] : key === PATCH) {
        throw new Error(`${key} 有未记录的变动，已保留，请核对快照`);
      }
      return true;
    };
    const check = () => {
      tracked.forEach(checkFile);
      const link = linkState(dir, name);
      if (install && link !== null && link !== install.link && link !== install.after.link) {
        throw new Error('安装链接已被替换，已保留');
      }
      return link;
    };
    const link = check();
    const canClean = !previous && (!install || install.link === null);
    const notes = [];
    if (install && canClean && link !== false && packageNames(manifest()).has(name)) {
      const host = await uninstallViaHost({ ctx, packageName: name, logger: config?.logger });
      if (host.attempted && !host.ok) notes.push(`宿主卸载未完成，改用本地快照：${clip(host.detail, 180)}`);
      check();
    }

    // Restore exact text (including YAML comments, CRLF and shared file: keys).
    // An absent pre-install file can only be removed if its post-image matches.
    for (const key of tracked) {
      const target = join(dir, key);
      if (!checkFile(key)) continue;
      if (before[key] === null) unlinkSync(target);
      else writeFileSync(target, before[key], 'utf8');
    }
    const warnings = [];
    if (canClean) {
      const current = linkState(dir, name);
      if (install && current !== null && current !== install.after.link) throw new Error('链接有变动，未删除');
      // v1 has no link pre-image. Do not guess ownership of an existing link.
      const cleanup = cleanBundleResidue({ dir, packageName: name, lock: !install, removeLink: Boolean(install) });
      warnings.push(...cleanup.errors);
      if (cleanup.cleaned.length) notes.push(`已清理：${cleanup.cleaned.join('、')}`);
    }
    const rest = linkState(dir, name);
    if (rest === false && install?.link === false) warnings.push('原有真实目录未删除，需核对包内容');
    if (rest !== (install?.link ?? null)) warnings.push(`node_modules/${name} 与安装前不同`);
    if (!install && bundleResidue({ dir, packageName: name }).lock) warnings.push('旧快照缺少锁文件基线，保留其余关联条目');
    for (const key of tracked) if (profileFile(dir, key) !== before[key]) warnings.push(`${key} 复核失败`);
    return output(lines([
      warnings.length ? `⚠ 回滚未完成，仍有残留或差异：${warnings.join('；')}` : `✅ 已回滚到 ${file}`,
      `核对文件：${tracked.join(', ')}`, ...notes,
      warnings.length ? '请先核对上述差异。' : '重启 DSH 后完全生效。',
    ]));
  } catch (error) {
    return `❌ 回滚失败：${describe(error)}\n快照：${file}`;
  }
}

export async function rollback({ config, path, name, workspace, cwd, ctx } = {}) {
  const dir = profileDir();
  const snapshots = profileSnapshotDir();
  if (!existsSync(snapshots)) return `没有可回滚的快照目录：${snapshots}`;
  if (!path && name && !validName(name)) return '❌ 包名不安全，未回滚。';
  const target = targetDir({ path, name, workspace, cwd });
  const requested = target && (readJson(join(target, MANIFEST))?.name ?? name ?? path);
  if (target && !validName(requested)) return '❌ 包名不安全或找不到目标插件清单，未回滚。';
  for (const entry of readdirSync(snapshots).filter(file => file.endsWith('.json')).sort().reverse()) {
    const file = join(snapshots, entry);
    const snapshot = readJson(file);
    if (typeof snapshot?.profileDir !== 'string' || relative(dir, resolve(snapshot.profileDir)) !== '') continue;
    if (requested && snapshot.install && snapshot.install.name !== requested) continue;
    return restoreInstall({ file, snapshot, dir, requested, ctx, config });
  }
  return `没有匹配当前 profile 和插件的快照：${snapshots}`;
}

// ── list ───────────────────────────────────────────────────────────────────
export async function listWorkspace({ workspace }) {
  const creationModule = await creation();
  const root = workspace ?? '';
  if (root === '') return '工作区路径为空（检查 pluginWorkspace 配置）。';
  const result = creationModule.listWorkspace(root);
  if (!result.ok) return `❌ list ${root}：${(result.errors ?? []).join('；')}`;
  if ((result.items ?? []).length === 0) return `工作区是空的：${root}\n先 evolve({action:"plugin", op:"new", name:"my-plugin", template:"tool"})。`;
  const rows = result.items.map(item => `${item.bundle ? '●' : '○'} ${item.name}${item.version ? `@${item.version}` : ''}${item.packageName ? ` (${item.packageName})` : ''}`);
  return output(lines([`工作区 ${root}（● 可安装的 bundle）：`, ...rows]));
}
