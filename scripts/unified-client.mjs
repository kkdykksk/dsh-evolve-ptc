// Produce one host module and one settings tree. The two client factories remain
// isolated for their routes, command protocols, CSS, sidebars and localizations.
// Fail closed on a changed upstream layout instead of silently shipping missing tabs.
export function buildUnifiedClient(evolve, deep) {
  function edit(source, from, to) {
    const at = source.indexOf(from);
    if (at < 0 || at !== source.lastIndexOf(from)) {
      throw new Error('Review client integration near ' + JSON.stringify(from.slice(0, 90)));
    }
    return source.slice(0, at) + to + source.slice(at + from.length);
  }
  function descriptor(text, id) {
    text = text.replace(/\r\n?/g, '\n');
    const token = 'window.__ModuleLoader__.load(';
    const start = text.indexOf(token + "{ id: '" + id + "'");
    if (start < 0 || !text.trimEnd().endsWith(');')) throw new Error('Unsupported client ' + id);
    return text.trimEnd().slice(start + token.length, -2);
  }
  let core = descriptor(evolve, 'dsh-evolve-ptc');
  let features = descriptor(deep, 'dsh-deep-ptc-mode');
  features = edit(features, "const NS = 'deep-ptc-settings';", "const NS = 'evolve-ptc-settings';");

  // Compare only preset identities. Locale, command, event and tab kind keys
  // must remain the ones used on the wire by their respective modules.
  const guards = /([!=]==\s*)'deep-ptc'/g;
  if ((features.match(guards) ?? []).length !== 22) throw new Error('Review upstream preset checks');
  features = features.replace(guards, "$1'evolve-ptc'");
  const dictionariesEnd = features.indexOf('    return dictionaries;');
  if (dictionariesEnd < 0) throw new Error('Missing Deep locale definitions');
  features = features.slice(0, dictionariesEnd)
    .replace(/深度 ?PTC/g, '进化 PTC').replaceAll('Deep PTC', 'Evolve PTC')
    .replace("sideTitle: '进化 PTC'", "sideTitle: '协作与卡片'")
    .replace("sideTitle: 'Evolve PTC'", "sideTitle: 'Collaboration and cards'") + features.slice(dictionariesEnd);
  features = edit(features, "dsh: 'Deep PTC (DSH)'", "dsh: 'Evolve PTC (DSH)'");
  features = edit(features, "'This command is available in Deep PTC sessions only. / 该功能仅在深度 PTC 会话中可用。'",
    "'This command is available in Evolve PTC sessions only. / 该功能仅在进化 PTC 会话中可用。'");
  features = edit(features, "const STATUS_PREFIX = 'Deep PTC · ';", "const STATUS_PREFIX = 'Evolve PTC · ';");
  features = edit(features, '    return dictionaries;', `    Object.assign(dictionaries.zh, {
      settingsTabEvolve: '开发与纠错', settingsFind: '查找设置', settingsEmpty: '没有匹配项',
      skillsRefresh: '刷新列表', changed: '配置已更新。请先载入最新设置再编辑。', reloadLatest: '放弃草稿并重新载入',
    });
    Object.assign(dictionaries.en, {
      settingsTabEvolve: 'Developer', settingsFind: 'Find a setting', settingsEmpty: 'No matching settings',
      skillsRefresh: 'Refresh list', changed: 'Settings have changed. Reload before editing.', reloadLatest: 'Discard draft and reload',
    });
    return dictionaries;`);

  // Preserve Evolve's registered section while the form is being reloaded.
  // A late form is published to every open settings view via joinedSettings.
  const gate = core.indexOf('    const mountGated = () => {');
  const gateEnd = core.indexOf('    try {\n      if (typeof ctx.effect', gate);
  if (gate < 0 || gateEnd < gate) throw new Error('Missing settings service boundary');
  core = core.slice(0, gate) + '    const mountGated = registerAll;\n' + core.slice(gateEnd);
  // One set of Evolve slots survives optional service loss. The upstream form
  // registration supplies the feature panels only while the form is served.
  const start = features.indexOf('    ctx.effect(() => ctx.configForms.whileServed([NS], () => {');
  const end = features.indexOf('    // Without these renderers', start);
  if (start < 0 || end < start) throw new Error('Missing settings registration boundary');
  features = features.slice(0, start) + `    const connect = () => joinedSettings.attach({ Page: SettingsPage, form: ctx.configForms.get(NS), t });
    ctx.effect(() => typeof ctx.configForms.whileServed === 'function'
      ? ctx.configForms.whileServed([NS], connect) : connect());
` + features.slice(end);
  features = edit(features, "const SETTINGS_TABS = ['basic', 'skills', 'cards', 'group'];",
    "const SETTINGS_TABS = ['basic', 'skills', 'cards', 'group', 'evolve'];");
  features = edit(features, "group: 'settingsTabGroup' };", "group: 'settingsTabGroup', evolve: 'settingsTabEvolve' };");
  features = edit(features, 'function SettingsPage({ form, t }) {', 'function SettingsPage({ form, t, developer, developerKeys }) {');
  features = edit(features, "h(GroupCliPathsSection, { form, t })) : h('p', null, t('readOnly'))));",
    `h(GroupCliPathsSection, { form, t })) : h('p', null, t('readOnly'))),
        h(SettingsPanel, { id: 'evolve', tab }, developer));`);
  features = features.replaceAll('deep-ptc-settings-tab-', 'evolve-ptc-settings-tab-')
    .replaceAll('deep-ptc-settings-panel-', 'evolve-ptc-settings-panel-');

  // Keep shell discovery in Basic. The Developer tab owns the other 19
  // settings. With no forms service the standalone controls remain available.
  core = edit(core, 'form: props.form ?? readForm(ctx), component: SettingsCard }))))',
    'form: props.form ?? readForm(ctx), component: UnifiedSettings }))))');
  core = edit(core, '  const LIMITS = {', `  const DEVELOPER_GROUPS = [
    ['waitGroup', ['foregroundSeconds', ...GROUPS[1][1]]], ...GROUPS.slice(2),
  ];
  const LIMITS = {`);
  core = edit(core, 'function SettingsCard({ view, form, t }) {', 'function SettingsCard({ view, form, t, developer = false }) {');
  core = edit(core, '...GROUPS.map(([group, fields], index) =>', '...(developer ? DEVELOPER_GROUPS : GROUPS).map(([group, fields], index) =>');
  core = edit(core, 'function SettingsPage({ form, t }) {', 'function SettingsPage({ form, t, developer = false }) {');
  core = edit(core, 'form ? h(SettingsCard, { form, t })', 'form ? h(SettingsCard, { form, t, developer })');
  core = edit(core, '    function registerAll() {', `    function UnifiedSettings({ view, form, t }) {
      const feature = React.useSyncExternalStore(joinedSettings.subscribe, joinedSettings.get, joinedSettings.get);
      if (view === 'summary') return t('summary');
      if (!feature?.form) return h(React.Fragment, null,
        h('p', { role: 'status', style: STYLE.note }, t('waitingForForms')),
        h(SettingsPage, { form, t }));
      const developerKeys = DEVELOPER_GROUPS.flatMap(([group, keys]) =>
        keys.map(key => [key, t(key === 'foregroundSeconds' ? 'foreground' : key), t(group)]));
      return h(feature.Page, {
        form: feature.form, t: feature.t, developerKeys,
        developer: h(SettingsPage, { form: feature.form, t, developer: true }),
      });
    }
    function registerAll() {`);
  core = edit(core, 'form: props.form ?? readForm(ctx), component: SettingsPage }))))',
    'form: props.form ?? readForm(ctx), component: UnifiedSettings }))))');
  core = edit(core, "      add(() => ctx.slots.inject('plugins.bundle.config'", `      add(() => ctx.slots.inject('plugins.item', () => ctx.slots.register({
        name: 'plugins.item', id: SLOT_ID, order: 41, label: () => t('title'), locale: LOCALE_NS,
      }, props => h(LocalizedSlot, { ...props, form: props.form ?? readForm(ctx), component: UnifiedSettings }))));
      add(() => ctx.slots.inject('plugins.bundle.config'`);

  // Use a fixed catalog of localized labels and stable schema keys. Never put
  // configuration values, filesystem paths or member notes into the search index.
  core = edit(core, '...fields.map(field)', `...fields.map(key => developer
          ? h('div', { key, 'data-evolve-key': key }, field(key)) : field(key))`);
  features = edit(features, "h('div', { className: 'dpt-feature', 'data-depth': depth || undefined",
    "h('div', { className: 'dpt-feature', 'data-evolve-key': name, 'data-depth': depth || undefined");
  features = edit(features, "h('section', { 'aria-label': t('environment') },\n          form ? h(Card, { form, t })",
    "h('section', { 'data-evolve-key': 'environment', 'aria-label': t('environment') },\n          form ? h(Card, { form, t })");
  features = edit(features, "h('section', { 'aria-label': t('groupCliPathsTitle') }",
    "h('section', { 'data-evolve-key': 'groupCliPaths', 'aria-label': t('groupCliPathsTitle') }");
  features = edit(features, "h('section', { className: 'dpt-ratings' }",
    "h('section', { className: 'dpt-ratings', 'data-evolve-key': 'groupRatings' }");
  features = edit(features, "h('section', { 'aria-label': t('appearance') }, h('h3', null, t('appearance'))",
    "h('section', { 'data-evolve-key': 'appearance', 'aria-label': t('appearance') }, h('h3', null, t('appearance'))");
  features = edit(features, "h('section', { 'aria-label': t('soundSection') }, h('h3', null, t('soundSection'))",
    "h('section', { 'data-evolve-key': 'notifyVolume', 'aria-label': t('soundSection') }, h('h3', null, t('soundSection'))");
  features = edit(features, "h('section', { 'aria-label': t('diagTitle') }",
    "h('section', { 'data-evolve-key': 'diagnostics', 'aria-label': t('diagTitle') }");
  features = edit(features, "h('div', { className: 'dpt-side-section' },\n        h('div', { className: 'dpt-side-label' }, h('span', null, t(labelKey)),",
    "h('div', { className: 'dpt-side-section', 'data-evolve-key': setting },\n        h('div', { className: 'dpt-side-label' }, h('span', null, t(labelKey)),");
  features = edit(features, '    function SettingsPage({ form, t, developer, developerKeys }) {',
    `    function SettingsFinder({ t, developerKeys, onChoose }) {
      const [query, setQuery] = React.useState('');
      const needle = query.trim().toLowerCase();
      const cards = ['conversationCards', 'questionCards', 'taskSystem', 'deepSleep', 'projectProposals',
        'mobileCards', 'noticeAnswers', 'projectCards'];
      const index = needle ? [
        ['basic', 'environment', t('environment'), 'WSL Bash PowerShell Zsh shellExecutable wslDistribution ' + t('shell')],
        ...Object.entries(FEATURE_LABELS).map(([key, [label]]) =>
          [cards.includes(key) ? 'cards' : 'basic', key, t(label)]),
        ['basic', 'notifyVolume', t('soundVolume'), t('noticePopup') + ' notifyPopup notifyCardSound notifyDoneSound'],
        ['basic', 'appearance', t('appearance'), t('visualEffects') + ' ' + t('capsulePlacement') + ' ' + t('panelLocation')],
        ['basic', 'diagnostics', t('diagTitle')],
        ['skills', 'autoKeepSkills', t('autoKeepSkills'), t('skillsFilter')],
        ['group', 'nativeText', t('nativeText')],
        ['group', 'groupRatings', t('teamRatings'), Object.values(cliNames).join(' ') + ' ' + t('teamCost')],
        ['group', 'groupCliPaths', t('groupCliPathsTitle'), Object.values(cliNames).join(' ')],
        ...developerKeys.map(([key, label, group]) => ['evolve', key, label, group]),
      ] : [];
      const matches = index.filter(item =>
        [...item, t(SETTINGS_TAB_LABEL[item[0]])].join(' ').toLowerCase().includes(needle));
      function choose([tab, key]) {
        setQuery('');
        onChoose(tab, key);
      }
      return h('div', { className: 'ev-lookup' },
        h('input', { type: 'search', value: query, placeholder: t('settingsFind'), 'aria-label': t('settingsFind'),
          onChange: event => setQuery(event.target.value),
          onKeyDown: event => {
            if (event.nativeEvent?.isComposing) return;
            if (event.key === 'Escape' && query) { event.stopPropagation(); setQuery(''); }
            if (event.key === 'Enter' && matches.length) { event.preventDefault(); choose(matches[0]); }
          } }),
        needle === '' ? null : !matches.length ? h('p', { role: 'status' }, t('settingsEmpty'))
          : h('div', { className: 'ev-results' }, ...matches.map(item =>
            h('button', { type: 'button', key: item[1], onClick: () => choose(item) },
              h('span', null, t(SETTINGS_TAB_LABEL[item[0]]) + ' · ' + item[2]), h('code', null, item[1])))));
    }

    function SettingsPage({ form, t, developer, developerKeys }) {`);
  features = edit(features, `      return h('div', { className: 'dpt-settings' },
        h(SettingsTabs, { tab, onChange: setTab, t }),`, `      const container = React.useRef(null);
      const [target, setTarget] = React.useState(null);
      React.useEffect(() => {
        if (!target) return;
        const area = container.current?.querySelector('[data-evolve-key="' + target.key + '"]');
        if (area) {
          const details = area.closest?.('details');
          if (details) details.open = true;
          const field = area.querySelector('input:enabled,select:enabled,button:enabled') ?? area;
          if (field === area) area.tabIndex = -1;
          field.focus({ preventScroll: true });
          area.scrollIntoView?.({ block: 'center' });
        }
        setTarget(null);
      }, [target]);
      return h('div', { ref: container, className: 'dpt-settings ev-settings' },
        h(SettingsFinder, { t, developerKeys, onChoose(id, key) { setTab(id); setTarget({ key }); } }),
        h(SettingsTabs, { tab, onChange: setTab, t }),`);
  features = edit(features, '.dpt-settings-panel[hidden]{display:none}', `.dpt-settings-panel[hidden]{display:none}
.ev-settings{max-width:760px;gap:16px}
.ev-settings .dpt-settings-tabs{flex-wrap:wrap;gap:4px;padding:4px}
.ev-settings .dpt-settings-tabs .dpt-seg-btn{flex:1 0 auto;min-height:32px;height:auto;padding:5px 10px;white-space:normal}
.ev-settings .dpt-settings-panel{gap:18px}
.ev-settings .dpt-feature,.ev-settings [data-evolve-key]{scroll-margin-top:88px}
.ev-settings :is(input,select,button){box-sizing:border-box;max-width:100%}
.ev-settings :is(input,select,button,[tabindex]):focus-visible{outline:2px solid var(--dpt-accent,#3370ff);outline-offset:2px}
.ev-lookup>input{font:inherit;width:100%;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);color:inherit;padding:8px 10px}
.ev-results{display:grid;max-height:220px;overflow:auto;padding:4px;gap:2px}
.ev-results>button{background:transparent;color:inherit;font:inherit;display:flex;align-items:baseline;justify-content:space-between;gap:4px 12px;flex-wrap:wrap;text-align:start;cursor:pointer;padding:7px 8px;border:0;border-radius:6px}
.ev-results>button:is(:hover,:focus-visible){background:color-mix(in srgb,var(--dpt-accent,#3370ff) 12%,transparent)}
.ev-results code{font-size:12px;color:var(--dsw-alias-label-secondary);white-space:normal;overflow-wrap:anywhere}`);

  // Allow only known feature keys to look up dependency descriptions.
  features = edit(features, "row.locked ? h('span', { className: 'dpt-skill-required' },", "row.locked && FEATURE_LABELS[row.feature] ? h('span', { className: 'dpt-skill-required' },");
  // A concurrent write must never silently rebase an old shell or CLI path
  // draft onto a newer revision. Offer a deliberate reload after a conflict.
  for (const [field, reset, marker] of [
    ['draftRevision', `setEnvironment(state.value.environment ?? 'auto');
          setDistribution(state.value.wslDistribution ?? '');
          setShellExecutable(state.value.shellExecutable ?? '');`,
      "h('button', { type: 'submit', disabled: disabled || (windowsBash && !shellExecutable.trim()),"],
    ['revision', `setDraft(cliPaths(state.value.groupCliPaths ?? {}));`,
      "h('button', { type: 'submit', disabled, style: { justifySelf: 'start', padding: '7px 16px' } }, t(saving ? 'saving' : 'groupCliPathsSave'))"],
  ]) {
    const from = features.indexOf(field === 'revision' ? '    function GroupCliPathsSection(' : '    function Card({ view, form, t })');
    const until = features.indexOf('\n    }\n', from);
    if (from < 0 || until < from) throw new Error('Missing environment or CLI settings');
    let part = features.slice(from, until);
    part = edit(part, 'const disabled = !state.writable || saving;',
      `const stale = dirty.current && ${field}.current !== state.revision;
      const disabled = !state.writable || saving || stale;`);
    part = edit(part, 'event.preventDefault();', 'event.preventDefault();\n        if (disabled || !dirty.current) return;');
    part = edit(part, '      } catch {\n          ' + field + '.current = form.getSnapshot().revision;', '      } catch {');
    part = edit(part, marker, `stale && !saving ? h('div', { role: 'alert' }, t('changed'), ' ',
          h('button', { type: 'button', className: 'dpt-btn', onClick: () => {
            dirty.current = false;
            ${field}.current = state.revision;
            ${reset}
            setMessage(''); setFailed(false);
          } }, t('reloadLatest'))) : null,
        ${marker}`);
    features = features.slice(0, from) + part + features.slice(until);
  }
  // Late service arrival, a read-only form and pending writes are distinct.
  // Keep one in-flight mutation per switch even when a user double clicks.
  const toggleStart = features.indexOf('    function ToggleRow(');
  const toggleEnd = features.indexOf('    function NotifyPopupRow(', toggleStart);
  if (toggleStart < 0 || toggleEnd < toggleStart) throw new Error('Missing settings switches');
  let toggle = features.slice(toggleStart, toggleEnd);
  toggle = edit(toggle, 'const stored = useFormValue(form, setting);',
    `const snapshot = React.useSyncExternalStore(
        React.useCallback(fn => form?.subscribe?.(fn) ?? (() => {}), [form]),
        React.useCallback(() => form?.getSnapshot?.(), [form]));
      const stored = snapshot?.value?.[setting];
      const pending = React.useRef(false);
      const [busy, setBusy] = React.useState(false);`);
  toggle = edit(toggle, 'const writable = form?.getSnapshot?.()?.writable !== false && form !== undefined;',
    "const writable = snapshot?.writable !== false && typeof form?.mutate === 'function';");
  toggle = edit(toggle, 'if (!writable) return;', 'if (!writable || locked || pending.current) return; pending.current = true; setBusy(true);');
  toggle = edit(toggle, 'form.getSnapshot().revision);', 'snapshot.revision);');
  toggle = edit(toggle, 'if (!ok) setFailed(true);', 'if (!ok || ok.ok === false) setFailed(true);');
  toggle = edit(toggle, 'catch { setFailed(true); }', 'catch { setFailed(true); } finally { pending.current = false; setBusy(false); }');
  toggle = edit(toggle, 'disabled: !writable || locked,', 'disabled: !writable || locked || busy,');
  features = features.slice(0, toggleStart) + toggle + features.slice(toggleEnd);
  features = edit(features,
    "try { await navigator.clipboard?.writeText(value); setCopied(true); } catch { setCopied(false); }",
    "try { await navigator.clipboard.writeText(value); setCopied(true); } catch { setCopied(false); }");
  // Ratings and the CLI executable form are independent drafts. Make a
  // conflicting revision visible and keep the notes available for review.
  features = edit(features, 'const locked = busy || !state.writable;\n      const change = rows =>',
    'const stale = !!draft && draft.revision !== state.revision;\n      const locked = busy || !state.writable || stale;\n      const change = rows =>');
  features = edit(features, 'if (!draft || busy) return;\n        setBusy(true);\n        try {\n          for (const row of value)',
    'if (!draft || locked) return;\n        setBusy(true);\n        try {\n          for (const row of value)');
  features = edit(features, "draft ? h('button', { type: 'button', disabled: busy, onClick: () => { edit(null); report(''); } }, t('teamReload')) : null,",
    `stale && !busy ? h('span', { role: 'alert' }, t('changed')) : null,
          draft ? h('button', { type: 'button', disabled: busy, onClick: () => { edit(null); report(''); } },
            t(stale ? 'reloadLatest' : 'teamReload')) : null,`);
  // Distinguish a failed skill-list request from an empty catalog. Keep
  // filtering useful with a long catalog, and allow refresh without restarting.
  features = edit(features, "      const [query, setQuery] = React.useState('');\n      React.useEffect(() => {\n        let live = true;\n        if (typeof fetch !== 'function')",
    `      const [query, setQuery] = React.useState('');
      const [generation, refresh] = React.useState(0);
      React.useEffect(() => {
        let live = true;
        setFailed(false);
        if (typeof fetch !== 'function')`);
  features = edit(features, '      }, []);\n      async function toggle(row) {\n        if (row.locked) return;',
    `      }, [generation]);
      const writable = form?.getSnapshot?.()?.writable !== false && form !== undefined;
      async function toggle(row) {
        if (!writable || row.locked || busy) return;`);
  features = edit(features, "rows.length > 6 ? h('input', { className: 'dpt-skill-filter', type: 'search', value: query, placeholder: t('skillsFilter'),",
    `h('div', { className: 'dpt-settings-row' },
          h('span', { role: 'status', className: 'dpt-side-note' }, t('skillsSection') + ' · ' + shown.length + ' / ' + rows.length),
          h('button', { type: 'button', className: 'dpt-btn', disabled: !!busy,
            onClick: () => { setRows(null); refresh(n => n + 1); } }, t('skillsRefresh'))),
        rows.length > 0 ? h('input', { className: 'dpt-skill-filter', type: 'search', 'aria-label': t('skillsFilter'), value: query, placeholder: t('skillsFilter'),`);
  features = edit(features, "shown.length === 0 ? h('p', { className: 'dpt-side-note' }, rows.length === 0 ? t('skillsEmpty')",
    "shown.length === 0 && !failed ? h('p', { className: 'dpt-side-note' }, rows.length === 0 ? t('skillsEmpty')");
  features = edit(features, 'disabled: row.locked || busy === row.name, onChange:', 'disabled: !writable || row.locked || !!busy, onChange:');
  features = edit(features, 'function apply(ctx) {\n    HOST.ctx = ctx;',
    'function apply(ctx, configForms) {\n    HOST.ctx = ctx;');
  features = features.replaceAll('ctx.configForms.', 'configForms.');
  features = edit(features, "void form.mutate([{ op: 'set', path: [key], value }], revision).then(ok => { if (!ok) setStatus(t('soundFailed')); });",
    "void Promise.resolve(form.mutate([{ op: 'set', path: [key], value }], revision)).then(ok => { if (!ok) setStatus(t('soundFailed')); }, () => setStatus(t('soundFailed')));");

  return [
    "window.__ModuleLoader__.load({ id: 'dsh-evolve-ptc', factory: require => ({",
    "  inject: ['slots', 'locale'],",
    '  apply(ctx) {',
    '    let current;',
    '    const listeners = new Set();',
    '    const publish = page => { current = page; for (const listener of listeners) listener(); };',
    '    const joinedSettings = {',
    '      get: () => current,',
    '      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },',
    '      attach(page) { publish(page); return () => { if (current === page) publish(undefined); }; },',
    '    };',
    '    const core = (' + core + ').factory(require);',
    '    core.apply(ctx);',
    '    function formsOf(child) {',
    '      try { const service = child.get?.("configForms"); if (service) return service; } catch {}',
    '      try { return child.configForms; } catch { return undefined; }',
    '    }',
    '    function start(child) {',
    '      if (typeof child?.effect !== "function") return;',
    '      const forms = formsOf(child);',
    '      if (typeof forms?.get !== "function") return;',
    '      const tools = (' + features + ').factory(require);',
    '      return tools.apply(child, forms);',
    '    }',
    '    if (typeof formsOf(ctx)?.get !== "function" && typeof ctx.inject === "function") ctx.inject(["slots", "locale", "configForms"], start);',
    '    else start(ctx);',
    '  }',
    '}) });', '',
  ].join('\n');
}
