# Evolve PTC mode — DeepSeek work contract

This mode derives the official PTC preset, inherits its tool surface and call interface, and replaces only
the persona with a work contract. 0.4.0 replaces the official ask row with its own same-named
`ask_user_question` tool and adds `evolve_task`, `evolve_sleep` and the retained 0.1.x `evolve` tool.
Wait limits are enforced by runtime code, not prose.

## Contract

- DeepSeek identity, unlimited token budget, strongest model with the full chain of reasoning; never skip
  reads, commands, verification or cross-checks to save tokens, compute or time.
- Exhaustive reading → real execution → read-back verification → report with paths, evidence and open items.
- Complex inferences are cross-checked with multiple AI tools and a team of multi-agent subagents.
- Time tiers: ≤5 min do it; 5–20 min announce a short plan and continue without waiting for approval;
  >20 min or irreversible/system changes require explicit approval; ambiguous intent means ask first.

## Code-enforced waits

- Shell rows: `promoteOnTimeout` turns a foreground command into a background job at `foregroundSeconds`.
- `tool-jobs`: single-wait default and cap clamped to the foreground budget.
- `ask_user_question`: the official `tool-ask-user` row is removed and `dsh-evolve-ptc/ask-tool` registers
  the same-named tool; timeouts are capped by `askTimeoutSeconds`, return `pending` and leave the card
  answerable, and a user message closes the wait early. `timeout: -1` is rejected while `waitGuards` is on.
- `tools/pre-execute` inspects timeouts, but the host freezes `exec.arguments`, so a rewrite cannot land;
  `tools/guard` rejects long sleeps, long `run_code` timers, infinite questions, the `timeoutMs` / `timeout`
  aliases and over-budget waits; `tools/execute` arms a schema-safe deadline for wait-type tools; a user
  message ends the current wait immediately.

Configure in Settings or `$DSH_HOME/evolve/config.json` — the code default is `~/.dsh/evolve/config.json`,
and the local installer sets `DSH_HOME=C:\dsh-home`. Keys: `foregroundSeconds`, `maxPauseSeconds`,
`askTimeoutSeconds`, `waitGuards`, `abortOnUserInput`, `strictSurface`. Restart DSH after editing the
override file. Run `node scripts/check.mjs` for the local self-check.

## 0.4.0 — execution environments / interruptible interaction / cards / local routes

- **Execution environments**: `environment` accepts `auto / wsl / powershell / zsh / bash`. `auto` resolves
  to PowerShell on Windows, Zsh on macOS and Bash on Linux. PowerShell keeps the host sandbox; WSL, Zsh and
  Windows-native Bash rewrite the executor argv (`wsl.exe --exec bash -lc`, `zsh -lc`, `bash -c`) and only
  run with `danger-full-access` (other sandbox modes are refused). `environment-row` injects the resolved
  environment into the system prompt. Keys: `environment`, `wslDistribution`, `shellExecutable`.
- **Ask / task / sleep tools**: ask tool as above; `evolve_task` manages task cards (`create / update /
  read / check / complete` plus `project_read / project_card`), numbers acceptance items `A1…`, requires
  every acceptance item done before `complete`, and writes `PROJECT-CARDS.md` to the workspace;
  `evolve_sleep` (`start / status / pause / resume / complete`) drives a host goal through `ctx.goals`. Answers arriving after the ask timeout are enriched with the original option ids before the host stores the reply (`option_ids: true`, `answer_ids`, `selected_options`); the sidebar task-card section polls `/evolve-ptc/task/view` for objective, constraints, acceptance and evidence.
- **Local HTTP routes**: `/evolve-ptc/status`, `/evolve-ptc/task/view`, `/evolve-ptc/task/check`,
  `/evolve-ptc/project/cards`, `/evolve-ptc/cards/received` are exact routes with `auth: 'anonymous'`,
  CORS `*`, OPTIONS 204 and a 64 KB POST body limit; loopback use only. On host 0.2.2-rc.5 the
  `dsh-client-connection` hook rejects cross-origin `Origin` headers with 403 from `webserver/authorize`, so
  same-origin pages and local clients without an `Origin` header can call them, other-origin pages cannot.
