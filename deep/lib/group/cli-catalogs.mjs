// Pure conversion from native CLI responses to the Deep Group picker format.
const EFFORT_ORDER = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'ultra', 'max', 'persistent'];

const EFFORT_LABELS = {
  none: 'None',
  minimal: 'Minimal',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  xhigh: 'XHigh',
  ultra: 'Ultra',
  max: 'Max',
  persistent: 'Persistent',
};

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
/** Canonical human label for a reasoning effort level id. */
function formatEffortLabel(effortId, fallbackName = '') {
  const cleanName = typeof fallbackName === 'string' ? fallbackName.trim() : '';
  if (cleanName && cleanName.toLowerCase() !== String(effortId ?? '').toLowerCase()) return cleanName;
  const key = String(effortId ?? '').trim().toLowerCase();
  if (EFFORT_LABELS[key]) return EFFORT_LABELS[key];
  if (!key) return '';
  return key.split(/[-_]+/u).map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
}

function sortEfforts(efforts) {
  return [...efforts].sort((a, b) => {
    const ia = EFFORT_ORDER.indexOf(a.id);
    const ib = EFFORT_ORDER.indexOf(b.id);
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    return a.id.localeCompare(b.id);
  });
}

export function parseCodexCatalog({ modelsData = [], configData, requirementsData, helpText = '' } = {}) {
  const rows = Array.isArray(modelsData) ? modelsData : [];
  const visible = rows.some(row => row && row.hidden !== true) ? rows.filter(row => row && row.hidden !== true) : rows;
  const models = [];
  const seen = new Set();

  for (const row of visible) {
    if (!isRecord(row)) continue;
    const id = String(row.model || row.id || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const name = String(row.displayName || row.name || row.id || id).trim();
    const description = String(row.description || '').trim();
    const rawEfforts = Array.isArray(row.supportedReasoningEfforts) ? row.supportedReasoningEfforts : [];
    const efforts = [];
    const seenEff = new Set();
    for (const entry of rawEfforts) {
      const eid = String(typeof entry === 'string' ? entry : entry?.reasoningEffort ?? entry?.id ?? '').trim();
      if (!eid || seenEff.has(eid)) continue;
      seenEff.add(eid);
      efforts.push({
        id: eid,
        name: formatEffortLabel(eid),
        description: isRecord(entry) && typeof entry.description === 'string' ? entry.description.trim() : '',
      });
    }
    const defaultEffort = String(row.defaultReasoningEffort || efforts[0]?.id || '').trim();
    models.push({
      id,
      name,
      description,
      isDefault: row.isDefault === true,
      ...(Number.isSafeInteger(row.contextWindow) && row.contextWindow > 0 ? {contextWindow:row.contextWindow} : {}),
      defaultEffort: efforts.some(item => item.id === defaultEffort) ? defaultEffort : (efforts[0]?.id ?? ''),
      efforts,
    });
  }

  const cfg = isRecord(configData?.config) ? configData.config : isRecord(configData) ? configData : {};
  const cfgModel = typeof cfg.model === 'string' ? cfg.model.trim() : '';
  const cfgEffort = typeof cfg.model_reasoning_effort === 'string' ? cfg.model_reasoning_effort.trim() : '';

  const defaultModel = (cfgModel && models.some(m => m.id === cfgModel))
    ? cfgModel
    : (models.find(m => m.isDefault)?.id ?? models[0]?.id ?? '');
  const activeModel = models.find(m => m.id === defaultModel);
  const defaultEffort = activeModel
    ? ((cfgEffort && activeModel.efforts.some(e => e.id === cfgEffort)) ? cfgEffort : activeModel.defaultEffort)
    : cfgEffort;

  if (activeModel) activeModel.defaultEffort = defaultEffort;

  const hasHelp = typeof helpText === 'string' && helpText.trim().length > 0;
  const hasApproveForMe = !hasHelp || /--approve-for-me\b/u.test(helpText) || /\bapp-server\b/u.test(helpText);
  const hasSandbox = !hasHelp || /--sandbox\b/u.test(helpText);
  const hasAskForApproval = !hasHelp || /--ask-for-approval\b/u.test(helpText) || /\bapp-server\b/u.test(helpText);
  const hasBypass = hasHelp && /--dangerously-bypass-approvals-and-sandbox\b/u.test(helpText) || /danger-full-access/u.test(helpText);

  const reqs = isRecord(requirementsData?.requirements) ? requirementsData.requirements : {};
  const allowedPolicies = Array.isArray(reqs.allowedApprovalPolicies) ? new Set(reqs.allowedApprovalPolicies) : null;
  const allowedSandboxes = Array.isArray(reqs.allowedSandboxModes) ? new Set(reqs.allowedSandboxModes) : null;
  const allows = (policy, sandbox) =>
    (!allowedPolicies || allowedPolicies.has(policy)) && (!allowedSandboxes || allowedSandboxes.has(sandbox));

  const permissions = [];
  if (hasApproveForMe && allows('on-request', 'workspace-write')) {
    permissions.push({
      id: 'auto-review',
      name: 'Auto-review',
      description: 'Route approval requests through automatic safety review in workspace-write sandbox.',
      isAutoReview: true,
    });
  }
  if (hasSandbox && allows('on-request', 'workspace-write')) {
    permissions.push({
      id: 'workspace-write',
      name: 'Workspace Write',
      description: 'Allow edits inside the workspace; ask on a Deep Group card before acting outside.',
    });
  }
  if (hasSandbox && allows('on-request', 'read-only')) {
    permissions.push({
      id: 'read-only',
      name: 'Read Only',
      description: 'Read-only sandbox; require approval before modifying files or running writes.',
    });
  }
  if (hasAskForApproval && allows('never', 'workspace-write')) {
    permissions.push({
      id: 'never',
      name: 'Sandbox Silent',
      description: 'Run inside workspace-write sandbox without interactive approval prompts.',
    });
  }
  if (hasBypass && allows('never', 'danger-full-access')) {
    permissions.push({
      id: 'danger-full-access',
      name: 'Full Access',
      description: 'Execute without sandbox or approval prompts.',
      dangerous: true,
    });
  }
  if (!permissions.some(option => !option.dangerous) && allows('never', 'read-only')) {
    permissions.unshift({ id: 'read-only-silent', name: 'Read Only', description: 'Read only without approval prompts.' });
  }
  // An explicit empty intersection is different from an unavailable probe.
  const preferred = permissions.find(option => !option.dangerous);
  const defaultPermission = preferred?.id ?? '';
  const permissionBlocked = !preferred;
  return {
    member: 'codex',
    available: true,
    source: 'codex-app-server',
    permissionBlocked,
    // The discussion policy must respect managed requirements even when the saved
    // permission is a different sandbox (e.g. full access).
    allowOnRequest: !allowedPolicies || allowedPolicies.has('on-request'),
    allowReadOnly: !allowedSandboxes || allowedSandboxes.has('read-only'),
    fetchedAt: Date.now(),
    models,
    defaultModel,
    defaultEffort,
    permissions,
    defaultPermission,
  };
}

function buildAntigravityPermissions(modeOptions = [], helpText = '') {
  const modeDesc = new Map();
  for (const item of modeOptions) {
    if (!isRecord(item)) continue;
    const id = String(item.value ?? item.id ?? '').trim();
    if (id) modeDesc.set(id, { name: String(item.name || id).trim(), description: String(item.description || '').trim() });
  }
  const hasHelp = typeof helpText === 'string' && helpText.trim().length > 0;
  const modeMatch = /--mode\b[^\n]*\(([^)]+)\)/iu.exec(helpText);
  const supportedModes = modeMatch
    ? new Set(modeMatch[1].split(/[,\s|]+/u).map(s => s.trim()).filter(Boolean))
    : new Set(['auto', 'accept-edits', 'plan']);
  const hasSandbox = !hasHelp || /--sandbox\b/u.test(helpText);
  const hasDangerSkip = hasHelp && /--dangerously-skip-permissions\b/u.test(helpText);

  const permissions = [];
  if (supportedModes.has('auto') || modeDesc.has('auto')) {
    permissions.push({
      id: 'auto',
      name: modeDesc.get('auto')?.name || 'Auto',
      description: modeDesc.get('auto')?.description || 'Approve edits and safe commands; ask before irreversible actions.',
      isAutoReview: true,
    });
  }
  if (hasSandbox) {
    permissions.push({
      id: 'sandbox-auto',
      name: 'Sandbox Auto-review',
      description: 'Run with terminal sandbox restrictions enabled and automatic review.',
    });
  }
  if (supportedModes.has('accept-edits') || modeDesc.has('accept-edits')) {
    permissions.push({
      id: 'accept-edits',
      name: modeDesc.get('accept-edits')?.name || 'Accept edits',
      description: modeDesc.get('accept-edits')?.description || 'Approve file edits in the workspace without asking.',
    });
  }
  if (supportedModes.has('plan') || modeDesc.has('plan')) {
    permissions.push({
      id: 'plan',
      name: modeDesc.get('plan')?.name || 'Plan',
      description: modeDesc.get('plan')?.description || 'Plan carefully before executing a task.',
    });
  }
  if (hasDangerSkip) {
    permissions.push({
      id: 'danger-full-access',
      name: 'Full Access',
      description: 'Auto-approve all tool permission requests without prompting.',
      dangerous: true,
    });
  }
  if (!permissions.some(option => !option.dangerous)) {
    permissions.unshift({
      id: 'auto',
      name: 'Auto',
      description: 'Approve edits and safe commands; ask before irreversible actions.',
      isAutoReview: true,
    });
  }
  return permissions;
}

