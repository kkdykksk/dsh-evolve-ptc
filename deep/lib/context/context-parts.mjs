// Deep PTC's runtime state parts: the task card, the project cards, mode state and reminders.
//
// Each part registers like a DSH runtime context, so a conversation the context modules do not
// manage (a subagent, another mode, a host without atomic session batches) still reads it in the
// host's runtime-context snapshot. In a managed conversation the part stays out of that snapshot:
// the host would re-send the whole snapshot whenever any part changed. lib/context-modules.mjs
// delivers the parts instead, as one current record plus change notes.

const parts = new Map();
const managed = new WeakSet();

/** Whether the context modules delivered this session's parts on its latest request. */
export const isManaged = session => session !== null && typeof session === 'object' && managed.has(session);

export function setManaged(session, on) {
  if (session === null || typeof session !== 'object') return;
  if (on) managed.add(session);
  else managed.delete(session);
}

/**
 * Register one part. `spec` is a systemPrompt.context registration plus `title`, the heading the
 * model reads. Returns a disposer that removes both registrations.
 */
export function registerPart(ctx, spec) {
  const { title, text, ...context } = spec;
  const entry = { name: spec.name, order: spec.order, title: title ?? spec.name, text };
  const off = ctx.systemPrompt.context({ ...context, text: input => isManaged(input?.agent?.session) ? '' : text(input) });
  let rows = parts.get(entry.name);
  if (!rows) parts.set(entry.name, rows = new Set());
  rows.add(entry);
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    rows.delete(entry);
    if (!rows.size && parts.get(entry.name) === rows) parts.delete(entry.name);
    off?.();
  };
  ctx.effect?.(() => dispose);
  return dispose;
}

/** The part titles, by name, for change notes. */
export function partTitle(name) {
  for (const entry of parts.get(name) ?? []) return entry.title;
  return name;
}

/**
 * The parts' current text for one request, in registration order. A part registered in several
 * scopes contributes its first non-empty text; a failing provider contributes nothing.
 * @returns `[{ name, title, text }]` without empty parts.
 */
export function liveParts(input, warn) {
  const rows = [];
  for (const [name, entries] of parts) {
    let text = '', first;
    for (const entry of entries) {
      first ??= entry;
      try { text = entry.text(input) || ''; } catch (error) { warn?.(name, error); text = ''; }
      if (text) { first = entry; break; }
    }
    if (text) rows.push({ name, title: first.title, order: first.order, text });
  }
  return rows.sort((left, right) => left.order - right.order || (left.name < right.name ? -1 : left.name > right.name ? 1 : 0))
    .map(({ name, title, text }) => ({ name, title, text }));
}