- **Host compatibility**: tool outputs declare `{ type: 'json' }` (the host rejects `{ type: 'object' }`
  without an explicit boolean `additionalProperties`); plugin `apply` awaits its fiber and returns
  nothing (`Invalid effect` otherwise); `ctx.effect` callbacks are wrapped as `() => () => cleanup()`
  because Cordis calls the callback immediately to obtain the disposer.
- **Regression**: `test/features-regression.mjs` adds 60 checks for these modules; the ten-section
  `node scripts/check.mjs` passes (derive 25, waits 122, runtime-waits 16, GUI 5, features 60).

## 0.3.0 hardening

A static pause linter ignores strings, comments, heredocs and background jobs while catching compound
sleeps, endless waits and nested shell programs. A user message ends a wait only when its source is the
user; an unread message blocks another `job_output` wait, and one `run_code` program may poll a job only
`maxPollsPerProgram` times. Before a session resolves, the installed official PTC declaration is checked
once so new sessions inherit upgrades without disturbing existing ones.

## 0.3.1 second pass (remaining bugs)

Per `REMAINING-BUGS-0.3.1.md` §4: all P0, P1 5/7/8/11, BUG-6 static detection plus documentation,
BUG-9/10 kept by design and documented, P2 12/13.

- Regex literals after `if (ok)` no longer misfire; compact durations (`2m30s`), PowerShell timespans
  (`1:30`), `Wait-Job` pipelines and `ForEach-Object` blocks are recognised.
- Blocking child-process calls, string `Atomics.wait` delays, 200000-character sources, `ping -n/-c`
  count waits, synchronous busy-wait and microtask starvation are linted; the non-preemptible nature of a
  running busy loop is documented under Known limitations.
- The structurally dead `applyPatch` call was removed from `pre-execute`; shell capability matching is now
  exact. Five headless GUI-acceptance assertions were added. Case counts: waits 122, derivation 24,
  runtime wait smoke 16.

## 0.3.1 fixes (found by a full self-check)

The 0.3.0 self-check ran the ten `check.mjs` sections, 89 wait regressions and a live instance; what it found
was real, and 0.3.1 fixes it item by item.

**Pause masking** (`lib/pause-lint.mjs`). `maskCode` became the mutually recursive `scanCode(start,
stopAtBrace)` (:265) / `scanString(start)` (:308) pair: a single-line quote still ends at the newline, while
backtick templates and Python triple-quoted strings span lines legally, so examples inside them stay text;
`${…}` interpolation is scanned as code (it used to be invisible to the scanner). `maskCode` itself is at
:258.

**Cross-language veto.** `auto` mode took `Math.max` over the TypeScript and Python passes, so a Python
example inside a TS template turned a legitimate program into a pause. Each pass keeps its own mask and
`blankedByOther` (:416, used at :461/:486/:502) vetoes any hit the other language masks as string content.

**Regex and quote heuristics.** A regex containing a backtick opened a template and blanked the rest of the
file, so real timers after it were missed; one containing `'` did the same through the other language's
string mask. `startsExpression(code, at)` (:246) classifies the position from the previous token, with
`REGEX_PREFIX_CHARS` (:237) and `REGEX_PREFIX_WORDS` (:241); `<` followed by `/` is a JSX closing tag, not a
regex start, and a `'` with letters on both sides (`<p>don't</p>`) is text. `blankedByOther` vetoes only a
closed mask — a mask that runs to EOF is a parse error, not evidence of a pause.

