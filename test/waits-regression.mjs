/**
 * 等待包装层的回归用例（纯函数，不启动 DSH）。
 * 直接运行：node test/waits-regression.mjs
 * 被 scripts/check.mjs import 时导出 { pass, fail, failures }。
 */
import {
  COMMAND_TOOLS,
  WRAPPED_TOOLS,
  scanLongPause,
  scanLongTimer,
  inspectCall,
  guardDecision,
  createWaitRegistry,
  applyPatch,
  waitResult,
  limitFailure,
} from '../lib/waits.mjs';
import { programPauseSeconds } from '../lib/pause-lint.mjs';

const config = {
  foregroundSeconds: 30,
  maxPauseSeconds: 5,
  askTimeoutSeconds: 30,
  abortOnUserInput: true,
};

const cases = [];
const check = (name, fn) => cases.push({ name, fn });

check('scanLongPause: sleep 30 命中', () => scanLongPause('make && sleep 30 && make', 5).found === true);
check('scanLongPause: sleep 2m 命中', () => scanLongPause('sleep 2m', 5).found === true);
check('scanLongPause: sleep 3 放行', () => scanLongPause('sleep 3', 5).found === false);
check('scanLongPause: Start-Sleep -Seconds 30 命中', () => scanLongPause('Start-Sleep -Seconds 30', 5).found === true);
check('scanLongPause: Start-Sleep -Milliseconds 9000 命中', () => scanLongPause('Start-Sleep -Milliseconds 9000', 5).found === true);
check('scanLongPause: 普通命令放行', () => scanLongPause('Get-ChildItem -Recurse | Select-Object Name', 5).found === false);
check('scanLongPause: timeout /t 30 命中', () => scanLongPause('timeout /t 30', 5).found === true);

check('scanLongTimer: setTimeout 30000 命中', () => scanLongTimer('await new Promise(r => setTimeout(r, 30000))', 5).found === true);
check('scanLongTimer: 60_000 命中', () => scanLongTimer('setTimeout(tick, 60_000)', 5).found === true);
check('scanLongTimer: setTimeout 1000 放行', () => scanLongTimer('setTimeout(tick, 1000)', 5).found === false);
check('scanLongTimer: time.sleep(30) 命中', () => scanLongTimer('time.sleep(30)', 5).found === true);
check('scanLongTimer: Bun.sleep(9000) 命中', () => scanLongTimer('await Bun.sleep(9000)', 5).found === true);
check('scanLongTimer: 普通程序放行', () => scanLongTimer('const x = await tools.read({ path: "a.txt" }); return x;', 5).found === false);

check('inspectCall: 命令无 timeoutMs 时被夹到 30000', () => inspectCall('bash', { command: 'npm run build' }, config).patch?.timeoutMs === 30000);
check('inspectCall: 命令超长 timeoutMs 被夹到 30000', () => inspectCall('bash', { command: 'npm run build', timeoutMs: 600000 }, config).patch?.timeoutMs === 30000);
check('inspectCall: 合规 timeoutMs 不改', () => Object.keys(inspectCall('bash', { command: 'ls', timeoutMs: 1000 }, config).patch ?? {}).length === 0);
check('inspectCall: 显式后台放行', () => {
  const r = inspectCall('bash', { command: 'sleep 300', run_in_background: true }, config);
  return !r.deny && Object.keys(r.patch ?? {}).length === 0;
});
check('inspectCall: 前台长暂停被拒', () => Boolean(inspectCall('bash', { command: 'sleep 30; echo done' }, config).deny));
check('inspectCall: pwsh 同样被包装', () => inspectCall('pwsh', { command: 'Get-Process' }, config).patch?.timeoutMs === 30000);
check('inspectCall: job_output 超长等待被夹', () => inspectCall('job_output', { job_id: 'j-1', wait: true, timeout_ms: 600000 }, config).patch?.timeout_ms === 30000);
check('inspectCall: job_output 无 timeout_ms 补默认', () => inspectCall('job_output', { job_id: 'j-1', wait: true }, config).patch?.timeout_ms === 30000);
check('inspectCall: 提问 -1 无限等待被拒', () => Boolean(inspectCall('ask_user_question', { questions: [], timeout: -1 }, config).deny));
check('inspectCall: 提问超长等待被夹到 30s', () => inspectCall('ask_user_question', { questions: [], timeout: 999 }, config).patch?.timeout === 30);
check('inspectCall: run_code 长定时器被拒', () => Boolean(inspectCall('run_code', { code: 'await new Promise(r => setTimeout(r, 60000))' }, config).deny));
check('inspectCall: 无关工具不动', () => Object.keys(inspectCall('read', { path: 'a.txt' }, config).patch ?? {}).length === 0);

