/**
 * 会话内运行时（预设行 `evolve-runtime`）：这是本插件与 deep-ptc 的真正差异所在。
 *
 * 三件事：
 * 1. `evolve` 工具 —— 账本 / 自检 / 反思 / 规则 / 临时重写检测器。
 * 2. 每步注入 —— `[EVOLVE 进程]` 段（计划进度 + 最近教训 + 规则）与 `[EVOLVE 纠错]`
 *    块（检测器命中时）。注入走 systemPrompt 的 section，天然只作用于本会话。
 * 3. 检测器 —— 从会话事件与工具回执里读近期活动，命中就记账、注入纠错，连续命中
 *    升级为「只允许 evolve」的软硬拦截（硬拦截用 tools.guard，签名不匹配时自动降级）。
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readTask } from './task-card.mjs';
import { formatHandoff } from './handoff.mjs';
import { sessionKeyOf, resolveCwd } from './session-util.mjs';
import { normalizeConfig } from './config.mjs';
import { createResolver } from './resolve.mjs';
import {
  appendLedger,
  detect,
  ledgerState,
  isDoneStatus,
  loadRules,
  nowIso,
  pruneLedgers,
  rankRules,
  recordLesson,
  markRuleOutcome,
  revertRules,
  scopeForCwd,
  WRITE_TOOLS,
} from './state.mjs';
import { dshHome, evolveRoot, workspaceDir } from './paths.mjs';
import { buildContract } from './persona.mjs';
import {
  WRAPPED_TOOLS,
  WAIT_TOOLS,
  inspectCall,
  guardDecision,
  createWaitRegistry,
  waitResult,
  limitFailure,
  ASK_TOOLS,
} from './waits.mjs';

export const name = 'evolve-runtime';
// 只声明真正必需的服务。Cordis 里直接访问未 inject 的服务是**抛错**而不是 undefined
// （真机报过 "cannot get property commands without inject"），所以可选服务一律走
// `ctx.get('名称')` 取值：拿不到就跳过，绝不让整行挂不起来。
export const inject = ['tools', 'systemPrompt'];

const SECTION_NAME = 'evolve-ptc:process';
const SECTION_ORDER = 10196;
const TOOL_NAME = 'evolve';
const MAX_RESULT = 4096;
/**
 * 硬拦截的有效期。检测器是「看最近活动」的无状态判断，同一批失败会在随后每一步重复命中；
 * 拦截因此必须有出口：到点自动解除，绝不把会话永久锁死（v0.1.0 就是栽在这里）。
 */
const BLOCK_MS = 120_000;
const ACTIVITY_LIMIT = 40;

const describe = error => (error instanceof Error ? error.message : String(error));

const clip = (value, limit) => {
  const text = String(value ?? '');
  return text.length <= limit ? text : `${text.slice(0, Math.max(0, limit - 1))}…`;
};

const STATUS_MARK = { done: '✔', failed: '✘', blocked: '!', todo: '○', doing: '▶', note: '·' };

function markOf(status) {
  if (isDoneStatus(status)) return '✔';
  return STATUS_MARK[String(status ?? 'todo').toLowerCase()] ?? '·';
}

const SECTION_LIMIT = 1200;
const oneLine = (text, limit) => clip(String(text).replace(/\s+/g, ' ').trim(), limit);

function planOutline(state, compact = false) {
  const visible = state.total > 32 ? state.steps.filter(step => !isDoneStatus(step.status)) : state.steps;
  return {
    heading: state.hasPlan && state.total ? `计划 ${state.done}/${state.total}` : '',
    count: visible.length,
    rows: visible.slice(0, 32).map(step => {
      const id = compact ? oneLine(step.id, 24) : step.id;
      const title = compact ? oneLine(step.title, 60) : clip(step.title, 60);
      return `  ${markOf(step.status)} ${id}. ${title}`;
    }),
  };
}

/** 从会话事件里尽力还原「最近用过哪些工具、成功与否」。拿不到就返回空数组。 */
function readSessionActivity(agent) {
  const session = agent?.session;
  let events = null;
  try {
    if (typeof session?.snapshotEvents === 'function') {
      // snapshotEvents(from, toExclusive)：第二参是序号上界，不是条数。
      // 取会话尾部，而不是永远取开头（后者会随时间冻结在开场）。
      const end = Number.isFinite(session.seq) ? session.seq : 0;
      const start = Math.max(0, end - ACTIVITY_LIMIT * 8);
      events = session.snapshotEvents(start, end);
    } else {
      events = session?.events;
    }
  } catch {
    events = null;
  }
  if (!Array.isArray(events)) return [];
  const calls = [];
  const byId = new Map();
  for (const event of events) {
    if (!event || typeof event !== 'object') continue;
    const type = String(event.type ?? '');
    const data = event.data && typeof event.data === 'object' ? event.data : {};
    if (type === 'tool/call') {
      const callId = data.callId ?? data.id ?? data.call?.id;
      const toolName = data.name ?? data.call?.name ?? data.tool ?? data.toolName;
      const rawArgs = data.arguments ?? data.args ?? data.call?.input;
      let args = rawArgs;
      if (typeof rawArgs === 'string') {
        try {
          args = JSON.parse(rawArgs);
        } catch {
          args = rawArgs;
        }
      }
      if (typeof toolName === 'string') {
        const entry = { id: callId, name: toolName, args, at: event.at ?? event.time, ok: undefined, error: undefined };
        calls.push(entry);
        if (callId !== undefined) byId.set(String(callId), entry);
      }
    } else if (type === 'tool/result') {
      // 宿主的 tool/result 把 callId/isError 放在 data.message 下；
      // 测试桩/旧版本可能放在顶层，两种都认。
      const message = data.message && typeof data.message === 'object' ? data.message : {};
      const callId = message.source?.callId ?? message.callId ?? data.callId ?? data.id;
      const failed = Boolean(
        message.isError ?? data.isError ?? data.error ?? data.result?.isError ?? data.result?.error ?? data.outcome === 'error',
      );
      const rawError = data.error?.message ?? message.error ?? (typeof data.error === 'string' ? data.error : undefined) ?? data.result?.error;
      const errorText = rawError;
      let entry = callId === undefined ? undefined : byId.get(String(callId));
      if (!entry && callId === undefined) {
        // 没有 callId 时只认「最近一个同名且还没结果」的调用，绝不贴给数组最后一个。
        const resultName = message.name ?? data.name ?? data.toolName;
        for (let index = calls.length - 1; index >= 0; index -= 1) {
          const candidate = calls[index];
          if (candidate.ok === undefined && (resultName === undefined || candidate.name === resultName)) {
            entry = candidate;
            break;
          }
        }
      }
      if (entry) {
        entry.ok = !failed;
        entry.error = errorText;
      }
    }
  }
  // 保留 id（callId）：检测器用它做「活动批次签名」，区分新一批失败与同一批被重复看见，
  // 不依赖可能被宿主固定的时间戳。
  return calls.slice(-ACTIVITY_LIMIT).map(call => ({ id: call.id, name: call.name, args: call.args, ok: call.ok, error: call.error, at: call.at }));
}

