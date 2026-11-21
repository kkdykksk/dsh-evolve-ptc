# Evolve PTC mode (`dsh-evolve-ptc`) — 0.3.1

A DeepSeek Harness agent mode that keeps the **official PTC tool surface and call interface** (nothing removed
or renamed; the only addition is the retained 0.1.x `evolve` tool) and replaces **only the persona** with a
work contract. Wait limits are enforced **in code**, not left to the model's good behaviour.

## What changed in 0.3.1 — second pass (`REMAINING-BUGS-0.3.1.md`)

All P0, the agreed P1 subset and P2 were fixed with failing-case-first regression tests:

- **BUG-1 (false positive)**: `if (ok) /re/` after a closing paren is now recognised as a regex start by
  finding the matching `(` and checking the control keyword before it; `f(a) / 2` stays division, so a real
  timer later on the same line is still caught.
- **BUG-2/3 (misses)**: compact durations (`sleep 2m30s`, `1h30m`) and PowerShell timespans
  (`Start-Sleep 1:30`, `-Duration 00:01:30`) are parsed.
- **BUG-4**: `Start-Job { Start-Sleep 60 } | Wait-Job` and `1..3 | ForEach-Object { Start-Sleep 20 }` count
  as foreground pauses; a `Start-Job` block without `Wait-Job` still does not.
- **BUG-5/7/8/11**: blocking child-process calls (`execSync("sleep 60")`, `os.system(...)`,
  `subprocess.run([...])`) are read back from the unmasked source; a string `Atomics.wait` delay is parsed;
  `MAX_SOURCE` is 200000 (100 KB scans in milliseconds); `ping -n/-c` count waits are modelled.
- **BUG-6**: synchronous busy-wait and microtask starvation are rejected statically. The runtime cannot
  preempt an already-running synchronous loop — documented under Known limitations.
- **BUG-12/13**: the structurally dead `applyPatch` call was removed from `pre-execute` (the export stays
  `@deprecated` for its unit test); shell capability matching no longer treats any `shell-tool` row as a
  shell tool.
- **BUG-9/10**: deliberately kept as non-detections to avoid false positives; both are documented.
- Case counts after this pass: waits 122, derivation 24, runtime wait smoke 16, GUI headless acceptance 5,
  runtime smoke 7, index 12, regression 8 — all green.

## What changed in 0.3.1 (fixes for 0.3.0 regressions found by a full self-check)

A full self-check of 0.3.0 — the ten `node scripts/check.mjs` sections, 89 wait regressions, subagent
cross-checks and a live instance — found real defects, not cosmetics:

- **Masking rewritten** (`lib/pause-lint.mjs`): `maskCode` became the mutually recursive `scanCode` /
  `scanString` pair. A single-line quote still ends at the newline, but backtick templates and Python
  triple-quoted strings now legitimately span lines, so the examples inside them (a Python `time.sleep(…)`
  line, a JS timer with a five-digit millisecond value) stay text; `${…}` interpolation is scanned as code,
  closing the inverse hole where a timer hidden inside an interpolation was invisible.
- **Cross-language false positives**: `auto` mode took `Math.max` over the TypeScript and Python passes, so a
  Python example inside a TS template — or a JS timer example inside a Python triple-quoted string — counted
  as a real pause and refused a legitimate `run_code`. Each pass now keeps its own mask and `blankedByOther`
  vetoes any hit the other language treats as string content.
- **Regex and quote heuristics**: a regex containing a backtick (a `const re = …` assignment) used to open a
  template that blanked the rest of the file, hiding the real timers after it; a regex containing `'` did the
  same through the other language's string mask. `startsExpression` now decides whether `/` starts a regex
  from the previous token (`REGEX_PREFIX_CHARS` / `REGEX_PREFIX_WORDS`), `<` followed by `/` (a JSX closing
  tag) is not a regex start, and a `'` between two letters (`<p>don't</p>`) is text. `blankedByOther`
  vetoes only a *closed* mask, so a mask running to EOF is treated as a parse error instead of hiding a
  real pause.
- **PowerShell dialect**: `dialectFor(tool)` pins the parser — `pwsh` / `powershell` are scanned as PowerShell
  only, `bash` / `ops_bash` as POSIX only. Under the old "both dialects, take the maximum" rule, PowerShell
  block comments (`<# … #>`) and `Start-Job { … }` blocks looked like foreground pauses.
