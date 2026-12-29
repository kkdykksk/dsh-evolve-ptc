// Deep Group runtime manager: coordinates local CLI runners, live streaming over SSE, incremental
// Deep PTC state injection, card-based inter-agent communication, and user-authorized task
// delegation across DSH and awakened external CLIs.

import { randomUUID } from 'node:crypto';
import { cardsFor, grantsFor } from '../group-system/cards.mjs';
import { digest } from '../group-system/rules.mjs';
import { memberInput } from '../group-system/inputs.mjs';
import { createGroupCards } from './group-cards.mjs';
import { workGate, sourceOf } from '../team/coordination.mjs';
import { createGroupCatalog } from './group-catalog.mjs';
import { detectClisAsync } from './cli-detect-async.mjs';
import { probeCliOptions, resolveEffectiveSettings } from './cli-options.mjs';
import { createCliRunner } from './cli-runners.mjs';
import { readDeepPtcSnapshot, startGroupBridge } from './group-bridge.mjs';
import { readExecutionState, resolveWorkspaceInfo } from './group-host.mjs';
import { CLI_MEMBER_IDS, blankGroup, groupRecords, groupView, memberLabel } from './group-state.mjs';

const INTERRUPTED_BY_RESTART = 'The previous turn ended when DSH restarted. / 上一轮因 DSH 重启而中断。';

/**
 * Create the profile-level Deep Group manager.
 * @param options - `{ ctx, store, detect, runnerFactory, startBridge, customPaths, probeOptions, host, readExecution, covers, enabled }`.
 */
