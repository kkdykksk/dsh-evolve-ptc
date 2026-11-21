/**
 * 运行时等待包装冒烟：在桩 ctx 里真跑 lib/runtime.mjs 的 apply，验证
 * pre-execute 夹取参数 / guard 同步拒绝 / tools/execute deadline /
 * 用户插话立即结束等待 / 契约兜底注入。
 *
 * 直接运行：node test/runtime-waits-smoke.mjs
 * 被 scripts/check.mjs import 时导出 runRuntimeWaitsSmoke()。
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const describe = error => (error instanceof Error ? error.message : String(error));

function createStubContext() {
  const state = { tools: [], guards: [], sections: [], listeners: new Map(), commands: [], disposers: [] };
  const commandsService = { register: () => () => {} };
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
        return () => {};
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
    get(name) {
      return name === 'commands' ? commandsService : undefined;
    },
  };
  return { ctx, state };
}

const listenersOf = (state, name) => state.listeners.get(name) ?? [];
const first = (state, name) => listenersOf(state, name)[0];

/** 模拟一个遵守 exec.signal 的官方工具：abort 后立即 settle。 */
const abortableNext = exec => () => new Promise(resolve => {
  const tick = () => {
    if (exec.signal?.aborted) resolve({ isError: false, value: 'original', content: [{ type: 'text', text: 'original' }] });
    else setTimeout(tick, 5);
  };
  tick();
});

