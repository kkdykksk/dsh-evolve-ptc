// The feature tree: which Deep PTC features the user turned on, and which of them take effect.
//
// Features open layer by layer. A feature that builds on another takes effect only while every
// feature above it is on; its own switch keeps its value, so turning the parent back on restores it.
//
//   conversationCards   conversation cards (ui_card)
//     questionCards     question cards (ask_user)
//       taskSystem      the Deep task cards and continuation
//         deepSleep     deep sleep mode
//     projectProposals  project card proposals in the chat
//     mobileCards       cards in DSH Go
//     noticeAnswers     answering a card from the desktop notice
//   projectCards        project rule and record cards (independent)
//   creativeMode        deep creative mode (each conversation still opts in on its own)
//     virtualDsh        the isolated virtual DSH
//   sounds              notice sounds
//     notifySound       the sound when a card waits (also needs conversationCards)
//     notifyDone        the sound when a task ends
//
// Every switch defaults to on. (`pluginLab`, an older setting, is not read: creative mode was always
// offered per conversation.) One switch was renamed: `taskBrief` (2.8.1 and earlier) is now `taskSystem`. A profile that turned
// the task brief off keeps it off until the user turns the task system on again.

export const FEATURE_TREE = Object.freeze({
  conversationCards: [],
  questionCards: ['conversationCards'],
  taskSystem: ['questionCards'],
  deepSleep: ['taskSystem'],
  projectProposals: ['conversationCards'],
  mobileCards: ['conversationCards'],
  noticeAnswers: ['conversationCards'],
  projectCards: [],
  creativeMode: [],
  virtualDsh: ['creativeMode'],
  deepGroup: [],
  sounds: [],
  notifySound: ['sounds', 'conversationCards'],
  notifyDone: ['sounds'],
});

export const FEATURES = Object.freeze(Object.keys(FEATURE_TREE));

/** Renamed switches: the old key still turns the new one off until the new one is written. */
const LEGACY = Object.freeze({ taskSystem: 'taskBrief' });

/**
 * Read the tree from settings.
 * @param read - `name → value | undefined`: the raw setting (undefined when the key is unknown).
 * @returns `{ own(name), effective(name), snapshot() }`.
 */
export function featureTree(read) {
  const own = name => {
    let value;
    try { value = read(name); } catch { value = undefined; }
    if (value === false) return false;
    const legacy = LEGACY[name];
    if (legacy !== undefined) {
      try { if (read(legacy) === false && value === undefined) return false; } catch { /* keep on */ }
    }
    return true;
  };
  const effective = (name, seen = new Set()) => {
    if (!(name in FEATURE_TREE) || seen.has(name)) return false;
    seen.add(name);
    return own(name) && FEATURE_TREE[name].every(parent => effective(parent, seen));
  };
  return {
    own,
    effective: name => effective(name),
    snapshot: () => Object.fromEntries(FEATURES.map(name => [name, effective(name)])),
  };
}

/** The tree over a Cordis config object (`config[name].get()`). */
export function configFeatures(config) {
  return featureTree(name => config?.[name]?.get?.());
}