check('guardDecision: 冻结参数也能兜住超长 timeoutMs', () => typeof guardDecision('bash', Object.freeze({ command: 'x', timeoutMs: 600000 }), config) === 'string');
check('guardDecision: 夹取后放行', () => guardDecision('bash', { command: 'x', timeoutMs: 30000 }, config) === undefined);
check('guardDecision: 无限提问被拒', () => typeof guardDecision('ask_user_question', { questions: [], timeout: -1 }, config) === 'string');
check('guardDecision: 长定时器被拒', () => typeof guardDecision('run_code', { code: 'setTimeout(f, 30000)' }, config) === 'string');

check('applyPatch: 可写对象成功', () => {
  const args = { timeoutMs: 999 };
  return applyPatch(args, { timeoutMs: 30 }) === true && args.timeoutMs === 30;
});
check('applyPatch: 冻结对象返回 false', () => applyPatch(Object.freeze({ timeoutMs: 999 }), { timeoutMs: 30 }) === false);

check('createWaitRegistry: 登记/释放/计数', () => {
  const registry = createWaitRegistry();
  let aborted = 0;
  const c1 = { abort: () => { aborted += 1; } };
  const c2 = { abort: () => { aborted += 1; } };
  const release = registry.add('s1', c1, {});
  registry.add('s1', c2, {});
  registry.add('s2', { abort: () => {} }, {});
  const before = registry.total();
  const released = registry.release('s1', 'user_input');
  release();
  return before === 3 && released === 2 && aborted === 2 && registry.total() === 1;
});

check('waitResult: 结果形状合法', () => {
  const r = waitResult('用户插入了消息', { reason: 'user_input' });
  return r.isError === false && r.value.pending === true && r.content[0].type === 'text';
});

check('工具集合: 覆盖官方命令/job/提问/run_code', () => (
  COMMAND_TOOLS.has('bash') && COMMAND_TOOLS.has('pwsh')
  && WRAPPED_TOOLS.has('job_output') && WRAPPED_TOOLS.has('ask_user_question') && WRAPPED_TOOLS.has('run_code')
));

