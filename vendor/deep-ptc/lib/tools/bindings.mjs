// Tool lookups on ctx.tools describe model entries. PtcToolRegistry.bindings() describes
// programs' tools and pins their identities for a ToolStep. Never enumerate host private fields.
const roots = new WeakMap();

export function rememberRoot(root) {
  const entry = root.get('run_code');
  roots.set(entry, root);
  return () => roots.delete(entry);
}

function registeredRoot(tools, scope) {
  for (let entry = tools.get?.('run_code', scope); entry; entry = entry.origin) {
    const root = roots.get(entry);
    if (root) return root;
  }
}

export function bindingsOf(tools, scope, step) {
  const root = registeredRoot(tools, scope);
  if (root) return root.bindings(scope, step);
  return tools.getAll?.(scope) ?? [];
}

export function bindingOf(tools, name, scope, step) {
  const root = registeredRoot(tools, scope);
  return root ? root.bindings(scope, step).find(def => def.name === name) : tools.get?.(name, scope);
}

export function bindingView(tools) {
  return { definitions: (scope, step) => bindingsOf(tools, scope, step),
    get: (name, scope, step) => bindingOf(tools, name, scope, step) };
}

// Dispatch a button or a deferred approval outside a model step through the host guards.
export function executeBindings(ctx, { agent, signal, calls }, { ToolExecutionPipeline, executeToolBatch }) {
  const pipeline = new ToolExecutionPipeline(ctx, { get: (name, scope) => bindingOf(ctx.tools, name, scope) });
  return executeToolBatch({ agent, signal, calls, maxParallelToolCalls: 1 }, pipeline);
}
