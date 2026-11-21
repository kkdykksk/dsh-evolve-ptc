/**
 * 运行时冒烟：在**桩 ctx** 里真跑一遍 `lib/runtime.mjs` 的 apply，验证「工具注册 → 计划/状态 →
 * 每步注入 → 检测器命中 → 硬拦截 → 规则沉淀」这条主链路。
 *
 * 这不是 mock 被测代码：runtime.mjs 原样 import，账本/规则真的落在临时 EVOLVE_ROOT 里。
 * 只在「宿主上下文」这一层做桩：tools / systemPrompt / on / effect / commands。
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const describe = error => (error instanceof Error ? error.message : String(error));

function createStubContext() {
  const state = { tools: [], guards: [], sections: [], listeners: new Map(), commands: [], disposers: [] };
  const commandsService = {
    register(command) {
      state.commands.push(command);
      return () => {};
    },
  };
  const ctx = {
    logger: { info: () => {}, warn: () => {}, error: () => {} },
    tools: {
      register(definition, options) {
        state.tools.push({ definition, options });
        return () => {};
      },
      guard(fn) {
        state.guards.push(fn);
        return () => {};
      },
    },
    systemPrompt: {
      section(segment) {
        state.sections.push(segment);
        return () => {
          const index = state.sections.indexOf(segment);
          if (index >= 0) state.sections.splice(index, 1);
        };
      },
    },
    on(name, fn) {
      if (!state.listeners.has(name)) state.listeners.set(name, []);
      state.listeners.get(name).push(fn);
      return () => {};
    },
    effect(fn) {
      const disposer = fn();
      if (typeof disposer === 'function') state.disposers.push(disposer);
      return () => {};
    },
    commands: commandsService,
    get(name) {
      // 真实宿主里可选服务走 ctx.get 取；桩里把 commands 暴露给这条路径。
      return name === 'commands' ? commandsService : undefined;
    },
  };
  return { ctx, state };
}

/** 造一个「会话里刚连续失败三次同一工具」的 agent 桩。 */
function failingAgent(cwd) {
  const events = [];
  for (let index = 1; index <= 3; index += 1) {
    events.push({ type: 'tool/call', data: { callId: `c${index}`, name: 'computer_click', args: { x: 1, y: 2 } } });
    events.push({ type: 'tool/result', data: { callId: `c${index}`, error: { message: 'timeout' } } });
  }
  return { cwd, session: { id: 'sess-runtime-smoke', events } };
}