// 借鉴 dsh-deep-ptc-mode 的 sleep-lint：只认真正的前台等待。
check('静态检查: 字符串里的 sleep 不误报', () => scanLongPause('echo "sleep 30"', 5).found === false);
check('静态检查: 注释里的 sleep 不误报', () => scanLongPause('# sleep 30\necho ok', 5).found === false);
check('静态检查: 后台 sleep 不算前台暂停', () => scanLongPause('sleep 30 & echo done', 5).found === false);
check('静态检查: Start-Job 块里的 sleep 不算前台', () => scanLongPause('Start-Job { Start-Sleep 60 }', 5).found === false);
check('静态检查: sleep 2m 30s 累加为 150s', () => scanLongPause('sleep 2m 30s', 5).seconds === 150);
check('静态检查: sleep infinity 视为无限', () => scanLongPause('sleep infinity', 5).seconds === Infinity);
check('静态检查: timeout /t -1 视为无限', () => scanLongPause('timeout /t -1', 5).seconds === Infinity);
check('静态检查: 嵌套 bash -c 里的 sleep 命中', () => scanLongPause('bash -c "sleep 30"', 5).found === true);
check('静态检查: 嵌套 pwsh -Command 里的 Start-Sleep 命中', () => scanLongPause('pwsh -Command "Start-Sleep -Seconds 30"', 5).found === true);
check('静态检查: 普通 PowerShell 命令不误报', () => scanLongPause('Get-ChildItem -Recurse | Select-Object Name', 5).found === false);
check('程序检查: 注释里的 setTimeout 不误报', () => scanLongTimer('// setTimeout(f, 60000)\nreturn 1;', 5).found === false);
check('程序检查: 字符串里的 setTimeout 不误报', () => scanLongTimer('const s = "setTimeout(f, 60000)"; return s;', 5).found === false);
check('程序检查: 常量别名 setTimeout 命中', () => scanLongTimer('const DELAY = 60000; setTimeout(f, DELAY);', 5).found === true);
check('程序检查: setInterval 命中', () => scanLongTimer('setInterval(f, 60000);', 5).found === true);
check('程序检查: Atomics.wait 命中', () => scanLongTimer('Atomics.wait(arr, 0, 0, 60000);', 5).found === true);
check('程序检查: 缺少 timeout 的 Atomics.wait 视为无限', () => scanLongTimer('Atomics.wait(arr, 0, 0);', 5).seconds === Infinity);
check('程序检查: watchdog 定时器不误报', () => scanLongTimer('new Promise((_, reject) => setTimeout(reject, 60000));', 5).found === false);
check('程序检查: Python asyncio.sleep 命中', () => scanLongTimer('import asyncio\nawait asyncio.sleep(30)', 5).found === true);
check('程序检查: 跨行模板字符串里的 setTimeout 不误报', () => scanLongTimer('const s = `\n示例：setTimeout(r, 20000)\n`;\nreturn s;', 5).found === false);
check('程序检查: 未闭合模板字符串不抛异常', () => scanLongTimer('const s = `unterminated setTimeout(f, 60000)', 5).found === false);
check('程序检查: 模板插值里的真定时器仍命中', () => scanLongTimer('const s = `x ${await new Promise(r => setTimeout(r, 60000))} y`;', 5).found === true);
check('程序检查: 跨行模板结束后紧跟的真定时器仍命中', () => scanLongTimer('const t = `\n长文本\n`;\nsetTimeout(f, 60000);', 5).found === true);
check('程序检查: 转义反引号不打断屏蔽', () => scanLongTimer('const s = `a\\`b setTimeout(f, 60000)`;', 5).found === false);

check('提问: timeout=0 也被拒绝', () => Boolean(inspectCall('ask_user_question', { questions: [], timeout: 0 }, config).deny));
check('提问: timeout=-5 也被 guard 拒绝', () => typeof guardDecision('ask_user_question', { questions: [], timeout: -5 }, config) === 'string');
check('未读用户消息: 拒绝再次 job_output 等待', () => typeof guardDecision('job_output', { job_id: 'j1', wait: true }, config, { pendingUserInput: true }) === 'string');
check('未读用户消息: 无未读消息时放行', () => guardDecision('job_output', { job_id: 'j1', wait: true }, config, { pendingUserInput: false }) === undefined);
check('轮询上限: 超过 maxPollsPerProgram 被拒绝', () => typeof guardDecision('job_output', { job_id: 'j1', wait: true }, config, { rootCallId: 'root', callId: 'child', countPoll: () => 4 }) === 'string');
check('轮询上限: 未超限放行', () => guardDecision('job_output', { job_id: 'j1', wait: true }, config, { rootCallId: 'root', callId: 'child', countPoll: () => 2 }) === undefined);

