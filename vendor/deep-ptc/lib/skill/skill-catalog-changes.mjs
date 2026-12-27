// A skill catalog update that lists only what changed.
//
// The model already read the latest catalog in this conversation. Re-sending every entry when one
// skill appears or disappears repeats the whole list; this note names the changes and carries the
// complete list in its source, so the next comparison and the compaction rearrangement
// (lib/context-modules.mjs) still know the full catalog.

const esc = value => value.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;');
const line = entry => '- `' + entry.name + '`: ' + esc(entry.description);

/** Entries added, removed and re-described between two catalogs. */
export function catalogChanges(before, after) {
  const old = new Map(before.map(entry => [entry.name, entry.description]));
  const now = new Map(after.map(entry => [entry.name, entry.description]));
  return {
    added: after.filter(entry => !old.has(entry.name)),
    removed: before.filter(entry => !now.has(entry.name)),
    changed: after.filter(entry => old.has(entry.name) && old.get(entry.name) !== entry.description),
  };
}

export function catalogChangesText(changes, { incomplete = false } = {}) {
  const rows = [];
  if (changes.added.length) rows.push('Added:', ...changes.added.map(line), '');
  if (changes.removed.length) rows.push('Removed; do not call these:', ...changes.removed.map(entry => '- `' + entry.name + '`'), '');
  if (changes.changed.length) rows.push('New descriptions:', ...changes.changed.map(line), '');
  return [
    '<system-reminder>',
    'The available skill catalog changed. These changes amend the latest available-skills list in this session; every skill not named here is unchanged.',
    '',
    ...rows,
    ...incomplete ? ['Some skills could not be checked. Only confirmed skills are listed; discovery will be retried on the next request.', ''] : [],
    'Use only names in the amended list. If the user names a listed skill, or the task clearly matches its description, call the `skill` tool with the exact name before acting.',
    '</system-reminder>',
  ].join('\n');
}
