/**
 * 状态层：任务账本（JSONL）+ 规则库（JSON，带版本与快照）+ 检测器（纯函数）。
 *
 * 三者的关系：检测器读账本与近期工具活动 → 命中就注入纠错块 → 模型按纠错块行动并
 * `reflect` 写教训 → 教训进规则库 → 规则在下个会话被注入。整条链路的每一跳都落在
 * `$DSH_HOME/evolve/` 下，可读、可 diff、可回滚。
 */
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
  readdirSync,
} from 'node:fs';
import { join } from 'node:path';
import { evolveRoot, ensureDir, ledgerFile, rulesFile } from './paths.mjs';

export const nowIso = () => new Date().toISOString();

const LEDGER_MAX_BYTES = 512 * 1024;
const LEDGER_KEEP_LINES = 400;
const RULE_HISTORY_LIMIT = 12;
const RULE_SNAPSHOT_LIMIT = 8;

// ─────────────────────────────── 任务账本 ───────────────────────────────

// 进度按最后一次 plan 分段。裁剪和读状态共用同一份索引，保留仍然有效的旧记录。
function indexLedger(entries) {
  let plan = null;
  let phase = null;
  let lastNote = null;
  let lastSignal = null;
  const notes = new Map();
  const lessons = [];
  for (const entry of entries) {
    if (entry.k === 'plan' && Array.isArray(entry.steps)) {
      plan = entry;
      phase = lastNote = lastSignal = null;
      notes.clear();
    } else if (entry.k === 'note') {
      notes.set(String(entry.step ?? entry.title ?? '?'), entry);
      lastNote = entry;
    } else if (entry.k === 'phase') phase = entry;
    else if (entry.k === 'signal') lastSignal = entry;
    else if (entry.k === 'reflect' && entry.lesson) lessons.push(entry);
  }
  return { plan, phase, notes, lastNote, lastSignal, lessons: lessons.slice(-4) };
}

function trimLedger(file, sessionId) {
  try {
    if (!existsSync(file) || statSync(file).size <= LEDGER_MAX_BYTES) return;
    const entries = readLedger(sessionId, 0);
    if (entries.length <= LEDGER_KEEP_LINES) return;
    const { plan, phase, notes, lastNote, lastSignal, lessons } = indexLedger(entries);
    const keep = new Set([plan, phase, lastNote, lastSignal, ...lessons]);
    plan?.steps.forEach((step, i) => keep.add(notes.get(String(step?.id ?? step?.step ?? i + 1))));
    const tail = entries.length - LEDGER_KEEP_LINES;
    const retained = entries.filter((entry, i) => i >= tail || keep.has(entry));
    // 先写临时文件，避免裁剪中断时丢掉整份计划。
    const temp = `${file}.${process.pid}.tmp`;
    writeFileSync(temp, retained.map(entry => JSON.stringify(entry)).join('\n') + '\n', 'utf8');
    renameSync(temp, file);
  } catch {
    // 裁剪失败不影响追加。
  }
}

/** 追加一条账本记录；返回落盘后的记录。 */
export function appendLedger(sessionId, entry) {
  const file = ledgerFile(sessionId);
  ensureDir(join(evolveRoot(), 'ledgers'));
  const record = { t: nowIso(), ...entry };
  trimLedger(file, sessionId);
  appendFileSync(file, `${JSON.stringify(record)}\n`, 'utf8');
  return record;
}

/** 读账本（尾部 limit 条）。损坏行被跳过，不抛异常。 */
export function readLedger(sessionId, limit = 200) {
  const file = ledgerFile(sessionId);
  if (!existsSync(file)) return [];
  try {
    const lines = readFileSync(file, 'utf8').split('\n').filter(line => line.trim() !== '');
    const slice = limit > 0 ? lines.slice(-limit) : lines;
    const entries = [];
    for (const line of slice) {
      try {
        const parsed = JSON.parse(line);
        if (parsed && typeof parsed === 'object') entries.push(parsed);
      } catch {
        // 半行（进程被杀）跳过即可。
      }
    }
    return entries;
  } catch {
    return [];
  }
}

const STATUS_DONE = new Set(['done', 'completed', 'complete', 'ok', 'passed', 'skipped']);

export const isDoneStatus = status => STATUS_DONE.has(String(status ?? '').trim().toLowerCase());

