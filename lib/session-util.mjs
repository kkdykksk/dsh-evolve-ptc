/** 会话/工作目录解析：各工具模块与 runtime 共用同一口径。 */

export function sessionKeyOf(agent, exec) {
  const candidates = [
    agent?.session?.id,
    agent?.sessionId,
    agent?.id,
    exec?.agent?.session?.id,
    exec?.session?.id,
  ];
  for (const value of candidates) if (typeof value === 'string' && value !== '') return value;
  return 'unbound';
}

export function resolveCwd(agent, exec) {
  const candidates = [
    exec?.cwd,
    agent?.session?.header?.cwd,
    agent?.session?.cwd,
    agent?.header?.cwd,
    agent?.cwd,
    process.cwd(),
  ];
  for (const value of candidates) if (typeof value === 'string' && value.trim() !== '') return value;
  return process.cwd();
}
