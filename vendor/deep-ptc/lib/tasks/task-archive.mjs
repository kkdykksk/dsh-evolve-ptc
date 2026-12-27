// A finished task goes to the project record cards (Completed tasks, T…). Best effort: with project
// cards off or unwritable, the task still closes in the conversation.

import { projectToolDefinition } from '../project/project-context.mjs';

const shortDate = date => `${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`;

/**
 * Two conversations in one workspace can finish at the same moment. The card file is written with a
 * version check, so the loser of that race gets a conflict; it re-reads and appends once more.
 * @returns the record id (T…), or undefined.
 */
export async function recordCompleted(api, agent, { title, summary, status }) {
  const entry = { text: `${title}${summary ? ` — ${summary}` : ''} (${shortDate(new Date())})`, status };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const result = await projectToolDefinition().execute({ action: 'write', card: 'tasks', mode: 'append', items: [entry] }, { agent });
      return /\+(T\d+)/u.exec(result?.changes ?? '')?.[1];
    } catch (error) {
      const conflict = error.code === 'PROJECT_CARDS_CONFLICT' || /PROJECT-CARDS\.md changed|PROJECT_CARDS_CONFLICT/u.test(error.message ?? '');
      if (attempt === 0 && conflict) continue;
      api.ctx.logger?.warn?.('Deep PTC: the finished task is not in the project cards (%s)', error.message);
      return undefined;
    }
  }
  return undefined;
}