/** 把账本折算成一份可注入的、极简的当前状态。 */
export function ledgerState(sessionId, maxSteps = 32) {
  // 一份计划可能横跨多次工具活动和裁剪，不能只看末尾 400 行。
  const records = readLedger(sessionId, 0);
  const { plan, phase, notes, lastNote, lastSignal, lessons } = indexLedger(records);
  const steps = [];
  if (plan) {
    for (const raw of plan.steps.slice(0, maxSteps)) {
      const id = String(raw?.id ?? raw?.step ?? steps.length + 1);
      const title = String(raw?.title ?? raw?.text ?? raw?.step ?? `步骤 ${id}`);
      const note = notes.get(id);
      const status = note ? String(note.status ?? 'note') : raw?.status ? String(raw.status) : 'todo';
      steps.push({ id, title, status, evidence: note?.evidence ? String(note.evidence).slice(0, 160) : '' });
    }
  }
  const done = steps.filter(step => isDoneStatus(step.status)).length;
  return {
    entries: records.slice(-LEDGER_KEEP_LINES),
    plan,
    steps,
    done,
    total: steps.length,
    phase: String(phase?.text ?? ''),
    lastNoteAt: lastNote?.t ?? null,
    lastEntryAt: records.at(-1)?.t ?? null,
    lessons: lessons.map(entry => String(entry.lesson)),
    lastSignal,
    hasPlan: Boolean(plan),
  };
}

/** 清理过期账本（按天）。返回删除数量。 */
export function pruneLedgers(retentionDays) {
  if (!Number.isFinite(retentionDays) || retentionDays <= 0) return 0;
  const directory = join(evolveRoot(), 'ledgers');
  if (!existsSync(directory)) return 0;
  const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
  let removed = 0;
  try {
    for (const name of readdirSync(directory)) {
      if (!name.endsWith('.jsonl')) continue;
      const file = join(directory, name);
      try {
        if (statSync(file).mtimeMs < cutoff) {
          unlinkSync(file);
          removed += 1;
        }
      } catch {
        // 单个文件失败继续。
      }
    }
  } catch {
    return removed;
  }
  return removed;
}

// ─────────────────────────────── 规则库 ───────────────────────────────

/** 把工作目录变成一个稳定的作用域键（同一项目共享规则，不同项目隔离）。 */
export function scopeForCwd(cwd) {
  const raw = typeof cwd === 'string' && cwd.trim() !== '' ? cwd.trim() : 'global';
  const normalized = raw.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
  // FNV-1a：不依赖 crypto，结果稳定且短，够当一个目录键。
  let hash = 0x811c9dc5;
  for (let index = 0; index < normalized.length; index += 1) {
    hash ^= normalized.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `p-${hash.toString(16).padStart(8, '0')}`;
}

const emptyStore = scope => ({
  version: 0,
  scope,
  updatedAt: nowIso(),
  rules: [],
  history: [],
  snapshots: [],
});

export function loadRules(scope) {
  const file = rulesFile(scope);
  if (!existsSync(file)) return emptyStore(scope);
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'));
    if (!parsed || typeof parsed !== 'object') return emptyStore(scope);
    return {
      version: Number.isFinite(parsed.version) ? parsed.version : 0,
      scope: parsed.scope ?? scope,
      updatedAt: parsed.updatedAt ?? nowIso(),
      rules: Array.isArray(parsed.rules) ? parsed.rules.filter(rule => rule && typeof rule.text === 'string') : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : [],
    };
  } catch {
    return emptyStore(scope);
  }
}

