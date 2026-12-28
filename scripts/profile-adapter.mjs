// Adapt the profile integration seam only. Native registrations, tools, routes,
// execution probes, installed preset parsing and safe-mode behavior stay in the engine.
export function profileAdapter(path, source) {
  if (path === 'lib/index.mjs') {
    return source
      .replace('export const Config = z.object({', 'export const engineFields = {')
      .replace(/\n}\);\n\n\/\/ Nothing in apply/, '\n};\nexport const Config = z.object(engineFields);\n\n// Nothing in apply')
      .replace('function installLayers(ctx, config) {', 'function installLayers(ctx, config, owner) {')
      .replace('const health = { safeMode:', 'const health = owner?.health ?? { safeMode:')
      .replace('  publishPreset(ctx, config, health);', '  if (!owner) publishPreset(ctx, config, health);');
  }
  if (path === 'lib/preset/preset-build.mjs') {
    return source
      .replace('function buildPreset(ctx, config, health) {', 'function buildPreset(ctx, config, health, input = {}) {')
      .replace('const official = await loadCurrentPreset(ctx.agentPresets);',
        'const official = input.preset ? input : await loadCurrentPreset(ctx.agentPresets);')
      .replace('    return preset;', "    input.source = source;\n    if (source === 'bundled snapshot') input.degraded = true;\n    return preset;")
      .replace('    return deriveDeepPtc(fallbackPreset()', "    input.source = 'bundled snapshot';\n    input.degraded = true;\n    return deriveDeepPtc(fallbackPreset()");
  }
  return source;
}
