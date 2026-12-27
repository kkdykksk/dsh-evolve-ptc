// The task tool as a Deep PTC preset row, so only Deep PTC conversations see it. The row shares the
// profile-level runtime that lib/tasks/task-context.mjs installs.
import { taskToolDefinition } from './task-tool.mjs';

export const name = 'deep-ptc-task-tool';
export const inject = ['tools'];

export function apply(ctx) {
  ctx.effect(() => ctx.tools.register(taskToolDefinition()), 'Deep PTC: task tool');
}
