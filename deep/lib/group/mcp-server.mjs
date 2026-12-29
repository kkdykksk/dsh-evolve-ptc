#!/usr/bin/env node
// Standalone zero-dependency stdio MCP Server for Deep Group.
//
// Mounted automatically when Deep Group wakes a local CLI so external agents
// can natively read Deep PTC state, post Deep PTC UI cards, send structured inter-agent cards
// (reminder, bug_report, handoff, question), and request user-authorized task delegation.
//
// Environment variables injected by the runner:
//   DEEP_GROUP_URL      http://127.0.0.1:<port>
//   DEEP_GROUP_TOKEN    per-process bearer token
//   DEEP_GROUP_SESSION  active Evolve PTC session id
//   DEEP_GROUP_MEMBER   built-in CLI member id

import { pathToFileURL } from 'node:url';
import { readPairing } from '../team/team-files.mjs';
import { ALL_MEMBER_IDS } from '../team/members.mjs';
import { hint } from '../group-system/guide.mjs';

const PROTOCOL_VERSION = '2024-11-05';

export const MCP_TOOLS = Object.freeze([
  {
    name: 'deep_group_read_state',
    description: 'Read current Evolve PTC session state: confirmed task card (G/C/S/D/A/K, S and D are previews), workspace project cards, deep sleep status, active Deep Group members, and incoming inter-agent cards.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: 'deep_group_post_card',
    description: 'Post a rich Deep PTC card (stats, rows, progress, bars, line, donut, steps, table, tags, text, callout, actions) visible in your Deep Group tab and optionally in the main Deep PTC chat.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['title'],
      properties: {
        id: { type: 'string', description: 'Optional stable card id.' },
        title: { type: 'string', description: 'Card title.' },
        subtitle: { type: 'string', description: 'Optional one-line subtitle.' },
        tone: { type: 'string', enum: ['info', 'success', 'warn', 'danger'] },
        icon: { type: 'string' },
        blocks: { type: 'array', description: 'Deep PTC card blocks (stats, rows, progress, bars, line, donut, steps, table, tags, text, callout).' },
        lines: { type: 'array', items: { type: 'object', properties: { label: { type: 'string' }, value: { type: 'string' } } } },
        note: { type: 'string' },
        showInMain: { type: 'boolean', description: 'Also post as a Deep PTC card in the main conversation chat (default true).' },
      },
    },
  },
  {
    name: 'deep_group_send_card',
    description: 'Send a structured informational reminder, bug_report, handoff or question card. Priority never starts another member. Use a team request for collaboration.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['to', 'kind', 'title'],
      properties: {
        to: { type: 'string', enum: [...ALL_MEMBER_IDS, 'all'] },
        kind: { type: 'string', enum: ['reminder', 'bug_report', 'handoff', 'question'] },
        title: { type: 'string' },
        summary: { type: 'string', description: 'Detailed context or message body.' },
        priority: { type: 'string', enum: ['normal', 'high'], description: 'Display priority, never authority to wake another member.' },
        severity: { type: 'string', description: 'For bug_report: critical | high | medium | low.' },
        repro: { type: 'string', description: 'For bug_report: reproduction steps or file/line references.' },
        items: { type: 'array', items: { type: 'string' }, description: 'Bullet points or checklist items.' },
      },
    },
  },
  {
    name: 'deep_group_delegate_task',
    description: `Request to assign a structured task card to another agent (${ALL_MEMBER_IDS.join(', ')}). Requires user authorization via an interactive Deep PTC card unless the user already authorized this pair for the session.`,
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['to', 'title', 'goals'],
      properties: {
        to: { type: 'string', enum: ALL_MEMBER_IDS },
        title: { type: 'string', description: 'Short task title.' },
        goals: { type: 'array', items: { type: 'string' }, description: 'Concrete goals for the target agent.' },
        constraints: { type: 'array', items: { type: 'string' }, description: 'Constraints or boundaries.' },
        acceptance: { type: 'array', items: { type: 'string' }, description: 'Acceptance criteria.' },
        summary: { type: 'string', description: 'Additional background context.' },
      },
    },
  },
  {
    name: 'deep_group_reply_card',
    description: 'Acknowledge or reply to an incoming Deep Group card (e.g. confirm bug fix, report delegated task completion, answer a peer question).',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['cardId', 'text'],
      properties: {
        cardId: { type: 'string', description: 'The card id, e.g. gc-1.' },
        text: { type: 'string', description: 'Your reply or completion report.' },
        status: { type: 'string', enum: ['acknowledged', 'completed', 'open'], description: 'Updated card status.' },
      },
    },
  },
  {
    name: 'deep_group_team',
    description: 'Read overview for available operations. In an official chat, use work.list, work.create/delegate/start/progress/block/unblock/deliver/review and host.task/project_cards/ask_user/ui_card as authorized. In an advanced team, use system.guide and get {itemId}. Supply opId and expectRev on writes. Waiting members should end their turn.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['op'],
      properties: {
        op: { type: 'string', description: hint + ' Use overview {domain?,minimum?:1..5} for roster and load, system.view for checkpoints. Leader advice requests require help.ask and one-time user approval.' },
        args: { type: 'object', description: 'overview {domain?} reads progress, source-tagged inbox, leaderRev, task.rev, briefs and leader-only ranked candidates without sending receipts. project.read returns shared project cards. Leader only: task.propose {leaderRev,taskRev,items:[{section:goal|constraint|step|deliverable|acceptance|context,text}],requiresHostShutdown?,reason?} with 2–6 ordered steps and 1–3 deliverables as previews. Only goals and acceptance need verdicts. task.progress {leaderRev,taskRev,done:[{id,evidence}]}, task.complete {leaderRev,taskRev,verdicts?:[{id,pass,evidence}]}; item.create {leaderRev,title,owner,reviewers,dependsOn}, item.update and item.close also need itemId,expectRev. brief.publish {leaderRev,taskVersion,title,body,minutes?,id?,expectRev?}, brief.withdraw {leaderRev,id,expectRev}. child.open {itemId,expectRev,title}, child.finish {itemId,expectRev,childId,summary} report own native children only.' },
      },
    },
  },
  {
    name: 'deep_group_list_cards',
    description: 'List recent Deep Group cards, incoming inbox cards, and active session delegation authorizations.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {},
    },
  },
]);

