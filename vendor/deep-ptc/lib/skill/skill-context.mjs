// Runtime for the skill context card.
//
// A loaded skill's instructions stay in the model's history as the `skill` tool result. Removing one
// mid-conversation would rewrite history and cost the cached prefix from that point on, so the
// question waits for a compaction. In the request right after it (lib/context-modules.mjs) the card
// asks which loaded skills stay. Kept skills whose result went into the checkpoint are added again
// in their current version, an older duplicate of a kept skill gives way to a short marker, and a
// released skill leaves a marker that names its original copy. The durable log keeps every body.
//
// The question waits only for someone who can answer it: a conversation view that shows the card
// within the delivery window. Without one, during an unattended deep sleep run, after an
// interruption or when the user writes instead, every loaded skill stays.

import { randomUUID } from 'node:crypto';
import { NO_SESSION, WRONG_MODE } from '../cards/model-view.mjs';
import { registerProjection, sessionRecords, startLayer } from '../core/layer.mjs';
import { isSubagentSession, REPORT_TO_PARENT } from '../interaction/subagent-interaction.mjs';
import { isDeepPtcSession } from '../core/session-preset.mjs';
import { steeringPending } from '../environment/reachable.mjs';
import * as hostSkill from './skill-render.mjs';
import { createSkillStore } from './skill-store.mjs';
import { managedSkill } from './feature-skills.mjs';
import { sendResult } from '../interaction/card-result.mjs';
import { applySkillCommand, blankSkillState, foldSkillState, parseSkillCardView, parseSkillState,
  replacementData, skillCardView, SKILL_CARD_KEY, SKILL_COMMAND, SKILL_STATE_EVENT } from './skill-card.mjs';
import { releasedText, SKILL_KEPT_KIND } from './skill-release.mjs';

export const name = 'deep-ptc-skill-context';
// The layer is optional: a missing service disables the card rather than rejecting the preset.
export const inject = [];
const REQUIRED = ['commands', 'sessionProjections'];
/** How long the card may take to appear before every skill simply stays. */
export const DECISION_DELIVERY_MS = 15000;

/**
 * @param options - `modules` (lib/context/context-modules.mjs), `presence` (lib/interaction/presence.mjs).
 *   `autoKeepSkills()` reads the current profile preference. `unattended(session)` checks deep sleep.
 */
export function apply(ctx, options = {}) {
  // Starts once the host services exist; the caller never holds the boot for it. A projection
  // registered after session histories load folds the whole log on first read.
  return startLayer(ctx, { name: 'deep-ptc-skill-context-layer', inject: REQUIRED, apply: child => install(child, options) },
    'Deep PTC: skill context card is off (%s)');
}

async function install(ctx, options) {
  const appendPluginRecord = await sessionRecords();
  const schema = { parse: parseSkillState };
  const projection = await registerProjection(ctx, { key: SKILL_CARD_KEY, stateVersion: 4,
    stateSchema: schema, init: header => blankSkillState(header ?? {}), apply: foldSkillState,
    wire: { viewSchema: { parse: parseSkillCardView }, view: skillCardView, summary: false } });
  const save = (session, state) => appendPluginRecord(session, SKILL_STATE_EVENT, state);
  ctx.commands.register({ name: SKILL_COMMAND, description: '压缩上下文时决定保留哪些 Skill / Choose which loaded skills stay when the context is compacted',
    recordInput: false,
    handler: ({ agent, rawInput }) => {
      if (!agent?.session) return { kind: 'error', text: NO_SESSION };
      if (isSubagentSession(agent.session)) return { kind: 'error', text: REPORT_TO_PARENT };
      if (!isDeepPtcSession(ctx, agent.session)) return { kind: 'error', text: WRONG_MODE };
      const state = projection.stateOf(agent.session) ?? blankSkillState();
      const updated = applySkillCommand(state, rawInput);
      if (updated === undefined) return { kind: 'error', text: 'Invalid skill card command. / 无效的 Skill 卡片操作。' };
      save(agent.session, updated);
      return { kind: 'success', text: 'Skill card updated. / Skill 卡片已更新。' };
    } });
  if (options.modules?.onRebase) {
    ctx.effect(() => options.modules.onRebase(input => decideAtCompaction(ctx, { projection, save, ...options }, input)));
  }
}

