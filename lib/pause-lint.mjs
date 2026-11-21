/**
 * 前台暂停的静态检查（借鉴 dsh-deep-ptc-mode 的 sleep-lint 思路，独立精简实现）。
 *
 * 只把「真正的前台等待」算进去：字符串、注释、heredoc、后台 `&`、PowerShell
 * Start-Job 块里的 sleep 都不算；读不出时长的暂停一律放行，因为运行时还有
 * foregroundSeconds 的 deadline 兜底。宁可漏报，也不误伤正常命令/程序。
 *
 * 对外只给两个纯函数：
 *   shellPauseSeconds(command, dialect)  → 最长前台暂停秒数（Infinity = 无限）
 *   programPauseSeconds(code, language)  → 最长定时器秒数（Infinity = 无限）
 * 阈值比较留给 lib/waits.mjs，方便配置化与单测。
 */
// 200000 字符足以覆盖真实 run_code（纯字符串扫描，100KB 仍在毫秒级）；
// 旧值 20000 会让长源码后半段的定时器完全看不见。
const MAX_SOURCE = 200000;
const UNIT_SECONDS = { '': 1, s: 1, m: 60, h: 3600, d: 86400 };
const COMMAND_PREFIXES = new Set([
  'then', 'do', 'else', 'elif', 'if', 'while', 'until', '!', 'time',
  'command', 'builtin', 'exec', 'nohup', 'nice', 'sudo', 'env',
]);
const JOB_STARTERS = new Set(['start-job', 'start-threadjob']);
const WATCHDOG_CALLBACK = /\b(?:reject|rej|abort|kill|cancel|fail)\b|\bthrow\b/u;

const escapeRegExp = text => String(text).replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
const asText = value => (typeof value === 'string' ? value.slice(0, MAX_SOURCE) : '');

