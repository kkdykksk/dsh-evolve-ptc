// The ask_user tool as a Deep PTC preset row: question cards replace the host's blocking question box
// in Deep PTC, while other modes keep their own question tool. The row shares the profile-level ledger
// that lib/interaction/interaction.mjs installs. answer_subagent comes with it: a subagent's question
// to its parent is a question card too (lib/interaction/parent-questions.mjs).
import { questionToolDefinition } from './card-tools.mjs';
import { answerToolDefinition } from '../interaction/parent-questions.mjs';

export const name = 'deep-ptc-question-tool';
export const inject = ['tools'];

export function apply(ctx) {
  ctx.effect(() => ctx.tools.register(questionToolDefinition()), 'Deep PTC: question cards');
  ctx.effect(() => ctx.tools.register(answerToolDefinition()), 'Deep PTC: subagent answers');
}
