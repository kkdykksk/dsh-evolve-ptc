// How many virtual DSH uses one deep sleep run may spend. Pure, so the sleep confirmation card can read
// a requested total without loading the virtual DSH (lib/creative/sleep-virtual-quota.mjs applies it).

/** Every run may use this many without asking. */
export const DEFAULT_USES = 20;
/** The most a user can allow for one run. */
export const MAX_USES = 200;

/** Parse a user answer (`90`, `90 次`) into DEFAULT_USES..MAX_USES, or undefined when it has no number. */
export function parseUses(value) {
  const match = String(value ?? '').match(/\d+/u);
  if (match === null) return undefined;
  const total = Number(match[0]);
  if (!Number.isSafeInteger(total)) return undefined;
  return Math.min(MAX_USES, Math.max(DEFAULT_USES, total));
}
