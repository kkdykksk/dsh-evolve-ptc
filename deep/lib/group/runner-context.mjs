import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cliEnvironment } from './cli-process.mjs';

export const MCP_SERVER_PATH = fileURLToPath(new URL('./mcp-server.mjs', import.meta.url));
export const BRIDGE_CLI_PATH = fileURLToPath(new URL('./bridge-cli.mjs', import.meta.url));

function bridgeEnv(bridge, sessionId, member) {
  return {
    DEEP_GROUP_URL: bridge.url,
    // A bridge that issues credentials binds this process to its member and conversation.
    DEEP_GROUP_TOKEN: typeof bridge.issue === 'function' ? bridge.issue(sessionId, member) : bridge.token,
    DEEP_GROUP_SESSION: sessionId,
    DEEP_GROUP_MEMBER: member,
  };
}

// The MCP server runs as `process.execPath mcp-server.mjs`. On the desktop host that is the Electron app
// (run as Node through ELECTRON_RUN_AS_NODE). A CLI hands its MCP servers only a few environment
// variables, so without this one the app would start as a second desktop window instead of the server.
export function mcpServerEnv(bridge, sessionId, member, versions = process.versions) {
  return { ...bridgeEnv(bridge, sessionId, member), ...(versions.electron ? { ELECTRON_RUN_AS_NODE: '1' } : {}) };
}

// Spawn env for a CLI: the host env plus an augmented PATH (so the CLI's own subprocess calls resolve on
// a GUI-launched host with a minimal inherited PATH), plus the Deep Group bridge vars.
export function cliEnv(bridge, sessionId, member, pathDirs, extra = {}) {
  return { ...cliEnvironment(process.env, pathDirs), ...bridgeEnv(bridge, sessionId, member), ...extra };
}

export function writeTempMcpConfig(member, bridge, sessionId) {
  const dir = mkdtempSync(join(tmpdir(), `deep-group-${member}-`));
  const file = join(dir, 'mcp.json');
  const config = {
    mcpServers: {
      deep_group: {
        command: process.execPath,
        args: [MCP_SERVER_PATH],
        env: mcpServerEnv(bridge, sessionId, member),
      },
    },
  };
  writeFileSync(file, JSON.stringify(config, null, 2), 'utf8');
  return {
    file,
    cleanup: () => { try { rmSync(dir, { recursive: true, force: true }); } catch { /* ignore */ } },
  };
}

export function composeTurnInput(text, { systemPrompt, deltaText, includeSystem }) {
  const parts = [];
  if (includeSystem && systemPrompt) parts.push(`[Deep Group System Context]\n${systemPrompt}`);
  if (deltaText) parts.push(`[Deep PTC State Update]\n${deltaText}`);
  parts.push(text);
  return parts.join('\n\n');
}
