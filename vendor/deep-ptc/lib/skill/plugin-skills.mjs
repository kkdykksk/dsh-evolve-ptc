// The plugin's own skills: id and model-facing description.
//
// A file of its own on purpose: after a live update, modules of the previous version may still be in
// memory (scripts/check-live-update.mjs), so new names never join an existing file.

/** `[id, description]` pairs; the body lives in lib/skill/bundled-skills/<id>.md and is registered as deep-ptc-<id>. */
export const PLUGIN_SKILLS = [
  ['question-cards', 'Ask focused choice and text questions, handle chat interruptions and interpret explicit, versioned card answers.'],
  ['task-cards', 'Use the Deep PTC task workflow for work requests: scope, confirmation, adjustment, evidence, pause and cancellation.'],
  ['sleep', 'Confirm and operate a Deep PTC unattended run within one task version, round budget and testing allowance.'],
  ['group', 'Coordinate Deep Group member cards, delegated tasks, CLI approvals, handoffs and evidence.'],
  ['dsh-operations', 'Navigate DSH and Deep PTC: choose tools, skills, cards, task state or profiles; distinguish waiting for an answer from a lasting task pause, check Deep Group handoffs and recovery.'],
  ['clean-code', 'Design, refactor or review readable code. Trace recurring bugs to their source, clarify ownership and invariants, remove duplicate rules and verify behavior.'],
  ['code-video-3d', 'Create or critique code-driven video, animation and 3D models. Plan shots, geometry, materials, lighting, composition, camera motion, timing and final render checks.'],
  ['local-web-testing', 'Verify a local web interaction in a real browser: check real clicks, duplicate submissions, SSE updates and visible outcomes with Playwright.'],
  ['frontend-design', 'Build frontend pages with reliable interaction states: React 19, narrow screens, forms, session switching and stale requests. Includes a runnable query page.'],
  ['ui-visual-design', 'Give an interface a deliberate look: reuse the existing design system, define colour, type and spacing variables with light and dark themes, set hierarchy, keep layouts from jumping, avoid template looks, and self-check; includes a runnable variables and components page.'],
  ['primary-source-research', 'Check claims, numbers, versions and citations against primary sources; includes an HTML passage locator.'],
  ['office-delivery', 'Deliver editable Office outputs with cross-file reconciliation; includes a CSV to Excel and Word monthly report generator.'],
  ['scientific-figures', 'Turn experimental data into scientific figures, statistics tables and ui_card results, handling units, error bars and missing values.'],
  ['windows-wsl', 'Work across Windows and WSL: path mapping and Chinese paths, interop, PowerShell 5.1 pitfalls, encodings and line endings, localhost between the two sides, file locks.'],
  ['dsh-plugin-dev', 'Develop DSH plugins: RC program bindings, step timing, incremental prompts, session-store projections, React slots and build verification.'],
  ['virtual-dsh-testing', 'Test plugin, preset, skill or configuration changes in a virtual DSH with the virtual_dsh tool: start with a built package, check it loaded, exercise the behavior in the browser or with the user, iterate, report and clean up.'],
  ['tool-evaluation', 'Evaluate whether an agent picks the right tool, fills its arguments and finishes the task: fixed cases, machine-checkable results, comparing two versions.'],
];
