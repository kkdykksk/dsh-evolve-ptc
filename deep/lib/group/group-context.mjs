// Profile-level layer for Deep Group: session projection, command, peer tool, append-only context
// part, system guidance, and webServer routes.

import { gated } from '../core/gate.mjs';
import { bindRuntime, registerProjection, sessionRecords, startLayer } from '../core/layer.mjs';
import { isDeepPtcSession } from '../core/session-preset.mjs';
import { registerPart } from '../context/context-parts.mjs';
import { isSubagentSession } from '../interaction/subagent-interaction.mjs';
import { isMainDeepPtcSession } from './group-host.mjs';
import { createGroupManager } from './group-manager.mjs';
import { installNativeModels } from '../native/model-adapter.mjs';
import { WORK_GUIDE } from '../native/collaboration.mjs';
import { installGroupRoutes } from './group-routes.mjs';
import { GROUP_COMMAND, GROUP_EVENT, GROUP_KEY, blankGroup, foldGroup, groupContextText, groupView, hasGroupActivity, parseGroup } from './group-state.mjs';
import { GROUP_GUIDANCE, groupToolDefinition } from './group-tool.mjs';
import { existsSync } from 'node:fs';
import { installTeam, installTeamRoutes, teamRuntime } from '../team/team-context.mjs';
import { coordinateTask, sharedProject, taskSummary } from '../team/assignment.mjs';
import { outstanding } from '../team/coordination.mjs';
import { TASK_EVENT } from '../tasks/task-state.mjs';
import { LEDGER_EVENT } from '../interaction/ledger-state.mjs';
import { ledgerRuntime } from '../interaction/ledger.mjs';
import { withLedger } from '../group-system/cards.mjs';

export const name = 'deep-ptc-group';
export const groupRuntime = { api: undefined };

const SECTION_NAME = 'deep-ptc:group';
const SECTION_ORDER = 10199;
const STATE_ORDER = 129;

/**
 * Install the Deep Group layer at the profile root.
 * @param options - `{ enabled(), watch, routes = true, host, readExecution, customPaths, detect, runnerFactory, startBridge, probeOptions }`.
 */
export function apply(ctx, options = {}) {
  const enabled = () => { try { return options.enabled?.() !== false; } catch { return false; } };
  const covered = session => isMainDeepPtcSession(ctx, session, options.host, { isSubagentSession, isDeepPtcSession });

  const core = startLayer(ctx, {
    name: 'deep-ptc-group-layer',
    // host.offer includes the live ToolSource in this exact Cordis scope.
    inject: ['commands', 'sessionProjections', 'tools'],
    // install() returns its api for tests; a plugin's apply must not resolve to an object, or the host
    // rejects it as an invalid effect and unloads the layer, which clears the manager (2.8.6).
    apply: async child => { await install(child, options.records ?? sessionRecords, { ...options, enabled }); },
  }, 'Deep PTC: Deep Group is off (%s)');

  const prompt = startLayer(ctx, {
    name: 'deep-ptc-group-prompt',
    inject: ['systemPrompt'],
    apply: child => {
      gated(child, enabled, options.watch, () => {
        const section = child.systemPrompt.section({
          name: SECTION_NAME,
          order: SECTION_ORDER,
          interpolate: false,
          text: ({ agent }) => {
            if (!enabled() || !covered(agent?.session)) return '';
            const state = groupRuntime.api?.read?.(agent.session);
            return [WORK_GUIDE, hasGroupActivity(state) ? GROUP_GUIDANCE : ''].filter(Boolean).join('\n');
          },
        });
        const statePart = registerPart(child, {
          name: 'deep-ptc:group-state',
          title: 'Deep Group',
          order: STATE_ORDER,
          required: true,
          interpolate: false,
          text: ({ agent }) => {
            if (!enabled() || !covered(agent?.session)) return '';
            const state = groupRuntime.api?.read?.(agent.session);
            return teamRuntime.api?.governs?.(agent.session) ? '' : groupContextText(state);
          },
        });
        // Team progress for DSH: only what concerns dsh, without clocks, so an unchanged board adds nothing.
        const teamPart = registerPart(child, {
          name: 'deep-ptc:team-state',
          title: 'Deep Group team',
          order: STATE_ORDER + 1,
          required: true,
          interpolate: false,
          text: ({ agent }) => {
            if (!enabled() || !covered(agent?.session)) return '';
            try {
              const collaboration = groupRuntime.api?.collaboration;
              const work = collaboration?.snapshot(agent.session) ?? [];
              const policy = collaboration?.policy.read(agent.session);
              const grants = policy?.mode === 'selected'
                ? 'Deep Group: choose only among these session grants (' + policy.permission + '): ' +
                  JSON.stringify(collaboration.policy.routes(agent.session))
                : policy?.mode === 'off' ? 'Deep Group: delegation disabled for this conversation.' : '';
              const active = work.filter(row => !row.stale && !['accepted','cancelled'].includes(row.phase));
              return [grants, teamRuntime.api?.digest?.(agent.session), active.length ? 'Deep Group child work · use work.list for details\n' +
                active.map(row=>[row.itemId, row.rev, row.run, row.phase, row.delivery?.id].filter(Boolean).join(' ')).join('\n') : ''].filter(Boolean).join('\n');
            } catch { return ''; }
          },
        });
        return () => { section?.(); statePart?.(); teamPart?.(); };
      }, 'Deep PTC: Deep Group prompt');
    },
  }, 'Deep PTC: Deep Group prompt unavailable (%s)');

  if (options.routes !== false) {
    ctx.inject(['webServer'], child => {
      child.effect(() => installGroupRoutes(child, {
        enabled,
        directory: (session,refresh,workOnly) => groupRuntime.api?.collaboration?.command(ctx.get('agents').get(session.id),
          { op:'models',sessionId:session.id,refresh,workOnly }),
        get manager() { return groupRuntime.api?.manager; },
        sessionOf(id) {
          try {
            if (!enabled()) return undefined;
            const session = ctx.get?.('agents')?.get?.(id)?.session;
            return covered(session) ? session : undefined;
          } catch { return undefined; }
        },
      }), 'Deep PTC: Deep Group routes');
      child.effect(() => installTeamRoutes(child, {
        team: () => teamRuntime.api,
        sessionOf(id) {
          try {
            if (!enabled()) return undefined;
            const session = ctx.get?.('agents')?.get?.(id)?.session;
            return covered(session) ? session : undefined;
          } catch { return undefined; }
        },
      }), 'Deep PTC: Deep Group team routes');
    });
  }

  return Promise.all([core, prompt]);
}