export async function runRuntimeSmoke() {
  const failures = [];
  const notes = [];
  const fail = (message, fix) => failures.push({ message, fix });
  const previousRoot = process.env.EVOLVE_ROOT;
  const previousAllowRaw = process.env.EVOLVE_PTC_ALLOW_RAW_DEFINE;
  const root = mkdtempSync(join(tmpdir(), 'evolve-runtime-'));
  process.env.EVOLVE_ROOT = root;
  // 桩 ctx 没有宿主 @deepseek-ai/dsh-tools；显式允许原始定义，别把「测试环境缺模块」当成注册失败。
  process.env.EVOLVE_PTC_ALLOW_RAW_DEFINE = '1';
  try {
    const { apply } = await import('../lib/runtime.mjs');
    const { ctx, state } = createStubContext();
    await apply(ctx, { processInjection: true, rulesInjection: true, creationMode: false, hardBlockAfter: 3 });

    // ① 工具注册
    const tool = state.tools.find(entry => entry.definition?.name === 'evolve')?.definition;
    if (!tool) {
      fail('运行时没有注册 evolve 工具', '检查 runtime.mjs 的 ctx.tools.register 分支与 defineTool 解析');
      return { failures, notes, root };
    }
    const exec = { signal: undefined, agent: null };
    const run = args => tool.execute(args, exec);
    if (!tool.output?.schema || typeof tool.output?.render !== 'function') fail('evolve 工具缺 output.schema/render', '按 dsh-tools 契约补');

    // ② 计划 / 状态 / 记账
    const planned = await run({ action: 'plan', steps: [{ id: '1', title: '观察桌面', status: 'todo' }, { id: '2', title: '点一下按钮' }] });
    if (!String(planned).includes('计划')) fail(`plan 没回计划：${planned}`, '检查 handlePlan 与账本写入');
    else notes.push('plan ok');
    const status = await run({ action: 'status' });
    if (!String(status).includes('EVOLVE 状态')) fail(`status 输出异常：${status}`, '检查 renderStatus');
    else notes.push('status ok');
    const noted = await run({ action: 'note', step: '1', status: 'done', evidence: '截图已回读' });
    if (!String(noted).includes('1')) fail(`note 没记账：${noted}`, '检查 handleNote');

    // ③ 每步注入
    const agent = failingAgent(root);
    const preStep = state.listeners.get('agent/pre-step')?.[0];
    if (!preStep) fail('没有挂 agent/pre-step 监听器', '检查 runtime.mjs 末尾的 ctx.on');
    else {
      const decision = await preStep({ agent, messages: [], turn: 1, step: 1 }, async () => ({ kind: 'enter', messages: [] }));
      if (!decision || decision.kind !== 'enter') fail('pre-step 没有把宿主的决策透传回去', '必须 return await next() 的结果');
      const segment = state.sections.find(entry => entry.name === 'evolve-ptc:process');
      const text = typeof segment?.text === 'function' ? segment.text() : segment?.text ?? '';
      if (!String(text).includes('[EVOLVE 进程]')) fail(`注入段没有标记：${String(text).slice(0, 120)}`, '检查 buildSectionText');
      else notes.push('注入段 ok');
      if (!String(text).includes('计划')) fail('注入段里看不到计划进度', '检查 renderPlan');
    }

    // ④ 检测器 + 硬拦截：升级要求「新证据」累计 hardBlockAfter 次，所以每步都要造一批新的失败，
    //    这也正是真实场景——同一批失败在后续每一步被重复看见时不应该继续计数。
    if (preStep) {
      for (let step = 2; step <= 3; step += 1) {
        agent.session.events.push({ type: 'tool/call', data: { callId: `f${step}`, name: 'computer_click', args: { x: 1, y: 2 } } });
        agent.session.events.push({ type: 'tool/result', data: { callId: `f${step}`, error: { message: 'timeout' } } });
        await preStep({ agent, messages: [], turn: 1, step }, async () => ({ kind: 'enter', messages: [] }));
      }
      const segments = state.sections.filter(entry => entry.name === 'evolve-ptc:process');
      if (segments.length > 1) fail(`注入段被重复注册 ${segments.length} 次（会重复吃 token）`, 'installSection 里先 dispose 旧段');
    }
    const guard = state.guards[0];
    if (!guard) fail('没有注册 tools.guard（硬拦截通道）', '检查 runtime.mjs 的 ctx.tools.guard 分支');
    else {
      let blocked = '';
      for (const probe of [
        { name: 'computer_click', args: {} },
        { tool: { name: 'computer_click' } },
        { call: { name: 'computer_click' } },
        { definition: { name: 'computer_click' } },
      ]) {
        const verdict = guard(probe);
        if (typeof verdict === 'string' && verdict.includes('evolve')) {
          blocked = verdict;
          break;
        }
      }
      if (blocked === '') fail('连续失败三次后 guard 没有拦截写操作', '检查 runDetectors 的 block.active 与 guard 的参数解析');
      else notes.push('硬拦截 ok');
      const evolveCall = guard({ name: 'evolve' });
      if (typeof evolveCall === 'string') fail('guard 把 evolve 自己也拦了（会死锁）', 'guard 里必须放行 evolve');
      // 读操作必须永远可用：拦截期间模型仍要能截图/读文件/搜索来定位问题。
      for (const readTool of ['read', 'computer_screenshot', 'ops_grep']) {
        if (typeof guard({ name: readTool }) === 'string') fail(`guard 拦了只读工具 ${readTool}（会让模型无法自证）`, 'guard 里只拦 WRITE_TOOLS');
      }
    }

    // ④b 回归：活动没有任何变化时，同一次失败不得被反复计数（v0.1.0 的三步锁死事故）
    {
      const second = createStubContext();
      const { apply: applyAgain } = await import('../lib/runtime.mjs');
      await applyAgain(second.ctx, { processInjection: true, rulesInjection: true, creationMode: false, hardBlockAfter: 3 });
      const preStep2 = second.state.listeners.get('agent/pre-step')?.[0];
      const stuck = failingAgent(root);
      for (let step = 1; step <= 6; step += 1) {
        await preStep2({ agent: stuck, messages: [], turn: 1, step }, async () => ({ kind: 'enter', messages: [] }));
      }
      const guard2 = second.state.guards[0];
      if (typeof guard2 !== 'function') {
        // 以前写成 guard2?.(…)：拿不到 guard 时 verdict 是 undefined，反而记一条「命中去重 ok」。
        fail('第二个运行时实例没有挂 tools.guard', '检查 ctx.tools.guard 注册分支');
      } else {
        const verdict = guard2({ name: 'computer_click' });
        if (typeof verdict === 'string') {
          fail('活动没有变化时也升级成了硬拦截（旧版每步自增 strikes 的回归）', 'runDetectors 里用证据指纹去重');
        } else {
          notes.push('命中去重 ok');
        }
      }
    }

    // ⑤ 规则沉淀
    const reflected = await run({ action: 'reflect', lesson: '当截图确认点击生效时再继续下一步，因为回读是唯一可信证据' });
    if (!String(reflected).includes('规则')) fail(`reflect 没写规则：${reflected}`, '检查 handleReflect 与 recordLesson');
    else notes.push('reflect ok');
    const listed = await run({ action: 'rules', op: 'list' });
    if (!String(listed).includes('当截图确认点击生效')) fail('规则库里查不到刚沉淀的规则', '检查 rankRules/loadRules 作用域');

    // ⑥ 创造模式开关
    const closed = await run({ action: 'plugin', op: 'list' });
    if (!String(closed).includes('创造模式已关闭')) fail(`creationMode:false 时 plugin 没被挡住：${closed}`, '检查 handlePlugin 的开关判断');
    else notes.push('创造模式开关 ok');

    // ⑦ 命令
    if (!state.commands.some(command => command.name === 'evolve-status')) fail('没有注册 /evolve-status 命令', '检查 ctx.commands.register');
  } catch (error) {
    failures.push({ message: `运行时冒烟抛异常：${describe(error)}`, fix: '从上面的堆栈定位 runtime.mjs' });
  } finally {
    process.env.EVOLVE_ROOT = previousRoot;
    if (previousAllowRaw === undefined) delete process.env.EVOLVE_PTC_ALLOW_RAW_DEFINE;
    else process.env.EVOLVE_PTC_ALLOW_RAW_DEFINE = previousAllowRaw;
    try {
      rmSync(root, { recursive: true, force: true });
    } catch {
      // 清理失败不影响结论。
    }
  }
  return { failures, notes };
}

// 直接运行（node test/runtime-smoke.mjs）时把结论打出来并给正确退出码。
// 以前没有入口：独立跑零输出、exit 0，看起来像通过，实际一条断言都没跑。
const directArg = process.argv[1] ? process.argv[1].replaceAll('\\', '/').split('/').pop() : '';
if (directArg && import.meta.url.endsWith(directArg)) {
  const result = await runRuntimeSmoke();
  for (const note of result.notes) console.log(`  ✔ ${note}`);
  for (const item of result.failures) console.log(`  ✘ ${item.message}（修法：${item.fix}）`);
  console.log(`\n运行时冒烟：${result.notes.length} 项通过，${result.failures.length} 项失败`);
  process.exit(result.failures.length ? 1 : 0);
}