**Dialect pinning.** `dialectFor(tool)` (`lib/waits.mjs:46`) maps `pwsh` / `powershell` to the PowerShell
scan and `bash` / `ops_bash` to POSIX; every other tool keeps `auto` (POSIX + PowerShell, maximum). PowerShell
block comments `<# … #>` and `Start-Job { … }` blocks no longer count as foreground pauses.

**Timer aliases and shell decimals.** `node:timers/promises` bindings were not modelled:
`import { setTimeout as delay }` then `delay(…)`, and `import tp from 'node:timers/promises'` then
`tp.setTimeout(…)`, were never judged; the first argument is now read as the delay. Shell `sleep .5` /
`sleep 0.5` was skipped because of the leading decimal point; it is accepted now.

**Result payloads.** The host validates a successful `value` against the tool output schema
(`additionalProperties: false`). 0.3.0 replaced a timed-out result with one uniform `{pending, reason, tool,
foregroundSeconds, message}` object, so `job_output` (`{text, job}`) and `run_code` (`{logs}`) failed host
validation with `tool … returned invalid output` and the model never saw the advice. `limitFailure(message,
extra)` (`lib/waits.mjs:302`) answers through `{isError: true, …}` with no `value`; only the ask tool's timed
schema may return `{pending, callId, message}`.

**Aliases.** `job_output` reads only `timeout_ms`; `timeoutMs` / `timeout` were silently ignored, which meant
an unlimited wait. `inspectCall` (:98, alias rejection at :119-122) and `guardDecision` now reject both with
a stated reason.

**What actually limits a wait.** The host deep-freezes `exec.arguments` before `tools/pre-execute`, and the
contract excludes input rewriting, so `applyPatch` never lands. Limits come from `tools.guard`'s synchronous
rejections plus derived rows: `tool-jobs` `waitTimeoutMs` / `maxWaitTimeoutMs` = `foregroundSeconds * 1000`
→ 30000 ms, `tool-ask-user` `mode: 'timed'` + `timeout: askTimeoutSeconds` → 30 s (`lib/derive.mjs:325-338`).
Command tools keep the executor timeout (300000 ms measured on this machine); `tools/execute` deadlines cover
only `job_output`, `ask_user_question` and `run_code`.

**Self-check infrastructure** (`scripts/check.mjs`). Ten real sections with `[1/10]` … `[10/10]` banners
(:75/:94/:132/:197/:259/:311/:341/:360/:380/:397; 8–10 used to be bare comments). `nodeBinary()` (:69)
prefers `DSH_NODE`, because Electron's `process.execPath` is the GUI binary. The runtime and wait smoke
sections require a minimum count of positive assertions, so a skipped block fails instead of passing.

**Test false greens.** `runtime-waits-smoke` skipped its whole guard/inbox/claim block when an event was
missing; `test/regression.mjs` exited 0 on failure; `test/derive-regression.mjs` asserted `length >= length`;
`test/runtime-smoke.mjs` recorded a missing `guard2` as OK and had no direct entry point; and
`test/index-regression.mjs` hard-coded `C:\dsh-home\profiles\desktop`, always overrode `EVOLVE_ROOT` and
left its temp directory behind.

**Counts and evidence.** waits 89 (89/89 green), derivation 21, runtime wait smoke 15, runtime smoke 7, index 12,
regression 8; `node scripts/check.mjs --verbose` exits 0. The two new derivation cases are "row removed +
module absent → no row" and "module installed → equivalent row": `tool-skill` resolves its module before
the row is added (`lib/derive.mjs:241-246`, aligned with `tool-cordis`). `test/fixtures/ptc.patch.yml` equals
the installed asar preset byte for byte (7099 bytes, 138 lines, sha256
`838665E063DC8BCAB4CAF24E41EC848373C434DF4262FEB981306944E1CEC7FD`); a real Electron host derives 24
official rows → 25.

**Still missed.** `Atomics.wait(a, 0, 0, '60000')` with a string delay (the argument is erased while
masking), an unimported `foo.setTimeout(…)`, and the watchdog exemption, which inspects only the first
argument.
