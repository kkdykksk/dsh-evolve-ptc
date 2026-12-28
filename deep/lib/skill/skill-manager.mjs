import { lookupOf, usable } from './skill-scope.mjs';
import { bindingOf } from '../tools/bindings.mjs';
// The skill manager: Deep PTC's replacement for the official tool-skill row.
//
// The official row publishes the model-visible <available_skills> catalog and the `skill` loader.
// Its own comment names the supported way to filter that catalog: a scoped same-name tool shadow
// removes both the schema and its call guidance. Deep PTC disables the official row and mounts this
// one instead, so the catalog and the loader both honour the user's hidden-skill list while the
// registry, providers and skill bodies stay exactly as DSH installed them.

import { randomUUID } from 'node:crypto';
import { readSkill } from '../context/context-history.mjs';
import { isSubagentSession } from '../interaction/subagent-interaction.mjs';
import { isDeepPtcSession } from '../core/session-preset.mjs';
import * as hostSkill from './skill-render.mjs';
import { createSkillStore } from './skill-store.mjs';
import { managedSkill } from './feature-skills.mjs';
import { catalogDigest, catalogEntries, catalogMessageOf, catalogSource, catalogText } from './skill-catalog.mjs';
import { catalogHistoryOf, createCatalogMemory } from './skill-catalog-history.mjs';
import { catalogChanges, catalogChangesText } from './skill-catalog-changes.mjs';

export const name = 'deep-ptc-skill-manager';
export const inject = ['skills', 'tools', 'workingDirectory'];

const GESTURE = /(^|\s)\/([a-z0-9]+(?:-[a-z0-9]+)*)(?=\s|$)/gu;

/** Text blocks of one claimed step message that the user typed. */
function userTextOf(message) {
  if (message?.source?.kind !== 'user' || !Array.isArray(message.content)) return [];
  return message.content.filter(block => block?.type === 'text' && typeof block.text === 'string').map(block => block.text);
}

export function apply(ctx) {
  return installSkillManager(ctx);
}

