// Drive a running virtual DSH through its own Web API, the same calls its browser client makes:
// create a session, send a message, wait for the turn, read what happened. Conversations created
// here appear in the virtual DSH's UI, so the user sees the test as it runs in the sidebar.
//
// Wire format (dsh-client-connection): POST <origin>/api/<endpoint> with
// { type: 'client-request', rpcId, method: endpoint, payload: { args: { <named parameters> } } },
// authenticated by the cookie the tokenized URL sets.
import { randomUUID } from 'node:crypto';

import { summarize, waitIdle } from './virtual-turn.mjs';
export { summarize, waitIdle };

/**
 * Connect with the tokenized URL from the virtual DSH's state.
 * @returns `{ call(method, args), origin }`.
 */
export async function connect(url, { fetchImpl = globalThis.fetch } = {}) {
  const address = new URL(url);
  const origin = `${address.protocol}//${address.host}`;
  const first = await fetchImpl(address, { redirect: 'manual' });
  const cookies = typeof first.headers.getSetCookie === 'function' ? first.headers.getSetCookie() : [first.headers.get('set-cookie')].filter(Boolean);
  const cookie = cookies.map(value => value.split(';')[0]).join('; ');
  if (!cookie) throw new Error('The virtual DSH did not accept its access token. Restart it and try again.');
  async function call(method, args, signal) {
    const rpcId = randomUUID();
    const response = await fetchImpl(`${origin}/api/${method}`, { method: 'POST', signal,
      headers: { 'content-type': 'application/json', cookie, origin },
      body: JSON.stringify({ type: 'client-request', rpcId, method, payload: { args } }) });
    if (!response.ok) throw new Error(`${method}: HTTP ${response.status}`);
    const body = await response.json();
    const result = body?.result;
    if (!result?.ok) throw new Error(`${method}: ${result?.error?.code ?? 'error'}: ${result?.error?.message ?? 'no detail'}`);
    return result.value;
  }
  return { call, origin, cookie };
}

/**
 * Send a message to a session of the virtual DSH (a new one unless `session` is given), wait for
 * the turn and return what happened in it.
 */
export async function chat(client, { message, session, preset, cwd, waitSeconds = 300 }) {
  if (typeof message !== 'string' || message.trim() === '') throw new Error('message: what to send to the virtual DSH');
  let sessionId = session;
  if (!sessionId) {
    const created = await client.call('session/create', { request: { ...cwd ? { cwd } : {}, ...preset ? { agentPreset: preset } : {} } });
    sessionId = created.sessionId;
  }
  const before = await client.call('session/state', { request: { sessionId } });
  await client.call('session/prompt', { request: { requestId: randomUUID(), sessionId, mode: before.running ? 'steer' : 'queue', content: [{ type: 'text', text: message }] } });
  const seconds = Number.isFinite(waitSeconds) ? Math.min(Math.max(waitSeconds, 0), 1800) : 300;
  const waited = seconds > 0 ? await waitIdle(client, sessionId, seconds * 1000) : { reason: 'timeout', state: before };
  const page = await client.call('session/events', { request: { address: { kind: 'session', sessionId }, maxMessages: 200 } });
  return { session: sessionId, outcome: waited.reason, running: waited.state?.running ?? null,
    turn: summarize(page.records, { afterSeq: before.cursor ?? -1 }) };
}

/** The whole conversation of a session, summarized (the last `limit` lines). */
export async function transcript(client, sessionId, limit = 120) {
  const page = await client.call('session/events', { request: { address: { kind: 'session', sessionId }, maxMessages: 400 } });
  const lines = summarize(page.records);
  return { session: sessionId, lines: lines.slice(-Math.min(Math.max(limit, 1), 400)), truncated: lines.length > limit };
}

export async function sessions(client) {
  const list = await client.call('session/list', { _request: {} });
  return (list.items ?? []).map(row => ({ session: row.sessionId ?? row.id, title: row.title ?? '', running: row.running ?? false, preset: row.agentPreset ?? null }));
}

export async function cancel(client, sessionId) {
  await client.call('session/cancel', { request: { sessionId } });
  return { session: sessionId, cancelled: true };
}

export { answer, describePending, openInbox, outcomeFor } from './virtual-inbox.mjs';