check('shell 方言: pwsh 多行块注释里的暂停不误报', () => scanLongPause('<#\nStart-Sleep 60\n#>', 5, 'powershell').found === false);
check('shell 方言: pwsh 的 Start-Job 块内暂停不算前台', () => scanLongPause('Start-Job {\n  Start-Sleep 60\n}', 5, 'powershell').found === false);
check('shell 方言: pwsh 真正的前台暂停仍命中', () => scanLongPause('Write-Output a\nStart-Sleep 10', 5, 'powershell').found === true);
check('shell 方言: bash 的 sleep 仍命中', () => scanLongPause('sleep 10', 5, 'posix').found === true);
check('shell 方言: 未指定方言时按两种解释取较大值', () => scanLongPause('sleep 10', 5).found === true);
check('inspectCall: pwsh 块注释不再误拒', () => !inspectCall('pwsh', { command: '<#\nStart-Sleep 60\n#>' }, config).deny);
check('inspectCall: pwsh Start-Job 块不再误拒', () => !inspectCall('pwsh', { command: 'Start-Job {\n  Start-Sleep 60\n}' }, config).deny);
check('程序语言: TS 模板里写成示例的 Python sleep 不误报', () => scanLongTimer('const doc = `\n' + 'time.sl' + 'eep(60)' + '\n`;', 5).found === false);
check('程序语言: Python 三引号里写成示例的 TS 定时器不误报', () => scanLongTimer('doc = """\n' + 'set' + 'Timeout(cb, 60000)' + '\n"""', 5).found === false);
check('程序语言: 正则字面量里的反引号不再吞掉同行定时器', () => scanLongTimer('const re = /`/; ' + 'set' + 'Timeout(f, 60000)' + ';', 5).found === true);
check('程序语言: 单语言模式按指定方言扫描', () => programPauseSeconds('const doc = `\n' + 'time.sl' + 'eep(60)' + '\n`;', 'typescript') === 0);
check('程序语言: 单语言模式仍识别真定时器', () => programPauseSeconds('await new Promise(r => ' + 'set' + 'Timeout(r, 9000))', 'typescript') === 9);
check('job_output: camelCase timeoutMs 被拒绝（不再静默变成无限等待）', () => Boolean(inspectCall('job_output', { job_id: 'j-1', wait: true, timeoutMs: 200 }, config).deny));
check('job_output: guard 也拒绝 camelCase timeout', () => typeof guardDecision('job_output', { job_id: 'j1', wait: true, timeout: 200 }, config) === 'string');
check('结果形状: limitFailure 是 isError 且不带 value', () => { const r = limitFailure('x'); return r.isError === true && r.value === undefined && r.content?.[0]?.text === 'x'; });
check('结果形状: waitResult 只带 pending/callId/message', () => { const v = waitResult('m', { callId: 'c1' }).value; return JSON.stringify(Object.keys(v).sort()) === JSON.stringify(['callId', 'message', 'pending']); });

// ── 2026-11-20 自检补：正则/撇号/别名不再吞掉真定时器，sleep 支持前导小数点 ──
const TIMER_NAME = 'set' + 'Timeout';
check('程序语言: 正则字面量里的撇号不再吞掉同行定时器', () => scanLongTimer('const re = /' + "'" + '/; await new Promise(r => ' + TIMER_NAME + '(r, 60000));', 5).found === true);
check('程序语言: JSX 文本里的撇号不再吞掉定时器', () => scanLongTimer('const x = <p>don' + "'" + 't</p>; ' + TIMER_NAME + '(f, 60000);', 5).found === true);
check('程序语言: 除法表达式不会被当成正则起点', () => scanLongTimer('const r = a / b; ' + TIMER_NAME + '(f, 60000);', 5).found === true);
check('程序语言: timers/promises 的 setTimeout 别名命中', () => scanLongTimer('import { ' + TIMER_NAME + ' as delay } from "node:timers/promises"; await delay(60000);', 5).found === true);
check('程序语言: timers/promises 命名空间调用命中', () => scanLongTimer('import tp from "node:timers/promises"; await tp.setTimeout(60000);', 5).found === true);
check('程序语言: 短别名调用不误报', () => scanLongTimer('import { ' + TIMER_NAME + ' as delay } from "node:timers/promises"; await delay(50);', 5).found === false);
check('程序语言: 未导入的 foo.setTimeout 不算定时器', () => scanLongTimer('await foo.' + TIMER_NAME + '(60000);', 5).found === false);
check('程序语言: 字符串里的定时器文本仍不误报（对照）', () => scanLongTimer('const s = "' + TIMER_NAME + '(f, 60000)";', 5).found === false);
check('静态检查: sleep .5 解析为 0.5 秒', () => scanLongPause('sleep .5', 0.1).seconds === 0.5);
check('静态检查: sleep 0.5 解析为 0.5 秒', () => scanLongPause('sleep 0.5', 0.1).seconds === 0.5);

