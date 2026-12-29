// Keep the built-in identities shared by group state, team rules and the standalone MCP server.
// Paired clients are scoped to one team and never become built-in dispatch targets.
export const BUILTIN_MEMBERS = Object.freeze({
  user: { label: 'User', kind: 'user' },
  dsh: { label: 'Deep PTC (DSH)', kind: 'dsh' },
  codex: { label: 'Codex', kind: 'cli' },
  claude: { label: 'Claude Code', kind: 'cli' },
  antigravity: { label: 'Antigravity', kind: 'cli' },
  opencode: { label: 'OpenCode', kind: 'cli' },
});

export const CLI_MEMBER_IDS = Object.freeze(Object.keys(BUILTIN_MEMBERS).filter(id => BUILTIN_MEMBERS[id].kind === 'cli'));
export const ALL_MEMBER_IDS = Object.freeze(['dsh', ...CLI_MEMBER_IDS]);
