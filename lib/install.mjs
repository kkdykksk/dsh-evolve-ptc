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
import { existsSync, lstatSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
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

/**
 * 检查一个包在 profile 里还剩什么：package.json 引用、node_modules 链接、pnpm-lock 条目。
 *
 * 回滚与安装失败都只写回 package.json / cordis.patch.yml 两个文件，链接与锁文件不会被顺带清掉
 * （v0.1.4 实测：rollback 回执「通过」之后 node_modules junction 与 pnpm-lock 条目仍在）。
 * @returns {{packageJson: boolean, nodeModules: boolean, lock: boolean, nodeModulesPath: string, lockFile: string, total: number}}
 */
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
  if (name === '') return result;
  const pkg = readJson(join(dir, 'package.json'));
  const deps = pkg && typeof pkg.dependencies === 'object' && pkg.dependencies ? pkg.dependencies : {};
  const bundles = pkg && Array.isArray(pkg.dsh?.profile?.bundles) ? pkg.dsh.profile.bundles : [];
  result.packageJson = Object.prototype.hasOwnProperty.call(deps, name) || bundles.some(item => String(item) === name);
  result.nodeModules = existsSync(result.nodeModulesPath);
  try {
    const lockText = readFileSync(result.lockFile, 'utf8');
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    result.lock = new RegExp(`(^|\\n)\\s*'?${escaped}(@[^:'\\s]*)?'?\\s*:`, 'm').test(lockText);
  } catch {
    result.lock = false;
  }
  result.total = ['packageJson', 'nodeModules', 'lock'].filter(key => result[key]).length;
  return result;
}

/**
 * 清掉 node_modules 链接与 pnpm-lock 里该包的条目。
 *
 * 只处理 symlink / junction：真实目录绝不自动删除，只报告，避免删掉别的包的内容。
 * @returns {{cleaned: string[], errors: string[]}}
 */
export function cleanBundleResidue({ dir = profileDir(), packageName = '', lock = true } = {}) {
  const name = String(packageName ?? '').trim();
  const cleaned = [];
  const errors = [];
  if (name === '') return { cleaned, errors };
  const linkPath = join(dir, 'node_modules', name);
  try {
    if (existsSync(linkPath)) {
      const info = lstatSync(linkPath);
      if (info.isSymbolicLink()) {
        unlinkSync(linkPath);
        cleaned.push(`node_modules/${name}（链接）`);
      } else {
        errors.push(`node_modules/${name} 是真实目录，未自动删除`);
      }
    }
  } catch (error) {
    errors.push(`删 node_modules/${name} 失败：${describe(error)}`);
  }
  if (lock) {
    const lockFile = join(dir, 'pnpm-lock.yaml');
    try {
      if (existsSync(lockFile)) {
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const keyPattern = new RegExp(`^\\s*'?${escaped}(@[^:'\\s]*)?'?\\s*:\\s*$`);
        const kept = [];
        let removed = 0;
        let skippingIndent = -1;
        for (const line of readFileSync(lockFile, 'utf8').split(/\r?\n/)) {
          const indent = line.length - line.trimStart().length;
          if (skippingIndent >= 0) {
            if (line.trim() === '' || indent > skippingIndent) continue;
            skippingIndent = -1;
          }
          if (keyPattern.test(line)) {
            skippingIndent = indent;
            removed += 1;
            continue;
          }
          kept.push(line);
        }
        if (removed > 0) {
          writeFileSync(lockFile, kept.join('\n'), 'utf8');
          cleaned.push(`pnpm-lock.yaml（${removed} 处条目）`);
        }
      }
    } catch (error) {
      errors.push(`清理 pnpm-lock 失败：${describe(error)}`);
    }
  }
  return { cleaned, errors };
}

/**
 * 对比「快照里的 package.json」和「profile 当前的 package.json」，列出新增的依赖 / bundle。
 *
 * rollback 常常不带包名（evolve({action:"plugin",op:"rollback"})），这时只能靠差分才知道
 * 该清哪个包的 node_modules 与 pnpm-lock 条目。用精确结构比对，不做 JSON 文本子串匹配。
 * @param {*} snapshot - 快照对象（含 files:[{name,content}]）。
 * @param {string} probeDir - 当前 profile 目录。
 * @returns {string[]} 新增的包名（依赖 + dsh.profile.bundles 的并集）。
 */