export async function install(ctx, records_ = sessionRecords, options = {}) {
  const enabled = () => { try { return options.enabled?.() !== false; } catch { return false; } };
  const appendPluginRecord = await records_();
  const schema = { parse: parseGroup };
  const projection = await registerProjection(ctx, {
    key: GROUP_KEY,
    stateVersion: 2,
    stateSchema: schema,
    init: header => ({ ...blankGroup(), ...(header?.id ? { sessionId:header.id } : {}) }),
    apply: foldGroup,
    wire: { viewSchema: { parse: value => value }, view: groupView, summary: false },
  });

  const store = {
    read: session => {
      const state = projection.stateOf(session) ?? blankGroup();
      if (!state.cards.some(c => c.ledgerRev)) return state;
      return withLedger(state, ledgerRuntime.store?.read(session));
    },
    append: (session, record) => appendPluginRecord(session, GROUP_EVENT, record),
  };

  const covers = session => isMainDeepPtcSession(ctx, session, options.host, { isSubagentSession, isDeepPtcSession });
  let manager;
  // Team progress shares this layer: its records live in the same conversation log.
  const team = options.team === false ? undefined : await installTeam(ctx, {
    appendPluginRecord,
    covers,
    enabled,
    readExecution: options.readExecution,
    ratings: options.ratings,
    cliMembers: session => store.read(session).members,
    readGroup: session => store.read(session),
    readTask: taskSummary,
    projects: session => sharedProject(ctx, session),
    assignment: (...args) => coordinateTask(ctx, ...args),
    ...(options.teamFiles ? { files: options.teamFiles } : {}),
    ...(options.teamGit !== undefined ? { git: options.teamGit } : {}),
    manager: () => manager,
  });
  const teamApi = team && {
    ...team,
    memberWorkspace(session, member) {
      const lease = team.store.read(session).leases?.[member];
      if (!lease?.path) return undefined;
      // A removed worktree is reported, never replaced by the main directory or any other folder.
      return { cwd: lease.path, key: `lease:${lease.gen}:${lease.path}`, missing: !existsSync(lease.path) };
    },
  };
  manager = createGroupManager({
    ...(teamApi ? { team: teamApi } : {}),
    ctx,
    store,
    enabled,
    covers,
    ...(options.host ? { host: options.host } : {}),
    ...(options.readExecution ? { readExecution: options.readExecution } : {}),
    ...(options.detect ? { detect: options.detect } : {}),
    ...(options.runnerFactory ? { runnerFactory: options.runnerFactory } : {}),
    ...(options.startBridge ? { startBridge: options.startBridge } : {}),
    ...(options.customPaths ? { customPaths: options.customPaths } : {}),
    ...(options.probeOptions ? { probeOptions: options.probeOptions } : {}),
  });

  ctx.on?.('session/disposed', session => manager.releaseSession?.(session));
  if (teamApi) ctx.on?.('session/event', (session, event) => {
    if (![TASK_EVENT, LEDGER_EVENT, GROUP_EVENT, 'user/message', 'turn/end', 'sandbox/mode'].includes(event?.type)) return;
    if (!enabled() || !covers(session)) return;
    queueMicrotask(() => {
      if (event.type !== GROUP_EVENT) manager.recheck?.(session);
      teamApi.signal(session);
    });
  }, { global: true });
  const api = { enabled, covers, store, manager, read: store.read };
  if (options.routes === true && ctx.get?.('llm')?.registerAdapter) {
    await startLayer(ctx, { name:'deep-group-models', inject:['llm','sessionProjections','agents'],
      apply: async child => { await installNativeModels(child, { api, team:teamApi, append:appendPluginRecord, options }); } },
    'Deep Group: native model channels unavailable (%s)');
  }
  ctx.on?.('tools/pre-execute', (exec, next) => {
    const session = exec.agent?.session;
    if (!teamApi || !enabled() || !covers(session)) return next();
    const team = teamApi.store.read(session);
    if (!team?.leader && !team?.teamId && !hasGroupActivity(store.read(session))) return next();
    if (exec.name === 'subagent_codex') return { kind: 'deny', reason: 'Use your own native subagents. Other Deep Group members are peers.' };
    if (team.leader && exec.name === 'task' && exec.arguments?.action === 'complete' && exec.arguments.verdicts?.length) {
      const open = outstanding(team, taskSummary(session).version);
      if (open.length) return { kind: 'deny', reason: 'Outstanding team work: ' + open.map(i => i.id).join(', ') };
    }
    if (exec.name === 'task' && team.leader && !['dsh','user'].includes(team.leader) &&
        !['read','source','pause','assign'].includes(exec.arguments?.action)) {
      return { kind: 'deny', reason: 'The appointed leader coordinates the main task. Report your work via deep_group team.' };
    }
    return next();
  });
  bindRuntime(ctx, groupRuntime, { api });
  if (teamApi) bindRuntime(ctx, teamRuntime, { api: teamApi });
  if (teamApi) ctx.effect(() => teamApi.start(), 'Deep PTC: team endpoint');
  ctx.effect(() => () => { void manager.dispose(); }, 'Deep PTC: Deep Group teardown');

  if (typeof options.host?.offer === 'function') {
    ctx.effect(
      () => options.host.offer(ctx, groupToolDefinition(groupRuntime), agent => enabled() && (covers(agent?.session) || !!api.collaboration?.child(agent))),
      'Deep PTC: deep_group tool',
    );
  } else {
    gated(ctx, enabled, options.watch, () => ctx.tools.register(groupToolDefinition(groupRuntime), {
      when: ({ agent }) => enabled() && covers(agent?.session),
    }), 'Deep PTC: deep_group tool');
  }

  ctx.commands.register({
    name: GROUP_COMMAND,
    recordInput: false,
    description: 'Deep Group 操作（唤醒/休眠 CLI、发送卡片、授权委派）/ Deep Group actions',
    handler: async ({ agent, rawInput }) => {
      const session = agent?.session;
      if (!session) return { kind: 'error', text: '[dpt:no-session] No active conversation. / 当前没有活动对话。' };
      if (!covers(session)) return { kind: 'error', text: '[dpt:wrong-mode] This command is available in Evolve PTC sessions only. / 该功能仅在进化 PTC 会话中可用。' };
      if (!enabled()) return { kind: 'error', text: 'Deep Group is turned off in settings. / Deep Group 已在设置中关闭。' };
      let payload;
      try { payload = JSON.parse(String(rawInput ?? '{}')); } catch { return { kind: 'error', text: 'Invalid Deep Group command payload.' }; }
      if (typeof payload.sessionId === 'string' && payload.sessionId && payload.sessionId !== session.id) {
        return { kind: 'error', text: 'Cross-session Deep Group command rejected. / 拒绝跨会话 Deep Group 操作。' };
      }
      try {
        if (['models','model-policy','model-reset','work-stop','work-review','work-cancel'].includes(payload.op)) {
          if (!api.collaboration) throw new Error('Deep Group model services unavailable.');
          const result = await api.collaboration.command(agent,payload);
          return { kind:'success',text:JSON.stringify(result) };
        }
        if (payload.op === 'wake') {
          const state = await manager.wake(session, payload.member);
          return { kind: 'success', text: `[dpt:group] ${JSON.stringify(state)}` };
        }
        if (payload.op === 'sleep') {
          const state = await manager.sleep(session, payload.member);
          return { kind: 'success', text: `[dpt:group] ${JSON.stringify(state)}` };
        }
        if (payload.op === 'decide') {
          const state = await manager.decideDelegation(session, payload.cardId, payload.decision);
          return { kind: 'success', text: `[dpt:group] ${JSON.stringify(state)}` };
        }
        if (payload.op === 'auth') {
          const state = await manager.setAuthorization(session, payload.from, payload.to, payload.allow);
          return { kind: 'success', text: `[dpt:group] ${JSON.stringify(state)}` };
        }
        if (payload.op === 'clear') {
          const state = await manager.clearThread(session, payload.member);
          return { kind: 'success', text: `[dpt:group] ${JSON.stringify(state)}` };
        }
        if (payload.op === 'configure') {
          const state = await manager.configureMember(session, payload.member, payload);
          return { kind: 'success', text: `[dpt:group] ${JSON.stringify(state)}` };
        }
        return { kind: 'error', text: `Unknown Deep Group op: ${payload.op}` };
      } catch (error) {
        return { kind: 'error', text: String(error?.message ?? error) };
      }
    },
  });

  return api;
}
