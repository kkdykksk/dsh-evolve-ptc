// What choosing an option or pressing a reply button does beyond answering (2.9.0, #93).
//
//   pause  "wait for me": execution goes on hold until the user resumes it
//          (lib/tasks/execution-control.mjs). The task card stays confirmed.
//
// An effect is part of the card the model posted and the ledger stored. The server reads it from that
// stored version; the client submits only option values, and no label, translation or free text is
// ever read as an effect. A new module, so sessions that hot-update from 2.8.x link it cleanly.

export const PAUSE_EFFECT = 'pause';
export const EFFECTS = [PAUSE_EFFECT];

const objects = value => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * The chosen options marked effect "pause", read from the stored question card. A written "其他"
 * answer is the user's own words, never an effect.
 * @returns `[{ question, value, label }]`.
 */
export function pauseChoices(card, answers) {
  const out = [];
  for (const question of card.questions ?? []) {
    const answer = answers?.[question.id];
    if (question.type === 'text' || answer === undefined || objects(answer)) continue;
    for (const value of Array.isArray(answer) ? answer : [answer]) {
      const option = question.options?.find(row => row.value === value);
      if (option?.effect === PAUSE_EFFECT) out.push({ question: question.id, value, label: option.label });
    }
  }
  return out;
}
