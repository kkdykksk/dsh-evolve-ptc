// The model's authorization to use the virtual DSH: an approval card in the chat proposes a number of
// starts the user can change; approving grants that quota to the conversation.
// Split from lib/virtual-dsh.mjs.
import { isSubagentSession, REPORT_TO_PARENT } from '../interaction/subagent-interaction.mjs';
import { NO_SESSION } from '../cards/model-view.mjs';
import { readCardInput } from '../cards/cards.mjs';
import { ledgerRuntime } from '../interaction/ledger.mjs';
import { CARD_KIND } from '../interaction/bodies.mjs';
import { OPEN, STOPPED, STOPPING, latestOf, latestVersions } from '../interaction/ledger-state.mjs';
import { VIRTUAL_TOOL, APPROVAL_PREFIX } from './virtual-names.mjs';

// One approval covers this many starts unless the user changes the number on the card.
const DEFAULT_STARTS = 10;

const MAX_STARTS = 50;

// Approval: the tool posts a card in the chat for a number of uses; allowing it grants that quota.
export const NEEDS_GRANT = new Set(['start', 'restart', 'add_plugin', 'remove_plugin', 'write_config', 'chat', 'answer', 'ui', 'cancel']);

// They use a running virtual DSH and never launch one.
const USES_ONLY = new Set(['chat', 'answer', 'ui', 'cancel']);

const GRANT_REASON = 'Deep PTC asks to use a virtual DSH for testing in this conversation: start and restart it as often as needed, install or remove plugins and edit its configuration inside its temporary home, and send it test messages. One approval covers the whole conversation. The virtual DSH copies your sign-in and runs with your permission settings, so its test sessions can act on this computer. You can stop it any time in the side panel.';

export const NOT_AUTHORIZED = 'Testing in the virtual DSH is not authorized in this conversation. The approval card could not be shown (conversation cards may be off). Ask the user to open the virtual DSH from the side panel (Deep creative mode): you can then test in that run. If the user declined the approval card, respect that refusal.';

/** A requested start count: the model proposes it, the user can change it on the card. */
function clampStarts(value) {
  const parsed = typeof value === 'string' ? Number.parseInt(value, 10) : typeof value === 'number' ? Math.trunc(value) : Number.NaN;
  return Number.isSafeInteger(parsed) && parsed >= 1 ? Math.min(parsed, MAX_STARTS) : DEFAULT_STARTS;
}

/** The approval card: a start count the user can adjust, then Allow or Deny. */
function approvalCardBody(proposed) {
  return {
    title: '虚拟 DSH 使用授权 / Virtual DSH testing',
    subtitle: '模型请求启动隔离的虚拟 DSH 来测试这次改动 / The model asks to start a virtual DSH for this task',
    icon: 'server',
    tone: 'warn',
    blocks: [
      { type: 'text', text: '从打开到关闭算一次，其间重启、更换测试包不另计；次数内模型不会再询问。你在侧栏自己打开的不占次数。 / One use is from opening to closing; restarts and new builds in between are free, and the model will not ask again within the count. What you open in the side panel does not count.' },
      { type: 'field', name: 'starts', label: '允许使用次数 / Uses allowed', kind: 'number', value: proposed, min: 1, max: MAX_STARTS, step: 1 },
    ],
    note: '只对本次会话有效；可随时在侧栏停止。 / This authorization covers this conversation only; stop the environment any time in the side panel.',
    actions: [
      { id: 'approve', label: '允许 / Allow', style: 'primary', reply: 'The user allowed {starts} virtual DSH uses in this conversation. The requested one is opening.' },
      { id: 'deny', label: '不允许 / Deny', reply: 'The user declined virtual DSH testing in this conversation.' },
    ],
  };
}

/** An approved card that has not paid for a quota yet: a previous call may have been interrupted. */
function findApprovedCard(api, store, session) {
  try {
    let best;
    for (const version of latestVersions(store.read(session)).values()) {
      if (!version.id.startsWith(APPROVAL_PREFIX)) continue;
      if (version.phase !== STOPPED || version.result?.action !== 'approve') continue;
      if (api.cardUsed?.(session.id, version.id)) continue;
      if (best === undefined || version.rev > best.rev) best = version;
    }
    if (best === undefined) return undefined;
    return { total: clampStarts(best.result.values?.starts), cardId: best.id };
  } catch { return undefined; }
}

const POLL_MS = 250;

/** Post the approval card; its decision is read later, outside any program's budget. */
async function postApproval(api, session, proposed) {
  const id = api.nextApprovalId();
  const parsed = readCardInput(approvalCardBody(proposed));
  if (parsed.issues !== undefined) throw new Error('The virtual DSH approval card is invalid: ' + parsed.issues.join('; '));
  await ledgerRuntime.store.post(session, id, parsed.card);
  return id;
}

/** The start count the user granted on the card, however long they take. */
async function decidedOn(session, id, op) {
  for (;;) {
    const store = ledgerRuntime.store;
    if (op.muted || store === undefined) throw new Error('The turn was stopped before the approval card was answered. The card stays in the chat; an approval there still counts for the next start.');
    const version = latestOf(store.read(session), id);
    if (version !== undefined && version.phase !== OPEN && version.phase !== STOPPING) {
      if (version.phase === STOPPED && version.result?.action === 'approve') return clampStarts(version.result.values?.starts);
      throw new Error('The user did not authorize testing in the virtual DSH.');
    }
    await new Promise(done => { setTimeout(done, POLL_MS).unref?.(); });
  }
}

/**
 * What this call still needs before it may run: undefined when it is authorized, otherwise a function
 * that obtains the authorization inside an operation.
 */
export async function grantFor(runtime, exec, approval, args) {
  const session = exec.agent?.session;
  if (isSubagentSession(session)) throw new Error(REPORT_TO_PARENT);
  if (!session?.id) throw new Error(NO_SESSION);
  const api = runtime.api;
  const action = args.action;
  const running = api.status?.().state === 'running';
  const quota = api.quota?.(session.id);
  if (USES_ONLY.has(action)) {
    if (!running) throw new Error('The virtual DSH is not running. Call virtual_dsh start first; starting asks the user for authorization.');
    if (quota !== undefined || api.sharedWith?.(session.id)) return undefined;
  } else if (action === 'start' && running && args.package === undefined && (quota !== undefined || api.sharedWith?.(session.id))) {
    return undefined;
  } else if (quota !== undefined && (quota.remaining > 0 || running)) return undefined;
  const store = ledgerRuntime.store;
  if (store !== undefined && store.enabled(CARD_KIND)) {
    const approved = findApprovedCard(api, store, session);
    if (approved !== undefined) { api.setQuota(session.id, approved.total, approved.cardId); api.markCard(session.id, approved.cardId); return undefined; }
    // Posted now, so the card is on screen before the program ends.
    const id = await postApproval(api, session, clampStarts(args.starts));
    return async op => {
      const total = await decidedOn(session, id, op);
      api.setQuota(session.id, total, id);
      api.markCard(session.id, id);
    };
  }
  const service = approval?.();
  if (typeof service?.request !== 'function') throw new Error('No approval is available here. Ask the user to start the virtual DSH from the side panel (Deep creative mode).');
  return async () => {
    const outcome = await service.request({ agent: exec.agent, toolName: VIRTUAL_TOOL, ...exec.callId ? { callId: exec.callId } : {}, reason: GRANT_REASON });
    if (outcome !== 'allowed-once') throw new Error(NOT_AUTHORIZED);
    api.setQuota(session.id, DEFAULT_STARTS);
  };
}