// ── 0.3.1 遗留缺陷：BUG-1 正则字面量误报（右括号后）────────────────────
// 用例里的定时器文本一律拼接，避免运行中的 guard 把本文件正文判成长定时器。
const CALL = 'set' + 'Timeout';
check('BUG-1: if (ok) 后的正则字面量不算代码', () => programPauseSeconds(`if (ok) /${CALL}(x, 60000)/.test(s);`) === 0);
check('BUG-1: while (x) 后的正则字面量不算代码', () => programPauseSeconds(`while (x) /${CALL}(f, 60000)/.test(s);`) === 0);
check('BUG-1: 右括号是除法时同行真定时器仍命中', () => programPauseSeconds(`const v = f(a) / 2; await new Promise(r => ${CALL}(r, 60000));`) === 60);
check('BUG-1: 既有正则前缀判定不受影响', () => programPauseSeconds(`const list = [/${CALL}(x, 60000)/];`) === 0);

// ── BUG-2 紧凑时长 ────────────────────────────────────────────────────────
check('BUG-2: sleep 2m30s = 150 秒', () => scanLongPause('sleep 2m30s', 5, 'posix').seconds === 150);
check('BUG-2: sleep 1h30m = 5400 秒', () => scanLongPause('sleep 1h30m', 5, 'posix').seconds === 5400);
check('BUG-2: sleep 1.5s 放行', () => scanLongPause('sleep 1.5s', 5, 'posix').found === false);
check('BUG-2: sleep 5 放行 / sleep 6 拒绝', () => scanLongPause('sleep 5', 5, 'posix').found === false && scanLongPause('sleep 6', 5, 'posix').found === true);
check('BUG-2: 多段与原多参数累加一致', () => scanLongPause('sleep 2m 30s', 5, 'posix').seconds === 150);

// ── BUG-3 PowerShell timespan ────────────────────────────────────────────
check('BUG-3: Start-Sleep 1:30 = 90 秒', () => scanLongPause('Start-Sleep 1:30', 5, 'powershell').seconds === 90);
check('BUG-3: Start-Sleep 00:01:30 = 90 秒', () => scanLongPause('Start-Sleep 00:01:30', 5, 'powershell').seconds === 90);
check('BUG-3: -Duration 0:00:04 = 4 秒放行', () => scanLongPause('Start-Sleep -Duration 0:00:04', 5, 'powershell').found === false);
check('BUG-3: -Seconds 90 仍命中', () => scanLongPause('Start-Sleep -Seconds 90', 5, 'powershell').seconds === 90);

// ── BUG-4 Wait-Job / ForEach-Object ──────────────────────────────────────
check('BUG-4: Start-Job 块被 Wait-Job 拉回前台时命中', () => scanLongPause('Start-Job { Start-Sleep 60 } | Wait-Job', 5, 'powershell').seconds === 60);
check('BUG-4: ForEach-Object 内联块的暂停命中', () => scanLongPause('1..3 | ForEach-Object { Start-Sleep 20 }', 5, 'powershell').seconds === 20);
check('BUG-4: 无 Wait-Job 的 Start-Job 块仍放行', () => scanLongPause('Start-Job { Start-Sleep 60 }', 5, 'powershell').found === false);
check('BUG-4: 普通 ForEach-Object 块不误报', () => scanLongPause('Get-ChildItem | ForEach-Object { $_.Name }', 5, 'powershell').found === false);

