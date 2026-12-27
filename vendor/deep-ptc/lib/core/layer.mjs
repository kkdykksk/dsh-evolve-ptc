// What every profile-level layer (cards, task brief, project cards, deep sleep, interventions, skill
// card, tool state, activity, virtual DSH, creative mode) does the same way.
//
//   startLayer        start the layer as its own plugin once its services exist; a failure logs and
//                     turns off only this layer, never the preset or the Host boot (#18).
//   registerProjection  register a session projection (optionally retrying a transient refusal, 2.6.8)
//                     and dispose it with the layer.
//   bindRuntime       point a runtime bridge (`*Runtime`) at this install; on dispose reset it only
//                     while it still holds this install's values, so a reloaded layer keeps its own.
//   sessionRecords    the host's plugin-record writer, loaded by the name the session module exports.
//
// A file of its own: after a live update, modules of the previous version may still be in memory
// (scripts/check-live-update.mjs), so new names never join an existing file.
import { importHost } from './host.mjs';

/**
 * @param plugin - `{ name, inject, apply }`, as for ctx.plugin.
 * @param failure - the warning when the layer cannot start, with one `%s` for the reason.
 * @returns a promise that settles once the layer started or was turned off; it never rejects.
 */
export function startLayer(ctx, plugin, failure) {
  return ctx.plugin(asEffect(plugin)).await().catch(error => ctx.logger.warn(failure, error.message));
}

// The host takes what apply returns (or resolves to) as an effect: nothing, or a dispose function. Any
// other value is an "Invalid effect": the layer is marked failed and unloaded right after it installed,
// which in 2.8.5 cleared Deep Group's manager (no CLI was ever detected). Keep only a dispose function.
const effectOf = value => (typeof value === 'function' ? value : undefined);
function asEffect(plugin) {
  const apply = plugin.apply;
  if (typeof apply !== 'function') return plugin;
  return { ...plugin, apply(...args) {
    const result = apply.apply(this, args);
    return result !== null && typeof result?.then === 'function' ? result.then(effectOf) : effectOf(result);
  } };
}

/**
 * @param options - `attempts` (default 1) and `backoffMs` (the wait grows by this much per attempt),
 *   `onRetry(error, attempt, attempts, waitMs)` before each wait, and `dispose: false` when the caller
 *   disposes the projection itself.
 */
export async function registerProjection(ctx, definition, { attempts = 1, backoffMs = 0, onRetry, dispose = true } = {}) {
  let last;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const projection = await ctx.sessionProjections.register(definition);
      if (dispose) ctx.effect(() => () => projection.dispose());
      return projection;
    } catch (error) {
      last = error;
      if (attempt === attempts) break;
      const wait = backoffMs * attempt;
      onRetry?.(error, attempt, attempts, wait);
      await new Promise(resolve => setTimeout(resolve, wait));
    }
  }
  throw last;
}

/**
 * Assign `values` to `bridge`; when the layer is disposed, assign `idle` (by default every key back to
 * undefined), but only if the bridge's first key still holds this install's value.
 */
export function bindRuntime(ctx, bridge, values, idle = Object.fromEntries(Object.keys(values).map(key => [key, undefined]))) {
  Object.assign(bridge, values);
  const [key, mine] = Object.entries(values)[0];
  ctx.effect(() => () => { if (bridge[key] === mine) Object.assign(bridge, idle); });
}

/** The session module's plugin-record writer; layers take it as a parameter so tests can inject one. */
export async function sessionRecords() {
  const { appendPluginRecord } = await importHost('@deepseek-ai/dsh-session-store');
  if (typeof appendPluginRecord !== 'function') throw new Error('the installed session module has no appendPluginRecord');
  return appendPluginRecord;
}