/** Ask which loaded skills stay, then bring the model's history in line with the answer. */
export async function decideAtCompaction(ctx, runtime, { agent, session, signal }) {
  if (!isDeepPtcSession(ctx, session) || isSubagentSession(session)) return;
  const { projection, save } = runtime;
  const current = projection.stateOf(session) ?? blankSkillState();
  if (!current.skills.length) return;
  const keepAll = state => ({ ...state, skills: state.skills.map(row => ({ ...row, enabled: true })) });
  if (runtime.autoKeepSkills?.() === true) {
    if (signal?.aborted) return;
    return applyDecision(ctx, runtime, { agent, session, signal }, keepAll(current));
  }
  const id = 'c' + randomUUID().slice(0, 8);
  // Every loaded skill starts kept: the user turns off only what may go.
  save(session, { ...keepAll(current), decision: { id, open: true } });
  await waitForDecision(runtime, { agent, session, signal }, id);
  const state = projection.stateOf(session) ?? current;
  if (signal?.aborted) {
    save(session, { ...keepAll(state), decision: null });
    return;
  }
  const answered = state.decision?.id === id && state.decision.open === false;
  await applyDecision(ctx, runtime, { agent, session, signal }, answered ? state : keepAll(state));
  if (answered) {
    const kept = new Set(projection.stateOf(session).skills.map(row => row.name));
    await sendResult(agent, { summary: '已确认保留的技能', text: 'The user confirmed which loaded skills to retain after compaction.',
      receipt: { kind: 'skill-retention', id, event: 'confirmed', via: 'dock', kept: [...kept],
        released: state.skills.map(row => row.name).filter(name => !kept.has(name)) } }, 'deep-ptc-skill-decision');
  }
}

function waitForDecision({ projection, presence, unattended, deliveryMs = DECISION_DELIVERY_MS, pollMs = 250 }, { agent, session, signal }, id) {
  const key = 'skills:' + id;
  const started = Date.now();
  // Nobody can see the card: no view open, or the user is away on a deep sleep run.
  if (!presence?.connected?.(session.id) || unattended?.(session)) return Promise.resolve();
  return new Promise(resolve => {
    let timer;
    const check = () => {
      const decision = projection.stateOf(session)?.decision;
      const done = decision?.id !== id || decision.open === false || signal?.aborted || steeringPending(agent) ||
        unattended?.(session) || (!presence.delivered?.(session.id, key) && Date.now() - started > deliveryMs);
      if (!done) return;
      clearInterval(timer);
      signal?.removeEventListener?.('abort', check);
      resolve();
    };
    timer = setInterval(check, pollMs);
    timer.unref?.();
    signal?.addEventListener?.('abort', check, { once: true });
    check();
  });
}

async function applyDecision(ctx, { save, store = createSkillStore() }, { agent, session, signal }, state) {
  const visible = new Set(session.surface?.nodes ?? []);
  const release = (seq, row) => {
    let event;
    try { event = session.eventAt(seq); } catch { return; }
    try {
      if (event?.type === 'tool/result' && event.data?.message !== undefined) {
        session.append('tool/result', replacementData(event, row.name), { surfaceOp: { op: 'replace', startSeq: seq, endSeq: seq }, sourceEventSeqs: [seq] });
      } else if (event?.type === 'user/message') {
        session.append('user/message', { role: 'user', id: randomUUID(), content: [{ type: 'text', text: releasedText(row.name, seq) }],
          source: { kind: 'deep-ptc-skill-released', name: row.name } }, { surfaceOp: { op: 'replace', startSeq: seq, endSeq: seq }, sourceEventSeqs: [seq] });
      }
    } catch (error) { ctx.logger.warn('Deep PTC: could not release skill "%s" (%s)', row.name, error.message); }
  };
  const skills = [];
  for (const row of state.skills) {
    const live = row.seqs.filter(seq => visible.has(seq));
    if (!row.enabled || managedSkill(row.name)?.hidden) { live.forEach(seq => release(seq, row)); continue; }
    if (live.length) {
      live.slice(0, -1).forEach(seq => release(seq, row));
      skills.push({ ...row, seqs: live.slice(-1) });
      continue;
    }
    const seq = await readdSkill(ctx, store, agent, row.name, signal);
    if (seq !== undefined) skills.push({ ...row, seqs: [seq] });
  }
  save(session, { ...state, skills, decision: null });
}

// The checkpoint absorbed this skill's result: add its current version after it.
async function readdSkill(ctx, store, agent, name, signal) {
  try {
    if (store.hidden().includes(name)) return undefined;
    const skills = ctx.get?.('skills');
    const directory = ctx.get?.('workingDirectory');
    if (typeof skills?.get !== 'function') return undefined;
    const cwd = typeof directory?.ensure === 'function' ? await directory.ensure(agent, signal) : undefined;
    const skill = await skills.get(name, { cwd, signal, scope: agent });
    if (skill === undefined || !hostSkill.isModelInvocable(skill)) return undefined;
    return agent.session.append('user/message', { role: 'user', id: randomUUID(), content: [{ type: 'text', text: hostSkill.renderSkillContent(skill) }],
      source: { kind: SKILL_KEPT_KIND, name } }, { surfaceOp: 'append' }).seq;
  } catch (error) {
    ctx.logger.warn('Deep PTC: could not keep skill "%s" (%s)', name, error.message);
    return undefined;
  }
}
