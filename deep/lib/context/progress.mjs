import { isSubagentSession, REPORT_TO_PARENT } from '../interaction/subagent-interaction.mjs';
import { DIRECT_GUIDANCE } from '../interaction/subagent-direct.mjs';
import { isDeepPtcSession } from '../core/session-preset.mjs';
import { registerPart } from './context-parts.mjs';

// How a Deep PTC agent keeps the user informed. A protected system prompt section: it is read on
// every request and never enters the history, so compaction cannot drop it.
export const PROGRESS_GUIDANCE = [
  '# Keeping the user informed',
  'The user should be able to tell at any moment what you are doing and how. Before your first tool call in a turn, say in one sentence what you are about to do. Then, every one or two tool steps, write one or two short sentences: what you just found, what you now think, and what you will try next.',
  'An update does not need a milestone. A hypothesis, a dead end, a change of plan, or the file you are reading and why are all worth a line. Keep each update short and new; do not repeat earlier updates or narrate trivial reads one by one.',
  'Before a long program, wait or subagent run, say what it does and roughly how long it takes. When something needs the user (an approval, a question, a decision), say so in plain words right away.',
  'Honor an explicit request from the user to work quietly.',
].join('\n');

// What the model is running in. Without this the model explores the host's installation and probes
// tools to learn what this prompt can simply tell it.
export const HOST_GUIDANCE = [
  '## Where you are running',
  '- You run inside DeepSeek Harness (DSH), a local agent runtime. DSH owns the session log, the tools, the sandbox and approvals, compaction of long histories, and the desktop and web chat the user sees. You act only through tools: run_code programs that call the SDK bound to this session, plus any tool listed directly. A message the user sends while you work reaches you at the next step boundary.',
  '- Evolve PTC is the agent mode you are in: a DSH plugin built on the official PTC preset. It adds managed background jobs that keep you reachable; the execution environment and shell the user selected; a compact tool catalog (deep_ptc_tools) that finds and loads other plugins\' tools and skills on demand; question cards (ask_user) and conversation cards (ui_card) that the user answers and clicks in the chat; this conversation\'s task card (task), which replaces DSH\'s goal; the workspace\'s project cards (project_cards, stored by workspace ID); and a side panel showing your environment, subagents, jobs, output files, SSH connections and tool state.',
  '- Everything you need to use these is in this prompt, the SDK declarations and the deep-ptc-* skills. Do not explore the DSH installation, its packages, logs or this plugin\'s source to learn how they work, and do not probe a tool with trial calls to discover its arguments: read its declaration. For facts about DSH itself (a setting, a feature, a plugin), load deep-ptc-dsh-operations; it points to the dsh-doc skill when available. Explore the host only when the user\'s task is about the host.',
  '- The user can switch features off. A tool missing from your SDK is off for this session: use the fallback the relevant section names instead of looking for it.',
].join('\n');

// How to ask, by the conversation cards switch: with cards on the host's blocking question box is
// replaced by question cards; with cards off it is the only way to ask.
export const ASKING_WITH_CARDS = [
  '## How to ask the user',
  'Use task action=ask for task scope and requirements when task is available. Use ask_user for ordinary questions. Chat input retires unanswered cards immediately. Even an explicit choice typed in chat is context for a fresh card, never confirmation. Answer unrelated interruptions first, then re-ask the outstanding questions using the same card id and updated choices. Only an explicit action on the current card settles that decision. Honor stop and pause immediately.',
  'Ask with ask_user. It posts a question card (single choice, multiple choice or short text; mark your recommendation) and the user sees it at once, inline in the transcript. The host\'s ask_user_question is not available in this mode while question cards are on. ask_user returns at once, so post the question last in its run_code program; the conversation then waits, and your next step starts with the decision as a [Card answer: …] message. Never repeat the question in plain text. For a decision tied to a result you are showing, a ui_card with a choice and a reply button works too, and you wait for it the same way. Display cards never wait. Ask as often as the work needs: there is no limit on questions or cards.',
  'A waiting card ends only in one of two ways: the user answers or operates the card, or the user writes to you in the chat (the old card is unanswered; issue a new card incorporating their message and wait for its confirmation). Nothing else counts. Job completions, subagent reports, reminders, task continuation notices and other notices may arrive meanwhile: they answer nothing and approve nothing, and Deep PTC holds them until the user acts and delivers them after the user’s answer. If a wait ends any other way (the card could not be shown), do no work that depends on the decision.',
].join('\n');
export const ASKING_WITHOUT_CARDS = [
  '## How to ask the user',
  'Question cards are off in this session. Ask with ask_user_question via run_code: one to three self-contained questions with concrete options, recommended option first. timeout is in seconds (default 120, at most 300). An unanswered question becomes pending: it is not an answer and silence is not approval, so do not perform dependent actions; continue independent work or end the turn, and the user\'s later answer arrives as a message.',
].join('\n');

