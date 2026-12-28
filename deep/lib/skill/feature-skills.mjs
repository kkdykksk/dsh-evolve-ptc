// Feature ownership applies to visibility in the model's catalog. It does not
// force a skill body into every prompt or overwrite a saved user preference.
export const featureSkills = Object.freeze({
  'deep-ptc-cards': 'conversationCards',
  'deep-ptc-card-examples': 'conversationCards',
  'deep-ptc-question-cards': 'questionCards',
  'deep-ptc-task-cards': 'taskSystem',
  'deep-ptc-sleep': 'deepSleep',
  'deep-ptc-project-cards': 'projectCards',
  'deep-ptc-dsh-plugin-dev': 'creativeMode',
  'deep-ptc-virtual-dsh-testing': 'virtualDsh',
  'deep-ptc-group': 'deepGroup',
});

export const visibilityRuntime = { features: undefined };

export function managedSkill(name, features = visibilityRuntime.features) {
  if (!features || !Object.hasOwn(featureSkills, name)) return undefined;
  const feature = featureSkills[name];
  return { feature, locked: true, hidden: !features.effective(feature) };
}

export function hiddenSkills(preferences, features = visibilityRuntime.features) {
  if (!features) return preferences;
  const hidden = new Set(preferences);
  for (const name of Object.keys(featureSkills)) {
    if (managedSkill(name, features).hidden) hidden.add(name);
    else hidden.delete(name);
  }
  return [...hidden];
}