- **Timer aliases and shell decimals**: `node:timers/promises` bindings were invisible —
  `import { setTimeout as delay }` then a `delay(…)` call, and a namespace import (`tp`) then
  `tp.setTimeout(…)` (its first argument is the delay), were never judged; both now are. On the shell side
  `sleep .5` / `sleep 0.5` lost the leading decimal point and were ignored; it is now accepted.
- **Result payload contract**: the host validates a successful `value` against each tool's output schema
  (`additionalProperties: false`). 0.3.0 replaced a timed-out result with one uniform
  `{pending, reason, tool, foregroundSeconds, message}` object, so `job_output` (`{text, job}`) and `run_code`
  (`{logs}`) came back as `tool … returned invalid output` and the model never saw the "move it to a
  background job" advice. `limitFailure()` now answers through the `isError` channel without a `value`; only
  `ask_user_question`'s timed schema may return `{pending, callId, message}`.
- **`job_output` camelCase aliases**: the host reads only `timeout_ms`, so `timeoutMs` / `timeout` were
  silently ignored — an unlimited wait. Both are now rejected by `inspectCall` and `guardDecision` with the
  reason spelled out.
- **Argument rewriting does not work on the host** (important): the host deep-freezes `exec.arguments` before
  `tools/pre-execute`, and the contract excludes input rewriting, so `applyPatch` can never land. What
  actually limits waits is `tools.guard`'s synchronous denial plus the derived row config (`tool-jobs`
  `waitTimeoutMs` = 30000, `tool-ask-user` `mode: timed` + `timeout: 30`). Command tools take their timeout
  from the executor configuration (300000 ms measured on this machine), so a plugin cannot inject 30 s;
  `tools/execute` deadlines exist only for `job_output`, `ask_user_question` and `run_code`.
- **Self-check honesty** (`scripts/check.mjs`): there are really ten sections now, each printing its own
  `[N/10]` banner (sections 8–10 were bare comments under a `[N/7]` count). `nodeBinary()` runs subprocesses
  — `DSH_NODE` first, then `process.execPath` only when it is really `node`, because Electron's `execPath` is
  the GUI binary. The runtime and wait smoke sections assert a minimum number of positive assertions, so an
  event missing and the whole block skipped now fails instead of passing.
- **Test false greens fixed**: `runtime-waits-smoke`'s `if (guard && inbox && claimed)` silent skip,
  `test/regression.mjs` exiting 0 on failure, `test/derive-regression.mjs`'s `length >= length` tautology,
  `test/runtime-smoke.mjs`'s `guard2?.()` (a missing guard was recorded as OK) and its missing direct entry
  point, and `test/index-regression.mjs`'s hard-coded `C:\dsh-home\profiles\desktop`, unconditional
  `EVOLVE_ROOT` override and leaked temp directory.
- **Case counts**: waits 89 (89/89 green), derivation 21, runtime wait smoke 15, runtime smoke 7
  (independently runnable), index 12, regression 8; `node scripts/check.mjs --verbose` is green with exit 0.
- **Upstream evidence**: `test/fixtures/ptc.patch.yml` is byte-identical to
  `@deepseek-ai/dsh-web-app/presets/ptc.patch.yml` inside the installed asar (7099 bytes, 138 lines, sha256
  `838665E063DC8BCAB4CAF24E41EC848373C434DF4262FEB981306944E1CEC7FD`); a real Electron host derives 24
  official rows → 25, while pure Node falls back to the fixture (`EVOLVE_PTC_UPSTREAM`).

## What changed in 0.3.0 (learned from `dsh-deep-ptc-mode`)

- **Static pause lint rewritten** (`lib/pause-lint.mjs`): shell source is split into simple commands, so
  `sleep` inside strings, comments, heredocs, background `&` and `Start-Job` blocks is not a false
  positive; `sleep 2m 30s`, `sleep infinity`, `timeout /t -1` and nested `bash -c` / `pwsh -Command` are
  caught. `run_code` programs are masked before scanning, with constant aliases, `setInterval`,
  `Atomics.wait` and Python `time.sleep` / `asyncio.sleep` recognised.
- **Real user messages only**: an inserted system message no longer ends a wait. While a user message is
  unread, a new `job_output(wait: true)` is refused; the job keeps running and its completion still wakes
  the agent. `agent/inbox/claimed` clears the unread mark, with a TTL fallback.