/** 去掉 heredoc 体与 PowerShell 块注释，避免把文档内容当命令。 */
function preprocess(source, powershell) {
  const lines = asText(source).split(/\r?\n/u);
  const kept = [];
  let terminator = null;
  for (const line of lines) {
    if (terminator !== null) {
      if (line.replace(/^\t+/u, '').trimEnd() === terminator) terminator = null;
      continue;
    }
    const heredoc = /<<-?\s*['"]?([A-Za-z_][\w]*)['"]?/u.exec(line);
    if (heredoc) {
      terminator = heredoc[1];
      kept.push(line.slice(0, heredoc.index));
    } else {
      kept.push(line);
    }
  }
  const text = kept.join('\n');
  return powershell ? text.replace(/<#[\s\S]*?#>/gu, ' ') : text;
}

/** 把 shell 源码拆成简单命令；`background` 表示它以 `&` 放到后台。
 * `group` 是管道组号（`|` 连接的命令同组），`blocks` 收集 PowerShell 脚本块，
 * 供 shellPauseSeconds 判断 Wait-Job / ForEach-Object 是否把等待拉回前台。 */
function splitCommands(source, powershell) {
  const src = preprocess(source, powershell);
  const commands = [];
  let words = [];
  let blocks = [];
  let word = '';
  let hasWord = false;
  let quote = null;
  let group = 0;
  const pushWord = () => {
    if (!hasWord) return;
    words.push(word);
    word = '';
    hasWord = false;
  };
  const endCommand = (background = false, nextGroup = false) => {
    pushWord();
    if (words.length > 0) commands.push({ words, background, group, blocks });
    words = [];
    blocks = [];
    if (nextGroup) group += 1;
  };
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    const next = src[i + 1];
    if (quote !== null) {
      if ((powershell ? c === '`' : c === '\\') && quote === '"' && i + 1 < src.length) {
        word += src[++i];
        hasWord = true;
      } else if (c === quote) {
        quote = null;
        hasWord = true;
      } else {
        word += c;
        hasWord = true;
      }
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      hasWord = true;
      continue;
    }
    if (c === '#' && !hasWord) {
      while (i < src.length && src[i] !== '\n') i += 1;
      continue;
    }
    const starter = String(words[0] ?? '').toLowerCase();
    if (c === '{' && powershell && (JOB_STARTERS.has(starter) || FOREACH_STARTERS.has(starter))) {
      // 块内容先留下来：Start-Job 的块默认不算前台（后台作业），
      // 但同管道出现 Wait-Job/Wait-Process 时会被拉回前台；ForEach-Object 的内联块按一次计。
      let depth = 1;
      let at = i + 1;
      for (; at < src.length && depth > 0; at += 1) {
        if (src[at] === '{') depth += 1;
        else if (src[at] === '}') depth -= 1;
      }
      const end = depth === 0 ? at - 1 : src.length;
      blocks.push({ kind: JOB_STARTERS.has(starter) ? 'job' : 'inline', text: src.slice(i + 1, end) });
      i = at - 1;
      hasWord = true;
      continue;
    }
    if (c === '\n' || c === '\r' || c === ';') {
      endCommand(false, true);
      continue;
    }
    if (c === ' ' || c === '\t') {
      pushWord();
      continue;
    }
    if ((c === '\\' && !powershell) || (c === '`' && powershell)) {
      if (i + 1 < src.length) word += src[++i];
      hasWord = true;
      continue;
    }
    if (c === '&' && next === '&') {
      endCommand(false, true);
      i += 1;
      continue;
    }
    if (c === '|' && next === '|') {
      endCommand(false, true);
      i += 1;
      continue;
    }
    if (c === '&') {
      endCommand(true, true);
      continue;
    }
    if (c === '|') {
      // 同一条管道：不换组，后面若出现 Wait-Job 会把前面的作业块拉回前台。
      endCommand();
      continue;
    }
    word += c;
    hasWord = true;
  }
  endCommand();
  return commands;
}

/** 紧凑时长 `2m30s` / `1h30m` / `1.5s`：整体由「数字+单位」段组成时逐段累加。 */
function compactDuration(text) {
  const value = String(text ?? '');
  if (!/^(?:\d+(?:\.\d+)?[smhd])+$/iu.test(value)) return null;
  let total = 0;
  for (const match of value.matchAll(/(\d+(?:\.\d+)?)([smhd])/giu)) {
    total += Number(match[1]) * (UNIT_SECONDS[match[2].toLowerCase()] ?? 1);
  }
  return total;
}

/** PowerShell timespan：`1:30` = 90s，`00:01:30` = 90s，`0:00:04` = 4s。 */
function timespanDuration(text) {
  const value = String(text ?? '');
  if (!/^\d{1,2}:\d{2}(?::\d{2})?$/u.test(value)) return null;
  const parts = value.split(':').map(Number);
  if (parts.some(part => !Number.isFinite(part))) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

/** sleep 参数累加：`sleep 2m 30s`、`sleep 2m30s`、`sleep infinity`、`-Seconds 30`、`-Duration 1:30`。 */
function sleepSeconds(args) {
  let total = 0;
  for (let i = 0; i < args.length; i += 1) {
    const arg = String(args[i] ?? '');
    if (arg === 'infinity' || arg === 'inf') return Infinity;
    const flag = /^-([A-Za-z]+)(?::(.*))?$/u.exec(arg);
    if (flag) {
      const key = flag[1].toLowerCase();
      const raw = flag[2] ?? args[++i];
      // -Duration 00:01:30 / -Seconds 2m30s：先按 timespan / 紧凑时长解析，
      // 解析不了再退回纯数字（-Seconds 90、-Milliseconds 9000）。
      const span = timespanDuration(raw) ?? compactDuration(raw);
      if (span !== null) {
        total += span;
        continue;
      }
      const value = Number(raw);
      if (Number.isFinite(value)) {
        if (/^m(?:i|il|ill|illi|illis|illisec|illiseco|illisecon|illisecond|illiseconds)?$/u.test(key)) total += value / 1000;
        else if (/^(?:s|se|sec|seco|secon|second|seconds|duration)$/u.test(key)) total += value;
      }
      continue;
    }
    const span = timespanDuration(arg) ?? compactDuration(arg);
    if (span !== null) {
      total += span;
      continue;
    }
    const match = /^(\.\d+|\d+(?:\.\d+)?)([smhd]?)$/iu.exec(arg);
    if (match) total += Number(match[1]) * (UNIT_SECONDS[match[2].toLowerCase()] ?? 1);
  }
  return total;
}

/** 一条简单命令造成的前台暂停秒数；支持嵌套 shell 与 WSL。 */
function commandPause(words, powershell) {
  let at = 0;
  while (at < words.length) {
    const word = String(words[at] ?? '');
    if (/^[A-Za-z_]\w*=/u.test(word) || COMMAND_PREFIXES.has(word.toLowerCase())) at += 1;
    else break;
  }
  const name = String(words[at] ?? '').replace(/^.*[\\/]/u, '').replace(/\.exe$/iu, '').toLowerCase();
  const args = words.slice(at + 1);
  if (name === 'sleep' || name === 'start-sleep') return sleepSeconds(args);
  if (name === 'timeout' && String(args[0] ?? '').toLowerCase() === '/t') {
    const value = Number(args[1]);
    if (!Number.isFinite(value)) return 0;
    return value < 0 ? Infinity : value;
  }
  if (name === 'ping') {
    // ping -n 60 / ping -c 60：默认 1 秒间隔，n 次约 n-1 秒；-w 是毫秒、-W 是秒。
    let count = null;
    let extra = 0;
    for (let index = 0; index < args.length; index += 1) {
      const flag = String(args[index]).toLowerCase();
      const value = Number(args[index + 1]);
      if ((flag === '-n' || flag === '-c') && Number.isFinite(value)) count = value;
      if ((flag === '-w' || flag === '-W') && Number.isFinite(value)) extra += flag === '-w' ? value / 1000 : value;
    }
    return count === null ? 0 : Math.max(0, count - 1) + extra;
  }
  if (['bash', 'sh', 'zsh', 'dash', 'ksh'].includes(name)) {
    const script = args.findIndex(arg => /^-[a-z]*c$/iu.test(arg));
    return script === -1 ? 0 : shellPauseSeconds(args[script + 1] ?? '', 'posix');
  }
  if (name === 'pwsh' || name === 'powershell') {
    const script = args.findIndex(arg => /^-c(?:o(?:m(?:m(?:a(?:n(?:d)?)?)?)?)?)?$/iu.test(arg));
    return script === -1 ? 0 : shellPauseSeconds(args.slice(script + 1).join(' '), 'powershell');
  }
  if (name === 'cmd') {
    const script = args.findIndex(arg => /^\/[ck]$/iu.test(arg));
    return script === -1 ? 0 : shellPauseSeconds(args.slice(script + 1).join(' '), 'powershell');
  }
  if (name === 'wsl') {
    let index = 0;
    while (index < args.length && String(args[index]).startsWith('-')) {
      const flag = String(args[index]).toLowerCase();
      if (flag === '--' || flag === '-e' || flag === '--exec') {
        index += 1;
        break;
      }
      index += ['-d', '--distribution', '-u', '--user', '--cd'].includes(flag) ? 2 : 1;
    }
    return commandPause(args.slice(index), false);
  }
  if (JOB_STARTERS.has(name)) return 0;
  return 0;
}

/** 最长前台暂停秒数；dialect='auto' 同时按 posix / powershell 解析取较大值。 */
export function shellPauseSeconds(command, dialect = 'auto') {
  const source = asText(command);
  if (source.trim() === '') return 0;
  const dialects = dialect === 'auto' ? ['posix', 'powershell'] : [dialect];
  let longest = 0;
  for (const kind of dialects) {
    const powershell = kind === 'powershell';
    const commands = splitCommands(source, powershell);
    for (const cmd of commands) {
      if (!cmd.background) longest = Math.max(longest, commandPause(cmd.words, powershell));
    }
    if (!powershell) continue;
    // Wait-Job/Wait-Process 把同一管道里 Start-Job 的后台等待拉回前台；
    // ForEach-Object 的内联脚本块按一次迭代计（次数静态不可知，最少 1 次）。
    const groups = new Map();
    for (const cmd of commands) {
      if (!groups.has(cmd.group)) groups.set(cmd.group, []);
      groups.get(cmd.group).push(cmd);
    }
    for (const group of groups.values()) {
      const waits = group.some(cmd => WAIT_JOB_COMMANDS.has(String(cmd.words[0] ?? '').toLowerCase()));
      for (const cmd of group) {
        for (const block of cmd.blocks) {
          if (block.kind === 'inline' || (block.kind === 'job' && waits)) {
            longest = Math.max(longest, shellPauseSeconds(block.text, 'powershell'));
          }
        }
      }
    }
  }
  return longest;
}

/**
 * 把注释与字符串内容抹成空格，保留所有偏移，避免把文本里的 "sleep" 当代码。
 *
 * 单行引号字符串在换行处结束（写错了也不要把后面几行一并吃掉）；但反引号模板字符串与
 * Python 三引号字符串是**合法跨行**的，必须一直遮到闭合符——否则第 2 行起的示例代码会被
 * 当成真代码扫描（真实的误报：把 subagent 提示词里的示例判成了前台长定时器）。
 * 模板字符串的 `${…}` 插值是代码而不是文本，要递归按代码扫，避免「把定时器塞进插值就
 * 看不见」的反向漏洞。
 */
/**
 * 正则字面量的起点判断：JS 里 `/` 既可能是除号也可能是正则开头。用「前一个有效字符」
 * 做标准启发式——表达式起始位置（= ( , : [ ! & | ? { } ; 运算符）或 return/typeof 之类
 * 关键字之后才是正则。判错只会让一段代码被当文本遮掉（漏报），不会凭空造出误报。
 */
const REGEX_PREFIX_CHARS = new Set([
  '(', ',', '=', ':', '[', '!', '&', '|', '?', '{', '}', ';',
  '+', '-', '*', '%', '<', '>', '~', '^',
]);
const REGEX_PREFIX_WORDS = new Set([
  'return', 'typeof', 'case', 'in', 'of', 'new', 'delete', 'void',
  'instanceof', 'do', 'else', 'yield', 'await',
]);
/** `if (ok) /re/` 这类：右括号配对的控制关键字之后，斜杠是正则起点。 */
const CONTROL_BEFORE_PAREN = new Set(['if', 'while', 'for', 'with', 'switch', 'catch']);
/** 会把 Start-Job 的后台等待拉回前台的 cmdlet。 */
const WAIT_JOB_COMMANDS = new Set(['wait-job', 'wait-process']);
/** 内联脚本块（迭代次数不可知，按最少 1 次计）的 cmdlet。 */
const FOREACH_STARTERS = new Set(['foreach-object', 'foreach', '%']);

function startsExpression(code, at) {
  let index = at - 1;
  while (index >= 0 && (code[index] === ' ' || code[index] === '\t')) index -= 1;
  if (index < 0) return true;
  const c = code[index];
  if (REGEX_PREFIX_CHARS.has(c)) return true;
  // BUG-1：右括号不能直接加进前缀集（会把 f(a) / 2 误当「未闭合正则」，反而遮掉
  // 同行后面的真定时器）。向左找配对左括号，只有控制语句后的 `/` 才算正则起点。
  if (c === ')') {
    let depth = 0;
    let open = index;
    for (; open >= 0; open -= 1) {
      if (code[open] === ')') depth += 1;
      else if (code[open] === '(') {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    if (open < 0) return false;
    let before = open - 1;
    while (before >= 0 && /\s/u.test(code[before])) before -= 1;
    let wordStart = before;
    while (wordStart >= 0 && /[A-Za-z0-9_$]/u.test(code[wordStart])) wordStart -= 1;
    return CONTROL_BEFORE_PAREN.has(code.slice(wordStart + 1, before + 1));
  }
  if (!/[A-Za-z0-9_$]/u.test(c)) return false;
  let wordStart = index;
  while (wordStart >= 0 && /[A-Za-z0-9_$]/u.test(code[wordStart])) wordStart -= 1;
  return REGEX_PREFIX_WORDS.has(code.slice(wordStart + 1, index + 1));
}

function maskCode(code, python) {
  const out = code.split('');
  const blank = (from, to) => {
    for (let at = from; at < to && at < out.length; at += 1) if (out[at] !== '\n') out[at] = ' ';
  };

  /** 扫一段代码并返回停下时的下标；stopAtBrace 时在深度归零的 `}` 处停（模板插值）。 */
  const scanCode = (start, stopAtBrace) => {
    let i = start;
    let depth = 0;
    while (i < code.length) {
      const c = code[i];
      const next = code[i + 1];
      if (stopAtBrace && (c === '{' || c === '}')) {
        if (c === '{') depth += 1;
        else if (depth === 0) return i;
        else depth -= 1;
        i += 1;
        continue;
      }
      if ((python && c === '#') || (!python && c === '/' && next === '/')) {
        const from = i;
        while (i < code.length && code[i] !== '\n') i += 1;
        blank(from, i);
        continue;
      }
      if (!python && c === '/' && next === '*') {
        const end = code.indexOf('*/', i + 2);
        const stop = end === -1 ? code.length : end + 2;
        blank(i, stop);
        i = stop;
        continue;
      }
      // `</p>` 这种 JSX 闭合标签：`<` 后面紧跟 `/` 不是正则起点，否则整行（可能含真定时器）
      // 会被遮成「未闭合正则」，实测可绕过。
      if (!python && c === '/' && next !== '/' && next !== '*'
        && code[i - 1] !== '<' && startsExpression(code, i)) {
        i = scanRegex(i);
        continue;
      }
      if (c === '"' || c === "'" || (!python && c === '`')) {
        i = scanString(i);
        continue;
      }
      i += 1;
    }
    return i;
  };

  /** 扫一个字符串字面量（单行引号 / 三引号 / 模板字符串），返回闭合符之后的位置。 */
  const scanString = start => {
    const c = code[start];
    const triple = python && code.startsWith(c.repeat(3), start);
    const quote = triple ? c.repeat(3) : c;
    const template = !python && c === '`';
    // 英文撇号（don't / user's）：前后都是字母时它不是字符串起点。JS/JSX 里合法的字符串
    // 不可能紧跟在标识符字符后面还没括号/运算符，而这类撇号会把整行剩余代码（可能含真定时器）
    // 一起遮成文本（实测可绕过）。
    if (!triple && !template && !python && quote === "'"
      && /[A-Za-z0-9_$]/u.test(code[start - 1] ?? '') && /[A-Za-z0-9_$]/u.test(code[start + 1] ?? '')) {
      return start + 1;
    }
    if (!triple && !template) {
      let i = start + quote.length;
      while (i < code.length && !code.startsWith(quote, i) && code[i] !== '\n') i += code[i] === '\\' ? 2 : 1;
      blank(start + quote.length, i);
      return Math.min(code.length, i + quote.length);
    }
    let i = start + quote.length;
    let literalFrom = i;
    while (i < code.length) {
      if (template && code.startsWith('${', i)) {
        blank(literalFrom, i);
        i = Math.min(code.length, scanCode(i + 2, true) + 1);
        literalFrom = i;
        continue;
      }
      if (code.startsWith(quote, i)) {
        blank(literalFrom, i);
        return i + quote.length;
      }
      i += code[i] === '\\' ? 2 : 1;
    }
    blank(literalFrom, i);
    return i;
  };

  /** 扫一个正则字面量，返回标志位之后的位置；未闭合时只遮到行尾（不吃后面的代码）。 */
  const scanRegex = start => {
    let i = start + 1;
    let inClass = false;
    while (i < code.length) {
      const c = code[i];
      if (c === '\n') break;
      if (c === '\\') { i += 2; continue; }
      if (c === '[') inClass = true;
      else if (c === ']') inClass = false;
      else if (c === '/' && !inClass) {
        blank(start + 1, i);
        i += 1;
        while (i < code.length && /[a-z]/iu.test(code[i])) i += 1;
        return i;
      }
      i += 1;
    }
    blank(start + 1, i);
    return i;
  };

  scanCode(0, false);
  return out.join('');
}

/** 取出一次调用的实参列表（按括号深度切分）。 */
function callArguments(source, open) {
  const args = [];
  let depth = 0;
  let start = open + 1;
  for (let i = open; i < source.length; i += 1) {
    const c = source[i];
    if ('([{'.includes(c)) depth += 1;
    else if (')]}'.includes(c)) {
      depth -= 1;
      if (depth === 0) {
        args.push(source.slice(start, i).trim());
        return args.filter(arg => arg !== '');
      }
    } else if (c === ',' && depth === 1) {
      args.push(source.slice(start, i).trim());
      start = i + 1;
    }
  }
  return undefined;
}

/** 解析数字字面量、常量别名与它们的乘积；读不出返回 undefined。 */
function constantValue(text, declaration, depth = 0) {
  if (depth > 3 || typeof text !== 'string' || text.trim() === '') return undefined;
  let value = 1;
  for (const factor of text.split('*').map(part => part.trim())) {
    let number;
    if (/^[0-9][0-9_]*(?:\.[0-9_]+)?$/u.test(factor)) number = Number(factor.replaceAll('_', ''));
    else if (/^[A-Za-z_$][\w$]*$/u.test(factor)) {
      const declared = declaration(factor);
      number = declared === undefined ? undefined : constantValue(declared, declaration, depth + 1);
    }
    if (number === undefined) return undefined;
    value *= number;
  }
  return value;
}

/**
 * 跨语言否决：同一位置在另一种语言的 mask 里被抹成空格（那段是它的字符串/注释），
 * 说明这是**文本**而不是代码。auto 模式必须两层一起判：只扫一遍取最大值时，一边的
 * 文本会被另一边当代码扫到（真实误报：TS 模板字符串里写成示例的 time.sleep 调用；
 * 反向同理），而这类误报会让合法的 run_code 整段被拒。
 */
const blankedByOther = (otherMasked, source, at) => {
  if (otherMasked === null || otherMasked === undefined) return false;
  if (otherMasked[at] !== ' ' || source[at] === undefined || source[at] === ' ') return false;
  // 那边的空格一直延伸到源码末尾：说明另一种语言把「没闭合的字符串」遮到了 EOF，典型是
  // 把 TS 正则字面量里的撇号（const re = /'/）当成字符串起点。这种遮法会把后面真正的
  // 代码一起吃掉，若据此否决，正则里的撇号就能藏住一个长定时器（实测可绕过）。
  let end = at;
  while (end < otherMasked.length && otherMasked[end] === ' ') end += 1;
  return end < otherMasked.length;
};

const TIMER_CALL = /(?<![\w$.])(setTimeout|setInterval|Atomics\.wait|(?:Bun|Deno)\.sleep(?:Sync)?)\s*\(/gu;
const PY_SLEEP = /(?<![\w.])((?:(?:time|asyncio)\.)?sleep)\s*\(/gu;
/** 阻塞式子进程调用：真实阻塞事件循环，但命令藏在字符串里会被遮罩抹掉。 */
const BLOCKING_CALL = /(?<![\w$.])(execSync|execFileSync|spawnSync|os\.system|subprocess\.(?:run|call|check_output|Popen))\s*\(/gu;
/** 循环头：条件里用到时钟 API 的同步忙等、以及 while(true)+微任务饿死。 */
const LOOP_HEAD = /\b(?:while|for)\s*\(([^)]*)\)/gu;
const CLOCK_IN_LOOP = /\b(?:Date\.now|performance\.now|process\.hrtime)/u;
const STRING_LITERAL = /(['"`])([\s\S]*?)\1/gu;
const unquote = text => String(text ?? '').trim().replace(/^(['"`])([\s\S]*)\1$/u, '$2');

/**
 * 从**原始源码**（不是遮罩后的文本）回取一次调用的实参，把其中的字符串字面量
 * 拼成 shell 命令再判定。execSync("sleep 60") / os.system("sleep 60") /
 * subprocess.run(["sleep","60"]) 都走这里。
 */
function blockingPause(masked, otherMasked, source) {
  let longest = 0;
  for (const match of masked.matchAll(BLOCKING_CALL)) {
    if (blankedByOther(otherMasked, source, match.index)) continue;
    const open = match.index + match[0].length - 1;
    const args = callArguments(source, open);
    if (!args) continue;
    const literals = [...args.join(' ').matchAll(STRING_LITERAL)].map(found => found[2]);
    const command = literals.join(' ').trim();
    if (command !== '') longest = Math.max(longest, shellPauseSeconds(command, 'auto'));
  }
  return longest;
}

/**
 * 同步忙等 / 微任务饥饿：这类循环不含被识别的定时器 API，且 JS 单线程下
 * deadline 的 setTimeout 也无法抢占已开始的同步代码。静态识别为「时长不可知」
 * （Infinity）并拒绝；普通计数循环不误报。插件层无法中断，见 README 已知限制。
 */
function busyWaitSeconds(masked, otherMasked, source) {
  for (const match of masked.matchAll(LOOP_HEAD)) {
    if (blankedByOther(otherMasked, source, match.index)) continue;
    const condition = match[1];
    const from = match.index + match[0].length;
    const brace = masked.indexOf('{', from);
    const stop = brace === -1 ? Math.min(masked.length, from + 400) : masked.indexOf('}', brace);
    const body = masked.slice(brace + 1, stop === -1 ? Math.min(masked.length, brace + 400) : stop);
    const timed = CLOCK_IN_LOOP.test(condition) && !/\bawait\b/u.test(body);
    const starved = /\bwhile\s*\(\s*(?:true|1)\s*\)/u.test(match[0]) && /\bawait\s+Promise\.resolve/u.test(body);
    if (timed || starved) return Infinity;
  }
  return 0;
}

/**
 * `node:timers/promises` 的绑定：`import { setTimeout as delay } from ...` 与
 * `import tp from 'node:timers/promises'`。这些名字的调用**第一个参数就是毫秒**，不认它就能
 * 用一个别名绕过前台定时器检查（实测 `delay(60000)` 被漏报）。
 */
function timersPromisesBindings(source) {
  const names = new Set();
  const namespaces = new Set();
  const imports = /import\s+([^;\n]+?)\s+from\s+['"]node:timers\/promises['"]/gu;
  for (const match of String(source).matchAll(imports)) {
    const clause = match[1].trim();
    const braces = /\{([^}]*)\}/u.exec(clause);
    if (braces) {
      for (const part of braces[1].split(',')) {
        const [imported, local] = part.trim().split(/\s+as\s+/u).map(text => text.trim());
        if (imported === 'setTimeout') names.add(local || 'setTimeout');
      }
    }
    const rest = clause.replace(/\{[^}]*\}/u, '').replace(/,/u, ' ').trim();
    const namespace = /^(?:\*\s+as\s+)?([A-Za-z_$][\w$]*)$/u.exec(rest);
    if (namespace) namespaces.add(namespace[1]);
  }
  return { names, namespaces };
}

function typeScriptPauseSeconds(masked, otherMasked, source) {
  const declaration = name => new RegExp(
    `\\b(?:const|let|var)\\s+${escapeRegExp(name)}\\s*(?::[^=\\n]+)?=\\s*([^;,\\n]+)`, 'u',
  ).exec(masked)?.[1];
  let longest = 0;
  for (const match of masked.matchAll(TIMER_CALL)) {
    if (blankedByOther(otherMasked, source, match.index)) continue;
    const open = match.index + match[0].length - 1;
    const args = callArguments(masked, open);
    if (!args) continue;
    const kind = match[1];
    // watchdog 定时器（reject/abort/throw）是防止卡死的保护，不是模型在干等。
    if ((kind === 'setTimeout' || kind === 'setInterval') && WATCHDOG_CALLBACK.test(args[0] ?? '')) continue;
    let ms;
    if (kind === 'Atomics.wait') {
      // 第 4 参可能是字符串常量，遮罩后已被抹成空格：回原始源码取实参。
      const raw = callArguments(source, open);
      ms = !raw || raw.length < 4 ? Infinity : constantValue(unquote(raw[3]), declaration);
    }
    else if (kind.startsWith('Bun.') || kind.startsWith('Deno.')) ms = constantValue(args[0], declaration);
    else {
      // setTimeout(cb, ms)；timers/promises 的 setTimeout(ms, value) 也认。
      const leading = constantValue(args[0], declaration);
      ms = args.length === 1 && leading !== undefined ? leading : constantValue(args[1], declaration);
    }
    if (ms !== undefined) longest = Math.max(longest, ms / 1000);
  }
  longest = Math.max(longest, blockingPause(masked, otherMasked, source));
  // timers/promises 的别名/命名空间绑定：第一个参数就是毫秒。
  const bindings = timersPromisesBindings(source);
  const aliasSources = [];
  for (const name of bindings.names) aliasSources.push(`${escapeRegExp(name)}\\s*\\(`);
  for (const ns of bindings.namespaces) aliasSources.push(`${escapeRegExp(ns)}\\.(?:setTimeout|setInterval)\\s*\\(`);
  if (aliasSources.length > 0) {
    const aliasCall = new RegExp(`(?<![\\w$.])(?:${aliasSources.join('|')})`, 'gu');
    for (const match of masked.matchAll(aliasCall)) {
      if (blankedByOther(otherMasked, source, match.index)) continue;
      const args = callArguments(masked, match.index + match[0].length - 1);
      const ms = constantValue(args?.[0], declaration);
      if (ms !== undefined) longest = Math.max(longest, ms / 1000);
    }
  }
  return Math.max(longest, blockingPause(masked, otherMasked, source), busyWaitSeconds(masked, otherMasked, source));
}

function pythonPauseSeconds(masked, otherMasked, source) {
  const declaration = name => new RegExp(
    `^[ \\t]*${escapeRegExp(name)}\\s*=\\s*([^\\n#]+)`, 'mu',
  ).exec(masked)?.[1]?.trim();
  const imported = /(?:from\s+(?:time|asyncio)\s+import|import\s+(?:time|asyncio))/u.test(masked);
  let longest = 0;
  for (const match of masked.matchAll(PY_SLEEP)) {
    if (blankedByOther(otherMasked, source, match.index)) continue;
    if (!match[1].includes('.') && !imported) continue;
    const open = match.index + match[0].length - 1;
    const args = callArguments(masked, open);
    const seconds = constantValue(args?.[0], declaration);
    if (seconds !== undefined) longest = Math.max(longest, seconds);
  }
  return Math.max(longest, blockingPause(masked, otherMasked, source));
}

/**
 * 最长定时器秒数；language='auto' 同时按 TS / Python 解析。
 *
 * auto 不是「各扫一遍取较大值」——那是跨语言误报的根因（一种语言的字符串在另一种语言
 * 眼里是代码）。两边各自 mask 后，命中位置若被**另一种语言**遮掉，就说明它是文本，否决。
 */
export function programPauseSeconds(code, language = 'auto') {
  const source = asText(code);
  if (source.trim() === '') return 0;
  if (language !== 'auto') {
    const masked = maskCode(source, language === 'python');
    return language === 'python'
      ? pythonPauseSeconds(masked, null, source)
      : typeScriptPauseSeconds(masked, null, source);
  }
  const typescriptMask = maskCode(source, false);
  const pythonMask = maskCode(source, true);
  return Math.max(
    typeScriptPauseSeconds(typescriptMask, pythonMask, source),
    pythonPauseSeconds(pythonMask, typescriptMask, source),
  );
}

