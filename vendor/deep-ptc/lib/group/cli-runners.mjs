// Persistent native session runners for Deep Group CLIs:
//   - Codex:       persistent `codex app-server --stdio` JSON-RPC connection with multi-turn threadId
//                  and auto-injected `deep_group` MCP server overrides.
//   - Claude Code: `claude --print --verbose --output-format stream-json --mcp-config <file>` with
//                  `--resume <session_id>` across turns to keep full native conversation context.
//   - Antigravity: `agy` CLI with injected MCP env/config, streaming stdout/NDJSON parsing, and
//                  `--resume <session_id>` when reported.
//   - OpenCode:    session-scoped ACP over stdio with a fresh MCP attachment on each turn.
//
// Every runner accepts an injectable `spawn` for deterministic tests and cleans up temporary MCP
// config files and child processes on `stop()`.

export { MCP_SERVER_PATH, BRIDGE_CLI_PATH } from './runner-context.mjs';
import { createCodexRunner } from './codex-runner.mjs';
import { createClaudeRunner } from './claude-runner.mjs';
import { createAntigravityRunner } from './antigravity-runner.mjs';
import { createAcpRunner } from '../native/antigravity-acp.mjs';
import { createOpenCodeRunner } from './opencode.mjs';
export { createCodexRunner, createClaudeRunner, createAntigravityRunner };
export { codexMcpOverrides, codexElicitationResponse, CODEX_APPROVAL_METHODS, codexApprovalRequest, codexApprovalResponse } from './codex-runner.mjs';

/** Factory dispatching by CLI id. */
export function createCliRunner(member, options) {
  if (member === 'codex') return createCodexRunner(options);
  if (member === 'claude') return createClaudeRunner(options);
  if (member === 'opencode') return createOpenCodeRunner(options);
  if (member === 'antigravity') return options.strictResume ? createAcpRunner(options) : createAntigravityRunner(options);
  throw new Error(`Unsupported Deep Group CLI: ${member}`);
}
