#!/usr/bin/env node
// Restricted local helper for an independently started agent (Claude Code, Codex, Antigravity, a
// script) that the user paired with a Deep Group team. It reads the pairing file on every call, so a
// restarted host is found again; it keeps its cursor next to the pairing file, so a reconnect resumes
// where it left off. It only talks to the loopback team endpoint; it never runs Git or a model.
//
//   node team-cli.mjs --pair <file> list [all|mine|blocked|review]
//   node team-cli.mjs --pair <file> changes            (since the saved cursor; saves the new one)
//   node team-cli.mjs --pair <file> watch [--once]     (long-poll; reconnects; prints one line per event)
//   node team-cli.mjs --pair <file> get W1
//   node team-cli.mjs --pair <file> <op> '<json args>' (claim, start, progress, block, unblock, request,
//                                                       respond, deliver, review, item.create, ...)

import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { callBridge } from '../group/mcp-server.mjs';

const usage = 'Usage: node team-cli.mjs --pair <pairing.json> <list|changes|watch|get|op> [json|id] [--json]';

function cursorFile(pairing) { return `${pairing}.cursor`; }
function loadCursor(pairing) {
  try { const n = Number(readFileSync(cursorFile(pairing), 'utf8').trim()); return Number.isSafeInteger(n) ? n : undefined; } catch { return undefined; }
}
function saveCursor(pairing, cursor) { writeFileSync(cursorFile(pairing), String(cursor)); }

const line = event => `#${event.seq} ${new Date(event.at).toISOString().slice(11, 19)} ${event.actor} ${event.op}${event.itemId ? ` ${event.itemId}` : ''}${event.requestId ? ` ${event.requestId}` : ''}${event.text ? ` — ${event.text}` : ''}`;

export async function runTeamCli(argv = process.argv.slice(2), { out = s => process.stdout.write(s + '\n'), call = callBridge, wait = sleep } = {}) {
  const at = argv.indexOf('--pair');
  const pairingFile = at >= 0 ? argv[at + 1] : process.env.DEEP_GROUP_PAIRING;
  const json = argv.includes('--json');
  const rest = argv.filter((arg, i) => !(at >= 0 && (i === at || i === at + 1)) && arg !== '--json' && arg !== '--once');
  const [command, extra] = rest;
  if (!pairingFile || !command) throw new Error(usage);
  const config = { pairingFile };
  const team = (op, args = {}) => call('deep_group_team', { op, args }, config);
  const print = value => out(json ? JSON.stringify(value) : (typeof value === 'string' ? value : JSON.stringify(value, null, 2)));

  if (command === 'list') return print(await team('list', extra ? { filter: extra } : {}));
  if (['overview','project.read','system.guide','system.view','system.explain'].includes(command)) return print(await team(command, extra ? JSON.parse(extra) : {}));
  if (command === 'get') return print(await team('get', { itemId: extra }));
  if (command === 'changes' || command === 'watch') {
    const once = command === 'changes' || argv.includes('--once');
    let backoff = 500;
    for (;;) {
      const since = loadCursor(pairingFile);
      let data;
      try {
        data = await team('changes', { since: since ?? -1, ...(once ? {} : { wait: 25 }) });
        backoff = 500;
      } catch (error) {
        // Host restarting or briefly away: keep the cursor, re-read the endpoint, try again.
        if (once || error.code === 'forbidden' || error.status === 401) throw error;
        out(`! ${String(error.message).split('\n')[0]} (retrying)`);
        await wait(backoff);
        backoff = Math.min(backoff * 2, 10_000);
        continue;
      }
      if (data.reset) {
        if (json) out(JSON.stringify({ reset: true, cursor: data.cursor, snapshot: data.snapshot }));
        else out(`= snapshot at #${data.cursor}: ${data.snapshot?.items?.length ?? 0} work item(s), ${data.snapshot?.counts?.blockers ?? 0} blocker(s)`);
      } else {
        for (const event of data.events ?? []) out(json ? JSON.stringify(event) : line(event));
      }
      saveCursor(pairingFile, data.cursor);
      if (once) {
        // Always end with where the client now stands, even when nothing changed.
        out(json ? JSON.stringify({ cursor: data.cursor, reset: Boolean(data.reset) }) : `= at #${data.cursor}`);
        return data;
      }
    }
  }
  // Writes: an op id makes retries safe; a dropped connection is retried with the same id.
  const args = extra ? JSON.parse(extra) : {};
  args.opId ??= `${command}-${randomBytes(6).toString('hex')}`;
  for (let attempt = 0; ; attempt++) {
    try { return print(await team(command, args)); }
    catch (error) {
      if (error.code || error.status || attempt >= 3) throw error;
      await wait(400 * (attempt + 1));
    }
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  runTeamCli().catch(error => {
    console.error(String(error?.message ?? error));
    process.exit(error?.status === 401 ? 4 : error?.code === 'conflict' ? 3 : 1);
  });
}
