import { acpRunner, withAcp } from './acp-client.mjs';
import { buildCliSystemPrompt } from './group-bridge.mjs';

const adapter = { member: 'opencode', label: 'OpenCode', args: ['acp'] };
const option = (session, id) => session?.configOptions?.find(row => row.id === id || row.category === id);
function choices(row) {
  return (row?.options ?? []).flatMap(o => o.options ?? [o])
    .filter(o => typeof o.value === 'string' && o.value && !/[\r\n\0]/u.test(o.value))
    .map(o => ({ id: o.value, name: o.name || o.value, description: o.description || '' }));
}

async function select(rpc, sessionId, session, key, value) {
  const row = option(session, key);
  if (!value || !choices(row).some(c => c.id === value))
    throw new Error('OpenCode 选项不可用 / Unavailable ' + key + ': ' + value);
  if (row.currentValue === value) return session;
  const next = await rpc('session/set_config_option', { sessionId, configId: row.id, value });
  if (option(next, key)?.currentValue !== value) throw new Error('OpenCode did not confirm ' + key + '.');
  return next;
}

// ACP exposes variants for the currently selected model only. An in-memory probe
// must never create empty conversations in the user's OpenCode session list.
export async function probeOpenCodeOptions({
  cli, cwd = process.cwd(), pathDirs = [], env = process.env, signal, spawn, timeoutMs = 15000, model,
} = {}) {
  const base = { member: 'opencode', fetchedAt: Date.now(), defaultEffort: '' };
  try {
    return await withAcp({ ...adapter, cli, cwd, pathDirs, spawn, signal, timeoutMs,
      env: { ...env, OPENCODE_DB: ':memory:' } }, async rpc => {
      let session = await rpc('session/new', { cwd, mcpServers: [] });
      const defaultModel = option(session, 'model')?.currentValue;
      const models = choices(option(session, 'model'));
      if (model && models.some(row => row.id === model))
        session = await select(rpc, session.sessionId, session, 'model', model);
      const current = option(session, 'model')?.currentValue;
      const effort = option(session, 'thought_level') ?? option(session, 'effort');
      const mode = option(session, 'mode');
      const permissions = choices(mode).filter(o => ['build', 'plan'].includes(o.id));
      if (!models.length || !permissions.length) throw new Error('OpenCode ACP did not report models and modes.');
      return {
        ...base, available: true, source: 'opencode-acp', defaultModel, permissions,
        defaultPermission: permissions.find(o => o.id === mode.currentValue)?.id ??
          permissions.find(o => o.id === 'plan')?.id ?? permissions[0].id,
        models: models.map(row => ({
          ...row, isDefault: row.id === defaultModel, effortsKnown: row.id === current,
          efforts: row.id === current ? choices(effort) : [],
          defaultEffort: row.id === current ? effort?.currentValue || '' : '',
        })),
      };
    });
  } catch (error) {
    return { ...base, available: false, source: 'unavailable', models: [], defaultModel: '',
      permissions: [], permissionBlocked: true, aborted: !!signal?.aborted, error: error.message };
  }
}

async function configure(rpc, id, session, settings) {
  // Changing agent can also change the model. Re-check the whole selection before sending.
  const mode = settings.permission || option(session, 'mode')?.currentValue;
  if (!['plan', 'build'].includes(mode)) throw new Error('Unsupported OpenCode mode.');
  const model = settings.model || option(session, 'model')?.currentValue;
  session = await select(rpc, id, session, 'mode', mode);
  session = await select(rpc, id, session, 'model', model);
  if (settings.effort) {
    const effort = option(session, 'thought_level') ?? option(session, 'effort');
    session = await select(rpc, id, session, effort?.id || 'effort', settings.effort);
  }
  if (option(session, 'mode')?.currentValue !== mode || option(session, 'model')?.currentValue !== model)
    throw new Error('OpenCode changed the selected model or mode.');
}

export function createOpenCodeRunner(options) {
  return acpRunner({ systemPrompt: buildCliSystemPrompt('opencode'), ...options }, {
    ...adapter, configure,
    canApprove: settings => settings.permission === 'build',
    approval: call => (call.title || call.rawInput || call.locations?.length) && ({
      kind: 'permissions',
      reason: [call.kind, call.title, JSON.stringify(call.rawInput), ...(call.locations ?? []).map(item => item.path)]
        .filter(Boolean).join('\n'),
    }),
    include: update => !update?._meta?.['opencode/child-session'],
    toolName: update => update.title,
  });
}
