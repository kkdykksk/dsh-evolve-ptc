/**
 * index.mjs 热更新回归测试（针对 v0.1.4 复查发现的 R1/R2 回归）。
 *
 * 模拟真实宿主语义：
 *   - agentPresets.register 对同一 id 抛 Duplicate（@deepseek-ai/dsh-agent-preset-registry）
 *   - loader/volatile-update 的 payload 是变更路径数组，不是配置对象
 *   - rawConfig 是宿主可变对象，.volatile() 字段变更后从同一引用读到新值
 *
 * 断言：
 *   1. 配置真正变化时能成功重注册（不因 Duplicate 失败）
 *   2. 新注册失败时用上一次成功的 definition 恢复
 *   3. paths payload 不覆盖配置引用，新值仍从 getter 读到
 *
 * 可独立运行：node test/index-regression.mjs
 */
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, '..');
// 被 check.mjs 以子进程调用时它已经给了隔离的 EVOLVE_ROOT，别再覆盖成一个永不清理的目录；
// 独立运行时才自建，并在文件末尾删掉。
const ownStateRoot = process.env.EVOLVE_ROOT ? null : join(tmpdir(), `evolve-index-reg-${process.pid}`);
if (ownStateRoot) process.env.EVOLVE_ROOT = ownStateRoot;
// 断言失败抛异常、或进程被中断时也要清掉：文件末尾那次清理只在正常跑到末尾时执行。
process.on('exit', () => {
  if (!ownStateRoot) return;
  try { rmSync(ownStateRoot, { recursive: true, force: true }); } catch { /* 清理失败不影响结论 */ }
});
// 让 derivePreset 走仓库 fixture，避免依赖宿主 asar
const ptcFixture = join(root, 'test', 'fixtures', 'ptc.patch.yml');
const cordisFixture = join(root, 'test', 'fixtures', 'cordis.patch.yml');
if (existsSync(ptcFixture)) process.env.EVOLVE_PTC_UPSTREAM = ptcFixture;
if (existsSync(cordisFixture)) process.env.EVOLVE_PTC_CORDIS = cordisFixture;
// 别硬编码本机路径：给了 DSH_HOME 就用它，否则退到临时目录。
process.env.DSH_PROFILE_DIR = process.env.DSH_PROFILE_DIR ?? join(process.env.DSH_HOME ?? tmpdir(), 'profiles', 'desktop');

const { apply } = await import('../lib/index.mjs');

let pass = 0;
let fail = 0;
const ok = (condition, message) => {
  if (condition) { pass += 1; console.log(`  ✔ ${message}`); }
  else { fail += 1; console.log(`  ✘ ${message}`); }
};

/** 宿主 agentPresets 的桩：维护 definitions，同 id 抛 Duplicate。 */
function makeHost({ failNextRegister = false } = {}) {
  const definitions = new Map();
  const handlers = {};
  const state = { registerCalls: 0, duplicateErrors: 0, restoreCalls: 0 };
  const registered = [];
  const ctx = {
    logger: { info() {}, warn() {}, error() {} },
    baseUrl: process.env.DSH_PROFILE_DIR,
    agentPresets: {
      async register(definition) {
        state.registerCalls += 1;
        if (definitions.has(definition.id)) {
          state.duplicateErrors += 1;
          throw new Error(`Duplicate agent preset: ${definition.id}`);
        }
        if (failNextRegister && state.registerCalls === 2) throw new Error('injected register failure');
        definitions.set(definition.id, definition);
        registered.push(definition);
        let disposed = false;
        return async () => { if (!disposed) { disposed = true; definitions.delete(definition.id); } };
      },
      async list() { return [...definitions.values()].map(def => ({ id: def.id })); },
      async compositionInventory() { return []; },
    },
    get() { return undefined; },
    on(name, fn) { handlers[name] = fn; return () => {}; },
    effect(fn) { try { fn(() => {}); } catch { /* 已回收 */ } },
  };
  return { ctx, handlers, state, definitions, registered };
}

console.log('[index 回归] 热更新与重注册');

