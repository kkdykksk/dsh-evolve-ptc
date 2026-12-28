// Render the `tools:sdk` prompt section through the mounted PTC registry itself.
//
// The host decides how a definition becomes SDK text, and that changes between releases (DSH 0.4.0
// drops the per-call sandbox escalation fields when the runtime confines programs). Rebuilding that
// text from the definitions fails silently as soon as the two disagree, so ask the registry for it.
const roots = new WeakMap();

/** Keep a mounted registry reachable from its program entry; returns the disposer. */
export function rememberSdk(root) {
  const entry = root.get('run_code');
  roots.set(entry, root);
  return () => roots.delete(entry);
}

/**
 * The SDK renderer of the registry behind `scope`'s program entry.
 * @returns `(definitions, toolStep) => text`, or undefined when that registry is unknown (for example
 *   mounted by an earlier plugin version that is still open) or has no renderer of its own.
 */
export function sdkRendererOf(tools, scope) {
  for (let entry = tools.get?.('run_code', scope); entry; entry = entry.origin) {
    const root = roots.get(entry);
    if (root === undefined) continue;
    if (typeof root.renderSdk !== 'function') return undefined;
    // renderSdk reads its definitions only through bindings(); the view narrows them and nothing else.
    return (definitions, toolStep) => Object.create(root, { bindings: { value: () => definitions } }).renderSdk(toolStep);
  }
  return undefined;
}
