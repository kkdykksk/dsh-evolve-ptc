// Slash commands for the terminal: the same card entries the panel keys reach, so a user who lives in
// the prompt line never has to hunt for a panel. The dialog instance is created when the terminal
// seams mount; the commands only call the runtime's current hooks.

const COMMANDS = [
  ['ptc', '处理 Deep PTC 等待中的卡片', runtime => runtime.hooks.pump?.()],
  ['ptc-change', '逐条选择任务调整卡的更改', runtime => runtime.hooks.change?.()],
  ['ptc-project', '处理项目卡提案', runtime => runtime.hooks.project?.()],
  ['ptc-card', '处理等待中的卡片（提问、任务确认/调整、深睡确认）', runtime => runtime.hooks.card?.()],
  ['ptc-pause', '持续暂停当前 Deep PTC 任务推进', runtime => { void runtime.taskControl?.('pause'); }],
  ['ptc-resume', '明确恢复已持续暂停的 Deep PTC 任务', runtime => { void runtime.taskControl?.('resume'); }],
];

export function installCommands(ctx, config, runtime) {
  let commands;
  try { commands = ctx.get('commands', false); } catch { commands = undefined; }
  if (commands === undefined || typeof commands.register !== 'function') return () => {};
  const disposers = [];
  for (const [name, description, run] of COMMANDS) {
    try {
      const dispose = commands.register({
        name, description, recordInput: false,
        handler: ({ agent }) => {
          const sessionId = agent?.session?.id;
          if (typeof sessionId === 'string' && sessionId !== '') runtime.setActive(sessionId);
          run(runtime);
          return { kind: 'success', text: '' };
        },
      });
      if (typeof dispose === 'function') disposers.push(dispose);
    } catch (error) {
      try { ctx.logger?.warn?.('Deep PTC TUI: command %s was refused (%s)', name, error?.message ?? error); } catch { /* no logger */ }
    }
  }
  return () => { for (const dispose of disposers.reverse()) { try { dispose(); } catch { /* already gone */ } } };
}
