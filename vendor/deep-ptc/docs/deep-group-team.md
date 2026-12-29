# Deep Group team progress and Git handoff

[中文](deep-group-team.zh.md)

For the new primary and child model flow see [the guide](model-workspace.zh.md). This page covers existing advanced teams and legacy controls.

For Deep PTC 3.7.0 on desktop and web. Tested on an isolated DSH 0.4.0-rc.1 web profile.

## OpenCode in an existing team

Configure [OpenCode CLI](https://opencode.ai/docs/cli/acp/) on the DSH host and refresh Deep Group. In a conversation with an existing team, open **Connections & advanced → Show legacy controls** and wake OpenCode. Choose a model and any available reasoning effort in **OpenCode Chat**. You can bind a worktree, exchange cards and assign or review work. If a saved model or mode disappears, select a replacement before sending. Missing quota data is shown as unknown.

Discussions use Plan. Confirmed work uses the selected mode. Local OpenCode permissions apply in both modes, so Plan cannot guarantee strict read-only access. A tool permission card lets you approve one request or reject it. A session grant for delegating work does not grant tool permissions.

## Proposing a task with a Codex leader

Describe your goal and acceptance checks in Codex chat. During read-only planning the leader can read team information and submit a task card using the built-in team tool. After confirming the card, choose to continue that task to use your saved execution permissions. Ordinary discussions stay read-only.

The chat header reflects MCP events from Codex. After a connection failure your next message reconnects without automatically resending the previous request. Check for a pending card first. If approval is denied, check the leader, task state and managed Codex policy. Silent and full-access team turns accept approval requests only for the built-in team tool.

## Group System

Choose a built-in leader, confirm the main task and continue the confirmed assignment. Ask the leader to inspect `overview`, create work items, define checkpoints and submit a plan. You can also build a plan from existing work items in Team progress. Check the triggers, members, independent reviewers, fallback reviewers and start limits before authorizing it. A preview cannot run work. Renaming or narrowing a plan retains approval. Widening scope needs a new decision.

Pending plans and one-time consultations appear above the composer in the main conversation and member chats. Decide there, or choose **Later** and reopen the request when convenient. A new revision prompts again. The Team progress tab shows the same decision and lets you revoke an active plan. Declining an old request cannot revoke an approved plan.

The leader also works on the hardest items. A member may set personal reminders, wait for a specific dependency or request collaboration. Only an approved plan can automate a handoff. High priority is a presentation hint. Waiting members end their turn. A sleeping CLI stays disabled until the user enables it. Independent clients retain manual board access.

Read `system.guide` for the current version and examples. Use `plan.preview` then `plan.commit` with the token, `personal.put` or `personal.cancel` for personal arrangements, and `member.wait` to park. Calls use the existing team tool. Writes have an operation ID. Use `system.view` or `system.explain` to inspect readiness. Leaders route collaboration requests with `request.route`. A received card never grants permission or certifies a delivery.

Quota estimates and start counts are separate. An exhausted window remains restricted until fresh evidence arrives. A review can use a specifically authorized alternate reviewer. The plan defaults to 12 starts overall, six per member, one personal resume per item and one start per rule with unknown quota. Low quota requires an explicit priority allowance. The task's own controls still apply.

Pause prevents new work. Resuming the same task after revoking its plan does not restore automatic continuation. Check external effects before retrying anything marked uncertain, including a turn interrupted by a restart. Only select retry if the old attempt was never executed. Already completed handoffs are not replayed.

## Team leadership

Set optional overall and domain ratings, relative cost and notes under **Deep PTC settings → Deep Group**. Select an awake leader from a conversation or the Team progress tab. The user can also lead or keep peer mode. Only the user appoints a leader. A leader can work alone, choose a single qualified member, or ask for one-time permission to consult an awake specialist. Switching tabs never transfers ownership.

Use `overview` with optional `domain` and `minimum` to read progress without sending receipts. Use `project.read` for shared project cards. A leader can propose `task.propose` with `leaderRev`, `taskRev` and inferred goal and acceptance items. The user confirms the original task card. Check the current task version in a managed member's composer to continue execution for one message. Other messages use the CLI's discussion settings. Work reports, reviews and task completion use separate records.

Temporary `brief.publish` cards expire after four hours by default and lose authority on withdrawal, handoff or a task change. They never write project cards. Only the native parent can register and finish its own child work. External clients remain independent processes. The platform cannot enforce the behavior of their local tools.

Only the user and leader see capacity estimates. The DeepSeek balance lookup is user-triggered and uses the signed-in account. CNY 5 or more is ample. Native usage signals, manual entries and self-reported percentages expire after at most 15 minutes. Missing usage is unknown.

Open Team progress → Git repositories and worktrees, authorize a local repository by absolute path and bind an existing checkout to a member. An external process keeps its own working directory. Expand a Git delivery and enter a target branch or commit to run a trial merge or check ancestry. Neither action performs a merge. Verify each replacement delivery separately.

Copy the [deep-group-member](../skills/deep-group-member/SKILL.md) directory into your external client's skill directory. Keep pairing credentials separate from instructions, chat and Git.

Deep Group team progress is a shared board for one main Deep PTC conversation. DSH itself, the CLIs that Deep Group launches, and agents the user started separately (Claude Code, Codex, Antigravity, OpenCode or a script) all read and update it through one server-side service on the local DSH host. The board carries intent, status, messages and receipts. Git carries code. The Deep Assignment Block still owns task confirmation, pause, acceptance of the main task and deep sleep: a delivered or accepted work item never closes the Deep PTC task.

## What the user sees

The **Team progress** tab in a Deep PTC conversation (beside 对话 / 轨迹 / 特点卡片) shows:

- counts: open work items, task version, execution (running / waiting / paused), blockers, requests waiting for the user, deliveries to accept;
- filters: all, mine, blocked, to accept;
- one row per work item: owner, reviewers, phase, the latest report with content (done / next / needs), dependencies, last update, latest delivery (version, status, commit, branch, files, tests, uncommitted files not included, missing objects, wrong base) and merge state;
- expanded: requests with every recipient's receipt and the last replies, the item's timeline, and accept / request-changes buttons on a submitted delivery;
- members: online, offline with last activity, revoked, bound worktree; pairing and revoking external clients.

The view works at 1360 px and 375 px. A button is disabled while its request is in flight, so a double click sends one request.

## Identities and access

The caller is always derived from its credential, never from a request field.

| Caller | Credential | Acts as | Reaches |
| --- | --- | --- | --- |
| Browser | DSH web session | `user` (private view with local paths) | `/deep-ptc/group/team` |
| DSH model | none (in-process tool) | `dsh` | `deep_group` action `team` |
| CLI launched by Deep Group | per-member bridge token, revoked on sleep, clear and context change | `codex` / `claude` / `antigravity` / `opencode` | bridge `/v1/team` and the existing group routes |
| Paired external client | `dgt.<teamId>.<secret>`; only its SHA-256 is stored | `x-…` member | bridge `/v1/team` only |

Scopes: `read`, `report`, `request`, `review`, `plan`. A read-only observer gets `read`. Member, repository and pairing operations are the user's only. Moving a launched CLI to another worktree is the user's only. Revoking a member refuses its next call; re-pairing issues a new credential and the old one stays refused.

Shared text drops absolute paths (`…/basename`). Worktree and repository paths appear only in the user's own view. Private chats, credentials and full logs are never part of the board.

## Records, revisions and receipts

Every change is one record appended to the conversation log (plugin event `plugin:dsh-deep-ptc-mode/team`) and folded into the `deepPtcTeam` projection:

```json
{ "v": 1, "seq": 17, "at": 1797094649438, "actor": "x-alpha", "op": "progress",
  "opId": "a-p1", "itemId": "W1", "text": "…", "changes": [ … ], "result": { … } }
```

- **op id**: a retry with the same `opId` applies once and returns the first result with `duplicate: true`.
- **expected revision**: claim, start, block, unblock, deliver, review, update and close carry `expectRev`; a stale one is refused with `conflict` and the latest item, so the caller re-reads and resubmits. Nothing is rolled back.
- **sequence**: the server assigns gapless sequence numbers under a per-team lock, appends the record, then answers. A caller hears "saved" only after the log has the record.
- **cursor**: `changes {since}` returns the events after a cursor; when the log no longer reaches back it returns `reset: true` with a full snapshot. Reads can long-poll (`wait`, at most 30 s).
- **Receipts** progress from `saved` to explicit `received`, then `acknowledged`, `changes_requested` or `blocked`, and finally `done`. A request update bumps its version and resets receipts to `saved`. Reads never acknowledge a request.

Ordinary board updates and progress reads never launch a CLI. A user-approved consultation may notify an awake, idle managed recipient. Pausing blocks dispatch and resume does not replay pending requests. A paired independent client reads the question from its inbox. Pairing with report privileges gives a member access to project cards.

## Operations

Use `overview {domain?, minimum?}` for a silent progress read and `project.read` for shared project cards. Other reads include `list {filter: all|mine|blocked|review}`, `changes {since, wait?}` and `get {itemId}`.

Writes (each with an optional `opId`):

| Op | Who | Arguments |
| --- | --- | --- |
| `item.create` | User or appointed leader. In peer mode, a planner or a reporter creating their own item | `title, owner?, reviewers?, dependsOn?, summary?, leaderRev` |
| `help.ask` | Appointed agent leader | `to, title, body, leaderRev, taskVersion` |
| `help.decide` | User | `id, allow` |
| `brief.publish` | Appointed leader | `title, body, minutes?, taskVersion, leaderRev` |
| `claim`, `start` | owner | `itemId, expectRev` |
| `progress` | anyone with `report` | `itemId, done?, next?, needs?: [{who, what}], evidence?, expectRev?` |
| `block`, `unblock` | owner | `itemId, expectRev, on, what` / `blockerId` |
| `request`, `request.update`, `request.close` | `request` scope | `kind (handoff, question, interface_change, review, bug, decision), to, title, body?, diff?, version?, itemId?, needsUser?` |
| `respond` | a recipient | `requestId, state, text?, version?` |
| `deliver` | owner | `itemId, expectRev, summary, tests?, git?: {worktree?, commit?, base?} \| false` |
| `review` | reviewer or user | `itemId, expectRev, deliveryId, commit?, verdict: pass\|fail\|changes, text?` |
| `trial.record`, `merge.record` | owner, reviewer, DSH or user | `itemId, target, deliveryId?` |
| `lease.set`, `lease.clear` | the member itself (external) or the user | `path` / `member` |
| `repo.add`, `member.add`, `member.revoke`, `member.repair`, `pair` | user | |

## Git handoff

All Git calls are read-only: `GIT_OPTIONAL_LOCKS=0`, no fetch, no checkout, no write to the repository, its index or any worktree. Nothing is ever written into a branch by this feature.

- **Repositories** are authorized by the user and identified by their common Git directory, not by folder or branch names. A member binds a worktree inside an authorized repository; a worktree of another repository is refused.
- **Delivery** freezes the full commit, base (default: merge base with the default branch), file list with status, line counts and binary flags, summary and tests. Uncommitted files in the worktree are counted and marked as not part of the delivery. A later branch move never changes a frozen delivery. A SHA this machine does not have is recorded as `objects: "missing"`; nothing is fetched. A base that is not an ancestor is reported.
- **Trial merge** runs `git merge-tree --write-tree` with a throw-away object directory: path overlap (risk), confirmed conflicts, renames, deletes, binaries and target drift are reported separately. A Git failure is `error`, never `clean`.
- **Merge state**: ancestry proves `merged`; patch-equivalent commits (cherry-pick, squash) show as `equivalent` for the user to confirm; otherwise `not_merged`. Review verdict and merge state are independent: accepted-but-not-merged and merged-but-failing are both visible.
- **Launched CLIs** run in their bound worktree. A new binding stops the runner, revokes its credential and starts a fresh native thread there. A removed worktree is reported; the CLI is not started in the main directory or anywhere else. Moving the main conversation's workspace keeps the existing isolation rules.
- **Host capability**: the RC worktree service (`ctx.worktrees.create/enter`) moves the calling session; there is no allocation that leaves the main session in place. Team progress therefore binds members to checkouts the user (or the member) already has, and does not create worktrees itself.

## Connecting an independent client

1. In Team progress, pair a member (`x-name`). The host writes a pairing file under `$DSH_HOME/storages/deep-ptc-group/pairings/`; hand it to that client only.
2. MCP: `node <plugin>/lib/group/mcp-server.mjs --pair <pairing.json>` exposes one tool, `deep_group_team`.
   Shell: `node <plugin>/lib/team/team-cli.mjs --pair <pairing.json> <list|changes|watch|get|op> [json]`.
3. Both re-read the pairing file and `endpoint.json` on every call, so a restarted host is found again. `team-cli` keeps its cursor next to the pairing file; `watch` long-polls and reconnects with back-off.

Products that cannot load an MCP server or run a shell command cannot join directly; the user can relay through the browser view instead.

## Limits

- Local only: the bridge listens on loopback. Cross-machine work needs a shared Git remote the user configures; the board then shows `objects: missing` until the commit is fetched by the user.
- One team per main conversation. Teams are not shared across conversations, projects or accounts, and ids cannot be guessed into another team.
- The rehearsal (`scripts/check-team-e2e.mjs`) uses scripted members and a real DSH host, real processes, a real temporary Git repository and a host restart. It does not run a model or a commercial CLI.
