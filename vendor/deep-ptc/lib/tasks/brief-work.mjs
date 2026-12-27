// Work-request detection for the task brief reminder.
//
// A module of its own on purpose: after a live update, modules of the previous version may still be
// in memory (scripts/check-live-update.mjs), so new names never join an existing file.

const flat = value => typeof value === 'string' ? value.replace(/\s+/gu, ' ').trim() : '';
const SMALL_TALK = /^(?:(?:hi|hello|hey|你好|您好|谢谢|多谢|thanks|thank you|ok|okay|好的|收到|明白了?|嗯+|早|晚安|再见|bye)[\s!！。,.，~～?？]*)+$/iu;

/** A message that asks for work, including a one-line task; greetings and acknowledgements do not. */
export function asksWork(text) {
  const plain = flat(text);
  return plain !== '' && !SMALL_TALK.test(plain);
}
