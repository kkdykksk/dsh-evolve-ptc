import { ITEM_SECTIONS } from '../src/task-sections.mjs';

const order = "['" + ITEM_SECTIONS.join("', '") + "']";

// Apply the preview feature on top of the locked Deep snapshot. Only reviewed,
// unique anchors may change. A new upstream layout requires an explicit review.
export function adaptTaskPreview(file, source) {
  function edit(from, to) {
    if (source.split(from).length !== 2) throw new Error('Review task adapter in ' + file + ' near ' + from);
    source = source.replace(from, () => to);
  }
  function replaceUntil(from, end, replacement) {
    const start = source.indexOf(from);
    const stop = source.indexOf(end, start);
    if (start < 0 || stop <= start) throw new Error('Missing task boundaries in ' + file);
    edit(source.slice(start, stop), replacement);
  }

  switch (file) {
    case 'lib/tasks/task-brief.mjs':
      replaceUntil('export const SECTIONS =', 'const SECTION_OF', [
        "import { ITEM_PREFIX, ITEM_SECTIONS, nextIds } from './task-sections.mjs';",
        '',
        "export const SECTIONS = [...ITEM_SECTIONS, 'question'];",
        "export const PREFIX = { ...ITEM_PREFIX, question: 'O' };",
        '',
      ].join('\n'));
      edit("context: 'Context', question:", "step: 'Execution steps (preview)', deliverable: 'Deliverables (preview)',\n  context: 'Context', question:");
      edit('[GCAKO]', '[A-Z]');
      edit('next: { G: 1, C: 1, A: 1, K: 1, O: 1 }', 'next: { ...nextIds(), O: 1 }');
      edit('const next = { ...brief.next };', 'const next = { ...brief.next, ...nextIds(brief.items, brief.next) };');
      break;

    case 'lib/tasks/task-bodies.mjs':
      edit('import { objects, text }', "import { ITEM_SECTIONS, isPreview, itemSection } from './task-sections.mjs';\nimport { objects, text }");
      edit("export const ITEM_SECTIONS = ['goal', 'constraint', 'acceptance', 'context'];", 'export { ITEM_SECTIONS };');
      edit('const ITEM_ID = /^[GCAK][1-9]\\d{0,2}$/u;\n', '');
      replaceUntil('  const id = text(value.id, 4);', '  if (section === undefined)', [
        '  const id = text(value.id, 5);',
        '  const section = ITEM_SECTIONS.includes(value.section) ? value.section : undefined;',
        "  if (!section || itemSection(id) !== section) issues.push(path + '.id: match the section (G1, C1, S1, D1, A1 or K1)');",
        '',
      ].join('\n'));
      replaceUntil('      const id = text(value.id, 4);', "    }\n    if (op === 'add')", [
        '      const id = text(value.id, 5);',
        '      const section = itemSection(id);',
        "      if (!section) issues.push(path + '.id: the item this row changes');",
        '      else {',
        '        row.id = id;',
        '        if (isPreview(section)) row.section = section;',
        '      }',
        '',
      ].join('\n'));
      break;

    case 'lib/tasks/task-state.mjs':
      edit("import { ITEM_SECTIONS } from './task-bodies.mjs';", "import { itemSection, nextIds } from './task-sections.mjs';");
      edit('const ITEM_ID = /^[GCAK][1-9]\\d{0,2}$/u;\n', '');
      edit('export const blankCounters = () => ({ G: 1, C: 1, A: 1, K: 1 });', 'export const blankCounters = () => nextIds();');
      replaceUntil('export function countersOf(items)', '// ---- Records', 'export const countersOf = items => nextIds(items);\n\n');
      edit('ITEM_ID.test(item.id) && ITEM_SECTIONS.includes(item.section)', 'typeof item.section === \'string\' && itemSection(item.id) === item.section');
      edit('([GCAK][1-9]\\d{0,2}) (goal|constraint|acceptance|context)', '([A-Z]\\d{1,3}) ([a-z]+)');
      edit('if (match) items.push', 'if (match && itemSection(match[1]) === match[2]) items.push');
      edit('const next = isRecord(record.draft.next) ? record.draft.next : blankCounters();', 'const next = nextIds(items, record.draft.next);');
      break;

    case 'lib/tasks/task-draft.mjs':
      edit("import { applyUpdate }", "import { isPreview } from './task-sections.mjs';\nimport { applyUpdate }");
      edit('source mark or context note', 'source mark, preview or context note');
      edit("rows.filter(row => row.section !== 'context')", "rows.filter(row => row.section !== 'context' && !isPreview(row.section))");
      break;

    case 'lib/tasks/task-context.mjs':
      edit('use task action=file now with goals, constraints and acceptance checks,',
        'use task action=file now with goals, constraints, acceptance checks, 2–6 ordered steps and 1–3 deliverables,');
      edit('// Rebuild cached delegation flags from the session header for ordinary forks (#114).',
        '// Rebuild per-section draft counters from v1 records, including four-section drafts.');
      edit('key: TASK_KEY, stateVersion: 4', 'key: TASK_KEY, stateVersion: 5');
      break;

    case 'lib/tasks/task-handlers.mjs':
      edit("const PREFIX = { goal: 'G', constraint: 'C', acceptance: 'A', context: 'K' };",
        "import { ITEM_PREFIX as PREFIX } from './task-sections.mjs';\n");
      break;

    case 'lib/tasks/task-text.mjs':
      edit("import { holdStatus }", "import { ITEM_SECTIONS as SECTIONS, PREVIEW_GUIDANCE } from './task-sections.mjs';\nimport { holdStatus }");
      replaceUntil('const SECTION_TITLE =', 'export const TASK_GUIDANCE', [
        'const SECTION_TITLE = {',
        "  goal: 'Goals', constraint: 'Constraints', step: 'Execution steps (preview)',",
        "  deliverable: 'Deliverables (preview)', acceptance: 'Acceptance', context: 'Context',",
        '};', '', '',
      ].join('\n'));
      edit('goals, constraints, acceptance checks and context', 'goals, constraints, steps, deliverables, acceptance checks and context');
      edit("  '- Until the card is confirmed", "  PREVIEW_GUIDANCE,\n  '- Until the card is confirmed");
      edit('an item cannot be met, a better approach,', 'a requirement cannot be met, the direction or scope changes materially,');
      break;

    case 'lib/tasks/task-tool.mjs':
      edit("import { isSide,", "import { ITEM_PREFIX, PREVIEW_GUIDANCE, previewHint } from './task-sections.mjs';\nimport { isSide,");
      edit("  const incomplete = missingGoal", "  const hint = previewHint(after.draft.items);\n  const incomplete = missingGoal");
      edit(": 'Post this draft with task action=propose. Wait for user confirmation.'", ": hint || 'Post this draft with task action=propose. Wait for user confirmation.'");
      replaceUntil('  const counters = { goal: 0', '  const lines = args.items.map', '  const next = countersOf([]);\n');
      edit("throw new Error('Each item needs text and a goal, constraint, acceptance or context section.');",
        "throw new Error('Each item needs text and a section from ' + ITEM_SECTIONS.join(', ') + '.');");
      edit('    counters[item.section] += 1;', '    const prefix = ITEM_PREFIX[item.section];');
      edit('${prefix[item.section]}${counters[item.section]}', '${prefix}${next[prefix]++}');
      edit('if (!counters.goal)', 'if (next.G === 1)');
      edit("const PREFIX_OF = { goal: 'G', constraint: 'C', acceptance: 'A', context: 'K' };\n\n", '');
      edit('PREFIX_OF[item.section]', 'ITEM_PREFIX[item.section]');
      edit('G1, C2, …', 'G1, C2, S1, D1, …');
      edit('New items: goal, constraint, acceptance or context.',
        'New items: goal, constraint, step, deliverable, acceptance or context. Keep steps in execution order. Describe the content and format of each deliverable.');
      edit('and skips text with no task content. propose posts', "and skips text with no task content. ' + PREVIEW_GUIDANCE + ' propose posts");
      edit('complete: one verdict per goal and acceptance item.', 'complete: one verdict per goal and acceptance item only. Never score a preview.');
      edit("  const verdicts = new Map(args.verdicts.filter(row => typeof row?.id === 'string').map(row => [row.id, row]));",
        `  // Validate the whole review before appending any progress. Existing preview rows
  // are informational. An unknown ID can indicate a review of an older task card.
  const expected = new Set(list.map(item => item.id));
  const known = new Set(version.items.map(item => item.id));
  const verdicts = new Map();
  for (const row of args.verdicts) {
    if (!known.has(row?.id)) {
      throw new Error('Unknown task item ' + String(row?.id).slice(0, 32) + '. Read the current checklist and retry. / 编号不在当前任务卡中，请重新核对验收清单。');
    }
    if (!expected.has(row.id)) continue;
    if (verdicts.has(row.id)) {
      throw new Error('Duplicate verdict for ' + row.id + '. Reconcile the results before retrying. / 同一验收项有多条判定，请核对后只提交一条。');
    }
    verdicts.set(row.id, row);
  }`);
      break;

    case 'lib/cards/decisions.mjs':
      edit('import { waiting }', "import { decisionText, isPreview } from '../tasks/task-sections.mjs';\nimport { waiting }");
      edit("context: '背景', inferred: '推断'", "context: '背景', inferred: '推断',\n    step: '执行步骤', deliverable: '交付物', preview: '步骤和交付物为预览，可在任务范围内微调。', more: '内容已缩略，请在对话中查看完整任务卡。'");
      edit("context: 'Context', inferred: 'inferred'", "context: 'Context', inferred: 'inferred',\n    step: 'Execution steps', deliverable: 'Deliverables', preview: 'Steps and deliverables are previews and may vary within scope.', more: 'Open the full card in chat to review all items.'");
      edit("(version.items ?? []).map(line).join('\\n')", "decisionText(version.items ?? [], line, w)");
      replaceUntil('  const line = row => row.op', "  return choiceDecision(version, { kind: 'task', kicker: `${w.task} · ${w.taskAdjust}`", [
        '  const line = row => {',
        "    const label = isPreview(row.section) ? w[row.section] + ' ' : '';",
        "    return row.op === 'add' ? `+ ${label}${row.after}` : row.op === 'remove' ? `− ${row.id} ${label}${row.before}`",
        "      : row.op === 'drop' ? `− ${version.title}` : `~ ${row.id} ${label}${row.before} → ${row.after}`;",
        '  };', '',
      ].join('\n'));
      edit("[version.reason ?? '', ...(version.rows ?? []).map(line)].filter(Boolean).join('\\n')", 'decisionText(version.rows ?? [], line, w, version.reason)');
      break;

    case 'lib/team/assignment.mjs':
      edit('import { fileDraft }', "import { ITEM_SECTIONS } from '../tasks/task-bodies.mjs';\nimport { fileDraft }");
      edit("!['goal','acceptance','constraint','context'].includes(i.section)", '!ITEM_SECTIONS.includes(i.section)');
      break;
    case 'lib/group/mcp-server.mjs':
      edit('confirmed task card (G/C/A)', 'confirmed task card (G/C/S/D/A/K, S and D are previews)');
      edit('goal|constraint|acceptance|context', 'goal|constraint|step|deliverable|acceptance|context');
      edit('reason?}, task.progress', 'reason?} with 2–6 ordered steps and 1–3 deliverables as previews. Only goals and acceptance need verdicts. task.progress');
      break;
    case 'lib/native/model-input.mjs':
      edit('{section:"acceptance",text,inferred:true}]} with exact user quotes, then',
        '{section:"step",text,inferred:true},{section:"step",text,inferred:true},{section:"deliverable",text,inferred:true},{section:"acceptance",text,inferred:true}]} with exact user quotes. Include 2–6 ordered verb-led steps and 1–3 deliverables with content and format as flexible previews. Only goals and acceptance need verdicts. For a material change use host.task action=adjust and await approval. For the initial card use');
      break;
    case 'lib/skill/bundled-skills/task-cards.md':
      edit('Then `action=propose`', 'Include 2–6 ordered, verb-led `step` items and 1–3 `deliverable` items describing the content and format in the user’s language. These are rough previews. Minor refinements within scope are fine. Only goals and acceptance checks require verdicts. Get approval with `action=adjust` for material scope or direction changes. For the initial draft use `action=propose`');
      break;

    case 'lib/client.js':
      edit("taskSection_context: '背景',", "taskSection_context: '背景',\n      taskSection_step: '执行步骤', taskSection_deliverable: '交付物', taskPreview: '预览', taskPreviewHint: '可在任务范围内微调，不计入验收。',");
      edit("taskSection_context: 'Context',", "taskSection_context: 'Context',\n      taskSection_step: 'Execution steps', taskSection_deliverable: 'Deliverables', taskPreview: 'Preview', taskPreviewHint: 'May vary within scope. Excluded from completion checks.',");
      edit("const SECTION_ORDER = ['goal', 'constraint', 'acceptance', 'context'];",
        "const SECTION_ORDER = " + order + ";\n    const isPreview = section => section === 'step' || section === 'deliverable';");
      edit('.dpt-tb-group{display:flex;', [
        '.dpt-tb-heading{display:flex;align-items:center;flex-wrap:wrap;gap:6px}',
        '.dpt-tb-preview{font-size:11px;line-height:17px;border-radius:4px;padding:0 5px;background:var(--cc-track);color:var(--cc-ink-2)}',
        '.dpt-tb-group{display:flex;',
      ].join('\n'));
      edit("return h('div', { key: section, className: 'dpt-tb-group' },\n          h('span', { className: 'dpt-tb-group-label' }, t('taskSection_' + section)),\n          h('ul', { className: 'dpt-tb-items' },",
        [ "return h('div', { key: section, className: 'dpt-tb-group', 'data-section': section },",
          "          h('div', { className: 'dpt-tb-heading' },",
          "            h('span', { className: 'dpt-tb-group-label' }, t('taskSection_' + section)),",
          "            isPreview(section) ? h('span', { className: 'dpt-tb-preview', title: t('taskPreviewHint') }, t('taskPreview')) : null),",
          "          h(section === 'step' ? 'ol' : 'ul', { className: 'dpt-tb-items', 'aria-label': t('taskSection_' + section) },",
        ].join('\n'));
      edit("row.id ? h('span', { className: 'dpt-tb-id' }, row.id) : row.section ? h('span', { className: 'dpt-tb-id' }, t('taskSection_' + row.section)) : null),",
        [ "row.id ? h('span', { className: 'dpt-tb-id' }, row.id) : null,",
          "          row.section ? h('span', { className: 'dpt-tb-id' }, t('taskSection_' + row.section)) : null,",
          "          isPreview(row.section) ? h('span', { className: 'dpt-tb-preview', title: t('taskPreviewHint') }, t('taskPreview')) : null),",
        ].join('\n'));
      edit('.dpt-tk-pick{display:flex;', '.dpt-tk-pick{display:flex;flex-wrap:wrap;');
      break;

    // The terminal distribution is staged separately by scripts/build.mjs.
    case 'tui/lib/views.js':
      edit("export const SECTIONS = ['goal', 'constraint', 'acceptance', 'context'];", 'export const SECTIONS = ' + order + ';');
      edit("context: '背景',", "context: '背景', step: '执行步骤', deliverable: '交付物',");
      break;
    case 'tui/lib/panels.js':
      edit("import { SECTION_LABEL }", "import { SECTION_LABEL, SECTIONS as SECTION_ORDER }");
      edit("const SECTION_ORDER = ['goal', 'constraint', 'acceptance', 'context'];\n", '');
      edit("(SECTION_LABEL[section] ?? section));", "(SECTION_LABEL[section] ?? section) + (section === 'step' || section === 'deliverable' ? '（预览）' : ''));");
      break;
    case 'tui/lib/scene-change.js':
      edit("const SECTION = { goal: '目标', constraint: '约束', acceptance: '验收', context: '背景' };",
        "import { SECTION_LABEL as SECTION } from './views.js';");
      edit("(row.id ?? '') + ' ' + change", "(row.id ?? '') + (row.id && section ? ' ' + section : '') + ' ' + change");
      break;
    case 'tui/lib/dialogs.js':
      edit('const MAX_TITLE = 110;', [
        "import { SECTION_LABEL } from './views.js';",
        '',
        'const MAX_TITLE = 110;',
      ].join('\n'));
      edit('  // The task confirmation card:', [
        '  // Keep both preview labels in the 110-character title. The panel has all items.',
        '  function previewOf(rows) {',
        "    return ['step', 'deliverable'].flatMap(section => {",
        '      const group = rows.filter(row => row.section === section);',
        '      if (!group.length) return [];',
        '      const first = group[0];',
        "      const sample = first.op === 'remove' ? '删除 ' + first.before : first.after ?? first.text;",
        "      return [SECTION_LABEL[section] + ' ' + cut(sample, 16) + (group.length > 1 ? ' 等' + group.length + '项' : '')];",
        "    }).join(' / ');",
        '  }',
        '',
        '  // Inspect every row, including non-preview changes hidden by the short title.',
        '  async function taskChoice(title, options, rows) {',
        "    if (!rows.some(row => row.section === 'step' || row.section === 'deliverable')) return select(title, options);",
        "    const menu = [...options, { id: 'details', label: '查看逐项内容' }];",
        '    for (;;) {',
        '      const choice = await select(title, menu);',
        "      if (choice !== 'details') return choice;",
        "      const lines = rows.map((row, i) => ({ id: 'line-' + i, label: [row.id, SECTION_LABEL[row.section],",
        "        row.op === 'remove' ? '删除' : row.op === 'add' ? '新增' : '', row.text || row.before,",
        "        row.op === 'edit' ? '→' : '', row.after].filter(Boolean).join(' ') }));",
        "      if (await select('任务条目 · 选择任一行返回，步骤和交付物仅供预览', lines) === undefined) return undefined;",
        '    }',
        '  }',
        '',
        '  // The task confirmation card:',
      ].join('\n'));
      edit('    const lines = version.items.slice', "    const preview = previewOf(version.items);\n    const lines = preview ? '预览 · ' + preview : version.items.slice");
      edit("cut(version.title, 40) + '」？'", "cut(version.title, preview ? 26 : 40) + '」？'");
      edit("const picked = await select(title, [{ id: 'confirm'", "const picked = await taskChoice(title, [{ id: 'confirm'");
      edit("label: '修改（写下要改的地方）' }]);", "label: '修改（写下要改的地方）' }], version.items);");
      edit("const picked = await select((version.blocked", "const picked = await taskChoice((version.blocked");
      edit(" + summary : ''), options);", " + summary : ''), options, version.rows);");
      edit('    const summary = version.rows.slice', "    const preview = previewOf(version.rows);\n    const summary = preview ? '预览 · ' + preview : version.rows.slice");
      edit('cut(version.reason || version.title, 50)', 'cut(version.reason || version.title, preview ? 26 : 50)');
      break;
  }
  return source;
}
