// The main agent coordinates child work. Advanced teams keep their original roles and grants.

import { ALL_MEMBER_IDS, GROUP_TOOL } from './group-state.mjs';
import { cardsFor, grantsFor } from '../group-system/cards.mjs';
import { hint } from '../group-system/guide.mjs';

export const GROUP_GUIDANCE = [
  hint,
  'Existing advanced team plans and paired clients retain their own approvals. Model selection does not transfer their leadership or execution grants.',
  'Read team overview {domain,minimum} for the live roster. Prefer solo or one affordable qualified awake member. Leader consultations use help.ask {to,title,body,taskVersion,leaderRev} and wait for one-time user approval.',
  'Communicate with other Deep Group members using structured cards via the `deep_group` tool:',
  '- `action="status"` to see which CLIs are awake, recent cards, and active authorizations.',
  '- Use send_card for information. Priority changes display only. Use team request for collaboration and wait for the Leader.',
  '- `action="delegate_task"` to propose a task card for another member (requires explicit user authorization via a Deep PTC authorization card unless session-authorized).',
  '- `action="reply_card"` to acknowledge or report completion on an incoming card addressed to `dsh`.',
  '- action=team with op and args. Read overview before planning. Use system.guide for the Group System contract, system.view for state, get for details, then use the current expectRev for writes. Only authorized checkpoints start work.',
].join('\n');

export function groupToolDefinition(runtime) {
  return {
    name: GROUP_TOOL,
    resident: true,
    description: 'Manage child work in Deep Group. Inspect approved model routes and assignments with action=work op=work.list, delegate with acceptance checks, track blockers and evidence, then review the delivered version. Advanced teams also support cards and explicitly authorized plans.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: { type: 'string', enum: ['work', 'status', 'send_card', 'delegate_task', 'reply_card', 'team'],
          description:'work: structured parent and child collaboration. Use op=work.list for routes and live work items, then work.delegate/create/start/progress/block/unblock/deliver/review with args.' },
        op: { type: 'string', description: 'Team: overview, system.guide, system.view, system.explain, project.read, list, changes, get. See system.guide for plan.preview/commit, member.wait/ready, personal.put/cancel, item.create/update/close, claim, start, progress, block, unblock, request, request.route, respond, receipt, card.ack, deliver, review, merge.record, trial.record, brief.publish/withdraw. Only the user authorizes work.' },
        args: { type: 'object', description: 'For action=team: overview {domain?} includes current assignment, blockers, recommendations and sender identity. child.open {itemId,expectRev,title} and child.finish {itemId,expectRev,childId,summary} record your own native child work. No cross-member spawn.' },
        to: { type: 'string', enum: [...ALL_MEMBER_IDS, 'all'], description: 'Recipient member id.' },
        kind: { type: 'string', enum: ['reminder', 'bug_report', 'handoff', 'question'], description: 'For send_card.' },
        title: { type: 'string', description: 'Card or delegated task title.' },
        summary: { type: 'string', description: 'Details or background context.' },
        priority: { type: 'string', enum: ['normal', 'high'], description: 'Priority affects presentation, not execution.' },
        severity: { type: 'string', description: 'For bug_report: critical | high | medium | low.' },
        repro: { type: 'string', description: 'For bug_report: reproduction steps or code location.' },
        items: { type: 'array', items: { type: 'string' }, description: 'Bullet items for send_card.' },
        goals: { type: 'array', items: { type: 'string' }, description: 'For delegate_task: concrete goals.' },
        constraints: { type: 'array', items: { type: 'string' }, description: 'For delegate_task: constraints.' },
        acceptance: { type: 'array', items: { type: 'string' }, description: 'For delegate_task: acceptance criteria.' },
        cardId: { type: 'string', description: 'For reply_card: target card id, e.g. gc-1.' },
        replyId: { type: 'string', description: 'For reply_card: optional idempotency key to prevent duplicate replies.' },
        text: { type: 'string', description: 'For reply_card: reply message.' },
        status: { type: 'string', enum: ['acknowledged', 'completed', 'open'], description: 'For reply_card.' },
      },
    },
    output: { schema: {}, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }] },
    async execute(args, exec) {
      const api = runtime.api;
      if (!api) throw new Error('Deep Group is not ready yet.');
      if (!api.enabled()) throw new Error('Deep Group is turned off in settings.');
      const session = exec.agent?.session;
      if (!session) throw new Error('No active conversation.');
      if (args.action === 'work' && api.collaboration) return api.collaboration.invoke(exec.agent,args.op,args.args,exec.signal);
      if (api.covers && !api.covers(session)) throw new Error('Deep Group requires a main Evolve PTC session.');

      if (args.action === 'status') {
        const snap = api.manager.snapshotOf(session.id);
        return {
          awake: snap.awake,
          workspaceInfo: snap.workspaceInfo,
          execution: snap.execution,
          contextEpoch: snap.contextEpoch,
          clis: snap.clis.map(c => ({ id: c.id, available: c.available })),
          members: snap.members,
          pendingAuth: snap.pendingAuth,
          authorizations: grantsFor(snap, 'dsh'),
          recentCards: cardsFor(snap, 'dsh').slice(-10),
        };
      }
      if (args.action === 'send_card') {
        return api.manager.sendGroupCard(session, 'dsh', args);
      }
      if (args.action === 'delegate_task') {
        return api.manager.delegateTask(session, 'dsh', args);
      }
      if (args.action === 'reply_card') {
        return api.manager.replyCard(session, 'dsh', args);
      }
      if (args.action === 'team') {
        const team = runtime.team?.api ?? (await import('../team/team-context.mjs')).teamRuntime.api;
        if (!team) throw new Error('Team progress is not available.');
        return team.tool(session, { op: args.op, args: args.args });
      }
      throw new Error(`Unknown deep_group action: ${args.action}`);
    },
  };
}