// ── BUG-5 阻塞式子进程序 ─────────────────────────────────────────────────
check('BUG-5: execSync("sleep 60") 命中', () => programPauseSeconds('const { execSync } = require("node:child_process");\nexecSync("sleep 60");') === 60);
check('BUG-5: os.system("sleep 60") 命中', () => programPauseSeconds('import os\nos.system("sleep 60")\n') === 60);
check('BUG-5: subprocess.run(["sleep","60"]) 命中', () => programPauseSeconds('import subprocess\nsubprocess.run(["sleep", "60"])') === 60);
check('BUG-5: execSync("ls") 放行', () => programPauseSeconds('execSync("ls");') === 0);

// ── BUG-7 Atomics.wait 字符串实参 ───────────────────────────────────────
check('BUG-7: Atomics.wait 字符串第 4 参命中', () => programPauseSeconds("Atomics.wait(a, 0, 0, '60000');") === 60);
check('BUG-7: Atomics.wait 数字第 4 参仍命中', () => programPauseSeconds('Atomics.wait(a, 0, 0, 50);') === 0.05);
check('BUG-7: 三参 Atomics.wait 视为无限', () => programPauseSeconds('Atomics.wait(a, 0, 0);') === Infinity);

// ── BUG-8 长源码截断 ────────────────────────────────────────────────────
check('BUG-8: 21000 字符之后的定时器仍命中', () => programPauseSeconds('const pad = "' + 'x'.repeat(21000) + '";\n' + CALL + '(f, 60000);') === 60);
check('BUG-8: 100KB 正常程序放行且耗时 < 100ms', () => {
  const code = 'const pad = "' + 'x'.repeat(100000) + '";\nreturn 1;';
  const started = Date.now();
  return programPauseSeconds(code) === 0 && Date.now() - started < 100;
});

// ── BUG-11 ping 计数等待 ────────────────────────────────────────────────
check('BUG-11: ping -n 60 命中', () => scanLongPause('ping -n 60 127.0.0.1', 5, 'powershell').found === true);
check('BUG-11: ping -c 60 命中', () => scanLongPause('ping -c 60 host', 5, 'posix').found === true);
check('BUG-11: ping -n 2 放行', () => scanLongPause('ping -n 2 host', 5, 'powershell').found === false);
check('BUG-11: 裸 ping 放行', () => scanLongPause('ping host', 5, 'posix').found === false);

// ── BUG-6 同步忙等 / 微任务饥饿（只做静态识别）──────────────────────────
check('BUG-6: 同步忙等命中', () => programPauseSeconds('const end = Date.now() + 60000;\nwhile (Date.now() < end) {}') > 5);
check('BUG-6: 微任务饥饿命中', () => programPauseSeconds('while (true) { await Promise.resolve(); }') > 5);
check('BUG-6: 普通 for 循环不误报', () => programPauseSeconds('for (let i=0;i<10;i++) {}') === 0);

export const waitsRegressionResult = (() => {
  const failures = [];
  let pass = 0;
  for (const item of cases) {
    try {
      if (item.fn() === true) pass += 1;
      else failures.push({ name: item.name, error: '断言为 false' });
    } catch (error) {
      failures.push({ name: item.name, error: error instanceof Error ? error.message : String(error) });
    }
  }
  return { pass, fail: failures.length, failures, total: cases.length };
})();

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').pop())) {
  const r = waitsRegressionResult;
  for (const f of r.failures) console.log(`  ✘ ${f.name}: ${f.error}`);
  console.log(`等待包装回归：${r.pass}/${r.total} 通过，${r.fail} 失败`);
  process.exit(r.fail === 0 ? 0 : 1);
}
