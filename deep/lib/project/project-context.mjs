import { PROJECT_SKILL_REGISTRATION } from '../cards/card-skill.mjs';
import { isSide, SIDE_READ_ONLY } from '../core/rc-host.mjs';
// Runtime for project cards.
//
// - The current cards are a runtime part (lib/context-parts.mjs): in a Deep PTC conversation an
//   edit appends its change and compaction keeps only the latest version; elsewhere they ride in
//   the host's runtime-context snapshot.
// - A session projection mirrors the cards, proposals and history for the 特点卡片 view.
// - The `deep-ptc-project` command applies the user's edits from that view (Deep PTC only).
// - The `project_cards` tool lets the model read, propose changes to setting cards (the user
//   approves) and write the two cards it owns: implemented features and user requirements.

import { versionFields, readReview } from '../cards/review-versions.mjs';
import { WAITS_NEXT, postClarification, questionSchema as reviewQuestions } from '../cards/card-tools.mjs';
import { registerWaitingSource } from '../interaction/ledger.mjs';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { gated } from '../core/gate.mjs';
import { projectGuide } from './project-guide.mjs';
import { proposalView } from '../cards/card-text.mjs';
import { hostLanguage } from '../cards/decisions.mjs';
import { noteMobileView } from '../notify/mobile-view.mjs';
import { projectPolisher, validDraftId } from './project-polish.mjs';
import { bindRuntime, registerProjection, sessionRecords, startLayer } from '../core/layer.mjs';
import { CATEGORIES, DEFAULT_TITLES, blankDoc, MAX_ITEMS, MODEL_KINDS, REQUIREMENT_STATES, diffItems, diffText, promptCards, promptRules, writeCard } from './project-cards.mjs';
import { createProjectStore } from './project-store.mjs';
import { workspaceChoices } from './workspace-owner.mjs';
import { isSubagentSession, REPORT_TO_PARENT } from '../interaction/subagent-interaction.mjs';
import { isDeepPtcSession } from '../core/session-preset.mjs';
import { registerPart } from '../context/context-parts.mjs';
import { PROJECT_KEY, PROJECT_EVENT, PROJECT_COMMAND, PROJECT_TOOL, PROPOSAL_EVENT, cardsPath, cardVersion, setupStatus, blankProject, parseProject, foldProject } from './project-state.mjs';
import { command, proposalDraft } from './project-command.mjs';

// The state lives in project-state and the card command in project-command; the names this file
// exported before the split are still exported here.
export { PROJECT_KEY, PROJECT_EVENT, PROJECT_COMMAND, PROJECT_TOOL, PROPOSAL_EVENT, blankProject, foldProject, command, sessionRecords, diffItems };

const SECTION = 'deep-ptc:project-cards';
const SECTION_ORDER = 10195;
const CARDS_CONTEXT_ORDER = 126;

/**
 * @param options - `{ enabled, watch, store }`: the setting getter, its change subscription and an
 *   optional store (tests).
 */
export function apply(ctx, options = {}) {
  const store = options.store ?? createProjectStore();
  ctx.inject?.(['skills'], child => gated(child, options.enabled, options.watch,
    () => child.skills.register(PROJECT_SKILL_REGISTRATION), 'Deep PTC: project card skill'));
  const prompt = startLayer(ctx, { name: 'deep-ptc-project-prompt', inject: ['systemPrompt'], apply: child => {
    gated(child, options.enabled, options.watch, () => {
      const rules = child.systemPrompt.section({ name: SECTION, order: SECTION_ORDER, interpolate: false, text: context => sectionText(ctx, store, context) });
      // The cards are a runtime part: an edit appends its change, compaction keeps the latest version.
      const cards = registerPart(child, { name: 'deep-ptc:project-cards-state', title: 'Project cards', order: CARDS_CONTEXT_ORDER, required: true, interpolate: false,
        text: context => cardsContextText(ctx, store, context) });
      return () => { rules?.(); cards?.(); };
    }, 'Deep PTC: project cards prompt');
  } }, 'Deep PTC: project cards are not in the prompt (%s)');
  const runtime = startLayer(ctx, { name: 'deep-ptc-project-layer', inject: ['commands', 'sessionProjections', 'tools'],
    apply: child => install(child, sessionRecords, { ...options, store }) }, 'Deep PTC: the project cards view is off (%s)');
  return Promise.all([prompt, runtime]);
}