const TEAM_READS = new Set(['list', 'changes', 'get', 'overview', 'project.read', 'system.view', 'system.explain', 'system.guide']);

/** Team call: the credential alone identifies the caller and its team. */
async function callTeam(args, base, headers) {
  const op = String(args?.op ?? 'list');
  const params = args?.args && typeof args.args === 'object' ? args.args : {};
  if (Object.hasOwn(params,'op')) throw new Error('Specify op only at the top level.');
  let response;
  if (TEAM_READS.has(op)) {
    const query = new URLSearchParams({ op });
    for (const key of ['since', 'itemId', 'filter', 'wait', 'domain', 'minimum']) if (params[key] !== undefined) query.set(key, String(params[key]));
    response = await fetch(`${base}/v1/team?${query}`, { headers });
  } else {
    response = await fetch(`${base}/v1/team`, { method: 'POST', headers, body: JSON.stringify({ ...params, op }) });
  }
  const json = await response.json().catch(() => ({ ok: false, error: { code: 'unavailable', message: `HTTP ${response.status}` } }));
  if (!response.ok || json?.ok === false) {
    const error = typeof json?.error === 'object' ? json.error : { message: String(json?.error ?? `HTTP ${response.status}`) };
    const failure = new Error(`[${error.code ?? response.status}] ${error.message}${error.latest ? `\nlatest: ${JSON.stringify(error.latest)}` : ''}`);
    failure.code = error.code;
    failure.status = response.status;
    throw failure;
  }
  if (json.data !== undefined) return json.data;
  // Writes: keep the retry and no-op markers next to the operation's own result.
  return { ...(json.result ?? {}), ...(Number.isSafeInteger(json.seq) ? { seq: json.seq } : {}), ...(json.duplicate ? { duplicate: true } : {}), ...(json.noop ? { noop: true } : {}) };
}

/** Config from a pairing file, read on every call so a restarted host's new address is picked up. */
function pairingConfig(file) {
  const pairing = readPairing(file);
  return { url: pairing.url, token: pairing.token, member: pairing.member, pairing: true };
}

export async function callBridge(toolName, args, config) {
  if (config?.pairingFile) config = { ...config, ...pairingConfig(config.pairingFile) };
  const base = String(config.url ?? '').replace(/\/$/u, '');
  const token = String(config.token ?? '');
  const sessionId = String(config.sessionId ?? '');
  const member = String(config.member ?? 'dsh');
  const headers = { 'x-deep-group-token': token, 'content-type': 'application/json' };
  if (toolName === 'deep_group_team' || toolName === 'team') {
    if (!base || !token) throw new Error('Deep Group is not reachable: start DSH (or re-pair) and try again.');
    return callTeam(args, base, headers);
  }
  if (config.pairing) throw new Error('A paired client can use team progress only.');
  if (!base || !token || !sessionId) throw new Error('Deep Group bridge environment is not configured.');

  const payload = { ...(args && typeof args === 'object' ? args : {}), sessionId, from: member, member };

  let url;
  let method = 'POST';
  if (toolName === 'deep_group_read_state' || toolName === 'read_state') {
    method = 'GET';
    url = `${base}/v1/context?sessionId=${encodeURIComponent(sessionId)}&member=${encodeURIComponent(member)}`;
  } else if (toolName === 'deep_group_list_cards' || toolName === 'list_cards') {
    method = 'GET';
    url = `${base}/v1/cards?sessionId=${encodeURIComponent(sessionId)}&member=${encodeURIComponent(member)}`;
  } else if (toolName === 'deep_group_post_card' || toolName === 'post_card') {
    url = `${base}/v1/card`;
  } else if (toolName === 'deep_group_send_card' || toolName === 'send_card') {
    url = `${base}/v1/send-card`;
  } else if (toolName === 'deep_group_delegate_task' || toolName === 'delegate_task') {
    url = `${base}/v1/delegate`;
  } else if (toolName === 'deep_group_reply_card' || toolName === 'reply_card') {
    url = `${base}/v1/reply-card`;
  } else {
    throw new Error(`Unknown Deep Group tool: ${toolName}`);
  }

  const response = await fetch(url, {
    method,
    headers,
    ...(method === 'POST' ? { body: JSON.stringify(payload) } : {}),
  });
  const json = await response.json().catch(() => ({ ok: false, error: `HTTP ${response.status}` }));
  if (!response.ok || json?.ok === false) throw new Error(json?.error || `HTTP ${response.status}`);
  return json.data;
}

