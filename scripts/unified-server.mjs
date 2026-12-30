// Generate the shared server for both distributions, leaving the vendor snapshot untouched.
export function adaptServer(path, text) {
  const file = path.replaceAll('\\', '/');
  if (!/^lib\/.+\.(mjs|json)$/.test(file)) return text;

  // A bare literal can identify a preset. Prefixed names instead identify
  // events, storage, protocol URLs, prompt sections, skills or commands.
  // Review each new bare literal when refreshing the vendor lock.
  const presets = {
    'lib/core/session-preset.mjs': 1,
    'lib/native/collaboration.mjs': 2,
    'lib/preset/freshness.mjs': 1,
    'lib/preset/model.mjs': 1,
    'lib/preset/preset-compat.mjs': 4,
    'lib/preset/preset-watch.mjs': 2,
    'lib/preset/preset.json': 1,
    'lib/project/project-polish.mjs': 1,
    'lib/skill/skill-card.mjs': 2,
  };
  const literal = /(['"\x60])deep-ptc\1/g;
  // The ACP handshake advertises its protocol client, not a DSH preset.
  const protocol = file === 'lib/group/acp-client.mjs';
  const expected = protocol ? 1 : presets[file] ?? 0;
  if ((text.match(literal) ?? []).length !== expected) {
    throw new Error('Review preset identity references in ' + file);
  }
  let source = protocol ? text : text.replace(literal, '$1evolve-ptc$1');
  const replace = (from, to) => {
    if (!source.includes(from)) throw new Error('Upstream changed in ' + file + ' at ' + from);
    source = source.replaceAll(from, to);
  };

  switch (file) {
    case 'lib/native/model-state.mjs':
      // Only change the initial policy. Recorded session grants replay unchanged.
      replace('concurrency: 2', 'concurrency: 4');
      break;
    case 'lib/core/rc-version.mjs':
      replace('Deep PTC 2.9 requires a DSH RC', 'Evolve PTC requires a DSH RC');
      break;
    case 'lib/index.mjs':
      replace("'deep-ptc-settings'", "'evolve-ptc-settings'");
      break;
    case 'lib/preset/model.mjs':
      replace("name: 'Deep PTC'", "name: 'Evolve PTC'");
      replace("'dsh-deep-ptc-mode/", "'dsh-evolve-ptc/deep/");
      break;
    case 'lib/preset/preset.json':
      replace('"name": "Deep PTC"', '"name": "Evolve PTC"');
      replace('working in Deep PTC mode', 'working in Evolve PTC mode');
      break;
    case 'lib/preset/preset-health.mjs':
      replace('dsh-deep-ptc-mode\\/', 'dsh-evolve-ptc\\/deep\\/');
      break;
    case 'lib/tools/official-names.mjs':
      replace("const OWN_PACKAGE = 'dsh-deep-ptc-mode'", "const OWN_PACKAGE = 'dsh-evolve-ptc'");
      break;
    case 'lib/creative/virtual-api.mjs':
      replace('preset deep-ptc for a Deep PTC conversation', 'preset evolve-ptc for an Evolve PTC conversation');
      break;
    case 'lib/creative/virtual-dsh.mjs':
      replace('e.g. deep-ptc (default:', 'e.g. evolve-ptc (default:');
      break;
    case 'lib/context/progress.mjs':
      replace('Deep PTC is the agent mode', 'Evolve PTC is the agent mode');
      break;
    case 'lib/group/group-bridge.mjs':
      replace('(Deep PTC mode)', '(Evolve PTC mode)');
      break;
    case 'lib/native/collaboration.mjs':
      replace('Use the Deep PTC preset for managed work.', 'Use the Evolve PTC preset for managed work.');
      break;
  }

  // Tell users which mode to select if a session-scoped action is refused.
  return source.replaceAll('Deep PTC session', 'Evolve PTC session')
    .replaceAll('深度 PTC 会话', '进化 PTC 会话');
}