function packagesAddedSince(snapshot, probeDir) {
  const manifest = (snapshot?.files ?? []).find(entry => basename(String(entry.name ?? '')) === 'package.json');
  if (!manifest) return [];
  let before = null;
  try {
    before = JSON.parse(String(manifest.content ?? ''));
  } catch {
    return [];
  }
  const now = readJson(join(probeDir, 'package.json'));
  if (!now || typeof now !== 'object') return [];
  const namesOf = pkg => new Set([
    ...Object.keys(pkg?.dependencies ?? {}),
    ...(Array.isArray(pkg?.dsh?.profile?.bundles) ? pkg.dsh.profile.bundles.map(String) : []),
  ]);
  const beforeNames = namesOf(before);
  return [...namesOf(now)].filter(item => !beforeNames.has(item));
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

  // 1) 快照
  let snapshot = null;
  if (config?.snapshotBeforeInstall !== false) {
    snapshot = creationModule.snapshotProfile({ profileDir: profileDir(), outDir: profileSnapshotDir() });
    if (!snapshot.ok) {
      const reason = (snapshot.errors ?? []).join('；');
      if (config?.autoRollback !== false) return `❌ 快照失败，安装中止（没有快照就没有回滚）：${reason}`;
      notes.push(`快照失败（autoRollback 已关，继续）：${reason}`);
    } else {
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

  if (!installed) {
    const residue = packageName === '' ? null : bundleResidue({ dir: profileDir(), packageName });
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
  const doctor = creationModule.profileDoctor({ profileDir: profileDir(), packageName });
  const checks = doctorChecks(doctor);
  const failedChecks = checks.filter(check => check.status === 'fail');
  if (failedChecks.length > 0 && config?.autoRollback !== false && snapshot?.ok) {
    const restored = creationModule.restoreProfile({ profileDir: profileDir(), snapshotFile: snapshot.file });
    return output(
      lines([
        `❌ 安装后体检有 ${failedChecks.length} 项失败，已自动回滚（${restored.ok ? '成功' : '失败'}）：`,
        ...failedChecks.map(check => `  - ${check.id ?? check.name}: ${clip(check.detail ?? check.message ?? '', 200)}`),
        ...(restored.ok ? [`回滚文件：${(restored.restored ?? []).join(', ')}`, '需要重启 DSH 才会完全生效。'] : [`回滚失败：${(restored.errors ?? []).join('；')}`, `手工快照：${snapshot.file}`]),
        ...notes.map(item => `· ${item}`),
      ]),
    );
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
    return { attempted: false, ok: false, detail: `拿不到 pluginManager：${errorText(error)}` }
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
    if (typeof logger === 'function') logger(`[evolve] rollback: removeBundle 失败：${errorText(error)}`)
    return { attempted: true, ok: false, detail: errorText(error) }
  }
}


// ── rollback ───────────────────────────────────────────────────────────────
export async function rollback({ config, path, name, workspace, cwd, ctx } = {}) {
  const creationModule = await creation();
  const currentProfile = resolve(profileDir());
  const dir = profileSnapshotDir();
  if (!existsSync(dir)) return `没有可回滚的快照目录：${dir}`;
  const requestedDir = targetDir({ path, name, workspace, cwd });
  let packageName = '';
  if (requestedDir !== '') {
    const pkg = readJson(join(requestedDir, 'package.json'));
    if (typeof pkg?.name === 'string') packageName = pkg.name;
  }

  const files = readdirSync(dir)
    .filter(file => file.endsWith('.json'))
    .sort()
    .reverse();
  const candidates = [];
  for (const file of files) {
    const snapshot = readJson(join(dir, file));
    if (!snapshot || typeof snapshot !== 'object') continue;
    // 只回滚到「同一个 profile」的快照：别的 profile 的文件写回来只会制造半坏状态。
    // Windows 盘符大小写 / 斜杠差异会导致字符串不等，统一规范化后再比。
    const normProfile = value => {
      const resolved = resolve(String(value ?? ''));
      return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
    };
    if (snapshot.profileDir && normProfile(snapshot.profileDir) !== normProfile(currentProfile)) continue;
    const manifest = (snapshot.files ?? []).find(entry => basename(String(entry.name ?? '')) === 'package.json');
    const pkg = manifest ? (() => { try { return JSON.parse(String(manifest.content ?? '')); } catch { return null; } })() : null;
    // 用精确结构判断包名是否存在，不能用 JSON 文本子串（"foo" 会命中 "foobar"）。
    const deps = pkg && typeof pkg === 'object' && pkg.dependencies && typeof pkg.dependencies === 'object'
      ? pkg.dependencies : {};
    const bundles = pkg && Array.isArray(pkg.dsh?.profile?.bundles) ? pkg.dsh.profile.bundles : [];
    const hasPackage = packageName !== '' && (
      Object.prototype.hasOwnProperty.call(deps, packageName)
      || bundles.some(item => String(item) === packageName)
    );
    candidates.push({ file, snapshot, hasPackage });
  }
  if (candidates.length === 0) return `没有匹配当前 profile 的快照：${dir}`;
  // 回滚到「安装前」才有意义：安装前的 package.json 里当然没有这个包名。
  // 优先选不含该包的快照；都不含时退回最新同 profile 快照（用户可能只是想撤销后续改动）。
  const preInstall = packageName === '' ? candidates : candidates.filter(item => !item.hasPackage);
  const pool = preInstall.length > 0 ? preInstall : candidates;
  const latest = join(dir, pool[0].file);
  // 不带 name/path 调用（evolve({action:"plugin",op:"rollback"}) 的常见形态）时，
  // 从「当前 profile 比快照多出来的依赖」反推要清理哪些包——比默认猜一个包名更准，也不会清到无关包。
  const targets = packageName !== '' ? [packageName] : packagesAddedSince(pool[0].snapshot, currentProfile);
  // 趁包还在宿主 catalog 里先请宿主卸载：快照写回之后宿主就不认这个包了。
  const uninstall = [];
  for (const target of targets) {
    uninstall.push({ name: target, ...(await uninstallViaHost({ ctx, packageName: target, logger: config?.logger })) });
  }
  const restored = creationModule.restoreProfile({ profileDir: currentProfile, snapshotFile: latest });
  if (!restored.ok) return `❌ 回滚失败（${latest}）：${(restored.errors ?? []).join('；')}`;
  // 快照只写回 package.json / cordis 配置；node_modules 链接和 pnpm-lock 条目不会自己消失，
  // 这里兜底再清一遍，并把「清了什么 / 还剩什么」如实报出来（v0.1.4 实测曾报「通过」但磁盘仍有包）。
  const cleaned = [];
  const cleanErrors = [];
  const leftovers = [];
  for (const target of targets) {
    const one = cleanBundleResidue({ dir: currentProfile, packageName: target });
    cleaned.push(...one.cleaned.map(item => `${target}: ${item}`));
    cleanErrors.push(...one.errors.map(item => `${target}: ${item}`));
    const rest = bundleResidue({ dir: currentProfile, packageName: target });
    const parts = [rest.packageJson ? 'package.json' : '', rest.nodeModules ? 'node_modules' : '', rest.lock ? 'pnpm-lock.yaml' : ''].filter(Boolean);
    if (parts.length > 0) leftovers.push(`${target}（${parts.join(' / ')}）`);
  }
  // 回滚后的正确结果是「profile 里没有这个包」，而 profileDoctor 检查的是「包装好了没」，
  // 语义正好相反 —— 直接用它只会把成功的回滚报成失败。这里只按残留复核。
  return output(
    lines([
      `✅ 已回滚到 ${latest}`,
      `写回：${(restored.restored ?? []).join(', ')}`,
      ...uninstall.filter(item => item.attempted).map(item => `宿主卸载 ${item.name}：${item.ok ? '完成' : `未完成（${clip(item.detail, 180)}）`}`),
      ...(cleaned.length > 0 ? [`已清理残留：${cleaned.join('；')}`] : []),
      ...(cleanErrors.length > 0 ? ['清理警告：', ...cleanErrors.map(item => `  - ${item}`)] : []),
      ...(leftovers.length > 0 ? [`⚠ profile 磁盘上仍有残留：${leftovers.join('；')}（手动删除，或在宿主里 remove_bundle 后重试）`] : []),
      ...(restored.warnings?.length ? ['回滚警告：', ...restored.warnings.map(item => `  - ${item}`)] : []),
      ...(targets.length === 0
        ? ['没从快照差异里看出要清理哪个包（可能是改装了配置而非装包）；如需清依赖，请带 name/path 重跑。']
        : leftovers.length > 0
          ? ['回滚后复核：profile 里仍有上面的痕迹。']
          : [`回滚后复核：profile 里已没有 ${targets.join('、')}（package.json / node_modules / pnpm-lock 均干净）。`]),
      '重启 DSH 后完全生效；如果只是要撤销「启用」而不动依赖，用 plugin_manager 的 set_bundle。',
    ]),
  );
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