function saveRules(store) {
  ensureDir(join(evolveRoot(), 'rules'));
  const file = rulesFile(store.scope);
  const next = { ...store, updatedAt: nowIso(), version: (store.version ?? 0) + 1 };
  next.snapshots = [...(store.snapshots ?? []), { version: next.version, at: next.updatedAt, rules: store.rules }].slice(
    -RULE_SNAPSHOT_LIMIT,
  );
  const temporary = `${file}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  renameSync(temporary, file);
  return next;
}

const normalizeText = text => String(text ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

let ruleSequence = 0;
// 加进程内随机前缀：进程重启后序号归零，极端同毫秒重建也不会撞 id。
const RULE_NONCE = Math.random().toString(36).slice(2, 7);
const newRuleId = () => `r${Date.now().toString(36)}${RULE_NONCE}${(ruleSequence += 1).toString(36)}`;

/**
 * 沉淀一条规则。同一 scope 下文本重复的规则不新增，只升版本并合并证据。
 * @returns {version, rule, added} 版本号用于回滚。
 */
export function recordLesson(scope, lesson, options = {}) {
  const text = String(lesson ?? '').trim();
  if (text === '') throw new Error('lesson 不能为空：写清「当 X 时做 Y，因为 Z」');
  const store = loadRules(scope);
  const signature = normalizeText(text);
  const existing = store.rules.find(rule => normalizeText(rule.text) === signature);
  const at = nowIso();
  if (existing) {
    existing.version = (existing.version ?? 1) + 1;
    existing.uses = (existing.uses ?? 0) + (options.uses ? 1 : 0);
    existing.wins = (existing.wins ?? 0) + (options.win ? 1 : 0);
    existing.updatedAt = at;
    if (options.evidence) existing.evidence = String(options.evidence).slice(0, 400);
    existing.status = 'active';
    store.history = [...store.history, { at, action: 'bump', ruleId: existing.id, version: existing.version }].slice(
      -RULE_HISTORY_LIMIT,
    );
    const saved = saveRules(store);
    return { version: saved.version, rule: existing, added: false };
  }
  const rule = {
    id: newRuleId(),
    text: text.slice(0, 400),
    scope,
    evidence: String(options.evidence ?? '').slice(0, 400),
    createdAt: at,
    updatedAt: at,
    uses: 0,
    wins: options.win ? 1 : 0,
    version: 1,
    status: 'active',
  };
  store.rules = [...store.rules, rule].slice(-80);
  store.history = [...store.history, { at, action: 'add', ruleId: rule.id, version: 1 }].slice(-RULE_HISTORY_LIMIT);
  const saved = saveRules(store);
  return { version: saved.version, rule, added: true };
}

/** 记录一次「这条规则派上了用场 / 真的赢了一次」。 */
export function markRuleOutcome(scope, ruleId, outcome) {
  const store = loadRules(scope);
  const rule = store.rules.find(candidate => candidate.id === ruleId);
  if (!rule) return null;
  if (outcome === 'win') rule.wins = (rule.wins ?? 0) + 1;
  rule.uses = (rule.uses ?? 0) + 1;
  rule.updatedAt = nowIso();
  saveRules(store);
  return rule;
}

/** 规则排序：赢过的优先，被引用得多降权，最近更新的微加权。 */
export function rankRules(rules, max) {
  const now = Date.now();
  const scored = rules
    .filter(rule => rule && rule.status !== 'archived' && typeof rule.text === 'string' && rule.text.trim() !== '')
    .map(rule => {
      const wins = Number(rule.wins ?? 0);
      const uses = Number(rule.uses ?? 0);
      const parsed = Date.parse(rule.updatedAt ?? rule.createdAt ?? nowIso());
      // 脏时间戳让 Date.parse 返回 NaN，进而 score=NaN、排序不稳定；回退为 0。
      const ageDays = Number.isFinite(parsed) ? Math.max(0, (now - parsed) / 86400000) : 0;
      const score = 1 + wins * 2 - uses * 0.12 - Math.min(1.5, ageDays / 30);
      return { rule, score };
    })
    .sort((left, right) => right.score - left.score || String(left.rule.id).localeCompare(String(right.rule.id)));
  return scored.slice(0, max).map(entry => entry.rule);
}

/** 回滚到某个版本（用该版本保存的快照恢复规则集）。 */
export function revertRules(scope, version) {
  const store = loadRules(scope);
  const target = Number(version);
  const snapshot = [...(store.snapshots ?? [])].reverse().find(entry => Number(entry.version) === target);
  if (!snapshot) {
    throw new Error(`找不到版本 ${version} 的规则快照；可用版本：${(store.snapshots ?? []).map(entry => entry.version).join(', ') || '无'}`);
  }
  const restored = {
    ...store,
    rules: snapshot.rules,
    history: [...store.history, { at: nowIso(), action: 'revert', version: target }].slice(-RULE_HISTORY_LIMIT),
  };
  const saved = saveRules({ ...restored, version: store.version });
  return { version: saved.version, restored: snapshot.rules.length, from: target };
}

// ─────────────────────────────── 检测器 ───────────────────────────────

export const WRITE_TOOLS = new Set([
  'computer_click',
  'computer_type',
  'computer_key',
  'computer_paste',
  'computer_drag',
  'computer_scroll',
  'computer_actions',
  'computer_launch',
  'computer_stop',
  'browser_actions',
  'write',
  'edit',
  // 宿主内建的「能改文件/跑命令/派生代理/装插件」工具。旧集合漏掉它们，
  // 硬拦截只拦住 computer_*/write，模型换 ops_bash 就绕过去了（审计 P1-7）。
  'ops_bash',
  'subagent',
  'subagent_fork',
  'workflow',
  'plugin_manager',
  'present',
  'dsh_im_return_file',
  // Univer / 浏览器插件里会改文档或页面状态的入口；inspect/status/screenshot 等只读入口不列。
  'univer_execute',
  'univer_import',
  'univer_unit',
  'univer_worktree',
  'univer_compile_svg',
  'univer_print_pdf',
  'univer_new',
  'bsk_interact',
  'bsk_session',
  'bsk_page',
  'bsk_tabs',
  'bsk_assist',
]);

const OBSERVE_TOOLS = new Set([
  'computer_screenshot',
  'computer_ui',
  'computer_windows',
  'computer_clipboard',
  'browser_state',
  'read',
  'read_image',
  'ops_inspect_local_file',
  'ops_grep',
  'ops_glob',
]);

const signatureOf = call => {
  if (!call) return '';
  const args = call.args ?? call.input;
  let payload = '';
  try {
    payload = args === undefined || args === null ? '' : JSON.stringify(args).slice(0, 200);
  } catch {
    payload = '';
  }
  const name = String(call.name ?? '?');
  // 无参数的纯观察类工具（如多次 computer_screenshot）被连续调用是正常的取证动作，
  // 不应仅凭工具名重复就判为「原地打转」。返回一个带序号的空签名占位会让 spin 统计
  // 把它们算进去；这里直接返回空串让调用方跳过。
  if (payload === '' && OBSERVE_TOOLS.has(name)) return '';
  return `${name}${payload}`;
};

/**
 * 纯函数检测器。全部输入都是普通数据，便于单测。
 * @param activity 近期工具调用（时间升序）：{name, ok, args, at}
 * @returns {code, detail}[]，最多 2 条（避免一次塞太多）。
 */
export function detect({ activity, softFailures = 0, config = {} }) {
  const hits = [];
  const score = {
    repeatFailure: Math.max(2, Number(config.hardBlockAfter ?? 3)),
    spin: 3,
    // 连续写入未回读的软提示阈值。这是注入式提示，不会硬拦截；保持 2 次即报，
    // 让模型在批量动作前养成回读习惯（v0.1.3 之前此值定义了却未使用）。
    unverifiedWrite: 2,
  };
  const recent = Array.isArray(activity) ? activity.slice(-14) : [];

  // 1. 重复失败：同一工具「连续」失败达到阈值（尾部窗口，不允许中间夹着成功）。
  const tail = recent.slice(-score.repeatFailure);
  const lastCall = tail[tail.length - 1];
  const sameTool = String(lastCall?.name ?? '?');
  const consecutive = tail.length === score.repeatFailure
    && tail.every(call => call && call.ok === false && String(call.name ?? '?') === sameTool);
  if (consecutive) {
    hits.push({
      code: 'repeatFailure',
      detail: `${sameTool} 连续失败 ${tail.length} 次：${String(lastCall?.error ?? '原因未知').slice(0, 180)}`,
    });
  }

  // 2. 原地打转：最近 10 次里同一个签名重复出现。
  const window = recent.slice(-10);
  const counts = new Map();
  for (const call of window) {
    const signature = signatureOf(call);
    if (signature === '') continue;
    counts.set(signature, (counts.get(signature) ?? 0) + 1);
  }
  for (const count of counts.values()) {
    if (count >= score.spin) {
      hits.push({ code: 'spin', detail: `同一个调用在最近 ${window.length} 次里重复了 ${count} 次，画面/状态没有变化` });
      break;
    }
  }

  // 3. 未验证写入：写入之后没有回读就继续写入。
  let pendingWrite = '';
  for (const call of recent) {
    const name = String(call?.name ?? '');
    if (OBSERVE_TOOLS.has(name)) {
      pendingWrite = '';
      continue;
    }
    if (!WRITE_TOOLS.has(name)) continue;
    // 失败或明确未成功的写操作没有真正落地，不算「已写入未验证」；
    // 它们由第 1 条 repeatFailure 负责，避免分类错误给出误导性纠错建议。
    if (call && call.ok === false) continue;
    if (pendingWrite !== '') {
      hits.push({
        code: 'unverifiedWrite',
        detail: `写入 ${pendingWrite} 之后没有回读验证，就继续写入 ${name}；动作失效时你无法区分「没生效」和「生效了但视图没刷新」`,
      });
      break;
    }
    pendingWrite = name;
  }

  // 4. 软失败堆积：工具结果不是硬错误但一直在降级（例如超时、空结果）。
  if (softFailures >= 3) {
    hits.push({ code: 'softFailures', detail: `连续 ${softFailures} 次工具结果降级（超时/空/部分失败），换一条通道或换一个假设` });
  }

  return hits.slice(0, 2);
}
