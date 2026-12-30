/** 0.4.0 新功能回归：工具定义契约、任务/提问/深度睡眠、HTTP 路由、执行环境包装。 */
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export async function runFeaturesRegression() {
  const failures = [];
  const notes = [];
  const fail = (message, fix = '') => failures.push({ message, fix });
  const ok = note => notes.push(note);
  const check = (condition, message, fix = '') => {
    if (condition) { ok(message); return true; }
    fail(message, fix);
    return false;
  };
  const tmp = mkdtempSync(join(tmpdir(), 'evolve-features-'));
  const project = join(tmp, 'host');
  const toolsDir = join(project, 'node_modules', '@deepseek-ai', 'dsh-tools');
  mkdirSync(toolsDir, { recursive: true });
  writeFileSync(join(project, 'package.json'), JSON.stringify({ name: 'evolve-features-host', private: true, type: 'module' }), 'utf8');
  writeFileSync(join(toolsDir, 'package.json'), JSON.stringify({ name: '@deepseek-ai/dsh-tools', version: '0.0.0', type: 'module', main: 'index.mjs', exports: './index.mjs' }), 'utf8');
  // 等价于宿主 dsh-tools 的校验：output.schema 的 type:'object' 必须显式 additionalProperties；type:'json' 是作者专属的任意 JSON。
  writeFileSync(join(toolsDir, 'index.mjs'), [
    "function checkSchema(schema, path) {",
    "  if (!schema || typeof schema !== 'object') throw new Error('unsupported JSON schema at ' + path);",
    "  if (schema.type === 'object') {",
    "    if (typeof schema.additionalProperties !== 'boolean') throw new Error('unsupported JSON schema: schema.additionalProperties must be explicitly true or false');",
    "    for (const [key, value] of Object.entries(schema.properties ?? {})) checkSchema(value, path + '.' + key);",
    "  }",
    "  if (schema.items) checkSchema(schema.items, path + '[]');",
    "}",
    "export function defineTool(definition) {",
    "  if (!definition || !definition.name || typeof definition.execute !== 'function') throw new Error('invalid tool definition');",
    "  if (!definition.output || !definition.output.schema) throw new Error('tool output schema missing: ' + definition.name);",
    "  checkSchema(definition.output.schema, 'output');",
    "  if (definition.output.schema.type !== 'json') throw new Error('expected json output schema for ' + definition.name);",
    "  return { ...definition, __validated: true };",
    "}",
  ].join('\n'), 'utf8');

  const makeCtx = (extra = {}) => {
    const tools = new Map();
    const sections = [];
    const effects = [];
    const plugins = [];
    const disposers = [];
    const listeners = new Map();
    const ctx = {
      baseUrl: project,
      logger: { warn() {}, info() {} },
      on(event, callback) {
        const list = listeners.get(event) ?? [];
        list.push(callback);
        listeners.set(event, list);
        return () => {
          const current = listeners.get(event) ?? [];
          const index = current.indexOf(callback);
          if (index >= 0) current.splice(index, 1);
        };
      },
      // Cordis 的 effect(callback) 立即调用 callback 取得 disposer。
      effect(callback, label) {
        const dispose = callback();
        effects.push({ label, dispose });
        if (typeof dispose === 'function') disposers.push(dispose);
      },
      tools: {
        register(tool) {
          tools.set(tool.name, tool);
          return () => { tools.delete(tool.name); };
        },
      },
      systemPrompt: {
        section(section) {
          sections.push(section);
          return () => { const index = sections.indexOf(section); if (index >= 0) sections.splice(index, 1); };
        },
      },
      plugin(plugin, options) {
        let effectDispose = null;
        const fiber = {
          plugin, options, disposed: false,
          async await() {
            const instance = typeof plugin === 'function' ? new plugin(ctx, options) : null;
            const result = instance ? await instance.apply(ctx, options) : (typeof plugin?.apply === 'function' ? await plugin.apply(ctx, options) : undefined);
            fiber.result = result;
            if (typeof result === 'function') effectDispose = result;
            return fiber;
          },
          async dispose() { fiber.disposed = true; if (typeof effectDispose === 'function') await effectDispose(); },
        };
        plugins.push(fiber);
        disposers.push(() => fiber.dispose());
        return fiber;
      },
      ...extra,
    };
    return { ctx, tools, sections, effects, plugins, listeners, disposeAll() { for (const dispose of disposers.splice(0).reverse()) { try { dispose(); } catch {} } } };
  };

  try {
    // ── 1. ask_user_question ─────────────────────────────────────────────
    try {
      const ask = await import('../lib/ask-tool.mjs');
      const calls = [];
      const waits = new Map();
      const ctx1 = makeCtx({
        userQuestions: {
          waits,
          async askTimed(request, callId, ms) {
            calls.push({ kind: 'timed', request, callId, ms });
            return { answers: [{ id: 'q1', selected: ['A'], custom: '补充' }] };
          },
          async ask(request) {
            calls.push({ kind: 'ask', request });
            return { answers: [{ id: 'q1', selected: ['A'] }] };
          },
        },
      });
      const disposer = await ask.registerAskTool(ctx1.ctx, { askTimeoutSeconds: 30 });
      const tool = ctx1.tools.get('ask_user_question');
      check(tool && tool.__validated === true && tool.output.schema.type === 'json', 'ask_user_question 用 type:json 通过宿主风格 output schema 校验');
      if (tool) {
        const signal = new AbortController().signal;
        const result = await tool.execute(
          { questions: [{ question: 'Q?', options: [{ label: 'A', description: 'first' }] }] },
          { agent: { id: 'agent-ask', inbox: { nextStep: [] } }, callId: 'call-1', signal, cwd: project },
        );
        check(result?.answers?.[0]?.id === 'q1' && result.answers[0].answer_ids?.[0] === 'opt1' && result.answers[0].selected_options?.[0]?.label === 'A', 'ask 工具把答案映射回稳定问题/选项 id');
        const timed = calls.find(item => item.kind === 'timed');
        check(timed && timed.callId === 'call-1' && timed.ms === 30000, 'ask 工具默认按配置上限 30s 调 askTimed');
        check(timed && timed.request.questions[0].options[0].id === undefined, 'ask 发给 userQuestions 的选项只含 label/description');
        const infinite = await tool.execute({ questions: [{ question: 'Infinite?' }], timeout: -1 }, { agent: { id: 'agent-ask', inbox: { nextStep: [] } }, callId: 'call-inf', signal, cwd: project });
        const askCall = calls.find(item => item.kind === 'ask');
        check(askCall && askCall.request.wait?.callId === 'call-inf' && infinite?.answers?.[0]?.id === 'q1', 'ask timeout=-1 走无限期 ask 并携带 wait.callId');
        await disposer();
        check(!ctx1.tools.has('ask_user_question'), 'ask disposer 反注册工具');
      }
      const ctxPending = makeCtx({
        userQuestions: {
          waits: new Map(),
          async askTimed(request, callId, ms) {
            ctxPending.lastAsk = { request, callId, ms };
            return { pending: true, callId, message: '等用户回答' };
          },
        },
      });
      await ask.registerAskTool(ctxPending.ctx, { askTimeoutSeconds: 7 });
      const pendingTool = ctxPending.tools.get('ask_user_question');
      const pendingResult = await pendingTool.execute({ questions: [{ id: 'x', question: 'Pending?', options: [{ label: '是' }, { label: '否' }] }], timeout: 9999 }, { agent: { id: 'agent-pending', inbox: { nextStep: [] } }, callId: 'call-pending', signal: new AbortController().signal, cwd: project });
      check(pendingResult?.pending === true && pendingResult.callId === 'call-pending' && ctxPending.lastAsk?.ms === 7000, 'ask 限时被配置上限截断并把 pending 原样返回');
      // pending 后的晚到回答：宿主 userQuestions.answer 注入的消息不带选项 id，入队监听器应补回 id 与 label。
      const replaced = [];
      const pendingAgent = { id: 'agent-pending', inbox: { nextStep: [], replace(id, next) { replaced.push({ id, next }); } } };
      const lateMessage = {
        id: 'msg-late-1',
        source: { kind: 'user-question-reply', callId: 'call-pending' },
        content: [{ type: 'text', text: JSON.stringify({
          kind: 'answer_to_pending_question', tool: 'ask_user_question', callId: 'call-pending',
          questions: [{ id: 'x', question: 'Pending?', options: [{ label: '是' }, { label: '否' }] }],
          answers: [{ id: 'x', selected: ['是'] }],
        }) }],
      };
      for (const callback of ctxPending.listeners.get('agent/inbox/inserted') ?? []) callback({ agent: pendingAgent, message: lateMessage });
      const latePayload = replaced[0] ? JSON.parse(replaced[0].next.content[0].text) : null;
      check(replaced.length === 1 && replaced[0].id === 'msg-late-1' && latePayload?.option_ids === true
        && latePayload.questions[0].options[0].id === 'opt1' && latePayload.answers[0].answer_ids?.[0] === 'opt1'
        && latePayload.answers[0].selected_options?.[0]?.id === 'opt1' && latePayload.answers[0].selected_options?.[0]?.label === '是'
        && latePayload.answers[0].selected?.[0] === '是',
        'pending 后晚到的回答消息被补回问题/选项 id 与用户看到的选项文字');
      for (const callback of ctxPending.listeners.get('agent/inbox/inserted') ?? []) callback({ agent: pendingAgent, message: replaced[0].next });
      check(replaced.length === 1, '已补全的回答消息不会再次替换（防重入循环）');
      const ctxApply = makeCtx({ userQuestions: { waits: new Map(), async askTimed() { return { pending: true }; } } });
      const applyResult = await ask.apply(ctxApply.ctx, { askTimeoutSeconds: 5 });
      check(applyResult === undefined && ctxApply.tools.has('ask_user_question'), 'ask-tool apply 不返回 fiber/对象且工具保持注册');
      ctxApply.disposeAll();
      check(!ctxApply.tools.has('ask_user_question'), 'ask-tool apply 的 effect disposer 能卸载工具');
      ctxPending.disposeAll();
    } catch (error) {
      fail(`ask 工具回归异常：${error instanceof Error ? error.stack ?? error.message : String(error)}`, '检查 lib/ask-tool.mjs');
    }

    // ── 2. evolve_task + PROJECT-CARDS.md ────────────────────────────────
    const oldRoot = process.env.EVOLVE_ROOT;
    process.env.EVOLVE_ROOT = join(tmp, 'state');
    try {
      const taskTool = await import('../lib/task-tool.mjs');
      const cwd = join(tmp, 'workspace');
      mkdirSync(cwd, { recursive: true });
      const agent = { id: 'sess-1', session: { id: 'sess-1', cwd } };
      const exec = { agent, cwd };
      const ctx2 = makeCtx();
      const disposer = await taskTool.registerTaskTool(ctx2.ctx);
      const tool = ctx2.tools.get('evolve_task');
      check(tool && tool.__validated === true && tool.output.schema.type === 'json', 'evolve_task 用 type:json 通过宿主风格 output schema 校验');
      if (tool) {
        const created = await tool.execute({ action: 'create', title: '任务 T', objective: '目标 O', constraints: ['约束 C'], acceptance: ['验收一', '验收二'] }, exec);
        check(created?.ok === true && created.task.acceptance.map(item => item.id).join(',') === 'A1,A2' && created.task.constraints[0].id === 'C1', 'evolve_task create 生成 A1/A2 验收与 C1 约束');
        const early = await tool.execute({ action: 'complete' }, exec);
        check(early?.ok === false && String(early.error).includes('A1'), 'evolve_task 有未核对验收时拒绝 complete');
        const checked = await tool.execute({ action: 'check', acceptance_id: 'A1', evidence: '测试证据' }, exec);
        check(checked?.ok === true && checked.task.acceptance[0].status === 'done' && checked.task.acceptance[0].evidence === '测试证据' && checked.pending.join(',') === 'A2', 'evolve_task check 记录证据并列出剩余验收');
        await tool.execute({ action: 'check', acceptance_id: 'A2', done: true, evidence: 'ok' }, exec);
        const completed = await tool.execute({ action: 'complete', feature: '已实现特性 F' }, exec);
        check(completed?.ok === true && completed.projectFile === 'PROJECT-CARDS.md' && completed.featureItem, 'evolve_task complete 写入任务卡并追加 feature 卡片');
        const projectFile = join(cwd, 'PROJECT-CARDS.md');
        const text = existsSync(projectFile) ? readFileSync(projectFile, 'utf8') : '';
        check(text.includes('任务 T') && text.includes('已实现特性 F') && text.includes('验收 A1/A2 全部通过'), 'PROJECT-CARDS.md 含已完成任务与特性条目');
        const read = await tool.execute({ action: 'project_read' }, exec);
        check(read?.ok === true && read.cards.items.task.length === 1 && read.cards.items.feature.length === 1, 'evolve_task project_read 读回任务/特性卡片');
        const card = await tool.execute({ action: 'project_card', kind: 'rule', text: '规则 R' }, exec);
        check(card?.ok === true && card.item.id.startsWith('R') && card.item.text === '规则 R' && readFileSync(projectFile, 'utf8').includes('规则 R'), 'evolve_task project_card 追加规则卡片');
        const readAgain = await tool.execute({ action: 'read' }, exec);
        check(readAgain?.ok === true && readAgain.task.status === 'completed', 'evolve_task read 返回当前会话任务卡');
        await disposer();
      }
      const ctx2b = makeCtx();
      const applyResult = await taskTool.apply(ctx2b.ctx);
      check(applyResult === undefined && ctx2b.tools.has('evolve_task') && ctx2b.sections.length === 1, 'task-tool apply 后工具与任务卡提示均保持注册（effect 不立即销毁）');
      const section = ctx2b.sections[0];
      const sectionText = section && typeof section.text === 'function' ? section.text(exec) : '';
      check(sectionText.includes('[EVOLVE 任务卡]') && sectionText.includes('任务卡已完成'), '任务卡系统提示包含当前任务完成状态');
      ctx2b.disposeAll();
      check(!ctx2b.tools.has('evolve_task') && ctx2b.sections.length === 0, 'task-tool apply 的 effect disposer 卸载工具与提示');
    } catch (error) {
      fail(`evolve_task 回归异常：${error instanceof Error ? error.stack ?? error.message : String(error)}`, '检查 lib/task-tool.mjs');
    } finally {
      if (oldRoot === undefined) delete process.env.EVOLVE_ROOT; else process.env.EVOLVE_ROOT = oldRoot;
    }

    // ── 3. evolve_sleep ──────────────────────────────────────────────────
    try {
      const deepSleep = await import('../lib/deep-sleep.mjs');
      const store = { current: null, calls: [] };
      const next = () => (store.current ? { ...store.current, revision: (store.current.revision ?? 0) + 1 } : null);
      const goals = {
        get() { return store.current; },
        create(agent, input) {
          store.calls.push(['create', input]);
          store.current = { id: 'g1', revision: 1, objective: input.objective, phase: 'active', activation: 'armed', roundsStarted: 0, maxGoalRounds: input.maxGoalRounds ?? 0 };
          return store.current;
        },
        edit(agent, ref, patch) {
          store.calls.push(['edit', patch]);
          store.current = { ...store.current, ...patch, revision: store.current.revision + 1 };
          return store.current;
        },
        resume(agent, ref) {
          store.calls.push(['resume']);
          store.current = { ...store.current, phase: 'active', activation: 'armed', revision: store.current.revision + 1 };
          return store.current;
        },
        pause() {
          store.calls.push(['pause']);
          store.current = { ...store.current, phase: 'paused', activation: 'disarmed', revision: store.current.revision + 1 };
          return store.current;
        },
        complete() {
          store.calls.push(['complete']);
          store.current = { ...store.current, phase: 'complete', activation: 'disarmed', revision: store.current.revision + 1 };
          return store.current;
        },
      };
      const ctx3 = makeCtx({ goals });
      const disposer = await deepSleep.registerSleepTool(ctx3.ctx);
      const tool = ctx3.tools.get('evolve_sleep');
      check(tool && tool.__validated === true && tool.output.schema.type === 'json', 'evolve_sleep 用 type:json 通过宿主风格 output schema 校验');
      if (tool) {
        const agent = { id: 'goal-agent' };
        const empty = await tool.execute({ action: 'status' }, { agent });
        check(empty?.ok === true && empty.goal == null, 'evolve_sleep status 初始无 goal');
        const missing = await tool.execute({ action: 'start' }, { agent });
        check(missing?.ok === false && String(missing.error).includes('objective'), 'evolve_sleep start 缺 objective 被拒');
        const started = await tool.execute({ action: 'start', objective: '目标 G', max_rounds: 3 }, { agent });
        check(started?.ok === true && started.created === true && started.goal.phase === 'active' && started.activation === 'armed' && started.goal.maxGoalRounds === 3, 'evolve_sleep start 创建 active+armed goal');
        const resumed = await tool.execute({ action: 'start', objective: '目标 G', max_rounds: 5 }, { agent });
        check(resumed?.ok === true && resumed.resumed === true && store.calls.some(call => call[0] === 'edit' && call[1].maxGoalRounds === 5), 'evolve_sleep start 对已有 goal 复用并更新目标/轮次');
        const paused = await tool.execute({ action: 'pause' }, { agent });
        check(paused?.ok === true && paused.goal.phase === 'paused' && paused.activation === 'disarmed', 'evolve_sleep pause 生效');
        const resumedAgain = await tool.execute({ action: 'resume' }, { agent });
        check(resumedAgain?.ok === true && resumedAgain.goal.phase === 'active' && resumedAgain.activation === 'armed', 'evolve_sleep resume 恢复 armed');
        const done = await tool.execute({ action: 'complete' }, { agent });
        check(done?.ok === true && done.goal.phase === 'complete', 'evolve_sleep complete 完成 goal');
        await disposer();
      }
      const ctx3b = makeCtx({ goals });
      const applyResult = await deepSleep.apply(ctx3b.ctx);
      check(applyResult === undefined && ctx3b.tools.has('evolve_sleep'), 'sleep-tool apply 不返回 fiber 且工具保持注册');
      ctx3b.disposeAll();
      check(!ctx3b.tools.has('evolve_sleep'), 'sleep-tool effect disposer 卸载工具');
    } catch (error) {
      fail(`evolve_sleep 回归异常：${error instanceof Error ? error.stack ?? error.message : String(error)}`, '检查 lib/deep-sleep.mjs');
    }

    // ── 4. 无鉴权 HTTP 路由 ─────────────────────────────────────────────
    try {
      const routes = await import('../lib/routes.mjs');
      const registered = new Map();
      const server = {
        register(route) { registered.set(route.path, route); return () => { registered.delete(route.path); removed.push(route.path); }; },
      };
      const removed = [];
      const effectCalls = [];
      const injectCallbacks = [];
      const ctxLate = {
        get() { return undefined; },
        inject(services, callback) { injectCallbacks.push({ services, callback }); },
      };
      const handle = routes.installRoutes(ctxLate, { status: () => ({ ok: true, probe: 1 }), tasks: () => [] });
      check(handle.installed === false && injectCallbacks.length === 1 && injectCallbacks[0].services.join(',') === 'webServer', 'webServer 未就绪时注册 inject 回调等待 webServer');
      const child = {
        webServer: server,
        effect(callback, label) { const dispose = callback(); effectCalls.push({ label, dispose }); return dispose; },
      };
      injectCallbacks[0].callback(child);
      const expectedPaths = [
        '/status', '/diagnostics', '/first-run', '/task/view', '/task/check',
        '/task/control', '/project/cards', '/cards/received',
      ].map(path => '/evolve-ptc' + path);
      const complete = map => map.size === expectedPaths.length && expectedPaths.every(path => map.has(path));
      check(handle.installed === true && complete(registered), 'webServer 就绪后注册全部预期路由且 effect 立即回调不会把路由当场注销');
      const routeList = [...registered.values()];
      check(routeList.every(route => route.kind === 'exact' && route.auth === 'anonymous' && typeof route.handler === 'function'), '每条路由都显式 auth:anonymous 且 handler 可用');
      const makeRes = () => {
        const res = { statusCode: 0, headers: {}, chunks: [], headersSent: false, ended: false };
        res.writeHead = (status, headers = {}) => { res.statusCode = status; Object.assign(res.headers, headers); res.headersSent = true; res.__head = true; return res; };
        res.setHeader = (name, value) => { res.headers[name.toLowerCase()] = value; };
        res.end = chunk => { if (chunk !== undefined) res.chunks.push(Buffer.from(String(chunk))); res.ended = true; };
        res.getHeader = name => res.headers[String(name).toLowerCase()];
        res.body = () => Buffer.concat(res.chunks).toString('utf8');
        return res;
      };
      const statusRoute = registered.get(routes.ROUTES.status);
      const res = makeRes();
      await statusRoute.handler({ method: 'GET', url: routes.ROUTES.status, socket: { remoteAddress: '::1' }, headers: { host: 'localhost' } }, res);
      const body = JSON.parse(res.body());
      check(res.statusCode === 200 && res.headers['access-control-allow-origin'] === undefined && body.ok === true && body.probe === 1 && body.auth === 'none' && Array.isArray(body.tasks), 'GET /evolve-ptc/status 返回 200 无跨域授权 + 状态 JSON');
      const preflight = makeRes();
      await statusRoute.handler({ method: 'OPTIONS', url: routes.ROUTES.status, socket: { remoteAddress: '::1' }, headers: { host: 'localhost' } }, preflight);
      check(preflight.statusCode === 204 && preflight.headers['access-control-allow-origin'] === undefined, 'OPTIONS 预检返回 204 无跨域授权');
      const viewRoute = registered.get(routes.ROUTES.task);
      const missing = makeRes();
      await viewRoute.handler({ method: 'GET', url: routes.ROUTES.task, socket: { remoteAddress: '::1' }, headers: { host: 'localhost' } }, missing);
      check(missing.statusCode === 400 && JSON.parse(missing.body()).error === 'sessionId is required', '无 sessionId 的 task/view 返回 400');
      handle.dispose();
      check(registered.size === 0 && effectCalls.length === 1 && typeof effectCalls[0].dispose === 'function', 'installRoutes.dispose 注销全部路由');
      const direct = new Map();
      const ctxDirect = { get(name) { return name === 'webServer' ? { register(route) { direct.set(route.path, route); return () => direct.delete(route.path); } } : undefined; } };
      const directHandle = routes.installRoutes(ctxDirect, {});
      check(directHandle.installed === true && complete(direct), 'webServer 已就绪时同步注册全部预期匿名路由');
      directHandle.dispose();
      check(direct.size === 0, '同步注册的 dispose 注销全部路由');
    } catch (error) {
      fail(`HTTP 路由回归异常：${error instanceof Error ? error.stack ?? error.message : String(error)}`, '检查 lib/routes.mjs');
    }

    // ── 5. 执行环境与执行器/工具包装 ────────────────────────────────────
    try {
      const env = await import('../lib/environment.mjs');
      check(env.resolveEnvironment('auto', 'win32') === 'powershell' && env.resolveEnvironment('auto', 'darwin') === 'zsh' && env.resolveEnvironment('auto', 'linux') === 'bash', 'auto 环境按平台解析为 powershell/zsh/bash');
      check(env.availableEnvironments('win32').join(',') === 'auto,wsl,powershell,bash' && env.availableEnvironments('linux').join(',') === 'auto,zsh,bash', '可用环境按平台列出');
      let rejectedUnknown = false; try { env.resolveEnvironment('tcsh', 'linux'); } catch { rejectedUnknown = true; }
      let rejectedPlatform = false; try { env.resolveEnvironment('zsh', 'win32'); } catch { rejectedPlatform = true; }
      check(rejectedUnknown && rejectedPlatform, '未知环境与平台不可用环境被拒绝');
      let rejectedDash = false; try { env.normalizeDistribution('-bad'); } catch { rejectedDash = true; }
      check(rejectedDash && env.normalizeDistribution(' Ubuntu ') === 'Ubuntu', 'wslDistribution 拒绝 - 开头并裁剪空白');
      check(JSON.stringify(env.shellArgv('wsl', { command: 'echo hi', workdir: '/work' }, 'Ubuntu', 'win32')) === JSON.stringify(['wsl.exe', '--distribution', 'Ubuntu', '--cd', '/work', '--exec', 'bash', '-lc', 'echo hi']), 'WSL argv 带 --distribution/--cd/--exec');
      check(JSON.stringify(env.shellArgv('zsh', { command: 'pwd' }, '', 'darwin')) === JSON.stringify(['/bin/zsh', '-lc', 'pwd']) && JSON.stringify(env.shellArgv('bash', { command: 'pwd' }, '', 'linux')) === JSON.stringify(['bash', '-c', 'pwd']), 'zsh/bash argv 使用正确参数');
      let blocked = false; try { env.assertExecutionPolicy('wsl', { mode: 'workspace-write' }, 'win32'); } catch { blocked = true; }
      let allowed = true; try { env.assertExecutionPolicy('wsl', { mode: 'danger-full-access' }, 'win32'); } catch { allowed = false; }
      check(blocked && allowed, 'WSL 只允许 danger-full-access，拒绝其它沙箱模式');
      const mapped = env.environmentText('wsl', 'Ubuntu', 'win32');
      check(mapped.includes('WSL（Ubuntu）') && mapped.includes('--cd'), 'environmentText 说明 WSL 发行版与 --cd');
    } catch (error) {
      fail(`执行环境回归异常：${error instanceof Error ? error.stack ?? error.message : String(error)}`, '检查 lib/environment.mjs');
    }

    // ── 6. mapped-shell / executor / wrap-tool ───────────────────────────
    try {
      const mappedShell = await import('../lib/mapped-shell.mjs');
      class Base {
        constructor() { this.argvCalls = []; }
        static decorateResult(handle, fn) { return fn(handle); }
        async execute() { return { base: true }; }
        async executeArgv(spec, argv) { this.argvCalls.push({ spec, argv }); return { argv, workdir: spec.workdir }; }
      }
      check(mappedShell.extensible(Base) === true && mappedShell.extensible(class {}) === false, 'extensible 只接受带 decorateResult/executeArgv 的执行器基类');
      const dialect = process.platform === 'win32' ? 'wsl' : 'zsh';
      const binary = process.platform === 'win32' ? 'wsl.exe' : process.platform === 'darwin' ? '/bin/zsh' : 'zsh';
      const Mapped = mappedShell.mappedExecutor(Base, dialect, 'Ubuntu', '');
      const instance = new Mapped();
      const out = await instance.execute({ command: 'uname -a', workdir: '/w', sandboxPolicy: { mode: 'danger-full-access' } });
      check(out.sandbox?.mode === 'danger-full-access' && out.sandbox?.denied === false && instance.argvCalls[0].argv[0] === binary && instance.argvCalls[0].argv.includes('uname -a'), 'mappedExecutor 在 danger-full-access 下用 WSL/Zsh argv 执行并保留结果');
      let rejectedRestricted = false; try { await instance.execute({ command: 'x', sandboxPolicy: { mode: 'workspace-write' } }); } catch (error) { rejectedRestricted = String(error.message).includes('danger-full-access'); }
      check(rejectedRestricted, 'mappedExecutor 在 WSL/Zsh 上显式拒绝非 danger-full-access 策略');

      const baseDir = join(project, 'node_modules', '@deepseek-ai', 'fake-bash-base');
      mkdirSync(baseDir, { recursive: true });
      writeFileSync(join(baseDir, 'package.json'), JSON.stringify({ name: '@deepseek-ai/fake-bash-base', version: '0.0.0', type: 'module', main: 'index.mjs', exports: './index.mjs' }), 'utf8');
      writeFileSync(join(baseDir, 'index.mjs'), [
        'export class Base {',
        '  constructor(ctx, options) { this.ctx = ctx; this.options = options; }',
        '  static decorateResult(handle, fn) { return fn(handle); }',
        '  async execute() { return { base: true }; }',
        '  async executeArgv(spec, argv) { return { argv, workdir: spec.workdir }; }',
        '}',
        'export default Base;',
      ].join('\n'), 'utf8');
      const executor = await import('../lib/executor.mjs');
      let capturedPlugin = null;
      let capturedOptions = null;
      const ctxExec = {
        baseUrl: project,
        logger: { warn() {}, info() {} },
        plugin(plugin, options) { capturedPlugin = plugin; capturedOptions = options; return { disposed: false, dispose() {} }; },
      };
      const execResult = await executor.apply(ctxExec, { base: '@deepseek-ai/fake-bash-base', environment: dialect, wslDistribution: 'Ubuntu', options: { timeoutMs: 1234 } });
      check(execResult === undefined && typeof capturedPlugin === 'function' && capturedOptions?.timeoutMs === 1234, 'executor apply 启动 mapped executor 且不返回 fiber');
      const execInstance = new capturedPlugin({ sandbox: { confine: async () => ({}) } }, capturedOptions);
      const execOut = await execInstance.execute({ command: 'echo x', workdir: '/w', sandboxPolicy: { mode: 'danger-full-access' } });
      check(execOut.argv?.[0] === binary && execOut.argv?.at(-1) === 'echo x' && execOut.sandbox?.mode === 'danger-full-access', 'executor 安装的执行器按 WSL/Zsh 环境改写 argv');
      let missingBase = false; try { await executor.apply(ctxExec, {}); } catch (error) { missingBase = String(error.message).includes('base'); }
      check(missingBase, 'executor apply 缺少 base 时明确报错');

      const upstreamDir = join(project, 'node_modules', '@deepseek-ai', 'fake-shell-tool');
      mkdirSync(upstreamDir, { recursive: true });
      writeFileSync(join(upstreamDir, 'package.json'), JSON.stringify({ name: '@deepseek-ai/fake-shell-tool', version: '0.0.0', type: 'module', main: 'index.mjs', exports: './index.mjs' }), 'utf8');
      writeFileSync(join(upstreamDir, 'index.mjs'), [
        'export const name = "fake-shell-tool";',
        'export const inject = [];',
        'export async function apply(ctx, options) {',
        '  const offTool = ctx.tools.register({ name: "bash", description: "Run bash commands", parameters: { command: { type: "string", description: "cmd" } }, execute: async () => ({ ok: true }) });',
        '  const offSection = ctx.systemPrompt && typeof ctx.systemPrompt.section === "function" ? ctx.systemPrompt.section({ name: "tool:bash", order: 5, text: "bash prompt text" }) : null;',
        '  return () => { try { offTool?.(); } catch {} try { offSection?.(); } catch {} };',
        '}',
      ].join('\n'), 'utf8');
      const wrap = await import('../lib/wrap-tool.mjs');
      const ctxWrap = makeCtx();
      const wrapResult = await wrap.apply(ctxWrap.ctx, { upstream: '@deepseek-ai/fake-shell-tool', dialect: 'zsh', options: {} });
      check(wrapResult === undefined && ctxWrap.tools.has('zsh') && ctxWrap.sections.length === 1, 'wrap-tool apply 不返回 fiber；zsh 方言把 bash 工具改名为 zsh 并保持注册');
      const zshTool = ctxWrap.tools.get('zsh');
      const zshSection = ctxWrap.sections[0];
      check(zshTool?.description === 'Run zsh commands' && zshSection?.name === 'tool:zsh' && zshSection?.text === 'zsh prompt text', 'wrap-tool zsh 方言替换工具名、描述与系统提示段');
      let missingUpstream = false; try { await wrap.apply(ctxWrap.ctx, {}); } catch (error) { missingUpstream = String(error.message).includes('upstream'); }
      check(missingUpstream, 'wrap-tool apply 缺少 upstream 时明确报错');
      ctxWrap.disposeAll();
      check(ctxWrap.tools.size === 0 && ctxWrap.sections.length === 0, 'wrap-tool effect disposer 卸载工具与提示');
    } catch (error) {
      fail(`执行器/包装工具回归异常：${error instanceof Error ? error.stack ?? error.message : String(error)}`, '检查 lib/mapped-shell.mjs / lib/executor.mjs / lib/wrap-tool.mjs');
    }
  } finally {
    try { rmSync(tmp, { recursive: true, force: true }); } catch {}
  }
  return { failures, notes };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').pop())) {
  const result = await runFeaturesRegression();
  for (const item of result.failures) console.log(`  ✘ ${item.message}${item.fix ? `（${item.fix}）` : ''}`);
  for (const item of result.notes) console.log(`  ✔ ${item}`);
  console.log(`0.4.0 功能回归：${result.notes.length} 项通过，${result.failures.length} 项失败`);
  process.exit(result.failures.length === 0 ? 0 : 1);
}
