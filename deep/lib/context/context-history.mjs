import { skillNameOfResult } from '../skill/skill-card.mjs';
import { SKILL_KEPT_KIND } from '../skill/skill-release.mjs';

// A released skill leaves a marker that names its original result (`ref=s<seq>`). The model may page
// through that copy without loading the skill again. Only a skill text of the calling session
// resolves; never arbitrary events, other sections or other logs.
function historyPage(text, ref, offset = 0) {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset >= text.length) throw new Error('Invalid history offset');
  let end = Math.min(offset + 6000, text.length);
  if (end < text.length && /[\uDC00-\uDFFF]/u.test(text[end])) end--;
  return { ref, status: 'Historical text only. Use the current record for new work.', text: text.slice(offset, end),
    ...(end < text.length ? { nextOffset: end } : {}) };
}

function eventFor(session, ref) {
  if (typeof ref !== 'string' || !/^s(0|[1-9]\d*)$/u.test(ref)) throw new Error('Invalid history reference');
  const seq = Number(ref.slice(1));
  return Number.isSafeInteger(seq) && seq < session.seq ? session.eventAt(seq) : undefined;
}

// Called only after the loader has checked current skill visibility and invocation policy.
export function readSkill(session, { ref, offset, name }) {
  const event = eventFor(session, ref);
  const data = event?.data;
  const body = data?.message?.content ?? data?.content;
  const fromTool = event?.type === 'tool/result' && (data.name ?? data.message?.name) === 'skill';
  const kept = event?.type === 'user/message' && data?.source?.kind === SKILL_KEPT_KIND;
  if ((!fromTool && !kept) || !Array.isArray(body) || !body.every(b => b.type === 'text')) throw new Error('Original skill unavailable');
  const text = body.map(b => b.text).join('\n');
  if (!text.trimStart().startsWith('<skill_content') || skillNameOfResult(text) !== name) throw new Error('Skill reference mismatch');
  return historyPage(text, ref, offset);
}