export function createGroupManager({
  ctx,
  store,
  detect = detectClisAsync,
  runnerFactory = createCliRunner,
  startBridge = startGroupBridge,
  customPaths = () => ({}),
  probeOptions = probeCliOptions,
  host,
  readExecution,
  covers,
  enabled,
  // Team progress (2.9.0): { authenticate(token), bridge(grant, request), view(session), memberWorkspace(session, member) }.
  team,
} = {}) {
  // sessionId -> Map<member, runner>
  const runners = new Map();
  // sessionId -> Map<member, { id, text, tools, at, epoch, workspaceKey }> (live in-flight stream buffer)
  const streams = new Map();
  // The UI can send before turn/start returns the native turn id.
  const steering = new Map();
  // sessionId -> Set<listener(event)>
  const listeners = new Map();
  // sessionId -> { workspaceKey, epoch, snapshotVersion }
  const sessionMeta = new Map();
  // Monotonic snapshot counter across emissions so SSE / HTTP snapshots never roll back.
  let globalSnapshotVersion = 0;
  let bridgePromise;
  let bridgeInstance;
  // Turns running in this process, by `sessionId\0member` -> { controller, epoch, workspaceKey, streamId }.
  const activeTurns = new Map();
  let disposed = false;
  let modelPolicy;
  function requireLegacyDelegation(session, role) {
    if (!role || role === 'user') return;
    const mode=modelPolicy?.(session)?.mode;
    if (mode && mode !== 'inherit') {
      throw new Error('本会话使用子代理授权，请在 Deep Group 控制台检查。 / Managed model permissions apply.');
    }
  }

  const turnKey = (sessionId, member) => `${sessionId}\u0000${member}`;
  const isTurnActive = (sessionId, member) => activeTurns.has(turnKey(sessionId, member));
  const isEnabled = () => { try { return enabled?.() !== false; } catch { return false; } };
  const isCovered = session => {
    if (!session) return false;
    if (typeof covers !== 'function') return true;
    try { return covers(session) === true; } catch { return false; }
  };
  const assertAuthorized = session => {
    if (disposed) throw new Error('Deep Group has shut down.');
    if (!isEnabled()) throw new Error('Deep Group is turned off in settings.');
    if (!session) throw new Error('No active conversation.');
    if (!isCovered(session)) throw new Error('Deep Group requires a main Evolve PTC session.');
  };
  const agentOf = sessionId => {
    try { return ctx.get?.('agents')?.get?.(sessionId); } catch { return undefined; }
  };
  const sessionOf = sessionId => agentOf(sessionId)?.session;
  const readState = session => session ? (store.read(session) ?? blankGroup()) : blankGroup();
  const workspaceInfoOf = session => resolveWorkspaceInfo(ctx, session, host);
  const workspaceOf = session => {
    const info = workspaceInfoOf(session);
    return info.localAvailable ? info.cwd : '';
  };
  const executionOf = session => readExecutionState(readExecution, session);
  const teamApi = () => { try { return typeof team === 'function' ? team() : team; } catch { return undefined; } };
  const discussing = (sessionId, id) => activeTurns.get(turnKey(sessionId, id))?.discussion === true;
  function assignmentOf(session) {
    const service = teamApi()?.service;
    if (!service?.authority) return;
    const { task, execution } = service.authority(session);
    const state = service.stateOf(session);
    return { leader: state.leader || '', leaderRev: state.leaderRev || 0, taskVersion: task?.version || 0,
      canPropose: execution?.state === 'ready' && task?.enabled !== false && task?.status !== 'confirmed',
      planned: !!teamApi()?.governs?.(session),
      blocked: workGate(execution, task), paused: execution?.state === 'paused' || (execution?.state === 'unavailable' && task?.enabled !== false) };
  }
  function recheck(session) {
    if (disposed) return;
    const current = assignmentOf(session);
    if (!current) return;
    for (const member of CLI_MEMBER_IDS) {
      const turn = activeTurns.get(turnKey(session.id, member));
      const prior = turn?.assignment;
      if (!prior || turn.controller.signal.aborted) continue;
      if (current.paused || prior.leaderRev !== current.leaderRev ||
          (!prior.blocked && (current.blocked || prior.taskVersion !== current.taskVersion))) {
        void interrupt(session, member).catch(error => ctx.logger?.warn?.('Deep Group interrupt: %s', error.message));
      }
    }
    notify(session.id);
  }
  // A launched CLI bound to its own worktree runs there; the key changes whenever the binding does.
  const memberWorkspaceOf = (session, member) => {
    try { return teamApi()?.memberWorkspace?.(session, member) ?? undefined; } catch { return undefined; }
  };
  const memberKeyOf = (session, member) => memberWorkspaceOf(session, member)?.key ?? '';

  function metaOf(sessionId) {
    let meta = sessionMeta.get(sessionId);
    if (!meta) {
      meta = { workspaceKey: '', epoch: 0 };
      sessionMeta.set(sessionId, meta);
    }
    return meta;
  }

  function epochOf(session) {
    const stateEpoch = Number(readState(session)?.contextEpoch ?? 0);
    const metaEpoch = session ? metaOf(session.id).epoch : 0;
    return Math.max(stateEpoch, metaEpoch);
  }

  function nextSnapshotVersion() {
    globalSnapshotVersion += 1;
    return globalSnapshotVersion;
  }

  function emit(sessionId, event) {
    const subs = listeners.get(sessionId);
    if (!subs?.size) return;
    for (const fn of [...subs]) {
      try { fn(event); } catch { /* ignore broken client listener */ }
    }
  }

  const { listClis, loadClis, cliRow, getPathDirs, invalidateClis, abortProbes, catalogOf, loadCatalog: rawLoadCatalog } = createGroupCatalog({
    detect, customPaths, probeOptions, workspaceOf, workspaceInfoOf,
    onChange() {
      for (const sessionId of listeners.keys()) emit(sessionId, { type: 'state', snapshot: snapshotOf(sessionId) });
    },
  });

  // Late calls from a stopped CLI process must not land: its credential goes with it.
  function revokeCredentials(sessionId, member) {
    try { bridgeInstance?.revoke?.(sessionId, member); } catch { /* bridge closed */ }
  }

  function stopSessionRunners(sessionId, reason = 'workspace-switch') {
    revokeCredentials(sessionId);
    for (const member of CLI_MEMBER_IDS) {
      activeTurns.get(turnKey(sessionId, member))?.controller?.abort(reason);
    }
    abortProbes(sessionId);
    const map = runners.get(sessionId);
    if (map) {
      runners.delete(sessionId);
      for (const runner of map.values()) {
        try { runner.stop?.(); } catch { /* ignore */ }
      }
    }
    streams.delete(sessionId);
  }

  /**
   * Detect workspace/worktree/host changes on a session and isolate state so old permissions,
   * old native CLI threads, old pending approvals, and in-flight turns cannot bleed across.
   */
  async function syncWorkspaceContext(session) {
    if (!session) return { changed: false, workspaceInfo: workspaceInfoOf(undefined), epoch: 0 };
    const info = workspaceInfoOf(session);
    const state = readState(session);
    const meta = metaOf(session.id);
    const recordedKey = state.workspaceKey || meta.workspaceKey;
    const currentEpoch = Math.max(Number(state.contextEpoch ?? 0), meta.epoch);
    meta.epoch = currentEpoch;

    if (!recordedKey) {
      meta.workspaceKey = info.key;
      if (info.key && info.key !== 'unknown' && !state.workspaceKey) {
        // Record initial workspace binding only when a mutation happens later or keep in runtime meta.
      }
      return { changed: false, workspaceInfo: info, epoch: currentEpoch };
    }

    if (recordedKey === info.key) {
      return { changed: false, workspaceInfo: info, epoch: currentEpoch };
    }

    // Workspace, worktree, or execution host changed: isolate everything!
    stopSessionRunners(session.id, 'workspace-switch');
    cancelApprovals(session);
    meta.workspaceKey = info.key;
    meta.epoch = currentEpoch + 1;
    await store.append(session, groupRecords.contextReset(info.key, `Context switched: ${recordedKey} -> ${info.key}`));
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
    return { changed: true, workspaceInfo: info, epoch: meta.epoch };
  }

  function requireLocalWorkspace(session) {
    const info = workspaceInfoOf(session);
    if (!info.localAvailable) {
      throw new Error(info.reason || 'Local workspace is unavailable for Deep Group CLIs.');
    }
    return info;
  }

  function liveStreamsOf(sessionId) {
    const map = streams.get(sessionId);
    if (!map?.size) return {};
    const out = {};
    for (const [member, entry] of map) out[member] = { ...entry };
    return out;
  }

  // A "running" member with no turn in this process is left over from a restart: show it as idle.
  // Also surface `processRunning` truthfully so pause views never claim a live external CLI stopped.
  function liveMembers(sessionId, members) {
    const out = { ...members };
    for (const [id, member] of Object.entries(members ?? {})) {
      const active = isTurnActive(sessionId, id);
      const status = member?.status === 'running' && !active ? 'idle' : member?.status;
      const mcpStatus = runners.get(sessionId)?.get(id)?.mcpStatus;
      out[id] = { ...member, status, processRunning: active, ...(mcpStatus ? { mcpStatus } : {}) };
    }
    return out;
  }

  function snapshotOf(sessionId) {
    const session = sessionOf(sessionId);
    const view = groupView(readState(session));
    const wsInfo = workspaceInfoOf(session);
    const execution = executionOf(session);
    const snapshotVersion = nextSnapshotVersion();
    const epoch = session ? Math.max(view.contextEpoch ?? 0, metaOf(sessionId).epoch) : (view.contextEpoch ?? 0);
    return {
      sessionId,
      snapshotVersion,
      contextEpoch: epoch,
      workspace: wsInfo.localAvailable ? wsInfo.cwd : '',
      workspaceInfo: {
        kind: wsInfo.kind,
        cwd: wsInfo.cwd,
        host: wsInfo.host,
        localAvailable: wsInfo.localAvailable,
        reason: wsInfo.reason,
      },
      execution,
      clis: listClis(false),
      ...view,
      members: liveMembers(sessionId, view.members),
      streams: liveStreamsOf(sessionId),
      ...teamSnapshot(session),
    };
  }

  function teamSnapshot(session) {
    const api = teamApi();
    if (!api || !session) return {};
    try { return { team: api.view(session) }; } catch { return {}; }
  }

  async function loadCatalog(member, { session, refresh = false, signal } = {}) {
    assertAuthorized(session);
    await syncWorkspaceContext(session);
    const model = member === 'opencode' ? readState(session).members?.[member]?.model : undefined;
    return rawLoadCatalog(member, { session, refresh, signal, model });
  }

  async function ensureBridge() {
    if (disposed) throw new Error('Deep Group has shut down.');
    if (bridgeInstance) return bridgeInstance;
    bridgePromise ??= startBridge({
      readState: async ({ sessionId, member }) => {
        const session = sessionOf(sessionId);
        assertAuthorized(session);
        await syncWorkspaceContext(session);
        const state = readState(session);
        const snap = readDeepPtcSnapshot(ctx, session, state, member, state.cursors?.[member], workspaceInfoOf(session));
        return { ...snap.full, team: teamApi()?.overview?.(session, member) };
      },
      listCards: async ({ sessionId, member }) => {
        const session = sessionOf(sessionId);
        assertAuthorized(session);
        const state = readState(session);
        return {
          member,
          cards: cardsFor(state, member),
          authorizations: grantsFor(state, member),
        };
      },
      postCard: async body => {
        const session = sessionOf(body.sessionId);
        assertAuthorized(session);
        if (discussing(body.sessionId, body.member) && body.actions?.some?.(a => a?.run)) throw new Error('Discussion only. No commands.');
        return postUiCard(session, body.from || body.member || 'dsh', body);
      },
      sendCard: async body => {
        const session = sessionOf(body.sessionId);
        assertAuthorized(session);
        return sendGroupCard(session, body.from || body.member || 'dsh', body);
      },
      delegateTask: async body => {
        const session = sessionOf(body.sessionId);
        assertAuthorized(session);
        if (discussing(body.sessionId, body.member)) throw new Error('Discussion only. Do not delegate work.');
        return delegateTask(session, body.from || body.member || 'dsh', body);
      },
      replyCard: async body => {
        const session = sessionOf(body.sessionId);
        assertAuthorized(session);
        return replyCard(session, body.from || body.member || 'dsh', body);
      },
      authenticate: async token => teamApi()?.authenticate?.(token),
      team: async (grant, request) => {
        const api = teamApi();
        if (request.method === 'POST' && discussing(grant.sessionId, grant.member) &&
            !['task.propose','request','respond','block','progress','receipt','help.ask','plan.preview','card.ack'].includes(request.body?.op)) {
          return [409, { ok: false, error: { code: 'blocked', message: 'Discussion only. Continue the confirmed task before executing.' } }];
        }
        if (!api) return [503, { ok: false, error: { code: 'unavailable', message: 'Team progress is not available.' } }];
        return api.bridge(grant, request);
      },
    }, { logger: ctx.logger }).then(instance => {
      if (disposed) {
        void instance.close();
        throw new Error('Deep Group has shut down.');
      }
      bridgeInstance = instance;
      return instance;
    }).catch(error => {
      bridgePromise = undefined;
      throw error;
    });
    return bridgePromise;
  }

  function sessionRunners(sessionId) {
    let map = runners.get(sessionId);
    if (!map) runners.set(sessionId, map = new Map());
    return map;
  }

  async function ensureRunner(session, member, signal, expectedEpoch) {
    const ws = requireLocalWorkspace(session);
    const lease = memberWorkspaceOf(session, member);
    if (lease?.missing) throw new Error(`${memberLabel(member)}'s bound worktree no longer exists. Bind another worktree or clear the binding in Team progress.`);
    const cwd = lease?.cwd || ws.cwd;
    // An OpenCode session and MCP credential belong to the executable that created them.
    const selected = member === 'opencode' ? await cliRow(member, { signal }) : undefined;
    signal.throwIfAborted();
    if (member === 'opencode' && !selected?.available) throw new Error('OpenCode CLI unavailable.');
    const memberKey = selected ? digest([lease?.key ?? '', selected.path]) : lease?.key ?? '';
    const map = sessionRunners(session.id);
    const existing = map.get(member);
    if (existing && (existing._memberKey ?? '') !== memberKey) {
      // The member moved to another worktree: its old process, credential and approvals stay behind.
      try { existing.stop?.(); } catch { /* ignore */ }
      map.delete(member);
      revokeCredentials(session.id, member);
      cancelApprovals(session, member);
    }
    // The native thread belongs to the binding it was started under; a new binding starts a new one.
    if ((readState(session).members?.[member]?.memberKey ?? '') !== memberKey && readState(session).members?.[member]) {
      await store.append(session, { v: 1, op: 'member_context', member, key: memberKey,
        ...(selected ? { cliPath: selected.path } : {}), at: Date.now() });
    }
    if (map.get(member) === existing && existing && (!existing.cwd || existing.cwd === cwd) && (existing._workspaceKey === undefined || existing._workspaceKey === ws.key)) {
      return existing;
    }
    const cli = selected ?? await cliRow(member, { signal });
    if (!cli || !cli.available) {
      throw new Error(cli?.note || `${memberLabel(member)} CLI was not found on this machine.`);
    }
    signal.throwIfAborted();
    const bridge = await ensureBridge();
    signal.throwIfAborted();
    if (expectedEpoch !== undefined && epochOf(session) !== expectedEpoch) {
      throw new Error('Workspace context changed while starting CLI.');
    }
    if (map.has(member)) {
      const current = map.get(member);
      if ((!current.cwd || current.cwd === cwd) && (current._workspaceKey === undefined || current._workspaceKey === ws.key)) return current;
      current.stop?.();
      map.delete(member);
    }
    const state = readState(session);
    // Only reuse nativeSessionId if it belongs to the exact same workspace context!
    const sameWorkspace = !state.workspaceKey || state.workspaceKey === ws.key;
    const initialSessionId = sameWorkspace ? (state.members?.[member]?.nativeSessionId || '') : '';
    const initialSettings = resolveEffectiveSettings(member, state.members?.[member], catalogOf(session, member));
    const runner = runnerFactory(member, {
      onQuota: data => { if (map.get(member) === runner) teamApi()?.quota?.(session, member, data); },
      onMcpStatus: () => { if (map.get(member) === runner) notify(session.id); },
      cli, cwd, sessionId: session.id, bridge, initialSessionId, initialSettings, pathDirs: getPathDirs(),
      requestApproval: request => discussing(session.id, member) ? 'reject' : requestCliApproval(session, member, request, expectedEpoch ?? epochOf(session), ws.key),
    });
    try { runner._workspaceKey = ws.key; runner._memberKey = memberKey; } catch { /* frozen runner */ }
    map.set(member, runner);
    return runner;
  }

  // A "running" left in the session log by a turn that is not in flight here (DSH quit mid-turn).
  async function settleStaleRunning(session, member) {
    if (isTurnActive(session.id, member) || readState(session).members?.[member]?.status !== 'running') return false;
    await store.append(session, groupRecords.memberState(member, { status: 'idle', lastError: INTERRUPTED_BY_RESTART }));
    return true;
  }

  async function wake(session, member, signal) {
    assertAuthorized(session);
    if (!CLI_MEMBER_IDS.includes(member)) throw new Error(`Unknown CLI member: ${member}`);
    await syncWorkspaceContext(session);
    const ws = requireLocalWorkspace(session);
    await settleStaleRunning(session, member);
    const cli = await cliRow(member, { signal });
    if (!cli || !cli.available) {
      throw new Error(cli?.note || `${memberLabel(member)} CLI is not installed locally.`);
    }
    signal?.throwIfAborted();
    const meta = metaOf(session.id);
    if (!readState(session).workspaceKey && ws.key) {
      meta.workspaceKey = ws.key;
      await store.append(session, groupRecords.workspaceBind(ws.key));
    }
    await store.append(session, groupRecords.wake(member, cli.path));
    signal?.throwIfAborted();
    await ensureBridge();
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
    return snapshotOf(session.id);
  }

  async function sleep(session, member) {
    assertAuthorized(session);
    activeTurns.get(turnKey(session.id, member))?.controller?.abort('sleep');
    abortProbes(session.id, member);
    if (!CLI_MEMBER_IDS.includes(member)) throw new Error(`Unknown CLI member: ${member}`);
    teamApi()?.quota?.(session, member, undefined);
    cancelApprovals(session, member);
    const map = runners.get(session.id);
    const runner = map?.get(member);
    if (runner) {
      runner.stop();
      map.delete(member);
    }
    revokeCredentials(session.id, member);
    streams.get(session.id)?.delete(member);
    await store.append(session, groupRecords.sleep(member));
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
    return snapshotOf(session.id);
  }

  /** Throws when a message cannot be sent now; synchronous, so the send route can answer with it. */
  function checkSend(session, member, text, settings) {
    assertAuthorized(session);
    if (assignmentOf(session)?.paused) throw new Error('Execution paused or unavailable. / 执行暂停或暂不可用。');
    if (!CLI_MEMBER_IDS.includes(member)) throw new Error(`Unknown CLI member: ${member}`);
    requireLocalWorkspace(session);
    if (catalogOf(session, member)?.permissionBlocked) {
      throw new Error('No compatible permission mode. / 当前限制下没有可用的权限模式。');
    }
    if (member === 'opencode') memberSettings(session, member, settings);
    if (!String(text ?? '').trim()) throw new Error('Message text is empty.');
    if (isTurnActive(session.id, member)) throw new Error(`${memberLabel(member)} is already running a turn. Wait or stop it first.`);
  }

  async function steerTurn(session, member, streamId, text) {
    assertAuthorized(session);
    await syncWorkspaceContext(session);
    const message = typeof text === 'string' ? text.trim() : '';
    if (!message || member !== 'codex') throw new Error('Invalid Codex follow-up.');
    const key = turnKey(session.id, member);
    const target = steering.get(key);
    const stale = () => disposed || !target || target.id !== streamId ||
      steering.get(key) !== target || target.signal.aborted || target.epoch !== epochOf(session);
    if (stale()) throw new Error('Codex turn has ended. / 本轮已结束，请重新发送。');
    await target.ready;
    if (stale()) throw new Error('Codex turn has ended. / 本轮已结束，请重新发送。');
    const runner = runners.get(session.id)?.get(member);
    if (!runner?.steer) throw new Error('Codex steering unavailable.');
    if (assignmentOf(session)?.paused) throw new Error('Paused. Resume before steering.');
    await runner.steer(teamApi()?.service ? JSON.stringify({ source: sourceOf('user'), text: message }) : message);
    if (stale()) throw new Error('Codex turn has ended. / 本轮已结束，请重新发送。');
    await store.append(session, groupRecords.message(member, {
      id: 'gm-' + randomUUID().slice(0, 8), role: 'user', from: 'user', to: member, text: message, at: Date.now(),
    }));
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
  }

  async function sendToCli(session, member, text, options = {}) {
    requireLegacyDelegation(session,options.role);
    checkSend(session, member, text, options.settings);
    // Taken before the first await, so two sends at once cannot both start a turn.
    const key = turnKey(session.id, member);
    const controller = new AbortController();
    const ws = requireLocalWorkspace(session);
    const turnRecord = { controller, workspaceKey: ws.key, epoch: epochOf(session), assignment: assignmentOf(session), attemptId: options.attemptId };
    const assignment = turnRecord.assignment;
    turnRecord.discussion = options.role === 'consultation' || !!assignment?.blocked ||
      (assignment?.taskVersion > 0 && (!options.role || options.role === 'user') && options.taskVersion !== assignment.taskVersion);
    activeTurns.set(key, turnRecord);
    try {
      return await runTurn(session, member, String(text).trim(), options, controller.signal, turnRecord);
    } catch (error) {
      if (!controller.signal.aborted) throw error;
      return { ok: true, interrupted: true, text: '' };
    } finally {
      try {
        if (!disposed && controller.signal.reason === 'interrupt') {
          await store.append(session, groupRecords.memberState(member, { status: 'idle', lastError: '' }));
          emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
        }
      } finally {
        if (activeTurns.get(key) === turnRecord) {
          activeTurns.delete(key);
          if (!disposed) teamApi()?.signal?.(session);
        }
      }
    }
  }

  function memberSettings(session, member, patch = {}) {
    const current = readState(session).members?.[member] ?? {};
    const merged = {
      ...current,
      ...(typeof patch.model === 'string' ? { model: patch.model.trim() } : {}),
      ...(typeof patch.effort === 'string' ? { effort: patch.effort.trim() } : {}),
      ...(typeof patch.permission === 'string' ? { permission: patch.permission.trim() } : {}),
    };
    return resolveEffectiveSettings(member, merged, catalogOf(session, member));
  }

  async function configureMember(session, member, patch = {}) {
    assertAuthorized(session);
    if (!CLI_MEMBER_IDS.includes(member)) throw new Error(`Unknown CLI member: ${member}`);
    await syncWorkspaceContext(session);
    const current = readState(session).members?.[member] ?? {};
    const resolved = memberSettings(session, member, patch);
    if (Object.keys(resolved).every(key => current[key] === resolved[key])) return snapshotOf(session.id);
    await store.append(session, groupRecords.memberState(member, resolved));
    runners.get(session.id)?.get(member)?.configure?.(resolved);
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
    return snapshotOf(session.id);
  }

  async function runTurn(session, member, trimmed, { role = 'user', from = 'user', settings, onAccepted, dispatch } = {}, signal, turnRecord) {
    const sync = await syncWorkspaceContext(session);
    if (sync.changed) {
      throw new Error('Workspace changed before turn started. / 工作区已切换，本轮未发送。');
    }
    const ws = requireLocalWorkspace(session);
    const turnEpoch = epochOf(session);
    if (turnRecord) turnRecord.epoch = turnEpoch;
    const isStale = () => disposed || signal.aborted || epochOf(session) !== turnEpoch || workspaceInfoOf(session).key !== ws.key;

    if (!readState(session).members?.[member]?.awake) {
      if (role !== 'user') throw new Error('Member is asleep.');
      await wake(session, member, signal);
    }
    if (isStale()) return { ok: true, interrupted: true, text: '' };
    // Re-sync epoch in case wake recorded initial workspace binding.
    const boundEpoch = epochOf(session);
    if (turnRecord) turnRecord.epoch = boundEpoch;
    const boundMemberKey = memberKeyOf(session, member);
    const isBoundStale = () => disposed || signal.aborted || epochOf(session) !== boundEpoch || workspaceInfoOf(session).key !== ws.key
      || memberKeyOf(session, member) !== boundMemberKey;

    if (settings && (typeof settings.model === 'string' || typeof settings.effort === 'string' || typeof settings.permission === 'string')) {
      await configureMember(session, member, settings);
    }

    if (isBoundStale()) return { ok: true, interrupted: true, text: '' };
    const state = readState(session);
    const effectiveSettings = resolveEffectiveSettings(member, state.members?.[member], catalogOf(session, member));
    const initial = turnRecord.assignment;
    if (role === 'user') {
      const userMsgId = `gm-${randomUUID().slice(0, 8)}`;
      await store.append(session, groupRecords.message(member, {
        id: userMsgId, role: 'user', from, to: member, text: trimmed, at: Date.now(),
      }));
    }
    if (isBoundStale()) return { ok: true, interrupted: true, text: '' };
    await store.append(session, groupRecords.memberState(member, { status: 'running', lastError: '' }));

    if (isBoundStale()) return { ok: true, interrupted: true, text: '' };
    const snap = readDeepPtcSnapshot(ctx, session, state, member, state.cursors?.[member], ws, { workOnly:!!dispatch });
    const streamId = `gm-${randomUUID().slice(0, 8)}`;
    let sessionStreams = streams.get(session.id);
    if (!sessionStreams) streams.set(session.id, sessionStreams = new Map());
    const key = turnKey(session.id, member);
    let onTurnReady, releaseSteering;
    let acceptedNotified = false;
    const markAccepted = () => {
      if (acceptedNotified || isBoundStale()) return;
      acceptedNotified = true;
      try { onAccepted?.(streamId); } catch { /* ignore */ }
    };
    if (member === 'codex') {
      const ready = new Promise(resolve => {
        releaseSteering = resolve;
        onTurnReady = () => { markAccepted(); resolve(); };
      });
      steering.set(key, { id: streamId, signal, ready, epoch: boundEpoch });
      signal.addEventListener('abort', releaseSteering, { once: true });
    } else {
      onTurnReady = markAccepted;
    }
    sessionStreams.set(member, { id: streamId, text: '', tools: [], at: Date.now(), epoch: boundEpoch });
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });

    try {
      if (isBoundStale()) return { ok: true, interrupted: true, text: '' };
      const runner = await ensureRunner(session, member, signal, boundEpoch);
      if (isBoundStale()) return { ok: true, interrupted: true, text: '' };
      // A user can pause while CLI discovery or the bridge is starting. A system handoff
      // must be admitted at the point of dispatch, even if its card was accepted earlier.
      const active = assignmentOf(session);
      if ((role !== 'user' && (!readState(session).members?.[member]?.awake || executionOf(session).state !== 'ready' || active?.blocked)) ||
          active?.paused || active?.leaderRev !== initial?.leaderRev || active?.taskVersion !== initial?.taskVersion) {
        if (sessionStreams.get(member)?.id === streamId) sessionStreams.delete(member);
        await store.append(session, groupRecords.memberState(member, { status: 'idle', lastError: '' }));
        emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
        return { ok: true, interrupted: true, text: '', streamId };
      }
      const board = teamApi()?.overview?.(session, member);
      let mcpScope;
      const catalog = catalogOf(session, member);
      if (active?.blocked || turnRecord.discussion) {
        turnRecord.discussion = true;
        // The saved sandbox is restored only on a subsequent confirmed-task turn.
        if (member === 'codex') {
          const leader = role === 'user' && active?.leader === member;
          if (catalog?.allowReadOnly === false || (leader && catalog?.allowOnRequest === false)) {
            throw new Error('Codex policy prevents read-only planning or MCP approval. / Codex 管理策略限制了只读讨论或 MCP 审批，请检查允许的权限模式。');
          }
          effectiveSettings.permission = leader ? 'read-only' : 'read-only-silent';
          mcpScope = leader && active.canPropose ? 'propose' : 'discussion';
        } else effectiveSettings.permission = 'plan';
      } else if (member === 'codex' && active?.leader && catalog?.allowOnRequest !== false &&
          ['never', 'danger-full-access'].includes(effectiveSettings.permission)) {
        // A silent execution mode must still receive internal team RPCs. Keep
        // its selected sandbox and decline all non-team approvals locally.
        mcpScope = 'team';
      }
      requireLegacyDelegation(session,role);
      const packet = dispatch?.prepare(true);
      if (dispatch && !packet) {
        sessionStreams.delete(member);
        await store.append(session, groupRecords.memberState(member, { status: 'idle', lastError: '' }));
        return { ok: false, deferred: true };
      }
      const envelope = { source: packet?.source ?? (role === 'user' ? sourceOf('user') : sourceOf(from)), text: packet ? JSON.stringify(packet) : trimmed,
        mode: turnRecord.discussion ? 'discussion' : 'confirmed-task', taskVersion: active?.taskVersion };
      dispatch?.started();
      const result = await runner.send(board ? JSON.stringify(envelope) : trimmed, {
        signal,
        mcpScope,
        onTurnReady,
        deltaText: [snap.deltaText, !packet && memberInput(board, member),
          mcpScope === 'propose' && 'Read deep_group_team overview first. For a requested task use task.propose with leaderRev and taskRev from overview, then wait for confirmation. Do not run the fallback CLI or delegate in discussion.'].filter(Boolean).join('\n'),
        settings: effectiveSettings,
        onSessionId: nativeSessionId => {
          // The host's record writer may return nothing (not a promise): never chain on its result.
          void Promise.resolve().then(() => !isBoundStale() && store.append(session, groupRecords.memberState(member, { nativeSessionId }))).catch(() => {});
        },
        onTool: toolName => {
          markAccepted();
          const cur = sessionStreams.get(member);
          if (!isBoundStale() && cur?.id === streamId) {
            cur.tools = [...cur.tools, toolName].slice(-16);
            emit(session.id, { type: 'stream', member, id: cur.id, text: cur.text, tools: cur.tools, contextEpoch: boundEpoch, snapshotVersion: nextSnapshotVersion() });
          }
        },
        onDelta: (_delta, fullText) => {
          markAccepted();
          const cur = sessionStreams.get(member);
          if (!isBoundStale() && cur?.id === streamId) {
            cur.text = fullText;
            emit(session.id, { type: 'stream', member, id: cur.id, text: cur.text, tools: cur.tools, contextEpoch: boundEpoch, snapshotVersion: nextSnapshotVersion() });
          }
        },
      });
      if (sessionStreams.get(member)?.id === streamId) sessionStreams.delete(member);
      if (isBoundStale()) return { ok: true, interrupted: true, text: '' };
      if (!result.interrupted) {
        markAccepted();
        await store.append(session, groupRecords.cursor(member, snap.cursor));
      }
      if (isBoundStale()) return { ok: true, interrupted: true, text: '' };
      if (result.text) {
        await store.append(session, groupRecords.message(member, {
          id: streamId, role: 'assistant', from: member, to: 'user', text: result.text, tools: result.tools, at: Date.now(),
        }));
      }
      if (isBoundStale()) return { ok: true, interrupted: true, text: '' };
      await store.append(session, groupRecords.memberState(member, {
        status: 'idle',
        lastError: '',
        ...(result.nativeSessionId ? { nativeSessionId: result.nativeSessionId } : {}),
      }));
      emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
      return { ok: true, streamId, text: result.text, nativeSessionId: result.nativeSessionId, interrupted: result.interrupted === true };
    } catch (error) {
      if (sessionStreams.get(member)?.id === streamId) sessionStreams.delete(member);
      if (isBoundStale()) return { ok: true, interrupted: true, text: '' };
      const message = String(error?.message ?? error);
      await store.append(session, groupRecords.memberState(member, { status: 'error', lastError: message }));
      emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
      throw error;
    } finally {
      if (member === 'opencode') cancelApprovals(session, member);
      if (member === 'codex' && onTurnReady) {
        if (steering.get(key)?.id === streamId) steering.delete(key);
        signal.removeEventListener('abort', releaseSteering);
        releaseSteering();
      }
    }
  }

  async function interrupt(session, member) {
    assertAuthorized(session);
    activeTurns.get(turnKey(session.id, member))?.controller?.abort('interrupt');
    abortProbes(session.id, member);
    cancelApprovals(session, member);
    runners.get(session.id)?.get(member)?.interrupt?.();
    await settleStaleRunning(session, member);
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
    return { ok: true };
  }

  async function clearThread(session, member) {
    assertAuthorized(session);
    activeTurns.get(turnKey(session.id, member))?.controller?.abort('clear');
    abortProbes(session.id, member);
    if (!CLI_MEMBER_IDS.includes(member)) throw new Error(`Unknown CLI member: ${member}`);
    cancelApprovals(session, member);
    const map = runners.get(session.id);
    if (map?.has(member)) {
      map.get(member).stop();
      map.delete(member);
    }
    revokeCredentials(session.id, member);
    streams.get(session.id)?.delete(member);
    await store.append(session, groupRecords.clearThread(member));
    emit(session.id, { type: 'state', snapshot: snapshotOf(session.id) });
    return snapshotOf(session.id);
  }

  const {
    requestCliApproval, cancelApprovals, postUiCard, sendGroupCard, delegateTask,
    decideDelegation, replyCard, setAuthorization, disposeCards, notifyDsh,
  } = createGroupCards({
    ctx, store, readState, agentOf, emit, snapshotOf, isTurnActive, checkSend, sendToCli,
    isDisposed: () => disposed,
    assertAuthorized,
    executionOf,
    assignmentOf,
    workspaceInfoOf,
    syncWorkspaceContext,
    epochOf,
  });

  function subscribe(sessionId, listener) {
    let set = listeners.get(sessionId);
    if (!set) listeners.set(sessionId, set = new Set());
    set.add(listener);
    return () => {
      set.delete(listener);
      if (!set.size && listeners.get(sessionId) === set) listeners.delete(sessionId);
    };
  }

  function releaseSession(session) {
    if (!session?.id) return;
    stopSessionRunners(session.id, 'release');
    cancelApprovals(session);
    listeners.delete(session.id);
    sessionMeta.delete(session.id);
  }

  async function dispose() {
    disposed = true;
    for (const entry of activeTurns.values()) entry.controller.abort('dispose');
    invalidateClis();
    disposeCards();
    for (const map of runners.values()) {
      for (const runner of map.values()) {
        try { runner.stop(); } catch { /* ignore */ }
      }
    }
    runners.clear();
    streams.clear();
    listeners.clear();
    sessionMeta.clear();
    if (bridgeInstance) {
      const current = bridgeInstance;
      bridgeInstance = undefined;
      bridgePromise = undefined;
      await current.close();
    }
  }

  /** Push the current snapshot (team progress changed). */
  function notify(sessionId) {
    if (!disposed && listeners.has(sessionId)) emit(sessionId, { type: 'state', snapshot: snapshotOf(sessionId) });
  }

  // Only a persisted one-time user decision may initiate a managed consultation.
  // The model must explicitly reply to the request. Its private chat stays private.
  function consult(session, request) {
    const target = request.to[0];
    const current = assignmentOf(session);
    if (!request.approval || !current || current.blocked || current.leader !== request.from) return;
    const body = JSON.stringify({ requestId: request.id, approval: request.approval, title: request.title, body: request.body,
      reply: 'Use team respond with requestId, state done and your advice. Do not perform the work.' });
    if (target === 'dsh') {
      void notifyDsh(session, JSON.stringify({ source: request.source, text: body }), request.title);
    } else if (CLI_MEMBER_IDS.includes(target) && readState(session).members[target]?.awake && !isTurnActive(session.id, target)) {
      void sendToCli(session, target, body, { role: 'consultation', from: request.from }).catch(() => {
        ctx.logger?.warn?.('Deep Group: the consultation remains available in the recipient inbox.');
      });
    }
  }

  return {
    notify,
    isTurnActive,
    ownsTurn: (id, member, attempt) => !!attempt && activeTurns.get(turnKey(id, member))?.attemptId === attempt,
    recheck,
    consult,
    listClis,
    loadClis,
    setModelPolicy: value => { modelPolicy = value; },
    getPathDirs,
    loadCatalog,
    configureMember,
    workspaceOf,
    workspaceInfoOf,
    executionOf,
    syncWorkspaceContext,
    checkSend,
    steerTurn,
    invalidateClis,
    snapshotOf,
    wake,
    sleep,
    sendToCli,
    interrupt,
    clearThread,
    postUiCard,
    sendGroupCard,
    delegateTask,
    decideDelegation,
    replyCard,
    setAuthorization,
    subscribe,
    ensureBridge,
    releaseSession,
    dispose,
  };
}
