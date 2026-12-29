# Deep PTC mode

[中文](README.zh.md) · MIT · [Desktop and web 3.7.0](https://www.npmjs.com/package/dsh-deep-ptc-mode/v/3.7.0) · [Terminal 3.7.0-tui](https://www.npmjs.com/package/dsh-deep-ptc-tui/v/3.7.0-tui)

Deep PTC extends the official DeepSeek Harness PTC preset with task confirmation, interactive cards and multi-agent collaboration. Review goals, constraints and acceptance checks before work starts. Steer, pause or cancel a task and inspect the evidence for each check. Deep Group supports collaboration with Codex, Claude Code, Antigravity and OpenCode.

**3.7.0** adds [OpenCode CLI](https://opencode.ai/docs/cli/acp/) to Deep Group on desktop and web. After upgrading, restart DSH and reload the page. Configure OpenCode on the DSH host, then refresh Deep Group. For a main model, select a model under **OpenCode CLI · Deep PTC** in the DSH composer. To delegate work, choose **Execute confirmed work** in Deep Group and check the models you want to allow for this conversation.

OpenCode uses Plan for discussion and Build for confirmed execution. Local OpenCode permissions apply. Plan cannot guarantee strict read-only access. The integration supports text in local workspaces. For a custom installation, enter the executable or installation folder under **Settings → Deep PTC → Deep Group → Deep Group CLI paths**, or set `DEEP_GROUP_OPENCODE_PATH`.

**3.6.0**  Select CLI and DSH API models directly in Deep Group for this conversation. The agent chooses among the checked models for each assignment. Global DSH settings stay unchanged. This release also addresses recurring Codex terminal windows on Windows and incorrect Resume instructions during a hold. Restart DSH and reload the page after upgrading. See the [workspace and model guide in Chinese](docs/model-workspace.zh.md).

**3.2.0** fixes question cards with a “Pauses” option, which failed to render and hid later cards in the same conversation. A card that fails to render no longer affects the others. Restart DSH and reload the page after upgrading.

**3.0.9** adds support for DSH 0.4.0-rc.1. Project cards, linked workspaces and Deep Group use the right workspace folder again, and third-party tools load on demand. Restart DSH after upgrading.

**3.0.2** restores the Project cards view and proposals in affected ordinary forks. Under Settings → Deep PTC → Skills, you can now turn on “Automatically keep all loaded skills”. It defaults to off. Task cards still require your confirmation. Restart DSH after upgrading.

**3.0.1** restores CLI discovery for Codex, Claude Code and Antigravity on affected desktop hosts. Custom paths now accept executables and installation folders. Restart DSH after upgrading and refresh Deep Group.

**3.0.0** lets Codex leaders propose tasks in read-only discussions. Choose to continue the confirmed task to use your saved execution permissions. Once the sleep card appears, finish the task or confirm cancellation before switching off deep sleep.

**2.9.9 · [Group System](docs/deep-group-team.md#group-system)** adds event-driven handoffs, independent reviews, bounded rework and quota-aware scheduling. Approve plans directly in the conversation.

[Install or upgrade](#install-or-upgrade) · [Changelog](CHANGELOG.md) · [Test report](TEST_REPORT.md) · [Compatibility](COMPATIBILITY.md) · [TUI guide](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/blob/v3.7.0/tui/README.md)

**New in 2.9.5** [Choose a team leader, rate members, approve consultations and share temporary cards](docs/deep-group-team.md). Set ratings and relative costs under Deep PTC settings → Deep Group, then appoint an awake member from chat or Team progress. The leader can work alone on simple tasks.

**Fixed in 2.9.8** “Continue in DSH” on the Windows desktop notice now opens the right conversation and avoids repeated-focus flicker. Multi-question notices move between questions and submit normally, and settled card drafts are no longer restored.

## Using 3.7.0

**Requirements** — Use a DSH RC build starting at `0.3.0-rc.1` (this release is verified on `0.4.0-rc.1`) with Node.js `^24.22.3 || >=26.13.1`. Install `dsh-deep-ptc-mode@3.7.0` for desktop or web. For dsh-TUI install `dsh-deep-ptc-tui@3.7.0-tui`, which pulls in the matching core. Enable only one entry point per profile.

- **Confirm decisions.** Typing in chat locks outstanding cards as unanswered. Even if you type “choose B”, submit your choice on the reissued card. Old notifications cannot answer a new revision.
- **Control work.** Expand the task bar for progress and evidence. Pause until you resume, or select Cancel task and confirm on the adjustment card. Existing changes remain. Stop external jobs separately. A new task version requires fresh approval for unattended work.
- **Explore results.** Consecutive display cards pair up on wide screens and stack on narrow ones. Switch tabs, scrub through scenarios, filter and sort tables locally. Submitting a decision sends a structured result to the model.
- **Use the native session panel.** Choose the shell for new sessions, manage deep sleep and creative mode, open or stop virtual DSH, or set up workspace rules and export Markdown. The panel reuses host activity sections when available.
- **Turn off deep sleep.** Once the sleep confirmation card appears, the session switch stays locked through pauses and revisions until the task finishes or you confirm cancellation. To exit early, select **Cancel task** in the task bar, confirm on the adjustment card, then turn the switch off.
- **Manage skills.** Nine of the 20 bundled skills follow their features. Manage the other 11 individually, including the new on-demand guides for readable code and for code-driven video and 3D modeling.

The TUI shares the task and card core and uses native terminal controls. The interactive displays, native session panel integration, task bar cancellation button and virtual DSH are desktop and web features.

## 2.9.0 · Deep Group team progress and Git handoff

Requires DSH 0.3.0-rc.1 or a later RC. The [external member Skill](skills/deep-group-member/SKILL.md) is included in the package. See [Deep Group team progress](docs/deep-group-team.md).

- **Team progress view**. One page answers who does what, who is blocked by what, what waits for you and which deliveries can be accepted: counts, filters (all, mine, blocked, to accept), owners, phases, the latest report, dependencies, update times, Git deliveries, an expandable timeline with requests and receipts.
- **Shared by every member**. DSH (`deep_group` action `team`), the CLIs Deep Group launches, and agents you started yourself and paired once (MCP `--pair` or the `team-cli.mjs` helper) read and update the same board. The server decides who is calling; revoke and re-pair from the page. Retries apply once, stale writes return the latest state, a reconnect continues from its cursor, and the board survives a host restart.
- **No wakeups**. Reports and requests never start a model or a CLI. While Deep PTC is paused they are saved and shown only. A delivered work item never closes the Deep PTC task.
- **Git handoff**. Repositories you authorize, worktrees bound per member, deliveries frozen at a full commit with files and tests, uncommitted changes flagged as not included, missing objects reported, trial merges that change nothing, and merge state proven by ancestry (cherry-picks and squashes show as "to confirm"). Launched CLIs run in their bound worktree.
- **Fixes for 2.9.0**. The Deep Group bridge now derives the caller from its credential (a member could act as another member or conversation), card replies are limited to recipients, and the snapshot reports the directory the CLI actually runs in.

## Changes in 2.9.0

Requires a DSH RC starting at `0.3.0-rc.1` and Node `^24.22.3 || >=26.13.1`. Earlier DSH builds, Alpha, Beta and stable channels are unsupported. Keep 2.8.9 on DSH 0.2.2-rc.5.

- **Pause and resume**. In the main Deep PTC conversation, use the task control to hold work while you test. A card option marked `effect: "pause"` requests the same hold. The task remains confirmed. An ordinary reply, an external member's report or an automatic restart cannot release the hold. Explicitly resume when ready. A changed assignment may still require confirmation.
- **Host integration**. The RC handles per-section system updates. Deep PTC retains task and project deltas, verified program bindings and per-session tool policy. The project card skill loads from the live catalog.
- **Deep Group** follows the current local checkout. Check an external job separately before assuming it stopped. A pause prevents new dispatch and does not undo work already issued.
- **Deep sleep** uses the optional host restart signal only within the existing task and budget. Timeline progress cannot approve a task or certify completion.

## Changes in 2.8.9

In the Deep Group Codex tab, press Enter or click Steer during a reply to add instructions to the current turn. Stop remains available. A rejected follow-up stays in the composer. Pressing Enter to confirm IME input no longer sends a message.

## Changes in 2.8.8

- Deep Group member tabs use the full conversation area and follow the main workspace. Choose permissions on the left and a model and reasoning effort on the right. The menus use the installed CLI’s options and default to automatic review when available.
- Stop now cancels CLI startup. Late responses no longer roll back the conversation, and a failed turn cancels pending automatic continuation.
- Concurrent answers to the same card deliver one decision. Group notices retain their text and distinguish queued messages from delivery.
- Updated the fallback preset for DSH 0.2.2-rc.5 and retained rc.1 compatibility tests. Improved file-lock handling on Windows, skill preference recovery, and virtual DSH startup errors.

## Changes in 2.8.7

Deep Group reliability release; see the [changelog](CHANGELOG.md) for details.

- **Codex asks you before leaving its sandbox**: a command, file change or extra permission outside the workspace becomes a permission card (allow once, allow similar requests this session, or reject). Before, Codex 0.177 had every such request declined without asking.
- **MCP tools of every server work for Codex**, not only Deep Group's own.
- **No more stuck "running"**: a turn cut off by a DSH restart no longer blocks Stop, wake or send; two sends at once are refused cleanly, and send errors now show in the view.
- **CLI detection runs in a worker** instead of blocking DSH for about a second each minute.
- **Verification**: 534 tests passed (7 new); a new release smoke test (`npm run smoke:group`) passed against a virtual DSH with real Codex, including an approved write; **2.8.7-tui** ships alongside.

## Changes in 2.8.6

Deep Group fix release; see the [changelog](CHANGELOG.md) for details.

- **Local CLIs are detected again**: the Deep Group core layer was unloaded by the host right after it installed, so no CLI (Codex included) was ever detected. Fixed, with a guard in the shared layer helper.
- **Codex works in Deep Group**: its Deep Group MCP tool calls are approved, the MCP bridge starts on the desktop app, and Codex turns no longer fail on the host's record writer.
- **Verification**: 527 tests passed (6 new); Codex verified end-to-end in a virtual DSH (detect, wake, two turns, MCP tools); **2.8.6-tui** ships alongside.

## Changes in 2.8.5

Deep Group detection and reliability overhaul; see the [changelog](CHANGELOG.md) for the full list.

- **Cross-platform CLI detection**: reliably finds Codex (including the desktop MSIX package), Claude Code, and Antigravity on Windows and macOS/Linux — registry PATH (Windows) and `path_helper`/login-shell PATH (macOS) fallbacks cover CLIs installed after the GUI host launched, plus the official `agy` default dir and custom npm prefix.
- **Custom install paths**. Under Settings → Deep PTC → Basic → Deep Group CLI paths, enter the executable or installation folder for each CLI and refresh Deep Group after saving. For example, `E:\Tools\Codex` covers `E:\Tools\Codex\bin\codex.exe`. Folder lookup checks only the folder and its `bin` child for known command names. For a renamed binary enter the full file path. The search checks `DEEP_GROUP_CODEX_PATH`, `DEEP_GROUP_CLAUDE_PATH` or `DEEP_GROUP_ANTIGRAVITY_PATH` first, then `groupCliPaths`, then automatic locations. Hover over a member to check the selected path.
- **Fault isolation**: a Deep Group failure degrades to "not detected" and never throws into the host or takes other Deep PTC features down; detection is exception-free with a short cache TTL.
- **Antigravity runner fixed for agy 1.5+**: correct `--print`/headless flags and stream-json parsing; Codex and Antigravity verified end-to-end through a virtual-DSH harness driving the real binaries.
- **Verification**: 521 tests passed on Windows (11 new), `npm run check` and `npm run check:tui` passed; **2.8.5-tui** ships alongside.

## Changes in 2.8.4

Adds the **Deep Group** peer multi-CLI collaboration module; see the [changelog](CHANGELOG.md) for the full list.

- **Header Deep Group button & dedicated CLI chat tabs**: adds a Deep Group button in the conversation header listing locally detected Codex, Claude Code, and Antigravity CLIs; waking any CLI opens its own streaming chat tab (`Codex Chat`, `Claude Chat`, `Antigravity Chat`) next to Chat / Trace / Stats.
- **Shared Deep PTC context & auto-mounted MCP server**: automatically attaches a local authenticated MCP server (with CLI fallback) so external CLIs keep persistent native sessions, read incremental Deep PTC task and project card state, and post Deep PTC UI cards.
- **Card-based inter-agent messaging & user-authorized delegation**: DSH collaborates as a peer rather than taking over as leader; agents exchange reminder, bug-report (auto-waking idle recipients), and handoff cards, and cross-agent task delegations require user approval ("Approve once" or revocable "Allow X → Y in this session").
- **Verification**: 510 tests passed on Windows (9 new Deep Group tests), `npm run check` and `npm run check:tui` passed; **2.8.4-tui** ships alongside.

## Changes in 2.8.3

Bug-fix release from a code review of the 2.8.2 rewrite; see the [changelog](CHANGELOG.md) for the full list.

- **Subagent Q&A stability and quietness**: `parentRuntime.ctx` is bound at profile level so closing one conversation never breaks subagent questions in other open conversations; `to: 'parent'` internal question cards no longer trigger desktop popups, sounds, or DSH Go prompts.
- **Feature-tree switches take effect immediately**: toggling `creativeMode` now refreshes the preset, and disabling `deepSleep` (or any switch above it) immediately stops blocking questions and hides deep-sleep rules on already-open sessions.
- **Hardened task adjustments and internal cards**: editing or removing task items skips their retired quotes, adjustments leaving no goals are refused, `intervention` flushes asynchronously without dropping cards on failure, dismissing with text sends a single decision message, and mid-run adjustments keep deep-sleep task versions and round budgets aligned.
- **Verification**: 501 tests passed on Windows (7 new regressions), `npm run check` passed, and 10 TUI tests plus the manifest check passed; **2.8.3-tui** ships alongside.

## Changes in 2.8.2

The core (cards, tasks, deep sleep, project cards, provenance) was rewritten from scratch; everything else behaves as before. See the [changelog](CHANGELOG.md) for the full list.

- **A waiting card holds the conversation in place**: every card shares one ledger and there is one way to wait, checked before each model call. Your answer comes first once released. If a card never renders, any message releases it, and the waiting dock above the composer can answer it directly.
- **The Deep task system replaces the task brief and the official goal**: questions first, then a confirmation card (G goals / C requirements and constraints / A acceptance, with your words); changes go through an adjustment card with old and new side by side; completion needs "pass + evidence" for every item and archives the task as a project record card. Mutating tools are refused by code until the task card is confirmed.
- **Subagents**: the main agent can hand a subagent its task card directly; a subagent with a question asks the main agent on an internal question card and waits for its answer; what you tell a subagent directly takes effect at once and is reported to the main agent.
- **Settings form a feature tree**: a child of a switched-off feature is greyed out but keeps your choice.
- **Plugin compatibility**: plugins that change context order (such as billion-context) and dsh-claude-style are not supported; dsh-context is; 13 mobile, drawing, office, finance, search and browser plugins were installed alongside without conflict, see [plugin workflows and verification](COMPATIBILITY.md).
- **Upgrade note**: Deep PTC conversations open before the update need to be reopened, or DSH restarted, once; task briefs in older conversations show read-only and the new task system takes over from the next message.
- **Verification**: 494 tests passed on Windows, npm run check and the TUI tests passed, and the task and subagent flows ran end to end on an isolated DSH 0.2.2-rc.5.

## Changes in 2.8.1

- **A waiting card waits for you**: only two things end it, you writing in the chat or you answering the card. Job completions, subagent reports, reminders and goal rounds still arrive, but a turn they open is held before its first step until you act; the messages are kept and reach the model in order.
- **Only a user surface settles a card**: a card command without its surface (chat, TUI, notice, DSH Go, message) is refused and logged, and the surface is now really kept in the card's result.
- **One line appended to the question-card guidance**; the append principle was audited and holds.
- **Verification**: 577 tests passed on Windows, npm run check passed, smoke test on an isolated DSH 0.2.2-rc.5 passed.

## Changes in 2.8.0

- **The deep-sleep rules stay in place while the gate holds**: turning the mode on no longer swaps the model's deep-sleep prompt for a "confirmation void" text. The batch, confirm, run and complete rules and the batch progress stay; the gate adds one line, "not confirmed yet" or "confirmation void" after you interrupt a confirmed run.
- **Only interrupting a confirmed run counts as an interjection**: your first task message, or a note typed while the question batch is being answered, no longer triggers an "old goal revoked" notice or clears answered cards. A message on the confirmation card, or a new task after a finished run, starts a new batch quietly.
- **Only the run's own goal is revoked**: a goal you set with /goal is left alone by the switch and by interjections.
- **Gate completed**: pwsh (the Windows shell), apply_patch and workflow are blocked before confirmation as well.
- **TUI card answers carry their conversation and surface** (via=tui), like the web client.
- **Live-update safety restored**: the deep-sleep projection version no longer imports a new name from an existing file, and the contract snapshot is current again.
- **Verification**: 569 tests passed on Windows, 8 TUI tests and the manifest check passed, npm run check passed.

## Changes in 2.7.9

- **A user message revokes the old goal and hard-blocks writes until a new confirmation**: after a deep-sleep confirmation, any real user message revokes the current goal, marks the mode as needing reconfirmation, and denies write, edit, shell, project-card, virtual-DSH, schedule and delegation tools. Read tools, the task brief and the question/confirmation tools stay available; updating the task brief is a draft, not approval. A new goal is created only after the user answers a new confirmation card with "start"; the old goal is never resumed.
- **Interactive cards hold the root call**: a card with an action, posted from inside run_code, keeps the turn waiting. The pending-card sentinel is no longer mistaken for a failed tool.
- **File names, decimals, versions, drive letters, URLs and times stay whole**: clauses are scanned over the whole text; a dot splits only at a sentence end; a colon no longer splits a drive letter or a time. Coverage requires every meaningful character to be quoted or skipped and shows the unquoted fragment instead of dropping a suffix.
- **Mode switches do not start a model turn**: toggling deep sleep records the change and waits for the next real chat message or card operation.
- **Verification**: 565 tests (564 passed, 1 skipped, 0 failed), npm run check, 8 TUI tests and the manifest check. In a virtual DSH, a bash write was denied before confirmation and no file was created; a card with a submit button kept the turn waiting; the switch alone did not start a turn. The deep-sleep confirmation auto-start source is still under investigation; the gate prevents writes after a user interjection.

## Changes in 2.7.8

- **Write a message instead of clicking a card, and the card settles as unanswered**: while a question or confirmation card waits, a message typed straight into the chat settles it at once; its buttons and options stop working, the message counts as "other, with a note", and the model re-asks from it. It covers question cards, generic interactive cards, the brief's review/change cards and project proposals; the plugin's own messages never trigger it. On the web the old card shows "Not answered" and is read-only; the TUI panel and dialogs stop waiting on it too.

## Changes in 2.7.6

- **A confirmed task can be revoked or replaced mid-way**: the model could neither reword nor drop a task you had confirmed; only you could remove it from the manage card. When you drop one or switch to another approach, the model posts a revoke/replace confirmation card listing the target and every constraint and acceptance item that only served it, each with a reason. Rows start ticked and clearing a tick keeps one. The brief changes only when you confirm and the card settles in place; cancelling leaves the brief as it was. A replacement can bring its new goals, constraints and acceptance on the same card; update still cannot reword or remove a confirmed item.
- **Dependents shown with the change**: items that only served the withdrawn task are listed and ticked with it, and their original wording is marked as no longer needed instead of returning as unfiled text. A text reply instead of a click lets the model redraft the same card rather than stack a second one; other brief edits wait while the card is open, and finishing the task settles it.
- **Verification**: 6 new regressions, 552 tests passed on Windows, npm run check passed; a real-model virtual DSH run exercised filing, switching to Markdown mid-way, clearing one tick to keep it, confirming, and the brief updating while the model stopped the old task.

## Changes in 2.7.5

Prompt modules now change by appending. The preset prompt, the prompts of enabled features, the deep sleep and deep creative mode prompts, project cards, the task brief, reminders and the skill catalog are never rewritten in place once they reach the conversation. The system prompt stays fixed between compactions. When a section is turned on, turned off or edited, a short change note is appended at the end: a line diff for small edits, the new full text for large ones. Each request extends the previous one, so the provider's prefix cache keeps hitting.

Compaction rearranges everything once. The first request after a compaction starts a new cache series anyway, so that is when the plugin tidies up: the system prompt moves to its latest version, earlier module copies and change notes become one-line placeholders, one complete current state is appended, and the skill catalog keeps a single full list. DSH now owns the summary. Deep PTC synchronizes its own state and leaves user messages unchanged.

Skills are kept or released at compaction instead of at the end of every turn. When a compaction starts, the skill card appears above the input with every skill kept; turn off the ones you no longer need and select Confirm. A kept skill that the summary absorbed is added again in its latest version. A released skill leaves a one-line marker, and the model can still read the copy it saw with `skill name=… ref=s…`. Every skill stays when no conversation view is open, during an unattended deep sleep run, when you send a message instead, or when the card does not appear within 15 seconds.

The 2.7.4 `action=history` reads for project cards and the task brief are gone: old versions are no longer replaced, so they stay in place until the next compaction.

The progress reminder is more relaxed: the model is reminded to report only after five consecutive tool steps without a word to you, instead of two (one at the start of a turn).

Virtual DSH run: the same development task (subagent model selection in the side panel), the same starting repository and six project rules, deepseek-flash at max effort, one run per version.

| | 2.7.2 | 2.7.5 |
| --- | ---: | ---: |
| Card text in the last request (characters) | 72,594 | 10,562 |
| Cache misses (tokens) | 240,248 | 182,891 |
| Cache restarts mid-run | 1 | 0 |
| Peak input (tokens) | 365,408 | 313,680 |
| Total tokens | 26.09M | 18.48M |
| Requests / time | 123 / 15.1 min | 87 / 10.9 min |

Both runs completed the task and their code passed the repository checks (543 of 543 tests in the 2.7.5 run). Total tokens and time mostly follow how many steps the model took, and one run is not an average; what the plugin accounts for is the end of duplicated cards and of mid-run cache restarts. See the [test report](TEST_REPORT.md).

If session state lags, a task card shows the question from its chat event and retries once. Users can also refresh the card manually. Live updates take over when they catch up. Reload the conversation page after upgrading to use the matching client.

Browser presence is scoped to the conversation and independent of desktop notifications. The plugin waits indefinitely for a decision once the current answer controls are visible. If a connected view does not confirm delivery within 15 seconds, the model is prompted to ask in plain text. A failed root tool returns its original error and leaves the decision pending. Mobile and headless sessions without a browser keep their existing waits.

To diagnose an intermittent blank task card, set `globalThis.deepPtcCardTrace = true` in the page console before reproducing it. Debug output contains only timestamps, event sequence numbers, revisions and refresh status. Set it to `false` or reload to disable it.

## Changes in 2.7.4 (not released separately; ships with 2.7.5)

Project cards and the task brief each keep one current copy. Progress reminders leave both in place. When a record changes, a short note and a reference take its old place. The session log retains the original. Released skills also explain how to review the copy that was read or load the latest instructions.

The model can page through an archived copy using the reference in the note, for example `project_cards action=history ref=p42`, `task_brief action=history ref=t51` or `skill name=dsh-doc ref=s63`. Reads are limited to the current session and current permissions. Reading a historical version does not reactivate it.

New sessions start with the host snapshot. Subsequent requests separate the records and restore active ones removed by compaction. Hosts without the required session APIs keep inline snapshots. Unrecognized or externally modified messages are left alone.

The side panel returns to the 2.7.2 layout. Opening it removes obsolete entries from the saved order and preserves the remaining sections.

## Changes in 2.7.2

- **One missed card no longer kills the conversation** (issue #69): a card that never reached the screen used to leave the server waiting for a decision that could not come, and once that conversation's session projection stopped advancing, every later card rendered blank. A wait now has two phases: delivery is bounded to 15 seconds and a missing receipt ends the turn instead of hanging, while after the view confirms the card is on screen the wait for the decision is unbounded as before.
- **A card still shows without its projection**: the card node carries the minimal record it needs, so a missing projection renders a read-only card with a "refresh card" action; a saved task brief is also read back, and a state that did not advance fails the call instead of waiting. Each card kind registers on its own, and a leaked card-click count no longer holds a conversation.
- **Tests**: 13 new regressions, 513 tests (512 passed, 1 skipped); the build, live-update and check scripts passed. The original host-side trigger could not be reproduced; this release cuts the "one card fails, the whole conversation fails" chain from the plugin's side.

## Changes in 2.7.1

- **"Continue in DSH" now opens the right conversation**: the notice used to start a second DSH instance and rely on single-instance focusing; it carried no session id. The click now restores the DSH window with Win32 and hands the session id to the host, which publishes it on the plugin's own SSE route (/deep-ptc/notices/open); the web client calls uiWorkspace.openSession and switches to that conversation. The notice hides itself at once; the card stays in DSH.
- **Several waiting conversations stack upward**: one window per conversation, up to three conversation windows; from the fourth conversation on, details are replaced by one summary card ("More than 3 conversations need an answer. Continue in DSH.") that brings DSH to the front and opens the latest waiting conversation. When one of the first three closes, the fourth conversation's card takes its place; a new conversation brings the summary back.
- **A finished turn also shows a notice**: "Task finished" or "Task failed" with the conversation name; clicking opens that conversation. Done notices are a separate group of at most one, do not use the three waiting slots, and close when the user hides them or the conversation sees new activity.
- **Tests**: new regressions cover the notice opener, its SSE route, the client bridge, done-notice display and closing, and the concrete click events for done and summary cards; 499 tests (498 passed, 1 skipped) and npm run check passed. The offline WPF notice test showed three conversation windows plus the summary and done windows for four conversations, stacked bottom-up without overlap and with the exact summary text; bringing the real DSH window to the front passed. Not installed into the active profile.

## Changes in 2.7.0

- **A structural refactor with no feature change**: large server and client modules are split by responsibility (the client index goes from 3152 to 553 lines); every split file keeps exporting its old names, so a live update leaves open conversations unaffected.
- **Guards**: `npm run check` now pins the plugin's contract — exported constants, every prompt piece, tools, commands, projection versions, the published preset, client slots and the zh/en dictionaries — so a structural change cannot alter them unnoticed.
- **Fixes along the way**: a virtual DSH timer can no longer end the host when a record write is refused (#49); deep sleep keeps refused record writes to itself; alert sounds load on the web version; saves on Windows ride out a brief antivirus or indexer lock.
- **Bundled skills in English**; user-facing sample text stays as it was. 490 tests and npm run check passed, and a virtual DSH run showed the panel, settings and commands working.

## Changes in 2.6.9

- **Deep creative mode is per conversation**: the side-panel switch changes only the current conversation and takes effect immediately; it no longer writes profile configuration or rebuilds the preset. Two Deep PTC conversations can differ, and subagent conversations do not show the switch. The creative tools still ship with the Deep PTC preset, but a conversation with the mode off does not see them in its model-visible tool catalog and direct calls are refused; the virtual DSH is gated the same way.
- **Project cards are visible only to Deep PTC conversations of the matching workspace**: the system prompt, the project_cards tool, its command and the side-panel page are all Deep PTC-only; standard, ptc and cordis conversations in the same workspace no longer receive any of them, and the project-card skill is no longer registered host-wide. PROJECT-CARDS.md remains an ordinary workspace file that file tools can read.
- **Runtime-state audit**: the task brief, deep sleep, conversation cards, skill card, tool state and creative mode are per-conversation projections; project cards are per-workspace files injected only into Deep PTC conversations; environment, notifications, tool compatibility and preferences, and skill visibility remain profile-level settings by design. The full table and evidence are in TEST_REPORT.md.
- **Tests**: new regressions cover the per-conversation creative mode, the tool catalog and execution gate, project-card prompt isolation and the panel; 468 tests (467 passed, 1 skipped) and npm run check passed. The virtual DSH cross-checked two Deep PTC conversations (C on, D off) and one standard conversation.

## Changes in 2.6.8

- **File the card before acting**: when a turn asks for work, the model files the task brief before the first other tool call; a one-line task counts too. The first-step reminder arrives before that first call and suggests a small first call (goal and acceptance) before adding the rest.
- **Rare missing cards hardened**: a transient projection registration failure is retried instead of turning the task brief off for the rest of the process, including new conversations; a concurrent archive write is re-read and appended once more.
- **Caps checked**: the task brief's cap is per conversation and cleared on completion; the project tasks card keeps the newest 1,000 entries and still accepts the next one.

## Changes in 2.6.7

- **Project card scope as a line tree**: renamed "Edit project card scope"; by default only the parent, this workspace and its children show, and sibling folders fold into one row that opens on click.
- **Deep sleep and the virtual DSH keep one description**: no phases, steps or state labels that change with the run.

## Changes in 2.6.6

- **Per-conversation access to project cards**: the Access tree under Project cards in the side panel lists the parent, sibling and child folders, opening further level by level; this workspace is always read, and ticked folders reach this conversation read-only. A parent reads its children's cards by default; with "Parent folders don't read child folders' cards by default" on, each level covers only itself. Conversations of one workspace choose independently.
- **A waiting card shows the "waiting for an answer" dot** in the session list, the same as a native DSH question, instead of the running spinner.
- **Defences for cards that occasionally fail to appear**: the desktop notice falls back to a minimal version when a card cannot be drawn, the notice process retries after a 60-second rest, a next clarifying question whose number was taken is posted again, and a card folded a moment late gets a second look.

## Changes in 2.6.5

- **Project cards follow the DSH workspace**: a nested workspace no longer inherits its parent's cards or writes into them; the file is resolved from the workspace root that owns the conversation, with the old upward search kept only for hosts that expose no workspace registry. Share cards across workspaces by placing them at a common workspace root.

## Changes in 2.6.4

- **Trimming one alert sound leaves the others alone**: a trim used to overwrite every other row of the sound index; only the trimmed sound changes now.
- **Deep sleep mode turned on in the settings works at once**: if DSH started with it off, turning it on later no longer leaves a switch without its command until a restart. The in-conversation switch behaves as before.
- **Safer credential cleanup in the virtual DSH**: a single credential file is deleted right away, and a link is removed without following it into the real directory.

## Changes in 2.6.3

- **Settings in three modules**: a sticky segmented bar at the top of the settings page switches between Basic, Skills and Cards. Basic holds the execution environment, the deep sleep switch, notifications and sounds, appearance and diagnostics; Cards holds the four card switches; Skills holds the skill list and its per-skill visibility switch. Arrow keys move between modules, and an unsaved environment draft or a skill filter survives a switch.
- **No "This task" bar before the question batch**: while deep sleep is still gathering questions, the row above the composer stays hidden and appears once the batch is posted.
- **The note under "needs changes" reaches the model**: the free-text answer on the confirmation card is forwarded verbatim instead of being dropped.

## Changes in 2.6.2

- **A quieter side panel**: the deep sleep row shows only the phase ("Running unattended", "Waiting for confirmation", ...); the objective, the round and the answered-card count stay in the conversation's cards instead of repeating in the panel.

## Changes in 2.6.1

- **The skill catalog is no longer re-sent every step**: `agent/pre-step` receives only the messages claimed for the current step, so the old lookup could never find a previous catalog and every step appended a full copy (#57). The baseline now comes from the session events: the newest catalog still on the surface. The first step publishes it, an unchanged catalog publishes nothing, and a visibility change publishes one update; hosts without a readable log fall back to process memory. The "replaced only when its content changes" promise from 2.5.6 is finally true.

## Changes in 2.6.0

- **Long messages stay recoverable after condensation**: the brief keeps a 6,000-character summary, while `task_brief source` pages the original by `offset` and reports the total, the remaining characters and the next offset; the condensed stub names where the rest is.
- **Partial skill discovery no longer overwrites the complete list**: only a complete host snapshot refreshes the persistent cache, so installed skills stay visible in settings after a conversation closes.
- **Settings and the executor agree on skill invocation**: the live list reads `invocation.modelInvocable`, treats a missing policy as user-only, and shows the "user only" label correctly.

## Changes in 2.5.9

- **Virtual DSH quota in deep sleep**: each run starts with 20 uses and the first 20 need no approval; when the model expects more, it requests 3x its estimate as the total in the initial batch (at least 20, at most 200), and the user can edit it. The quota clears at the end and the next run seeds 20 again.

## Changes in 2.5.8

- **Settings no longer overflow sideways**: content is bounded by its container and shrinks in narrow windows; skill descriptions wrap fully and take height instead of forcing a single wide line, so no horizontal scrolling is needed.

## Changes in 2.5.7

- **Junction-safe virtual DSH cleanup**: stopping or cleaning a virtual DSH unlinks the NTFS junctions / symlinks in its temporary home first, so the real local plugin survives (#55).
- **Session cache recovered**: the task brief and deep-sleep projections no longer write undefined; the projection versions are bumped, so old frozen cache rows are dropped at read time and rebuilt from the log (#51/#53).
- **User text no longer breaks prompt assembly**: literal double-brace text in the task brief, project cards, subagent messages and deep-sleep objective is used as written (#52).
- **No duplicate native question card on desktop**: the mirrored-question listener finds its hook by the before/after hook count, not callback identity (#54).
- **Long-session optimisation removed**: the setting and content-visibility rule are gone; long-session performance is left to the host (#50).

## Changes in 2.5.6

- **Skill management.** Feature-owned skills follow their parent switches. Hide other skills independently. A user can explicitly invoke a manually hidden skill by name. Choose which loaded instructions to retain at compaction.
- **A sturdier skill catalog**: Deep PTC now owns the model-visible catalog and the skill loader (the official row stays in the preset, disabled). Hiding does not depend on importing host modules while the preset mounts, and the catalog message is replaced only when its content changes.

## Changes in 2.5.5

- **No cap on interactive cards**: a question card carries any number of questions, one deep-sleep batch any number of cards, and the confirmation card any number of summary rows. Previously 5 questions, 8 cards and 8 rows.
- **Much higher project-card limits**: 1000 items per card (was 60), 2000 characters per item (was 500), a 48k-character model snapshot (was 16k); completed tasks keep 1000 entries (was 60) with the newest 100 (was 8) shown to the model.
- **A higher task-brief limit, and archiving frees the card**: 200 items (was 40) of up to 600 characters (was 300); completing a task empties the brief and its archive record no longer occupies a task-brief slot.
- **Acceptance runs with the work**: each acceptance item is verified and marked done as soon as its work finishes, instead of at the end of the round; the brief state shows `Acceptance: x/y verified` with the items still open, and a goal filed with no check gets a missing-acceptance reminder.
- **Tasks added mid-way bring their checks**: a request that arrives during the task is filed with its acceptance criteria into the same brief instead of the first round owning every check; deep sleep does the same for a message that arrives during a run.

## Changes in 2.5.4

- **A switch for Deep sleep mode in the side panel**: it now uses the same switch and label row as Deep creative mode instead of a text button, with the phase, answered cards, objective and round moved to the note under the switch.

- **A long-session switch (on by default)**: off-screen assistant text skips layout and paint through content-visibility, so scrolling and page switches stay lighter. Turn it off in Settings → Appearance → Long-session optimisation.
- **Less repeated work in the plugin**: the capsule summary and the panel's subagent list recompute at most every 400ms, so streaming no longer recomputes them on every session update.

## Changes in 2.5.3

- **Deep sleep mode**: a switch in the side panel, on or off any number of times in one conversation. Turning it on makes the model ask every open question in one batch of small cards (no limit on the number of cards or on the questions each card carries; the answers arrive together as one message), then post a confirmation card listing the goal, route, constraints, acceptance and deliverable. Only your "satisfied, start" starts the unattended run. The host's goal rounds drive it: finishing a turn starts the next round until the model marks the goal complete; details it never asked about are its own decision, recorded in the task brief. A message from you pauses the run so the model can ask about the new information and confirm again; turning the switch off pauses it and turning it back on resumes. While the mode is on the task brief is filed without item-by-item confirmation. An older host without the goal service says so instead of looping.
- **A settings switch**: the settings page gains a Deep sleep mode switch; when it is off, the side-panel switch and the deep_sleep tool do not exist.

## Changes in 2.5.2

- **Your own alert sounds**: the settings page gains a volume slider that previews at the new level while it moves; you can upload your own audio (mp3 / wav / m4a, up to 30 MB), watch a real upload progress bar, pick a clip of up to 30 seconds on the waveform, preview it and save it as a sound. Save several and switch at any time; the built-in sounds stay the default, and the two notices choose their sources independently. Audio lives under DSH's storages/deep-ptc-sounds directory, so clearing the browser cache never loses it; the Windows desktop notice plays it from the host with the chosen volume and clip.
- **Card buttons settle after one press (#48)**: a pressed button settles the card and shows the outcome, so it cannot be pressed again; the keep field is still accepted but ignored, and the model posts a new card when the action is needed again.

## Changes in 2.5.1

- Fixes the live update: with a Deep PTC conversation opened, updating 2.4.4 to 2.5.0 failed to load against modules still in memory and was rolled back. New interfaces now live in new files, and releases are checked against earlier versions. Restart DSH after updating for the new features to take full effect.

## Changes in 2.5.0

- **Sounds and a notice at the bottom right**: one sound when a card waits, one when a task ends, none when you stop it. The Windows desktop app shows a small window, one question at a time with ‹ 2/5 › to switch; answer there or in DSH. Each can be turned off; the notice can appear always, with DSH in the background, or never. Approvals and host questions are announced and answered in DSH. The web version has the sounds.
- **Cards work in DSH Go (#43)**: what waits for you also appears as a DSH Go native question, answered on either side; metrics, charts, the task brief and answers appear as native tool cards.
- **Talk to subagents directly (#44)**: their input box is back, and you answer their cards in their conversation; cards from the parent stay filled in. The subagent files what you said as an internal card for the parent, not shown in the chat; your words go first when it has not filed them yet.
- **A steady composer (#45)**: at 125 % and similar scaling the composer's height is aligned to device pixels, and reply text uses whole-pixel line spacing.
- **A virtual DSH the model can really use**: it asks for a number of uses and you adjust it on the card. One use runs from opening to closing; restarts and new builds in between are free. What you open in the side panel costs none and is yours to close; only one exists at a time. Approval, start and test turns no longer run into run_code's time limit, and results arrive by themselves. It opens in the right sidebar. A package can be the plugin's directory. New `answer` (questions and approvals that wait there) and `ui` (read, click, type and take screenshots with the machine's Edge or Chrome). Turning deep creative mode on reaches conversations already open.
- Virtual DSH fixes: `sessions` always failed; a normal stop was recorded as a failure; Windows temporary-file cleanup deleted the sign-in and packages of a running one, which now lives in `.dsh-virtual` in the user's home.

## Changes in 2.4.2

- **Scoped assignments.** The parent can assign a goal, scope and acceptance criteria to a direct continuable subagent with `task_brief assign`. The assignment appears as a read-only card.
- **Two-way communication during execution.** Parent and child can exchange progress, corrections and decisions with `send_message`. The child handles reversible details and reports material blockers to the parent with a recommendation.
- **User interaction in the main conversation.** The runtime blocks child-initiated questions, interactive cards and approval requests. The parent makes decisions within its authorization and asks the user in the main chat when needed.

## Changes in 2.4.1

- **A steady side panel**: the Subagents section is always there, one line while empty. Background jobs list only jobs that run longer than 1.5 s, and a finished row stays in place for a few seconds before it leaves; running and finished counts sit in the header, which opens the recently finished jobs. Commands show their first line and the time column keeps its width. The environment switch sizes its buttons by their labels, so PowerShell is no longer cut off.
- **New built-in skill `ui-visual-design`**: reuse the existing design system, define colour, type, spacing and light/dark variables, set hierarchy, keep layouts from jumping, avoid template looks and self-check before delivery, with a runnable variables and components page.

## Changes in 2.4.0

- **The task brief from filing to archive**: one filing is reviewed item by item in a single card; the next item appears in place, and "Set all the rest as written" confirms the remainder. The confirmed task sits above the composer beside the host plan, as one line with acceptance progress that opens the checkable plan. A finished or abandoned task is recorded in the project cards as a completed task, leaves a foldable receipt in the chat, and empties the brief for the next task.
- **Project cards**: the view starts with this conversation's task and the workspace's past tasks. Project cards, proposals and task cards share the display and question card shell, coloured by family.
- **Cards side by side**: display cards posted back to back in a turn with no reply text between them share a row. Pending cards all show at once instead of waiting behind each other.

## Changes in 2.3.4

Each task item and each project proposal has its own question. The model can write the prompt and offer multiple concrete versions in the same card. Submitting a version applies its exact task text or project changes. Choosing Other requests a redraft and fresh approval. When a request has multiple plausible interpretations, the task brief and project tools can ask for a choice or a custom interpretation before drafting. Both reviews can be returned with feedback, and project proposals can be edited inline before approval.

- Approval cards appear in the main conversation: the task brief and project card proposals appear in the chat transcript as soon as they exist, and they settle into read-only records at the same position. Confirmed briefs and approved or rejected proposals stay in the conversation as archived cards.

## Changes in 2.3.0

- **Virtual DSH**: Deep creative mode has its own section in the side panel with a **Virtual DSH** card. One click starts a fresh DSH with the same host version, plugins, skills and settings as yours, and none of your sessions, workspaces or memory. It opens in the right sidebar. The card shows each startup step and can stop it at any time. It signs in with the credentials of the DSH that launched it, copied when it starts and deleted first when it stops. Stopping removes its temporary directory. Leftovers from a crash are swept at the next start.
- **The model drives it**: in creative mode the `virtual_dsh` tool can start, restart and stop the virtual DSH, and read its status and logs. It can add or remove extra plugins, read and write its `cordis.patch.yml`, and chat with it: send test messages and read back each turn's replies, tool calls and errors. When it first asks to start, the model posts an approval card in the chat with a start count you can change (default 10, max 50). Allowing grants that many starts, and it can start, restart and test within them without asking again; a new card appears when they run out. A side-panel start authorizes the conversation too. Every start shows up in the side panel, whoever started it, so you can stop it there.
- **Ten built-in skills**: new `windows-wsl`, `dsh-plugin-dev`, `virtual-dsh-testing` and `tool-evaluation`. `dsh-operations` now covers which cards wait for you, approvals, quarantined tools and common mistakes. Skills stay in English; their descriptions on the skill card follow the DSH display language. The figure and source skills check their Python dependencies before running.
- **A quieter side panel**: empty sections take one line, tool state reads "OK · Reload", and long explanations moved into hover tooltips. Virtual DSH status no longer appears as command rows in the chat.

## Changes in 2.2.0

- Enable Deep creative mode in the side panel for new conversations. Test plugin archives in a separate DSH Web process with its own home and profile.
- Six on-demand skills cover DSH operations, local web testing, frontend implementation, primary-source research, Office delivery and scientific figures. Four include runnable examples. The figure generator produces an SVG, a statistical summary and a conversation card from the same measurements.
- Cards appear in the chat transcript during a running turn. Project cards use a runtime snapshot with a 16,000-character budget including omitted titles. Delivery receipts handle mixed client versions, and project setup follows the active question-tool settings.

## Changes in 2.1.0

2.1.0 gives cards a model view: besides what you see, a card reaches the model's context in a precise, token-lean form.

- **Task brief**: the model files the goals, constraints, acceptance criteria, context and open questions in your messages into numbered items (G / C / A / K / O). An item that restates you carries a verbatim quote that the plugin checks against your message; implicit needs are marked inferred. Every clause of a filed message is either filed or marked as carrying no task content, and whatever is left is shown verbatim as unfiled text. Acceptance runs with the work: each item is verified and marked done as soon as its work finishes instead of waiting for the end of the round, and a task you add mid-way brings its acceptance criteria into the same brief rather than the first round owning every check.
- **Condense after you confirm**: finishing the last review item is the confirmation. Before the next request your filed messages are automatically replaced in the model's context with a stub that points to the brief and keeps unfiled text verbatim. Your messages stay in the chat and the log; the model reads them back with `task_brief source`, and you can restore them in one click. Only you can change items you confirmed.
- **The brief stays out of the system prompt**: the fixed guidance lives in the system prompt and the brief itself travels as a runtime-context snapshot, appended only when it changes and re-sent by the host after compaction. In a live rerun, each update cost 600–2,600 uncached input tokens instead of about 18,500.
- **Filing on its own**: an unfiled substantive message earns a reminder (at most two per message); acceptance items are checked one by one before the final answer.
- **Structured card answers**: answers to question cards and button choices go straight to the model with the card id, question ids, option values and the words you saw. The chat shows one line and the answers stay on the card. Older clients fall back to the plain text reply. Card answers can be quoted in the task brief.
- **Fix: the model could not see the card tools' arguments**: the parameter schemas of `ask_user`, `ui_card` and `project_cards` used constructs outside the PTC SDK subset, so `run_code` showed them as `unknown` and the model had to probe. They are typed now, with a regression test.
- `ui_card` results drop presentation fields such as size and tone.
- Settings → Deep PTC → Cards gains a Task brief switch (on by default); the side panel gains Task brief.

## Changes in 2.0.1

2.0.1 focuses on stability and fills in cards, questions and the panel from user feedback.

- **Conversation cards stay in the history**: each version draws at the turn it appeared in; outstanding decisions stay in the chat transcript until handled, then their records are read-only, and closed cards fold into one line.
- **Question cards replace the official question tool**: with conversation cards on, the model asks with `ask_user` (single choice, multiple choice, text, optional recommended answers). The current turn waits for your answer and the card keeps the answered result.
- **Automatic card layout**: without an explicit `size`, narrow cards pair up or sit three in a row and wide cards take the full row.
- **Project cards are modular prompt constraints**: each card is one self-contained module of a protected system prompt section, with its title, revision and item IDs. Every create, edit, delete and polish reaches the model at once as a steer message, even mid-task. Over the size limit whole later cards are left out and named instead of cutting a card in half.
- **You decide on polishing**: polish with a subagent or the current conversation, review the result side by side, and adopt or discard it.
- **Project cards in the side panel**: Edit project cards opens the editor without involving the model; Set up with the model guides you with questions in the main conversation. The editor is found even when the host moves plugin views into its More views menu.
- **Panel location (#25)**: Settings → Deep PTC → Appearance → Panel location offers Beside conversation or Sidebar. In the sidebar the whole panel is a Deep PTC tab of the right sidebar that the capsule opens; with dsh-better-sidebar it opens as one of its pages and can also go in its bottom workbench.
- **Sandbox escalations never hang**: a shell escalation returns an `approval-N` handle at once, the approval prompt appears as usual and the command runs once approved; `job_output` reports waiting, running, finished, rejected or withdrawn.
- **More active progress updates**: a protected prompt section asks the model to say what it will do before its first tool call and then report findings, thoughts and next steps every one or two steps, hypotheses and dead ends included; a silent first step gets a reminder.
- **Built-in prompts and card constraints are never compacted**: they are system prompt sections read on every request and never enter the history.

## Changes in 2.0.0

Version 2 restores the original 1.9.9 persona and adds proactive cards and progress reminders. Workspace setup remembers guidance, pending proposals and deferral. Independent sources keep separate proposals. Stale proposals require merging and fresh approval. End and restart the panel guide without losing pending proposals. For feature changes the model uses related F records to report new and existing behavior checks together.

## Five basic problems

| # | Problem | What Deep PTC does |
| --- | --- | --- |
| 1 | **Working silently without reporting** | Give a brief chat update before each `run_code` call. Two consecutive tool steps without assistant text trigger a reminder at the next step. |
| 2 | **Guessing instead of asking** | Meaning belongs to the user, facts to the tools: ask one to three questions with options when names, targets, routes, scope or acceptance criteria are unclear; an unfamiliar term is asked about first and researched only when the user does not know it; inspectable facts are looked up. The user's statements outrank the model's prior beliefs: no silent change of approach, every part of a request checked off, nothing unverified reported as verified. |
| 3 | **Sleeping or becoming unreachable** | Enforced in code: foreground waits move to the background after 30 s; a user message hands the waiting command to the background within about 2 s; foreground sleeps over 5 s are refused; job completion wakes the model. |
| 4 | **No plan, or an invisible plan** | Plan by estimated size: act silently under 5 minutes; show the plan and start without approval for 5–20 minutes; show it and wait for approval over 20 minutes. Re-plan when the estimate moves up; the user can redirect at any step. |
| 5 | **Not using the concise context and unlimited-token prompt** | Derive from the live official PTC composition, keep the tool catalog compact and load full schemas on demand, and state that this mode spends its token budget on reads, searches, commands and checks rather than rationing them. The prompt does not change billing or the real token limit. |

## Built for “everything is a plugin”

### 1. Dynamic preset and tool loading

Read the running host's official PTC declaration and inherit its rows as they are; only the persona, execution group, reachability guard, job wrapper and question wrapper are replaced. Rebuild only when the declaration or settings change, checked when settings change and once before each Deep PTC conversation is created or resumed, with no polling timer; fall back to the bundled snapshot with a warning if it cannot be loaded, parsed or derived. An official upgrade can add tools without a release of this preset; existing sessions are not forcibly switched.

### 2. Flexible creative-mode tools

Enable Deep creative mode from the side panel to give the current conversation the official creative tools and developer resources; the switch takes effect immediately without rebuilding the preset. Test candidate packages in a virtual DSH that copies your environment, as described below.

### 3. dsh-go screen-control adaptation

Screen-control tools stay in the initial PTC SDK, are not moved on demand, and are not quarantined on failure. Recognition uses the tool's own `resident` mark, `dsh-go/view`, its name or its provider mark. Deep PTC does not claim dsh-go's slots or replace its settings form; if the tool-state projection fails, that control stays empty without tearing down the composer or screen-control UI.

### 4. Wider execution environments

WSL Bash, PowerShell (including discovered 5.1 and 7 executables), Zsh and native Bash are supported. The choice applies to this preset only and does not change the global shell; sandbox, approval and process management stay official. WSL currently requires the host-authorized `danger-full-access` mode.

### 5. External plugin tools and workflows

This is the core interface: external plugins publish tools under their own contract; Deep PTC discovers them, loads them on demand, quarantines failures per conversation and falls back to official PTC. Extensions must support the installed host and publish into the `deep-ptc` scope; Deep PTC does not depend on any specific plugin or replace the executor.

Third-party plugins that query `composedPreset` share the same compatibility rules. The tested dsh-ops package recognises only `minimal/standard/ptc/cordis`, so its query receives `ptc` in a session that DSH mounts as `deep-ptc`. Quarantine applies only to tools attributed to external providers.

### 6. Leaner skill and tool loading

When the context is compacted, a skill card above the input lists only the skills still loaded, and the user decides which stay after the compaction (since 2.7.5).

Search summaries first, then load full schemas: six entries per page by default (maximum eight), up to six schemas within a 16 KB budget per load, and up to twelve recent selections. Quarantine persists with the conversation: clear unavailability blocks immediately; temporary failures need three in a row and a success clears the count; wrong arguments, denial and normal business failures are not tool failures; one reset clears only the current conversation. Skills load in two stages: discovery reads metadata and invocation permission only; the official `skill` tool loads the body.

Install the plugin, choose an environment under **Settings → Deep PTC**, and select **Deep PTC Mode** for a new conversation.

## Skill context card (1.8.5)

To skip the skill selection card, turn on **Settings → Deep PTC → Skills → Automatically keep all loaded skills**. This is off by default and applies from the next context compaction. Task cards still require your confirmation.

> Since 2.7.5 the card appears above the input only when the context is compacted and takes effect on Confirm; a kept skill that the summary absorbed is added again in its latest version. The 1.8.5 design below, including the per-turn choice that applies on the next turn, no longer applies.

A collapsible card in the chat transcript lists only the skills that are **still in context and not closed** — not the whole skill catalog. Each row shows the name, description and a switch, on by default; the card also offers **Keep all / Close all** and says how many skills leave after the next message. More than four rows fold behind “Show all”. Only the latest turn shows the card.

- A switch changes the next turn only. It is fixed when you send the next message and applied before the first model step of that turn.
- A kept skill stays in context without a reload; a closed skill has its tool-result body replaced with a short marker, while the durable log and human transcript keep the original text.
- A closed skill disappears from later cards until the model loads it again.
- If a new task really needs it, the model calls `skill` again and the card lists it immediately.
- The state is registered at the plugin root, so an existing Deep PTC session also rebuilds it from history after an upgrade; no new session is required.
- The card tracks skills loaded directly through the official `skill` tool and skills loaded by a PTC inner call inside `run_code`. The latter usually reach the program rather than the model context, so closing one only removes it from the card, not from program output. `/name` injections are not covered yet.
- A switch leaves no command row in the conversation (the session log still records it); only a failed switch shows a short error line in place.

## Conversation cards (1.9.9)

The model posts cards in the chat transcript with the `ui_card` tool. Cards are **composed**, not picked from fixed templates: a header (title, subtitle, icon, state tone), up to 6 blocks, a note and up to 4 buttons. Any combination is valid, so the model can create a new card for any situation.

- **Display blocks**: `stats` tiles, `rows`, `progress`, `bars`, `line` (with a hover tooltip), `donut`, `steps` (checklist or timeline), `table`, `tags`, `text`, `callout`.
- **Interactive blocks**: `choice` (single or multiple, with a preselected recommendation) and `field` (time, date or number).
- **Interactive displays** use an `explorer` with tabs or a discrete slider. Users can filter and sort its tables locally. Browsing does not submit a decision or wake the model.
- **Layout** pairs consecutive display cards by default. Below 580 px of available card space they stack. A trailing unpaired card, a decision or an explicit full-width card gets its own row. Explicit legacy triples remain supported.
- **Buttons** use `actions` even for a single choice. A button can use `run` to delete scheduled tasks or run a command in the selected environment, `reply` to send the choice to the model, or both. Each click settles the card. Repeating an action requires a new card.
- **Host availability**. If the model anticipates having to close or restart the DSH host running this chat, the task card requests changes and disables confirmation. Revise the scope and confirm a fresh card. Independent test hosts are unaffected.
- **Safety**: `{name}` placeholders in a command are filled only from times, dates, numbers and option values the card declared, so free text never reaches a shell; the server validates them again. Destructive buttons use the `danger` style.
- **Model input** includes a server-generated `[Deep PTC result]` receipt for submitted decisions. A typed interruption locks pending revisions as unanswered. Confirm on the replacement card. Cancelling an idle task records its result in the next model input without restarting work.
- **Design**: display, question, task and project cards share one shell (icon, kicker, title, status pill, footer), coloured by family: blue questions, green tasks, orange project cards. It follows the host's light and dark themes; the chart palette is validated for colour-vision deficiency and every value is printed, so colour never carries meaning alone. Interactive cards appear as soon as they are requested and all pending ones can be answered at once.

Nine built-in skills follow their effective feature switches. The skill manager identifies each owner. Other skills keep their independent visibility settings. Visibility allows on-demand reading. Context retention is decided separately at compaction.

Two optional skills ship with the plugin. The model sees their names and summaries in the catalog by default and reads the instructions on demand. Each can be hidden independently in the skill manager, including when creative mode is off.

- `deep-ptc-clean-code` guides design, refactoring and review, with a worked example of a stale reply and a shared decision rule.
- `deep-ptc-code-video-3d` covers programmatic video, 3D modeling, composition, lighting, camera movement and render checks, with a six-second camera example.

On-demand skills include DSH operations, local web testing, frontend design, interface visual design, primary-source research, Office delivery, scientific figures, Windows and WSL, DSH plugin development, virtual DSH testing and tool evaluation. Frontend design, visual design, primary-source research, Office delivery and scientific figures include a working HTML form, a light/dark variables and components page, a source passage locator, an Excel/Word report generator, and a measurement-to-SVG and card generator. The skill loader supplies the directory containing their examples.

## Workspace project cards

Settings and records belong to the DSH workspace ID. Directory changes and model switches preserve that identity. The legacy PROJECT-CARDS.md file stays in place after one-time migration. Use the project view to preview imports and export Markdown for sharing.

- **Automatic settings.** Every Deep PTC conversation in the same workspace uses the current approved rules. Child agents inherit the assignment workspace. An unbound session needs an explicit workspace. Folder nesting confers no access.
- **Four kinds**:
  - **Setting cards** (R ids) are yours, grouped as stack and environment, code conventions, constraints, workflow, product and other. The model can only propose changes, which take effect once you approve them.
  - **Implemented features** (F): the model records verified behavior, its entry point and relevant checks. Before changing related code, it reads these entries and retests existing behavior affected by the change. Users can question records for the model to verify and correct.
  - **User requirements** (Q ids) record the lasting requirements you have stated, with their status (active / done / superseded). The model checks new requests against them and asks you first when they conflict.
  - **Task records** (T ids) store archived work for on-demand lookup. Cancellation stays in conversation history.
- **The Project cards view** sits next to Chat / Trajectory / Stats in Deep PTC sessions. It opens with this conversation's task and the workspace's past tasks. You can browse cards by group, edit and submit them, or tick a box to have the model polish your edit first (it comes back as a proposal for you to approve). You can also browse history and roll back, approve or reject proposals, and question the model's records. Each submit, approval and rollback sends the model a message.
- **Getting started**: when project cards are enabled and a project has no setting cards, the model should initiate setup in its first visible reply with a specific question or grounded draft. Setup started in chat offers approval in that chat. Starting setup in the Project cards panel opens the main chat. Proposals from an existing setup guide also appear there. A reply steers its current task.
- **Edit protection.** Submit, delete, rollback and import check identity and revision. A stale draft can be reviewed again. History, proposals and the document share an atomic record under $DSH_HOME/storages/deep-ptc-workspaces.
- Under **Settings → Deep PTC → Cards** you can switch off conversation cards and project cards separately (both on by default).

## Task cards (the Deep task system since 2.8.2)

People write the way they talk: goals, limits, background and pleasantries in one message, spread over several turns. The task system first asks about what is unclear, then files it into one conversation card: you see a clear card, the model reads clean, numbered context.

- **Question cards**: the model asks about goals, details and requirements, each question with options and a recommendation. Your answers reach the model as structured text (question ids, option values and the words you saw).
- **Confirmation card**: the model drafts the card from your answers. Every item has an id (goal G, requirement or constraint C, acceptance A) and quotes your words, or is marked "inferred". The plugin checks that each quote really appears in your messages or card answers; text that no item cites and that is not marked as holding no task content goes back to the model. Your confirmation makes it task card v1.
- **Three states**: pending, confirmed, and was-confirmed (you wrote again after confirming, even just to ask for progress). Only a confirmed task continues on its own and lets the model decide within its constraints; otherwise code refuses mutating tools (writes, edits, shell, delegating to subagents, schedules), and the model can only read, search, ask and send a confirmation card. With nothing new to add, it sends a light "keep the current task card" confirmation.
- **Adjustment card**: to drop the task, remove or add a requirement, or add work, the model drafts an adjustment shown old beside new; your choices become a new version. Old versions are kept and the context only gains a note of the change.
- **Verified completion**: the model must give "pass + evidence" for every G and A; only a full pass completes the task, which is then archived as a project record card (T). For an item it cannot meet, it sends you an adjustment card.
- **Bookkeeping never interrupts**: recording progress and reading the card post no card and never wait.
- **In progress**: the confirmed task docks above the composer as one line with its state and acceptance progress; expand it for every item.
- **Continuation**: while the card is confirmed and no card waits for you, normal and deep-sleep modes both keep going; on a new question, normal mode asks you on a card and deep sleep decides within the constraints.
- **Subagents**: the main agent can hand a subagent its task card with task assign, which the subagent receives as confirmed. A subagent's questions go to the main agent on an internal question card. What you tell a subagent directly takes effect at once, is filed on its card and is reported to the main agent.
- **What the model sees**: the task card enters the context as one state part; later changes are appended as diffs, and after a compaction only the latest copy remains.
- Turn it off in Settings → Deep PTC (the task system sits under question cards, which sit under conversation cards).

## Panel, settings page and visual effects

The Deep PTC mode label, settings, and conversation UI switch between Chinese and English with DSH **Settings → General → Language**. Every entry point uses an official DSH extension point; the plugin changes no host layout and registers no keyboard shortcuts.

- **Settings → Deep PTC**: execution environment and shell; under Cards, the conversation cards, project cards and task system switches; Skills, which lists every skill from this plugin and from DSH with visibility and feature ownership; under Appearance, the visual effects switch and the capsule position (the effects switch lives only here, not in the side panel); copyable diagnostics to attach to interface bug reports.
- **Skill management**: Settings → Deep PTC → Skills lists every skill this plugin and DSH can load, labelled by source (plugin, DSH, project, user). Turning off "model visible" removes the skill from the model's catalog and makes the skill tool refuse it by name; typing /skill-name in a message still loads it explicitly. Instructions already in context stay until the task card's release action removes them. The list lives per profile under $DSH_HOME/storages/deep-ptc-skills/.
- **Native session panel.** Open the session panel in a Deep PTC chat. It docks when space allows and opens as an overlay on narrow screens. Official activity sections take precedence. Standalone controls remain available through their respective entry points.
  - **Execution environment**: WSL, PowerShell, native Bash or Zsh, for newly created Deep PTC sessions.
  - **Deep creative mode**: the switch, and the Virtual DSH card with Start / Open in sidebar / Stop.
  - **Compact by default**: an empty section takes one line, and explanations are hover tooltips.
  - **Order**: hover a section and drag the handle at its top left to reorder the environment, Deep creative mode, project cards, subagents, jobs, output files, SSH and tool state (or focus the handle and press ↑ ↓); the order is kept per browser.
  - **Subagents**: the state indicator and name on the left, with duration at the right of the same row; a row opens that subagent's chat in the official right sidebar.
  - **Background jobs**: six positions, up to five active jobs first and up to three finished jobs; overflow folds into one expandable row.
  - **Output files**: files this conversation wrote or delivered, newest first; click to open the file in DSH's native preview. Three positions are available, with overflow folded into one of them. The rule matches DSH's own deliverables card and also counts files written from `run_code`.
  - **SSH connections**: hosts this conversation reached, with their outcome, and the host aliases in `~/.ssh/config`.
  - **Tool state**: "OK" with a Reload link in its header (it reloads all tool states), and the failed external tools when there are any.
- **The capsule** focuses the native section when open. Configure the standalone panel location in Settings.
- **Panel location**: choose Beside conversation or Sidebar under Settings → Deep PTC → Appearance. In Sidebar mode the whole panel lives in the Deep PTC tab of the right sidebar and the capsule opens it; with dsh-better-sidebar installed it opens as one of its pages and can also go in its bottom workbench.
- **Panel width**: drag the panel's left edge, or focus it and use the arrow keys (Shift for larger steps) or Home/End; a double click restores 280px. The width is remembered, from 240 to 640px, and a docked panel leaves at least 540px for the conversation.

Visual effects apply **only while the conversation on screen is a Deep PTC session**, and only on the composer, send button, message bubbles, reply typography and session rows. They never rewrite the host's colour tokens or fonts, so switching conversations does not restyle the whole page: a hairline on the focused composer, a blue gradient send button, soft blue user bubbles, pointer spotlight, click ripple, a magnetic send button; while running, a glowing composer, a send-button ring and sparks rising in the chat transcript.

- Light rendering: effect styles target DSH's own stable attributes instead of measuring elements every frame; looping animations change only opacity or transforms; the spark canvas covers only the area around the composer at no more than 1.5 device pixels per CSS pixel and stops drawing when nothing moves or the window is hidden.
- With an appearance plugin such as dsh-claude-style or dsh-refined-ui installed, effects start off; turning them on keeps your choice. The standalone dsh-refined-ui is never drawn twice.
- Everything honours reduced motion.

## SSH

The panel can copy a general SSH check command or DSH Go connection details. Normal SSH, SCP, SFTP and forwarding work uses OpenSSH. DSH Go can start managed `dsh web` on a POSIX remote host, or attach to an existing service on Windows. Use the actual service port and configure authentication in the client. Copying these details prepares information.

DSH allows a blank session to select another preset before its first turn starts. It locks that choice once a turn has started. Deep PTC command gates follow the host's current selection, which is also used by the UI.

Deep PTC reaches external hosts through the local OpenSSH client in the selected environment's shell; it adds no transport of its own. The model is told where the client is, which host aliases `~/.ssh/config` defines (names, addresses, users and ports only, never keys), and how to use them: always non-interactive (`BatchMode=yes`, a connect timeout), no interactive remote shell, never waiting for a password or host-key prompt; on an authentication failure it stops and tells you instead of trying other credentials or disabling host-key checking; long remote work runs as a background job. In WSL, SSH runs inside the distribution with its own `~/.ssh`.

## 1.7.2: lightweight, on-demand tool orchestration

One tool/skill directory, `deep_ptc_tools`, coordinates discovery. Task operations still belong to external providers and the current official PTC tools.

- **Search summaries, then load definitions.** Local metadata search prefers external tools, then returns official candidates when no extension matches. Pages default to six entries (maximum eight); disclose up to six complete schemas within a 16 KB budget per load. Official tools stay available; up to twelve recent extension selections enter the host-generated PTC SDK on demand.
- **Quarantine what is actually broken.** A tool that is clearly unavailable (a missing module or API, or a declared unavailable state) is quarantined at once; temporary and unexplained failures need three in a row, and a success clears the count. Wrong arguments or paths, denial, cancellation and normal results describing their own subject (such as a failed build) are not tool failures. Official tools are never quarantined, including those in the profile's root composition (such as `lsp` and `terminal_*`). After quarantine, execution is blocked in code and state persists with the session. Agent recreation, conversation restore and provider reload do not lift quarantine. Capture provenance and reset generation before dispatch; late pre-reset results cannot contaminate the new state. Empty results, normal pagination and ordinary nonzero command exits are not failures either.
- **Finish the task; do not diagnose failed providers.** Correct wrong input and retry a temporary failure at most twice. Once a tool is quarantined, move promptly to a working equivalent or official fallback, with no probing, retrying or root-cause investigation. Read back only the task state necessary to avoid duplicate effects after a potentially partial mutation.
- **Brief completion reporting.** The model lists failed tools and declared provider names at completion. The runtime also projects an expandable compatibility notice after a turn ends. Unknown ownership is reported as unknown, never inferred from a tool name.
- **One-click reload.** “Reload all tool states” clears quarantine and on-demand selections for the current conversation without a model call or stopping running jobs. The user slash command `/deep-ptc-reset-tools` provides the same action. The tool state and this command are registered at the plugin root, like the skill card, so they work in an idle conversation too.
- **Two-stage skill use.** Search the host's resolved, model-invocable skill metadata, then load the exact name with the official `skill` tool and follow its full instructions. Reuse instructions already in context. Discovery never reads skill bodies.

```js
// Inside the official run_code tool; discovery itself never executes a found task tool.
const matches = await tools.deep_ptc_tools({ action: 'search', query: 'search files' });
const loaded = await tools.deep_ptc_tools({ action: 'load', names: ['actual_tool_name'] });
const skills = await tools.deep_ptc_tools({ action: 'skills', query: 'build test' });
// Next use each actual tool schema, or the official skill loader for a selected skill.
```

Set `compactToolCatalog: false` under `deep-ptc-settings` to retain the full host SDK while keeping quarantine and reset. `toolCompatibility: false` disables the entire new layer. Optional `toolPreferences` still guide choices between existing tools.

Compaction only changes an untouched SDK section generated by the installed official renderer. Provider-owned/custom SDKs keep their own loaders. Extensions must support the host and publish into `deep-ptc`; this layer does not override hidden tools, authorization or an unloaded whole executor. Actual OPS/online-model end-to-end integration has not been performed.



## Enforced reachability: no sleeping, always interruptible

From 1.5.0, "don't sleep or wait" is enforced by plugin code, not just requested in the prompt:

| Situation | What the code does |
| --- | --- |
| A foreground command runs long | After **30 s** (configurable, 5–600) it moves to a background job and keeps running; a larger requested `timeoutMs` is capped |
| You send a message while a command runs | The foreground wait ends within about 2 s, the command continues in the background, and the model reads your message; job completion still wakes it |
| `job_output` waits on a job | Capped at 30 s, ends early when you send a message, and waiting again while your message is unread is refused |
| The model writes `sleep 60`, `Start-Sleep 30` or `timeout /t 20` | Foreground pauses over 5 s are refused (`run_in_background` commands are exempt); short readiness loops such as `sleep 1` still work |
| `setTimeout`, `setInterval` or `time.sleep` in a `run_code` program | Known waits over 5 s are refused; unresolved durations pass through; polling one running job more than 3 times in one program is refused |
| `ask_user_question` | Replaced by immediate `ask_user` question cards while conversation cards are on (the current turn waits for your answer); with cards off it runs in timed mode: 120 s by default, at most 300 s, `-1` refused. An unanswered question becomes pending and your later answer arrives as a message; typing a reply instead of using the card ends the wait at once |

These rules apply only to Deep PTC sessions. They rely on the desktop "busy Enter" setting being **steer**; with **queue**, messages wait for the whole turn to end.

```yaml
- id: deep-ptc-settings
  config:
    foregroundSeconds: 30   # foreground wait cap in seconds, 5-600
```

## Choose an execution environment

Open **Settings → Deep PTC**, choose an environment, save, and create a new **Deep PTC Mode** session.

| Selection | Host | Executor / tool |
| --- | --- | --- |
| Automatic | Windows / macOS / Linux | PowerShell on Windows, Zsh on macOS, Bash on Linux |
| WSL Bash | Windows | Explicit `wsl.exe ... --exec bash -lc`, tool `bash` |
| PowerShell | Windows | Official native PowerShell executor, tool `pwsh` |
| Native Bash | Windows | An absolute path to `bash.exe`, such as the Niubash binary bundled with `dsh-ops` |
| Zsh | macOS / Linux | `/bin/zsh -lc` on macOS; installed `zsh` on Linux; tool `zsh` |
| Native Bash | macOS / Linux | Official Bash executor, tool `bash` |

Unsupported choices are disabled according to the Host, not the browser OS, and rejected by the Host schema. Leave the WSL distribution blank for the Windows default or enter an installed name such as `Ubuntu`. Zsh must be installed when selected on Linux.

The selection changes the real executor, tool contract and environment instructions. Executors live in a preset-local `shell` realm, independent of the global shell and other presets. Settings register a new preset revision for new sessions. Existing sessions and background jobs retain their revision: create a new session to change environment safely.

WSL source uses Linux/POSIX syntax, while file tools and `workdir` use Windows host paths. Distribution, cwd and source are distinct argv entries passed through `wsl.exe --cd`; no surrounding shell string is assembled. Login-shell configuration in the selected distribution controls Linux PATH and proxy setup. Windows environment variables are not all automatically exported into Linux.

### Sandbox behavior

Native PowerShell and the macOS/Linux shells use Harness sandbox, approval and process management. On Windows, WSL and native Bash require execution already authorized as `danger-full-access`. Choose PowerShell for confined Windows work.

PowerShell, macOS/Linux Bash and Zsh can use a discovered executable. On Windows, native Bash accepts an absolute path to `bash.exe`, such as `<profile>/node_modules/dsh-ops/runtime/win32-x64/niubash/winuxcmd/bin/bash.exe`. If that path is unavailable, new sessions keep the official shell.


### The selection holds on every execution path (1.9.9)

- Card buttons use the shell tool, working directory, sandbox and approval policy of the current session. Confined WSL calls are refused. After a 30-second foreground wait, the host may return a managed background job ID.
- Safe mode used to fall back to the whole official composition, which is PowerShell on Windows. It now keeps the selected WSL/Bash/Zsh unless the failure is in the execution rows themselves.
- The WSL instructions now say to work with Linux tools inside WSL by default and to call powershell.exe through interop only for steps that genuinely need Windows (GUI, registry, Windows-only programs), saying so when it does.

### Configure a tool replacement for the preset (#23)

In the existing `deep-ptc-settings` configuration, specify a tool name and optionally its preset row and replacement. For example, install a plugin that provides `pwsh_safe`, then configure the preset:

```yaml
- id: deep-ptc-settings
  config:
    toolOverrides:
      - tool: pwsh
        row: tool-pwsh
        replacement: pwsh_safe
```

The rule is scoped to Deep PTC. `tool` hides the inherited tool of that name. `row` disables the entire named preset row, including any other tools it registers. `replacement` is optional. If its provider has yet to load, the model is told that the replacement is unavailable for that request. Calls use the replacement’s own schema and permission policy.

Existing `disabledShellTools: ['pwsh']` configurations keep working. A card command reports an error when its session’s shell is disabled. A reply button can send the decision to the model, which can then use an installed replacement. New sessions use the updated preset settings.

## Deep creative mode and isolated plugin previews

Enable **Deep creative mode** in its own section of the side panel; the switch applies to the current conversation only, takes effect immediately and does not rebuild the preset. Subagent conversations do not show it. The mode discovers the host’s creative tools and development skills, including Cordis Inspect where available.

Develop in a checkout separate from the active plugin installation, build the candidate and run `npm pack`.

**Virtual DSH.** The Virtual DSH card in the side panel starts a fresh DSH Web instance with the same host version as the desktop app (it uses the CLI the desktop app ships), the same plugins, skills, agent presets and settings, and none of your sessions, workspaces, memory or `AGENTS.md`. It signs in with the credentials of the DSH that launched it: they are copied at start and deleted first at stop, and no account is ever bundled with the plugin. Only one runs at a time; it opens in the right sidebar, and stopping it removes its directory. A crash leaves a directory that the next start sweeps.

**The `virtual_dsh` tool** (creative mode) lets the model drive it: `start` (optionally with `package`, the built `.tgz`), `status`, `restart`, `stop`, `logs`, `add_plugin` / `remove_plugin` / `list_plugins` for extra plugins (a `.tgz`, a directory or an npm name), `read_config` / `write_config` for its `cordis.patch.yml`, and `chat` / `transcript` / `sessions` / `cancel` to hold test conversations in it and read back replies, tool calls and errors. The first action that starts, changes or talks to it posts an approval card in the chat: the model proposes a start count, you can change it, and allowing grants that many starts for the conversation; inside the count it does not ask again, and it posts a new card when the count runs out. A side-panel start authorizes the conversation too. Changes restart it on the same port, so an open sidebar tab keeps working. The `deep-ptc-virtual-dsh-testing` skill describes the testing procedure.

Without the tool, the same launcher runs as a managed shell job: `node "<plugin directory>/lib/creative/preview.mjs" --package "<absolute path to the built .tgz>"`, with `--cli <path>` for a specific DSH CLI and `--no-credentials` to start signed out. The creative prompt supplies the launcher and CLI paths. Desktop-only APIs need desktop verification.

## dsh-go and other external tools

Deep PTC can use other plugins within the same task: **DrawAI** reads, edits and exports diagrams; **guizang-design** supplies page, slide, social-card and writing skills; **Agentero** supplies paper and note tools; **dsh-ops** recognizes the preset for its execution environments; and **DSH Go** receives screen-tool availability and SSH connection assistance. **dsh-context** can read skills from the current Agent's service for context inspection.

Version 1.9.2 prevents repeated stale-revision rejections from quarantining a working editor. Twenty-six actual DrawAI, guizang-design and Agentero host tools passed isolated interface checks; DrawAI file editing and SVG export also passed. Design generation, the paper CLI, phone connections and video rendering have their own dependencies and verification limits. See the [plugin workflow details](COMPATIBILITY.md).

External plugins are discovered from what they actually register. Tools and workflows are chosen by capability first. Official PTC tools stay available and are the fallback when a third-party tool fails. No external plugin, including dsh-go, is a dependency of this package.

**dsh-go** (the phone app and its screen-control surface) stays usable inside a Deep PTC session:

- Screen-control tools remain in the initial PTC SDK. They are not folded into the on-demand catalog and they are not quarantined after a failure. A tool qualifies when it sets `resident` (or `deepPtc.resident`), when its presentation carries the `dsh-go/view` key, when its name is `intent`, `collect`, `tap_xy`, or starts with `screen_`, or when its provider is marked as dsh-go, screen control, computer use, or phone control. Any other plugin can use the same `resident` flag. Ordinary extensions stay on demand.
- Deep PTC does not declare dsh-go's own slots and does not replace its settings. Those forms still come from the Cordis schema, so the app renders them itself.
- The panel reads its own state first. If a projection is missing or the session belongs to another preset, that part is left out; a failure in the panel leaves the conversation, the input row and the screen-control chrome in place.

Phone screen control was not clicked on a device for this release. The guarantee above is the SDK membership, the quarantine rule, and the composer failure path.

## 1.8.0: session-scoped preset identity

External plugins often use the preset ID to enable capabilities. The adapter runs only for sessions using Deep PTC. DSH mounts `deep-ptc` and records that preset ID on the session. A plugin such as dsh-ops that relies on official preset IDs receives `ptc` when it queries `composedPreset`.

- **Layer 1 (native)**: an external plugin that does not limit preset names receives `deep-ptc` and works as-is; a plugin that explicitly declares support for `deep-ptc` also receives the native id.
- **Layer 2 (compatibility alias)** returns `ptc` by default when the caller's gate requires an official preset ID. The alias applies to that query.
- Host calls that must stay exact (subagent child headers, scheduled session creation, the registry itself) always receive `deep-ptc`, so inheritance and scheduling are unaffected.
- A normal PTC session already returns `ptc`; every other preset is returned unchanged. The official PTC preset is not replaced, and DSH is not modified.
- Creative mode and the plugin lab: loading reads the host roster and documents only, never `composedPreset`. A creative row mounted into a Deep PTC session that accepts only `cordis` gets `cordis`; a normal creative session is unchanged.
- `composedPreset` returns one ID per call. The adapter selects a layer from the caller's package or explicit settings before returning. The host exposes no callback for the caller's validation result. The settings are `presetCompat`, `presetFallback` and `presetSupport`.

Limitation: this wraps the host's `agentPresets.composedPreset` instance and depends on its internal signature, so re-check after a DSH upgrade. The per-package probe is heuristic; dynamically assembled ids may not be recognised.

## Working contract

- Spend the budget on the work: the persona grants an unlimited token budget in this mode, so it does not skip reads, searches, commands or checks to save tokens. Guardrails forbid padding, and compaction, pruning and subagents keep each request inside its finite context window.
- Stay reachable while work runs: no sleeps, busy-polls or long foreground calls. Long commands run as background jobs while the model continues short steps and checks progress without blocking; with nothing left to do it states what is running and ends the turn. Job completion wakes it, and user messages are handled immediately.
- Plan by expected size: five minutes or less, plan internally and act; five to twenty minutes, show the plan and start without approval; more than twenty minutes, show the plan and wait for approval. Re-plan when the estimate moves up a band. Explicit plan mode always wins.
- Ask instead of guessing intent: meaning belongs to the user, facts to the tools. Unfamiliar names, competing targets or routes, authoritative sources, expected process, acceptance criteria and scope are asked about rather than guessed or searched for; inspectable facts are looked up. One to three questions with options, recommended first; the user's answer wins.
- Work visibly: one sentence before each `run_code`, longer updates at milestones, never more than two or three silent tool calls.
- Verify changed behavior and stop when criteria are met; delegate only genuinely independent work and collect results through the actual tool's channel.

A prompt changes the model's working tendency, not the real token limit or billing, and compliance is not guaranteed. The setting that actually controls thinking depth is the model's `reasoningEffort`.

## Install or upgrade

For the supported Node and DSH versions see the 3.7.0 requirements above.

```js
plugin_manager({ action: "install_bundle", target: "dsh-deep-ptc-mode@3.7.0" })
// Or from a local checkout or archive:
plugin_manager({ action: "install_bundle", target: "C:\\path\\to\\dsh-deep-ptc-mode" })
// Or target: "C:\\path\\to\\dsh-deep-ptc-mode-3.7.0.tgz"
```

Repository locator: `github:lishize20040802-rgb/dsh-deep-ptc-mode`. It installs content actually published there; a local upgrade does not publish to GitHub or npm.

Installing the same bundle updates it. Upgrading from the persona-only release requires a Host plugin reload; reopen the app if the settings card has not appeared. Installation does not change the default mode for unrelated new sessions.

Settings persist through the active profile's Cordis patch:

```yaml
- id: deep-ptc-settings
  config:
    environment: auto       # auto | wsl | powershell | zsh | bash
    wslDistribution: ''      # blank uses the Windows default
    shellExecutable: ''      # blank keeps the official lookup
```

Feature switches form a tree (cards → question cards → task system → deep sleep, and so on) and all default to on; a child of a switched-off feature is inactive but keeps your choice. The old `pluginLab` setting is no longer read.

Prefer the UI, which uses revisioned, atomic Host form writes.

## Mode isolation

Runtime features serve sessions currently selected as `deep-ptc`. The preset mounts its tool directory, tool state and execution environment. The skill projection starts from the creation header and folds valid host `agent-preset/selected` events. Commands, `agent/pre-step` and the client panel check the current selection. Other modes keep empty skill state, and a missing creation header starts inactive.

## Compatibility and development

**Plugin compatibility (2.8.2)**: plugins that change the context order (such as billion-context, or any compaction plugin that reorders, replaces or trims context) are not supported, and neither is dsh-claude-style. Plugins that only read or show the context, such as dsh-context, are supported. dsh-mobile-plugin, dsh-context and representative drawing, office, finance, search and browser plugins were installed alongside Deep PTC on an isolated instance without conflict; untested tool plugins are generally fine. See [plugin workflows and verification](COMPATIBILITY.md).

Deep PTC is composed at load time from the PTC preset the installed Harness declares (`@deepseek-ai/dsh-web-app/presets/ptc.patch.yml`). Every official row is inherited as-is; Deep PTC replaces only its persona text, swaps the two platform-switched shell tools for one isolated execution group, adds the reachability guard, and wraps the official job and question tools. The wrappers and the execution group never name an official module themselves: they load the module the official row names (and the shell executors the base deployment declares in `@deepseek-ai/dsh-base/cordis.patch.yml`), with the official options. An official PTC change therefore reaches this mode without a plugin release, and a removed or renamed upstream module cannot leave a stale row behind. When the chosen execution environment cannot be mapped onto the official rows, those rows are kept and the change is logged. If the declaration cannot be resolved, read or parsed, the bundled `lib/preset.json` snapshot is used as a fallback and the fallback is logged.

Because the declarations are resolved through the host runtime, every host package the plugin imports statically is declared in `peerDependencies` — including `@deepseek-ai/dsh-web-app`. The host routes those names to the installation for a linked plugin; `npm run check` fails if one is missing, which is what keeps a `link:` installation on the live declaration instead of silently using the fallback snapshot. `compatibility.json` records the upstream release the checked fixture was taken from and its hash; `npm run check` verifies that the bundled fallback still derives the same preset as that fixture and that the inheritance invariants hold. The engines range is an installation floor, not proof that every future release was tested, so run `npm run check:upstream -- <path>` against a new release before trusting it.

```sh
npm ci
npm run build:client
npm run check
npm test
npm run record:contract                    # after an intended change to prompts, tools, commands, projections or slots
npm run check:upstream -- /path/to/the/new/upstream/ptc.patch.yml
npm run sync:snapshot                      # refresh lib/preset.json and lib/base-snapshot.json from the installed declarations
PTC_RUNTIME_MODULES=/path/to/dsh/node_modules node scripts/check-preset.cjs  # loader-level row resolution on a real runtime
PTC_RUNTIME_MODULES=/path/to/dsh/node_modules node scripts/check-reachability.mjs  # interruptible waits on a real runtime
npm pack
```

The checker parses `!!js` as data and asserts the derivation invariants: every official row survives unchanged except the persona, the shell rows and the two wrapped tools (including when the official preset nests them in a group); row ids stay unique; derivation is deterministic across ten platform/environment pairs. Tests cover future compositions as well (unknown rows, reordered rows, removed shell or wrapped rows), plus platforms, argv boundaries, confined WSL refusal, atomic settings writes and stale revisions. Real-task evaluations should measure successful completion, unnecessary questions, scope expansion, background-work collection and latency.

`npm run check` also compares the plugin with its recorded contract (`scripts/contract.mjs`, snapshots in `scripts/snapshots/`): it runs the plugin on a stand-in host in an isolated temporary home and compares the exported constants, every prompt piece rendered for a Deep PTC conversation, a subagent and plain PTC, the tools, commands, projection keys and versions, the published preset, logged errors, client slots and the zh/en dictionaries. Review `scripts/snapshots/prompts.md` whenever it changes: those are the model's words. `scripts/check-live-update.mjs` keeps every name an earlier release exported available and keeps each runtime bridge in its file, since a live update links new code against modules still in memory; the client build fails when a module in `src/client/` uses a name of `index.js` it does not receive.

Main files: `cordis.patch.yml` is the settings entry; `lib/index.mjs` declares the settings and wires the layers, `lib/preset-build.mjs` derives the preset and `lib/preset-watch.mjs` publishes it and keeps it current; `lib/layer.mjs` is what every layer shares; `lib/model.mjs` builds isolated execution configurations; `lib/executor.mjs` extends the official bash executor for WSL/Zsh; `lib/terminal.mjs` runs the official shell tool the declaration names, with interruptible waits and the Zsh dialect; `lib/jobs-tool.mjs` and `lib/ask-user.mjs` run the official job and question tools the declaration names; `lib/host.mjs` resolves those official modules through the installed runtime; `lib/guard.mjs`, `lib/rules.mjs`, `lib/sleep-lint.mjs` and `lib/reachable.mjs` implement the pause/polling guard and interruptible waits; `lib/client.js` is the generated client bundle built from `src/client/`; `lib/upstream.mjs` locates and parses the installed PTC declaration; `lib/preset.json` holds the persona and the fallback snapshot used only when that declaration is unavailable.

Uninstall with `plugin_manager` action `remove_bundle`, target `dsh-deep-ptc-mode`. Local link installations depend on their source directory: uninstall before deleting it.

## Author

Deep PTC mode is written and maintained by [lishize20040802-rgb](https://github.com/lishize20040802-rgb).

- Issues and feature requests: [GitHub issues](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues)
- Email: lishize20040802@gmail.com

### Contributors

Thanks to these contributors for merged pull requests:

- [Freezecatmeow](https://github.com/Freezecatmeow): found and fixed the Web profile boot timeout caused by plugin startup waiting on host services ([#18](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues/18), [#19](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/pull/19)).
- [GYT-Lucas](https://github.com/GYT-Lucas): the duplicated Agent presets settings entry and official preset-gate compatibility ([#13](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/pull/13), [#14](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/pull/14)).

Bugs in DeepSeek Harness itself belong upstream, at [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness).


Runtime boundaries: pause checks distinguish executable waits from strings, comments and ordinary timer callbacks. Known constants/products are checked; unresolved durations pass through. `wsl -- sleep 20` really pauses and remains refused. Static checks are not a complete language interpreter. Arbitrary run_code, synchronous subprocesses and long workflow waits cannot currently guarantee early steering; use managed jobs for long work. Official tools are never quarantined, including by stale records. Unattributed tools remain available; quarantine requires positive external attribution.

Version 1.7.3 first reads the running host’s public PTC registry, then discovers installed declarations if that API is unavailable, and uses a warned snapshot only as the final fallback. Registry/declaration or plugin-setting changes automatically refresh new preset generations; changed module sources invalidate attribution caches. No pinned DSH version selects the tool inventory, and leased sessions are not forcibly switched.
