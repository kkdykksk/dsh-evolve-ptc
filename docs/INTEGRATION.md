# Single-preset integration

## Ownership and compatibility

The root package and both archives enter through `lib/unified.mjs`. The profile exposes `evolve-ptc-settings` and the registration queue publishes only `evolve-ptc`. The first installation starts asynchronously. Resolution checks for fresher input, with a five-second wait bound. Existing conversations can keep their leased generation. Registration failure attempts to restore the last good definition. Concurrent refresh requests share one queued read. Composition inventory runs outside the publication queue and ignores results from an obsolete generation. A failed host composition can trigger a reduced safe generation. Rows waiting for injection do not count as failed.

- `lib/compose-unified.mjs` extends the derived plugin list and preserves shell integration, approvals and upstream tool overrides. Active question cards handle `ask_user`. Evolve's timed `ask_user_question` is the fallback. Native `task` and file-backed `evolve_task` have independent IDs and lifecycles. Do not mirror confirmations or start both sleep mechanisms.
- `creativeMode` enables the session plugin-development control. `virtualDsh` depends on it. Evolve's `creationMode` governs its own creation operations and `strictSurface` limits additional Evolve rows. The Evolve configuration file only overrides keys from `lib/config.mjs`.
- `scripts/unified-client.mjs` assembles one desktop module from `src/evolve-client.js` and the locked upstream client. Four feature panels and one developer panel share the host form. The terminal adapter skips desktop routes, virtual instances, the mobile mirror and notification layers.
- Internal `/deep-ptc` routes, storage, command and event keys remain stable. Keep the original plugin in a separate profile. No automatic conversion of a Deep session into an Evolve session is attempted.

## Task card previews

Edit `src/task-sections.mjs` for task prefixes, counter recovery and model guidance. The generator copies it into the runtime. `scripts/task-preview.mjs` adapts the locked server, bundled task skill and composed desktop client. The TUI applies the same adapter during staging. The task projection uses cache version 5 and replays record version 1. Old drafts can omit S/D counters. Ordered steps retain insertion order, including after edits and partial adjustments. Neither preview is a completion check or a scope change that can clear a host refusal.

The desktop test suite exercises tool execution, ledger responses, projections, notices and mobile questions. The integrated TUI suite also runs `test/task-preview.tui.mjs`. Chrome checks the waiting dock for new, kept, adjusted and historical cards. The preview artifact includes confirmation and adjustment screenshots for each language and viewport.

## Reproduce and review

[Deep PTC 3.7.0](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/tree/1b78b31ee055f9cde9ae7e270f1bf1b3664f2347) is distributed under MIT, copyright 2026 lishize20040802-rgb. Its license accompanies the engine and the TUI.

1. Run `npm ci --ignore-scripts` with Node.js 24.22.3. Keep `vendor/deep-ptc` unchanged. The build verifies 288 Git blob IDs from `vendor/deep-ptc.lock.json`. Updating the snapshot requires reviewing the reference commit, fixtures, adapter boundaries, CI and lock.
2. Edit the adapters or Evolve source. Run `npm run generate` to regenerate `deep/` and `lib/client.js`. Commit source and outputs. `npm run check` rejects drift and extra generated files.
3. Run `npm test` for the Evolve suite including host lifecycle and React settings. `npm run test:unified` selects those integration suites. Run `npm run test:tui` for the reference terminal adapter.
4. Run `npm run bundle`. The verifier compares normalized engine outputs and reports for two RC fixtures, ten platform and environment combinations and six feature profiles. It checks the final Evolve rows, intentional tool replacements, IDs, module resolution and client lifecycle. These are derivation cases. The integrated TUI suite runs before packaging. Extraction checks every packaged file against its staged source, resolves exports and imports each entry point. SHA256SUMS covers the two tgz files as distributed. BUILD.json records the revision and engine version. Each CONTENTS.sha256 lists the extracted paths and file contents relative to package/. The archive-parity job requires these manifests to match across Linux and Windows independently of tar and gzip metadata.
5. In CI, the original desktop suite runs at the pinned commit. Its launcher uses a placeholder CLI for path resolution and simulates child processes. A disposable checkout then receives the integrated server and generated UI. `scripts/prepare-replay.mjs` adjusts the identities, package checks, browser globals, Evolve sidebar, added panel and form, and stricter stale-draft handling. Both runs execute every desktop test file. Keep these results separate.
6. `scripts/browser-check.mjs` renders the generated UI in Chrome with React DOM and simulated DSH services. The separate `evolve-ptc-settings-previews` artifact contains all five tabs for both languages in 1024 px light and 360 px dark viewports. See the browser job for isolated tooling and font setup. Use the [live checklist](LOCAL-ACCEPTANCE.zh.md) for actual DSH, SSH, CLI and OS integrations.

## Evolve HTTP API

Requests use the host web server under `/evolve-ptc`. Handler registration remains anonymous. Use the same-origin DSH client or trusted local processes on loopback. Keep the server private. No wildcard CORS is granted. POST accepts an application/json object up to 64 KiB. GET endpoints may contain project or session information.

| Method and suffix | Request and behavior |
| --- | --- |
| GET /diagnostics | Runtime registration, generation, effective shell, provider, competing preset, override keys and last error. Compare integration.features with integration.published for the last registered tool rows |
| GET /status | Compatibility endpoint with config and task summaries. Avoid sharing this output |
| GET /task/view | Query `sessionId` to obtain a task, revision and pending IDs |
| POST /task/check | Send `sessionId`, `acceptance_id`, `done`, `evidence` and `expected_revision`. Legacy requests may omit the revision |
| POST /task/control | Send `sessionId`, `expected_revision`, action `pause`, `resume` or `cancel`, optional `reason` and explicit `confirm: true` for cancellation |
| GET or POST /project/cards | Use absolute `cwd` and optional `sessionId`. POST also needs `kind` and `text` |
| GET or POST /cards/received | Use `sessionId`. Receipt history is in memory with limits of 200 sessions, 200 entries per session and 4 MiB total serialized content |

Project requests are scoped to the task workspace when bound. Otherwise the allowed roots come from `EVOLVE_PROJECT_ROOTS` (OS path delimiter), defaulting to the server working directory. Filesystem roots and symlink escapes are rejected. Use the actual project directory instead of a broad parent.

A 409 with `REVISION_CONFLICT` means another writer changed the task. Fetch the new card and reconcile edits before retrying. `INVALID_TASK_STATE` means an action does not match the current lifecycle. `FILE_BUSY` indicates a competing writer or an abandoned lock. A 403 usually means a request failed the origin or workspace check. A 413 indicates excessive body size and 415 indicates the wrong media type.
