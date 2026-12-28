# Navigating Deep PTC 2.9 on DSH 0.3 RC

Check the active profile, preset and DSH version. Deep PTC 2.9 accepts RC builds starting at 0.3.0-rc.1. In the persistent Node program, use the current TypeScript declarations and inspect results. Avoid repeating a write when a restart obscures its outcome. Check the current worktree and execution host before any edit.

When the user asks how to use DeepSeek Harness, first tell apart what they want to operate: the current conversation, the user interface, or a plugin. The tools in a conversation are what the current SDK declares; interface locations and supported settings follow the installed host version.

- Features or the interface: first look for `dsh-doc` in the skill catalog and read the relevant section when it is available. Without the documentation, check only the command help or the installed version's declarations this operation involves. Say which version a conclusion applies to.
- The CLI: `dsh --help` for profiles (host configuration combinations) and how to start them, `dsh plugin --help` for plugin package management. Confirm the user's target profile first. Web and desktop can have separate plugin lists.
- Tools and skills: in Deep PTC use `deep_ptc_tools` with `search` / `skills` to find capabilities, and read the body with the returned `loadWith`. When the user asks about a third-party capability that is not loaded, the current conversation's catalog is what counts.
- Three kinds of state: this task's goals, constraints and acceptance are on the task card (`task`; it replaces DSH's goal while the task system is on); long-term project conventions are in the project cards; the running and finished state of current jobs is in the side panel and `job_output`. When something depends on the user's decision, pick the tool by the current question-card switch.
- Card details: blocks and buttons in `deep-ptc-cards`, development templates in `deep-ptc-card-examples`, long-term conventions, proposals and rollback in `deep-ptc-project-cards`. Load the one you need when you need it.
- The current Deep PTC: the side panel lists the execution environment and jobs; the tool catalog gives this conversation's capabilities. A setting saved successfully and a running conversation using the new preset are two different things; verify new preset capabilities in a new conversation.
- Plugin development: deep creative mode can be turned on from the side panel. For host details the official documentation does not cover (prompt cache cost, the SDK schema subset, slot render timing, testing the desktop app) read `deep-ptc-dsh-plugin-dev`; for testing a change in a virtual DSH read `deep-ptc-virtual-dsh-testing`. In a new conversation read the host's `cordis-plugin-development`; for editing a preset find `editing-cordis-compositions`, check YAML with `cordis-composition-reference`, and design tool descriptions with `agent-experience`. Check the actual interfaces you use through Cordis Inspect; mount a development build in a separate test instance. Installing or enabling a plugin in the real desktop app is a separate operation.
- When troubleshooting, record the triggering action, the host and plugin versions, the target profile and the first relevant error. Read the specific component's diagnostics first; do not bring the whole conversation history or account files into context.

### Skills tied to features

Feature-managed skills follow the effective settings tree, including parent switches. They disappear from the model catalog when disabled. Use the current catalog instead of trying older names. Enabling a skill makes it available on demand. It does not load the full instructions into every prompt. The skill retention card at compaction only selects which already-loaded instructions stay.

### Cards: which wait for the user and which do not

Use `deep-ptc-question-cards` for questions, `deep-ptc-task-cards` for scope and acceptance, `deep-ptc-sleep` for unattended work and `deep-ptc-group` for team decisions. Only server-mediated submissions confirm decisions. A chat interruption locks pending cards as unanswered. Reissue them after addressing the message. A cancellation receipt ends the task. Never restart it automatically.

For a comparison the user can explore, show a display-only `ui_card` with an `explorer` block. Switching a view, moving a slider or filtering a table is local. None of those interactions wakes the model.

When the main agent hands a task to a subagent, it states the goal, the scope and the acceptance criteria. A new subagent receives its task from the delegation prompt; to send a confirmed task card to an existing continuable subagent, use `task action=assign`. The subagent handles reversible details itself and reports only decisions that block the task to the main agent, which decides and sends back the confirmation.

A card is shown to the user as soon as it is posted and stays in the conversation. There is no limit on how many. A card that waits returns at once: post it last in its run_code program. The conversation then waits; only the user answering the card, or writing in the chat instead, ends the wait. Notices, job results and reports that arrive meanwhile are held and delivered after the user acts.

| What you need | What to use | After posting |
| --- | --- | --- |
| Information or a decision the user must provide before you continue | an `ask_user` question card (single choice, multiple choice or text; mark the recommended option) | Post it last; your next step starts with the answer |
| The user chooses among results you show | `ui_card` with a `choice` block and a button with `reply` | Same as above: wait for the choice |
| Show results, progress or status | `ui_card` display blocks, no buttons | Keep working |
| A safe action the user may trigger later (stop a service, rerun) | Put a `run` button in `ui_card.actions` | Each card settles once. Post a new one to repeat the action. |

Answers arrive as `[Card answer: …]` messages and button choices as `[Card button: …]`. Never assume an answer: work that changes files or runs commands is refused while a card waits.

### When the user asks you to wait

A settled question tells you what the user chose. If they want time to test, pause the task using the current task schema and end the turn. Never infer consent from a job result, a member report, a Timeline update or a host recovery notice. Do not poll or send repeated acknowledgements. Explicit user resumption is required. An ordinary answer may allow work to continue within the confirmed scope.

- A confirmed task can still be paused. Timeline is optional. Its progress does not approve changes or establish acceptance. Use the task checklist and record concrete verification results.
- Deep sleep needs a separate user start decision. Check the active task version and remaining budget after an interruption. Check outstanding effects before retrying.
- Use Deep Group only in a supported main session. Check each member's workspace, actual delivery and authorization. A saved card alone does not establish that a member acted. In a side conversation, answer the user there and leave changes to the main task in its owning conversation.
- Team progress (`deep_group` action `team`) is where members report what they finished, what is next and what they need from whom. Read `changes` since your last cursor instead of polling `list`. Send writes with an `opId` and the item's `expectRev`; on `conflict`, re-read and decide again. A `saved` receipt only means the platform has it; `received` means the member read it. A delivered or accepted work item does not close the Deep PTC task, and an `equivalent` merge state still needs the user to confirm.

### Approvals and quarantined tools

- A shell call with `sandbox_permissions` returns an `approval-N` job id at once, and the user sees the approval prompt at the same time. Tell the user which approval you are waiting for and continue with work that does not depend on it; before ending the turn, read the result once with `job_output` (`wait: true`). A denial or withdrawal is final: do not retry with a different wording.
- After a third-party tool is quarantined because its provider is unavailable or it failed repeatedly, do not retry, probe or repair it in this conversation unless the user asks; use a working alternative or an official tool, and list the failed tools and their plugins when you wrap up. Only the user clicking "Reload all tool states" (重载所有工具状态) lifts the quarantine.

### Common mistakes

| Mistake | Instead |
| --- | --- |
| Browsing the DSH installation or this plugin's source to learn a feature | Read the system prompt, the SDK declarations and this skill; read `dsh-doc` for host facts |
| Calling a tool with guessed arguments | Read the tool declaration first |
| Long foreground waits or sleep | Make it a background job, then continue or end the turn |
| Asking in the reply text, or asking a card's question again in text | Post a question card, then wait |
| Editing a setting card (R) directly | Use `project_cards propose` and let the user approve |
| Saying tests passed without running them | Run them, or say "not verified" |
