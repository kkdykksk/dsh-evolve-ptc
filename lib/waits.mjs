/**
 * 等待策略的纯函数层（lib/waits.mjs）。
 *
 * 这一层不碰宿主、不注册任何东西：给定「工具名 + 参数 + 配置」，返回
 *   { deny }  —— 同步拒绝理由（交给 tools.guard，绝不依赖注册顺序）
 *   { patch } —— 需要原地夹取的参数（交给 tools/pre-execute 尝试改写）
 * 因此它可以直接被自检/回归脚本 import 做正反例验证。
 *
 * 与宿主机制的对应关系（取自已安装 Harness 的源码与 API 目录）：
 * - bash / pwsh：参数 `timeoutMs`，行配置 `promoteOnTimeout` 让超时的前台命令
 *   继续作为后台 job 存活并返回 jobId；`run_in_background` 直接后台运行。
 * - job_output：`wait` + `timeout_ms`，行配置 `waitTimeoutMs` / `maxWaitTimeoutMs`。
 * - ask_user_question：`mode: timed` 提供限时提问，参数 `timeout`（秒），<=0 是无限等待。
 * - run_code：参数 `code`（PTC 程序正文），里面可能藏长定时器。
 *
 * 静态暂停检测交给 lib/pause-lint.mjs（借鉴 dsh-deep-ptc-mode 的 sleep-lint 思路：
 * 忽略字符串/注释/后台作业，识别嵌套 shell 与常量定时器）。
 *
 * 工具名与参数名一律保持官方原样：这里只做「拒绝」与「夹取」，不新增/改名工具。
 *
 * 关于「夹取」的现实约束（v0.3.1 自检结论）：宿主在 pre-execute 之前就 deepFreeze 了
 * exec.arguments（dsh-tools/src/pipeline.ts snapshotJsonValue + deepFreeze），并且契约
 * 明确禁止改写输入（contracts.ts「Input rewriting is excluded」）。所以 patch 永远写不进去，
 * 真正的兜底是 guardDecision 的同步拒绝；job_output / ask_user_question 的上限则由
 * lib/derive.mjs 写入的行配置（waitTimeoutMs / mode:timed）在宿主侧生效。
 */
import { shellPauseSeconds, programPauseSeconds } from './pause-lint.mjs';

export const COMMAND_TOOLS = new Set(['bash', 'pwsh', 'ops_bash']);
export const JOB_WAIT_TOOLS = new Set(['job_output']);
export const ASK_TOOLS = new Set(['ask_user_question']);
export const CODE_TOOLS = new Set(['run_code']);
/** 会被 tools/execute 挂 deadline 的等待类工具（命令工具不在此列：abort 会杀掉进程）。 */
export const WAIT_TOOLS = new Set(['job_output', 'ask_user_question', 'run_code']);
/** 所有被包装的官方工具，供状态面板与自检使用。 */
export const WRAPPED_TOOLS = new Set([...COMMAND_TOOLS, ...JOB_WAIT_TOOLS, ...ASK_TOOLS, ...CODE_TOOLS]);

/**
 * 每个命令工具该按哪种 shell 方言解析。
 * 按工具名钉死方言，而不是「两种都解析取较大值」：pwsh 的 <# 块注释 #> 与
 * Start-Job { … } 块在 posix 视角下会被当成前台命令（真实误报），反之内嵌的
 * bash -c 由 pause-lint 的嵌套解析自己切到 posix。
 */
const DIALECT_BY_TOOL = new Map([['pwsh', 'powershell'], ['powershell', 'powershell'], ['bash', 'posix'], ['ops_bash', 'posix']]);

export function dialectFor(tool) {
  return DIALECT_BY_TOOL.get(String(tool ?? '')) ?? 'auto';
}

const asObject = value => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
const num = value => {
  const raw = typeof value === 'string' ? Number(value.replaceAll('_', '')) : value;
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
};
const duration = seconds => (Number.isFinite(seconds) ? `${Math.round(seconds * 10) / 10}s` : '无限');
const millisecondsText = value => (Number.isFinite(value) ? `${value}ms` : '无限时长');

/**
 * 扫描命令字符串里的前台暂停（只认真正的前台 sleep，不认字符串/注释/后台作业）。
 * @returns {{found:boolean, seconds?:number, kind?:string}}
 */
