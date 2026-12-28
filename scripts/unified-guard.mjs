// Adjust the staged copy only. Keep native limits for callers that omit a setting.
export function transformGuard(relative, source) {
  let code = source;
  function edit(from, to) {
    // A changed source needs review, never ship a partially configured guard.
    if (code.split(from).length !== 2) throw new Error('Upstream guard changed: ' + relative + ' ' + from);
    code = code.replace(from, () => to);
  }
  if (relative === 'lib/environment/guard.mjs') {
    edit('maxQuestionSeconds: z.number().min(10)', 'maxPauseSeconds: z.number().min(1).max(60).default(5),\n  maxQuestionSeconds: z.number().min(5)');
  }
  if (relative === 'lib/environment/rules.mjs') {
    edit('export function reachabilityText(config) {', 'export function reachabilityText(config) {\n  const limit = config.maxPauseSeconds ?? MAX_PAUSE_SECONDS;');
    edit('longer than ${MAX_PAUSE_SECONDS} s', 'longer than ${limit} s');
    edit('const polls = new Map();', 'const limit = config.maxPauseSeconds ?? MAX_PAUSE_SECONDS;\n  const polls = new Map();');
    edit('seconds > MAX_PAUSE_SECONDS', 'seconds > limit');
    edit('programPauseIssue(args.code, languageOf())', 'programPauseIssue(args.code, languageOf(), limit)');
    edit('up to ${MAX_PAUSE_SECONDS} s', 'up to ${limit} s');
  }
  if (relative === 'lib/environment/sleep-lint.mjs') {
    edit('function typeScriptPauseIssue(masked)', 'function typeScriptPauseIssue(masked, limit)');
    edit('function pythonPauseIssue(masked)', 'function pythonPauseIssue(masked, limit)');
    edit('const limitMs = MAX_PAUSE_SECONDS * 1000;', 'const limitMs = limit * 1000;');
    edit('seconds > MAX_PAUSE_SECONDS', 'seconds > limit');
    edit("function programPauseIssue(code, language = 'typescript')", "function programPauseIssue(code, language = 'typescript', limit = MAX_PAUSE_SECONDS)");
    edit('pythonPauseIssue(maskPython(code))', 'pythonPauseIssue(maskPython(code), limit)');
    edit('typeScriptPauseIssue(maskTypeScript(code))', 'typeScriptPauseIssue(maskTypeScript(code), limit)');
  }
  if (relative === 'lib/interaction/mutating.mjs') {
    edit('export function isMutating(name, args) {', [
      'export function isMutating(name, args) {',
      "  if (name === 'evolve_task') return !['read', 'project_read'].includes(args?.action);",
      "  if (name === 'evolve_sleep') return !['status', 'pause', 'complete'].includes(args?.action);",
      "  if (name === 'evolve' && args?.action === 'plugin') return !['list', 'doctor', 'validate'].includes(args?.op);",
      "  if (name === 'evolve' && args?.action === 'rules') return ['revert', 'mark'].includes(args?.op);",
    ].join('\n'));
  }
  return code;
}