export function parseAntigravityAcpCatalog({ sessionNew, helpText = '' } = {}) {
  const configOptions = Array.isArray(sessionNew?.configOptions) ? sessionNew.configOptions : [];
  const modelOpt = configOptions.find(opt => opt?.id === 'model' || opt?.category === 'model');
  const effortOpt = configOptions.find(opt => opt?.id === 'thought_level' || opt?.category === 'thought_level' || opt?.id === 'effort');
  const modeOpt = configOptions.find(opt => opt?.id === 'mode' || opt?.category === 'mode');
  const availableVariants = Array.isArray(sessionNew?.models?.availableModels) ? sessionNew.models.availableModels : [];
  const availableModes = Array.isArray(sessionNew?.modes?.availableModes) ? sessionNew.modes.availableModes : [];

  const effortNameMap = new Map();
  for (const item of effortOpt?.options ?? []) {
    const id = String(item?.value ?? '').trim();
    if (id) effortNameMap.set(id, formatEffortLabel(id, item?.name));
  }
  const knownEfforts = new Set([...EFFORT_ORDER, ...effortNameMap.keys()]);
  const currentEffort = String(effortOpt?.currentValue ?? 'high').trim();

  const models = [];
  const baseOptions = Array.isArray(modelOpt?.options) ? modelOpt.options : [];
  const variantIds = new Set(availableVariants.map(v => String(v?.modelId ?? '').trim()).filter(Boolean));

  for (const item of baseOptions) {
    const baseId = String(item?.value ?? '').trim();
    if (!baseId) continue;
    const name = String(item?.name || baseId).trim();
    const matchedEfforts = [];
    if (variantIds.size > 0) {
      for (const eff of knownEfforts) {
        if (variantIds.has(`${baseId}-${eff}`)) {
          matchedEfforts.push({ id: eff, name: effortNameMap.get(eff) || formatEffortLabel(eff), description: '' });
        }
      }
    } else if (Array.isArray(effortOpt?.options)) {
      for (const opt of effortOpt.options) {
        const eff = String(opt?.value ?? '').trim();
        if (eff) matchedEfforts.push({ id: eff, name: formatEffortLabel(eff, opt?.name), description: '' });
      }
    }
    const efforts = sortEfforts(matchedEfforts);
    const defaultEffort = efforts.length === 0
      ? ''
      : (efforts.some(e => e.id === currentEffort) ? currentEffort : (efforts.find(e => e.id === 'high' || e.id === 'medium')?.id ?? efforts[0].id));
    models.push({
      id: baseId,
      name,
      description: String(item?.description || '').trim(),
      isDefault: baseId === modelOpt?.currentValue,
      defaultEffort,
      efforts,
    });
  }

  // Fallback if ACP returned models.availableModels without configOptions[model]
  if (models.length === 0 && availableVariants.length > 0) {
    const fallback = parseAntigravityModelsOutput(
      availableVariants.map(v => `${v.modelId}\t${v.name || v.modelId}`).join('\n'),
      helpText,
    );
    models.push(...fallback.models);
  }

  const defaultModel = (typeof modelOpt?.currentValue === 'string' && models.some(m => m.id === modelOpt.currentValue))
    ? modelOpt.currentValue
    : (models.find(m => m.isDefault)?.id ?? models[0]?.id ?? '');
  const active = models.find(m => m.id === defaultModel);
  const defaultEffort = active ? active.defaultEffort : '';
  const permissions = buildAntigravityPermissions([...(modeOpt?.options ?? []), ...availableModes], helpText);
  const defaultPermission = permissions.find(p => p.id === 'auto')?.id ?? permissions[0].id;

  return {
    member: 'antigravity',
    available: true,
    source: 'agy-acp',
    fetchedAt: Date.now(),
    models,
    defaultModel,
    defaultEffort,
    permissions,
    defaultPermission,
  };
}