/** The installable core; the host helpers and the store are explicit so tests can drive them. */
export function installSkillManager(ctx, helpers = {}, { store = createSkillStore() } = {}) {
  const isModelInvocable = helpers.isModelInvocable ?? hostSkill.isModelInvocable;
  const isSkillName = helpers.isSkillName ?? hostSkill.isSkillName;
  const isUserInvocable = helpers.isUserInvocable ?? hostSkill.isUserInvocable;
  const renderSkillContent = helpers.renderSkillContent ?? hostSkill.renderSkillContent;
  // The official createUserMessage only adds the user role and a fresh id; the catalog message must
  // carry the same shape so the session surface and the skill card read it like the official one.
  const userMessage = input => ({ ...input, role: 'user', id: randomUUID() });
  // Last published digest per session, used only when the host cannot replay its log.
  const catalogMemory = createCatalogMemory();


  // A user gesture is an explicit /skill-name in a message they typed; it loads even when the skill
  // is hidden from the model catalog, because the user asked for it by name.
  async function gestureMessages(messages, lookup) {
    const names = [];
    for (const message of messages) {
      for (const text of userTextOf(message)) {
        for (const match of text.matchAll(GESTURE)) if (!names.includes(match[2])) names.push(match[2]);
      }
    }
    const out = [];
    for (const skillName of names) {
      if (managedSkill(skillName)?.hidden) continue;
      const skill = await ctx.skills.get(skillName, lookup).catch(() => undefined);
      if (skill === undefined || !usable(ctx, lookup, skill) || !isUserInvocable(skill)) continue;
      out.push(userMessage({ content: [{ type: 'text', text: renderSkillContent(skill) }],
        source: { kind: 'skill-invocation', name: skillName, form: 'instructions' } }));
    }
    return out;
  }

  const skillTool = {
    name: 'skill', host: 'independent',
    resident: true,
    description: 'Load the full instructions for a skill. Call it before acting on a task that names or clearly matches a skill in the session skill catalog.',
    parameters: { type: 'object', additionalProperties: false, required: ['name'],
      properties: { name: { type: 'string', description: 'The exact skill name from the available skills list.' },
        ref: { type: 'string', description: 'Optional s… reference to check previously read text without activating it.' },
        offset: { type: 'integer', description: 'For a historical result, continue at nextOffset.' } } },
    output: { schema: {
      type: 'object', additionalProperties: false, required: ['name', 'provider', 'content'],
      properties: {
        name: { type: 'string' },
        provider: { type: 'string' },
        resourceBase: { oneOf: [
          { type: 'object', additionalProperties: false, required: ['kind', 'path'], properties: { kind: { type: 'string', const: 'directory' }, path: { type: 'string' }, host: { type: 'string' } } },
          { type: 'object', additionalProperties: false, required: ['kind', 'url'], properties: { kind: { type: 'string', const: 'url' }, url: { type: 'string' } } },
          { type: 'object', additionalProperties: false, required: ['kind', 'description'], properties: { kind: { type: 'string', const: 'opaque' }, description: { type: 'string' } } },
        ] },
        content: { type: 'string' },
      },
    }, render: (args, value) => [{ type: 'text', text: args?.ref !== undefined ? value.content : renderSkillContent(value) }] },
    async execute(args, exec) {
      const skillName = args?.name;
      if (!isSkillName(skillName)) throw new Error('invalid skill name "' + String(skillName ?? '') + '"');
      if (store.hidden().includes(skillName)) throw new Error('skill "' + skillName + '" is hidden by the Deep PTC skill settings');
      const lookup = await lookupOf(ctx, exec.agent, exec.signal);
      const summary = (await ctx.skills.list(lookup)).find(skill => skill.name === skillName);
      if (summary === undefined || !usable(ctx, lookup, summary)) throw new Error('skill "' + skillName + '" is unknown or no longer available');
      if (!isModelInvocable(summary)) throw new Error('skill "' + skillName + '" is not available for model invocation');
      const skill = await ctx.skills.get(skillName, lookup);
      if (skill === undefined || !usable(ctx, lookup, skill)) throw new Error('skill "' + skillName + '" is unknown or no longer available');
      if (!isModelInvocable(skill)) throw new Error('skill "' + skillName + '" is not available for model invocation');
      if (args.ref !== undefined) {
        const session = exec.agent?.session;
        if (!isDeepPtcSession(ctx, session) || isSubagentSession(session)) throw new Error('Skill history requires the main Evolve PTC session');
        return { name: skillName, provider: skill.provider, content: JSON.stringify(readSkill(session, args)) };
      }
      return { name: skill.name, provider: skill.provider, ...skill.resourceBase !== undefined ? { resourceBase: { ...skill.resourceBase } } : {}, content: skill.content };
    },
    presentCall(args) { return { card: 'generic', title: 'Load skill ' + String(args?.name ?? ''), kind: 'read', rawInput: args?.name }; },
  };

  ctx.effect(() => ctx.tools.register(skillTool), 'Deep PTC: skill tool');

  ctx.effect(() => ctx.on('agent/pre-step', async (payload, next) => {
    const decision = await next();
    if (decision === undefined || decision.kind === 'reject') return decision;
    const agent = payload?.agent;
    if (agent === undefined || !isDeepPtcSession(ctx, agent.session)) return decision;
    if (typeof ctx.tools.get === 'function' && bindingOf(ctx.tools, 'skill', agent) !== skillTool) return decision;
    try {
      const lookup = await lookupOf(ctx, agent, payload.signal);
      const injections = await gestureMessages(payload.messages ?? [], lookup);
      const snapshot = await ctx.skills.snapshot(lookup);
      const incomplete = snapshot.complete === false;
      // A partial discovery must not replace the last complete list: after the conversation closes,
      // the settings page falls back to it, and a provider that missed this request would look uninstalled.
      if (!incomplete) {
        await (store.rememberAsync ?? store.remember)(snapshot.skills.map(skill => ({ name: skill.name, description: skill.description, source: skill.source,
          provider: skill.provider, modelInvocable: isModelInvocable(skill) })));
      }
      const entries = catalogEntries(snapshot.skills.filter(skill => isModelInvocable(skill) && usable(ctx, lookup, skill)), store.hidden());
      const digest = catalogDigest(entries, incomplete);
      // The baseline is the session's visible catalog, not this step's messages: the host hands the
      // listener only the messages it claimed for the step, so an earlier catalog is never there.
      const history = catalogHistoryOf(agent.session, catalogMemory);
      const existing = catalogMessageOf(decision.messages);
      let messages = injections.length === 0 ? decision.messages : [...decision.messages, ...injections];
      const dropExisting = () => existing === undefined ? messages : messages.filter(candidate => candidate !== existing.message);
      if (history.digest === digest || (!history.published && entries.length === 0)) {
        if (existing === undefined && messages === decision.messages) return decision;
        return { ...decision, messages: dropExisting() };
      }
      const update = history.published;
      // The latest catalog is still visible: append only what changed. Compaction folds the notes
      // back into one complete list (lib/context-modules.mjs).
      const changes = Array.isArray(history.entries) && entries.length > 0 ? catalogChanges(history.entries, entries) : undefined;
      const message = changes !== undefined
        ? userMessage({ content: [{ type: 'text', text: catalogChangesText(changes, { incomplete }) }],
          source: { ...catalogSource(entries, { incomplete, update: true }), form: 'changes' } })
        : userMessage({ content: [{ type: 'text', text: catalogText(entries, { incomplete, update }) }],
          source: catalogSource(entries, { incomplete, update }) });
      messages = existing === undefined ? [...messages, message] : messages.map(candidate => candidate === existing.message ? message : candidate);
      catalogMemory.remember(agent.session, digest);
      return { ...decision, messages };
    } catch (error) {
      ctx.logger?.warn?.('Deep PTC: skill catalog failed (%s)', error.message);
      return decision;
    }
  }), 'Deep PTC: skill catalog');
}
