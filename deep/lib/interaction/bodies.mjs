// Every card kind the ledger holds, read by one entry point. Pure: no host service.
//
//   card           display card, or interactive when it has buttons (lib/cards/cards.mjs)
//   question       question card (lib/cards/card-questions.mjs)
//   task-ask       task question card            ┐
//   task-confirm   task confirmation card        ├ lib/tasks/task-bodies.mjs
//   task-adjust    task adjustment card          ┘
//   sleep-confirm  deep sleep confirmation card (lib/sleep/sleep-body.mjs)
//
// Whether a card waits for the user follows from its kind and buttons, never from the model's say:
// bookkeeping (a display card, a progress note) never waits (#84), a decision always does.

import { createCardLifecycle } from './card-lifecycle.mjs';
import { objects } from '../cards/card-blocks.mjs';
import { readCardInput, readResult } from '../cards/cards.mjs';
import { QUESTION_KIND, readAnswers, readQuestionInput, storedAnswers } from '../cards/card-questions.mjs';
import { TASK_ADJUST, TASK_ASK, TASK_CONFIRM, readAdjustAnswer, readAdjustInput, readAskInput, readConfirmAnswer,
  readConfirmInput, storedTaskAnswer } from '../tasks/task-bodies.mjs';
import { SLEEP_CONFIRM, readSleepConfirmAnswer, readSleepConfirmInput, storedSleepAnswer } from '../sleep/sleep-body.mjs';

export const CARD_KIND = 'card';
export const KINDS = [CARD_KIND, QUESTION_KIND, TASK_ASK, TASK_CONFIRM, TASK_ADJUST, SLEEP_CONFIRM];

// kind → { read(body), answer(card, raw) → { answer } | { error }, stored(card, value) }
const READERS = {
  [QUESTION_KIND]: { read: readQuestionInput, answer: (card, raw) => wrap(readAnswers(card, raw)), stored: storedAnswers },
  [TASK_ASK]: { read: readAskInput, answer: (card, raw) => wrap(readAnswers(card, raw)), stored: storedTaskAnswer },
  [TASK_CONFIRM]: { read: readConfirmInput, answer: readConfirmAnswer, stored: storedTaskAnswer },
  [TASK_ADJUST]: { read: readAdjustInput, answer: readAdjustAnswer, stored: storedTaskAnswer },
  [SLEEP_CONFIRM]: { read: readSleepConfirmInput, answer: readSleepConfirmAnswer, stored: storedSleepAnswer },
};
const wrap = checked => checked.error !== undefined ? checked : { answer: checked.answers };

export const kindOf = body => objects(body) && READERS[body.kind] ? body.kind : CARD_KIND;

/** Normalise a card body of any kind, or list what must be fixed. Reading it twice changes nothing. */
export function readBody(value) {
  const kind = kindOf(value);
  return kind === CARD_KIND ? readCardInput(value) : READERS[kind].read(value);
}

/** Check the user's answer to a card that takes answers (every kind but `card`). */
export function readAnswer(card, raw) {
  const reader = READERS[card.kind];
  return reader === undefined ? { error: 'This card takes no answer. / 这张卡片不接受回答。' } : reader.answer(card, raw);
}

/** A settled result re-read from storage. `answers` for answering kinds, the button result for cards. */
export function storedResult(card, value) {
  if (!objects(value)) return undefined;
  if (card.kind === CARD_KIND || card.kind === undefined) return readResult(value);
  const answers = READERS[card.kind]?.stored(card, value.answers);
  if (answers === undefined) return undefined;
  return { answers, ...typeof value.at === 'number' && Number.isFinite(value.at) ? { at: value.at } : {} };
}

/** Whether this card waits for the user until it is settled. */
export const waitsFor = createCardLifecycle().waitsFor;