export function scanLongPause(command, maxPauseSeconds = 5, dialect = 'auto') {
  const seconds = shellPauseSeconds(command, dialect);
  if (seconds > maxPauseSeconds) return { found: true, seconds, kind: 'foreground-pause' };
  return { found: false };
}

/**
 * 扫描 run_code 程序里的长定时器（先 mask 注释与字符串，支持常量别名与 Python）。
 * @returns {{found:boolean, milliseconds?:number, seconds?:number, kind?:string}}
 */
export function scanLongTimer(code, maxPauseSeconds = 5) {
  const seconds = programPauseSeconds(code);
  if (seconds > maxPauseSeconds) {
    return {
      found: true,
      seconds,
      milliseconds: Number.isFinite(seconds) ? Math.round(seconds * 1000) : Infinity,
      kind: 'program-timer',
    };
  }
  return { found: false };
}

const pauseDeny = (pause, maxPause) =>
  `前台暂停 ${duration(pause.seconds)} 超过 ${maxPause}s：不要在命令里 sleep/Start-Sleep 干等。把工作改成 run_in_background: true 的后台 job，用 job_output 收结果；确实要短等就用不超过 ${maxPause}s 的暂停。`;

const timerDeny = (timer, maxPause) =>
  `run_code 里有 ${millisecondsText(timer.milliseconds)} 的长定时器，超过 ${maxPause}s 上限：程序内不要 sleep 干等。把长任务交给后台 job（命令工具的 run_in_background），程序里只做短等待与结果收集。`;

/**
 * 对一次工具调用给出等待策略。
 * @param {string} name 官方工具名
 * @param {unknown} args 已解析的参数
 * @param {object} config normalizeConfig 的结果
 * @returns {{deny?:string, patch?:Record<string, unknown>, note?:string}}
 */
export function inspectCall(name, args, config) {
  const a = asObject(args);
  const fgMs = (config?.foregroundSeconds ?? 30) * 1000;
  const maxPause = config?.maxPauseSeconds ?? 5;
  const askCap = config?.askTimeoutSeconds ?? 30;
  const tool = String(name ?? '');

  if (COMMAND_TOOLS.has(tool)) {
    // 显式后台运行：不设前台超时，也不用检查暂停（长任务本该在后台）。
    if (a.run_in_background === true) return { note: 'background' };
    const pause = scanLongPause(a.command, maxPause, dialectFor(tool));
    if (pause.found) return { deny: pauseDeny(pause, maxPause) };
    const timeout = num(a.timeoutMs);
    const patch = {};
    // 缺失、非法或超阈值一律夹到前台阈值：官方 promoteOnTimeout 会在到点时
    // 把命令提升为后台 job，而不是杀掉进程。
    if (timeout === null || timeout <= 0 || timeout > fgMs) patch.timeoutMs = fgMs;
    return { patch };
  }

  if (JOB_WAIT_TOOLS.has(tool)) {
    // 宿主只认 timeout_ms：camelCase 会被静默忽略，等于把 30s 上限绕成无限等待。
    for (const alias of ['timeoutMs', 'timeout']) {
      if (a[alias] !== undefined) {
        return { deny: `job_output 的等待上限参数名是 timeout_ms（不是 ${alias}）：写成 ${alias} 会被宿主忽略，等于不限时等待。改成 wait: true + timeout_ms ≤ ${fgMs}。` };
      }
    }
    const wait = a.wait === true;
    const timeout = num(a.timeout_ms);
    if (timeout !== null && timeout <= 0) {
      return { deny: 'job_output 的 timeout_ms 必须是正数；省略即使用运行时默认等待。' };
    }
    const patch = {};
    if (wait && timeout === null) patch.timeout_ms = fgMs;
    else if (timeout !== null && timeout > fgMs) patch.timeout_ms = fgMs;
    return { patch };
  }

  if (ASK_TOOLS.has(tool)) {
    // timed 模式里 <=0（含 -1）是无限等待，与限时模式直接冲突。
    for (const key of ['timeout', 'wait']) {
      const value = num(a[key]);
      if (value !== null && value <= 0) {
        return { deny: `提问必须限时：${key}=${value}（0、负数与 -1 都是无限等待）被拒绝。省略该参数使用 ${askCap}s 上限，或显式给一个 1–${askCap} 秒的值；超时返回 pending 后可继续独立工作。` };
      }
    }
    const patch = {};
    for (const key of ['timeout', 'wait']) {
      const value = num(a[key]);
      if (value !== null && value > askCap) patch[key] = askCap;
    }
    return { patch };
  }

  if (CODE_TOOLS.has(tool)) {
    const timer = scanLongTimer(a.code, maxPause);
    if (timer.found) return { deny: timerDeny(timer, maxPause) };
    return {};
  }

  return {};
}