- **Poll cap**: `maxPollsPerProgram` (default 3) refuses busy-polling one job inside a single `run_code`
  program. `timeout: 0` and other non-positive question timeouts are now rejected too.
- **Upstream checked before a conversation resolves**: `agentPresets.resolve` is wrapped (once, with a
  5 s cap and a disposer) so a new or resumed session inherits an upgraded official PTC declaration, while
  existing sessions keep the host's leased preset generation. No polling timer.
- **Contract**: added a visible-progress obligation (state intent before the first tool call, report
  findings/thoughts/next steps every 1–2 steps, hypotheses and dead ends included).

| | Official PTC | This mode |
| --- | --- | --- |
| Tool surface | `ptc.patch.yml` as shipped | inherited row for row; nothing removed or renamed, plus the 0.1.x `evolve` tool the runtime registers (24 official rows → 25) |
| Persona | "You are a coding agent powered by {{model}}" | a DeepSeek work contract |
| Waiting | prose guidance | command / job / question tools wrapped by runtime policies |

## The work contract

`lib/persona.mjs` builds the only replacement persona. Its obligations:

- **Identity & budget** — the agent is DeepSeek, uses the strongest available model with the full chain of
  reasoning, and has an **unlimited token budget**. Skipping reads, command execution, verification or
  cross-checks "to save tokens" is forbidden; compute, time, tool calls and subagents are equally unlimited.
- **Read → execute → verify** — exhaustive reading first, real command output as evidence, read-back after
  every change, and a closing report with changed paths, verification evidence and open items.
- **Maximum-depth reasoning** — explicit assumptions, counter-examples and edge cases; complex inferences
  must be cross-checked with **multiple AI tools and a team of multi-agent subagents/workflows**, not one
  linear guess.
- **Time-tiered execution** — ≤5 min: do it; 5–20 min: state a short plan and **continue without waiting
  for approval**; >20 min, irreversible or system-level changes: state the plan and risks and **wait for
  explicit approval**; when intent is ambiguous, **ask before guessing**.
- **Wait discipline** — mirrors the runtime wrappers below.

## Wait policy (enforced in code)

The runtime row (`dsh-evolve-ptc/runtime`) wraps the official tools through host extension points. Tool
names, parameters and call interfaces are untouched — only synchronous denials, derived row config and
deadlines are added. Argument rewriting is not available to a plugin at all (see 0.3.1).

| Mechanism | What it does |
| --- | --- |
| Derived row configs | shell rows get `enableRunInBackground` + `promoteOnTimeout`; `tool-jobs` gets `waitTimeoutMs` / `maxWaitTimeoutMs` at `foregroundSeconds` (30000 ms at the default); `tool-ask-user` gets `mode: timed` + `timeout` (30 s at the default) |
| `tools/pre-execute` | inspects `timeoutMs` / `timeout_ms` / `timeout` and asks for a clamp — the host freezes `exec.arguments` before this hook, so the rewrite cannot land; the runtime states the intent instead of pretending (0.3.1) |
| `tools.guard` | synchronously rejects long foreground sleeps (> `maxPauseSeconds`), long `run_code` timers, `timeout: -1` questions, and any wait above the budget (also covers frozen arguments) |
| `tools/execute` | arms a deadline on `exec.signal` for `job_output` / `ask_user_question` / `run_code`, restores the upstream signal and never abandons the tool promise; a truncated result is shaped to the tool's output schema (the `isError` channel, or the ask tool's `pending` payload) |
| `agent/inbox/inserted` (+ `claimed`) | immediately ends the current wait when the user inserts a message, so the model reads it first |

A foreground command reaching `foregroundSeconds` (default 30 s, configurable) is **promoted to a
background job by the host itself** (`promoteOnTimeout`), not killed; the model collects it with
`job_output`. Command tools are deliberately not given a signal deadline — aborting them would kill the
process, and their own timeout is owned by the executor (300000 ms measured on this machine), which a
plugin cannot inject: the static pause lint and `tools.guard` are what stop a deliberate foreground wait,
with the executor's timeout as the backstop. Questions use the host's timed mode: a timeout returns
`pending`, not a stalled conversation.

## Derivation and upstream safety

At load time the plugin reads the **official `ptc.patch.yml` declared by the installed Harness**
(`agentPresets.readDocument('ptc')` → packaged spec → last successful snapshot), inherits every row
verbatim, then attaches configuration **by capability** (row id / package name / keyword) instead of
hard-coded ids. Therefore:

