import { importHost } from './host.mjs';

export const SLEEP_TOOL = 'evolve_sleep';

function goalView(goal) {
  if (!goal) return null;
  return {
    id: goal.id,
    revision: goal.revision,
    objective: goal.objective,
    phase: goal.phase,
    activation: goal.activation,
    roundsStarted: goal.roundsStarted,
    maxGoalRounds: goal.maxGoalRounds,
    ...(goal.blockedReason ? { blockedReason: goal.blockedReason } : {}),
  };
}

function summarize(goal) {
  if (!goal) return null;
  return { goal: goalView(goal), activation: goal.activation, driver: '宿主 goal-round-driver 只在 phase=active 且 activation=armed 时自动发起下一轮；模型在创建后结束当前回合即可进入无人值守运行。' };
}

export function registerSleepTool(ctx) {
  return importHost(ctx, '@deepseek-ai/dsh-tools').then(({ defineTool }) => {
    if (!defineTool) throw new Error('@deepseek-ai/dsh-tools 缺少 defineTool');
    const tool = defineTool({
      name: SLEEP_TOOL,
      description: '深度睡眠模式：用宿主 goal 轮次驱动无人值守连续运行。start 创建/恢复 active+armed 的 goal 后，宿主 goal-round-driver 会在当前回合结束后自动发起下一轮（每轮提示带目标与轮次号），模型无需用户再次输入。status 查看进度，pause/resume/complete 控制。只有用户明确要求无人值守或深度睡眠时才使用 start。',
      parameters: {
        action: { type: 'string', required: true, enum: ['start', 'status', 'pause', 'resume', 'complete'], description: 'start/status/pause/resume/complete.' },
        objective: { type: 'string', description: 'Objective for start (required when creating a new goal).' },
        max_rounds: { type: 'integer', description: 'Optional automatic round cap.' },
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
      },
      async execute(args, exec) {
        const goals = ctx.goals;
        const agent = exec?.agent;
        if (!goals) return { ok: false, error: '宿主 goals 服务不可用，深度睡眠需要 dsh-goal 与 dsh-goal-round-driver' };
        if (!agent) return { ok: false, error: '深度睡眠需要当前会话 agent' };
        const action = String(args?.action ?? '').trim();
        let current = goals.get(agent);
        if (action === 'status') return { ok: true, ...summarize(current) };
        if (action === 'start') {
          const objective = String(args?.objective ?? '').trim();
          const maxRounds = Number.isSafeInteger(args?.max_rounds) && args.max_rounds > 0 ? args.max_rounds : undefined;
          if (!objective) return { ok: false, error: 'start 需要 objective（要无人值守推进的目标）' };
          if (current && current.phase !== 'complete') {
            current = goals.get(agent);
            if (current.activation !== 'armed' || current.phase === 'paused' || current.phase === 'blocked') {
              current = await Promise.resolve(goals.resume(agent, { id: current.id, revision: current.revision }));
            }
            if (current.objective !== objective) {
              current = await Promise.resolve(goals.edit(agent, { id: current.id, revision: current.revision }, { objective, ...(maxRounds === undefined ? {} : { maxGoalRounds: maxRounds }) }));
            } else if (maxRounds !== undefined && current.maxGoalRounds !== maxRounds) {
              current = await Promise.resolve(goals.edit(agent, { id: current.id, revision: current.revision }, { maxGoalRounds: maxRounds }));
            }
            return { ok: true, resumed: true, ...summarize(current) };
          }
          current = await Promise.resolve(goals.create(agent, { objective, ...(maxRounds === undefined ? {} : { maxGoalRounds: maxRounds }) }));
          return { ok: true, created: true, ...summarize(current) };
        }
        if (!current) return { ok: false, error: '当前没有 goal；先 action=start' };
        const ref = { id: current.id, revision: current.revision };
        if (action === 'pause') {
          current = await Promise.resolve(goals.pause(agent, ref));
          return { ok: true, ...summarize(current) };
        }
        if (action === 'resume') {
          current = await Promise.resolve(goals.resume(agent, ref));
          return { ok: true, ...summarize(current) };
        }
        if (action === 'complete') {
          current = await Promise.resolve(goals.complete(agent, ref));
          return { ok: true, ...summarize(current) };
        }
        return { ok: false, error: '未知 evolve_sleep action：' + JSON.stringify(action) };
      },
    });
    const dispose = ctx.tools.register(tool);
    return () => { try { dispose?.(); } catch {} };
  });
}

export const name = 'evolve-ptc-sleep-tool';
export const inject = ['tools', 'goals'];
export async function apply(ctx) {
  const dispose = await registerSleepTool(ctx);
  ctx.effect?.(() => dispose, 'evolve-ptc sleep tool');
}
export default { name, inject, apply };
