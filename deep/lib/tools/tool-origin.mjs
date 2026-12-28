// Shared identity for official definitions, independent of policy and session state.
const officialDefinitions = new WeakMap();

export function markOfficialTool(definition, provider = 'official PTC') {
  officialDefinitions.set(definition, provider);
  return definition;
}
export function isOfficialTool(definition) { return officialDefinitions.has(definition); }
export function officialToolSource(definition) { return officialDefinitions.get(definition); }
