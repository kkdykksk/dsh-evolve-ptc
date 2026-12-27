// Per-run virtual DSH quota for deep sleep mode.
//
// A deep sleep run starts with DEFAULT_USES allowed; the sleep confirmation card may grant a larger
// total (lib/sleep/sleep-body.mjs). The quota itself lives in the virtual DSH runtime; this module only
// seeds and finishes it per run.

import { virtualRuntime } from './virtual-dsh.mjs';
import { DEFAULT_USES, MAX_USES, parseUses } from '../sleep/sleep-uses.mjs';

export { DEFAULT_USES, MAX_USES, parseUses };

// Sessions whose current run already has a quota. A run ends with finish(), so the next task in the
// same conversation seeds its own 20 without touching an approved larger total mid-run.
const seeded = new Set();

const api = () => virtualRuntime.api;

/** Start a run with the default 20 uses; replaces an earlier run's quota. */
export function begin(session) {
  if (session?.id === undefined || api() === undefined) return;
  seeded.add(session.id);
  api().setQuota(session.id, DEFAULT_USES);
}

/** Seed the default for a new run; an already seeded run keeps its (possibly larger) total. */
export function ensure(session) {
  if (session?.id === undefined || seeded.has(session.id)) return;
  begin(session);
}

/** Grant the total the user approved in the batch, clamped to the supported range. */
export function grant(session, value) {
  const total = parseUses(value);
  if (session?.id === undefined || total === undefined) return undefined;
  const runtime = api();
  if (runtime === undefined) return undefined;
  seeded.add(session.id);
  return runtime.setQuota(session.id, total);
}

/** End the run; the next run seeds its own default. */
export function finish(session) {
  if (session?.id === undefined) return;
  seeded.delete(session.id);
  api()?.setQuota(session.id, 0);
}