/** Handle one JSON-RPC 2.0 MCP message and return a response object (or undefined for notifications). */
export async function handleMcpMessage(message, config, caller = callBridge) {
  if (!message || typeof message !== 'object') return undefined;
  const { id, method, params } = message;
  const reply = result => id === undefined ? undefined : { jsonrpc: '2.0', id, result };
  const fail = (code, msg) => id === undefined ? undefined : { jsonrpc: '2.0', id, error: { code, message: String(msg) } };

  if (method === 'initialize') {
    return reply({
      protocolVersion: typeof params?.protocolVersion === 'string' ? params.protocolVersion : PROTOCOL_VERSION,
      capabilities: { tools: {} },
      serverInfo: { name: 'deep-group-mcp', version: '1.0.0' },
    });
  }
  if (method === 'notifications/initialized' || method === 'notifications/cancelled') return undefined;
  if (method === 'ping') return reply({});
  if (method === 'tools/list') return reply({ tools: config?.pairingFile ? MCP_TOOLS.filter(t => t.name === 'deep_group_team') : MCP_TOOLS });
  if (method === 'tools/call') {
    const name = params?.name;
    const args = params?.arguments ?? {};
    try {
      const data = await caller(name, args, config);
      return reply({ content: [{ type: 'text', text: JSON.stringify(data, null, 2) }], isError: false });
    } catch (error) {
      return reply({ content: [{ type: 'text', text: String(error?.message ?? error) }], isError: true });
    }
  }
  return fail(-32601, `Method not found: ${method}`);
}

function runStdioServer() {
  // A paired, independently started client passes --pair <file> (or DEEP_GROUP_PAIRING).
  const at = process.argv.indexOf('--pair');
  const pairingFile = at > 0 ? process.argv[at + 1] : process.env.DEEP_GROUP_PAIRING;
  const config = pairingFile ? { pairingFile } : {
    url: process.env.DEEP_GROUP_URL,
    token: process.env.DEEP_GROUP_TOKEN,
    sessionId: process.env.DEEP_GROUP_SESSION,
    member: process.env.DEEP_GROUP_MEMBER || 'codex',
  };
  let buffer = '';
  let useContentLength = false;

  const write = payload => {
    const text = JSON.stringify(payload);
    if (useContentLength) {
      const bytes = Buffer.byteLength(text, 'utf8');
      process.stdout.write(`Content-Length: ${bytes}\r\n\r\n${text}`);
    } else {
      process.stdout.write(text + '\n');
    }
  };

  const dispatch = async raw => {
    let message;
    try { message = JSON.parse(raw); } catch { return; }
    const out = await handleMcpMessage(message, config);
    if (out !== undefined) write(out);
  };

  process.stdin.setEncoding('utf8');
  process.stdin.on('data', chunk => {
    buffer += chunk;
    while (buffer.length > 0) {
      // Support both LSP/Content-Length framing and newline-delimited JSON-RPC (used by Codex/Claude).
      if (buffer.startsWith('Content-Length:')) {
        useContentLength = true;
        const sep = buffer.indexOf('\r\n\r\n');
        if (sep < 0) break;
        const header = buffer.slice(0, sep);
        const match = /Content-Length:\s*(\d+)/iu.exec(header);
        if (!match) { buffer = buffer.slice(sep + 4); continue; }
        const len = Number(match[1]);
        const bodyStart = sep + 4;
        const byteBuf = Buffer.from(buffer.slice(bodyStart), 'utf8');
        if (byteBuf.length < len) break;
        const body = byteBuf.subarray(0, len).toString('utf8');
        buffer = byteBuf.subarray(len).toString('utf8');
        void dispatch(body);
        continue;
      }
      const nl = buffer.indexOf('\n');
      if (nl < 0) break;
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (line) void dispatch(line);
    }
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  runStdioServer();
}