- upstream additions, removals and renames are inherited without pinning a copy;
- a capability row that disappears is skipped with a warning — no row is created that points at a
  missing module;
- if the persona row disappears, the runtime injects the same contract through its own
  `systemPrompt.section` (`contractFallback`), so existing sessions keep the contract;
- a derived definition is validated before re-registration; on failure the last good composition is kept,
  and a failed re-registration restores the previous registration.

`strictSurface` (default `true`) keeps the tool surface equal to official PTC plus the runtime row (and
the `evolve` tool that row registers). Set it to `false` to restore the 0.1.x creation-mode rows; those
are added only when the host can resolve their module — `tool-cordis`, and since 0.3.1 `tool-skill`,
resolve `…/package.json` first and skip the row with a note otherwise, so a removed official row never
turns into a row pointing at a missing module. One loose spot remains: shell capability detection
matches `/shell[-_]?tool/i` against the row id and package name, so any row containing `shell-tool` is
treated as a shell row.

## Install

```bash
plugin_manager({ action: "install_bundle", target: "<absolute path to this directory>" })
# or
dsh plugin --profile <profile> add <absolute path to this directory>
```

A local directory install is a **link**: edits take effect on reload, replacing an installed version
requires an app restart. Check `application: "applied"` and `$DSH_HOME/evolve/status.log`, then start a
new conversation and pick the mode in the selector. Uninstall with
`plugin_manager({ action: "remove_bundle", target: "dsh-evolve-ptc" })`.

## Configuration

Priority: schema defaults → `evolve-ptc-settings` row in `cordis.patch.yml` (or the settings card) →
**the local override file** `$DSH_HOME/evolve/config.json`. The code default for `DSH_HOME` is `~/.dsh`,
so the file is `~/.dsh/evolve/config.json`; the local installer sets `DSH_HOME=C:\dsh-home`, which is why
that path shows up as `C:\dsh-home\evolve\config.json` on this machine. Every value is clamped; bad
values fall back to defaults. Restart DSH after editing the override file.

```json
{ "foregroundSeconds": 45, "maxPauseSeconds": 3, "askTimeoutSeconds": 60 }
```

| Key | Default | Meaning |
| --- | --- | --- |
| `foregroundSeconds` | 30 (5–600) | foreground command / single-wait ceiling; commands promote to a background job |
| `strictSurface` | true | keep the tool surface verbatim; no creation-mode rows |
| `waitGuards` | true | master switch for the wrappers |
| `maxPauseSeconds` | 5 (1–60) | reject longer foreground sleeps/timers |
| `askTimeoutSeconds` | 30 (5–600) | timed-question ceiling; `-1` is rejected |
| `abortOnUserInput` | true | end the current wait when the user inserts a message |
| `maxPollsPerProgram` | 3 (1–20) | cap polls of one background job inside a single `run_code` program |
| `correctiveBlocks` | true | 0.1.x detector gate (independent of wait guards) |
| `hardBlockAfter` | 3 (2–8) | repeat-failure escalation |
| `processInjection` / `injectionEvery` / `stallSeconds` | true / 1 / 240 | legacy injection & detector settings |
| `rulesInjection` / `maxRules` | true / 8 | rule-store injection |
| `creationMode` / `pluginWorkspace` / `autoRollback` / `snapshotBeforeInstall` | true / "" / true / true | creation mode |
| `ledgerRetentionDays` | 14 | ledger retention |
| `environment` / `wslDistribution` / `shellExecutable` | auto / "" / "" | environment hints |

> ⚠️ Do not hand-edit `profiles/<profile>/cordis.patch.yml`: the host rewrites it wholesale on restart.

## Retained 0.1.x capabilities

The `evolve` tool (`status` / `plan` / `note` / `phase` / `check` / `reflect` / `rules` / `plugin` /
`override`), the JSONL task ledger, four detectors with a write-only hard block, the versioned rule store
and creation mode still work exactly as before. They are independent of the new contract and wait guards.

## Self-check

```bash
node scripts/check.mjs     # or: npm test
```

