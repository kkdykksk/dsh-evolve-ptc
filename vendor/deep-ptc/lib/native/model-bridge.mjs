import { randomUUID } from 'node:crypto';
import { importHost } from '../core/host.mjs';
import { executeBindings } from '../tools/bindings.mjs';
import { startGroupBridge } from '../group/group-bridge.mjs';

const TOOLS = new Set(['task', 'project_cards', 'ask_user', 'ui_card', 'answer_subagent']);

// The bridge exists only for the lifetime of this native call. Its fixed principal comes
// from the live session, never from any CLI-supplied actor, sessionId, or configuration.
export async function nativeBridge({ agent, signal, validate, overview, work, includeHistory }) {
  async function dispatch(op, args) {
    signal.throwIfAborted();
    validate();
    if (op === 'overview') return overview();
    if (op === 'project.read') return { cards: overview().project };
    if (op?.startsWith('work.') && work) return work(op, args);
    const name = op?.startsWith('host.') ? op.slice(5) : '';
    if (!TOOLS.has(name))
      throw new Error('Unknown native operation. Use overview, work.* or host.task/project_cards/ask_user/ui_card.');
    if (name === 'task' && args.action === 'assign')
      throw new Error('Delegate with work.delegate to enforce the model allowlist.');
    if (name === 'task' && args.action === 'source' && !includeHistory)
      throw new Error('Original chat messages were not shared with this CLI.');
    if (name === 'task' && args.action === 'read' && !includeHistory) return overview().task;
    const pipeline = await importHost('@deepseek-ai/dsh-tools/pipeline');
    signal.throwIfAborted();
    validate();
    const batch = await executeBindings(
      agent.ctx,
      {
        agent,
        signal,
        calls: [{ type: 'tool-call', name, id: 'deep-group-' + randomUUID(), arguments: JSON.stringify(args) }],
      },
      pipeline
    );
    const result = batch.results[0]?.result;
    if (!result || result.isError) throw new Error(result?.error?.message || 'Host tool was rejected.');
    if (name === 'project_cards' && args.action === 'read' && !args.card) {
      const { proposals, setup, ...approved } = result.value;
      return approved;
    }
    return result.value;
  }
  return startGroupBridge({
    readState: () => dispatch('overview', {}),
    postCard: body =>
      dispatch('host.ui_card', {
        action: 'show',
        title: body.title,
        id: body.id || 'cli-' + randomUUID().slice(0, 8),
        blocks: body.blocks,
        note: body.note,
      }),
    async team(_grant, { query, body }) {
      const { op, ...args } = body ?? Object.fromEntries(query.entries());
      try {
        return [200, { ok: true, data: await dispatch(op, args) }];
      } catch (error) {
        return [400, { ok: false, error: { code: 'blocked', message: error.message } }];
      }
    },
  });
}