// Count visible assistant steps, independently for each live session. Reasoning
// blocks, tool descriptions and program output do not reach the chat as progress.
// The reminder appears after this many consecutive tool steps without visible text.
const QUIET_STEPS = 5;
export function installProgressReminder(ctx, { questionCards = () => true } = {}) {
  // session → { silent: consecutive tool steps without visible text, spoke: any visible text this turn }
  const state = new WeakMap();
  ctx.on('session/event', (session, event) => {
    if (event.type === 'turn/start' || event.type === 'turn/end') {
      state.delete(session);
      return;
    }
    if (event.type !== 'assistant/message') return;
    const blocks = event.data?.message?.content;
    if (!Array.isArray(blocks)) return;
    const row = state.get(session) ?? { silent: 0, spoke: false };
    if (blocks.some(block => block.type === 'text' && block.text?.trim())) state.set(session, { silent: 0, spoke: true });
    else if (blocks.some(block => block.type === 'tool-call')) state.set(session, { ...row, silent: Math.min(QUIET_STEPS, row.silent + 1) });
  });
  ctx.systemPrompt.section?.({
    name: 'deep-ptc:host', order: 10189,
    text: ({ agent }) => isDeepPtcSession(ctx, agent?.session) ? HOST_GUIDANCE : '',
  });
  ctx.systemPrompt.section?.({
    name: 'deep-ptc:asking', order: 10193.5,
    text: ({ agent }) => {
      if (isSubagentSession(agent?.session)) return '## Subagent assignment\n' + REPORT_TO_PARENT + '\nWork on the parent’s assignment. A task card from the parent is confirmed as it arrives: work through it, record progress (task action=progress) and close it (task action=complete); never ask anyone to confirm it. Use send_message to report progress while you work, and return the result and evidence to the parent when done.\n' + DIRECT_GUIDANCE;
      if (!isDeepPtcSession(ctx, agent?.session)) return '';
      let on = true;
      try { on = questionCards() !== false; } catch { /* the default keeps question cards */ }
      return (on ? ASKING_WITH_CARDS : ASKING_WITHOUT_CARDS) +
        '\nFor delegated work, give the worker a confirmed task card: task action=assign without child returns it as the start of a new subagent’s prompt; with child it goes to a running continuable subagent. Without the task tool, put a concrete goal, scope and acceptance criteria in the initial prompt. Use continuable subagents when you need to exchange messages during execution. Send course corrections with send_message without waiting for the child to finish. A subagent’s question reaches you as a [Deep PTC · subagent] notice with its card; its next step waits, so answer it promptly with answer_subagent, deciding within the current authorization. Reply to other messages with send_message. Escalate to the user yourself only when their decision is required. The user can also write to a subagent directly; what they told it reaches you as an internal card. Treat it as the user’s word and act on it.';
    },
  });
  ctx.systemPrompt.section?.({
    name: 'deep-ptc:progress', order: 10193,
    text: ({ agent }) => isDeepPtcSession(ctx, agent?.session) && !isSubagentSession(agent.session) ? PROGRESS_GUIDANCE : '',
  });
  registerPart(ctx, {
    name: 'deep-ptc:progress-reminder', title: 'Progress reminder', order: 123,
    text: ({ agent }) => {
      const row = state.get(agent?.session);
      if (row === undefined || isSubagentSession(agent.session) || !isDeepPtcSession(ctx, agent.session)) return '';
      if (row.silent < QUIET_STEPS) return '';
      return row.spoke
        ? 'Your last five tool steps had no visible assistant text. Before your next tool call, tell the user what you have found and what you will do next in a brief chat message. Honor an explicit request for silence.'
        : 'You started this turn with five tool steps and no visible text. Before your next tool call, tell the user in one sentence what you are doing and why. Honor an explicit request for silence.';
    },
  });
}
