// DSH's catalog belongs to the whole host. Never use the last open project's cwd for global discovery.
import { homedir } from 'node:os';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { probeCliOptions } from '../group/cli-options.mjs';
import { memberLabel } from '../group/group-state.mjs';

export const NATIVE_CHANNELS = ['codex', 'claude', 'antigravity', 'opencode'];
export const providerOf = member => 'deep-group-' + member;
export const channelOf = provider => NATIVE_CHANNELS.find(member => providerOf(member) === provider);
export const routeKey = ({ provider, model }) => JSON.stringify([provider, model]);
export const sameRoute = (a, b) => !!a && !!b && a.provider === b.provider && a.model === b.model;
export const nativeLabel = member => memberLabel(member) + ' CLI · Deep PTC';

export function nativeDirectory({ manager, enabled, probeOptions = probeCliOptions }) {
  const cache = new Map(),
    pending = new Map(),
    errors = new Map();
  const controller = new AbortController();
  const variants = new WeakMap();
  let generation = 0;
  function reset() {
    generation++;
    cache.clear();
    pending.clear();
    errors.clear();
  }
  async function inspect(member, signal, cwd, model) {
    if (!NATIVE_CHANNELS.includes(member) || !enabled()) throw new Error('Deep Group is disabled.');
    signal?.throwIfAborted();
    let cli = (await manager.loadClis(false, { signal })).find(row => row.id === member);
    if (!cli?.available || !cli.path) throw new Error(cli?.note || 'CLI unavailable / 未找到 CLI');
    // npm's Windows shims pass arguments through cmd.exe. Resolve the corresponding
    // package entry for known CLIs before putting model options on a command line.
    if (/\.cmd$/iu.test(cli.path) && ['codex', 'claude'].includes(member)) {
      const pkg = member === 'codex' ? '@openai/codex/bin/codex.js' : '@anthropic-ai/claude-code/cli.js';
      const entry = [join(dirname(cli.path), 'node_modules', pkg), join(dirname(cli.path), '..', pkg)].find(path =>
        existsSync(path)
      );
      if (entry) cli = { ...cli, path: entry, transport: 'node-script' };
    }
    if (/\.(cmd|bat)$/iu.test(cli.path))
      throw new Error('请选择原生可执行文件或 Node 入口。 / Select a native executable or a Node entry.');
    const catalog = await probeOptions(member, { cli, cwd, pathDirs: manager.getPathDirs(), signal, native: true, model });
    signal?.throwIfAborted();
    if (member === 'claude' && !catalog?.restricted)
      throw new Error('请升级支持 --restricted 的 Claude Code。 / Update Claude Code.');
    if (member === 'antigravity' && catalog?.source !== 'agy-acp')
      throw new Error('请检查 Antigravity 登录与 ACP 支持。 / Antigravity ACP unavailable.');
    if (member === 'opencode' && catalog?.source !== 'opencode-acp')
      throw new Error('请检查 OpenCode CLI 的登录和 ACP 支持。 / OpenCode ACP unavailable.');
    if (!catalog?.available || !catalog.models?.length || catalog.permissionBlocked) {
      throw new Error('无法读取可用模型，请检查登录与 CLI 策略。 / No available CLI models.');
    }
    return { cli, catalog };
  }
  async function listed(member) {
    if (controller.signal.aborted || !enabled()) return [];
    // DSH polls provider catalogs even with the panel closed. Keep the snapshot
    // until refresh/config change. exact() always probes again before dispatch.
    if (cache.has(member)) return cache.get(member);
    if (pending.has(member)) return pending.get(member);
    const epoch = generation;
    const promise = inspect(member, controller.signal, homedir())
      .then(({ catalog }) => {
        if (epoch !== generation || !enabled()) return [];
        const seen = new Set();
        const models = catalog.models.filter(row => {
          if (!row || typeof row.id !== 'string' || !row.id.trim() || /^-|[\r\n\0]/u.test(row.id) || seen.has(row.id))
            return false;
          seen.add(row.id);
          return true;
        });
        cache.set(member, models);
        errors.delete(member);
        return models;
      })
      .catch(error => {
        if (epoch === generation) {
          errors.set(member, String(error.message).split('\n')[0].slice(0, 180));
          cache.set(member, []);
        }
        return [];
      })
      .finally(() => {
        if (epoch === generation) pending.delete(member);
      });
    pending.set(member, promise);
    return promise;
  }
  const metadata = (member, row) => ({
    provider: providerOf(member),
    id: row.id,
    name: row.name || row.id,
    description: 'Deep PTC · 本机 CLI 执行 · Native CLI · ' + (row.description || memberLabel(member)),
    inputModalities: ['text'],
  });
  return {
    errors,
    reset,
    dispose() {
      controller.abort();
      reset();
    },
    list: async provider => {
      const member = channelOf(provider);
      return (await listed(member)).map(row => metadata(member, row));
    },
    async resolve(provider, model, signal) {
      const member = channelOf(provider);
      signal?.throwIfAborted();
      const row = (await listed(member)).find(row => row.id === model);
      signal?.throwIfAborted();
      if (!row) throw new Error('CLI model unavailable. / 当前 CLI 模型不可用，请刷新后重新选择。');
      // ACP only reports variants of the active model. Look up other models lazily,
      // once per cached row, without launching a process per model in listModels.
      let details = row;
      if (member === 'opencode' && row.effortsKnown === false) {
        if (!variants.has(row)) {
          variants.set(row, inspect(member, controller.signal, homedir(), model)
            .then(({ catalog }) => catalog.models.find(item => item.id === model))
            .catch(error => { variants.delete(row); throw error; }));
        }
        details = await variants.get(row);
        signal?.throwIfAborted();
        if (!details) throw new Error('OpenCode model unavailable. / 请刷新模型列表。');
      }
      const efforts = details.efforts ?? [];
      return {
        ...metadata(member, row),
        // This is the DSH-side request envelope, not a claim about the CLI's native thread size.
        context: { contextWindow: row.contextWindow ?? 131072 },
        ...(efforts.length
          ? {
              reasoning: {
                efforts,
                ...(efforts.some(e => e.id === details.defaultEffort) ? { defaultEffort: details.defaultEffort } : {}),
              },
            }
          : {}),
      };
    },
    async exact({ provider, model, reasoningEffort }, signal, cwd) {
      const member = channelOf(provider);
      const { cli, catalog } = await inspect(member, signal, cwd, model);
      const row = catalog.models.find(row => row.id === model);
      if (!row || !model || /^-|[\r\n\0]/u.test(model))
        throw new Error('所选模型在当前目录不可用，已停止，未改用其它模型。 / CLI route unavailable.');
      if (reasoningEffort && !row.efforts?.some(e => e.id === reasoningEffort))
        throw new Error('所选推理强度不可用。 / Invalid reasoning effort.');
      return { cli, catalog, member, model, effort: reasoningEffort || '' };
    },
  };
}