function promptInput(ctx, store, context) {
  const session = context?.agent?.session;
  // Project cards belong to Deep PTC conversations only. Another mode in the same workspace gets
  // neither the rules nor the cards, so another workspace cannot leak through the prompt.
  if (!isDeepPtcSession(ctx, session)) return undefined;
  const path = cardsPath(ctx, store, session);
  if (path === undefined) return undefined;
  const doc = store.read(path)?.doc;
  const child = isSubagentSession(session) || isSide(session);
  if (child && !doc?.cards?.length) return undefined;
  return { doc, session, options: { deep: !child, path,
    setupStatus: store.info(path).migration ? 'migration' : !doc?.cards.some(card => card.kind === 'setting') ? setupStatus(store, path) : undefined } };
}

/** The rules for one model request; never throws, an empty string drops the section. */
export function sectionText(ctx, store, context) {
  try {
    const input = promptInput(ctx, store, context);
    return input === undefined ? '' : promptRules(input.doc, input.options);
  } catch (error) {
    ctx.logger?.warn?.('Deep PTC: project cards unreadable (%s)', error.message);
    return '';
  }
}

/** The current cards for the runtime-context snapshot; never throws. */
export function cardsContextText(ctx, store, context) {
  try {
    const input = promptInput(ctx, store, context);
    if (input === undefined) return '';
    return promptCards(input.doc, input.options);
  } catch (error) {
    ctx.logger?.warn?.('Deep PTC: project cards unreadable (%s)', error.message);
    return '';
  }
}

/** Everything the view shows for one session's workspace. */
function snapshot(ctx, store, session) {
  const path = cardsPath(ctx, store, session);
  if (path === undefined) {
    const choices = workspaceChoices(ctx);
    return { ...blankProject(), unbound: true, choices, hash: 'unbound:' + createHash('sha256').update(JSON.stringify(choices)).digest('hex').slice(0, 16) };
  }
  const read = store.read(path, { fresh: true });
  const state = { v: 1, path, fileVersion: read?.version ?? null, exists: read !== undefined, cards: read?.doc.cards ?? [], warnings: read?.warnings ?? [],
    setupStatus: setupStatus(store, path) ?? null, setupSummary: store.setup(path)?.summary ?? '',
    suggestions: store.suggestions(path), ...store.info(path),
    proposals: store.proposals(path).map(proposal => ({ ...proposal,
      stale: !!proposal.needsReview || !!proposal.card && proposal.baseCardVersion !== cardVersion(read?.doc.cards.find(card => card.id === proposal.card)) })), history: store.historyAll(path) };
  state.hash = createHash('sha256').update(JSON.stringify(state)).digest('hex').slice(0, 16);
  return state;
}

