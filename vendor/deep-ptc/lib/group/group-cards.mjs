import { createHash, randomUUID } from 'node:crypto';
import { targetsOf } from '../group-system/cards.mjs';
import { readCardInput } from '../cards/cards.mjs';
import { ledgerRuntime } from '../interaction/ledger.mjs';
import { outboxRuntime } from '../interaction/outbox.mjs';
import { noticeMessage } from '../interaction/sources.mjs';
import { resultText } from '../interaction/card-result.mjs';
import { ALL_MEMBER_IDS, CLI_MEMBER_IDS, groupRecords, memberLabel, pairKey } from './group-state.mjs';
import { approvalCard, formatIncomingCardPrompt, buildDelegationUiCard, buildInterAgentUiCard } from './group-card-views.mjs';

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function createGroupCards({
  ctx, store, readState, agentOf, emit, snapshotOf, isTurnActive, checkSend, sendToCli, isDisposed,
  assertAuthorized = () => {},
  executionOf = () => ({ state: 'ready', reason: '' }),
  assignmentOf = () => undefined,
  workspaceInfoOf = () => ({ kind: 'local', cwd: '', host: '', key: 'local:', localAvailable: true, reason: '' }),
  syncWorkspaceContext = async () => ({ changed: false, epoch: 0 }),
  epochOf = () => 0,
}) {
  // CLI approval requests waiting for the user, by card id: `{ sessionId, member, epoch, workspaceKey, resolve }`.
  const pendingApprovals = new Map();

  async function postMainLedgerCard(session, cardBody) {
    if (!cardBody || !ledgerRuntime.store) return undefined;
    try {
      const { version } = await ledgerRuntime.store.post(session, cardBody.id, cardBody);
      return version;
    } catch (error) {
      ctx.logger?.warn?.('Deep Group: could not mirror card to main ledger (%s)', error?.message ?? error);
      return undefined;
    }
  }

  async function recordDelivery(session, cardId, target, state, extra = {}) {
    if (isDisposed()) return;
    const entry = {
      state,
      ...(extra.reason ? { reason: String(extra.reason) } : {}),
      ...(extra.turnId ? { turnId: String(extra.turnId) } : {}),
      ...(Number.isSafeInteger(extra.epoch) ? { epoch: extra.epoch } : {}),
      at: Date.now(),
    };
    const deliveredTo = (state === 'delivered' || state === 'accepted' || state === 'completed') ? [target] : undefined;
    await store.append(session, groupRecords.updateCard(cardId, {
      ...(deliveredTo ? { deliveredTo } : {}),
      deliveries: { [target]: entry },
    }));
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
  }

  async function notifyDsh(session, text, summary, receipt) {
    const exec = executionOf(session);
    if (receipt) {
      text = resultText(text, { via: 'group', ...receipt });
      if (exec.state !== 'ready' && outboxRuntime.notify) {
        const agent = agentOf(session.id);
        if (agent) await outboxRuntime.notify(agent, 'notice', text, summary, { wake: false });
      }
    }
    // Respect persistent pause / unavailable / waiting card: never auto-wake or steer DSH past pause or waiting.
    if (exec.state === 'paused' || exec.state === 'unavailable') {
      return { receipt: 'queued', legacy: 'paused', reason: exec.reason || 'Deep PTC is paused.' };
    }
    if (exec.state === 'waiting') {
      return { receipt: 'queued', legacy: 'waiting', reason: exec.reason || 'Waiting for user answer.' };
    }
    const agent = agentOf(session.id);
    if (!agent) return { receipt: 'failed', legacy: 'unavailable', reason: 'Main DSH session is unavailable.' };
    try {
      if (outboxRuntime.notify) {
        const res = await outboxRuntime.notify(agent, 'notice', text, summary);
        if (res === 'sent') return { receipt: 'delivered', legacy: 'sent', reason: '' };
        if (res === 'queued') return { receipt: 'queued', legacy: 'queued', reason: 'Queued in DSH outbox.' };
        return { receipt: 'failed', legacy: res || 'unavailable', reason: `Outbox returned ${res || 'unavailable'}.` };
      }
      if (typeof agent.steer === 'function') {
        agent.steer(await noticeMessage('notice', text, summary));
        return { receipt: 'delivered', legacy: 'sent', reason: '' };
      }
    } catch (error) {
      ctx.logger?.warn?.('Deep Group: could not notify DSH (%s)', error?.message ?? error);
      return { receipt: 'failed', legacy: 'unavailable', reason: String(error?.message ?? error) };
    }
    return { receipt: 'failed', legacy: 'unavailable', reason: 'Main DSH agent cannot receive notifications.' };
  }

  async function postUiCard(session, from, payload) {
    assertAuthorized(session);
    if (assignmentOf(session)?.blocked && payload.actions?.some?.(a => a?.run)) {
      throw new Error('Deep Assignment Block: cannot post executable buttons until confirmed and running.');
    }
    const parsed = readCardInput({
      id: payload.id || `dg-${Date.now().toString(36)}`,
      title: payload.title,
      subtitle: payload.subtitle || `Deep Group · ${memberLabel(from)}`,
      icon: payload.icon,
      tone: payload.tone || 'info',
      blocks: payload.blocks,
      lines: payload.lines,
      note: payload.note,
      actions: payload.actions,
    });
    if (parsed.issues !== undefined) throw new Error(parsed.issues.join('; '));
    const cardId = `gc-${randomUUID().slice(0, 8)}`;
    let ref;
    if (payload.showInMain !== false) {
      const source = JSON.stringify([from, epochOf(session), payload.id || cardId]);
      ref = await postMainLedgerCard(session, { ...parsed.card, id: 'group-ui-' + createHash('sha256').update(source).digest('hex').slice(0,32) });
    }
    const ledgerCardId = ref?.id ?? '';
    const record = {
      id: cardId,
      kind: 'ui_card',
      from,
      to: 'user',
      priority: 'normal',
      tone: parsed.card.tone ?? 'info',
      title: parsed.card.title,
      subtitle: parsed.card.subtitle ?? '',
      blocks: parsed.card.blocks,
      note: parsed.card.note ?? '',
      status: 'open',
      ledgerCardId,
      ...(ref ? { ledgerRev: ref.rev } : {}),
      epoch: epochOf(session),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await store.append(session, groupRecords.addCard(record));
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
    return { id: cardId, ledgerCardId, ...(ref ? { ledgerRev:ref.rev } : {}), status: 'posted' };
  }

  async function deliverCardToTarget(session, card, target, { autoWake }) {
    const epoch = epochOf(session);
    if (!autoWake) {
      await recordDelivery(session, card.id, target, 'recorded', { epoch, reason: 'Recorded without auto-wake.' });
      return 'recorded';
    }
    const exec = executionOf(session);
    if (exec.state === 'paused' || exec.state === 'unavailable') {
      await recordDelivery(session, card.id, target, 'queued', {
        epoch,
        reason: exec.reason || 'Execution is paused; auto-dispatch blocked.',
      });
      return 'paused';
    }
    if (target === 'dsh') {
      const outcome = await notifyDsh(session, formatIncomingCardPrompt(card), `${memberLabel(card.from)} → DSH · ${card.title}`);
      await recordDelivery(session, card.id, target, outcome.receipt, { epoch, reason: outcome.reason });
      return outcome.legacy;
    }
    if (exec.state === 'waiting') {
      await recordDelivery(session, card.id, target, 'queued', {
        epoch,
        reason: exec.reason || 'Waiting for user answer; auto-dispatch held.',
      });
      return 'waiting';
    }
    const ws = workspaceInfoOf(session);
    if (!ws.localAvailable) {
      await recordDelivery(session, card.id, target, 'failed', { epoch, reason: ws.reason });
      return 'unavailable';
    }
    if (!readState(session).members?.[target]?.awake) {
      await recordDelivery(session, card.id, target, 'recorded', {
        epoch,
        reason: `${memberLabel(target)} is sleeping / offline.`,
      });
      return 'inactive';
    }
    if (isTurnActive(session.id, target)) {
      await recordDelivery(session, card.id, target, 'queued', {
        epoch,
        reason: `${memberLabel(target)} is busy running another turn.`,
      });
      return 'busy';
    }

    // Do not block an incoming MCP tool call on another model's entire turn.
    try { checkSend(session, target, card.title); }
    catch (error) {
      ctx.logger?.warn?.('Deep Group: dispatch unavailable (%s)', error.message);
      await recordDelivery(session, card.id, target, 'failed', { epoch, reason: error.message });
      return 'unavailable';
    }
    await recordDelivery(session, card.id, target, 'delivered', { epoch, reason: 'Dispatched to CLI runner.' });
    const turn = sendToCli(session, target, formatIncomingCardPrompt(card), {
      role: 'system',
      from: card.from,
      onAccepted: turnId => {
        if (!isDisposed() && epochOf(session) === epoch) {
          void recordDelivery(session, card.id, target, 'accepted', { epoch, turnId, reason: 'Accepted by CLI runner.' });
        }
      },
    });
    void turn.then(result => {
      if (isDisposed() || epochOf(session) !== epoch) return undefined;
      if (result.interrupted) {
        return recordDelivery(session, card.id, target, 'failed', { epoch, turnId: result.streamId, reason: 'Turn interrupted before completion.' });
      }
      const latestCard = readState(session).cards.find(c => c.id === card.id);
      const currentDelivery = latestCard?.deliveries?.[target]?.state;
      if (currentDelivery === 'completed') return undefined;
      return recordDelivery(session, card.id, target, 'completed', { epoch, turnId: result.streamId, reason: 'CLI turn completed.' });
    }).catch(error => {
      ctx.logger?.warn?.('Deep Group: delivery to %s failed (%s)', target, error?.message ?? error);
      if (!isDisposed() && epochOf(session) === epoch) {
        void recordDelivery(session, card.id, target, 'failed', { epoch, reason: String(error?.message ?? error) });
      }
    });
    return 'dispatched';
  }

  async function dispatchDelegation(session, card) {
    const current = assignmentOf(session);
    if (current && (current.blocked || current.taskVersion !== card.taskVersion || current.leaderRev !== card.leaderRev ||
      (current.leader && card.from !== 'user' && card.from !== current.leader))) {
      await recordDelivery(session, card.id, card.to, 'queued', { reason: 'Task or leader changed. Request fresh delegation.' });
      return 'queued';
    }
    const exec = executionOf(session);
    const epoch = epochOf(session);
    if (exec.state === 'paused' || exec.state === 'unavailable') {
      await recordDelivery(session, card.id, card.to, 'queued', {
        epoch,
        reason: exec.reason || 'Execution is paused; delegation not dispatched.',
      });
      return 'paused';
    }
    if (exec.state === 'waiting') {
      await recordDelivery(session, card.id, card.to, 'queued', {
        epoch,
        reason: exec.reason || 'Waiting for user answer; delegation held.',
      });
      return 'waiting';
    }
    if (CLI_MEMBER_IDS.includes(card.to)) {
      const ws = workspaceInfoOf(session);
      if (!ws.localAvailable) {
        await recordDelivery(session, card.id, card.to, 'failed', { epoch, reason: ws.reason });
        return 'unavailable';
      }
      if (!readState(session).members?.[card.to]?.awake) {
        await recordDelivery(session, card.id, card.to, 'failed', { epoch, reason: 'Member is asleep. No implicit wake.' });
        return 'inactive';
      }
    }
    return deliverCardToTarget(session, card, card.to, { autoWake: true });
  }

  async function sendGroupCard(session, from, payload) {
    assertAuthorized(session);
    await syncWorkspaceContext(session);
    const kind = ['reminder', 'bug_report', 'handoff', 'question'].includes(payload.kind) ? payload.kind : 'reminder';
    if (kind === 'question' && from !== 'user' && assignmentOf(session)?.leader === from) {
      throw new Error('Use team help.ask for a one-time user-approved consultation.');
    }
    const to = payload.to ?? 'all';
    if (to !== 'all' && !ALL_MEMBER_IDS.includes(to)) throw new Error('Invalid recipient.');
    if (to === from) throw new Error('Cannot send an inter-agent card to yourself.');
    const priority = payload.priority === 'high' || kind === 'bug_report' ? 'high' : 'normal';
    const items = Array.isArray(payload.items)
      ? payload.items.map(item => isRecord(item) ? item : { section: kind === 'bug_report' ? 'BUG' : 'NOTE', text: String(item) })
      : [];
    const cardId = `gc-${randomUUID().slice(0, 8)}`;
    const recipients = readState(session).members;
    const targets = to === 'all' ? ALL_MEMBER_IDS.filter(id => id !== from && (id === 'dsh' || recipients[id]?.awake)) : [to];
    if (!targets.length) throw new Error('No available recipients.');
    const now = Date.now();
    const epoch = epochOf(session);
    const initialDeliveries = Object.fromEntries(targets.map(target => [target, { state: 'recorded', epoch, at: now }]));
    const card = {
      id: cardId,
      kind,
      from,
      to,
      priority,
      tone: kind === 'bug_report' ? 'danger' : kind === 'question' ? 'warn' : 'info',
      title: String(payload.title ?? '').trim() || kind,
      subtitle: `${memberLabel(from)} → ${memberLabel(to)}`,
      summary: String(payload.summary ?? '').trim(),
      severity: String(payload.severity ?? '').trim(),
      repro: String(payload.repro ?? '').trim(),
      items,
      status: 'open',
      epoch,
      deliveries: initialDeliveries,
      createdAt: now,
      updatedAt: now,
    };
    // A member's report stays on the board. Only the user can explicitly steer a peer.
    if (from === 'user' && (priority === 'high' || to === 'dsh' || to === 'all')) {
      card.ledgerCardId = (await postMainLedgerCard(session, buildInterAgentUiCard(card)))?.id ?? '';
    }
    await store.append(session, groupRecords.addCard(card));
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });

    const delivery = {};
    for (const target of targets) {
      const current = assignmentOf(session);
      // In led teams a report cannot be used as a free execution request.
      const autoWake = priority === 'high' && !current?.blocked && from === 'user';
      delivery[target] = await deliverCardToTarget(session, card, target, { autoWake });
    }
    const latestCard = readState(session).cards.find(item => item.id === cardId);
    return {
      id: cardId,
      kind,
      from,
      to,
      priority,
      delivery,
      deliveries: latestCard?.deliveries ?? initialDeliveries,
      autoWoke: Object.values(delivery).some(status => status === 'sent' || status === 'dispatched'),
      status: 'sent',
    };
  }

  async function delegateTask(session, from, payload) {
    assertAuthorized(session);
    await syncWorkspaceContext(session);
    const assignment = assignmentOf(session);
    if (assignment?.planned && from !== 'user') throw new Error('Use the approved Group System plan. Propose changes to the Leader.');
    if (assignment?.blocked) throw new Error('Deep Assignment Block: ' + assignment.blocked);
    if (assignment?.leader && from !== 'user' && assignment.leader !== from) throw new Error('Only the appointed leader can delegate. Send a request to the leader.');
    const to = payload.to;
    if (!ALL_MEMBER_IDS.includes(to)) throw new Error(`Invalid delegation target: ${to}`);
    if (to !== 'dsh' && !readState(session).members?.[to]?.awake) throw new Error('Wake the recipient before delegating. / 请先唤醒接收成员。');
    if (to === from) throw new Error('Cannot delegate a task to yourself.');
    const title = String(payload.title ?? '').trim();
    if (!title) throw new Error('Delegation requires a title.');
    const items = [
      ...(Array.isArray(payload.goals) ? payload.goals : []).map(text => ({ section: 'G', text: String(text) })),
      ...(Array.isArray(payload.constraints) ? payload.constraints : []).map(text => ({ section: 'C', text: String(text) })),
      ...(Array.isArray(payload.acceptance) ? payload.acceptance : []).map(text => ({ section: 'A', text: String(text) })),
    ].filter(item => item.text.trim() !== '');
    if (!items.length) throw new Error('Delegation requires at least one goal.');

    const state = readState(session);
    // A delegation the user creates is the user's own authorization.
    const byUser = from === 'user';
    const preAuthorized = byUser || (assignment?.leader === from && Boolean(state.authorizations?.[pairKey(from, to)]));
    const cardId = `gc-${randomUUID().slice(0, 8)}`;
    const now = Date.now();
    const epoch = epochOf(session);
    const card = {
      id: cardId,
      kind: 'task_delegation',
      ...(assignment ? { leaderRev: assignment.leaderRev, taskVersion: assignment.taskVersion } : {}),
      from,
      to,
      priority: 'high',
      tone: preAuthorized ? 'success' : 'warn',
      title,
      subtitle: `${memberLabel(from)} → ${memberLabel(to)}`,
      summary: String(payload.summary ?? '').trim(),
      items,
      status: preAuthorized ? 'approved' : 'pending_auth',
      authRule: byUser ? 'user' : preAuthorized ? 'session' : '',
      epoch,
      deliveries: { [to]: { state: 'recorded', epoch, at: now } },
      createdAt: now,
      updatedAt: now,
    };
    card.ledgerCardId = (await postMainLedgerCard(session, buildDelegationUiCard(card)))?.id ?? '';
    await store.append(session, groupRecords.addCard(card));
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });

    if (preAuthorized) {
      const status = await dispatchDelegation(session, card);
      const latestCard = readState(session).cards.find(item => item.id === cardId);
      return { id: cardId, status, deliveries: latestCard?.deliveries, authorizedBy: byUser ? 'user' : 'session', to };
    }
    return {
      id: cardId,
      status: 'pending_user_authorization',
      deliveries: card.deliveries,
      to,
      message: `Task delegation card ${cardId} is waiting for user approval (${memberLabel(from)} → ${memberLabel(to)}).`,
    };
  }

  /** A CLI asks to act outside its sandbox: post the card and wait for the user's decision. */
  async function requestCliApproval(session, member, request, epoch = epochOf(session), workspaceKey = workspaceInfoOf(session).key) {
    if (assignmentOf(session)?.blocked) return 'reject';
    const cardId = `ga-${randomUUID().slice(0, 8)}`;
    const decided = new Promise(resolve => pendingApprovals.set(cardId, { sessionId: session.id, member, epoch, workspaceKey, resolve }));
    try {
      await store.append(session, groupRecords.addCard({ ...approvalCard(cardId, member, request), epoch }));
    } catch (error) {
      pendingApprovals.delete(cardId);
      ctx.logger?.warn?.('Deep Group: could not post the approval card (%s)', error?.message ?? error);
      return 'reject';
    }
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
    return decided;
  }

  // Approvals that can no longer be answered (stop, sleep, clear, workspace switch, a closing runner) end as cancelled.
  function cancelApprovals(session, member) {
    if (!session?.id) return;
    for (const [cardId, entry] of pendingApprovals) {
      if (entry.sessionId !== session.id || (member !== undefined && entry.member !== member)) continue;
      pendingApprovals.delete(cardId);
      entry.resolve('cancel');
      void Promise.resolve().then(() => store.append(session, groupRecords.updateCard(cardId, { status: 'cancelled' })))
        .then(() => { if (!isDisposed()) emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) }); })
        .catch(() => {});
    }
  }

  async function decideApproval(session, card, decision) {
    if (card.from === 'opencode' && decision === 'session')
      throw new Error('OpenCode 仅支持单次批准或拒绝。 / Choose once or reject.');
    const entry = pendingApprovals.get(card.id);
    const currentEpoch = epochOf(session);
    const currentWs = workspaceInfoOf(session).key;
    if (!entry || entry.sessionId !== session.id || entry.epoch !== currentEpoch || (entry.workspaceKey && currentWs && entry.workspaceKey !== currentWs)) {
      if (entry) {
        pendingApprovals.delete(card.id);
        entry.resolve('cancel');
      }
      // Nothing valid waits for it any more (the turn ended, workspace changed, or DSH restarted).
      await store.append(session, groupRecords.updateCard(card.id, { status: 'expired' }));
      emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
      throw new Error('This request has expired: that turn is over. / 这个请求已失效：那一轮已经结束。');
    }
    const answer = decision === 'reject' || assignmentOf(session)?.blocked ? 'reject' : decision === 'session' ? 'session' : 'once';
    await store.append(session, groupRecords.updateCard(card.id, answer === 'reject'
      ? { status: 'rejected' } : { status: 'approved', authRule: answer }));
    if (pendingApprovals.get(card.id) !== entry) throw new Error('Request cancelled.');
    pendingApprovals.delete(card.id);
    entry.resolve(answer);
    const assignment = assignmentOf(session);
    if (!assignment?.planned && (!assignment?.leader || assignment.leader === 'dsh')) await notifyDsh(session, `User decided CLI request ${card.id}: ${answer}.`, 'CLI 审批 · ' + card.title,
      { kind: card.kind, id: card.id, event: answer, member: card.from });
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
    return snapshotOf(session.id);
  }

  const deciding = new Set();
  async function decideDelegation(session, cardId, decision) {
    assertAuthorized(session);
    await syncWorkspaceContext(session);
    if (!['once', 'session', 'reject'].includes(decision)) throw new Error('Invalid decision.');
    if (deciding.has(cardId)) throw new Error('Decision in progress.');
    deciding.add(cardId);
    try { return await applyDecision(session, cardId, decision); }
    finally { deciding.delete(cardId); }
  }

  async function applyDecision(session, cardId, decision) {
    const state = readState(session);
    const approval = state.cards.find(item => item.id === cardId && item.kind === 'cli_approval');
    if (approval) {
      if (approval.status !== 'pending_auth') throw new Error(`Card ${cardId} is already ${approval.status}.`);
      return decideApproval(session, approval, decision);
    }
    const card = state.cards.find(item => item.id === cardId && item.kind === 'task_delegation');
    if (!card) throw new Error(`Unknown delegation card: ${cardId}`);
    if (card.status !== 'pending_auth') throw new Error(`Delegation card ${cardId} is already ${card.status}.`);
    const current = assignmentOf(session);
    if (decision !== 'reject' && current?.planned && card.from !== 'user') throw new Error('Use the current plan. This delegation is no longer available.');
    if (decision !== 'reject' && card.to !== 'dsh' && !state.members?.[card.to]?.awake) throw new Error('Recipient is asleep. / 接收成员已休眠。');
    if (decision !== 'reject' && current && (current.blocked || card.taskVersion !== current.taskVersion || card.leaderRev !== current.leaderRev)) {
      throw new Error('Delegation is paused or stale. Check the current task and leader first.');
    }
    if (Number.isSafeInteger(card.epoch) && card.epoch !== epochOf(session)) {
      await store.append(session, groupRecords.updateCard(cardId, { status: 'expired' }));
      emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
      throw new Error('This delegation card expired after a workspace switch. / 工作区切换后该委派卡已失效。');
    }

    if (decision === 'reject') {
      await store.append(session, groupRecords.updateCard(cardId, {
        status: 'rejected',
        deliveries: { [card.to]: { state: 'failed', reason: 'Rejected by user.', epoch: epochOf(session), at: Date.now() } },
      }));
      const updated = { ...card, status: 'rejected' };
      await postMainLedgerCard(session, buildDelegationUiCard(updated));
      if (!current?.planned && (card.from === 'dsh' || !current?.leader)) await notifyDsh(session, `User rejected task delegation [${card.id}] "${card.title}" to ${memberLabel(card.to)}.`, `委派已拒绝 · ${card.title}`,
        { kind: card.kind, id: card.id, event: 'rejected', from: card.from, to: card.to });
      emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
      return snapshotOf(session.id);
    }

    const authRule = decision === 'session' ? 'session' : 'once';
    if (authRule === 'session') {
      await store.append(session, groupRecords.setAuth(card.from, card.to, true));
    }
    await store.append(session, groupRecords.updateCard(cardId, { status: 'approved', authRule }));
    const updated = { ...card, status: 'approved', authRule };
    await postMainLedgerCard(session, buildDelegationUiCard(updated));

    const delivery = await dispatchDelegation(session, updated);
    if (!current?.planned && (card.from === 'dsh' || !current?.leader)) await notifyDsh(session, `User approved task delegation [${card.id}] "${card.title}" to ${memberLabel(card.to)} (${authRule === 'session' ? 'session auto-allow enabled' : 'approved once'}). Delivery status: ${delivery}.`, `委派已批准 · ${card.title}`,
      { kind: card.kind, id: card.id, event: 'approved', from: card.from, to: card.to, authRule, delivery });
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
    return snapshotOf(session.id);
  }

  const replies = new Map();
  function replyCard(session, from, input) {
    const key = JSON.stringify([session.id, input.cardId]);
    const pending = (replies.get(key) ?? Promise.resolve()).then(() => applyReply(session, from, input));
    const settled = pending.catch(() => {});
    replies.set(key, settled);
    settled.then(() => { if (replies.get(key) === settled) replies.delete(key); });
    return pending;
  }
  async function applyReply(session, from, { cardId, text, status, replyId, expectSeq }) {
    assertAuthorized(session);
    const state = readState(session);
    const card = state.cards.find(item => item.id === cardId);
    if (!card) throw new Error(`Unknown card: ${cardId}`);
    if ((expectSeq !== undefined && card.seq !== expectSeq) || (card.epoch !== undefined && card.epoch !== epochOf(session))) throw new Error('Expired card.');
    if (['ui_card','cli_approval'].includes(card.kind) || ['pending_auth','expired','cancelled','rejected'].includes(card.status)) throw new Error('Use the original card or authorization decision.');
    const recipient = targetsOf(card).includes(from);
    if (from !== 'user') {
      if (card.kind === 'cli_approval') throw new Error(`Only the user answers approval request ${cardId}.`);
      if (card.kind === 'task_delegation' && ['pending_auth', 'rejected', 'expired'].includes(card.status)) {
        throw new Error(`Delegation ${cardId} is ${card.status}; there is nothing to reply to yet.`);
      }
      if (!recipient && card.from !== from) throw new Error(`${memberLabel(from)} is not a recipient of card ${cardId}.`);
      if (!recipient && status !== undefined && status !== 'open') {
        throw new Error(`Only the recipient can mark card ${cardId} ${status}; the sender can add a follow-up (status open).`);
      }
    }
    const defaultStatus = from !== 'user' && !recipient ? 'open' : 'acknowledged';
    const nextStatus = ['acknowledged', 'completed', 'open'].includes(status) ? status : defaultStatus;
    const replyText = String(text ?? '').trim();
    if (!replyText) throw new Error('Reply text is required.');
    const prior = replyId && card.replies?.find(r => r.from === from && r.replyId === replyId);
    if (prior && (prior.text !== replyText || prior.status !== nextStatus)) throw new Error('Conflicting reply id.');
    const duplicate = (card.replies ?? []).some(existing => existing.from === from && (
      (typeof replyId === 'string' && replyId.trim() && existing.replyId === replyId.trim())
      || (existing.from === from && existing.status === nextStatus && existing.text === replyText)
    ));
    if (duplicate) {
      return { id: cardId, status: card.status, replied: true, duplicate: true };
    }
    const deliveryPatch = recipient && ALL_MEMBER_IDS.includes(from) && (nextStatus === 'acknowledged' || nextStatus === 'completed')
      ? {
        deliveries: {
          [from]: {
            state: nextStatus === 'completed' ? 'completed' : 'accepted',
            reason: replyText.slice(0, 200),
            epoch: epochOf(session),
            at: Date.now(),
          },
        },
      }
      : {};
    await store.append(session, groupRecords.updateCard(cardId, {
      status: nextStatus,
      ...deliveryPatch,
      reply: {
        ...(typeof replyId === 'string' && replyId.trim() ? { replyId: replyId.trim() } : {}),
        from,
        text: replyText,
        status: nextStatus,
        at: Date.now(),
      },
    }));
    let notified = 'skipped';
    if (from === 'user' && card.from === 'dsh' && !assignmentOf(session)?.planned) {
      // notifyDsh respects execution state (paused / waiting / unavailable) so reports are recorded
      // and displayed without breaking pause or waiting cards!
      const outcome = await notifyDsh(session, `[Deep Group Reply to ${card.id}] ${memberLabel(from)} (${nextStatus}): ${replyText}`, `${memberLabel(from)} 回复了卡片 ${card.id}`,
        from === 'user' ? { kind: card.kind, id: card.id, event: 'replied', status: nextStatus, text: replyText } : undefined);
      notified = outcome.legacy;
    }
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
    return { id: cardId, status: readState(session).cards.find(item => item.id === cardId)?.status,
      receipt: nextStatus, replied: true, duplicate: false, notified };
  }

  async function setAuthorization(session, from, to, allow) {
    assertAuthorized(session);
    // Revoking authorization is always allowed, even while paused or after workspace change.
    if (allow !== false) await syncWorkspaceContext(session);
    await store.append(session, groupRecords.setAuth(from, to, allow !== false));
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
    return snapshotOf(session.id);
  }

  function disposeCards() {
    for (const [cardId, entry] of pendingApprovals) { pendingApprovals.delete(cardId); entry.resolve('cancel'); }
  }

  return { requestCliApproval, cancelApprovals, postUiCard, sendGroupCard, delegateTask,
    decideDelegation, replyCard, setAuthorization, disposeCards, notifyDsh };
}
