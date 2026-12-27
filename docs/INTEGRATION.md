# Dual-preset integration

## Distribution contract

The source root is the independent Evolve plugin. The full build runs two host settings rows and one web entry. Both clients use their own locale and slot IDs. Deep waits for configForms while Evolve can render in read-only mode on a reduced host. Server preset IDs stay `evolve-ptc` and `deep-ptc`. Read the [Chinese acceptance checklist](LOCAL-ACCEPTANCE.zh.md) for the remaining live checks.

The reference source comes from [Deep PTC 3.5.0 at 91794f2](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/tree/91794f295644d8c090e8ad0de156c61660ff9889) under MIT, copyright 2026 lishize20040802-rgb. Its license ships with the full, reference and TUI packages. The two additional PTC test fixtures originate from the same revision.

- `vendor/deep-ptc.lock.json` records the exact commit and Git blob IDs of 284 upstream files. Building fails on missing, modified or extra files in the vendor directory.
- `scripts/build.mjs` copies package allowlists. It adjusts module paths, execution failure matching and internal package filtering in the staging tree. Deep state and event names remain stable. All original package exports are also reachable under `dsh-evolve-ptc/deep` in the full package.
- `scripts/verify-build.mjs` compares generated definitions and reports across two DSH fixtures, ten platform and shell combinations and six feature profiles. It checks exports, server entries and client lifecycle with simulated services.
- CI runs the upstream test suite at its pinned commit. The replay step uses the integrated server files and maps module paths in two test copies. The launcher test injects a simulated child process. Its resolution-only CLI fixture throws if executed.
- `scripts/package.mjs` extracts the four new archives, verifies each packaged file against its source, checks exports and imports the Evolve and integrated Deep entry points. SHA256SUMS covers exactly those archives. A checksum detects file changes and does not authenticate the publisher.
- Upgrades require a reviewed vendor snapshot and lock update, new fixture coverage if appropriate, and a matching CI reference commit. Keep changes to Evolve out of the reference tree.

## Evolve HTTP API

Requests use the host web server under `/evolve-ptc`. Handler registration remains anonymous. Use the same-origin DSH client or trusted local processes on loopback. Keep the server private. No wildcard CORS is granted. POST accepts an application/json object up to 64 KiB. GET endpoints may contain project or session information.

| Method and suffix | Request and behavior |
| --- | --- |
| GET /diagnostics | Runtime registration, generation, effective shell, provider, override keys and last error |
| GET /status | Compatibility endpoint with config and task summaries. Avoid sharing this output |
| GET /task/view | Query `sessionId` to obtain a task, revision and pending IDs |
| POST /task/check | Send `sessionId`, `acceptance_id`, `done`, `evidence` and `expected_revision`. Legacy requests may omit the revision |
| POST /task/control | Send `sessionId`, `expected_revision`, action `pause`, `resume` or `cancel`, optional `reason` and explicit `confirm: true` for cancellation |
| GET or POST /project/cards | Use absolute `cwd` and optional `sessionId`. POST also needs `kind` and `text` |
| GET or POST /cards/received | Use `sessionId`. Receipt history is in memory with limits of 200 sessions, 200 entries per session and 4 MiB total serialized content |

Project requests are scoped to the task workspace when bound. Otherwise the allowed roots come from `EVOLVE_PROJECT_ROOTS` (OS path delimiter), defaulting to the server working directory. Filesystem roots and symlink escapes are rejected. Use the actual project directory instead of a broad parent.

A 409 with `REVISION_CONFLICT` means another writer changed the task. Fetch the new card and reconcile edits before retrying. `INVALID_TASK_STATE` means an action does not match the current lifecycle. `FILE_BUSY` indicates a competing writer or an abandoned lock. A 403 usually means a request failed the origin or workspace check. A 413 indicates excessive body size and 415 indicates the wrong media type.
