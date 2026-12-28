#!/usr/bin/env node
// Fallback CLI helper for external CLIs that cannot load an injected MCP server.
// Usage: node bridge-cli.mjs <team|read_state|post_card|send_card|delegate_task|reply_card|list_cards> '<json>'

import { pathToFileURL } from 'node:url';
import { callBridge } from './mcp-server.mjs';

export async function runBridgeCli(argv = process.argv.slice(2), env = process.env) {
  const [command, rawJson] = argv;
  if (!command) {
    console.error('Usage: node bridge-cli.mjs <team|read_state|post_card|send_card|delegate_task|reply_card|list_cards> [json]');
    process.exit(2);
  }
  const args = rawJson ? JSON.parse(rawJson) : {};
  const data = await callBridge(command, args, {
    url: env.DEEP_GROUP_URL,
    token: env.DEEP_GROUP_TOKEN,
    sessionId: env.DEEP_GROUP_SESSION,
    member: env.DEEP_GROUP_MEMBER || 'antigravity',
  });
  process.stdout.write(JSON.stringify(data, null, 2) + '\n');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  runBridgeCli().catch(error => {
    console.error(String(error?.message ?? error));
    process.exit(1);
  });
}
