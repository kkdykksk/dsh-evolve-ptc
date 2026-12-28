import { isSide, SIDE_READ_ONLY } from '../core/rc-host.mjs';
// What the user does to the project cards from the panel and the cards (the deep-ptc-project command):
// edit, approve or return proposals, roll back, polish and refresh.
// Split from lib/project-context.mjs, which still exports command.
import { validDraftId } from './project-polish.mjs';
import { blankDoc, mergeProposal, MODEL_KINDS, diffText, removeCard, writeCard } from './project-cards.mjs';
import { attachWorkspace, legacyExport } from './workspace-owner.mjs';
import { isSubagentSession, REPORT_TO_PARENT } from '../interaction/subagent-interaction.mjs';
import { isDeepPtcSession } from '../core/session-preset.mjs';
import { NO_SESSION, PROJECT_SOURCE, coded, deliver, projectRequestView, projectView } from '../cards/model-view.mjs';
import { cardsPath, cardVersion, isRecord } from './project-state.mjs';

const ok = text => ({ kind: 'success', text });

const fail = text => ({ kind: 'error', text });

/**
 * Apply one edit from the 特点卡片 view. Success texts start with `v<rev>` so the view can quote them.
 * After a change the server tells the model itself (lib/model-view.mjs projectView) and prefixes the
 * text with `[dpt:notified]`; the view then sends nothing of its own.
 */
