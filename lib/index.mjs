/**
 * profile 级入口（patch 行 `evolve-ptc-settings`）。
 *
 * 只做三件事：
 * 1. 归一化配置（Web 设置卡片、cordis patch、行配置都从这里进）。
 * 2. 派生并注册 `evolve-ptc` 预设 —— 派生是纯函数 + 磁盘读，失败会退回快照。
 * 3. 在宿主热更新时重新派生（签名变了才真重注册，避免白白打碎请求缓存）。
 *
 * 会话内的能力全在预设行 `evolve-runtime` 里，因此天然按会话隔离、随预设卸载而撤销。
 */
import manifest from '../package.json' with { type: 'json' };
import { publishedCapabilities } from './compose-unified.mjs';
import { resolveEnvironment } from './environment.mjs';
import { createResolver } from './resolve.mjs';
import { DEFAULTS, normalizeConfig, readOverrides } from './config.mjs';
import { definitionSignature, derivePreset, PRESET_ID } from './derive.mjs';
import { ensureDir, evolveRoot, statusLogFile } from './paths.mjs';
import { installRoutes, ROUTES } from './routes.mjs';
import { claimFirstRun } from './first-run.mjs';
import { applyActivity } from './session-activity.mjs';
import { listTasks } from './task-card.mjs';
import { appendFileSync, renameSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export const name = 'evolve-ptc-settings';
export const inject = ['agentPresets'];

/**
 * 宿主自带的 schemastery：本包是 profile 里的 link 安装，裸 import 会从源码目录向上找
 * node_modules 而失败（真实安装路径不在 profile 下），所以显式从 profile 根 require。
 * 取不到就退回「没有 schema」—— 那种情况下预设照常注册，只是设置卡片不出现。
 */
function hostSchema() {
  try {
    const home = process.env.DSH_HOME?.trim() || join(homedir(), '.dsh');
    const profile = process.env.DSH_PROFILE || 'desktop';
    const root = process.env.DSH_PROFILE_DIR || join(home, 'profiles', profile);
    const loaded = createRequire(join(root, 'package.json'))('@deepseek-ai/schemastery');
    return loaded?.default ?? loaded;
  } catch {
    return null;
  }
}

const z = hostSchema();

/**
 * 配置模式。声明它不只是为了校验：宿主只给「有 schema 的条目」在 settings 文档里建命名空间，
 * 而客户端设置卡片靠 `configForms.whileServed(['evolve-ptc-settings'])` 才挂槽位 ——
 * 没有这个导出，客户端半边会静默地什么都不注册（这正是它一开始不出现的原因）。
 * 字段一律 `.volatile()`：值可在运行中变化，插件按次读取即可。
 */
export const evolveFields = z => ({
  environment: z.union(['auto', 'wsl', 'powershell', 'zsh', 'bash']).default(DEFAULTS.environment).volatile(),
  wslDistribution: z.string().default(DEFAULTS.wslDistribution).volatile(),
  shellExecutable: z.string().default(DEFAULTS.shellExecutable).volatile(),
  foregroundSeconds: z.number().step(1).min(5).max(600).default(DEFAULTS.foregroundSeconds).volatile(),
  strictSurface: z.boolean().default(DEFAULTS.strictSurface).volatile(),
  waitGuards: z.boolean().default(DEFAULTS.waitGuards).volatile(),
  maxPauseSeconds: z.number().step(1).min(1).max(60).default(DEFAULTS.maxPauseSeconds).volatile(),
  askTimeoutSeconds: z.number().step(1).min(5).max(600).default(DEFAULTS.askTimeoutSeconds).volatile(),
  abortOnUserInput: z.boolean().default(DEFAULTS.abortOnUserInput).volatile(),
  maxPollsPerProgram: z.number().step(1).min(1).max(20).default(DEFAULTS.maxPollsPerProgram).volatile(),
  processInjection: z.boolean().default(DEFAULTS.processInjection).volatile(),
  injectionEvery: z.number().step(1).min(1).max(20).default(DEFAULTS.injectionEvery).volatile(),
  stallSeconds: z.number().step(1).min(60).max(3600).default(DEFAULTS.stallSeconds).volatile(),
  correctiveBlocks: z.boolean().default(DEFAULTS.correctiveBlocks).volatile(),
  hardBlockAfter: z.number().step(1).min(2).max(8).default(DEFAULTS.hardBlockAfter).volatile(),
  rulesInjection: z.boolean().default(DEFAULTS.rulesInjection).volatile(),
  maxRules: z.number().step(1).min(1).max(20).default(DEFAULTS.maxRules).volatile(),
  creationMode: z.boolean().default(DEFAULTS.creationMode).volatile(),
  pluginWorkspace: z.string().default(DEFAULTS.pluginWorkspace).volatile(),
  autoRollback: z.boolean().default(DEFAULTS.autoRollback).volatile(),
  ledgerRetentionDays: z.number().step(1).min(0).max(365).default(DEFAULTS.ledgerRetentionDays).volatile(),
  snapshotBeforeInstall: z.boolean().default(DEFAULTS.snapshotBeforeInstall).volatile(),
});
export const Config = z ? z.object(evolveFields(z)) : undefined;

/**
 * 生命周期日志：注册失败时最需要它（宿主只把 `TypeError` 写进一行诊断，上下文全丢）。
 * 超过 512KB 就轮转成一个 `.1`，不做复杂保留策略。
 */
function stamp(message) {
  try {
    const file = statusLogFile();
    ensureDir(dirname(file));
    try {
      if (statSync(file).size > 512 * 1024) renameSync(file, `${file}.1`);
    } catch {
      // 文件还不存在。
    }
    appendFileSync(file, `${new Date().toISOString()} pid=${process.pid} ${message}\n`, 'utf8');
  } catch {
    // 日志写不进去不影响主流程。
  }
}

export function apply(ctx, rawConfig) {
  return applyProfile(ctx, rawConfig);
}

// Both entry points use one serialized publisher and one disposer per profile.
export async function applyProfile(ctx, rawConfig, engine = null) {
  const log = ctx.logger ?? console;
  let release = null;
  let signature = null;
  let lastError = null;
  let lastSource = null;
  let routeHandle = null;
  let generation = 0;
  let disposed = false;
  let degraded = false;
  const snapshot = () => ({
    presetId: PRESET_ID, registered: Boolean(release), generation, source: lastSource, degraded,
    lastError: lastError ? String(lastError.message ?? lastError) : null,
    routes: { installed: Boolean(routeHandle?.installed), paths: ROUTES, auth: 'none' },
  });
  // rawConfig 是宿主的可变配置对象：.volatile() 字段在它上面是 getter，值变化时会
  // 自动反映到同一次引用上。绝不能用事件 payload 覆盖它——loader/volatile-update
  // 发的是 paths 数组（如 [['correctiveBlocks']]），不是配置对象。每次 install 都
  // 从这同一个引用重新 normalize，才能读到最新值（v0.1.4 曾错误地用 payload 覆盖，
  // 导致读回默认值，已修正）。
  const currentConfig = () => normalizeConfig(rawConfig);
  // 上一次成功注册的 definition：重注册失败时用它恢复，避免预设彻底消失。
  let lastGoodDefinition = null;
  const initial = currentConfig();
  stamp(`apply 开始 environment=${initial.environment} creationMode=${initial.creationMode} correctiveBlocks=${initial.correctiveBlocks} root=${evolveRoot()}`);
  stamp(`本地覆盖文件 ${readOverrides() && Object.keys(readOverrides()).length ? `已读取：${Object.keys(readOverrides()).join(',')}` : '无（可用 $DSH_HOME/evolve/config.json 覆盖）'}`);

  async function checkComposition(serial, owner) {
    const current = () => !disposed && generation === serial && release === owner;
    try {
      if (typeof ctx.agentPresets.compositionInventory !== 'function') return;
      const inventory = await ctx.agentPresets.compositionInventory();
      if (!current()) return;
      const mine = Array.isArray(inventory) ? inventory.find(row => row?.id === PRESET_ID) : null;
      if (!mine) return;
      const rows = Array.isArray(mine.rows) ? mine.rows : [];
      const unhealthy = rows.filter(item => item?.fiberState !== 2);
      stamp('预设代次 ' + serial + '，组成 ' + rows.length + ' 行，非 ACTIVE ' + unhealthy.length + '，broken=' + (mine.broken || '无'));
      if (engine?.diagnose(mine.broken)) void install('safe-mode');
    } catch (error) {
      if (current()) stamp('组成读取失败：' + String(error?.message ?? error));
    }
  }

  const doInstall = async reason => {
    try {
      if (disposed) return;
      const config = currentConfig();
      const derived = await (engine ? engine.derive(config) : derivePreset(ctx, config, log));
      if (disposed) return;
      const nextSignature = definitionSignature(derived.definition);
      if (nextSignature === signature && release) {
        lastError = null;
        lastSource = derived.source;
        degraded = Boolean(derived.degraded);
        return derived;
      }
      const previous = release;
      // 宿主 register() 对同一 id 会抛 Duplicate（PRESET_ID 恒为 evolve-ptc），
      // 因此必须先释放旧的，才能注册新的。为防止「旧的已释放、新的注册失败」导致
      // 预设彻底消失，注册失败时用上一次成功的 definition 立刻恢复注册。
      release = null;
      if (previous) {
        try {
          await previous();
        } catch (error) {
          log.warn?.(`[evolve-ptc] 释放旧预设失败：${error instanceof Error ? error.message : String(error)}`);
        }
      }
      if (disposed) return;
      try {
        const next = await ctx.agentPresets.register(derived.definition);
        if (disposed) { await next?.(); return; }
        release = next;
      } catch (error) {
        // 新注册失败：用旧 definition 恢复，签名保持不变，下次还能重试。
        if (!disposed && lastGoodDefinition) {
          try {
            const restored = await ctx.agentPresets.register(lastGoodDefinition);
            if (disposed) { await restored?.(); return; }
            release = restored;
            log.warn?.(`[evolve-ptc] 新预设注册失败，已恢复到上一次成功的定义：${error instanceof Error ? error.message : String(error)}`);
          } catch (restoreError) {
            log.error?.(`[evolve-ptc] 恢复旧预设也失败：${restoreError instanceof Error ? restoreError.message : String(restoreError)}`);
          }
        }
        throw error;
      }
      lastGoodDefinition = derived.definition;
      generation++;
      degraded = Boolean(derived.degraded);
      signature = nextSignature;
      lastError = null;
      lastSource = derived.source;
      stamp(`预设 ${PRESET_ID} 已注册（来源 ${derived.source}，${reason}，${derived.definition.plugins.length} 行）`);
      log.info?.(`[evolve-ptc] 预设 ${PRESET_ID} 已注册（来源：${derived.source}，${reason}）`);
      // Inventory can wait for the host tree. Do not hold the publication
      // queue or a new session behind it. Late reports belong to their owner.
      void checkComposition(generation, release);
      // 客户端半边是否进了页面图：直接问宿主 clientModules 服务，比猜槽位可靠。
      try {
        const clientModules = ctx.get?.('clientModules');
        if (clientModules && typeof clientModules.graph === 'function') {
          const graph = clientModules.graph();
          const ids = (graph?.entries ?? []).map(entry => entry?.id).filter(Boolean);
          const mine = ids.includes('dsh-evolve-ptc');
          stamp(
            `客户端图 ${ids.length} 项，${mine ? '含' : '未含'} dsh-evolve-ptc` +
              `${mine && typeof clientModules.clientPath === 'function' ? `，bundle=${clientModules.clientPath('dsh-evolve-ptc')}` : ''}`,
          );
          const batches = (graph?.batches ?? []).map(batch => `${batch?.phase}:${(batch?.entries ?? []).length}`);
          stamp(`客户端批次 ${batches.join(' / ') || '无'}`);
        } else {
          stamp('clientModules 服务不可用');
        }
      } catch (error) {
        stamp(`客户端图读取失败：${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`);
      }
      for (const warning of derived.warnings) log.warn?.(`[evolve-ptc] ${warning}`);
      return derived;
    } catch (error) {
      lastError = error;
      // 注册失败不能把 profile 拖下水：保留上一次成功的注册，只记日志。
      stamp(`派生/注册 ${PRESET_ID} 失败（${reason}）：${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`);
      log.error?.(`[evolve-ptc] 派生/注册 ${PRESET_ID} 失败（${reason}）：${error instanceof Error ? error.message : String(error)}`);
      return null;
    }
  };

  // 串行化：volatile-update 可能连续触发，若两次 install 交错，会出现「先释放旧预设、
  // 后一次注册又被前一次覆盖」的窗口。队列保证同一时刻只有一次派生/注册。
  let installChain = Promise.resolve();
  let queued;
  const install = reason => {
    // Multiple volatile events and parallel resolves before the next refresh
    // starts all consume the same latest values. During a refresh, changes
    // are queued for a new pass so an in-flight snapshot cannot lose edits.
    if (queued) return queued;
    const run = installChain.then(() => {
      queued = undefined;
      return doInstall(reason);
    });
    queued = run;
    installChain = run.then(() => undefined, () => undefined);
    return run;
  };

  snapshots.add(snapshot);
  ctx.effect(() => () => {
    disposed = true;
    snapshots.delete(snapshot);
    const current = release;
    release = null;
    if (current) {
      try {
        const result = current();
        if (result && typeof result.then === 'function') result.catch(() => {});
      } catch {
        // 已回收。
      }
    }
  });

  // Install the resolver immediately when using the profile services. DSH can
  // wait on the profile boot to produce its composition inventory.
  if (engine) void install('apply');
  else await install('apply');
  if (disposed) return;

  // 宿主热更新（npm link / 设置改动）后重新派生：签名没变就什么都不做。
  // payload 是变更路径数组（如 [['correctiveBlocks']]），只当作「需要重算」的信号；
  // 新值从 rawConfig 这个可变引用上重新读取（.volatile() getter 会自动反映新值）。
  try {
    ctx.on('loader/volatile-update', () => {
      void install('volatile-update');
    });
  } catch (error) {
    log.warn?.(`[evolve-ptc] 挂载 loader/volatile-update 失败：${String(error?.message ?? error)}`);
  }

  // 会话 resolve 前检查上游声明（借鉴 deep-ptc 的 freshness：不轮询）。
  // 官方 PTC 升级后，新建/恢复的会话立刻继承新组合；已有会话由宿主保留的预设代次
  // 继续运行，不会被强制切换。install 自带签名比较，声明没变就什么也不做。
  const FRESH_MARK = Symbol.for('dsh-evolve-ptc.freshness');
  const PRE_RESOLVE_TIMEOUT_MS = 5000;
  let restoreResolve = () => {};
  try {
    const registry = ctx.agentPresets;
    const original = registry?.resolve;
    if (typeof original === 'function' && original[FRESH_MARK] !== true) {
      const hadOwn = Object.hasOwn(registry, 'resolve');
      const patched = async function resolve(id, ...rest) {
        if (id === PRESET_ID || (id === undefined && registry?.defaultId === PRESET_ID)) {
          let timer;
          const timeout = new Promise(done => {
            timer = setTimeout(done, PRE_RESOLVE_TIMEOUT_MS);
            timer.unref?.();
          });
          try {
            await Promise.race([Promise.resolve().then(() => install('pre-resolve')).catch(() => {}), timeout]);
          } finally {
            clearTimeout(timer);
          }
        }
        return original.call(registry, id, ...rest);
      };
      Object.defineProperty(patched, FRESH_MARK, { value: true });
      Object.defineProperty(registry, 'resolve', { value: patched, configurable: true, writable: true });
      restoreResolve = () => {
        if (registry.resolve !== patched) return;
        if (hadOwn) Object.defineProperty(registry, 'resolve', { value: original, configurable: true, writable: true });
        else delete registry.resolve;
      };
    }
  } catch (error) {
    log.warn?.(`[evolve-ptc] 挂载会话前上游检查失败（不影响运行）：${String(error?.message ?? error)}`);
  }
  ctx.effect(() => () => {
    try { restoreResolve(); } catch { /* 已回收 */ }
  });

  // Use a per-profile snapshot for routes. Do not expose private config paths in diagnostics.
  const diagnostics = async () => {
    const { environment, foregroundSeconds, waitGuards, correctiveBlocks } = currentConfig();
    const bundled = engine ? manifest.evolve?.deepVersion : null;
    let version = bundled ?? null;
    let registered = null;
    let competingPreset = false;
    if (!version) {
      try {
        version = JSON.parse(createResolver(ctx).readText('dsh-deep-ptc-mode/package.json'))?.version ?? null;
      } catch {}
    }
    let timer;
    try {
      const roster = await Promise.race([
        ctx.agentPresets.list?.(),
        new Promise(resolve => { timer = setTimeout(resolve, 1200); timer.unref?.(); }),
      ]);
      if (Array.isArray(roster)) {
        registered = roster.some(row => row?.id === (engine ? PRESET_ID : 'deep-ptc') && !row.broken);
        competingPreset = Boolean(engine) && roster.some(row => row?.id === 'deep-ptc');
      }
    } catch {} finally { clearTimeout(timer); }
    let effective;
    try { effective = resolveEnvironment(environment); }
    catch { effective = resolveEnvironment('auto'); }
    return {
      ...snapshot(), version: manifest.version, node: process.version,
      ...(engine && { integration: {
        ...engine.inspect(), competingPreset,
        published: release ? publishedCapabilities(lastGoodDefinition) : null,
      } }),
      environment: { platform: process.platform, effective },
      config: { environment, foregroundSeconds, waitGuards, correctiveBlocks },
      overrideKeys: Object.keys(readOverrides()).filter(key => Object.hasOwn(DEFAULTS, key)).sort(),
      upstream: { version, registered, target: manifest.evolve?.deepVersion ?? '3.7.0', provider: bundled ? 'bundled' : version || registered ? 'external' : 'none' },
    };
  };
  try {
    if (!engine?.terminal) routeHandle = installRoutes(ctx, {
      firstRun: () => claimFirstRun(),
      status: () => ({ ...snapshot(), config: currentConfig() }),
      diagnostics,
      tasks: () => listTasks(),
    });
    if (routeHandle?.installed) stamp(`HTTP 路由已挂载：${Object.values(ROUTES).join(', ')}`);
  } catch (error) {
    stamp(`HTTP 路由挂载失败：${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`);
    log.warn?.(`[evolve-ptc] HTTP 路由挂载失败：${error instanceof Error ? error.message : String(error)}`);
  }
  ctx.effect?.(() => () => {
    try { routeHandle?.dispose?.(); } catch {}
    routeHandle = null;
  });

  // 会话活动投影（输出文件 / SSH 目的地）：根级注册，客户端侧栏通过 useProjection('evolvePtcActivity') 读取。
  try {
    if (!engine?.terminal) await applyActivity(ctx);
    if (!engine?.terminal) stamp('活动投影已注册：evolvePtcActivity');
  } catch (error) {
    stamp(`活动投影注册失败：${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`);
  }

}

const snapshots = new Set();
export function status() {
  const current = [...snapshots].at(-1);
  return current?.() ?? {
    presetId: PRESET_ID, registered: false, generation: 0, source: null, degraded: false, lastError: null,
    routes: { installed: false, paths: ROUTES, auth: 'none' },
  };
}
