import { userIsElsewhere } from './subagent-direct.mjs';

// Only the host knows the effective mode (including a session override). The RC treats
// an equal or narrower request as a no-op. Never grant, rewrite or replay a call here.
export function sandboxDenial(ctx, exec) {
  const { sandbox_permissions: mode, justification } = exec.arguments ?? {};
  // Other plugins may accept a justification unrelated to sandbox access.
  if (mode === undefined) return;
  const session = exec.agent?.session;
  if (!userIsElsewhere(session)) return;
  const hint = `${exec.name}: omit sandbox_permissions and justification for normal calls (including outer run_code). If wider access is necessary, ask the parent with ask_user to handle that step. Do not repeat the same request.`;
  if (mode !== 'workspace-write' && mode !== 'danger-full-access') return hint;
  if (typeof justification !== 'string' || !justification.trim()) return hint;
  let current;
  try { current = ctx.get?.('sandboxPolicy')?.resolve({ session })?.mode; } catch { /* unknown authority */ }
  if (current === mode || current === 'danger-full-access') return;
  return hint;
}

// Keep one stable definition per view, as ToolStep checks identity at dispatch. Preserve
// the registry's live getters and origin chain for SDK discovery and execution-host wrappers.
export function delegatedRegistry(Registry) {
  return class extends Registry {
    #delegated;
    get(name, scope) {
      const entry = super.get(name, scope);
      if (!entry || name !== 'run_code' || !userIsElsewhere(scope?.session)) return entry;
      if (!this.#delegated) {
        const descriptors = Object.getOwnPropertyDescriptors(entry);
        descriptors.origin = { value: entry, enumerable: true };
        descriptors.parameters = { enumerable: true, get() {
          const schema = entry.parameters;
          if (!schema?.properties?.sandbox_permissions && !schema?.properties?.justification) return schema;
          const { sandbox_permissions, justification, ...properties } = schema.properties;
          return { ...schema, properties };
        } };
        this.#delegated = Object.create(Object.getPrototypeOf(entry), descriptors);
      }
      return this.#delegated;
    }
    getAll(scope) {
      return super.getAll(scope).map(entry => this.get(entry.name, scope));
    }
  };
}