export async function command(api, session, rawInput, agent, signal) {
  if (!session) return fail(NO_SESSION);

  if (!api.enabled()) return fail('Project cards are turned off in settings. / 特点卡片已在设置中关闭。');
  if (!isDeepPtcSession(api.ctx, session)) return fail('Project cards are edited in Evolve PTC sessions. / 特点卡片只能在进化 PTC 会话中修改。');
  let request;
  try { request = JSON.parse(String(rawInput ?? '')); } catch { return fail('Invalid request. / 无效的请求。'); }
  if (request === null || typeof request !== 'object') return fail('Invalid request. / 无效的请求。');
  if (isSide(session) && request.op !== 'refresh') return fail(SIDE_READ_ONLY);
  if (isSubagentSession(session) && request.op !== 'refresh') return fail(REPORT_TO_PARENT);
  const { store } = api;
  if (request.op === 'refresh' || request.op === 'bind-workspace') {
    try {
      if (request.op === 'bind-workspace') await attachWorkspace(api.ctx, session, request.workspaceId);
      await api.publish(session);
      return ok('refreshed');
    } catch (error) { return fail(error.message); }
  }
  const path = cardsPath(api.ctx, store, session);
  if (!path && request.op === 'legacy-export') {
    const source = legacyExport(api.ctx,session);
    return source ? ok(JSON.stringify({source})) : fail('当前目录没有可导出的旧版项目卡。 / No legacy document in this directory.');
  }
  if (!path) return fail('No workspace. / 当前对话未绑定工作区，请在项目卡中选择。');
  if (request.op !== 'refresh' && api.stateOf?.(session)?.path && api.stateOf(session).path !== path) {
    await api.publish(session);
    return fail('Workspace changed. / 工作区已改变，请刷新后重新操作。');
  }
  if (request.path !== undefined && request.path !== path) return fail('Workspace changed. / 工作区已改变，请刷新。');
  if (['migrate','import-preview','import','export','restore-import'].includes(request.op)) {
    if (request.path !== path) return fail('Workspace changed. / 工作区已改变，请刷新。');
    try {
      if (request.op === 'export') return ok(JSON.stringify({ source: store.read(path)?.source ?? '' }));
      if (request.op === 'import-preview') return ok(JSON.stringify(store.preview(path, request.source)));
      if (request.op === 'migrate') store.migrate(path, request.generation, request.tokens);
      if (request.op === 'import') store.importCards(path, request.source, request.baseVersion, request.mode, request.token);
      if (request.op === 'restore-import') store.restore(path, request.baseVersion);
      await api.publish(session);
      return ok('updated');
    } catch (error) { return fail(error.message); }
  }
  if (store.info(path).migration) return fail('请先确认项目卡迁移。 / Resolve the workspace import first.');
  const notify = async (view, owner) => {
    if (cardsPath(api.ctx, store, session) !== path) return false;
    // Older views send their own steering message after success.
    if (request.serverNotice !== true) return false;
    view = { ...view, receipt: { kind: 'project', via: 'project', event: request.op,
      ...request.proposal ? { id: request.proposal } : {}, ...view.receipt } };
    try {
      const sent = await deliver(agent, view, PROJECT_SOURCE);
      const author = owner && owner !== session.id ? api.ctx.get('agents')?.get?.(owner) : undefined;
      if (author && isDeepPtcSession(api.ctx, author.session) && cardsPath(api.ctx, store, author.session) === path && !isSubagentSession(author.session) && api.guideOf?.(session)?.childId !== owner) await deliver(author, view, PROJECT_SOURCE);
      return sent;
    }
    catch (error) { api.ctx.logger?.warn?.('Deep PTC: project notice not delivered (%s)', error.message); return false; }
  };
  const told = (sent, text) => ok(sent ? coded('notified', text) : text);
  if (request.op === 'ask') {
    if (request.kind !== 'guide-first' && request.kind !== 'guide-more') return fail('Invalid request. / 无效的请求。');
    await api.guide.stop(session);
    return told(await notify(projectRequestView(request.kind)), 'asked');
  }
  // Polishing never waits on the model: the request returns once the work is started.
  if (request.op === 'polish' || request.op === 'polish-dismiss') {
    try {
      if (cardsPath(api.ctx, store, session) !== path) return fail('Workspace changed. / 工作区已改变，请刷新。');
      if (request.op === 'polish-dismiss') {
        if (!validDraftId(request.draftId)) return fail('Invalid draft. / 无效的草稿。');
        await api.polish.dismiss({ session, path, draftId: request.draftId });
        return ok('dismissed');
      }
      const started = await api.polish.start({ session, agent, path, request, signal });
      const sent = started.instruction ? await notify(projectRequestView('polish', started.instruction)) : false;
      const body = JSON.stringify({ started: request.by === 'chat' ? 'chat' : 'subagent', ...started.instruction && !sent ? { instruction: started.instruction } : {} });
      return told(sent, body);
    } catch (error) { return fail(String(error?.message ?? error)); }
  }
  if (['guide-start', 'guide-reply', 'guide-stop', 'setup-defer'].includes(request.op)) {
    try {
      await api.guide.stop(session);
      if (request.op === 'guide-stop') return ok('accepted');
      if (cardsPath(api.ctx, store, session) !== path) return fail('Workspace changed. / 工作区已改变，请刷新。');
      const deferred = request.op === 'setup-defer';
      api.store.setSetup(path, deferred ? 'deferred' : 'guiding', session.id);
      await api.publish(session);
      if (deferred) return ok('accepted');
      const view = projectRequestView('guide-first');
      if (request.op === 'guide-reply' && typeof request.message === 'string') view.text += '\nUser input: ' + request.message.slice(0, 8000);
      return told(await notify(view), 'asked');
    } catch (error) { return fail(String(error?.message ?? error)); }
  }
  const currentFile = store.read(path, { fresh: true });
  const version = currentFile?.version ?? null;
  const doc = currentFile?.doc ?? blankDoc();
  const stale = async () => {
    await api.publish(session);
    return fail('Project cards changed. Review the latest cards before applying your draft. / 特点卡片已更新，请先查看新内容，再提交草稿。');
  };
  if (['submit', 'delete', 'rollback', 'check'].includes(request.op)
    && (request.baseVersion !== version || request.path !== path)) return stale();
  const conflict = result => fail(result.conflict
    ? 'This card was changed elsewhere; reload and edit again. / 这张卡片已在别处被修改，请刷新后重新编辑。' : result.error);
  const save = (result, previous) => {
    if (store.saveCard) return store.saveCard(path, result.doc, version, previous);
    store.write(path, result.doc, version);
    store.remember(path, previous);
  };
  try {
    switch (request.op) {
      case 'check':
        return ok('current');
      case 'submit': {
        const current = doc.cards.find(row => row.id === request.card);
        if (current !== undefined && MODEL_KINDS.includes(current.kind)) return fail('The model maintains this card; question an entry instead. / 这张卡片由模型维护，请对条目提出质疑。');
        const result = writeCard(doc, { id: request.card, kind: 'setting', title: request.title, category: request.category, items: request.items, baseRev: request.baseRev });
        if (result.error) return conflict(result);
        await save(result, result.previous);
        await api.publish(session);
        const change = diffText(result.diff) || '=';
        return told(await notify(projectView({ op: current === undefined ? 'create' : 'submit', card: result.card, change })), `v${result.card.rev} · ${result.card.id} · ${change}`);
      }
      case 'question': {
        const card = doc.cards.find(row => row.id === request.card);
        const item = card?.items.find(row => row.id === request.item);
        const question = typeof request.question === 'string' ? request.question.trim().slice(0, 2000) : '';
        if (item === undefined || question === '') return fail('Invalid request. / 无效的请求。');
        return told(await notify(projectView({ op: 'question', card, item, question })), 'question');
      }
      case 'delete': {
        const result = removeCard(doc, request.card, request.baseRev);
        if (result.error) return conflict(result);
        await save(result, result.card);
        await api.publish(session);
        return told(await notify(projectView({ op: 'delete', card: result.card })), `deleted · ${result.card.id}`);
      }
      case 'rollback': {
        const version = store.history(path, request.card).find(row => row.rev === request.rev);
        if (version === undefined) return fail('Unknown version. / 未知的版本。');
        const result = writeCard(doc, { id: request.card, title: version.title, category: version.category, items: version.items, baseRev: request.baseRev });
        if (result.error) return conflict(result);
        if (MODEL_KINDS.includes(result.card.kind)) return fail('The model maintains this card. / 这张卡片由模型维护。');
        await save(result, result.previous);
        await api.publish(session);
        const change = diffText(result.diff) || '=';
        return told(await notify(projectView({ op: 'rollback', card: result.card, change, fromRev: request.rev })), `v${result.card.rev} · ${result.card.id} · ${change}`);
      }
      case 'approve': {
        const proposal = store.proposals(path).find(row => row.id === request.proposal);
        if (proposal === undefined) return fail('Unknown proposal. / 未知的提案。');
        if (proposal.needsReview) return fail('Review the imported proposal again. / 导入后需重新核对提案。');
        const prior = doc.cards.find(card => card.id === proposal.card);
        if (proposal.card !== undefined && proposal.baseCardVersion !== cardVersion(prior)) {
          await api.publish(session);
          return fail('The proposed card changed. Ask for an updated proposal. / 原卡片已更新，请让模型重新提案。');
        }
        const chosen = proposal.review?.options?.find(option => option.value === request.choice);
        if ((request.choice !== undefined && !chosen) || (proposal.review?.options && (!chosen || request.edit !== undefined))) return fail('Select one of the offered versions before approving.');
        const draft = chosen ?? request.edit ?? proposal;
        if (!isRecord(draft) || !Array.isArray(draft.items) || typeof draft.title !== 'string' || !draft.title.trim()) return fail('Invalid proposal edit.');
        const result = writeCard(doc, { id: proposal.card, kind: 'setting', title: draft.title, category: draft.category, items: draft.items, baseRev: proposal.baseRev });
        if (result.error) return conflict(result);
        const change = diffText(result.diff) || '=';
        // Keep the approval in the conversation's log: the chat shows it as a read-only card after it settles.
        store.settle(path, proposal.id, { v: 1, session: proposal.chat ?? (api.guideOf?.(session)?.childId === proposal.session ? session.id : proposal.session), turn: proposal.turn, id: proposal.id, at: proposal.at, card: result.card.id, title: result.card.title,
          ...(proposal.review ? { review: proposal.review } : {}), ...(chosen ? { selected: chosen.value } : {}),
          outcome: 'approved', change, baseRev: proposal.baseRev, created: prior === undefined, before: Array.isArray(prior?.items) ? prior.items : [], after: result.card.items,
          source: proposal.source, reason: proposal.reason }, { doc: result.doc, previous: result.previous, version });
        await api.publish(session);
        const notice = projectView({ op: 'approve', card: result.card, change, proposal: proposal.id });
        if (chosen) {
          notice.text += '\nSelected version: ' + chosen.label;
          notice.receipt.choice = chosen.value;
        }
        return told(await notify(notice, proposal.session), `v${result.card.rev} · ${result.card.id} · ${change}`);
      }
      case 'rebase': {
        const proposal = store.proposals(path).find(row => row.id === request.proposal);
        const current = doc.cards.find(card => card.id === proposal?.card);
        if (!current || current.kind !== 'setting' || !proposal?.delta) return fail('Request a new proposal for this card. / 请重新提案。');
        let options, draft;
        try {
          options = proposal.review?.options?.map(option => ({ ...option, ...proposalDraft(doc, current, option.delta) }));
          draft = proposalDraft(doc, current, proposal.delta);
        } catch (error) { return fail(error.message); }
        store.revise(path, proposal.id, { ...draft, ...(options ? { review: { ...proposal.review, options } } : {}),
          originalId: proposal.originalId ?? proposal.id, baseRev: current.rev, baseCardVersion: cardVersion(current) });
        await api.publish(session);
        return ok('Review the merged proposal. / 请检查合并结果。');
      }
      case 'unanswer': {
        const proposal = store.proposals(path).find(row => row.id === request.proposal);
        if (proposal === undefined) return fail('Unknown proposal. / 未知的提案。');
        const current = doc.cards.find(card => card.id === proposal.card);
        const title = proposal.title ?? current?.title ?? proposal.card ?? '';
        store.settle(path, proposal.id, { v: 1, session: proposal.chat ?? (api.guideOf?.(session)?.childId === proposal.session ? session.id : proposal.session), turn: proposal.turn, id: proposal.id, at: proposal.at, card: proposal.card, title,
          ...(proposal.review ? { review: proposal.review } : {}), outcome: 'unanswered', change: 'unanswered', baseRev: proposal.baseRev, created: proposal.card === undefined, before: Array.isArray(current?.items) ? current.items : [],
          after: proposal.preview ?? proposal.items ?? [], source: proposal.source, reason: proposal.reason });
        await api.publish(session);
        return ok('unanswered');
      }
      case 'reject':
      case 'rethink': {
        const returned = request.op === 'rethink';
        const feedback = typeof request.feedback === 'string' ? request.feedback.trim().slice(0, 1000) : '';
        const proposal = store.proposals(path).find(row => row.id === request.proposal);
        if (proposal === undefined) return fail('Unknown proposal. / 未知的提案。');
        const current = doc.cards.find(card => card.id === proposal.card);
        const title = proposal.title ?? current?.title ?? proposal.card ?? '';
        store.settle(path, proposal.id, { v: 1, session: proposal.chat ?? (api.guideOf?.(session)?.childId === proposal.session ? session.id : proposal.session), turn: proposal.turn, id: proposal.id, at: proposal.at, card: proposal.card, title,
          ...(proposal.review ? { review: proposal.review } : {}), outcome: returned ? 'returned' : 'rejected', ...(returned ? { requiresRevision: true } : {}), ...(returned && feedback ? { feedback } : {}), change: returned ? 'returned' : 'rejected', baseRev: proposal.baseRev, created: proposal.card === undefined, before: Array.isArray(current?.items) ? current.items : [],
          after: proposal.preview ?? proposal.items ?? [],
          source: proposal.source, reason: proposal.reason });
        await api.publish(session);
        const view = returned ? { receipt: { feedback }, summary: '提案 · 请求澄清', text: 'The user returned proposal ' + proposal.id + ' for ' + title +
          '. Use the feedback to redraft this one card and call project_cards propose again for fresh approval. Do not apply the feedback as an approval. Prior draft: ' + JSON.stringify(proposal.preview ?? proposal.items) + (feedback ? '\nUser feedback: ' + feedback : '') }
          : projectView({ op: 'reject', proposal: proposal.id, title });
        return told(await notify(view, proposal.session), returned ? 'returned' : 'rejected');
      }
      default:
        return fail('Invalid request. / 无效的请求。');
    }
  } catch (error) {
    if (error.code === 'PROJECT_CARDS_CONFLICT') return stale();
    throw error;
  }
}

// Each candidate is a separate delta against the same card revision, including on rebase.
export function proposalDraft(doc, current, delta) {
  const merged = mergeProposal(current, delta.items ?? [], delta.remove ?? []);
  if (merged.error) throw new Error(merged.error);
  const trial = writeCard(doc, { id: current?.id, kind: 'setting', title: delta.title ?? current?.title,
    category: delta.category ?? current?.category, items: merged.items });
  if (trial.error) throw new Error(trial.error);
  return { title: trial.card.title, category: trial.card.category, items: merged.items, preview: trial.card.items,
    diff: trial.diff, delta: { items: delta.items ?? [], remove: delta.remove ?? [], title: delta.title, category: delta.category } };
}
