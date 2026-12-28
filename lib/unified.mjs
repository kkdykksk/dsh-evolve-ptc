// One profile owns settings, the web surface, and the single evolve-ptc registration.
import z from '@deepseek-ai/schemastery';
import { engineFields, installLayers } from '../deep/lib/index.mjs';
import { assertRcHost } from '../deep/lib/core/rc-version.mjs';
import { configFeatures } from '../deep/lib/core/features.mjs';
import { settingsOf } from '../deep/lib/core/settings.mjs';
import { buildPreset } from '../deep/lib/preset/preset-build.mjs';
import { classifyDiagnosis, touchesExecution } from '../deep/lib/preset/preset-health.mjs';
import { installPresetCompat } from '../deep/lib/preset/preset-compat.mjs';
import { evolveFields, applyProfile } from './index.mjs';
import { createResolver } from './resolve.mjs';
import { normalizeConfig } from './config.mjs';
import { derivePreset, PRESET_ID, definitionSignature } from './derive.mjs';
import { composeUnified } from './compose-unified.mjs';
import { resolveEnvironment } from './environment.mjs';

export { name, inject, status } from './index.mjs';
export const Config = z.object({ ...evolveFields(z), ...engineFields });

// Keep live Cordis getters intact. The four shared settings use Evolve's
// normalized values, including its existing config.json override precedence.
function binding(raw, key) {
  return { get() {
    const item = raw?.[key];
    return typeof item?.get === 'function' ? item.get() : item;
  } };
}
export function createEngine(ctx, raw = {}) {
  const health = { safeMode: false, reason: '', keepsExecution: false };
  const config = Object.fromEntries(Object.keys(engineFields).map(key => [key, binding(raw, key)]));
  const features = configFeatures(config);
  const resolver = createResolver(ctx);
  let lastInput;
  const note = message => ctx.logger.warn('[evolve-ptc] %s', message);

  function mount() {
    installLayers(ctx, config, { health });
    const compat = installPresetCompat(ctx, () => ({
      enabled: config.presetCompat.get() !== false,
      nativeIds: [PRESET_ID],
      fallback: config.presetFallback.get() || 'ptc',
      support: config.presetSupport.get() ?? {},
    }));
    ctx.effect(() => () => compat.dispose(), 'Evolve PTC preset compatibility');
  }
  function diagnose(broken) {
    const { failed } = classifyDiagnosis(broken);
    if (health.safeMode || !failed.length) return false;
    health.safeMode = true;
    health.keepsExecution = !failed.some(touchesExecution);
    health.reason = failed.join(' / ');
    note('Safe mode activated. ' + health.reason);
    return true;
  }
  async function derive(options = normalizeConfig(raw)) {
    // Use the installed registry, declaration or last valid local snapshot.
    // The engine also understands upstream-specific loaders and a bundled
    // fallback, so a first offline launch does not require a prior snapshot.
    let base;
    try { base = await derivePreset(ctx, options, ctx.logger); }
    catch (error) { note(error.message); }
    const merged = { ...config };
    for (const key of ['environment', 'shellExecutable', 'wslDistribution', 'foregroundSeconds']) {
      let value = options[key];
      if (key === 'environment') {
        try { resolveEnvironment(value); } catch { value = 'auto'; }
      }
      merged[key] = { get: () => value };
    }
    const input = definitionSignature({
      options, features: settingsOf(ctx, merged), official: base?.official,
      creative: base?.cordisRows ? [...base.cordisRows] : null,
    });
    if (lastInput !== input) {
      Object.assign(health, { safeMode: false, reason: '', keepsExecution: false });
      lastInput = input;
    }
    const upstream = { preset: base?.official, source: base?.source, degraded: Boolean(base?.degraded) };
    const native = await buildPreset(ctx, merged, health, upstream);
    const definition = composeUnified(native, options, {
      ctx, resolver, note, cordisRows: base?.cordisRows, safeMode: health.safeMode,
    });
    return { definition, source: upstream.source, warnings: [], degraded: health.safeMode || upstream.degraded };
  }
  const terminal = config.surface.get() === 'tui';
  function inspect() {
    return {
      mode: 'unified', presetId: PRESET_ID, surface: terminal ? 'tui' : 'desktop',
      safeMode: health.safeMode, features: features.snapshot(),
      autoKeepSkills: config.autoKeepSkills.get() === true, nativeText: config.nativeText.get() === true,
    };
  }
  return { mount, derive, diagnose, inspect, terminal };
}

export async function apply(ctx, config) {
  assertRcHost();
  const engine = createEngine(ctx, config);
  engine.mount();
  await applyProfile(ctx, config, engine);
}
