// Stable IDs are shared by drafts, stored task versions, adjustments and subagents.
// Keep legacy open questions (O) in task-brief only.
export const ITEM_PREFIX = Object.freeze({
  goal: 'G', constraint: 'C', step: 'S', deliverable: 'D', acceptance: 'A', context: 'K',
});
export const ITEM_SECTIONS = Object.freeze(Object.keys(ITEM_PREFIX));
const byPrefix = new Map(Object.entries(ITEM_PREFIX).map(([section, prefix]) => [prefix, section]));

export const isPreview = section => section === 'step' || section === 'deliverable';
export const itemSection = id => typeof id === 'string' && /^[A-Z][1-9]\d{0,2}$/u.test(id) ? byPrefix.get(id[0]) : undefined;

// Old drafts have four counters. Preserve their high-water marks even after removals,
// and recover missing counters from live IDs without reordering the items.
export function nextIds(items = [], saved = {}) {
  const next = {};
  for (const prefix of byPrefix.keys()) {
    const value = saved?.[prefix];
    next[prefix] = Number.isSafeInteger(value) && value > 0 ? value : 1;
  }
  for (const { id } of items) {
    if (itemSection(id)) next[id[0]] = Math.max(next[id[0]], Number(id.slice(1)) + 1);
  }
  return next;
}

export const PREVIEW_GUIDANCE = [
  'At task action=file, include 2–6 step items in execution order (start each with a verb) and 1–3 deliverable items naming the content and format, e.g. a Markdown findings report or a revised parseConfig function.',
  'Write in the user’s language. Quote explicit requests exactly and use inferred:true for your proposed details.',
  'Only goal and acceptance are completion checks. Respect all constraints. Steps and deliverables are rough previews. Minor refinements within scope are fine after confirmation. For a material change of direction or scope, use task action=adjust and wait for approval.',
].join(' ');

// Guidance only. Never block old cards, partial filings or confirmation on preview counts.
export function previewHint(items) {
  const steps = items.filter(item => item.section === 'step').length;
  const outputs = items.filter(item => item.section === 'deliverable').length;
  if (steps >= 2 && steps <= 6 && outputs >= 1 && outputs <= 3) return '';
  return `Review the preview before task action=propose. Use task action=file for 2–6 ordered steps (now ${steps}) and 1–3 deliverables (now ${outputs}). Use inferred:true for proposed details.`;
}

// Native notices have a 900-character budget. Leave room for both previews
// even when a long goal or adjustment reason comes first. The full card stays intact.
export function decisionText(rows, line, words, reason = '') {
  const lines = rows.map(line);
  const preview = rows.some(row => isPreview(row.section));
  const full = [reason, ...lines, preview && words.preview].filter(Boolean).join('\n');
  if (!preview || full.length <= 900) return full;
  const samples = ['step', 'deliverable'].map(section => rows.findIndex(row => row.section === section))
    .filter(index => index >= 0).map(index => lines[index]);
  const short = (text, limit) => text.length > limit ? text.slice(0, limit - 1) + '…' : text;
  const rest = [reason, ...lines.filter((_, index) => !isPreview(rows[index].section))].filter(Boolean).join('\n');
  return [short(rest, 390), ...samples.map(text => short(text, 176)), words.preview, words.more].filter(Boolean).join('\n');
}
