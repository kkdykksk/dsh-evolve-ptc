# Evolve PTC 0.6.3

[简体中文](README.zh.md) · [Builds and previews](https://github.com/kkdykksk/dsh-evolve-ptc/actions/workflows/check.yml?query=branch%3Afeat%2Fevolve-deep-3.5) · [Integration guide](docs/INTEGRATION.md) · [Live acceptance checklist](docs/LOCAL-ACCEPTANCE.zh.md)

Start one **Evolve PTC** session in DeepSeek Harness. Use task and question cards, Deep Group, skill management and a virtual DSH alongside Evolve's ledger, evidence checks, feedback rules and handoff. The integrated engine is based on [Deep PTC 3.7.0](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/tree/1b78b31ee055f9cde9ae7e270f1bf1b3664f2347). The desktop plugin registers a single preset, `evolve-ptc`, with one settings namespace, `evolve-ptc-settings`.

## Install

The desktop shows one reminder on first use after installation or an update. In Deep Group → Agents & work, check concurrency (default 4, capped by DSH) and agent access (read-only by default). Settings → Evolve PTC covers the shell, foreground command threshold, ledger retention and skill retention. The reminder lists defaults and leaves saved settings and session permissions intact.

Download `evolve-ptc-packages` from the successful Evolve checks run for your commit. Extract the ZIP and check your archive against `SHA256SUMS`. Import `desktop/dsh-evolve-ptc-0.6.3.tgz` in the desktop manager. For dsh-TUI, use `terminal/dsh-evolve-ptc-0.6.3-tui.tgz` in a separate profile. Both packages include the backend. Use a DSH RC from 0.3.0-rc.1 onward and Node.js `^24.22.3 || >=26.13.1`.

**Back up your profile, state and project cards before upgrading.** Try a fresh profile first. Keep the original Deep plugin in a separate profile because some routes, events and storage are shared. This release keeps Evolve's existing preset and settings IDs. It does not convert the old `deep-ptc` sessions or separate settings from 0.5.0. Retain the original profile for those sessions and for rollback. When comparing versions, isolate state roots and workspaces.

Desktop users can also supply the absolute path to the plugin manager tool.

```js
plugin_manager({ action: "install_bundle", target: "C:/path/desktop/dsh-evolve-ptc-0.6.3.tgz" })
```

Restart DSH, refresh the page and start an Evolve PTC session. Check the loaded package version, availability of configuration forms and host logs if the five tabs are missing.

## Review the plan before approving work

The task card asks the model for 2–6 ordered **Execution steps** (S) and 1–3 **Deliverables** (D) in your language. Each deliverable describes the proposed content and format. Use **Request changes** to comment on individual items. These previews can vary within scope. Material changes to direction or scope require approval on an adjustment card. Only goals and acceptance checks require verdicts. Existing cards and the separate `evolve_task` checklist keep working.

## Find a setting

| Tab | Controls |
| --- | --- |
| Basic | Execution environment, shell discovery, WSL distribution, creative mode, virtual DSH, Deep Group, sounds, notifications, appearance and diagnostics |
| Skills | Retention during compaction, refresh, filtering, model visibility and locked dependencies |
| Cards | Conversation cards, questions, tasks, sleep, project proposals, DSH Go, notification answers and workspace cards |
| Deep Group | Text-only CLI assistance, ratings, costs, notes, domain scores and CLI paths |
| Developer | Live diagnostics, timeouts, interruptions, polling, corrections, rules, ledger, plugin workspace, snapshots and rollback |

Search by label or key, e.g. `taskSystem`, `groupCliPaths` or `hardBlockAfter`. Enter focuses the result and Escape clears the search. The tab bar supports arrow keys, Home and End. Drafts survive tab changes. The environment, CLI path, member rating and developer forms save separately and reject stale drafts. Existing sessions and jobs retain their execution environment.

In Developer, refresh the last registered question and task tools. If the form and the active rows differ, review parent switches, tool overrides, registration errors, safe mode and any competing Deep plugin. A running session may still use its previous generation.

## Run a development task

Ask for a bug fix with a regression test. Confirm the built-in `task` card before starting. Parent switches suspend their dependents while retaining their values. Turning off question cards returns questions to Evolve's timed tool unless it was disabled. A persistent pause needs an explicit resume even after a pending answer or task confirmation.

Select authorized CLI and API models in the session Deep Group panel. Set permission and concurrency limits there. Ratings and text-only assistance do not grant delegation rights. OpenCode supports Plan for discussion and Build for authorized execution. It is excluded from strict read-only consultation, summaries and automatic reviews. Refresh discovery after installing a CLI or changing accounts.

### File-backed checklists and handoff

Use the following workflow when you want a file-backed checklist. Interactive tasks and Evolve checklists have separate records. Choose one tracker for each task.

1. Create an `evolve_task` card with an objective, constraints and acceptance criteria. Set `require_evidence: true` for mandatory evidence.
2. Track jobs, agents, files, SSH and tools in the side panel. Pausing or cancelling an Evolve card leaves running processes untouched.
3. Check each result with evidence. The panel uses the revision it originally displayed. When another window changes the card, review its new contents before resubmitting your draft.
4. Use `/evolve-status` for progress or `/evolve-handoff` for a Markdown summary capped at 4096 characters. Review before sharing. Common credential patterns are masked heuristically.
5. Complete the task to append a record and optional feature to `PROJECT-CARDS.md`. A retry reuses the existing entry.

The `evolve` plan, note, phase, check, reflect, rules, plugin and override actions remain available. Interruptible questions keep option IDs for late answers. Long foreground commands can move to jobs. The evolve_sleep tool requires the host goal service. Provider model selection and reasoning budgets remain host decisions.

## Build and diagnose

```sh
npm ci --ignore-scripts
npm run doctor -- --json
npm run doctor -- --preset test/fixtures/ptc-0.3.0-rc.5.patch.yml
npm run check
npm test
npm run test:tui
npm run bundle
```

The build uses Node.js 24.22.3 and system tar. Outputs go to `dist/packages`. The offline doctor checks exports, default environment and override keys. With DSH running, use `node dist/full/bin/doctor.mjs --port <port> --json` for registration and integration diagnostics. Exit code 1 indicates an error.

## Evolve configuration

Settings override defaults. The file `$DSH_HOME/evolve/config.json` takes precedence over both. Setting `EVOLVE_ROOT` moves state and the override file into that directory. Restart after editing the file. Choose an executor compatible with your existing sandbox policy.

| Key | Default | Meaning |
| --- | --- | --- |
| `foregroundSeconds` | 30 (5–600) | foreground command / single-wait ceiling, commands promote to a background job |
| `strictSurface` | true | omit additional Evolve creation rows while keeping core tools |
| `waitGuards` | true | Evolve wait policy. The integrated engine retains its baseline guards |
| `maxPauseSeconds` | 5 (1–60) | reject longer foreground sleeps/timers |
| `askTimeoutSeconds` | 30 (5–600) | timed-question ceiling, `-1` is rejected by the runtime guard while `waitGuards` is on |
| `abortOnUserInput` | true | end the current wait when the user inserts a message |
| `maxPollsPerProgram` | 3 (1–20) | cap polls of one background job inside a single `run_code` program |
| `correctiveBlocks` | true | 0.1.x detector gate (independent of wait guards) |
| `hardBlockAfter` | 3 (2–8) | repeat-failure escalation |
| `processInjection` / `injectionEvery` / `stallSeconds` | true / 1 / 240 | legacy injection & detector settings |
| `rulesInjection` / `maxRules` | true / 8 | rule-store injection |
| `creationMode` / `pluginWorkspace` / `autoRollback` / `snapshotBeforeInstall` | true / "" / true / true | creation mode |
| `ledgerRetentionDays` | 14 | ledger retention |
| `environment` | auto | `auto / wsl / powershell / zsh / bash`, `auto` = PowerShell on Windows, Zsh on macOS, Bash on Linux |
| `wslDistribution` | "" | WSL distribution name (only for `environment: wsl`, validated) |
| `shellExecutable` | "" | custom Bash executable for Windows-native `bash` |

> ⚠️ Do not hand-edit `profiles/<profile>/cordis.patch.yml`: the host rewrites it wholesale on restart.
