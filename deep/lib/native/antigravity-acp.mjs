// Native Antigravity uses the sandboxed ACP entry. Legacy agy --print remains separate.
import { acpRunner } from '../group/acp-client.mjs';

async function configure(rpc, nativeSessionId, session, settings) {
  let options = session.configOptions ?? [];
  const option = category => options.find(row => row.id === category || row.category === category);
  const set = async (row, value) => {
    if (!row || row.currentValue === value) return;
    const result = await rpc('session/set_config_option', { sessionId: nativeSessionId, configId: row.id, value });
    options = result?.configOptions ?? [];
    if (!options.some(o => o.id === row.id && o.currentValue === value))
      throw new Error('Antigravity did not confirm ' + row.id + '.');
  };
  const model = option('model');
  if (model) {
    await set(model, settings.model);
    const effort = option('thought_level') ?? option('effort') ?? option('reasoning');
    if (settings.effort && !effort) throw new Error('Antigravity reasoning selection unavailable.');
    if (settings.effort) await set(effort, settings.effort);
  } else {
    const modelId = settings.model + (settings.effort ? '-' + settings.effort : '');
    if (!session.models?.availableModels?.some(m => m.modelId === modelId))
      throw new Error('Antigravity model unavailable.');
    await rpc('session/set_model', { sessionId: nativeSessionId, modelId });
  }
  const mode = option('mode');
  if (mode) await set(mode, settings.permission);
  else if (session.modes?.availableModes?.some(m => m.id === settings.permission))
    await rpc('session/set_mode', { sessionId: nativeSessionId, modeId: settings.permission });
  else throw new Error('Antigravity mode unavailable.');
}

export function createAcpRunner(options) {
  return acpRunner(options, {
    member: 'antigravity',
    label: 'Antigravity',
    args: ['acp', '--sandbox', '--include-default-customizations=false'],
    prompt: (text, { systemPrompt }) => systemPrompt + '\n' + text,
    configure,
    canApprove: settings => settings.permission === 'auto',
    approval: call => ({ title: call.title, kind: call.kind, input: call.rawInput }),
  });
}