export function parseAntigravityModelsOutput(modelsStdout = '', helpText = '') {
  const byBase = new Map();
  const suffixRe = /^(.+)-(none|minimal|low|medium|high|xhigh|ultra|max)$/iu;
  const labelSuffixRe = /\s*\((?:none|minimal|low|medium|high|xhigh|extra|ultra|max)\)\s*$/iu;

  for (const rawLine of String(modelsStdout).split(/\r?\n/u)) {
    const line = rawLine.trim();
    if (!line) continue;
    const [rawId, ...rest] = line.split(/\t+/u);
    const modelId = String(rawId ?? '').trim();
    if (!modelId) continue;
    const rawName = rest.join(' ').trim() || modelId;
    const match = suffixRe.exec(modelId);
    if (match) {
      const baseId = match[1];
      const eff = match[2].toLowerCase();
      const baseName = rawName.replace(labelSuffixRe, '').trim() || baseId;
      let entry = byBase.get(baseId);
      if (!entry) {
        entry = { id: baseId, name: baseName, description: '', effortsMap: new Map() };
        byBase.set(baseId, entry);
      }
      entry.effortsMap.set(eff, { id: eff, name: formatEffortLabel(eff), description: '' });
    } else if (!byBase.has(modelId)) {
      byBase.set(modelId, { id: modelId, name: rawName, description: '', effortsMap: new Map() });
    }
  }

  const models = [...byBase.values()].map((entry, index) => {
    const efforts = sortEfforts([...entry.effortsMap.values()]);
    const defaultEffort = efforts.find(e => e.id === 'high')?.id
      ?? efforts.find(e => e.id === 'medium')?.id
      ?? efforts[0]?.id
      ?? '';
    return {
      id: entry.id,
      name: entry.name,
      description: entry.description,
      isDefault: index === 0,
      defaultEffort,
      efforts,
    };
  });

  const defaultModel = models[0]?.id ?? '';
  const defaultEffort = models[0]?.defaultEffort ?? '';
  const permissions = buildAntigravityPermissions([], helpText);
  const defaultPermission = permissions.find(p => p.id === 'auto')?.id ?? permissions[0].id;

  return {
    member: 'antigravity',
    available: true,
    source: 'agy-models',
    fetchedAt: Date.now(),
    models,
    defaultModel,
    defaultEffort,
    permissions,
    defaultPermission,
  };
}

