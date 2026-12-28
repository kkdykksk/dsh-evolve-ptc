// Change notes for Deep PTC's prompt modules.
//
// A module that changes after it entered the conversation is never rewritten in place: that would
// invalidate the provider's prefix cache from that point on. The new version reaches the model as a
// short note appended at the end, either a line diff or, when the diff would be longer, the full new
// text. Compaction later folds the notes into one current copy (lib/context-modules.mjs).
//
// A caller may cap a note (#80): a change longer than the cap is named with its size only, and the
// section's full new text arrives with the next compaction instead of being appended whole.

const MAX_CELLS = 4_000_000;

export const escapeClose = text => String(text).replace(/<\/system-reminder\s*>/giu, tag => '<\\' + tag.slice(1));

/**
 * A line diff of two texts: changed lines prefixed with `-` or `+`, one unchanged line of context
 * around each change, and `…` between separate hunks.
 * @returns the diff, '' for equal texts, or undefined when the texts are too large to compare.
 */
export function lineDiff(before, after, context = 1) {
  if (before === after) return '';
  const a = before.split('\n'), b = after.split('\n');
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length, endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB--; }
  const x = a.slice(start, endA), y = b.slice(start, endB);
  if (x.length * y.length > MAX_CELLS) return undefined;
  const table = Array.from({ length: x.length + 1 }, () => new Uint32Array(y.length + 1));
  for (let i = x.length - 1; i >= 0; i--) {
    for (let j = y.length - 1; j >= 0; j--) {
      table[i][j] = x[i] === y[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const rows = a.slice(0, start).map(text => ({ tag: ' ', text }));
  let i = 0, j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) { rows.push({ tag: ' ', text: x[i] }); i++; j++; }
    else if (j >= y.length || (i < x.length && table[i + 1][j] >= table[i][j + 1])) rows.push({ tag: '-', text: x[i++] });
    else rows.push({ tag: '+', text: y[j++] });
  }
  rows.push(...a.slice(endA).map(text => ({ tag: ' ', text })));
  const keep = rows.map(() => false);
  rows.forEach((row, index) => {
    if (row.tag === ' ') return;
    for (let k = Math.max(0, index - context); k <= Math.min(rows.length - 1, index + context); k++) keep[k] = true;
  });
  const out = [];
  let gap = false;
  rows.forEach((row, index) => {
    if (!keep[index]) { gap = out.length > 0; return; }
    if (gap) { out.push('…'); gap = false; }
    out.push(row.tag + ' ' + row.text);
  });
  return out.join('\n');
}

/**
 * How one named text changed: `added`, `removed`, `changed` (a line diff) or `replaced` (the full new
 * text, used when a diff would not be shorter). With a `cap`, a body longer than it becomes `deferred`:
 * the sizes only. Undefined when nothing changed.
 */
export function describeChange(before = '', after = '', cap = Infinity) {
  if (before === after) return undefined;
  if (!after) return { kind: 'removed', body: '' };
  let change;
  if (!before) change = { kind: 'added', body: after };
  else {
    const diff = lineDiff(before, after);
    change = diff === undefined || diff.length >= after.length ? { kind: 'replaced', body: after } : { kind: 'changed', body: diff };
  }
  return change.body.length > cap ? { kind: 'deferred', body: `${before.length} → ${after.length} characters.` } : change;
}

const LABELS = {
  added: 'added:',
  removed: 'removed; it no longer applies.',
  changed: 'changed (lines starting with - are gone, + are new, the rest is unchanged context):',
  replaced: 'now reads:',
  deferred: 'changed, but the new text is too long to repeat here. It replaces this section at the next compaction; until then, prefer what tools return now (tool_search for tool schemas) over this section where they disagree. Size:',
};

/**
 * Changes between two `{ name: text }` maps in the order of `names`; `cap` as in describeChange.
 * @returns `[{ name, kind, body }]`, empty when the maps agree.
 */
export function changesBetween(before, after, names, { cap = Infinity } = {}) {
  const order = names ?? [...new Set([...Object.keys(before), ...Object.keys(after)])];
  const out = [];
  for (const name of order) {
    const change = describeChange(before[name] ?? '', after[name] ?? '', cap);
    if (change) out.push({ name, ...change });
  }
  return out;
}

/** One system reminder: an intro line, then each change under its title. */
export function changeNote(intro, changes, titleOf = name => name) {
  const blocks = changes.map(change => {
    const head = `### ${titleOf(change.name)} — ${LABELS[change.kind]}`;
    return change.body ? head + '\n' + change.body : head;
  });
  return `<system-reminder>\n${intro}\n\n${escapeClose(blocks.join('\n\n'))}\n</system-reminder>`;
}