/**
 * guard 只读版：参数已夹取后再判一次，冻结对象没被改写时也能兜住。
 * options 由 runtime 传入运行期状态：
 *   pendingUserInput —— 该会话有尚未读取的用户消息（拒绝再次等待）
 *   rootCallId / callId —— 判断是否为 run_code 内的嵌套调用
 *   countPoll(rootCallId, jobId) —— 返回该程序对同一 job 的累计轮询次数
 */
export function guardDecision(name, args, config, options = {}) {
  const a = asObject(args);
  const fgMs = (config?.foregroundSeconds ?? 30) * 1000;
  const maxPause = config?.maxPauseSeconds ?? 5;
  const askCap = config?.askTimeoutSeconds ?? 30;
  const maxPolls = config?.maxPollsPerProgram ?? 3;
  const tool = String(name ?? '');

  if (COMMAND_TOOLS.has(tool) && a.run_in_background !== true) {
    const pause = scanLongPause(a.command, maxPause, dialectFor(tool));
    if (pause.found) return `前台暂停 ${duration(pause.seconds)} 超过 ${maxPause}s；改用 run_in_background + job_output。`;
    const timeout = num(a.timeoutMs);
    if (timeout !== null && (timeout <= 0 || timeout > fgMs)) {
      return `前台命令 timeoutMs 必须 ≤ ${fgMs}（${config?.foregroundSeconds ?? 30}s）；超过部分由运行时自动转后台 job。请重发并带 timeoutMs=${fgMs}。`;
    }
  }
  if (JOB_WAIT_TOOLS.has(tool)) {
    for (const alias of ['timeoutMs', 'timeout']) {
      if (a[alias] !== undefined) {
        return `job_output 只认 timeout_ms；${alias} 会被忽略（等于无限等待）。改成 wait: true + timeout_ms=${fgMs}。`;
      }
    }
    const timeout = num(a.timeout_ms);
    if (timeout !== null && (timeout <= 0 || timeout > fgMs)) {
      return `job_output 单次等待必须 ≤ ${fgMs}ms；请用 wait: true + timeout_ms=${fgMs}，其余时间做独立工作。`;
    }
    // 用户刚插话：先读新消息，不要再开一次等待（job 仍在后台，完成时会通知）。
    if (options.pendingUserInput && a.wait === true) {
      return '用户刚插入了新消息且尚未读取：不要再次等待 job_output。先结束当前步骤读取用户消息；job 仍在后台运行，完成时会自动通知你。';
    }
    const nested = options.rootCallId !== undefined && options.rootCallId !== options.callId;
    if (nested && a.wait === true && typeof options.countPoll === 'function') {
      const count = options.countPoll(options.rootCallId, String(a.job_id ?? ''));
      if (count > maxPolls) {
        return `同一个 run_code 程序里对 job ${a.job_id} 的轮询已达 ${count} 次（上限 ${maxPolls}）：不要忙轮询，继续做独立工作，job 完成时会自动通知。`;
      }
    }
  }
  if (ASK_TOOLS.has(tool)) {
    for (const key of ['timeout', 'wait']) {
      const value = num(a[key]);
      if (value !== null && value <= 0) return `提问不允许无限等待（${key}=${value}）；使用限时模式（1–${askCap}s）。`;
      if (value !== null && value > askCap) return `提问等待 ${key} 必须 ≤ ${askCap}s；超过会返回 pending，用户仍可随后回答。`;
    }
  }
  if (CODE_TOOLS.has(tool)) {
    const timer = scanLongTimer(a.code, maxPause);
    if (timer.found) return `run_code 长定时器 ${millisecondsText(timer.milliseconds)} 超过 ${maxPause}s；改用后台 job 收结果。`;
  }
  return undefined;
}

