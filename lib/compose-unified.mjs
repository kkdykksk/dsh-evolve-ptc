// Compose from Deep's already-derived rows. Running the standalone shell derivation again
// would replace the session shell, the card shell and the job/approval wrappers.
import { runtimeConfig } from './config.mjs';
import { applyCreationAdditions, PRESET_ID, PRESET_ORDER, RUNTIME_ROW_ID } from './derive.mjs';
import { buildContract, CREATIVE_LINE } from './persona.mjs';
import { createResolver } from './resolve.mjs';

const ROOT = 'dsh-evolve-ptc/';
const DEEP = ROOT + 'deep/';
const ASK = ROOT + 'ask-tool';

function indexRows(plugins) {
  const rows = [];
  const active = [];
  const walk = (list, enabled) => {
    for (const row of list) {
      const live = enabled && row.disabled !== true;
      rows.push(row);
      if (row.group === true && Array.isArray(row.config)) walk(row.config, live);
      else if (live) active.push(row);
    }
  };
  walk(plugins, true);
  return { rows, active };
}

// Report only known, enabled rows from the last successfully registered
// generation. Never serialize third-party row names, model routes or config.
export function publishedCapabilities(definition) {
  if (!definition) return null;
  const { active } = indexRows(definition.plugins);
  const names = new Set(active.map(row => row.name));
  return {
    questions: names.has(DEEP + 'question-tool') ? 'ask_user' : names.has(ASK) ? 'ask_user_question' : null,
    tasks: names.has(DEEP + 'task-tool') ? 'task' : null,
    checklist: names.has(ROOT + 'task-tool'),
    workflow: names.has(ROOT + 'runtime'),
    skills: names.has(DEEP + 'skill-manager'),
    workspace: names.has(DEEP + 'project-tool'),
    creative: names.has(DEEP + 'creative-tool'),
  };
}

function extendCreation(plugins, config, options, rows, blocked) {
  // Let the same creation resolver as standalone choose available host modules and
  // merge skill directories. A Deep skill manager already owns the loader.
  const originals = rows.filter(row => !row.group);
  const candidates = structuredClone(originals);
  const source = new Map(candidates.map((candidate, index) => [candidate, originals[index]]));
  if (rows.some(row => row.name === DEEP + 'skill-manager') && !rows.some(row => row.id === 'tool-skill')) {
    candidates.push({ id: 'tool-skill', disabled: true });
  }
  applyCreationAdditions(candidates, config, {
    ctx: options.ctx,
    resolver: options.resolver ?? createResolver(options.ctx),
    cordisRows: options.cordisRows,
    note: options.note ?? (() => {}),
  });
  for (const candidate of candidates) {
    if (blocked.has(candidate.id)) continue;
    const current = source.get(candidate);
    if (current) {
      if (candidate.id === 'skill-filesystem') current.config = candidate.config;
      if (candidate.id === 'tool-plugin-manager' || candidate.id === 'tool-plugin-market') {
        current.disabled = candidate.disabled;
      }
    } else if (candidate.name && !rows.some(row => row.id === candidate.id || row.name === candidate.name)) {
      plugins.push(candidate);
      rows.push(candidate);
    }
  }
}

/**
 * @param deepPreset A generated Deep definition whose package imports already point at ./deep.
 * @param config Normalized Evolve defaults and overrides for the same generation.
 * @param options The current safe mode and optional host creation resolver.
 */
export function composeUnified(deepPreset, config, options = {}) {
  if (!Array.isArray(deepPreset?.plugins) || !deepPreset.plugins.length) throw new Error('Missing Deep preset rows');
  const preset = structuredClone(deepPreset);
  preset.id = PRESET_ID;
  preset.name = 'Evolve PTC';
  preset.order = PRESET_ORDER;
  if (typeof preset.description === 'string') preset.description = preset.description.replace(/^Deep PTC\b/, preset.name);
  if (options.safeMode) return preset;

  const { plugins } = preset;
  const { rows, active } = indexRows(plugins);
  const find = key => active.find(row => row.name === DEEP + key);
  const overrides = find('tool-overrides')?.config?.overrides ?? [];
  const blocked = new Set(overrides.map(entry => entry.row).filter(Boolean));
  const hidden = new Set(overrides.map(entry => entry.tool));
  const questions = Boolean(find('question-tool')) && !hidden.has('ask_user');
  const tasks = Boolean(find('task-tool')) && !hidden.has('task');
  const creation = config.creationMode && !config.strictSurface;
  if (creation) extendCreation(plugins, config, options, rows, blocked);

  const ids = new Set(rows.map(row => row.id));
  function append(preferred, name, settings) {
    if (blocked.has(preferred) || rows.some(row => row.name === name)) return;
    let id = preferred;
    for (let i = 2; ids.has(id); i++) id = preferred + '-' + i;
    ids.add(id);
    plugins.push({ id, name, config: settings });
  }

  // Question cards own the interactive path. When disabled, replace the active wrapper
  // in place so the original Evolve timed question and late-answer mapping own the API.
  const isAsk = row => row.name === DEEP + 'ask-user' || row.name === '@deepseek-ai/dsh-tool-ask-user' || row.name === ASK;
  const wrappers = active.filter(isAsk);
  const askDisabled = hidden.has('ask_user_question') || blocked.has('tool-ask-user')
    || blocked.has('evolve-ask') || (wrappers.length === 0 && rows.some(isAsk));
  const askConfig = { askTimeoutSeconds: config.askTimeoutSeconds };
  for (const [index, row] of wrappers.entries()) {
    if (questions || askDisabled || index > 0) row.disabled = true;
    else {
      row.name = ASK;
      row.config = askConfig;
    }
  }
  if (!questions && !askDisabled && !wrappers.length) append('evolve-ask', ASK, askConfig);

  // Approval jobs and the native reachability checks stay installed even if Evolve's
  // additional guard/deadline layer is disabled. Native defaults apply in that case.
  const guard = find('guard');
  if (guard && config.waitGuards) guard.config = {
    ...guard.config,
    maxPauseSeconds: config.maxPauseSeconds,
    maxQuestionSeconds: config.askTimeoutSeconds,
    maxPollsPerProgram: config.maxPollsPerProgram,
  };
  const persona = active.find(row => row.id === 'persona' || row.name === '@deepseek-ai/dsh-persona');
  // The timed host prompt being disabled is intentional when the card route owns questions.
  const workflow = { unified: true, questions, tasks, askDisabled: !questions && askDisabled };
  if (persona) {
    const contract = buildContract(config.waitGuards ? config : { ...config, maxPauseSeconds: 5 }, workflow);
    const prefix = [persona.config?.prefix, contract, creation && CREATIVE_LINE].filter(Boolean).join('\n\n');
    persona.config = { ...persona.config, prefix };
  }

  append('evolve-task', ROOT + 'task-tool', { companion: tasks });
  append('evolve-sleep', ROOT + 'sleep-tool', {});
  const env = find('environment')?.config;
  append(RUNTIME_ROW_ID, ROOT + 'runtime', {
    ...runtimeConfig(config),
    contractFallback: !persona,
    workflow,
    resolvedEnvironment: env?.environment ?? 'official',
    executionApplied: Boolean(env),
    askTool: questions ? 'ask_user' : askDisabled ? null : 'ask_user_question',
    taskTool: 'evolve_task',
    sleepTool: 'evolve_sleep',
  });
  return preset;
}
