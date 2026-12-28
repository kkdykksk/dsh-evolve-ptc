import { currentVersion, taskStatus } from '../tasks/task-state.mjs';
import { runCap } from './sleep-state.mjs';

// A restart may retry an unfinished turn, never reset the budget or approve a new task.
// Outside deep sleep the host still owns its configured ordinary-session policy.
export function canRecover(sleep, task) {
  if (!sleep?.on) return true;
  if (!task || task.paused || task.hold || taskStatus(task) !== 'confirmed') return false;
  return sleep.phase === 'running' && currentVersion(task)?.v === sleep.task && task.rounds < runCap(sleep);
}

export function installRecovery(ctx, { main, enabled, sleep, task }) {
  ctx.on('agent/pre-step', async (payload, next) => {
    const { agent, messages = [] } = payload;
    const recovery = message => message.source?.kind === 'session-auto-resume';
    if (!messages.some(recovery) || !main(agent?.session) || !enabled()) return next();
    const session = agent.session;
    const decision = await next();
    if (decision?.kind !== 'enter') return decision;
    // Other middleware can hold the step while a person answers or changes the task.
    // Recheck the live projections after that wait. Preserve every unrelated input.
    let allowed = false;
    try { allowed = canRecover(sleep(session), task(session)); }
    catch (error) { ctx.logger?.warn?.('Deep PTC: recovery state unavailable (%s)', error.message); }
    if (allowed) return decision;
    const keep = decision.messages.filter(message => !recovery(message));
    if (keep.every(m => m.source?.kind === 'runtime-context' || m.source?.kind === 'skill-catalog')) {
      return { kind: 'reject' };
    }
    return { ...decision, messages: keep };
  }, { prepend: true });
}
