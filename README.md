# Evolve PTC 0.5.0

[简体中文](README.zh.md) · [Builds](https://github.com/kkdykksk/dsh-evolve-ptc/actions/workflows/check.yml) · [Integration notes](docs/INTEGRATION.md)

Choose a preset per DeepSeek Harness session. **Evolve** extends official PTC with a task ledger, evidence checks, feedback rules and a plugin creation workflow. **Deep PTC 3.5.0** provides interactive cards, Deep Group, virtual DSH, project rules and skill management. The full build registers both presets and their separate settings. Each retains its own commands, state and task semantics.

## Install

Download `evolve-ptc-packages` from the successful Actions run for the commit you want. Extract the ZIP, verify SHA256SUMS and back up your profile.

| Situation | Archive |
| --- | --- |
| Fresh desktop profile with both presets | `full/dsh-evolve-ptc-0.5.0.tgz` |
| Already running Deep, or only need Evolve | `standalone/dsh-evolve-ptc-0.5.0.tgz` |
| Original upstream for a separate comparison profile | `reference/dsh-deep-ptc-mode-3.5.0.tgz` |
| dsh-TUI with its original Deep 3.5.0 dependency | `terminal/dsh-deep-ptc-tui-3.5.0-tui.tgz` |

Install just one Evolve archive through the DSH plugin manager. Both variants share a package ID and version. The full build includes Deep, so keep the original Deep provider in a different profile. Full and terminal builds require DSH RC from 0.3.0-rc.1 and Node `^24.22.3 || >=26.13.1`. Standalone keeps Node ≥22.15 and DSH ≥0.2.2-rc.1.

```js
plugin_manager({ action: "install_bundle", target: "/absolute/path/full/dsh-evolve-ptc-0.5.0.tgz" })
```

Restart DSH, reload the web client and choose a preset in a new session. Linking the repository root installs standalone. Linking `dist/full` installs the full build. Keep linked directories in place.

## Run a development task

1. Create an `evolve_task` card with an objective, constraints and acceptance criteria. Set `require_evidence: true` for mandatory evidence.
2. Track jobs, agents, files, SSH and tools in the side panel. Pausing or cancelling an Evolve card leaves running processes untouched.
3. Check each result with evidence. The panel uses the revision it originally displayed. When another window changes the card, review its new contents before resubmitting your draft.
4. Use `/evolve-status` for progress or `/evolve-handoff` for a Markdown summary capped at 4096 characters. Review before sharing. Common credential patterns are masked heuristically.
5. Complete the task to append a record and optional feature to `PROJECT-CARDS.md`. A retry reuses the existing entry.

The `evolve` plan, note, phase, check, reflect, rules, plugin and override actions remain available. Interruptible questions keep option IDs for late answers. Long foreground commands can move to jobs. Sleep requires the host goal service. Provider model selection and reasoning budgets remain host decisions.

## Build and diagnose

Use Node 24.22.3 and system tar for the complete build.

```sh
npm ci --ignore-scripts
npm run doctor -- --json
npm run doctor -- --preset test/fixtures/ptc-0.3.0-rc.5.patch.yml
npm run check
npm test
npm run test:tui
npm run bundle
```

Packages and checksums appear in `dist/packages`. The doctor runs offline by default. Pass `--port <port>` to query local registration. Run `node dist/full/bin/doctor.mjs --port <port> --json` to check the full distribution. Errors set exit code 1. A persistent `FILE_BUSY` after a crash can indicate an abandoned lock. Confirm that no writer is active and back up data before handling it.

[Local acceptance checklist in Chinese](docs/LOCAL-ACCEPTANCE.zh.md) · [Evolve internals](docs/DETAIL.md) · [Deep PTC guide](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/blob/91794f295644d8c090e8ad0de156c61660ff9889/README.md)

## Configuration

Settings override defaults. The file `$DSH_HOME/evolve/config.json` takes precedence over both. Setting `EVOLVE_ROOT` moves state and the override file into that directory. Restart after editing the file. WSL, Zsh and Windows-native Bash mapped executors require `danger-full-access`. Choose an executor compatible with your existing sandbox policy.

| Key | Default | Meaning |
| --- | --- | --- |
| `foregroundSeconds` | 30 (5–600) | foreground command / single-wait ceiling, commands promote to a background job |
| `strictSurface` | true | omit extra creation rows while keeping core tools |
| `waitGuards` | true | master switch for the wrappers |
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