export async function runRuntimeWaitsSmoke() {
  const failures = [];
  const notes = [];
  const fail = (message, fix) => failures.push({ message, fix });
  const previousRoot = process.env.EVOLVE_ROOT;
  const previousAllowRaw = process.env.EVOLVE_PTC_ALLOW_RAW_DEFINE;
  const root = mkdtempSync(join(tmpdir(), 'evolve-waits-'));
  process.env.EVOLVE_ROOT = root;
  process.env.EVOLVE_PTC_ALLOW_RAW_DEFINE = '1';
  try {
    const { apply } = await import('../lib/runtime.mjs');
    const { ctx, state } = createStubContext();
    await apply(ctx, {
      processInjection: false,
      rulesInjection: false,
      creationMode: false,
      correctiveBlocks: false,
      foregroundSeconds: 5,
      maxPauseSeconds: 2,
      askTimeoutSeconds: 10,
      waitGuards: true,
      abortOnUserInput: true,
    });

    const preExecute = first(state, 'tools/pre-execute');
    const guard = state.guards[0];
    const onExecute = first(state, 'tools/execute');
    const inbox = first(state, 'agent/inbox/inserted');
    if (!preExecute) fail('没有挂 tools/pre-execute', '检查 runtime.mjs 的事件注册');
    if (!guard) fail('没有挂 tools.guard', '检查 runtime.mjs 的 guard 分支');
    if (!onExecute) fail('没有挂 tools/execute', '检查 runtime.mjs 的 onToolExecute 注册');
    if (!inbox) fail('没有挂 agent/inbox/inserted', '检查 runtime.mjs 的插话释放注册');
    // claimed 缺失时 ④b 整段会被 if 跳过（历史上就是这样变成 9/0 假绿的），所以注册阶段就要报错。
    if (!first(state, 'agent/inbox/claimed')) fail('没有挂 agent/inbox/claimed', '检查 runtime.mjs 的未读标记清除注册');

    // ① BUG-12：宿主契约禁止改写输入，pre-execute 不再尝试原地夹取；
    // 参数原样透传，越界等待由 guard 同步拒绝。
    if (preExecute) {
      const exec = { name: 'bash', arguments: { command: 'npm run build', timeoutMs: 999999 }, signal: new AbortController().signal };
      const decision = await preExecute(exec, async () => ({ kind: 'allow' }));
      if (exec.arguments.timeoutMs !== 999999) fail(`pre-execute 仍在改写工具参数（实际 ${exec.arguments.timeoutMs}）`, '宿主 deepFreeze 且禁止改写输入，必须移除 applyPatch 分支');
      else notes.push('pre-execute 不改写冻结参数 ok');
      if (!decision || decision.kind !== 'allow') fail('pre-execute 没有透传 next() 的决策', '必须 return next()');
      const jobExec = { name: 'job_output', arguments: { job_id: 'j1', wait: true, timeout_ms: 999999 }, signal: new AbortController().signal };
      await preExecute(jobExec, async () => ({ kind: 'allow' }));
      if (jobExec.arguments.timeout_ms !== 999999) fail(`job_output 参数被意外改写（实际 ${jobExec.arguments.timeout_ms}）`, '检查 pre-execute 是否又调用了 applyPatch');
      else notes.push('job_output 参数原样透传 ok');
      if (guard) {
        const denied = guard({ name: 'bash', arguments: Object.freeze({ command: 'npm run build', timeoutMs: 999999 }) });
        if (typeof denied !== 'string') fail('移除 applyPatch 后 guard 没有兜住超长 timeoutMs', '检查 guardDecision 的 COMMAND_TOOLS 分支');
        else notes.push('guard 兜住越界 timeoutMs ok');
      }
    }

    // ② guard 同步拒绝（包括参数被冻结、pre-execute 没改写成功的情况）
    if (guard) {
      const pause = guard({ name: 'bash', arguments: Object.freeze({ command: 'sleep 30' }) });
      if (typeof pause !== 'string') fail('guard 没拦住前台长暂停', '检查 guardDecision 的 COMMAND_TOOLS 分支');
      else notes.push('guard 拒绝长暂停 ok');
      const infinite = guard({ name: 'ask_user_question', arguments: Object.freeze({ timeout: -1 }) });
      if (typeof infinite !== 'string') fail('guard 没拦住无限期提问', '检查 guardDecision 的 ASK_TOOLS 分支');
      else notes.push('guard 拒绝无限提问 ok');
      const timer = guard({ name: 'run_code', arguments: Object.freeze({ code: 'await new Promise(r => setTimeout(r, 30000))' }) });
      if (typeof timer !== 'string') fail('guard 没拦住 run_code 长定时器', '检查 guardDecision 的 CODE_TOOLS 分支');
      else notes.push('guard 拒绝长定时器 ok');
      if (typeof guard({ name: 'read', arguments: { path: 'a.txt' } }) === 'string') fail('guard 误伤了只读工具', 'guardDecision 只对 WRAPPED_TOOLS 生效');
    }

    // ③ tools/execute deadline：超时结束等待并还原 signal
    if (onExecute) {
      const upstream = new AbortController().signal;
      const agent = { session: { id: 'sess-wait-timeout' } };
      const exec = { name: 'job_output', arguments: { job_id: 'j1', wait: true }, signal: upstream, agent };
      const result = await onExecute(exec, abortableNext(exec));
      // job_output 的输出 schema 是 { text, job } 且 additionalProperties:false，
      // 所以「等待被截断」只能走 isError 结果（不带 value），不能伪造 pending。
      if (result?.error?.info?.name !== 'ForegroundWaitLimit') fail(`deadline 未结束等待：${JSON.stringify(result ?? null)}`, '检查 onToolExecute 的 timer/meta.reason');
      else if (result.value !== undefined) fail('截断结果带了 value，会撞上工具输出 schema 校验', '停止等待的结果必须走 isError 通道');
      else if (!String(result.content?.[0]?.text ?? '').includes('job_output')) fail('截断结果没有点明是哪个工具', '消息里应带工具名');
      else notes.push('deadline 超时结束等待 ok');
      if (exec.signal !== upstream) fail('exec.signal 没有还原成上游信号', 'finally 里必须恢复 exec.signal');
      else notes.push('signal 还原 ok');
    }

    // ③b run_code 走同一个 deadline：输出 schema 只有 { logs }，截断结果必须是 isError。
    if (onExecute) {
      const upstream = new AbortController().signal;
      const agent = { session: { id: 'sess-wait-code' } };
      const exec = { name: 'run_code', arguments: { code: 'return 1' }, signal: upstream, agent, callId: 'call-code' };
      const result = await onExecute(exec, abortableNext(exec));
      if (result?.error?.info?.name !== 'ForegroundWaitLimit') fail(`run_code 的 deadline 没有结束等待：${JSON.stringify(result ?? null)}`, '检查 WAIT_TOOLS 是否包含 run_code');
      else if (result.value !== undefined) fail('run_code 的截断结果带了 value，会撞上 { logs } 校验', 'limitFailure 不能带 value');
      else notes.push('run_code deadline 截断 ok');
    }

    // ④ 用户插话：立即结束当前等待，让模型读新消息
    if (onExecute && inbox) {
      const upstream = new AbortController().signal;
      const agent = { session: { id: 'sess-wait-input' } };
      const exec = { name: 'ask_user_question', arguments: { questions: [] }, signal: upstream, agent, callId: 'call-42' };
      const pending = onExecute(exec, abortableNext(exec));
      await new Promise(resolve => setTimeout(resolve, 20));
      inbox({ agent, message: { content: [] } });
      const result = await pending;
      // timed 模式的 pending 分支：只允许 { pending, callId, message } 三个键。
      const keys = result?.value ? Object.keys(result.value).sort().join(',') : '';
      if (result?.value?.pending !== true || result?.value?.callId !== 'call-42') fail(`插话没有释放等待：${JSON.stringify(result?.value ?? result)}`, '检查 waitRegistry.release 与 inbox 监听');
      else if (keys !== 'callId,message,pending') fail(`pending 载荷带了额外键（${keys}），会被 additionalProperties:false 拒掉`, 'waitResult 只传 callId');
      else notes.push('插话立即结束等待 ok');
      // 拿不到 callId 时不能产出无法归属的 pending。
      const noCall = { name: 'ask_user_question', arguments: { questions: [] }, signal: new AbortController().signal, agent };
      const fallback = await onExecute(noCall, abortableNext(noCall));
      if (fallback?.error?.info?.name !== 'ForegroundWaitLimit' || fallback.value !== undefined) fail(`缺少 callId 时没有退回错误结果：${JSON.stringify(fallback ?? null)}`, 'stoppedWait 的 callId 兜底');
      else notes.push('pending 缺 callId 时退回错误结果 ok');
    }

    // ④b 插话语义（借鉴 deep-ptc）：只认真实用户消息、未读期间拒绝再次等待、认领后恢复、轮询上限。
    const claimed = first(state, 'agent/inbox/claimed');
    if (guard && inbox) {
      const agent = { session: { id: 'sess-steer' } };
      const waiting = { name: 'job_output', arguments: { job_id: 'j1', wait: true }, agent };
      inbox({ agent, message: { source: { kind: 'system' }, content: [] } });
      const afterSystem = guard(waiting);
      if (typeof afterSystem === 'string' && afterSystem.includes('用户刚插入')) fail('系统注入消息被误当成用户插话', '检查 isUserMessage 的 source.kind 判断');
      else notes.push('系统注入消息不误判 ok');
      inbox({ agent, message: { source: { kind: 'user' }, content: [] } });
      const afterUser = guard(waiting);
      if (typeof afterUser !== 'string' || !afterUser.includes('用户刚插入')) fail('真实用户插话后没有拒绝再次等待', '检查 pendingUserInput 与 guardDecision options');
      else notes.push('插话后拒绝再次等待 ok');
      claimed({ agent, message: { source: { kind: 'user' }, content: [] } });
      const afterClaim = guard(waiting);
      if (typeof afterClaim === 'string' && afterClaim.includes('用户刚插入')) fail('消息被认领后仍拒绝等待', '检查 agent/inbox/claimed 清除逻辑');
      else notes.push('认领后恢复等待 ok');
      const nested = { ...waiting, rootCallId: 'root-1', callId: 'child-1' };
      for (let index = 0; index < 3; index += 1) guard(nested);
      const fourth = guard(nested);
      if (typeof fourth !== 'string' || !fourth.includes('轮询')) fail('run_code 程序内轮询超过上限没有被拒绝', '检查 countPoll 与 maxPollsPerProgram');
      else notes.push('单程序轮询上限 ok');
    }

    // ⑤ 契约兜底注入（官方 persona 行被移除/改名的场景）
    {
      const fallback = createStubContext();
      const { apply: applyFallback } = await import('../lib/runtime.mjs');
      await applyFallback(fallback.ctx, { processInjection: false, contractFallback: true, waitGuards: false });
      const section = fallback.state.sections.find(entry => entry.name === 'evolve-ptc:contract');
      const text = typeof section?.text === 'function' ? section.text() : section?.text ?? '';
      if (!String(text).includes('DeepSeek') || !String(text).includes('Token 预算无限')) {
        fail('契约兜底段没有注入完整工作契约', '检查 runtime.mjs 的 contractFallback 分支与 buildContract');
      } else notes.push('契约兜底注入 ok');
    }
  } catch (error) {
    failures.push({ message: `运行时等待冒烟抛异常：${describe(error)}`, fix: '从堆栈定位 runtime.mjs / waits.mjs' });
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

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').pop())) {
  const result = await runRuntimeWaitsSmoke();
  for (const item of result.failures) console.log(`  ✘ ${item.message}${item.fix ? `（${item.fix}）` : ''}`);
  for (const item of result.notes) console.log(`  ✔ ${item}`);
  console.log(`运行时等待冒烟：${result.notes.length} 项通过，${result.failures.length} 项失败`);
  process.exit(result.failures.length === 0 ? 0 : 1);
}