/**
 * 活跃等待登记表：tools/execute 挂 deadline 时登记，用户插话时按会话释放。
 * 只保存 AbortController，不持有 agent / exec 引用（避免卸载后泄漏）。
 */
export function createWaitRegistry() {
  const active = new Map();
  return {
    add(sessionKey, controller, meta = {}) {
      const key = String(sessionKey || 'unbound');
      let set = active.get(key);
      if (!set) {
        set = new Set();
        active.set(key, set);
      }
      const entry = { controller, meta, at: Date.now() };
      set.add(entry);
      return () => {
        // release() 会让该 key 换代；旧代次的 disposer 绝不能删掉新代次的登记。
        if (active.get(key) !== set) return;
        set.delete(entry);
        if (set.size === 0) active.delete(key);
      };
    },
    /** 结束该会话的所有等待；返回被释放的等待数量。 */
    release(sessionKey, reason = 'user_input') {
      const key = String(sessionKey || 'unbound');
      const set = active.get(key);
      if (!set || set.size === 0) return 0;
      // 先摘掉整个代次：abort 后工具进入 finally，期间若有新等待登记，
      // 它们属于新 set，不会被这次 release 或旧 disposer 影响。
      active.delete(key);
      let count = 0;
      for (const entry of set) {
        try {
          entry.meta.reason = reason;
          // 有些官方工具（job_output）自己监听用户插话并优雅返回；
          // 再 abort 它的 exec.signal 会让它抛 AbortError，反而看不到结果。
          if (entry.meta.noInputAbort !== true || reason !== 'user_input') entry.controller.abort();
          count += 1;
        } catch {
          // 已结束的等待忽略。
        }
      }
      return count;
    },
    releaseAll(reason = 'shutdown') {
      let count = 0;
      for (const key of [...active.keys()]) count += this.release(key, reason);
      return count;
    },
    count(sessionKey) {
      return active.get(String(sessionKey || 'unbound'))?.size ?? 0;
    },
    total() {
      let count = 0;
      for (const set of active.values()) count += set.size;
      return count;
    },
  };
}

/**
 * 构造「提问等待已结束」的模型可见结果。
 *
 * 只有 ask_user_question 的输出 schema 允许 { pending, callId, message }；run_code 的
 * schema 是严格的 { logs }、job_output 是严格的 { text, job }（additionalProperties:false），
 * 所以那两个工具必须走 limitFailure，不能用这个形状（否则模型只看到一条 schema 报错）。
 */
export function waitResult(message, extra = {}) {
  const value = { pending: true, ...extra, message };
  return {
    isError: false,
    value,
    content: [{ type: 'text', text: message }],
  };
}

/**
 * 构造「前台等待被运行时截断」的错误结果。
 *
 * 不带 value：宿主对成功结果强制校验 output.schema，对 isError 结果原样放行
 * （dsh-tools/src/pipeline.ts normalizeDispatchResult）。宿主自己的超时策略
 * （dsh-tool-call-timeout-policy）也是这个形状。
 */
export function limitFailure(message, extra = {}) {
  return {
    isError: true,
    error: { message, info: { name: 'ForegroundWaitLimit', code: 'FOREGROUND_WAIT_LIMIT', ...extra } },
    content: [{ type: 'text', text: message }],
  };
}

/**
 * @deprecated BUG-12：宿主在 tools/pre-execute 前 deepFreeze 了 exec.arguments，
 * 且 dsh-tools 契约明确禁止改写输入，原地夹取结构性无效。runtime 已不再调用，
 * 这里保留仅供单元测试验证「冻结对象写不进去」这个前提；真正的兜底是
 * guardDecision 的同步拒绝 + derive 写入的官方行 config。
 * 把 patch 原地写进参数对象；冻结/不可写时返回 false。
 */
export function applyPatch(args, patch) {
  if (!args || typeof args !== 'object' || !patch || Object.keys(patch).length === 0) return true;
  try {
    for (const [key, value] of Object.entries(patch)) args[key] = value;
    // 回读确认：宿主若用代理屏蔽写入，这里会发现并让 guard 接管。
    return Object.entries(patch).every(([key, value]) => args[key] === value);
  } catch {
    return false;
  }
}