export async function install(ctx, records = sessionRecords, options = {}) {
  const store = options.store ?? createProjectStore();
  const appendPluginRecord = await records();
  const schema = { parse: parseProject };
  const projection = await registerProjection(ctx, { key: PROJECT_KEY, stateVersion: 6, stateSchema: schema,
    init: blankProject, apply: foldProject,
    wire: { viewSchema: schema, view: state => state, summary: false } });
  // Mirror the workspace into this session when it changed, so the view stays current.
  const publish = async session => {
    const path = cardsPath(ctx, store, session);
    const update = async target => {
      for (const receipt of path ? store.receipts(path, target.id) : []) {
        const prior = projection.stateOf(target)?.proposals?.find(row => row.id === receipt.id);
        await appendPluginRecord(target, PROPOSAL_EVENT, prior?.anchor ? { ...receipt, anchor: prior.anchor } : receipt);
        store.acknowledge(path, receipt);
      }
      if (cardsPath(ctx, store, target) !== path) return;
      const next = snapshot(ctx, store, target);
      const previous = projection.stateOf(target);
      if (previous?.hash !== next.hash) {
        const known = new Set((previous?.proposals ?? []).map(row => row.originalId ?? row.id));
        const inlineNew = next.proposals.some(row => !known.has(row.originalId ?? row.id) &&
          ((row.chat ?? row.session) === target.id || row.session === previous?.guide?.childId));
        await appendPluginRecord(target, PROJECT_EVENT, { ...next, inlineNew });
      }
    };
    await update(session);
    if (!path) return;
    // Mirroring into other conversations is best effort: a session that was closed or detached
    // still sits in the agent registry, and its append throws (=#73). One unreachable view must not
    // fail the command the user actually ran; the current conversation above stays strict.
    const seen = new Set([session.id]);
    for (const agent of ctx.get('agents')?.list?.() ?? []) {
      const target = agent.session;
      if (!target || seen.has(target.id)) continue;
      seen.add(target.id);
      try {
        if (isDeepPtcSession(ctx, target) && !isSubagentSession(target) && cardsPath(ctx, store, target) === path) await update(target);
      } catch (error) {
        ctx.logger?.warn?.('Deep PTC: another conversation\'s project view was not updated (%s)', error?.message ?? error);
      }
    }
  };
  const enabled = () => { try { return options.enabled?.() !== false; } catch { return true; } };
  const proposalsOn = () => { try { return enabled() && options.proposals?.() !== false; } catch { return enabled(); } };
  const guide = projectGuide(ctx, projection, appendPluginRecord);
  const polish = projectPolisher(ctx, store, publish);
  const api = { ctx, store, publish, enabled, guide, polish, guideOf: session => projection.stateOf(session)?.guide,
    proposalsOn, stateOf: session => projection.stateOf(session), revisionOf: session => currentSnapshot(session)?.revising, turnOf: session => projection.stateOf(session)?.turn ?? 0 };
  bindRuntime(ctx, projectRuntime, { api });

  ctx.commands.register({ name: PROJECT_COMMAND, recordInput: false,
    description: '编辑项目特点卡片 / Edit project cards',
    handler: async ({ agent, rawInput, signal }) => {
      return command(api, agent?.session, rawInput, agent, signal);
    } });

  // A proposal for this conversation waits for the user like a card (lib/interaction/gate.mjs): the
  // model goes on only with their decision or their next message, which settles it unanswered.
  function currentSnapshot(session) {
    const view = projection.stateOf(session);
    return view?.path && view.path === cardsPath(ctx, store, session) ? view : undefined;
  }
  const ownProposals = session => (currentSnapshot(session)?.proposals ?? []).filter(row => row.session === session.id || row.chat === session.id);
  ctx.effect(() => registerWaitingSource({
    waiting: session => proposalsOn() ? ownProposals(session).map(row => ({ key: 'proposal:' + row.id, title: row.title ?? row.card ?? '' })) : [],
    async unanswer(host, agent, session, atChat) {
      const commands = host.get?.('commands');
      for (const proposal of ownProposals(session)) {
        if (atChat && !atChat.some(row => row.key === 'proposal:' + proposal.id)) continue;
        await commands?.execute?.(agent, '/' + PROJECT_COMMAND + ' ' + JSON.stringify({ op: 'unanswer', proposal: proposal.id }), [], new AbortController().signal);
      }
    },
  }), 'Deep PTC: project proposals wait for the user');

  // The tool itself is a Deep PTC preset row (lib/project-tool.mjs), so other modes never see it.
}

/** The runtime the preset row's tool uses; set once the profile-level layer is installed. */
export const projectRuntime = { api: undefined };

/** The project_cards tool, bound to the shared runtime at call time. */
export function projectToolDefinition(runtime = projectRuntime) {
  const definition = toolDefinition(new Proxy({}, { get: (_target, key) => {
    if (runtime.api === undefined) throw new Error('Project cards are not ready yet; try again in a moment');
    return runtime.api[key];
  } }));
  const execute = definition.execute;
  return { ...definition, async execute(args, exec) {
    if (runtime.api === undefined) throw new Error('Project cards are not ready yet; try again in a moment');
    if (!runtime.api.enabled()) throw new Error('Project cards are turned off in settings');
    return execute(args, exec);
  } };
}