Ten sections, each printing its own `[N/10]` banner: manifest / patch YAML / **real derivation against the
installed upstream preset** / state layer and detectors / client shape / creation mode end-to-end /
runtime smoke / all-source syntax / locale symmetry / regressions. The runtime and wait smoke sections
assert a minimum number of positive assertions, so a section whose event is missing fails instead of
passing silently, and subprocesses go through `nodeBinary()` (`DSH_NODE` first — Electron's
`process.execPath` is the GUI binary).

Case counts: `test/waits-regression.mjs` 122, `test/derive-regression.mjs` 24 (upstream rename/removal/
addition, the three `strictSurface` variants, "row removed + module absent → no row" versus "module
installed → equivalent row", and the `shell-tool-queue` false-match guard), `test/runtime-waits-smoke.mjs`
16, `test/gui-acceptance.mjs` 5 (headless equivalents of the three GUI checks), `test/runtime-smoke.mjs`
7 (independently runnable, real exit code), `test/index-regression.mjs` 12 (including the pre-resolve
upstream check) and `test/regression.mjs` 8. `node scripts/check.mjs --verbose` is green with exit 0.

Outside Electron the derivation falls back to `test/fixtures/*.patch.yml`; point `EVOLVE_PTC_UPSTREAM` at
the real file in CI. 0.3.1 re-checked the fixture against the installed asar: `test/fixtures/ptc.patch.yml`
and `@deepseek-ai/dsh-web-app/presets/ptc.patch.yml` are byte-identical (7099 bytes, 138 lines, sha256
`838665E063DC8BCAB4CAF24E41EC848373C434DF4262FEB981306944E1CEC7FD`), and derivation inside a real
Electron host produces 24 official rows → 25.

## Known limitations

- Client-side changes need a page refresh; replacing an installed version needs an app restart. A link
  install reloads the new code, but a **running instance keeps the old logic** until reload or restart —
  the 0.3.1 self-check caught a stale instance still emitting the over-long payload (`invalid output`).
- `tools/execute` deadlines rely on the tool honouring `exec.signal`; command tools are excluded by design
  so a wait cannot kill a long-running process.
- A command's foreground timeout is owned by the executor (`300000 ms` measured here) and **cannot be
  injected by the plugin**: the host deep-freezes tool arguments and forbids input rewriting; `dsh-tool-pwsh`
  exposes no `timeoutMs` config. The plugin can only reject explicit long pauses statically and rely on the
  executor's `promoteOnTimeout`. The lint now scans up to 200000 characters (100 KB in milliseconds), so
  long sources are no longer truncated. Blocking child-process calls (`execSync("sleep 60")`,
  `os.system("sleep 60")`, `subprocess.run([...])`), `ping -n/-c` count waits, compact durations
  (`2m30s`), PowerShell timespans (`1:30`), `Wait-Job` pipelines and `ForEach-Object` blocks are all
  recognised.
- **Synchronous busy-wait cannot be preempted** (BUG-6): `while (Date.now() < end) {}` and
  `while (true) { await Promise.resolve(); }` are now rejected statically, but a busy loop that starts
  blocks the JS event loop, so the `tools/execute` deadline cannot fire until the program returns —
  an abort cannot interrupt already-running synchronous code. A real fix requires a host executor timeout
  or worker isolation; this is out of the plugin's reach.
- Deliberate non-detections (kept by design to avoid false positives): an unimported `foo.setTimeout(…)`
  and a bare `await sleep(60000)` are not judged (BUG-9); only global timers and explicit
  `node:timers/promises` bindings are recognised. The watchdog exemption still looks only at the first
  argument, so `if (false) throw …` inside a callback can slip through (BUG-10) — long timers otherwise
  always exceed the configured threshold.
- Test scripts clean their own temporary directories; `check.mjs` and `index-regression.mjs` also hook
  `process.on('exit')`, so a failed assertion or an interruption still removes them. Interrupted runs of
  older versions could leave `evolve-*` directories under `%TEMP%`.
- `agent/inbox/inserted` is the immediate user-interruption channel; on older hosts without it, the
  `foregroundSeconds` deadline still ends the wait.
- The model's reasoning strength / model choice itself is a contract obligation, not something a plugin can
  force at the provider level.
- Progress reporting is a contract obligation; unlike Deep PTC 2.0.1 there is no runtime "silent step"
  detector yet (the tool surface is deliberately left untouched).
- Deep PTC's two-layer `composedPreset` identity adapter and on-demand tool/skill catalog are intentionally
  not ported: they would change the tool surface this mode promises to preserve.
