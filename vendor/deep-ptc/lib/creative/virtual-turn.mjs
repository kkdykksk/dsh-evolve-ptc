const MAX_TEXT = 4000;
const clip = (text, max = MAX_TEXT) => typeof text === 'string' && text.length > max ? `${text.slice(0, max)}…` : text;

const textOf = message => (Array.isArray(message?.content) ? message.content : [])
  .filter(block => block?.type === 'text' && typeof block.text === 'string').map(block => block.text).join('\n');

/**
 * The events of a turn, reduced to what a tester reads: what the user and the agent said, which
 * tools it called with which arguments, what came back, and errors. Presentation and internal
 * bookkeeping are left out.
 */
export function summarize(records, { afterSeq = -1 } = {}) {
  const lines = [];
  for (const record of records ?? []) {
    const event = record?.event ?? record;
    if (!event || event.seq <= afterSeq) continue;
    const data = event.data ?? {};
    switch (event.type) {
      case 'user/message':
        if (event.surfaceOp === undefined || event.surfaceOp === 'append') {
          const kind = data.source?.kind;
          const text = textOf(data);
          if (text && (kind === 'user' || kind === undefined)) lines.push(`[user] ${clip(text, 1500)}`);
          else if (text && kind && !/runtime-context|time-context|agent-instructions|skill-catalog/u.test(kind)) lines.push(`[${kind}] ${clip(text, 600)}`);
        }
        break;
      case 'assistant/message': {
        const blocks = Array.isArray(data.message?.content) ? data.message.content : [];
        const text = blocks.filter(block => block.type === 'text').map(block => block.text).join('\n').trim();
        if (text) lines.push(`[assistant] ${clip(text)}`);
        for (const block of blocks.filter(item => item.type === 'tool-call')) {
          let args = block.arguments ?? block.input ?? block.args;
          if (typeof args !== 'string') args = JSON.stringify(args ?? {});
          lines.push(`[tool call] ${block.name ?? block.toolName} ${clip(args, 600)}`);
        }
        break;
      }
      case 'tool/ptc-dispatch':
        lines.push(`[sdk call] ${data.name} ${clip(typeof data.arguments === 'string' ? data.arguments : JSON.stringify(data.arguments ?? {}), 400)}${data.isError || data.error ? ' → error' : ''}`);
        break;
      case 'tool/result': {
        const text = textOf(data.message);
        lines.push(`[tool result${data.message?.isError || data.isError ? ' error' : ''}] ${clip(text, 800)}`);
        break;
      }
      case 'turn/end': {
        const why = data.reason?.message ?? data.reason?.error?.message ?? data.reason?.failure?.message;
        if (data.reason?.kind && data.reason.kind !== 'completed') lines.push(`[turn ended: ${data.reason.kind}${why ? ` ${clip(why, 400)}` : ''}]`);
        break;
      }
      case 'assistant/attempt': {
        // A failed model request: the provider's own words say why (no sign-in, quota, network).
        const failure = data.failure ?? data.error;
        if (failure) lines.push(`[model request failed] ${clip(failure.message ?? failure.code ?? JSON.stringify(failure), 400)}`);
        break;
      }
      default:
        if (/error|failed/u.test(event.type)) lines.push(`[${event.type}] ${clip(JSON.stringify(data), 400)}`);
    }
  }
  return lines;
}

/** Wait until the session is idle or needs input, in the host's 30-second steps. */
export async function waitIdle(client, sessionId, timeoutMs) {
  const until = Date.now() + timeoutMs;
  let last;
  for (;;) {
    const remaining = until - Date.now();
    last = await client.call('session/wait', { request: { sessionId, timeoutMs: Math.max(1000, Math.min(30_000, remaining)) } });
    if (last.reason !== 'timeout' || Date.now() >= until) return last;
  }
}