export function parseClaudeCatalog({ initResponse, helpText = '', userSettings = {} } = {}) {
  const payload = isRecord(initResponse?.response) ? initResponse.response : initResponse;
  const rawModels = Array.isArray(payload?.models) ? payload.models : [];
  const userModel = typeof userSettings?.model === 'string' ? userSettings.model.trim() : '';
  const userEffort = typeof (userSettings?.effortLevel ?? userSettings?.effort) === 'string'
    ? String(userSettings.effortLevel ?? userSettings.effort).trim()
    : '';

  const helpEffortMatch = /--effort\b[^\n]*\(([^)]+)\)/iu.exec(helpText);
  const helpEfforts = helpEffortMatch
    ? helpEffortMatch[1].split(/[,\s|]+/u).map(s => s.trim().toLowerCase()).filter(Boolean)
    : [];

  const models = [];
  const seen = new Set();
  for (const row of rawModels) {
    if (!isRecord(row)) continue;
    const id = String(row.value || row.id || row.model || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const name = String(row.displayName || row.name || id).trim();
    const description = String(row.description || '').trim();
    const rawLevels = row.supportsEffort === false
      ? []
      : (Array.isArray(row.supportedEffortLevels) && row.supportedEffortLevels.length
        ? row.supportedEffortLevels
        : helpEfforts);
    const efforts = sortEfforts(
      [...new Set(rawLevels.map(e => String(e).trim().toLowerCase()).filter(Boolean))]
        .map(eid => ({ id: eid, name: formatEffortLabel(eid), description: '' })),
    );
    const defaultEffort = efforts.length === 0
      ? ''
      : (userEffort && efforts.some(e => e.id === userEffort))
        ? userEffort
        : (efforts.find(e => e.id === 'high' || e.id === 'medium')?.id ?? efforts[0].id);
    models.push({
      id,
      name,
      description,
      isDefault: id === userModel || id === 'default',
      defaultEffort,
      efforts,
    });
  }

  if (userModel && !models.length) {
    const efforts = sortEfforts(helpEfforts.map(eid => ({
      id: eid, name: formatEffortLabel(eid), description: '',
    })));
    models.unshift({
      id: userModel,
      name: userModel,
      description: '',
      isDefault: true,
      defaultEffort: (userEffort && efforts.some(e => e.id === userEffort)) ? userEffort : (efforts[0]?.id ?? ''),
      efforts,
    });
  }

  const defaultModel = (userModel && models.some(m => m.id === userModel))
    ? userModel
    : (models.find(m => m.isDefault)?.id ?? models[0]?.id ?? '');
  const active = models.find(m => m.id === defaultModel);
  const defaultEffort = active ? active.defaultEffort : userEffort;

  const help = helpText.replace(/\r?\n[ \t]+(?![ \t-])/gu, ' ');
  const permMatch = /--permission-mode\b[^\n]*(?:choices:\s*|[\(\[])([^)\]\n]+)/iu.exec(help);
  const parsedModes = permMatch
    ? new Set(permMatch[1].replaceAll('"', '').replaceAll("'", '').split(/[,\s|]+/u).map(s => s.trim()).filter(Boolean))
    : new Set(['auto']);

  const permissions = [];
  if (parsedModes.has('auto') || rawModels.some(m => m?.supportsAutoMode !== false)) {
    permissions.push({
      id: 'auto',
      name: 'Auto-review',
      description: 'Automatically review and approve safe operations via background safety classifier.',
      isAutoReview: true,
    });
  }
  if (parsedModes.has('acceptEdits')) {
    permissions.push({
      id: 'acceptEdits',
      name: 'Accept Edits',
      description: 'Auto-accept file edits inside the workspace.',
    });
  }
  if (parsedModes.has('plan')) {
    permissions.push({
      id: 'plan',
      name: 'Plan Only',
      description: 'Read and plan without modifying files or executing commands.',
    });
  }
  if (parsedModes.has('dontAsk')) {
    permissions.push({
      id: 'dontAsk',
      name: "Don't Ask",
      description: 'Allow pre-approved tools and silently deny unapproved actions.',
    });
  }
  if (parsedModes.has('bypassPermissions') || /--dangerously-skip-permissions\b/u.test(helpText)) {
    permissions.push({
      id: 'bypassPermissions',
      name: 'Full Access',
      description: 'Bypass all permission checks.',
      dangerous: true,
    });
  }
  if (!permissions.some(option => !option.dangerous)) {
    permissions.unshift({
      id: 'auto',
      name: 'Auto-review',
      description: 'Automatically review and approve safe operations.',
      isAutoReview: true,
    });
  }

  const defaultPermission = permissions.find(p => p.id === 'auto')?.id ?? permissions[0].id;
  return {
    member: 'claude',
    restricted: /--restricted\b/u.test(helpText) && /--strict-mcp-config\b/u.test(helpText) && /--tools\b/u.test(helpText),
    isolatedText: ['--safe-mode','--no-session-persistence','--strict-mcp-config','--tools','--disable-slash-commands','--restricted'].every(flag=>helpText.includes(flag)),
    available: true,
    source: rawModels.length > 0 ? 'claude-control-init' : 'claude-help',
    fetchedAt: Date.now(),
    models,
    defaultModel,
    defaultEffort,
    permissions,
    defaultPermission,
  };
}
