// The plugin's settings as the preset derivation reads them.
// Split from lib/index.mjs.
import { normalizePreferences } from '../tools/tool-policy.mjs';
import { normalizeToolOverrides } from '../tools/tool-overrides.mjs';
import { normalizeDisabledShellTools, normalizeDistribution } from '../preset/model.mjs';
import { configFeatures } from './features.mjs';

// Tool preferences are advice for the model, so a malformed list must not cost the preset.
function preferencesOf(ctx, config) {
  try {
    return normalizePreferences(config.toolPreferences.get());
  } catch (error) {
    ctx.logger.warn('Deep PTC: ignoring toolPreferences (%s)', error.message);
    return [];
  }
}

export function settingsOf(ctx, config) {
  // The rows a feature adds follow the feature tree (lib/core/features.mjs): a feature whose parent is
  // off adds nothing, so the preset and the profile-level layers always agree.
  const features = configFeatures(config);
  return {
    environment: config.environment.get(),
    wslDistribution: normalizeDistribution(config.wslDistribution.get()),
    shellExecutable: config.shellExecutable.get(),
    // The creative row follows the creativeMode feature; each conversation still opts in at runtime.
    pluginLab: config?.surface?.get?.() !== 'tui' && features.effective('creativeMode'),
    foregroundSeconds: config.foregroundSeconds.get(),
    toolCompatibility: config.toolCompatibility.get(),
    toolPreferences: preferencesOf(ctx, config),
    compactToolCatalog: config.compactToolCatalog.get(),
    disabledShellTools: normalizeDisabledShellTools(config.disabledShellTools.get()),
    toolOverrides: normalizeToolOverrides(config.toolOverrides?.get()),
    projectCards: features.effective('projectCards'),
    conversationCards: features.effective('conversationCards'),
    questionCards: features.effective('questionCards'),
    taskSystem: features.effective('taskSystem'),
  };
}
