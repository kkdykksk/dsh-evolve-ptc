// The markers a compaction leaves for loaded skills.
//
// A file of its own: after a live update, modules of the previous version may still be in memory
// (scripts/check-live-update.mjs), so new names never join an existing file.

export const SKILL_DISABLED_MARK = '[deep-ptc-skill-disabled]';
/** A skill the user kept at compaction, re-added after the checkpoint. */
export const SKILL_KEPT_KIND = 'deep-ptc-skill-kept';

/** The marker that takes the place of a released skill's instructions. */
export const releasedText = (name, seq) => `${SKILL_DISABLED_MARK} The "${name}" instructions were read here and have since been set aside. Use skill name=${name} ref=s${seq} to review that copy, or omit ref to load the current version.`;