const looksLikeFailure = result => {
  if (result === null || result === undefined) return false;
  // 部分工具失败时返回的是一句错误文本而非对象；不能一律当成功，否则
  // 重复失败检测与软失败计数全部漏判（v0.1.3 实测）。
  if (typeof result === 'string') return /\b(error|failed|failure|exception|timeout|timed\s*out)\b/i.test(result);
  if (typeof result !== 'object') return false;
  if (result.isError === true || result.error) return true;
  const status = String(result.status ?? result.outcome ?? '');
  return status === 'error' || status === 'failed';
};

export async function apply(ctx, rawConfig) {
  const config = normalizeConfig(rawConfig);
  // 官方 PTC 若移除了 persona 行，派生层会置这个标记，由本行兜底注入同一份工作契约，
  // 这样上游「删模块/改名字」都不会让已有会话丢掉契约。
  const contractFallback = Boolean(rawConfig?.contractFallback);
  // 活跃等待登记表：tools/execute 挂 deadline 时登记，用户插话时按会话释放。
  const waitRegistry = createWaitRegistry();
  // 借鉴 deep-ptc：只认真实用户消息；插话后标记「未读」，期间拒绝再次等待，
  // 消息被认领（claimed）或超时后自动清除，避免宿主不发 claimed 时把会话卡死。
  const pendingUserInput = new Map();
  const pendingTtlMs = Math.max(30_000, config.foregroundSeconds * 2000);
  const hasPendingUserInput = sid => {
    const at = pendingUserInput.get(sid);
    if (at === undefined) return false;
    if (Date.now() - at > pendingTtlMs) {
      pendingUserInput.delete(sid);
      return false;
    }
    return true;
  };
  // 同一个 run_code 程序对同一后台 job 的轮询计数（防忙轮询）。
  const polls = new Map();
  const countPoll = (sid, rootCallId, jobId) => {
    if (rootCallId === undefined) return 0;
    const key = `${sid}\u0000${String(rootCallId)}\u0000${String(jobId ?? '')}`;
    const count = (polls.get(key) ?? 0) + 1;
    polls.delete(key);
    polls.set(key, count);
    if (polls.size > 500) polls.delete(polls.keys().next().value);
    return count;
  };
  const log = ctx.logger ?? console;
  const agentRef = { current: null };
  let sectionDispose = null;
  let sectionInstalled = false;
  let toolDispose = null;
  let registrationError = null;

  // preset 的 ctx 是全局单份（activate 只建一个 scope），apply 只执行一次，
  // 所有会话共享它。检测器 / 硬拦截状态必须按 sessionId 分桶，否则会话 A 的
  // 连续失败会锁死会话 B 的写操作（v0.1.3 实测架构风险）。
  const emptyBucket = () => ({
    activity: [],
    stepCount: 0,
    progress: null,
    strikes: new Map(),
    // 证据指纹：同一次失败在后续每一步被重复看见时不再重复计数（v0.1.0 致命 bug）。
    hitEvidence: new Map(),
    block: { active: false, code: '', since: 0, hits: 0, cleared: 0 },
    lastCorrection: null,
    softFailures: 0,
  });
  const buckets = new Map();
  let activeSid = 'unbound';
  const bucketFor = sid => {
    const key = sid || 'unbound';
    let value = buckets.get(key);
    if (value) {
      // 命中时移到末尾维持 LRU：防止持续活跃的会话在桶满时被误淘汰。
      buckets.delete(key);
      buckets.set(key, value);
      return value;
    }
    value = emptyBucket();
    buckets.set(key, value);
    // 防止长期运行内存无限增长：超过 128 个会话淘汰最久未用的一个，
    // 但绝不淘汰当前活跃会话（它可能正持有硬拦截状态）。
    if (buckets.size > 128) {
      const oldest = buckets.keys().next().value;
      if (oldest !== key && oldest !== activeSid) buckets.delete(oldest);
      else if (buckets.size > 129) buckets.delete(oldest);
    }
    return value;
  };

  function clearBlock(b, reason) {
    if (!b.block.active) return;
    b.block.active = false;
    b.block.code = '';
    b.block.hits = 0;
    b.block.since = 0;
    b.block.cleared = Date.now();
    log.warn?.(`[evolve-ptc] 硬拦截解除（会话 ${b.sid ?? 'unbound'}）：${reason}`);
  }

  try {
    if (config.ledgerRetentionDays > 0) pruneLedgers(config.ledgerRetentionDays);
  } catch {
    // 清理失败不影响会话。
  }

  // 工具执行自带 agent：并发会话共享同一个插件进程，不能只看 process 级的 agentRef。
  const agentFor = exec => exec?.agent ?? (exec?.session?.id ? { session: exec.session } : agentRef.current);
  const sessionId = exec => sessionKeyOf(agentFor(exec), exec);
  const scope = exec => scopeForCwd(resolveCwd(agentFor(exec), exec));
  // 取当前会话的桶并标记为活跃（section / guard 用最近活跃会话）。
  const currentBucket = exec => {
    const sid = exec ? sessionId(exec) : activeSid;
    activeSid = sid;
    const b = bucketFor(sid);
    b.sid = sid;
    return b;
  };

  function invalidateRules(key) {
    for (const b of buckets.values()) {
      if (b.progress?.scope === key) b.progress = null;
    }
  }

  function activity(exec, b) {
    // 实时监听器先看到「本次调用」，且保留参数（spin 需要参数签名）；会话事件在
    // 步骤结束后才落盘，只作为监听器没收到事件时的历史兜底。
    if (b.activity.length > 0) return b.activity.slice(-ACTIVITY_LIMIT);
    return readSessionActivity(agentFor(exec));
  }

  // ── 每步注入 ────────────────────────────────────────────────────────────
  // 只缓存分行后的材料。插话和拦截随时可能变化，每次组装都要重新算剩余空间。
  function progressFor(exec, id, b) {
    const key = scope(exec);
    if (config.injectionEvery > 1 && b.progress?.scope === key) return b.progress;
    const state = ledgerState(id, Infinity);
    const plan = planOutline(state, true);
    plan.heading ||= '计划：未登记（开工先 evolve({action:"plan", steps:[...]})）';
    const notes = [];
    if (state.phase) notes.push(`阶段：${oneLine(state.phase, 100)}`);
    if (state.lessons.length) notes.push(`最近教训：${oneLine(state.lessons.at(-1), 160)}`);
    const ranked = config.rulesInjection ? rankRules(loadRules(key).rules, config.maxRules) : [];
    const rules = ranked.slice(0, 5).map(rule => `  - ${oneLine(rule.text, 120)}`);
    if (rules.length) notes.push(`规则（${ranked.length}）：`, rules.shift());
    b.progress = { scope: key, plan, notes, rules };
    return b.progress;
  }

  function buildSectionText(exec) {
    if (!config.processInjection) return '';
    const id = sessionId(exec);
    if (id === 'unbound') return '';
    const b = bucketFor(id);
    const parts = ['[EVOLVE 进程]'];
    if (config.waitGuards) {
      parts.push(
        `等待上限：命令/单次等待 ${config.foregroundSeconds}s 自动转后台 job · 暂停 ≤${config.maxPauseSeconds}s · 提问 ≤${config.askTimeoutSeconds}s · 单程序轮询 ≤${config.maxPollsPerProgram} 次 · 插话即结束等待` +
          `${waitRegistry.total() > 0 ? `（当前 ${waitRegistry.total()} 个等待）` : ''}`,
      );
      if (hasPendingUserInput(id)) parts.push('【用户新消息】用户刚插入消息，先读取并处理，不要再次等待 job_output；后台 job 完成时会通知你。');
    }
    if (b.block.active) {
      const left = Math.max(0, Math.round((b.block.since + BLOCK_MS - Date.now()) / 1000));
      parts.push(
        `【硬拦截】检测器 ${b.block.code} 连续命中 ${b.block.hits} 次：写操作已暂停（读操作照常），先 evolve({action:"reflect", lesson:"..."}) 写下根因与下一步；${left}s 后自动解除。`,
      );
    }
    if (registrationError) {
      parts.push(`【工具注册失败】evolve 工具不存在（${oneLine(registrationError, 160)}）。先修插件/重启 DSH，不要反复调用不存在的工具。`);
    }

    // 先留出阶段、最近教训、最高分规则、第一步及省略提示，再按整行填入其余内容。
    const { plan, notes, rules } = progressFor(exec, id, b);
    const omitted = n => n > 0 ? `  另有 ${n} 步未展开` : '';
    let room = SECTION_LIMIT - [...parts, plan.heading, ...notes].join('\n').length;
    if (b.lastCorrection && b.lastCorrection.at > Date.now() - 15 * 60 * 1000) {
      const reserve = plan.rows.length ? plan.rows[0].length + omitted(plan.count - 1).length + 2 : 0;
      const label = `【纠错】${b.lastCorrection.code}：`;
      const limit = Math.min(320, room - reserve - label.length - 1);
      const correction = label + oneLine(b.lastCorrection.detail, limit);
      parts.push(correction);
      room -= correction.length + 1;
    }
    const rows = plan.rows.slice();
    const extra = rules.slice();
    for (const line of [...rows, ...extra]) room -= line.length + 1;
    while (rows.length || extra.length) {
      const more = omitted(plan.count - rows.length);
      if (room >= (more ? more.length + 1 : 0)) break;
      // 计划过长时优先保留前三步；仍放不下，再从低分规则开始让位。
      const removed = rows.length > 3 || !extra.length ? rows.pop() : extra.pop();
      room += removed.length + 1;
    }
    return [...parts, plan.heading, ...rows, omitted(plan.count - rows.length), ...notes, ...extra].filter(Boolean).join('\n');
  }

  // 段只注册一次：text 是函数，宿主在每次 assemble 时按当前 agent 求值。
  // 旧实现把「最近一次会话的文本」缓存到模块级 lastSectionText，再销毁/重注册；
  // 预设树是跨 Agent 共享的，这会把 A 会话的计划注入到 B 会话（v0.1.3 实测）。
  function installSection(exec) {
    if (exec) activeSid = sessionId(exec);
    if (sectionInstalled) return;
    try {
      sectionDispose = ctx.systemPrompt.section({
        name: SECTION_NAME,
        order: SECTION_ORDER,
        text: context => {
          return buildSectionText(context?.agent || context?.session?.id ? context : null);
        },
      });
      sectionInstalled = true;
    } catch (error) {
      sectionDispose = null;
      sectionInstalled = false;
      log.warn?.(`[evolve-ptc] 注入 [EVOLVE 进程] 失败：${describe(error)}`);
    }
  }

  // ── 检测 ────────────────────────────────────────────────────────────────
  function runDetectors(exec, { record = true } = {}) {
    const b = currentBucket(exec);
    const recent = activity(exec, b);
    const last = recent[recent.length - 1];
    // 最近一次动作成功了 = 有进展：清零升级计数，别让一次历史失败把会话永久顶在悬崖边。
    // check 是只读查询（record=false）：不写 strikes/纠错/硬拦截，也不清计数。
    if (record && last && last.ok !== false && b.strikes.size > 0) b.strikes.clear();
    const hits = detect({
      activity: recent,
      config,
      softFailures: b.softFailures,
    });
    if (!record) return hits;
    for (const hit of hits) {
      // 证据指纹：这次命中来自「哪一批活动」。用 callId 序列（而非时间戳）做签名——
      // 工具每次调用都有唯一 id，新一批失败 id 变、算新的一次；同一批失败在后续每步
      // 被重复看见时 id 不变、不重复计数（v0.1.0 每步都自增曾把工具全锁死）。时间戳
      // 可能被宿主固定，不能作为唯一依据（固定时同批失败永远只计 1 次，拦截升级不了）。
      const batchSignature = recent.map(item => {
        if (item.id !== undefined && item.id !== null) return `id:${item.id}`;
        // 监听器来源没有 callId：用名称+结果+参数摘要兜底。
        let args = '';
        try { args = item.args === undefined ? '' : JSON.stringify(item.args); } catch { args = '?'; }
        return `${item.name ?? '?'}:${item.ok === false ? 'F' : item.ok === true ? 'S' : '?'}:${args.slice(0, 64)}`;
      }).join('|');
      const evidence = `${hit.code}|${batchSignature}`;
      const fresh = b.hitEvidence.get(hit.code) !== evidence;
      b.hitEvidence.set(hit.code, evidence);
      const count = fresh ? (b.strikes.get(hit.code) ?? 0) + 1 : (b.strikes.get(hit.code) ?? 1);
      b.strikes.set(hit.code, count);
      if (record && fresh) {
        try {
          appendLedger(sessionId(exec), { k: 'signal', code: hit.code, detail: clip(hit.detail, 400), count });
        } catch {
          // 记账失败不影响注入。
        }
      }
      b.lastCorrection = { code: hit.code, detail: hit.detail, at: Date.now() };
      // 只有「同一工具连续失败」这种无歧义信号才升级为硬拦截；其余命中只注入纠错提示。
      // 必须尊重 config.correctiveBlocks：用户显式关闭后，check/preStep 都不许再升级拦截，
      // 否则状态面板写「不拦截任何工具」而实际把会话锁死（v0.1.3 实测矛盾）。
      if (
        config.correctiveBlocks
        && hit.code === 'repeatFailure' && fresh && count >= config.hardBlockAfter && !b.block.active
      ) {
        b.block.active = true;
        b.block.code = hit.code;
        b.block.since = Date.now();
        b.block.hits = count;
        log.warn?.(`[evolve-ptc] 检测器 ${hit.code} 连续命中 ${count} 次，已升级为硬拦截（只拦写操作，${BLOCK_MS / 1000}s 后自动解除）`);
      } else if (b.block.active) {
        b.block.hits = Math.max(b.block.hits, count);
      }
    }
    if (hits.length > 0) installSection();
    return hits;
  }

  // ── evolve 工具的实现 ───────────────────────────────────────────────────
  function renderStatus(exec) {
    const id = sessionId(exec);
    const state = ledgerState(id, Infinity);
    const store = loadRules(scope(exec));
    const cachedRules = rankRules(store.rules, config.maxRules);
    const lines = [];
    lines.push(`# EVOLVE 状态`);
    lines.push(`会话：${id}`);
    lines.push(`作用域：${scope(exec)}（规则 ${store.rules?.length ?? 0} 条，版本 v${store.version ?? 0}）`);
    lines.push(`执行环境：${config.environment}${config.shellExecutable ? ` / ${config.shellExecutable}` : ''}`);
    lines.push(`前台阈值：${config.foregroundSeconds}s · 停滞阈值：${config.stallSeconds}s · 创造模式：${config.creationMode ? '开' : '关'}`);
    lines.push(
      `等待包装：${config.waitGuards
        ? `开（命令/单次等待 ${config.foregroundSeconds}s → 后台 job；暂停 ≤${config.maxPauseSeconds}s；提问 ≤${config.askTimeoutSeconds}s；单程序轮询 ≤${config.maxPollsPerProgram} 次；插话释放 ${config.abortOnUserInput ? '开' : '关'}；活跃等待 ${waitRegistry.total()}）`
        : '关（waitGuards=false，不改写参数、不挂 deadline）'}`,
    );
    lines.push(`工具面：${config.strictSurface ? '严格继承官方 PTC（不追加行）' : '含创造模式增量行'}${contractFallback ? ' · persona 缺失，工作契约由运行时兜底注入' : ''}`);
    lines.push(`纠错拦截：${config.correctiveBlocks ? `开（连续 ${config.hardBlockAfter} 次升级，${Math.round(BLOCK_MS / 1000)}s 自动解除）` : '关（correctiveBlocks=false，不拦截任何工具）'}`);
    if (registrationError) lines.push(`工具注册：失败（${clip(registrationError, 200)}）`);
    const plan = planOutline(state);
    lines.push(plan.heading || '计划：未登记', ...plan.rows);
    if (state.phase) lines.push(`阶段：${state.phase}`);
    if (state.lastNoteAt) lines.push(`最近记账：${state.lastNoteAt}`);
    if (cachedRules.length > 0) {
      lines.push(`规则：`);
      for (const rule of cachedRules) lines.push(`  - [${rule.id}] ${clip(rule.text, 120)}（赢 ${rule.wins ?? 0}/用 ${rule.uses ?? 0}）`);
    }
    if (bucketFor(id).block.active) lines.push(`硬拦截：${bucketFor(id).block.code} 生效中（先 reflect）`);
    lines.push(`工作区：${workspaceDir(config)}`);
    return clip(lines.join('\n'), MAX_RESULT);
  }

  function renderHandoff(exec) {
    const id = sessionId(exec);
    const task = readTask(id);
    return formatHandoff(ledgerState(id, Infinity), task?.sessionId === id ? task : null);
  }

  function renderCheck(exec) {
    // 自检是只读查询：不能因为看一眼就把命中写进账本、升级硬拦截（审计 P2-9）。
    const hits = runDetectors(exec, { record: false });
    const state = ledgerState(sessionId(exec), Infinity);
    const open = state.steps.filter(step => !isDoneStatus(step.status));
    const lines = ['# EVOLVE 自检'];
    if (hits.length === 0) lines.push('检测器：未命中（没有重复失败、原地打转、未验证写入）。');
    for (const hit of hits) {
      lines.push(`- ${hit.code}：${hit.detail}`);
      lines.push(`  处置：停下当前路径 → 说出根因 → 换一个可验证的假设`);
    }
    if (open.length > 0) {
      lines.push(`未完成步骤：${open.map(step => `${step.id}.${clip(step.title, 30)}`).join(' / ')}`);
    }
    if (state.lastNoteAt) lines.push(`最近记账：${state.lastNoteAt}；超过 10 分钟没记账就先记一条。`);
    else if (state.hasPlan) lines.push('提示：计划已登记但一条 note 都没有，进度对用户不可见。');
    return clip(lines.join('\n'), MAX_RESULT);
  }

  function handlePlan(args, exec) {
    const raw = Array.isArray(args.steps) ? args.steps : [];
    const steps = raw
      .map((step, index) => {
        if (typeof step === 'string') return { id: String(index + 1), title: step.trim(), status: 'todo' };
        if (step && typeof step === 'object') {
          return {
            id: String(step.id ?? index + 1),
            title: String(step.title ?? step.text ?? step.step ?? `步骤 ${index + 1}`).trim(),
            status: String(step.status ?? 'todo'),
          };
        }
        return null;
      })
      .filter(step => step && step.title !== '');
    if (steps.length === 0 && typeof args.text === 'string' && args.text.trim() !== '') {
      steps.push({ id: '1', title: args.text.trim(), status: 'doing' });
    }
    if (steps.length === 0) return '计划为空：steps 传 ["侦察","实现","验证"] 这种数组，或 text 传一句话。';
    appendLedger(sessionId(exec), { k: 'plan', steps });
    bucketFor(sessionId(exec)).progress = null;
    installSection(exec);
    const next = steps.find(step => !isDoneStatus(step.status));
    return clip(
      [`# 计划已登记（${steps.length} 步）`, ...steps.map((step, index) => `  ${index + 1}. ${step.title}`), next ? `下一步：${next.title}` : '全部完成，可以收尾。'].join('\n'),
      MAX_RESULT,
    );
  }

  function handleNote(args, exec) {
    // 会话键必须与硬拦截升级路径（currentBucket/sessionId）口径一致，都是 exec.agent 优先；
    // 若这里用 agentRef.current 优先，并发下会清错桶，完成态记账解不开真正的拦截。
    const id = sessionId(exec);
    const state = ledgerState(id, Infinity);
    const requestedStep = String(args.step ?? args.name ?? '').trim() || (state.steps.find(candidate => !isDoneStatus(candidate.status))?.id ?? '');
    // 账本以步骤 id 为键；note 允许传标题，这里先映射回 id，否则完成态永远对不上计划步骤。
    const matchedStep = state.steps.find(candidate => candidate.id === requestedStep || candidate.title === requestedStep);
    const step = matchedStep ? matchedStep.id : requestedStep;
    const status = String(args.status ?? (args.evidence ? 'done' : 'note')).trim();
    if (step === '') return 'note 需要 step（步骤 id 或标题）或先 evolve({action:"plan"}) 登记计划。';
    appendLedger(id, {
      k: 'note',
      step,
      status,
      evidence: clip(args.evidence ?? args.detail ?? '', 400),
    });
    bucketFor(id).progress = null;
    // 只有「完成态 + 非空证据」才算真实进展；note/phase 这类无证据记账不能当逃生门，
    // 否则硬拦截被一句空 note 化解（v0.1.3 实测）。
    const evidence = clip(args.evidence ?? args.detail ?? '', 400);
    if (isDoneStatus(status) && evidence.trim() !== '') {
      const b = bucketFor(id);
      b.strikes.clear();
      clearBlock(b, '完成态且有证据的记账后清零');
    }
    installSection(exec);
    return clip(`已记账：步骤 ${step} → ${status}${evidence ? `\n证据：${evidence}` : '\n证据为空——记账要写可复核的东西（命令、路径、回执要点）。'}`, MAX_RESULT);
  }

  function handleReflect(args, exec) {
    const lesson = String(args.lesson ?? args.text ?? '').trim();
    if (lesson === '') return 'reflect 需要 lesson：写成「当 X 时做 Y，因为 Z」。';
    // 规则必须写到「注入时读取的那个作用域」，否则模型以为记住了、下一轮却看不到。
    // args.scope 只作为诊断提示，不改变落盘位置（审计 P1-5）。
    const targetScope = scope(exec);
    const requestedScope = typeof args.scope === 'string' && args.scope.trim() !== '' ? args.scope.trim() : '';
    const result = recordLesson(targetScope, lesson, { evidence: args.evidence ?? args.detail ?? '' });
    invalidateRules(targetScope);
    appendLedger(sessionId(exec), {
      k: 'reflect',
      lesson: clip(lesson, 400),
      scope: targetScope,
      evidence: clip(args.evidence ?? args.detail ?? '', 400),
    });
    const b = bucketFor(sessionId(exec));
    b.strikes.clear();
    clearBlock(b, 'reflect 后清零');
    b.lastCorrection = null;
    installSection(exec);
    return clip(
      [
        `# 教训已沉淀（规则库 v${result.version}）`,
        `规则：[${result.rule.id}] ${clip(result.rule.text, 200)}`,
        result.added ? '新规则：已加入，后续会话会自动注入。' : '同类规则已存在：已升版本并合并证据。',
        requestedScope && requestedScope !== targetScope
          ? `注意：args.scope=${requestedScope} 不改变落盘位置；规则写入注入作用域 ${targetScope}，否则下一轮读不到。`
          : '',
        '拦截已解除，可以继续。',
      ].join('\n'),
      MAX_RESULT,
    );
  }

  function handleRules(args, exec) {
    const op = String(args.op ?? 'list');
    if (op === 'revert') {
      const version = Number(args.version);
      if (!Number.isFinite(version)) return 'rules revert 需要 version（见 evolve({action:"rules"}) 输出里的版本号）。';
      const result = revertRules(scope(exec), version);
      invalidateRules(scope(exec));
      installSection(exec);
      return `规则库已回滚到 v${result.from}（当前写入为 v${result.version}，恢复 ${result.restored} 条规则）。`;
    }
    if (op === 'mark') {
      const ruleId = String(args.ruleId ?? '').trim();
      if (ruleId === '') return 'rules mark 需要 ruleId。';
      const rule = markRuleOutcome(scope(exec), ruleId, String(args.outcome ?? 'used'));
      if (!rule) return `找不到规则 ${ruleId}。`;
      invalidateRules(scope(exec));
      return `已记录：${rule.id} 赢 ${rule.wins ?? 0}/用 ${rule.uses ?? 0}。`;
    }
    const store = loadRules(scope(exec));
    const ranked = rankRules(store.rules ?? [], Math.max(config.maxRules, 12));
    if (ranked.length === 0) return `作用域 ${scope(exec)} 还没有规则。修好问题后 evolve({action:"reflect", lesson:"..."}) 沉淀第一条。`;
    return clip(
      [
        `# 规则库 v${store.version ?? 0}（作用域 ${scope(exec)}，注入前 ${config.maxRules} 条）`,
        ...ranked.map((rule, index) => `${index + 1}. [${rule.id}] ${clip(rule.text, 200)}（赢 ${rule.wins ?? 0}/用 ${rule.uses ?? 0}，v${rule.version ?? 1}）`),
        `回滚：evolve({action:"rules", op:"revert", version:<版本>})；标记有效：evolve({action:"rules", op:"mark", ruleId:"r..", outcome:"win"})`,
      ].join('\n'),
      MAX_RESULT,
    );
  }

  async function handlePlugin(args, exec) {
    if (!config.creationMode) return '创造模式已关闭：设置里打开 creationMode 后再用。';
    let creation;
    try {
      // install.mjs 是 creation.mjs 的宿主适配层：造/验/试跑之外，补上「装 + 回滚 + 体检」。
      creation = await import('./install.mjs');
    } catch (error) {
      return `创造模式模块加载失败：${describe(error)}`;
    }
    const cwd = resolveCwd(exec?.agent ?? agentRef.current, exec);
    const base = { cwd, workspace: workspaceDir(config), config, logger: log, scope: scope(exec), ctx };
    const op = String(args.op ?? 'list');
    try {
      if (op === 'new') return clip(await creation.scaffold({ ...base, template: args.template, name: args.name, path: args.path, overwrite: args.overwrite === true, text: args.detail }), MAX_RESULT);
      if (op === 'validate') return clip(await creation.validateBundle({ ...base, path: args.path ?? args.name }), MAX_RESULT);
      if (op === 'test') return clip(await creation.smokeTest({ ...base, path: args.path ?? args.name }), MAX_RESULT);
      if (op === 'install') return clip(await creation.installBundle({ ...base, path: args.path ?? args.name, autoRollback: config.autoRollback }), MAX_RESULT);
      if (op === 'doctor') return clip(await creation.profileDoctor({ ...base, path: args.path ?? args.name }), MAX_RESULT);
      if (op === 'rollback') return clip(await creation.rollback({ ...base, path: args.path ?? args.name }), MAX_RESULT);
      if (op === 'list') return clip(await creation.listWorkspace(base), MAX_RESULT);
      return 'plugin 的 op 只接受 new | validate | test | install | doctor | rollback | list。';
    } catch (error) {
      return clip(`plugin ${op} 失败：${describe(error)}`, MAX_RESULT);
    }
  }

  async function handle(args, exec) {
    const action = String(args?.action ?? 'status');
    if (action === 'status') return renderStatus(exec);
    if (action === 'handoff') return renderHandoff(exec);
    if (action === 'plan') return handlePlan(args ?? {}, exec);
    if (action === 'note' || action === 'phase') {
      if (action === 'phase') {
        const text = String(args.text ?? args.detail ?? '').trim();
        if (text === '') return 'phase 需要 text。';
        appendLedger(sessionId(exec), { k: 'phase', text: clip(text, 200) });
        bucketFor(sessionId(exec)).progress = null;
        installSection(exec);
        return `阶段已更新：${clip(text, 200)}`;
      }
      return handleNote(args ?? {}, exec);
    }
    if (action === 'check') return renderCheck(exec);
    if (action === 'reflect') return handleReflect(args ?? {}, exec);
    if (action === 'rules') return handleRules(args ?? {}, exec);
    if (action === 'plugin') return handlePlugin(args ?? {}, exec);
    if (action === 'override') {
      const b = currentBucket(exec);
      b.strikes.clear();
      clearBlock(b, 'override 逃生门');
      b.lastCorrection = null;
      appendLedger(sessionId(exec), { k: 'override', detail: clip(args.detail ?? '', 300) });
      installSection();
      return '检测器计数已清零。注意：override 是逃生门，不是解决方案——下一次命中会更快升级。';
    }
    return 'action 只接受 status | handoff | plan | note | phase | check | reflect | rules | plugin | override。';
  }

  // ── 工具注册 ────────────────────────────────────────────────────────────
  // 宿主 defineTool 的 parameters 是「属性名 → 值 schema」的映射，不是 JSON Schema 对象：
  // 根层不能写 type/properties/required 数组，每个属性自身用 required: true 标注必填。
  const parameters = {
    action: {
      type: 'string',
      enum: ['status', 'handoff', 'plan', 'note', 'phase', 'check', 'reflect', 'rules', 'plugin', 'override'],
      required: true,
      description: 'status 看进度 / handoff 导出 Markdown 交接 / plan 登记计划 / note 记账 / check 自检 / reflect 沉淀教训 / rules 规则库 / plugin 创造模式 / override 清检测器',
    },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'string' }, title: { type: 'string' }, status: { type: 'string' } },
        additionalProperties: true,
      },
      description: 'plan: 步骤列表',
    },
    text: { type: 'string', description: 'phase/detail 用的一句话' },
    step: { type: 'string', description: 'note: 步骤 id 或标题' },
    status: { type: 'string', description: 'note: done|failed|blocked|note' },
    evidence: { type: 'string', description: '可复核的证据：命令、路径、回执要点' },
    lesson: { type: 'string', description: 'reflect: 「当 X 时做 Y，因为 Z」' },
    scope: { type: 'string', description: 'reflect/rules: 作用域，默认按当前工作目录' },
    op: { type: 'string', description: 'rules: list|revert|mark；plugin: new|validate|test|install|doctor|rollback|list' },
    version: { type: 'number', description: 'rules revert 的目标版本' },
    ruleId: { type: 'string', description: 'rules mark 的规则 id' },
    outcome: { type: 'string', description: 'rules mark: win|used' },
    template: { type: 'string', description: 'plugin new 的模板：tool|preset|bundle' },
    name: { type: 'string', description: 'plugin 名字（也是插件目录名）' },
    path: { type: 'string', description: 'plugin 目标目录（绝对或相对工作区）' },
    overwrite: { type: 'boolean', description: 'plugin new: 明确允许覆盖已存在的同名文件（默认拒绝）' },
    detail: { type: 'string', description: '补充说明' },
  };

  const definition = {
    name: TOOL_NAME,
    description:
      '进化 PTC 的进程工具：登记计划/记账（plan/note）、导出交接摘要（handoff）、随时自检（check）、把教训沉淀成规则（reflect/rules）、用创造模式检查并安装插件（plugin）。系统提示会按设置刷新 [EVOLVE 进程] 段，命中重复失败/原地打转/未验证写入时会注入纠错块。',
    parameters,
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: String(value ?? '') }],
    },
    async execute(args, exec) {
      try {
        return await handle(args ?? {}, exec);
      } catch (error) {
        return `evolve 失败：${describe(error)}`;
      }
    },
  };

  try {
    let defineTool = null;
    try {
      const resolver = createResolver(ctx);
      const entry = resolver.resolve('@deepseek-ai/dsh-tools');
      if (entry) {
        const module = await import(pathToFileURL(entry).href);
        defineTool = module.defineTool ?? module.default?.defineTool ?? null;
      }
    } catch {
      defineTool = null;
    }
    let tool = null;
    if (typeof defineTool === 'function') {
      // 不做「原始 definition 兜底」：宿主注册表要求 defineTool 编译后的定义，
      // 兜底只会把错误推迟到运行时，让工具静默消失。
      tool = defineTool(definition);
    } else if (process.env.EVOLVE_PTC_ALLOW_RAW_DEFINE === '1') {
      // 自检桩没有宿主模块；只有显式测试开关才允许退回原始定义。
      tool = definition;
    } else {
      throw new Error('找不到宿主 @deepseek-ai/dsh-tools 的 defineTool，无法按宿主 DSL 注册 evolve 工具');
    }
    toolDispose = ctx.tools.register(tool, {
      when: context => {
        if (context?.agent) agentRef.current = context.agent;
        return true;
      },
    });
    registrationError = null;
  } catch (error) {
    registrationError = describe(error);
    log.error?.(`[evolve-ptc] 注册 ${TOOL_NAME} 工具失败：${registrationError}`);
  }

  // ── 每步刷新 + 检测 ─────────────────────────────────────────────────────
  const preStep = async (payload, next) => {
    if (payload?.agent) agentRef.current = payload.agent;
    const decision = await next();
    try {
      if (payload?.agent) {
        const b = currentBucket({ agent: payload.agent });
        if (b.stepCount++ % config.injectionEvery === 0) b.progress = null;
        // 拦截有出口：到点自动解除，不依赖模型记得去 reflect。
        if (b.block.active && Date.now() - b.block.since > BLOCK_MS) clearBlock(b, `已过 ${BLOCK_MS / 1000}s`);
        installSection({ agent: payload.agent });
        if (config.correctiveBlocks) runDetectors({ agent: payload.agent });
      }
    } catch (error) {
      log.warn?.(`[evolve-ptc] 每步刷新失败：${describe(error)}`);
    }
    return decision;
  };

  const extraDisposers = [];
  // 官方 PTC 移除/改名 persona 模块时，派生层置 contractFallback；这里用同一份
  // 工作契约兜底注入，保证「上游删模块」不会让已有会话丢掉契约或起不来。
  if (contractFallback) {
    try {
      const dispose = ctx.systemPrompt.section({
        name: 'evolve-ptc:contract',
        order: SECTION_ORDER - 1,
        text: () => buildContract(rawConfig?.workflow?.unified && !config.waitGuards ? { ...config, maxPauseSeconds: 5 } : config, rawConfig?.workflow),
      });
      if (typeof dispose === 'function') extraDisposers.push(dispose);
    } catch (error) {
      log.warn?.(`[evolve-ptc] 注入工作契约兜底段失败：${describe(error)}`);
    }
  }
  try {
    const dispose = ctx.on('agent/pre-step', preStep);
    if (typeof dispose === 'function') extraDisposers.push(dispose);
  } catch (error) {
    log.warn?.(`[evolve-ptc] 挂载 agent/pre-step 失败：${describe(error)}`);
  }

  // ── 硬拦截（只拦写操作；读操作永远放行）────────────────────────────────
  if (typeof ctx.tools?.guard === 'function') {
    try {
      const dispose = ctx.tools.guard((...guardArgs) => {
        let toolName = '';
        let callArgs;
        let execution;
        for (const value of guardArgs) {
          if (!value || typeof value !== 'object') continue;
          const candidate = value.name ?? value.tool?.name ?? value.call?.name ?? value.definition?.name;
          if (typeof candidate === 'string') {
            toolName = candidate;
            callArgs = value.arguments ?? value.args ?? value.call?.arguments ?? value.input;
            execution = value;
            break;
          }
        }
        // 等待约束优先于硬拦截：guard 是同步单调拒绝，不受注册顺序影响。
        // 它同时兜住「pre-execute 因参数被冻结而没能夹取」的情况。
        const owner = guardArgs.find(value => value?.agent || value?.session?.id);
        const sid = owner ? sessionId(owner) : activeSid;
        if (config.waitGuards && toolName !== '') {
          const denial = guardDecision(toolName, callArgs, config, {
            pendingUserInput: hasPendingUserInput(sid),
            rootCallId: execution?.rootCallId ?? execution?.call?.rootCallId,
            callId: execution?.callId ?? execution?.call?.id,
            countPoll: (root, job) => countPoll(sid, root, job),
          });
          if (denial) return denial;
        }
        // guard(exec) 自带 agent：用它定位会话桶，避免会话 A 的拦截误伤会话 B。
        const b = bucketFor(sid);
        if (b.block.active && Date.now() - b.block.since >= BLOCK_MS) clearBlock(b, '已过自动解除时间');
        if (!b.block.active) return undefined;
        if (toolName === '' || toolName === TOOL_NAME) return undefined;
        // 只拦会改变外部状态的工具：诊断用的读/截图/搜索必须一直可用，
        // 否则模型被锁在原地又无法收集证据，只能干等超时（v0.1.0 的第二次事故）。
        if (!WRITE_TOOLS.has(toolName)) return undefined;
        return `[EVOLVE 硬拦截] ${toolName} 属于写操作，检测器 ${b.block.code} 连续命中 ${b.block.hits} 次。先调用 evolve({action:"reflect", lesson:"当 X 时做 Y，因为 Z"}) 写下根因与下一步；读操作与 evolve 不受限制，${Math.round(BLOCK_MS / 1000)} 秒后也会自动解除。`;
      });
      if (typeof dispose === 'function') extraDisposers.push(dispose);
    } catch (error) {
      log.warn?.(`[evolve-ptc] 硬拦截降级为提示（tools.guard 签名不匹配）：${describe(error)}`);
    }
  }

  // ── 命令：/evolve-status ────────────────────────────────────────────────
  // commands 是可选服务：预设行可能比它更早挂载，取不到就跳过，绝不因为一条命令让整行失败。
  const commands = (() => {
    try {
      return ctx.get?.('commands');
    } catch {
      return undefined;
    }
  })();
  if (commands?.register) {
    for (const [name, description, render] of [
      ['evolve-status', '查看进化 PTC 的账本、规则库与检测器状态', renderStatus],
      ['evolve-handoff', '生成当前会话的 Markdown 摘要，包含下一步、待验收项与证据', renderHandoff],
    ]) {
      try {
        const dispose = commands.register({
          name,
          description,
          handler: context => ({ kind: 'success', text: render(context) }),
        });
        if (typeof dispose === 'function') extraDisposers.push(dispose);
      } catch (error) {
        log.warn?.(`[evolve-ptc] 注册 /${name} 失败：${describe(error)}`);
      }
    }
  }

  // ── 监听工具调用/结果，作为会话事件不可用时的活动来源 ──────────────────
  // tools/pre-execute 是 waterfall：必须把 next() 的返回值原样传回去。
  const onPreExecute = async (exec, next) => {
    let earlyDeny = null;
    try {
      const toolName = typeof exec?.name === 'string' ? exec.name : '';
      if (toolName !== '') {
        const b = currentBucket(exec);
        b.activity.push({ id: exec.callId ?? exec.call?.id, name: toolName, args: exec.arguments, ok: undefined, at: Date.now() });
        if (b.activity.length > ACTIVITY_LIMIT) b.activity.shift();
        if (config.waitGuards && WRAPPED_TOOLS.has(toolName)) {
          const decision = inspectCall(toolName, exec.arguments, config);
          // BUG-12：宿主在 pre-execute 前 deepFreeze 了 arguments 且契约禁止改写输入
          // （dsh-tools/src/contracts.ts「Input rewriting is excluded」），原地夹取
          // 结构性无效，已移除。参数上限由 derive 写入的官方行 config 在宿主侧生效，
          // 越界调用由 tools.guard 同步拒绝；这里只保留 guard 不可用时的 deny 兜底。
          if (decision.deny && typeof ctx.tools?.guard !== 'function') earlyDeny = decision.deny;
        }
      }
    } catch {
      // 观测失败不影响主流程。
    }
    if (earlyDeny) return { kind: 'deny', reason: earlyDeny };
    return typeof next === 'function' ? next() : undefined;
  };
  const onToolResult = (exec, result) => {
    try {
      const toolName = typeof exec?.name === 'string' ? exec.name : '';
      if (toolName === '') return;
      const ok = !looksLikeFailure(result);
      // 同名工具可能并行返回。带 id 时只接受精确匹配，并忽略重复派发的回执。
      const b = currentBucket(exec);
      const id = exec.callId ?? exec.call?.id ?? result?.message?.source?.callId;
      const entry = b.activity.findLast(item => item.name === toolName && (
        id == null ? item.ok === undefined : item.id != null && String(item.id) === String(id)
      ));
      if (entry?.ok !== undefined) return;
      if (entry) entry.ok = ok;
      else b.activity.push({ id, name: toolName, args: exec?.arguments, ok, at: Date.now() });
      if (b.activity.length > ACTIVITY_LIMIT) b.activity.shift();
      b.softFailures = ok ? 0 : b.softFailures + 1;
    } catch {
      // 观测失败不影响主流程。
    }
  };
  /**
   * tools/execute waterfall：只给「等待类」工具挂 deadline。命令工具不挂 ——
   * abort 会杀掉前台进程，而命令的「超时转后台 job」由官方 timeoutMs +
   * promoteOnTimeout 完成。
   *
   * 注意（v0.3.1 自检结论）：前台命令的 timeoutMs 无法由插件注入（宿主冻结参数、契约
   * 禁止改写输入），所以命令工具的 30s 上限实际来自「静态暂停检查」这一层守卫；
   * 未显式传 timeoutMs 的命令按宿主执行器默认值运行（超时仍会 promote 成后台 job）。
   *
   * 遵循宿主契约（见 dsh-tool-call-timeout-policy）：替换 exec.signal 后必须还原，
   * 且必须 await next()，不能丢弃工具 promise。用户插话时 waitRegistry 会 abort
   * 这个 controller，工具随即结束等待，模型立刻读到新消息。
   */
  /**
   * 「前台等待被运行时截断」的结果，必须按各工具**自己的**输出 schema 成形：
   * - ask_user_question：timed 模式的 schema 是 oneOf[pending|answers]，pending 分支
   *   additionalProperties:false 且必填 pending/callId/message —— 多带一个键都会被拒。
   * - run_code：{ logs }；job_output：{ text, job }。两者都无法伪造，走 isError 结果
   *   （宿主对 isError 结果不做 value schema 校验）。
   */
  const stoppedWait = (toolName, exec, message, extra) => {
    if (ASK_TOOLS.has(toolName)) {
      // pending 分支的 callId 必填且只有它是合法的字符串来源；拿不到就退回错误结果，
      // 宁可让模型看到「等待被截断」，也不要产出一个无法归属的 pending。
      const callId = String(exec?.callId ?? '');
      if (callId) return waitResult(message, { callId });
    }
    return limitFailure(message, extra);
  };
  const onToolExecute = async (exec, next) => {
    const toolName = typeof exec?.name === 'string' ? exec.name : '';
    if (!config.waitGuards || !WAIT_TOOLS.has(toolName) || typeof next !== 'function') {
      return typeof next === 'function' ? next() : undefined;
    }
    const sid = sessionId(exec);
    const controller = new AbortController();
    // job_output 的官方实现自己处理用户插话并返回当前输出；只需在它自己的等待上限之后再兜底。
    const selfHandlesInput = toolName === 'job_output';
    const meta = { reason: '', tool: toolName, noInputAbort: selfHandlesInput };
    const unregister = waitRegistry.add(sid, controller, meta);
    const upstream = exec.signal;
    const budgetMs = config.foregroundSeconds * 1000;
    // ask_user_question 有自己的限时（askTimeoutSeconds），运行时的兜底截止不能早于它；
    // 否则用户有更长的答题窗口时，会被运行时按前台命令的短阈值提前打断。
    const askBudgetMs = config.askTimeoutSeconds * 1000;
    const deadlineMs = toolName === 'ask_user_question'
      ? Math.max(budgetMs, askBudgetMs) + 300
      : budgetMs + (toolName === 'job_output' ? 250 : 0);
    const timer = setTimeout(() => {
      meta.reason = 'foreground_timeout';
      controller.abort();
    }, deadlineMs);
    let replaced = false;
    try {
      const combined = typeof AbortSignal.any === 'function'
        ? AbortSignal.any([upstream, controller.signal])
        : controller.signal;
      exec.signal = combined;
      replaced = true;
    } catch (error) {
      log.warn?.(`[evolve-ptc] 组合等待信号失败，跳过 deadline：${describe(error)}`);
    }
    try {
      let result;
      try {
        result = await next();
      } catch (error) {
        if (!meta.reason) throw error;
        result = undefined;
      }
      if (meta.reason === 'user_input' && selfHandlesInput && result !== undefined) {
        // 官方 job_output 自己优雅返回了；不要用错误结果覆盖它。
        return result;
      }
      if (meta.reason === 'foreground_timeout') {
        const message = `等待 ${toolName} 超过 ${config.foregroundSeconds}s，前台等待已结束。不要继续干等：命令用 run_in_background 启动后台 job，再用 job_output（wait: true + timeout_ms ≤ ${budgetMs}）分段收结果；其余时间做独立工作。`;
        return stoppedWait(toolName, exec, message, { reason: 'foreground_timeout', tool: toolName, foregroundSeconds: config.foregroundSeconds });
      }
      if (meta.reason === 'user_input') {
        const message = `用户插入了新消息，${toolName} 的当前等待已立即结束。先读取并处理用户的新消息，再决定是否需要重新发起这次调用。`;
        return stoppedWait(toolName, exec, message, { reason: 'user_input', tool: toolName });
      }
      return result;
    } finally {
      clearTimeout(timer);
      if (replaced) exec.signal = upstream;
      unregister();
    }
  };

  for (const [eventName, handler] of [
    ['tools/pre-execute', onPreExecute],
    ['tools/result', onToolResult],
    ['tools/execute', onToolExecute],
  ]) {
    try {
      const dispose = ctx.on(eventName, handler);
      if (typeof dispose === 'function') extraDisposers.push(dispose);
    } catch {
      // 事件不存在就算了。
    }
  }

  // 用户插话：只认真实用户消息（来源明确不是 'user' 的系统注入不算）。
  // inserted → 标记未读并立即释放当前等待；claimed → 消息已被认领，清除未读标记。
  if (config.waitGuards && config.abortOnUserInput) {
    const isUserMessage = payload => {
      const kind = payload?.message?.source?.kind;
      // 来源缺失时按用户消息处理（旧宿主 / 测试桩不携带 source）：宁可即时释放，也不错失插话。
      return kind === undefined || kind === 'user';
    };
    const handlers = [
      ['agent/inbox/inserted', (sid, payload) => {
        if (!isUserMessage(payload)) return;
        pendingUserInput.set(sid, Date.now());
        const released = waitRegistry.release(sid, 'user_input');
        if (released > 0) {
          try {
            appendLedger(sid, { k: 'wait-release', count: released, reason: 'user_input' });
          } catch {
            // 记账失败不影响释放。
          }
        }
      }],
      ['agent/inbox/claimed', (sid, payload) => {
        if (!isUserMessage(payload)) return;
        pendingUserInput.delete(sid);
      }],
    ];
    for (const [eventName, onMessage] of handlers) {
      try {
        const dispose = ctx.on(eventName, payload => {
          const sid = payload?.agent ? sessionKeyOf(payload.agent, null) : activeSid;
          onMessage(sid, payload);
        });
        if (typeof dispose === 'function') extraDisposers.push(dispose);
      } catch {
        // 旧宿主没有这个事件：deadline 仍会兜底，不阻塞会话。
      }
    }
  }

  installSection();

  ctx.effect(() => () => {
    try {
      waitRegistry.releaseAll('shutdown');
    } catch {
      // 已回收。
    }
    try {
      sectionDispose?.();
    } catch {
      // 已回收。
    }
    try {
      toolDispose?.();
    } catch {
      // 已回收。
    }
    for (const dispose of extraDisposers) {
      try { dispose(); } catch { /* 已回收 */ }
    }
  });

  ctx.effect(() => () => {
    try {
      if (bucketFor(activeSid).lastCorrection) appendLedger(activeSid, { k: 'shutdown', at: nowIso() });
    } catch {
      // 收尾失败无所谓。
    }
  });
}

/** 给 doctor 用：本插件在 profile 里的落点。 */
export function profileRoot() {
  const configured = process.env.DSH_PROFILE_DIR;
  if (configured && configured.trim() !== '') return configured.trim();
  const home = process.env.DSH_HOME;
  const profile = process.env.DSH_PROFILE ?? 'desktop';
  return join(home && home.trim() !== '' ? home.trim() : dshHome(), 'profiles', profile);
}

export function readProfileFile(relative) {
  const file = join(profileRoot(), relative);
  return existsSync(file) ? readFileSync(file, 'utf8') : null;
}