function toolDefinition(api) {
  const item = { type: 'object', additionalProperties: false, required: ['text'], properties: {
    id: { type: 'string', description: 'Existing item id to keep (R…, F…, Q…); omit for a new item.' },
    text: { type: 'string', description: 'One precise, self-contained rule or record, up to 500 characters.' },
    status: { type: 'string', enum: [...REQUIREMENT_STATES, 'dropped'], description: 'requirements: active, done or superseded; tasks: done or dropped.' },
    by: { type: 'string', description: 'requirements only: the Q id that supersedes this one.' },
    note: { type: 'string', description: 'suggest only: a short note when you changed the meaning or merged entries.' },
  } };
  return {
    name: PROJECT_TOOL,
    // Deep PTC's own tool: its full schema stays in the run_code SDK instead of the compact catalog.
    resident: true,
    description: 'Read and maintain the workspace’s settings (user-owned R) and records (F features, Q requirements). Use propose with a tailored question and versions when you can draft alternative settings; use clarify when more information is needed and write for records; the user approves proposals in the main chat. When asked to polish a draft, reply with suggest (draft id + the polished entries); the user reviews it in the editor. Load deep-ptc-project-cards for guidance.',
    parameters: { type: 'object', additionalProperties: false, required: ['action'], properties: {
      questions: reviewQuestions,
      ...versionFields({ title: { type: 'string' }, category: { type: 'string', enum: CATEGORIES },
        items: { type: 'array', items: item, description: 'This version’s additions and edits relative to the current card.' },
        remove: { type: 'array', items: { type: 'string' }, description: 'Existing item IDs removed by this version only.' } }, ['items']),
      action: { type: 'string', enum: ['read', 'propose', 'write', 'setup', 'suggest', 'clarify'] },
      draft: { type: 'string', description: 'suggest: the draft id from the polish request.' },
      status: { type: 'string', enum: ['guiding', 'deferred'], description: 'setup: record a setup question in progress or an explicit user deferral.' },
      summary: { type: 'string', description: 'setup: the outstanding question or brief draft for other conversations in this workspace.' },
      card: { type: 'string', description: 'read: one card id (omit for every card). propose: id of the existing setting card to change (always pass it when editing a card; omit only for a brand-new card). write: features or requirements.' },
      title: { type: 'string', description: 'Card title (propose; optional for write).' },
      category: { type: 'string', enum: CATEGORIES, description: 'propose: the setting card topic group.' },
      items: { type: 'array', items: item, description: `At most ${MAX_ITEMS}. propose: only what changes; a reworded item keeps its id, a new item has none, and items you leave out stay as they are. write: the full list, or the new items with mode append.` },
      remove: { type: 'array', items: { type: 'string' }, description: 'propose: ids of existing items to delete from the card.' },
      mode: { type: 'string', enum: ['replace', 'append'], description: 'write only; default replace.' },
      reason: { type: 'string', description: 'propose: why, shown to the user.' },
      baseVersion: { oneOf: [{ type: 'string' }, { type: 'null' }], description: 'propose: when a polish request supplies a file version, copy it exactly.' },
    } },
    output: { schema: {}, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }] },
    async execute(args, exec) {
      const session = exec.agent?.session;
      if (!session) throw new Error('No active conversation');
      if (isSide(session) && args.action !== 'read') throw new Error(SIDE_READ_ONLY);
      if (isSubagentSession(session) && !['read', 'suggest'].includes(args.action)) throw new Error(REPORT_TO_PARENT);
      if (!isDeepPtcSession(api.ctx, session)) throw new Error('Project cards are edited in Evolve PTC sessions only');
      const { store } = api;
      const path = cardsPath(api.ctx, store, session);
      if (path === undefined) throw new Error('No workspace');
      if (store.info(path).migration) throw new Error('Resolve project card migration in the workspace panel first. / 请先在项目卡页面处理迁移。');
      const file = store.read(path, { fresh: true });
      const doc = file?.doc ?? blankDoc();
      if (args.action === 'clarify' || (args.action === 'propose' && args.questions !== undefined)) {
        return postClarification(exec, 'project', args);
      }
      if (args.action === 'read') {
        if (typeof args.card === 'string' && args.card !== '') {
          const card = doc.cards.find(row => row.id === args.card);
          if (card === undefined) throw new Error(`No card ${args.card}. Cards: ${doc.cards.map(row => row.id).join(', ') || 'none'}`);
          return { path, version: file?.version ?? null, card };
        }
        return { path, workspaceId: store.info(path).workspaceId, exists: file !== undefined, version: file?.version ?? null,
          cards: doc.cards, setupStatus: setupStatus(store, path) ?? null, setup: store.setup(path), proposals: store.proposals(path) };
      }
      if (args.action === 'setup') {
        if (!['guiding', 'deferred'].includes(args.status)) throw new Error('Expected guiding or deferred');
        store.setSetup(path, args.status, session.id, typeof args.summary === 'string' ? args.summary : '');
        await api.publish(session);
        return { status: args.status };
      }
      if (args.action === 'suggest') {
        if (!validDraftId(args.draft)) throw new Error('suggest needs the draft id from the polish request');
        return api.polish.suggest({ session, path, draftId: args.draft, items: args.items });
      }
      if (args.action === 'propose') {
        if (!api.proposalsOn()) throw new Error('Project card proposals are turned off in settings. Tell the user in text what you would change; they can edit the cards themselves.');
        const chat = session;
        const revision = api.revisionOf(chat);
        if (revision && args.card !== undefined && args.card !== revision.card) throw new Error('Redraft the returned proposal first: ' + revision.title);
        if (revision?.card && args.card === undefined) args = { ...args, card: revision.card };
        if (Object.hasOwn(args, 'baseVersion') && args.baseVersion !== (file?.version ?? null)) {
          throw new Error('The draft is based on an older project cards file. Ask the user to review the latest cards.');
        }
        const current = args.card === undefined ? undefined : doc.cards.find(row => row.id === args.card);
        if (args.card !== undefined && current === undefined) throw new Error(`Unknown card ${args.card}`);
        if (current !== undefined && MODEL_KINDS.includes(current.kind)) throw new Error('Use write for the features and requirements cards');
        if (args.versions !== undefined && (args.items?.length || args.remove?.length)) throw new Error('Put items and remove inside each version when offering alternatives.');
        const review = readReview(args, option => {
          if (!Array.isArray(option.items)) throw new Error('versions.items: expected an array');
          return proposalDraft(doc, current, { ...option, title: option.title ?? args.title, category: option.category ?? args.category });
        });
        const first = review?.options?.[0];
        const draft = first ? { title: first.title, category: first.category, items: first.items, preview: first.preview, diff: first.diff, delta: first.delta }
          : proposalDraft(doc, current, args);
        const proposal = store.propose(path, { ...draft, ...(review ? { review } : {}),
          ...(revision ? { revises: revision.id, reviewOrder: revision.anchor } : {}), card: current?.id,
          source: 'chat', chat: chat.id, turn: api.turnOf(chat),
          baseRev: current?.rev, baseCardVersion: cardVersion(current), reason: typeof args.reason === 'string' ? args.reason.trim().slice(0, 300) : '',
          session: session.id });
        await api.publish(session);
        noteMobileView(exec, 'proposal:' + proposal.id, () => proposalView(proposal, hostLanguage()));
        return { proposal: proposal.id, status: 'awaiting user approval in the main chat', next: WAITS_NEXT, ...(review?.options ? { versions: review.options.map(v => v.label) } : { diff: diffText(draft.diff) }) };
      }
      if (args.action === 'write') {
        if (!MODEL_KINDS.includes(args.card)) throw new Error('write takes card features, requirements or tasks');
        const current = doc.cards.find(row => row.kind === args.card);
        let items = args.mode === 'append' ? [...current?.items ?? [], ...args.items ?? []] : args.items ?? [];
        // The tasks card keeps the newest MAX_ITEMS entries; the cap is high enough that archived
        // tasks never push older ones out in practice.
        if (args.card === 'tasks') items = items.slice(-MAX_ITEMS);
        const result = writeCard(doc, { id: current?.id, kind: args.card, title: args.title ?? current?.title ?? DEFAULT_TITLES[args.card], items });
        if (result.error) throw new Error(result.error);
        // Preserve item order and identity. An unchanged write must not create
        // a new revision, a history entry or an updated context record.
        if (current?.title === result.card.title && isDeepStrictEqual(current.items, result.card.items)) {
          return { card: current.id, rev: current.rev, changes: 'none' };
        }
        if (store.saveCard) await store.saveCard(path, result.doc, file?.version ?? null, result.previous);
        else {
          store.write(path, result.doc, file?.version ?? null);
          store.remember(path, result.previous);
        }
        await api.publish(session);
        return { card: result.card.id, rev: result.card.rev, changes: diffText(result.diff) || 'none' };
      }
      throw new Error('action must be read, propose, write, setup or suggest');
    },
  };
}