// 场景 1：rawConfig 用可变 getter；配置真变化时能成功重注册（无 Duplicate）。
{
  const { ctx, handlers, state, registered } = makeHost();
  let currentMode = false;
  const rawConfig = { get creationMode() { return currentMode; } };
  await apply(ctx, rawConfig);
  const first = state.registerCalls;
  ok(first === 1 && registered.length === 1, '首次 apply 注册预设成功');

  // 改宿主可变 getter，然后发 paths payload（真实形态）触发热更新
  currentMode = true;
  handlers['loader/volatile-update']([['creationMode']]);
  // 等 install 的微任务完成
  await new Promise(resolve => setTimeout(resolve, 50));

  ok(state.registerCalls === 2, '配置变化后成功重注册（第二次 register）');
  ok(state.duplicateErrors === 0, '重注册未触发 Duplicate 错误');
  // 签名变化才会触发第二次 register（没变会提前 return），且两次定义内容不同证明读到了新配置。
  // 同样的配置再发一次：签名没变，不应再注册（去重逻辑本身也要有断言）。
  handlers['loader/volatile-update']([['creationMode']]);
  await new Promise(resolve => setTimeout(resolve, 50));
  ok(state.registerCalls === 2, '签名未变的 volatile-update 不再重注册');
  ok(JSON.stringify(registered[0]) !== JSON.stringify(registered[1]), '新定义反映新配置（内容与首次不同）');
}

// 场景 2：新注册失败时用旧 definition 恢复。
{
  const { ctx, handlers, state, definitions } = makeHost({ failNextRegister: true });
  let currentMode = false;
  const rawConfig = { get creationMode() { return currentMode; } };
  await apply(ctx, rawConfig);
  currentMode = true;
  handlers['loader/volatile-update']([['creationMode']]);
  await new Promise(resolve => setTimeout(resolve, 50));

  ok(state.registerCalls === 3, '新注册失败后恰好补一次恢复注册（1 首次 + 1 失败 + 1 恢复）');
  ok(definitions.has('evolve-ptc'), '失败后旧预设仍在（未彻底消失）');
}

// 场景 3：会话 resolve 前检查上游（借鉴 deep-ptc freshness，不轮询、不打断已有会话）。
{
  const definitions = new Map();
  const handlers = {};
  const disposers = [];
  let readDocumentCalls = 0;
  const originalResolve = async id => `resolved:${id}`;
  const ctx = {
    logger: { info() {}, warn() {}, error() {} },
    baseUrl: process.env.DSH_PROFILE_DIR,
    agentPresets: {
      async register(definition) {
        definitions.set(definition.id, definition);
        return async () => { definitions.delete(definition.id); };
      },
      async list() { return [...definitions.values()].map(def => ({ id: def.id })); },
      async compositionInventory() { return []; },
      async readDocument() { readDocumentCalls += 1; return null; },
      resolve: originalResolve,
    },
    get() { return undefined; },
    on(name, fn) { handlers[name] = fn; return () => {}; },
    effect(fn) { const disposer = fn(() => {}); if (typeof disposer === 'function') disposers.push(disposer); },
  };
  await apply(ctx, {});
  ok(ctx.agentPresets.resolve !== originalResolve, 'resolve 已被会话前上游检查包装');
  const before = readDocumentCalls;
  const value = await ctx.agentPresets.resolve('evolve-ptc');
  ok(value === 'resolved:evolve-ptc', '原 resolve 的返回值被透传');
  ok(readDocumentCalls > before, '会话 resolve 前重新读取了官方声明');
  const beforeOther = readDocumentCalls;
  await ctx.agentPresets.resolve('ptc');
  ok(readDocumentCalls === beforeOther, '其它预设的 resolve 不触发本插件检查');
  for (const disposer of disposers) { try { disposer(); } catch { /* 已回收 */ } }
  ok(ctx.agentPresets.resolve === originalResolve, '插件卸载后恢复宿主原 resolve');
}

console.log(`\nindex 回归结果：${pass} 通过 / ${fail} 失败`);
if (ownStateRoot) {
  try { rmSync(ownStateRoot, { recursive: true, force: true }); } catch { /* 清理失败不影响结论 */ }
}
process.exit(fail ? 1 : 0);
