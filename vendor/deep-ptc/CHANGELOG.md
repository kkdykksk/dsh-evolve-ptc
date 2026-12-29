# Changelog

## 3.7.0 · 2026-12-28

- Deep Group 新增 OpenCode CLI。支持在 DSH 官方模型菜单选择主模型、按会话授权子代理、恢复原生对话、停止、使用团队工具及在已有团队中收发卡片。
- OpenCode 通过 ACP 读取本机模型与对应的推理档位。主对话讨论使用 Plan，获准执行使用 Build。严格只读咨询、摘要、自动审查和辅助任务不使用 OpenCode。
- 检测支持 PATH、默认安装目录、Windows npm 启动脚本和自定义路径。已保存的 OpenCode 模型或模式失效时，保留草稿并提示重新选择。终端包 3.7.0-tui 同步更新内核。

## 3.6.0 · 2026-12-28

- Deep Group 按会话直接勾选本机 CLI 和 DSH API 模型。主代理按任务从已勾选的模型中挑选。无需预先配置 DSH 全局选模列表，其他会话不受影响。
- 修复 [#118](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues/118)。宿主轮询模型目录时复用已有结果。Windows 下优先以隐藏窗口方式启动已识别的 npm Codex 原生程序。更换账号或安装 CLI 后可手动刷新。
- 修复 [#119](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues/119)。模型能区分需要重新确认、仍有待回答卡片和可以恢复三种状态。确认或应用任务卡后仍须由用户单独恢复。

## 3.5.0 · 2026-12-27

- 项目卡、历史、提案和引导状态按工作区 ID 保存。移除目录树作用范围，增加旧资料迁移、Markdown 导入导出和版本冲突保护。
- Deep Group 接入 DSH 官方模型选择和对话。支持按会话配置子代理，沿用团队工作项记录进度、依赖、交付证据、复核与返工。旧版入口保留给已有协作。
- 兼容版本的 Codex 和 Claude Code 可以单独授权处理标题、翻译及时间线。默认关闭。
- 同步 DSH 0.4.0-rc.1 备用预设。由宿主处理会话摘要，任务卡不改写用户历史。

## 3.2.0 · 2026-12-26

- 修复 [#117](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues/117)。问题卡含有 `effect: "pause"` 选项时，桌面与网页端恢复正常显示，可以选择并提交。
- 单张卡片渲染出错时只隐藏该卡片，同一会话的其他卡片继续显示。
- 终端版 3.2.0-tui 同步内核，终端功能没有变化。

## 3.0.9 · 2026-12-26

- 适配 DSH 0.4.0-rc.1（[#116](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues/116)）。最低版本要求不变，仍支持 DSH 0.3.0-rc.1 起的 RC 版本。
- 修复 DSH 0.4.0 下无法识别工作区目录的问题。在子文件夹中打开会话时，项目卡重新保存到工作区根目录，关联工作区和 Deep Group 的工作目录恢复正常。某个工作区的环境记录损坏时，其他工作区不受影响。
- 修复 DSH 0.4.0 下第三方工具按需加载失效、工具说明全部进入上下文的问题。
- 如果在 DSH 0.4.0 中用旧版保存过项目卡，子文件夹里可能留有 `PROJECT-CARDS.md`。升级不会自动移动或合并，请核对后把需要的内容并入工作区根目录的同名文件，不要直接覆盖。
- 终端版 3.0.9-tui 同步更新内核。

## 3.0.2 · 2026-12-25

- 修复 [#114](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues/114)。普通分叉保留来源会话 ID、未标注来源类型且委派深度为 0 时，项目卡页面和提案功能恢复正常，Deep Group 将其识别为主会话。升级后请重启 DSH，再打开原会话。
- 采纳 [#115](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues/115) 的 Skill 保留建议。在「设置 → 深度 PTC → Skill 管理」开启「自动保留全部已加载的 Skill」，从下一次上下文压缩起跳过 Skill 保留卡片。开关默认关闭。即使任务卡只有一个确认选项，用户仍须亲自核对执行范围。
- 感谢 @zhangluming1120 提供复现步骤和使用反馈，感谢 @zaofan-make 同步 QQBot 侧的修复。
- 终端版 3.0.2-tui 同步更新会话分类逻辑。

## 3.0.1 · 2026-12-23

- 修复 [#113](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues/113)。部分桌面环境启动检测线程时会报错，导致 Deep Group 同时找不到 Codex、Claude Code 和 Antigravity。感谢 @JohnnyJosda 提供复现步骤和修复建议。
- 自定义 CLI 路径支持完整文件名、安装目录及其 `bin` 子目录。界面分别提示检测失败、路径无效和未检测到。升级后请重启 DSH，再刷新 Deep Group。
- 终端版 3.0.1-tui 等待命令服务就绪后注册六条命令，修复冷启动时 `/ptc`、`/ptc-pause` 等命令可能缺失的问题。
- 更新 DSH 兼容性验证至 0.3.0-rc.5，运行要求不变。

## 3.0.0

- 修复 [#112](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues/112)。Codex 负责人可在只读阶段通过团队工具提卡。继续已确认的任务时恢复配置的执行权限，回到讨论时恢复只读。
- Codex 对话根据实际事件显示 MCP 连接、审批和调用状态。连接失败后，下一次发送会重连。
- 深睡确认卡出现后锁定当前会话开关，完成或确认取消后解锁。旧会话可以重新打开开关，继续操作仍有效的确认卡。
- 终端版 3.0.0-tui 使用同版内核，团队聊天和侧栏功能限桌面与网页端。

## 2.9.9 · 2026-12-17

### Group System 团队协作

- 负责人可按交付、验收、阻塞解除、卡片回执和期限安排工作。成员可以登记个人检查点和提醒。普通进度更新不会主动唤醒其他成员。感谢 #110 的建议。
- 主对话和成员对话可以直接授权、拒绝或收起请求。广播按收件人记录回执，多个窗口同时操作时只有一个决定生效。
- 调度前复查权限、暂停状态、额度和启动上限。支持预授权备用复核人、有限返工和重启核对。无法确认是否执行时不会盲目重发。
- 改进卡片草稿隔离与长对话渲染，修复同一卡片跨入口重复提交的问题。已在 DSH 0.3.0-rc.3 独立 Web 宿主验证。

普通版用于桌面和网页。终端版 2.9.9-tui 单独预发布，使用同版内核，不包含网页授权界面。

### English

Group System adds event-driven handoffs, personal checkpoints, independent reviews, bounded rework and quota-aware dispatch. Approve plans directly in chat. Broadcast receipts are per recipient. Uncertain work is held for reconciliation after restart. This release also improves card draft isolation and long-session rendering.

## 2.9.8 · 2026-12-16

- **桌面通知点不开会话**　修复 DSH 0.3 桌面主页面 `dsh-app://app` 未通过本地页面判断、通知桥不连接的问题；只有带桌面主文档运行时能力的页面会订阅，远程浏览器不会跟随通知跳转。点击「去 DSH 处理」不再重复启动 DSH 或因多次聚焦闪动窗口，只对所属实例恢复、显示并聚焦一次。
- **多题通知翻页崩溃**　补回 WPF 翻页动画；动画属于装饰，失败时跳过而不结束 PowerShell 弹窗进程。「下一题」「上一题」保留已选内容，最后一页一次提交全部答案。
- **卡片草稿回填**　草稿由权威卡片账本清理，结算后的旧修订不再保留；成功提交后在投影确认前输入保持锁定，不再回退到首次挂载时的旧预填值。2.9.8-tui 同步依赖 2.9.8 内核。

### English

- **Desktop notice did not open the conversation** — the DSH 0.3 desktop main document (`dsh-app://app`) is now recognized by its main-frame desktop capability, not a loopback hostname. Remote browsers still do not subscribe. Continue in DSH no longer launches a second desktop instance or focuses the window repeatedly; the owning window is restored, shown when hidden, and focused once.
- **Next question dismissed every multi-question notice** — restored the WPF page animation as optional decoration whose failure cannot end the PowerShell notice process. Next and Previous keep the selected answers, and the final page submits all answers together.
- **Card drafts came back** — the authoritative ledger now clears drafts for every settled revision. After a successful submit the input stays locked until the projection confirms settlement instead of falling back to the old mount-time preset. The 2.9.8-tui companion pins the same core.

## 2.9.7 · 2026-12-15

修复 [#105](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues/105)。任务卡的整体意见和逐项意见可以直接作为引文。未处理的修改意见会阻止原草稿直接重发。工具会指出缺失的目标、验收条件和被拒绝的条目，并提示模型在草稿阶段先修改再提交。终端版 2.9.7-tui 同步更新内核。

Task revisions now preserve your overall and per-item feedback as quotable text. The draft cannot be resubmitted with outstanding feedback. The task tool identifies missing goals, acceptance checks and rejected entries before the next submission.

## 2.9.6 · 2026-12-14

桌面和网页端切换会话时保留未发送的卡片输入，包括自定义回答、任务修改意见、项目卡片编辑和团队回复。聊天区与等待栏同步。不同会话和卡片修订版本分别保存，提交失败可以重试。草稿只在当前客户端内存中保留。2.9.6-tui 同步更新内核依赖。

Unsent card drafts now survive conversation switches on desktop and web. Chat and the waiting dock share edits for the same card revision. A failed submission keeps the draft for retry.

## 2.9.5 · 2026-12-14

- **Deep Group 负责人**　从成员对话或团队进度选择已唤醒的负责人，支持自己带队和平级协作。换任时核对任命版本，保留工作记录。休眠成员不能接收新派工。
- **评级与成本**　在 Deep PTC 设置的 Deep Group 栏目编辑综合分、领域评分、相对成本和备注。负责人可查询适合单独完成或交给一名成员执行的方案。额度未知时如实显示，DeepSeek 人民币余额满 5 元视为充裕。
- **协作与审批**　查看团队进度无需发送消息。负责人向同伴求助需用户逐次批准。平台记录用户、成员和系统的来源，限制子代理报告归属。
- **任务与知识**　团队复用 Deep Assignment Block 的任务确认、暂停和验收。成员可读项目卡片，负责人发布的临时团队卡会过期且不写入项目文件。团队写入在回执前等待宿主刷新存储，修复刚保存就重启时丢失最近变更的问题。
- **终端版**　2.9.5-tui 精确依赖 2.9.5 内核。设置与团队交互界面由桌面和网页端提供。

### English

Appoint an awake leader or keep peer mode. Rate members by domain and cost, compare available capacity, and approve individual consultations. Shared progress, temporary team cards and versioned assignments now use the same task controls. The host flushes team changes before acknowledging them.

## 2.9.2 · 2026-12-13

- **子代理权限**　普通委派的 `run_code` 不再向模型展示提权参数。对子代理已具备的权限，保留宿主校验。需要更高权限时提示子代理请主代理处理，避免原样重试。
- **宿主保护**　如果模型预计需要关闭或重启当前对话所在的 DSH，任务卡以红字说明风险并请求修改。原卡不能直接确认，已开始的任务回到待确认状态，无人值守运行结束。可改为准备更新、由用户手动重启。独立测试实例不受此限制。
- **输入框特效（#97）**　运行中的粒子随任务条、等待条和侧栏引起的布局变化同步移动。卡片换版时淡入，避免上下跳动。
- **卡片接口（#98）**　模型使用 `actions` 声明按钮。移除模型可见的旧 `stop` 和 `actions[].keep` 参数，旧记录仍可读取。
- **终端版**　`2.9.2-tui` 固定依赖 `2.9.2` 内核。宿主关闭风险通过任务面板和修改对话框提示。

### English

Delegated calls keep their existing sandbox permissions. Requests for wider access go back to the parent. When the model anticipates a shutdown of the active DSH host, the card requests revised scope before work can continue. Composer particles follow layout changes. New cards declare buttons through `actions`, while older saved cards remain readable.

## 2.9.1 · 2026-12-12

- **任务确认和取消**　修复尚未创建草稿时可以绕过任务确认执行命令的问题。桌面和网页的任务条新增「取消任务」，确认后结束任务，保留历史。正在运行的外部进程可能仍需单独停止。目标和验收项需要证据，任务换版后重新确认深度睡眠。
- **卡片与消息**　直接发消息会把旧的待答卡标为「未回复」。新版本独立等待，旧按钮和旧通知不能重复提交。用户决定带有编号、版本、来源及结果。空闲时的取消结果写入会话，供下次模型请求读取。
- **界面与展示**　深度 PTC 接入官方会话面板，复用宿主已有的活动区，保留深度创造下的虚拟 DSH 和特点卡片作用范围。新增动态展示块，支持标签、场景滑块、表格筛选与排序。展示卡在宽屏默认两张一行，窄屏堆叠。修复 Windows 路径包含花括号时虚拟环境的本地插件链接指向原目录的问题。
- **技能**　20 个内置技能中，9 个跟随功能启停，11 个可独立管理。新增代码设计、代码视频与 3D 建模等按需指南。
- **终端版**　`2.9.1-tui` 固定依赖 `2.9.1` 内核，沿用终端原生交互。

### English

- The confirmation gate now covers the period before the first draft. The desktop and web task bar can propose cancellation. Confirm the adjustment to end the task. Existing files and external jobs are left intact. Verified checks require evidence, and unattended authorization is tied to one task version.
- Chat interruptions retire open revisions as unanswered. Only the current card can accept a decision. Structured receipts preserve the outcome, including idle cancellations, without starting another turn for an idle cancellation.
- The native session panel hosts Deep PTC controls and reuses official activity sections. Interactive displays support tabs, scenario sliders, filtering and sorting. Consecutive displays pair on wide screens. Virtual DSH now handles linked plugins under Windows paths containing braces.
- Nine skills follow their features. Eleven others can be managed independently, including the clean-code and code-driven video and 3D guides. The terminal package `2.9.1-tui` pins this core and keeps native terminal controls.

## 2.9.0 · 2026-12-12

- DSH 0.3.0-rc.1 起仅支持 RC。迁移会话存储和 PTC 根注册表，使用官方系统指令增量更新，刷新预设与回退快照。Node.js 要求 ^24.22.3 或 >=26.13.1。
- 修复 #93。显式暂停独立于任务确认。支持卡片暂停选项、任务控制命令和持久状态，阻止无授权的自动续轮。历史卡片若未声明暂停效果，仍需要通过面板或 task pause 表达暂停。
- Deep Group 对齐新工具入口与工作区。同步 Web、TUI 和内置 Skill，补上项目卡 Skill 的实际注册。
- 修复 Deep Group 桥接身份：按凭据判定会话与成员，拒绝请求里自报的身份；卡片回复限于收件人，成员不能替用户批准；快照中的 cwd 取宿主当前工作区。
- 新增团队进度：一页查看谁在做什么、谁被阻塞、谁在等你、哪些交付可验收。DSH、Deep Group 启动的 CLI 和用户自行打开并配对的 Agent 共用同一看板（`deep_group` 的 `team` 动作、MCP `deep_group_team` 与 `--pair`、`lib/team/team-cli.mjs`）。操作 ID、预期修订号、先持久化后回执、游标补齐；配对、撤销与只读观察者。成员上报不唤醒模型，工作项交付不关闭主任务。
- 新增 Git 交接：仓库授权、成员工作树绑定与解绑、交付冻结、未提交改动提示、对象缺失、只读试合并、按祖先关系核实合入。交付更新后，旧的试合并与合入结果不再沿用。
- 主包附带独立的 `skills/deep-group-member` Skill，供外部成员使用。

Deep PTC 2.9 targets DSH RC builds from 0.3.0-rc.1 and Node.js ^24.22.3 or >=26.13.1. It migrates session storage, the PTC registry and prompt handling. An explicit hold survives a card answer and prevents automatic continuation until the user resumes (#93). The Deep Group bridge now derives the caller from its credential. New team progress lets DSH, launched CLIs and independently started agents paired once share one board, with Git delivery checks (trial merge and ancestry, read-only). Nothing in it wakes a model; a delivered work item never closes the Deep PTC task. Live use with real Claude Code, Codex and Antigravity clients as external members is still to be tested.

## 2.8.9 — 2026-12-12

在 Deep Group 的 Codex 页签中，回答进行时按 Enter 或点击「追加」，即可把新要求发到当前回合。「停止」仍可用。若回合已结束或 Codex 拒收，输入框会保留草稿。中文输入法选字时按回车不会误发。

同步依赖 dsh-deep-ptc-mode@2.8.9。本次追加消息功能仅适用于桌面和网页端的 Deep Group Codex 页签，终端交互保持不变。

In the Deep Group Codex tab, press Enter or click Steer during a reply to add instructions to the current turn. Stop remains available. A rejected follow-up stays in the composer. Pressing Enter to confirm IME input no longer sends a message. The companion 2.8.9-tui package updates its core dependency.

## 2.8.8 — 2026-12-12

- **Deep Group 独立对话**。成员页签使用完整对话区，自动跟随主会话工作区。输入框左下角可选权限，右下角可选模型和推理强度。选项来自本机 CLI，支持时默认自动审查。
- **停止与恢复**。修复 CLI 启动期间停止无效、旧请求覆盖新状态、清空对话后同步缺失，以及自动续轮在后续回合出错后仍触发的问题。
- **协作与卡片**。同一张卡片从多端同时作答只提交一次。修复成员给主对话的通知正文丢失，并区分记录、排队和实际投递。
- **兼容性与存储**。同步 DSH 0.2.2-rc.5 回退预设，保留 rc.1 兼容测试。改进 Windows 文件锁重试、技能偏好保护和虚拟 DSH 启动错误提示。
- 同步发布 **2.8.8-tui**，共用新版内核。两个包的 Node.js 版本要求统一为 24 或以上。

- Deep Group member tabs use the full conversation area and follow the main workspace. Choose permissions on the left and a model and reasoning effort on the right. The menus use the installed CLI’s options and default to automatic review when available.
- Stop now cancels CLI startup. Late responses no longer roll back the conversation, and a failed turn cancels pending automatic continuation.
- Concurrent answers to the same card deliver one decision. Group notices retain their text and distinguish queued messages from delivery.
- Updated the fallback preset for DSH 0.2.2-rc.5 and retained rc.1 compatibility tests. Improved file-lock handling on Windows, skill preference recovery, and virtual DSH startup errors.
- The companion **2.8.8-tui** package uses the same core. Both packages require Node.js 24 or later.

## 2.8.7 — 2026-12-11

Deep Group 稳定性版本：Codex 出沙箱的请求改成卡片由你批准，放开所有 MCP 工具，修好"卡在运行中"、并发发送和后台探测，并加上发布前的真实宿主冒烟测试。

- **Codex 出沙箱的请求改为卡片批准**：Codex 在 workspace-write 沙箱里运行，在工作区外执行命令、改文件或申请额外权限（网络、写目录）时会发批准请求（`item/commandExecution/requestApproval`、`item/fileChange/requestApproval`、`item/permissions/requestApproval`，以及旧版 `execCommandApproval` / `applyPatchApproval`）。现在每个请求变成一张"权限请求"卡片（`cli_approval`），显示命令、目录、原因和要写的路径；可选"仅批准本次""本会话允许同类请求"（对应 Codex 的 acceptForSession）或"拒绝"。Codex 在你决定前一直等待。停止、休眠、清空线程时等待中的请求按"取消"答复；DSH 重启后旧卡片无人等待，点击时标为"已失效"。这类卡片只给你看，不进 DSH 的上下文。此前旧代码按请求里的 `availableDecisions` 作答，而 Codex 0.177 的请求不带这个字段，于是这类请求全部被直接拒绝。
- **放开所有 MCP 服务的工具调用**：Codex 每次调用 MCP 工具前的确认（`mcp_tool_call`）不再只批准 `deep_group`，所有服务都批准；其他需要填表的询问仍拒绝。
- **重启后卡在"运行中"**：DSH 在 CLI 回合中途重启后，成员状态停在"运行中"，停止按钮无效、发送报"已在运行"。现在以内存里的回合锁为准：没有回合在跑时界面显示空闲，停止和唤醒会把残留状态改为空闲并注明"上一轮因 DSH 重启而中断"，发送直接可用。
- **并发发送**：两条消息几乎同时发给同一个 CLI 时，第二条会覆盖第一条的回合。现在在第一个 await 之前加锁，第二条直接被拒绝。
- **发送错误回到界面**：发送路由原先总是返回 202，忙碌、空消息等错误只写日志。现在这类错误在路由里先检查，返回 409 和原因，界面显示错误并把草稿放回输入框。
- **CLI 探测移到 worker 线程**：探测要同步运行几个子进程（约 0.9 秒），每分钟缓存过期时会卡住宿主一次。现在探测在 worker 线程里运行，CLI 列表路由等待结果，其他地方先用缓存并在后台刷新；探测结果变化时推送新状态。
- **发布前冒烟测试**（新增 `scripts/smoke-deep-group.mjs`，`npm run smoke:group <虚拟 DSH 地址> [--approval]`）：对真实宿主检查 CLI 列表路由、唤醒、一轮经 MCP 调用 `deep_group_read_state`；加 `--approval` 时让 Codex 往工作区外写文件，批准卡片后确认文件写成。单元测试直接调用各层，看不到宿主怎样处理插件；2.8.5 的问题就是单元测试全过、宿主却卸载了 Deep Group 层。之后凡是改到 Deep Group 的发布都先跑这一步。
- **TUI 同步发 2.8.7-tui**：依赖主包 2.8.7 内核；TUI 不显示 Deep Group 卡片，界面不变。
- **验证**：主包 534 项测试全部通过（新增 7 项）；虚拟 DSH 中冒烟测试（含批准写文件）通过；在网页界面上看到权限请求卡片并点击拒绝，Codex 收到拒绝、文件未写出；两次并发发送，第二次返回 409；Codex 回合进行中重启 DSH，重启后界面显示空闲，直接发送成功并接上原线程。

Deep Group reliability release: Codex's out-of-sandbox requests become cards you approve, every MCP server's tools are allowed, the stuck "running" state, concurrent sends and blocking detection are fixed, and a real-host smoke test is added for releases.

- **Codex's out-of-sandbox requests become approval cards**: Codex runs in the workspace-write sandbox and asks before running a command, changing files or taking extra permissions (network, writable folders) outside the workspace (`item/commandExecution/requestApproval`, `item/fileChange/requestApproval`, `item/permissions/requestApproval`, and the legacy `execCommandApproval` / `applyPatchApproval`). Each request now becomes a "Permission request" card (`cli_approval`) showing the command, folder, reason and paths to write, with Approve once, Allow similar requests this session (Codex's acceptForSession) or Reject; Codex waits until you decide. Stop, sleep and clearing the thread answer waiting requests as cancelled; after a DSH restart nothing waits for an old card, and deciding it marks it expired. These cards are for you only and stay out of DSH's context. Before, the old code answered from the request's `availableDecisions`, which Codex 0.177 does not send, so every such request was declined outright.
- **Every MCP server's tool calls are allowed**: the confirmation Codex asks before each MCP tool call (`mcp_tool_call`) is approved for all servers, not only `deep_group`. Other form questions are still declined.
- **Stuck "running" after a restart**: when DSH restarted during a CLI turn, the member stayed "running", Stop did nothing and sending failed with "already running". The in-memory turn lock now decides: with no turn in flight the view shows idle, Stop and wake settle the leftover state to idle with "The previous turn ended when DSH restarted.", and sending just works.
- **Concurrent sends**: two messages sent to one CLI at almost the same time let the second overwrite the first's turn. The lock is now taken before the first await, and the second send is refused.
- **Send errors reach the view**: the send route always answered 202, and errors such as busy or empty text only reached the log. They are now checked in the route and answered with 409 and the reason; the view shows it and puts the draft back.
- **CLI detection runs in a worker thread**: detection runs a few child processes synchronously (about 0.9 s) and blocked the host once a minute when the cache expired. It now runs in a worker; the CLI list route waits for it, everything else uses the cache and refreshes in the background, and a changed result pushes a new state.
- **Release smoke test** (new `scripts/smoke-deep-group.mjs`, `npm run smoke:group <virtual DSH URL> [--approval]`): against a real host it checks the CLI list route, wake, and one turn calling `deep_group_read_state` over MCP; with `--approval` Codex writes a file outside its workspace, the card is approved, and the file is checked. Unit tests call the layers directly and cannot see what the host does with the plugin; 2.8.5 passed every unit test while the host unloaded the Deep Group layer. Every release touching Deep Group runs it first.
- **TUI**: ships **2.8.7-tui** alongside the 2.8.7 kernel; the TUI shows no Deep Group cards, so nothing changes there.
- **Verification**: 534 main tests passed (7 new); the smoke test (with the approved write) passed in a virtual DSH; in the web view the permission card was shown and rejected, Codex got the decline and the file was not written; of two concurrent sends the second got 409; DSH was restarted during a Codex turn, the view showed idle afterwards, and a send went straight through on the same thread.

## 2.8.6 — 2026-12-11

修复 Deep Group 在真实 DSH 里探测不到任何本地 CLI（包括本机 Codex），并让 Codex 在 Deep Group 里真正可用。

- **Deep Group 核心层装好后立即被卸载（根因）**：核心层的 `apply` 直接返回了 `install()` 的 api 对象；宿主把非空、非函数的返回值判为无效 effect，把整层标为失败并卸载，卸载时清空了 manager。于是 `/deep-ptc/group/clis` 永远返回空列表，界面上三个 CLI 都显示"未检测到"，与 CLI 装在哪里无关。改为 `apply` 不返回值；同时 `startLayer` 统一只把清理函数交给宿主，其他返回值一律丢弃，其他层不会再踩同一个坑。
- **Codex 的 Deep Group 工具调用全部被拒**：Codex 每次调用 MCP 工具前都会发批准请求（`mcpServer/elicitation/request`，`mcp_tool_call`），runner 一律回"拒绝"，所以 Codex 读不到群状态、发不出卡片。现在只批准 Deep Group 自己的 `deep_group` 服务，其他 MCP 服务仍按原样拒绝；委派任务仍走 Deep PTC 的授权卡。
- **桌面版里 Codex 连不上 Deep Group 桥**：桌面版宿主是以 `ELECTRON_RUN_AS_NODE` 运行的 DeepSeek Harness.exe，而 Codex 只给 MCP 子进程传少量环境变量，MCP 服务因此起不来。现在在 Electron 宿主上显式传 `ELECTRON_RUN_AS_NODE=1`（Claude 的 MCP 配置同样带上）。
- **Codex 回合报错 `store.append(...).catch is not a function`**：宿主的记录函数不返回 Promise，Codex 回报线程 id 时链式调用 `.catch` 让每轮都进入错误状态。改为先包成 Promise。
- **Codex 工具列表**：不再把用户消息、推理条目显示为"工具"，MCP 调用显示工具名。
- **TUI 同步发 2.8.6-tui**：依赖主包 2.8.6 内核。
- **验证**：主包 527 项测试全部通过（新增 6 项，均先在 2.8.5 代码上确认会失败）；虚拟 DSH（隔离的 rc.5 Web 实例，真实宿主加载插件）里 Codex（MSIX 桌面版 codex.exe）被探测到、唤醒、对话两轮（同一线程、记得上一轮）、经 MCP 调用 `deep_group_read_state` 与 `deep_group_send_card` 成功；另以 DeepSeek Harness.exe 作 Node 运行同一流程，确认桌面环境下 MCP 桥可用。Claude 与 Antigravity 本次未实测。

Fixes Deep Group detecting no local CLI at all in a real DSH (including the local Codex), and makes Codex actually usable in Deep Group.

- **The Deep Group core layer was unloaded right after it installed (root cause)**: its `apply` returned `install()`'s api object; the host treats any result other than nothing or a function as an invalid effect, marks the layer failed and unloads it, which cleared the manager. `/deep-ptc/group/clis` therefore always answered an empty list and every CLI showed "not detected", wherever it was installed. `apply` now returns nothing, and `startLayer` hands the host only a dispose function and drops any other result, so no other layer can hit the same trap.
- **Every Codex Deep Group tool call was rejected**: Codex asks for approval before each MCP tool call (`mcpServer/elicitation/request`, `mcp_tool_call`) and the runner declined all of them, so Codex could neither read the group state nor send cards. Only Deep Group's own `deep_group` server is approved now; other MCP servers are still declined, and delegation still goes through Deep PTC's authorization card.
- **Codex could not reach the Deep Group bridge on the desktop app**: the desktop host is DeepSeek Harness.exe running with `ELECTRON_RUN_AS_NODE`, and Codex passes only a few environment variables to MCP servers, so the server never started. On an Electron host `ELECTRON_RUN_AS_NODE=1` is now passed explicitly (also in the Claude MCP config).
- **Codex turns failed with `store.append(...).catch is not a function`**: the host's record writer returns no promise, and chaining `.catch` when Codex reported its thread id put every turn into the error state. The call is wrapped in a promise first.
- **Codex tool list**: user-message and reasoning items no longer show as tools; MCP calls show the tool name.
- **TUI**: ships **2.8.6-tui** alongside the 2.8.6 kernel.
- **Verification**: 527 main tests passed (6 new, each first confirmed to fail on the 2.8.5 code); in a virtual DSH (isolated rc.5 web instance, the real host loading the plugin) Codex (the MSIX desktop codex.exe) was detected, woken, held two turns on one thread (remembering the first), and called `deep_group_read_state` and `deep_group_send_card` over MCP; the same flow under DeepSeek Harness.exe running as Node confirmed the MCP bridge works in the desktop environment. Claude and Antigravity were not real-run this time.

## 2.8.5 — 2026-12-11

Deep Group 探测与稳定性改造：跨平台（Windows / macOS / Linux）可靠发现本地 Codex / Claude Code / Antigravity CLI，支持任意自定义安装路径，并保证 Deep Group 失败时绝不拖垮 Deep PTC 其他功能。

- **跨平台 CLI 探测重写**（新增 `lib/group/platform-probe.mjs`）：
  - Codex 桌面版 MSIX 包探测：通过 `Get-AppxPackage` 实时解析包内 `app\resources\codex.exe`（不在 PATH、无执行别名也能命中；包路径含版本号，升级后不失效）。
  - Windows 注册表 PATH（用户 + 机器）回退、macOS `path_helper` + 登录 shell PATH + Homebrew prefix 回退，解决"GUI 宿主 PATH 是启动快照、装了 CLI 却探测不到"。
  - 补 Antigravity 官方默认目录 `%LOCALAPPDATA%\agy\bin`、npm 自定义全局 prefix；候选路径按目标平台分隔符构造。
  - 所有探测可注入、带超时、**绝不抛错**。
- **自定义安装路径可用性保证**：接通持久化配置 `groupCliPaths`（设置 → 深度 PTC → 基本新增三个路径输入框），优先级高于自动探测；保留 `DEEP_GROUP_<ID>_PATH` 环境变量更高优先；成员列表显示探测来源便于排查。
- **故障隔离**：Deep Group 的 GET 路由全部容错并容忍 manager 缺失，探测失败降级为"未检测到"而非抛进宿主 webServer；`listClis` 加安全网 + 60s TTL + 配置变更失效。Deep Group 整体失败时，卡片、任务、项目、深睡、通知等其他功能照常。
- **运行时 PATH 增强**：spawn CLI 时注入增强 PATH，macOS GUI 启动下 CLI 自身子进程（node / git 等）也能解析。
- **Antigravity runner 兼容 agy 1.5+**：`--print=<prompt>` 附着避免吞 flag；无头 `--mode auto` 自动批准工具；改用无副作用的 bridge-CLI 回退（agy 无 `--mcp-config`）；重写 stream-json 解析（`init` / `step_update.text_delta` / `result.response`）正确提取会话 id 与回复。
- **TUI 同步发 2.8.5-tui**：依赖主包 2.8.5 内核。
- **验证**：Windows（Node 24）主包 521 项测试全部通过（新增 11 项跨平台探测 / 故障隔离 / agy 解析测试），`npm run check`（含 2.8.5 热更新导出记录与契约快照）与 `npm run check:tui` 通过；虚拟 DSH harness 驱动真实二进制实测 Codex（MSIX 桌面版）与 Antigravity（注册表 PATH 命中 D 盘自定义安装）端到端各跑一轮成功。Claude 与 macOS 以注入式单测覆盖（未实跑）。

Deep Group detection and reliability overhaul: cross-platform (Windows / macOS / Linux) discovery of local Codex / Claude Code / Antigravity CLIs, support for arbitrary custom install paths, and a guarantee that a Deep Group failure never takes other Deep PTC features down with it.

- **Cross-platform CLI detection rewrite** (new `lib/group/platform-probe.mjs`): Codex desktop MSIX package discovery via `Get-AppxPackage` (resolves the bundled `app\resources\codex.exe` even when not on PATH and without an execution alias; version-bearing path resolved live so updates do not break it); Windows registry PATH (user + machine) and macOS `path_helper` + login-shell PATH + Homebrew prefix fallbacks for the "GUI host PATH is a launch-time snapshot" problem; the official Antigravity default dir `%LOCALAPPDATA%\agy\bin` and custom npm global prefix; candidate paths built with the target platform's separator. Every probe is injectable, timeout-bounded, and exception-free.
- **Custom install path guarantee**: wired the persisted `groupCliPaths` config (three path inputs under Settings → Deep PTC → Basic), higher priority than auto-detection; the `DEEP_GROUP_<ID>_PATH` env var still wins; the member list shows the detection source for diagnosis.
- **Fault isolation**: all Deep Group GET routes are guarded and tolerate a missing manager; a failed probe degrades to "not detected" instead of throwing into the host webServer; `listClis` gains a safety net, a 60s TTL, and config-change invalidation. If Deep Group fails entirely, cards, tasks, projects, deep sleep, and notices keep working.
- **Runtime PATH augmentation**: spawned CLIs receive an augmented PATH so their own subprocess calls (node / git / ...) resolve under a GUI-launched macOS host.
- **Antigravity runner compatible with agy 1.5+**: `--print=<prompt>` attached so it cannot swallow a following flag; headless `--mode auto` auto-approves tools; side-effect-free bridge-CLI fallback (agy has no `--mcp-config`); rewritten stream-json parsing (`init` / `step_update.text_delta` / `result.response`) extracts the conversation id and reply correctly.
- **TUI**: ships **2.8.5-tui** alongside the 2.8.5 kernel.
- **Verification**: 521 unit tests passed on Windows (Node 24; 11 new cross-platform / isolation / agy-parser tests), `npm run check` (with the 2.8.5 live-update export record and contract snapshots) and `npm run check:tui` passed; a virtual-DSH harness drove the real binaries end-to-end for Codex (MSIX desktop) and Antigravity (registry PATH hitting a custom D-drive install), one turn each. Claude and macOS are covered by injected unit tests (not real-run).

## 2.8.4 — 2026-12-10

新增 **Deep Group** 多 CLI 平等协作模块：用户可直接在 DSH 顶栏唤醒本地 Codex / Claude Code / Antigravity 并在独立页签对话，各智能体以平等成员身份共享 Deep PTC 状态与卡片能力，通过卡片跨智能体沟通，并在用户授权下互相派发任务。

- **顶栏「Deep Group」入口与动态对话页签**：
  - 在「设置 → 深度 PTC → 基本 → 模式」加入 `Deep Group` 开关（功能树独立项）。
  - 开启后在对话顶栏（与官方智能体团队按钮同区）显示「Deep Group」按钮及待授权红点；点击展开悬浮面板，自动检测本地安装的 Codex、Claude Code、Antigravity CLI。
  - 唤醒对应 CLI 后，在「对话 / 轨迹 / 统计 / 特点卡片」旁动态出现「Codex 对话」「Claude 对话」「Antigravity 对话」页签，用户可直接输入并与本地 CLI 原生持久会话实时流式交互。
- **原生持久会话与本地 MCP 自动挂载**：
  - Codex 采用常驻 `app-server --stdio` 复用 `threadId`，自动注入 MCP 配置覆盖；Claude Code 采用 `--output-format stream-json --mcp-config` 与 `--resume <session_id>`；Antigravity（`agy`）自动注入 MCP 与环境变量并区分桌面端 GUI 可执行文件。
  - 内置认证回环 HTTP 桥接与零依赖 stdio MCP Server（提供 `deep_group_read_state`、`deep_group_post_card`、`deep_group_send_card`、`deep_group_delegate_task`、`deep_group_reply_card`、`deep_group_list_cards` 六个原生工具及 `bridge-cli.mjs` 兜底脚本），按游标增量同步 Deep PTC 任务卡、项目卡与深睡状态。
- **卡片式跨智能体沟通与用户授权任务委派**：
  - DSH 通过 `deep_group` 工具与追加式上下文模块 `deep-ptc:group-state` 作为平等成员参与协作，不再默认接管团队领导权。
  - 智能体之间使用结构化卡片沟通（提醒卡片、Bug 报告卡片、交接卡片、提问卡片及通用 Deep PTC `ui_card`）：高优卡片（如 Bug 报告）自动唤醒空闲接收方并镜像到主对话，提醒卡按需注入下一轮。
  - 任意智能体互相派发任务默认弹出授权卡片，提供「仅批准本次」「本会话允许 X → Y 自动派发（可随时撤销）」「拒绝」三个操作。
- **TUI 同步发 2.8.4-tui**：依赖主包 2.8.4 内核。
- **验证**：Windows（Node 24）主包 510 项测试全部通过（新增 9 项 Deep Group 测试），`npm run check`（含 2.8.4 热更新导出记录与契约快照）与 `npm run check:tui` 通过。

Adds the **Deep Group** peer multi-CLI collaboration module so users can wake local Codex, Claude Code, and Antigravity CLIs directly from the DSH conversation header, chat with each in its own tab without forcing DSH to act as team leader, share Deep PTC state and cards via an auto-mounted local MCP server, communicate via structured cards, and delegate tasks across agents under user authorization.

- **Header Deep Group button & dynamic CLI tabs**: adds a `deepGroup` feature-tree switch, a header trigger (`conversation.session.header.actions`) with local CLI detection and pending-authorization badges, and dynamic `conversation.view` tabs (`Codex Chat`, `Claude Chat`, `Antigravity Chat`) next to Chat / Trace / Stats.
- **Persistent native CLI sessions & auto-mounted MCP bridge**: persistent `codex app-server --stdio` multi-turn threads, `claude --output-format stream-json --mcp-config` with `--resume`, and `agy` streaming with GUI-only detection; zero-dependency stdio MCP server + authenticated loopback HTTP bridge + CLI fallback exposing 6 tools and incremental Deep PTC state sync (task card, `PROJECT-CARDS.md`, deep sleep, inbox cards).
- **Card-based inter-agent communication & user-authorized delegation**: peer `deep_group` tool and append-only `deep-ptc:group-state` context for DSH; structured reminder, bug-report (high priority, auto-wakes idle peer), handoff, question, and `ui_card` support; cross-agent task delegation requires user approval with "Approve once", "Allow X → Y in this session" (revocable), and "Reject".
- **TUI**: ships **2.8.4-tui** alongside the 2.8.4 kernel.
- **Verification**: 510 unit tests passed on Windows (Node 24, 9 new Deep Group tests), `npm run check` and `npm run check:tui` passed.

## 2.8.3 — 2026-12-09

针对 2.8.2 核心重写的代码审查修复版：补齐跨层边界与生命周期缺陷，不改变 2.8.2 的核心设计。

- **修复多会话下子代理问答句柄被误清空**：`parentRuntime.ctx` 从按预设租约挂载的 `question-tool` 行迁回 profile 级的 `interaction` 层，关闭单个会话或切换预设租约不再把其他活跃会话的 `ask_user`（问主代理）与 `answer_subagent` 置空。
- **子代理问主代理不再触发桌面弹窗、提示音和 DSH Go 提问**：`cardDecisions` 过滤掉 `to: 'parent'` 的内部问题卡，避免后台子代理向主代理提问时打扰用户。
- **修复功能树两处生效缺口**：
  - `settingsOf` 纳入 `creativeMode`（与 `surface`）状态，开关深度创造模式时会立即触发预设刷新。
  - 在功能树中关闭 `deepSleep`（或其上层开关）后，已开启深睡的会话立刻停止拦截提问工具、不再注入深睡规则与状态部件，任务续跑也不再以深睡模式运行。
- **修复 `intervention` 队列写入重入与丢卡风险**：`session/event` 内的 `flush` 与 `passOn` 统一改为 `queueMicrotask` 异步写入，且仅在写入成功后出队，避免触发宿主 append guard 重入异常并丢弃待投递的内部卡。
- **修复任务调整卡两处边界与回归**：
  - 删除或改写带原话引用的条目时，同步把旧原话标为 `skipped`，不再在 `unfiled` 中重现（补回 2.7.6 规则）。
  - 调整结果若删光全部目标（或全部条目），拒绝应用并保持卡片打开；同时校验版本号确实推进，不再出现静默假成功。
- **其他细节收口**：
  - 带文字关闭卡片（如 DSH Go 自填关闭）通过单次 `dismiss` 命令携带 `said` 发出一条决策消息，不再连发「按用户的话执行」与「未作答直接关闭」两条矛盾消息。
  - `waitingTaskCard` 复用统一账本 `waitingCards`，并覆盖等待中的深睡确认卡（`sleep-confirm`）。
  - 深睡运行中若通过调整卡升级任务版本，同步推进 `sleep.task` 版本号并重置 `from`，避免轮次上限与提示版本号脱节。
  - 同步更新 `package.json` 描述并清理失效的 `!lib/skills/**` 排除项。
- **TUI 同步发 2.8.3-tui**：依赖主包 2.8.3 内核，继承以上全部内核修复。
- **验证**：Windows（Node 24）主包 501 项测试（新增 7 项回归）全部通过，`npm run check`（含 2.8.3 热更新导出记录与契约检查）通过，TUI 10 项测试与 manifest 检查通过。

Bug-fix release from a code review of the 2.8.2 rewrite; the 2.8.2 architecture is unchanged.

- **Keep subagent-to-parent Q&A working across conversations**: move `parentRuntime.ctx` binding from the per-preset `question-tool` row to the profile-level `interaction` layer, so closing one conversation or preset lease no longer clears `ask_user` (to parent) and `answer_subagent` for every other open conversation.
- **Keep subagent parent questions off user notices**: filter `to: 'parent'` cards out of `cardDecisions()`, so a subagent asking its parent never rings chimes, opens desktop popups, or prompts on DSH Go.
- **Close two feature-tree gaps**:
  - `settingsOf()` now reflects `creativeMode` (and `surface`), so toggling deep creative mode refreshes the preset at once.
  - Turning off `deepSleep` (or any parent above it) immediately stops blocking question tools, hides deep-sleep rules and state parts, and stops unattended continuation on already-open sessions.
- **Avoid re-entrant appends in `intervention.mjs`**: defer `flush()` and `passOn()` out of `session/event` via `queueMicrotask` and remove queued internal cards only after `append` succeeds, preventing append-guard failures and lost cards.
- **Fix two `task-adjust` edge cases (including a 2.7.6 regression)**:
  - Editing or removing quoted items now marks their retired quotes as `skipped` so they never reappear as unfiled text.
  - An adjustment that would leave no goals is refused (keeping the card open), and `adjustAnswer` now verifies the version actually advanced.
- **Polish**:
  - Dismissing a card with written text (`said`) carries the text inside the `dismiss` command and delivers one decision message instead of a contradictory pair.
  - `waitingTaskCard` reuses `waitingCards()` and includes waiting `sleep-confirm` cards.
  - A mid-run task adjustment advances `sleep.task` and resets `sleep.from` to match `task.rounds`.
  - Updated `package.json` description and removed the stale `!lib/skills/**` exclusion.
- **TUI 2.8.3-tui ships alongside**: depends on `dsh-deep-ptc-mode@2.8.3` and inherits all kernel fixes.
- **Verification**: 501 main tests (7 new regressions) pass on Windows (Node 24), `npm run check` (with 2.8.3 live-update exports recorded) passes, and all 10 TUI tests plus the manifest check pass.

## 2.8.2 — 2026-12-09

卡片、任务、深睡、项目卡和来源标记这几块核心从零重写；Skill、运行环境、深度创造与虚拟 DSH、工具重载、特效与提示音只搬家整理，行为不变。设计与全部决定见 [docs/design-2.8.2.md](docs/design-2.8.2.md)。

- **所有卡片共用一本交互账本**：对话卡片、提问卡、任务卡和深睡确认都记在同一本账上，等待、未回答、通知、DSH Go 统一处理，不再三套状态各管各的。项目提案仍存在工作区里，通过同一个等待入口接入。
- **等待只用一种机制：步前闸门**。卡片在等你时，下一步在调用模型之前停住，不结束本轮。去掉了 run_code 里的 15 秒送达期限和根调用登记（#69 卡片没画出来整轮挂死、#84 登记没清掉后卡片工具全被拒）。放行时你的回答排在最前面，模型不会再多走一步「没看到回答」的步骤。卡片没画出来时，发任何消息即可解除（该卡记为未回答）；输入框上方的等待栏不依赖卡片渲染，直接列出在等的卡并可作答。
- **Deep 任务系统取代任务书和官方 goal**：模型先用提问卡问清目标、细节和要求，再发确认卡，每条带编号（目标 G、要求与约束 C、验收 A）和你的原话；你确认后记为任务卡 v1。要放弃、删改或追加时发调整卡，新旧并排，你勾选后写成新版本，旧版保留。交工时逐条给出「通过 + 证据」，全部通过才算完成，完成后归档进项目记录卡（T）。标进度、读任务卡不弹卡、不等待（#84 问题 1）。
- **任务卡三种状态**：待确认、被确认、曾被确认（确认后你又发了消息）。只有被确认时才续跑、才允许模型在约束内自己拿主意；其余两种状态下，写文件、编辑、shell、委派子代理、定时、虚拟 DSH 等改动类工具被代码拒绝，模型只能读、查、提问、发确认卡。普通模式和深睡模式都会续跑，区别只在遇到新问题时：普通模式发卡问你，深睡模式自己决定。
- **子代理**：主代理可以直接给子代理派任务卡（task assign），子代理收到即为已确认版本。子代理有问题时发内部问题卡给主代理，在自己的闸门上等主代理用 answer_subagent 作答；主代理收到的提醒写明子代理名字。你直接跟子代理说话时立即生效，自动记进子代理的任务卡并上报主代理。深睡、Skill 管理、项目卡写入、深度创造和虚拟 DSH 仍只在主代理。
- **来源标记**：每条进入上下文的消息标明是谁发的、有没有决定权；只有你的消息和你在卡片上的操作算有效互动，后台通知、子代理报告和主代理作答都只是信息。
- **上下文压缩**：硬性提示词和最新任务卡不参与压缩，压缩后由「压缩摘要 + 它们的最新版」组成；平时只在末尾追加变化，保住缓存。
- **设置按功能树开关**：卡片功能 → 提问卡 → 任务系统 → 深度睡眠；项目提案、DSH Go 作答、桌面通知作答挂在卡片功能下；深度创造 → 虚拟 DSH；提示音下分卡片等待提示音与完成提示音。上层关闭时下层变灰且不生效，但保留你的选择。原来关掉任务书的 profile 仍保持关闭；旧的 pluginLab 不再读取。
- **内置提示词与 skill 跟着改**：卡片 skill、项目卡 skill、内置 skill 中提到旧工具的部分、预设人设、进度提醒、可达性规则，以及任务和深睡的提示词，按新系统重写；无关的提示词不动。
- **插件兼容声明**：不适配改变上下文顺序的插件（如 billion-context）和 dsh-claude-style；dsh-context 支持。在 rc.5 隔离实例里与手机、作图、办公、金融、搜索与浏览器类 13 个插件同装验证不冲突，详见 [COMPATIBILITY.md](COMPATIBILITY.md)。
- **升级须知**：这一版接受一次性断代。更新前已打开的 Deep PTC 对话需要重新打开或重启 DSH 一次；旧对话里的任务书和卡片照常显示但只读，从下一条消息起由新任务系统接管。
- **TUI 同步发 2.8.2-tui**：卡片改用新账本，调整卡用全屏场景逐项勾选；去掉任务书审阅（r 键与 /ptc-review）；按键为 a / c / p，命令为 /ptc、/ptc-card、/ptc-change、/ptc-project。
- **验证**：Windows 上 494 项测试全部通过（被替换模块的旧测试随模块移除，新增交互账本、闸门、任务流程、子代理等测试）；npm run check 通过；TUI 10 项测试与 manifest 检查通过；隔离的 DSH 0.2.2-rc.5 里用脚本模型走通任务流程和子代理流程，并与 13 个插件同装验证。

Rewrites the core (cards, tasks, deep sleep, project cards and provenance) from scratch. Skills, environments, deep creative mode with the virtual DSH, tool reload, effects and sounds were only moved and tidied; their behaviour is unchanged. The design and every decision are in [docs/design-2.8.2.md](docs/design-2.8.2.md).

- **One interaction ledger for every card**: conversation cards, question cards, task cards and the deep-sleep confirmation share one ledger, so waiting, unanswered cards, notices and DSH Go are handled in one place. Project proposals still live in the workspace and join through the same waiting entry.
- **One way to wait: the pre-step gate**. While a card waits, the next step stops before the model is called; the turn does not end. The 15-second delivery deadline and root-call registration inside run_code are gone (#69, a card that never rendered hung the turn; #84, a stale registration refused every card tool). On release your answer comes first, so the model no longer takes one step without it. If a card never renders, any message releases it (the card is marked unanswered); the waiting dock above the composer lists waiting cards without depending on their rendering and can answer them.
- **The Deep task system replaces the task brief and the official goal**: the model asks about goals, details and requirements on question cards, then sends a confirmation card whose items carry ids (goal G, requirement or constraint C, acceptance A) and your own words; your confirmation makes it task card v1. Dropping, changing or adding work goes through an adjustment card with old and new side by side; your choices become a new version and the old one is kept. At completion every G and A needs "pass + evidence", and only a full pass completes the task, which is then archived as a project record card (T). Recording progress and reading the card never post a card or wait (#84, item 1).
- **Three task states**: pending, confirmed, and was-confirmed (you wrote again after confirming). Only a confirmed task continues on its own and lets the model decide within its constraints. In the other two states, code refuses mutating tools (writes, edits, shell, delegating to subagents, schedules, the virtual DSH); the model can only read, search, ask and send a confirmation card. Normal and deep-sleep modes both continue; they differ only when a new question comes up: normal mode asks you on a card, deep sleep decides.
- **Subagents**: the main agent can give a subagent its task card directly (task assign), which the subagent receives as confirmed. A subagent with a question sends an internal question card to the main agent and waits at its own gate until the main agent answers with answer_subagent; the main agent's notice names the subagent. What you tell a subagent directly takes effect at once, is filed on its task card and is reported to the main agent. Deep sleep, skill management, project card writes, deep creative mode and the virtual DSH stay with the main agent.
- **Provenance**: every message entering the context says who sent it and whether it carries a decision. Only your messages and your card operations are valid interactions; job notices, subagent reports and the main agent's answers are information.
- **Compaction**: the fixed prompts and the latest task card are not compacted; after a compaction the context is the summary plus their latest versions. Otherwise changes are only appended, keeping the cache.
- **Settings as a feature tree**: cards → question cards → task system → deep sleep; project proposals, DSH Go answers and desktop-notice answers sit under cards; deep creative mode → virtual DSH; sounds → card-waiting sound and done sound. A child of a switched-off feature is greyed out and inactive but keeps your choice. A profile that turned the task brief off keeps the task system off; the old pluginLab setting is no longer read.
- **Built-in prompts and skills follow**: the card skill, project card skill, the parts of built-in skills that named old tools, the preset persona, progress reminders, reachability rules, and the task and deep-sleep prompts were rewritten for the new system; unrelated prompts are untouched.
- **Plugin compatibility**: plugins that change context order (such as billion-context) and dsh-claude-style are not supported; dsh-context is. Thirteen mobile, drawing, office, finance, search and browser plugins were installed beside Deep PTC on an isolated rc.5 and did not conflict; see [COMPATIBILITY.md](COMPATIBILITY.md).
- **Upgrade note**: this release breaks live update once. Deep PTC conversations open before the update need to be reopened, or DSH restarted, once. Task briefs and cards in older conversations still show, read-only; the new task system takes over from the next message.
- **TUI 2.8.2-tui ships alongside**: cards use the new ledger, and the adjustment card is a full-screen scene with one checkbox per row. The task brief review (r and /ptc-review) is gone; keys are a / c / p, commands /ptc, /ptc-card, /ptc-change and /ptc-project.
- **Verification**: all 494 tests passed on Windows (tests of replaced modules went with them; new tests cover the ledger, the gate, the task flow and subagents); npm run check passed; 10 TUI tests and the manifest check passed; on an isolated DSH 0.2.2-rc.5 a scripted model completed the task and subagent flows, also with 13 other plugins installed.

## 2.8.1 — 2026-12-07

收紧「提问卡片未互动就等待有效操作」，提示词与代码双重约束：

- **有效操作只有两种**：用户直接发消息，或用户在卡片上操作并回复。其他消息（后台任务完成、子代理报告、提醒、goal 轮次、通知）照常进入，但不会让模型继续。
- **新回合在卡片未答时被挂起**：卡片（提问卡、带按钮的卡、任务书提案或待批准修改、本会话的项目提案）还在等你时，由非用户消息开启的新回合停在第一步之前，直到你发消息或回答卡片；期间到达的消息全部保留，放行后按原顺序交给模型，不丢弃、不重排。中止或关闭对话也会放行。只作用于 Deep PTC 主会话，子代理与其他预设不受影响。
- **只有用户界面能结算卡片**：卡片命令必须带来源（网页 chat、TUI、桌面通知、DSH Go、聊天消息），否则拒绝并记录日志；「未回答」只能由用户消息触发。桌面通知上的关闭和聊天消息触发的「未回答」也带上会话 id 与来源。
- **卡片回答真正记下来源**：2.7.9 起回答带 via，但状态折叠时把它丢了；现在保存在卡片结果里，下次出现「自动通过」可直接追查是哪个界面结算的。
- **提示词追加一句**：提问卡规则末尾追加「等待只以两种方式结束……其他通知不回答也不批准任何事」，原有规则不改、不重排。
- **追加原则复查**：逐一核对了运行时状态与系统提示：状态部件仍走「一条状态记录＋追加差异」，替换只发生在压缩后的重建步骤，未发现替换或重排上下文的情况。
- **验证**：Windows 本地 577 项测试全部通过（新增 8 项：哪些消息算用户操作、后台任务唤醒被挂起且消息保留、卡片回答/中止/关闭放行、用户消息与后续步骤及子代理/其他预设/已答卡片不挂起、展示卡与关闭卡片功能不挂起、无来源的卡片命令被拒）；TUI 8 项测试与 manifest 检查通过；npm run check 通过；隔离的 DSH 0.2.2-rc.5 实例冒烟：普通回合不被挂起，无来源的卡片命令被拒。

Tightens "an unanswered question card waits for a valid operation", by prompt and by code:

- **Only two operations are valid**: the user writes in the chat, or the user operates and answers the card. Other messages (job completions, subagent reports, reminders, goal rounds, notices) still arrive, but they do not let the model go on.
- **A new turn is held while a card waits**: while a card waits for you (a question card, a card with actions, a brief proposal or a change awaiting approval, this conversation's project proposal), a turn opened by anything other than you stops before its first step until you write or answer the card. Messages that arrive meanwhile are all kept and reach the model in their original order once released: nothing is dropped or reordered. Stopping or closing the conversation also releases it. Only the Deep PTC main conversation is held; subagents and other presets are not.
- **Only a user surface settles a card**: a card command must name its surface (web chat, TUI, desktop notice, DSH Go, chat message) or it is refused and logged; "unanswered" comes only from a user message. Dismissing from a desktop notice and the message-triggered "unanswered" now carry the conversation id and surface too.
- **Card answers really record their surface**: answers carried via since 2.7.9, but folding the state dropped it; it is now kept in the card's result, so a future "auto-pass" can be traced to the surface that settled it.
- **One line appended to the prompt**: the question-card guidance gains a closing line, "a waiting card ends only in one of two ways… other notices answer nothing and approve nothing"; the existing rules are unchanged and keep their order.
- **Append principle audited**: runtime state and the system prompt were checked part by part. State parts still arrive as one state record plus appended diffs, and replacements happen only in the rebuild step after compaction; nothing replaces or reorders context.
- **Verification**: all 577 tests passed on Windows (8 new: which messages are user operations; a job wakeup is held with its messages kept; release by a card answer, abort or dispose; no hold for a user message, a later step, a subagent, another preset or an answered card; no hold for a display card or with cards off; a card command without a surface is refused); 8 TUI tests and the manifest check passed; npm run check passed; smoke test on an isolated DSH 0.2.2-rc.5: an ordinary turn is not held and a card command without a surface is refused.

## 2.8.0 — 2026-12-07

在 2.7.9 的深睡门禁与卡片修复基础上收紧和修正：

- **深睡开启后规则不再被替换**：2.7.9 里开关一开，模型的深睡提示就整段换成「上次确认已作废」的文案，看不到批量提问、确认、运行、完成这些规则，也看不到批次进度。现在规则和进度始终保留，门禁只追加一行：还没确认过时写「尚未确认」，确认后被你打断时写「确认已作废，旧目标已撤销」。
- **只有打断已确认的运行才算插话**：开关打开后发第一条任务消息、批量提问期间在聊天里补充，不再被当成插话——不再收到「旧目标已撤销」的通知，已答的问题卡也不会被清空。确认卡还在等你时直接发消息，或运行结束后发新任务，会重新开始一批提问，但不发作废通知。
- **只撤销深睡自己创建的目标**：开关和插话只撤销本次运行创建的 goal，你用 /goal 设的目标不受影响。
- **门禁补全**：Windows 的 pwsh、apply_patch 和 workflow 也在确认前被拦下（2.7.9 只拦 bash 等）；拒绝原因区分「尚未确认」和「确认已作废」。
- **TUI 卡片回答带会话与来源**：TUI 回答卡片时和网页端一样附上会话 id 与来源（via=tui），回答不会落到别的对话；会话 id 改为整串比较，不再截断。
- **热更新与契约检查恢复通过**：2.7.9 的 deep-sleep.mjs 从旧文件导入了新名字 PROJECTION_VERSION，打开着旧版对话时热更新可能链接失败；改回字面量并由测试保证与 PROJECTION_VERSION 一致。contract 快照按 2.8.0 重录（2.7.9 未重录，投影版本仍记为 2）。
- **验证**：Windows 本地 569 项测试全部通过（新增 4 项：首条任务消息不算插话、确认卡上发消息与运行结束后的新任务、不撤销用户自己的 goal、投影版本一致；门禁与提示词断言更新）；TUI 8 项测试与 manifest 检查通过；npm run check 通过。

Tightens and corrects the 2.7.9 deep-sleep gate and card fixes:

- **The deep-sleep rules are no longer replaced when the mode is on**: in 2.7.9, turning the switch on swapped the model's whole deep-sleep prompt for a "your last confirmation is void" text, so the model lost the batch, confirm, run and complete rules and the batch progress. The rules and progress now stay; the gate adds one line, "not confirmed yet" before any confirmation, or "confirmation void, old goal revoked" after the user interrupts a confirmed run.
- **Only interrupting a confirmed run counts as an interjection**: the first task message after turning the mode on, or a note typed while the batch is being answered, is ordinary input again: no "old goal revoked" notice, and answered batch cards are kept. A message while the confirmation card waits, or a new task after a finished run, starts a new batch without the void notice.
- **Only the run's own goal is revoked**: the switch and interjections revoke only the goal the run created; a goal the user set with /goal is left alone.
- **Gate completed**: the Windows pwsh shell, apply_patch and workflow are blocked before confirmation too (2.7.9 covered bash and others); the denial says whether nothing is confirmed yet or the confirmation was voided.
- **TUI card answers carry their conversation and surface**: like the web client, the TUI sends the session id and via=tui, so an answer never lands in another conversation; the session id is compared whole instead of being cut short.
- **Live-update and contract checks pass again**: 2.7.9's deep-sleep.mjs imported the new name PROJECTION_VERSION from an existing file, which can fail to link while an older conversation is open; it is a literal again, and a test keeps it equal to PROJECTION_VERSION. The contract snapshot is re-recorded for 2.8.0 (2.7.9 still recorded projection version 2).
- **Verification**: all 569 tests passed on Windows (4 new: the first task message is not an interjection, a message on the confirmation card and a new task after a finished run, the user's own goal is not revoked, the projection version matches; gate and prompt assertions updated); 8 TUI tests and the manifest check passed; npm run check passed.

## 2.7.9 — 2026-12-07

- **用户插话撤销旧 goal，并硬门禁到新确认**：深睡确认后，任何真实用户消息都会撤销当前 goal（complete，不再 resume），进入等待新确认状态；写文件、编辑、shell、项目卡、虚拟 DSH、定时和委派工具全部被拒，只读工具、任务卡、提问和确认工具可用。只有用户在新的确认卡上回答“满意/开始”才会 create 新 goal；更新任务卡只是草稿，不等于批准。
- **互动卡等待修复**：run_code 里的 ui_card 带提交按钮时，PENDING_CARD 哨兵不再被当作根工具失败释放等待，回合保持到用户操作。
- **分句/覆盖修复**：分句按整段文本扫描，点号只在句末生效，冒号不再拆盘符/时间；覆盖要求每个有意义字符都被引用或跳过，未引用片段直接显示，不再吞文件后缀。
- **模式开关不再立即注入**：开关只记录状态，等下一次真实聊天或卡片操作。
- **验证**：WSL 565 项测试 564 通过、1 跳过、0 失败；npm run check 通过；TUI 8 项与 manifest 检查通过。虚拟 DSH：未确认的 bash 写入被拒且文件不存在；带提交按钮的 ui_card 返回 input-required；开关单独不触发模型回合。深睡确认卡自动通过的来源仍未定位，硬门禁阻止插话后的继续写入。

- **A user message revokes the old goal and hard-blocks writes until a new confirmation**: after a deep-sleep confirmation, any real user message revokes the current goal (complete, never resumed), marks the mode as needing reconfirmation, and denies write, edit, shell, project-card, virtual-DSH, schedule and delegation tools. Read tools, the task brief and the question/confirmation tools stay available. A new goal is created only after the new confirmation card is answered "start"; updating the task brief is a draft, not approval.
- **Interactive-card wait fixed**: with a submit button inside run_code, the PENDING_CARD sentinel no longer releases the root wait; the turn stays open until the user acts.
- **Clause/coverage fix**: clauses are scanned over the whole text; a dot splits only at a sentence end; a colon no longer splits a drive letter or a time. Coverage requires every meaningful character to be quoted or skipped and shows the unquoted fragment instead of dropping a suffix.
- **Mode switches no longer inject immediately**: the switch records the change and waits for the next real chat message or card operation.
- **Verification**: 565 tests on WSL (564 passed, 1 skipped, 0 failed); npm run check passed; 8 TUI tests and the manifest check passed. Virtual DSH: an unconfirmed bash write was denied with no file; a card with a submit button returned input-required; the switch alone did not start a model turn. The deep-sleep confirmation auto-start source is still not located; the gate prevents writes after a user interjection.

## 2.7.8 — 2026-12-06

- **没点卡片就发新消息，旧卡立即算「未回答」**：提问卡或确认卡还在等你回答时，你直接在聊天框里补充一句，不用先点卡——那张卡立即结算为「未回答」，卡片上的按钮和选项全部失效；你的消息按「选了其他并补充说明」处理，模型据此重新提问。覆盖 ask_user 提问卡、ui_card 通用交互卡（含深度睡眠确认卡）、任务卡审阅/更换卡、项目提案卡；插件自己的内部消息（Skill 目录、卡片回答、压缩重写）不会误触发。网页端旧卡显示「未回答」并置为只读，任务卡审阅/更换卡同样只读；TUI 侧栏与对话框不再等待旧卡。
- **TUI 版精简**：按长期策略（项目卡 R34），TUI 版（dsh-deep-ptc-tui）删除深度创造模式与虚拟 DSH——TUI 组合不再装配深度创造的预设行与工具，侧栏状态面板与 tui/README 移除虚拟 DSH 说明；主包（桌面/网页）保留这两项。
- **验证**：主包新增 7 项回归、TUI 新增 1 项视图测试；WSL 560 项测试 559 通过、1 跳过；Windows 本地副本 560 项全部通过；TUI 8 项通过；win32 npm run check 通过（重录 2.7.8 contract）。真实模型（虚拟 DSH）与真实 TTY 的验证见测试报告。

- **Writing a message instead of clicking a card settles it as unanswered**: while a question or confirmation card waits, a message typed straight into the chat no longer has to come after a click. That card settles as unanswered at once and its buttons and options stop working; the message counts as "other, with a note", and the model re-asks from it. It covers ask_user question cards, ui_card interactive cards (including the deep-sleep confirmation), task brief review/change cards and project proposals; the plugin's own messages (skill catalog, card answers, compaction rewrites) never trigger it. On the web the old card shows "Not answered" and is read-only, as are the brief review/change cards; the TUI panel and dialogs stop waiting on it too.
- **TUI trimmed**: by long-term policy (project card R34) the TUI package (dsh-deep-ptc-tui) drops deep creative mode and the virtual DSH: the TUI composition no longer mounts the creative preset row or its tools, and the side panel and tui/README lose the virtual DSH section; the normal desktop/web package keeps both.
- **Verification**: 7 new main regressions and 1 new TUI view test; 559 of 560 tests passed on WSL (1 skipped); all 560 passed on a Windows-local copy; 8 TUI tests passed; win32 npm run check passed after re-recording the 2.7.8 contract. Real-model (virtual DSH) and real-TTY evidence is in the test report.

## 2.7.7 — 2026-12-05

- **修复 [#73](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues/73)**：项目卡镜像发布改为逐个目标 best-effort。当前会话的写入仍然严格校验；其他会话的镜像如果已经断开或不可写，只记一条警告，不再让当前会话的项目卡命令整体失败。新增回归覆盖「断开」和「不可写」两类目标（原实现两类都会抛错，issue 建议的只忽略 detached 方案也不覆盖不可写）。
- **两个平行版本**：本仓库每次发布两个包和两个版本——普通版 dsh-deep-ptc-mode@2.7.7（不含 TUI 适配）与 TUI 专供版 dsh-deep-ptc-tui@2.7.7-tui（同内核、依赖同版本主包）。TUI 版用 surface=tui 组装内核，跳过桌面/网页专用层（通知、提示音、DSH Go、网页路由、虚拟 DSH），只加载终端需要的行；普通版不包含 TUI。
- **TUI 终端面**：dsh-TUI 侧栏四个面板（Deep PTC 任务卡、项目卡、技能、PTC 状态；余额标注 2.7.4 起已下线）；任务卡待确认条目用原生对话框逐条审阅，更换/撤销卡用全屏场景逐项勾选，项目提案、通用卡与 ask_user 用对话框；提示框上方状态行显示验收进度与等待项；/ptc、/ptc-review、/ptc-change、/ptc-project、/ptc-card 命令；聚焦面板上的 r/c/p/a 按键。
- **测试**：Windows 本地副本 553 项全部通过（0 跳过）；WSL 553 项 552 通过、1 跳过；TUI 包 7 项纯逻辑测试（视图与运行时快照稳定性）通过；TUI manifest 预检与 win32 npm run check 通过。真实 TTY 验证结果见测试报告。

- **Fix [#73](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues/73)**: the project-card mirror publish is now best-effort per target. The current session is still strict; another session whose mirror is detached or unwritable only gets a warning and no longer fails the current session's command. A regression covers both detached and unwritable targets (the old code threw for both; the issue's detached-only fix left the unwritable case).
- **Two parallel versions**: each release publishes two packages and two versions: the normal dsh-deep-ptc-mode@2.7.7 (no TUI adaptation) and the TUI-only dsh-deep-ptc-tui@2.7.7-tui (same kernel, depending on the same main version). The TUI composition sets surface=tui, skipping desktop/web-only layers (notices, sounds, DSH Go, web routes, virtual DSH) and loading only the terminal rows; the normal package carries no TUI.
- **TUI surface**: four dsh-TUI side panels (brief, project cards, skills, PTC status; balance is marked as retired in 2.7.4); pending brief rows are reviewed one by one in native dialogs, the revoke/replace card is a full-screen scene with per-row ticks, and project proposals, generic cards and ask_user use dialogs; the prompt-line status shows acceptance progress and waiting rows; /ptc, /ptc-review, /ptc-change, /ptc-project and /ptc-card commands; r/c/p/a keys on the focused panel.
- **Tests**: all 553 main tests passed on a Windows-local copy (0 skipped; WSL: 552 passed, 1 skipped); the TUI package's 7 pure tests (views and runtime snapshot stability) passed; the TUI manifest precheck and npm run check passed on win32. Real-TTY verification is in the test report.

## 2.7.6 — 2026-12-05

- **任务卡可以中途撤销或更换一项任务了**：以前模型既不能改写、也不能撤销你确认过的任务，只能由你自己去管理卡里删。现在你说「第二件事不做了」或「换成另一种做法」时，模型调用新的 task_brief action=change 发一张「撤销/更换」确认卡：列出目标，以及只服务于它的约束和验收标准（每条附原因），逐项默认勾选，取消勾选就保留该项；点「确认撤销/确认更换」后卡片原地结算、任务卡才更新，模型收到变更通知再按新版继续，点「取消」则任务卡不变。更换时可在同一张卡里给出新的目标、约束与验收标准。update 仍然不能改写或删除已确认条目，这张卡是唯一通路。
- **连带影响一并在卡片上处理**：只跟被撤销任务有关的约束与验收会列进卡片并默认勾选，撤销后它们的原话标为「不再需要」，不会又出现在未归档文字里。用户用文字回复而不是点卡时，模型可以在原卡上重拟，不会叠出第二张；更改卡未决期间任务卡的其他编辑被挡住，完成或放弃任务会一并结算这张卡。桌面通知与 DSH Go 也能确认（一次应用全部勾选项；逐项保留在聊天卡片里操作）。
- **界面**：确认卡沿用任务卡外观，逐行标出「撤销 / 更换 / 新增」、改写后的文字与原因；结算后每行保留最终结果（撤销 / 更换 / 保留 / 新增），并注明你保留了哪些条目。
- **测试**：新增 6 项回归（只应用勾选项、保留一项、取消不改动、等待期冻结、结束时结算、记录不含 undefined）；Windows 上 552 项测试全部通过（WSL 下 551 通过、1 跳过），npm run check 通过。虚拟 DSH 真实模型实测：建卡 → 中途把 Word 换成 Markdown → 取消勾选保留 A5 → 确认后任务卡里 G2 改为 Markdown、C2/C4/A2 撤销、A4/K1/K3 同步改写、A5 保留，模型收到通知后不再做 Word。

- **A confirmed task can now be revoked or replaced mid-way**: the model could neither reword nor drop a task you had confirmed; only you could remove it from the manage card. When you drop one or switch to another approach, the model now calls the new task_brief action=change and posts a revoke/replace confirmation card. It lists the target and every constraint and acceptance item that only served it, each with a reason; rows start ticked, and clearing a tick keeps one. The brief changes only after you confirm, and the card settles in place; cancelling leaves it as it was. A replacement can bring its new goals, constraints and acceptance on the same card. update still cannot reword or remove a confirmed item.
- **Dependents handled on the same card**: constraints and acceptance items that only served the withdrawn task are listed and ticked, and their original wording is marked as no longer needed instead of returning as unfiled text. A text reply instead of a click lets the model redraft the same card rather than stack a second one; other brief edits wait while the card is open, and finishing or abandoning the task settles it. The desktop notice and DSH Go can confirm it too (one confirmation applies every ticked row; per-row keeping is on the chat card).
- **Tests**: 6 new regressions (only ticked rows apply, keeping one, cancelling without change, the wait freezing other edits, settling on completion, records with no undefined); 552 tests passed on Windows (551 passed, 1 skipped under WSL), npm run check passed. A real-model virtual DSH run filed the brief, switched Word to Markdown mid-way, cleared one tick to keep it, confirmed, and the brief updated while the model stopped the old task.

## 2.7.5 — 2026-12-04

- 模块化提示词只追加变化：系统提示词在两次压缩之间保持不变，功能、模式、项目卡、任务卡、提醒和 Skill 目录的改动以变化说明追加在末尾，不再改写前文，前缀缓存不再因此失效。压缩后的第一次请求统一重排，每个模块只留一份最新版本。Skill 的去留改为压缩时在输入框上方的卡片里决定，保留的 Skill 以最新版本补回。项目卡和任务卡的 `action=history` 回查随之取消。
- Prompt modules change by appending: the system prompt stays fixed between compactions, and changes to features, modes, project cards, the task brief, reminders and the skill catalog are appended as change notes, so the cached prefix survives. The first request after a compaction rearranges them to one current copy each. Skills are kept or released on a card above the input when a compaction starts, and kept skills return in their latest version. The `action=history` reads for project cards and the task brief are removed.
- 进度提醒放宽到连续 5 步无文字才出现（原为 2 步，一轮开头 1 步）。 The progress reminder now appears after five silent tool steps instead of two (one at the start of a turn).
- 虚拟 DSH 同一任务实测（各跑一次）：对比 2.7.2，末次请求的卡片正文 72,594 → 10,562 字符，缓存未命中 240,248 → 182,891 token，缓存中途重新开始 1 → 0 次，总 token 2,609 万 → 1,848 万（主要因模型步数不同）。 Virtual DSH, same task, one run each, versus 2.7.2: card text in the last request 72,594 → 10,562 characters, cache misses 240,248 → 182,891 tokens, mid-run cache restarts 1 → 0, total tokens 26.09M → 18.48M (mostly from fewer model steps).
- 修复 [#69](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues/69) 中能复现的卡片空白和等待异常。会话状态延迟时，任务卡从最新事件恢复问题。回执现在逐张匹配当前可作答的卡片。外层工具失败时保留原错误，审批规则不变。
- Task cards recover their questions from the latest event when session state lags. Delivery receipts track each answerable card independently. Failed root tools preserve their errors and leave decisions pending.

## 2.7.4 — 2026-12-04（未单独发布，随 2.7.5 发布 / not released separately）

- 针对 [#70](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/issues/70)，项目卡与任务卡独立更新。提醒变化时不再重复附上两份正文。旧版卡片和移出的 Skill 留下原文引用，可在当前权限内分页回查。模型原样写回项目记录时保留原版本号。
- Project cards and task briefs update independently of reminders. Archived records and released skills carry references for paged reads under current permissions. Unchanged model writes preserve the project record's revision.
- 侧边面板恢复为 2.7.2 的功能布局，停用 2.7.3 新增的后台查询。 The panel returns to the 2.7.2 layout and stops the polling added in 2.7.3.

## 2.7.3 — 2026-12-03

[2.7.3 发布记录 / Release archive](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/blob/v2.7.3/CHANGELOG.md)

## 2.7.2 — 2026-12-03

- **一次弹卡失败不再让整个对话永久失败（issue #69）**：以前某张卡片没能出现在屏幕上，服务端仍按「等你决定」一直等下去，那一轮会挂住；而该对话的会话投影一旦停止更新，之后每张卡都渲染成空白。现在等待分成两段：先等卡片真的出现在屏幕上（15 秒），收不到客户端回执就以错误结束这一步，模型改用文字说明，不会再一直挂着；收到回执后仍按原来的方式无限等你的决定，人离开再久回来也能答。
- **投影没更新时卡片仍能显示**：卡片节点现在自带渲染所需的最小记录，投影取不到时渲染一张只读卡，并可「刷新卡片」读回当前任务卡；任务卡保存后还会回读确认状态真的前进，没有前进就直接报错、不进入等待。
- **加固**：每类卡片单独注册，一个失败不再带走后面的卡片；卡片点击的「送达中」计数超过 60 秒自动忽略，陈旧计数不会把会话永久挂住；没有 Web 视图连接时（DSH Go、无人值守）保持原来的无限等待，不会误判「未送达」。
- **测试**：新增 13 项回归（未送达限时结束、送达后仍无限等、别的卡回执不放行、无 Web 视图保持原语义、泄漏计数不再阻塞、同会话一次失败后下一张恢复正常、两条新路由、投影缺失时的兜底渲染等）；513 项测试（512 通过、1 跳过）。构建检查、live-update 检查与 check.mjs 通过。
- **说明**：本 issue 报告的原始触发条件（宿主投影帧永久断流）我们无法复现；这次是从插件侧切断「一张卡失败 → 整个对话永久失败」这条链。

- **One missed card no longer kills the conversation (issue #69)**: a card that never reached the screen used to leave the server waiting for a decision that could not come, so the turn hung; and once that conversation's session projection stopped advancing, every later card rendered as a blank. A wait now has two phases. Delivery is bounded (15 seconds): without a receipt from the conversation view the turn ends with an error and the model explains in text instead of hanging. After the view confirms the card is on screen, the wait for the decision is unbounded as before, so a person who walks away can still answer hours later.
- **A card still shows when its projection stopped**: a card node now carries the minimal record it needs, so a missing projection renders a read-only card with a "refresh card" action that reads the current brief back; a saved task brief is also read back, and a state that did not advance fails the call instead of waiting.
- **Hardening**: each card kind registers on its own, so one failure no longer takes the later kinds with it; a card click's delivery count is ignored after 60 seconds instead of holding the session forever; with no web view connected (DSH Go, unattended runs) the old unbounded wait stays, so nothing is mistaken for an undelivered card.
- **Tests**: 13 new regressions (bounded wait without a receipt, unbounded after one, another card's receipt does not release it, no web view keeps the old semantics, a leaked delivery no longer blocks, one failure then recovery in the same session, the two new routes, the fallback render and more); 513 tests (512 passed, 1 skipped). The build check, the live-update check and check.mjs passed.
- **Note**: we could not reproduce the original trigger reported in the issue (the host projection frames stopping for one conversation); this release cuts the "one card fails, the whole conversation fails" chain from the plugin's side.

## 2.7.1 — 2026-12-02

- **点「去 DSH 处理」会进入对应会话**：以前弹窗只启动第二个 DSH 实例，靠单实例机制把窗口带到前台，没有携带会话 id。现在弹窗点击后先用 Win32 把 DSH 窗口恢复到前台，再把 sessionId 交给宿主；宿主通过插件自己的 SSE 路由（/deep-ptc/notices/open）送到网页端，网页端调用 uiWorkspace.openSession 切到该会话。点击后弹窗立即收起自己，卡片仍在 DSH 里。
- **多会话提醒自下而上堆叠**：每个会话一个窗口；最多同时显示前 3 个会话，第 4 个会话起不再展开详情，而是显示一张汇总卡「当前超过3个会话需要回答，请前往dsh处理」，点击置顶 DSH 并打开最近一个等待会话。关闭前 3 个中的一个后，第 4 个会话的卡片会自动补位；再出现新会话时汇总卡重新出现。
- **一轮任务完成也会弹出提醒卡**：显示「任务完成」或「任务失败」与会话名，点击进入对应会话；完成卡单独一组、最多 1 张，不占等待回答卡的最多 3 个名额，并在用户关闭或该会话出现新活动时收起。
- **测试**：新增通知打开通道、路由、客户端桥接、完成卡展示与收起、完成/汇总点击事件等回归；499 项测试（498 通过、1 跳过）与 npm run check 通过。离线 WPF 弹窗测试验证 4 个会话 + 完成卡时只出现前 3 个会话窗 + 汇总窗 + 完成窗，位置自下而上不重叠，汇总文案逐字正确；真实 DSH 窗口置顶测试通过。活动 profile 未安装。

- **"Continue in DSH" now opens the right conversation**: the notice used to start a second DSH instance and rely on single-instance focusing; it carried no session id. The click now restores the DSH window with Win32 and hands the session id to the host, which publishes it on the plugin's own SSE route (/deep-ptc/notices/open); the web client calls uiWorkspace.openSession and switches to that conversation. The notice hides itself at once; the card stays in DSH.
- **Several waiting conversations stack upward**: one window per conversation, up to three conversation windows; from the fourth conversation on, details are replaced by one summary card ("More than 3 conversations need an answer. Continue in DSH.") that brings DSH to the front and opens the latest waiting conversation. When one of the first three closes, the fourth conversation's card takes its place; a new conversation brings the summary back.
- **A finished turn also shows a notice**: "Task finished" or "Task failed" with the conversation name; clicking opens that conversation. Done notices are a separate group of at most one, do not use the three waiting slots, and close when the user hides them or the conversation sees new activity.
- **Tests**: new regressions cover the notice opener, its SSE route, the client bridge, done-notice display and closing, and the concrete click events for done and summary cards; 499 tests (498 passed, 1 skipped) and npm run check passed. The offline WPF notice test showed three conversation windows plus the summary and done windows for four conversations, stacked bottom-up without overlap and with the exact summary text; bringing the real DSH window to the front passed. Not installed into the active profile.

## 2.7.0 — 2026-12-02

- **结构重构，功能不变**：服务端几个大模块按职责拆开——虚拟 DSH（770→200 行）、任务卡（740→150 行）、会话卡片（465→138 行）、特点卡片（604→316 行）和插件入口（393→144 行）；各功能层共用 `lib/layer.mjs`（启动功能层、注册投影、绑定运行时），重复的记录写入、原子写文件、JSON 路由与子代理判断各只留一份。客户端 `src/client/index.js` 从 3152 行拆到 553 行，分出词典、界面特效、设置页、面板区块、侧边面板、面板布局、预设标签和 Skill 卡片八个模块；每个模块只用参数接收依赖，构建时发现偷用 `index.js` 闭包变量会直接失败。拆分后的旧文件继续导出原来的全部名字，热更新时已打开的对话不受影响。
- **护栏**：`npm run check` 新增契约快照（`scripts/contract.mjs`）：在隔离的临时环境里运行插件，锁住导出常量、全部提示词片段（分别渲染给 Deep PTC、子代理和普通 PTC）、工具、命令、投影版本、发布出的预设、记录下的错误、客户端插槽与中英词典；结构改动若改变其中任何一项都会被拦下，有意的改动用 `npm run record:contract` 重新记录。七个运行时共享对象被固定在原文件，检查脚本改为递归扫描子目录。与 2.6.9 逐项对比：契约一致，英文化之前的提示词逐字相同。
- **防御修复**：虚拟 DSH 状态定时器在宿主同步拒绝写入时不再让整个宿主进程退出（#49 仍残留的一条路径）；深度睡眠的八处后台记录写入与事件监听不会再把宿主的拒绝抛给宿主，并会写日志；深度睡眠只清除自己设下的卡片钩子；通知与卡片提醒的定时器同样加了保护。
- **提示音设置在 Web 版可用**：提示音路由改为等宿主的 Web 服务就绪后再注册（与 Skill 路由一致），Web 版设置页不再因 404 列不出提示音。
- **Windows 上保存更稳**：特点卡片、Skill 清单与提示音的保存在 Windows 上遇到目标文件被杀毒或索引短暂占用（EPERM、EACCES、EBUSY）时会短暂重试，最多约 0.5 秒；其他错误和其他平台照旧立即报错。
- **内置 Skill 统一为英文**：九个原为中文的内置 Skill 逐条译为英文；示范给用户看的界面文字（按钮名、示例卡片、演示页面）保留原样。其余提示词未改动。
- **测试**：新增契约、热更新规则、客户端与服务端名称一致、插件路由、原子写重试、定时器与记录写入防御等回归；测试不再向真实的 `~/.dsh-virtual` 写文件。490 项测试与 npm run check 通过。在虚拟 DSH 中验证：插件加载、预设标签、设置页三个分区、Deep PTC 会话的胶囊与侧边面板、深度创造模式开关与虚拟 DSH 状态命令均正常，客户端控制台无报错。

- **A structural refactor with no feature change**: the large server modules are split by responsibility — the virtual DSH (770→200 lines), the task brief (740→150), conversation cards (465→138), project cards (604→316) and the plugin entry (393→144). Every layer uses `lib/layer.mjs` (start a layer, register a projection, bind a runtime bridge), and the duplicated record writer, atomic file write, JSON route helpers and subagent check each exist once. The client's `src/client/index.js` goes from 3152 to 553 lines, split into eight modules: dictionaries, visual effects, settings page, panel sections, side panel, panel layout, preset labels and the skill card. Every module receives its dependencies as parameters, and the build fails when one reaches into the closure of `index.js`. Split files keep exporting every name they had, so conversations open during a live update are unaffected.
- **Guards**: `npm run check` adds a contract snapshot (`scripts/contract.mjs`). It runs the plugin in an isolated temporary home and pins exported constants, every prompt piece (rendered for Deep PTC, a subagent and plain PTC), tools, commands, projection versions, the published preset, logged errors, client slots and the zh/en dictionaries. A structural change that alters any of them fails; intended changes are recorded with `npm run record:contract`. The seven runtime bridges are pinned to their files, and the checks scan subfolders. Compared with 2.6.9: the same contract, and the same prompts word for word before the English step.
- **Defences**: the virtual DSH status timer no longer ends the host when the host refuses a record synchronously (a path #49 left open); deep sleep's eight background record writes and its event listener keep host refusals to themselves and log them; deep sleep clears only the card hooks it set; the notice and card-reminder timers are guarded the same way.
- **Alert sounds on the web**: the sound route now registers once the host's web server is ready, as the skill route does, so the web settings page lists the sounds instead of getting 404.
- **Steadier saves on Windows**: saving project cards, the skill list and alert sounds retries briefly (at most about 0.5 s) when Windows reports the target held by an antivirus scan or the indexer (EPERM, EACCES, EBUSY); other errors and other platforms fail at once as before.
- **Bundled skills in English**: the nine bundled skills written in Chinese are translated rule for rule; user-facing sample text (button labels, example cards, demo pages) stays as it was. No other prompt text changed.
- **Tests**: regressions added for the contract, the live-update rules, client/server name parity, the plugin routes, the atomic-write retry and the timer and record-write defences; tests no longer write into the real `~/.dsh-virtual`. 490 tests and npm run check passed. In a virtual DSH: the plugin loads, the preset labels, the three settings modules, the Deep PTC capsule and side panel, the deep creative mode switch and the virtual DSH status command all work, with no client console errors.

## 2.6.9 — 2026-12-02

- **深度创造模式改为按会话独立（#67）**：旧实现把开关存在 profile 配置里，一个会话打开会让所有会话都拿到创造工具，切换还要重建预设。现在开关是会话投影，配合一个 Deep PTC 预设行：只改当前会话、立即生效、不重建预设树；两个会话可以一个开一个关，子代理会话不显示开关。创造相关工具仍随预设常驻，但未开启的会话在模型可见的工具目录里看不到 cordis_*，直接调用由工具守卫拒绝；虚拟 DSH 的命令、工具和界面也按会话放行。工具仍在宿主注册，模型不可见与执行拒绝不等于进程级隔离。
- **项目卡片只对对应工作区的 Deep PTC 会话可见**：系统提示词、project_cards 工具、命令和侧栏页全部收敛到 Deep PTC 会话；同工作区的 standard、ptc、cordis 会话不再收到项目卡片提示词，也不再全局注册项目卡 skill。项目卡片文件仍按工作区隔离；PROJECT-CARDS.md 仍是普通文件，通用文件工具可以直接读取（插件不拦截文件系统）。
- **运行态会话归属审计**：任务卡、深睡眠、会话卡、skill 卡、工具状态、创造模式均有会话投影；项目卡是工作区文件，按会话保存访问范围；执行环境、通知、工具兼容与偏好、skill 可见性、功能开关等 profile 级偏好按设计保留。清单与逐项证据写入 TEST_REPORT.md。
- **测试**：新增会话级创造（两个会话独立、子代理与非 Deep PTC 拒绝）、工具目录过滤与执行守卫、项目卡提示词与面板隔离、投影注册重试等回归；468 项测试（467 通过、1 跳过）与 npm run check 通过。虚拟 DSH 中 C（开）搜到 2 个 cordis 工具并看到项目卡 R1，D（关）搜到 0，standard 会话 E 看不到项目卡且没有项目卡页。

- **Deep creative mode is per conversation (#67)**: the switch used to live in profile configuration, so turning it on in one conversation enabled the creative tools everywhere and rebuilding the preset made it slow. It is now a session projection backed by a Deep PTC preset row: it changes only the current conversation, takes effect at once and does not rebuild the preset; two conversations can differ, and subagent conversations do not show the switch. The tools still ship with the preset, but a conversation with the mode off does not see cordis_* in its model-visible catalog and the tool guard refuses direct calls; the virtual DSH command, tool and UI follow the same conversation. The tools remain registered in the host, so invisibility and refusal are not process-level isolation.
- **Project cards are visible only to Deep PTC conversations of the matching workspace**: the system prompt, project_cards tool, command and side-panel page are all Deep PTC-only. Standard, ptc and cordis conversations in the same workspace receive no project-card prompt, and the project-card skill is no longer registered host-wide. The file stays workspace-scoped; PROJECT-CARDS.md is still an ordinary file that general file tools can read, because the plugin does not intercept the filesystem.
- **Runtime-state audit**: the task brief, deep sleep, conversation cards, skill card, tool state and creative mode have session projections; project cards are a workspace file with a per-conversation access choice; environment, notifications, tool compatibility and preferences, skill visibility and feature switches remain profile-level by design. The table and evidence are in TEST_REPORT.md.
- **Tests**: new regressions cover per-conversation creative mode (two conversations independent, subagents and non-Deep-PTC refused), tool-catalog filtering and the execution guard, project-card prompt and panel isolation, and projection-registration retry; 468 tests (467 passed, 1 skipped) and npm run check passed. In the virtual DSH, C (on) found 2 cordis tools and saw project-card R1, D (off) found 0, and standard conversation E saw neither cards nor the project-card page.

## 2.6.8 — 2026-12-02

- **先建卡，再动手**：任务卡提示要求每一轮有实质任务时，在第一次调用其他工具之前先调用 task_brief；一句话的小任务也算任务。首步提醒改为在第一次工具调用之前就出现（以前要等模型至少走一步），并且不再只认长消息；建卡提示建议先提交一个只含目标与验收的小调用，再分次补充约束和背景，避免很长的工具调用被截断后整张卡都没建成。提示只装在任务卡开启时的 section 与 context 里，关闭任务卡后不会出现，也不改基础人设。
- **稀有“任务卡不再出现”的加固**：任务卡投影注册改为短暂重试（最多 4 次、递增等待），一次瞬时失败不再让整个进程（包括之后新建的会话）永久失去任务卡；完成归档遇到同一工作区的并发写冲突时会重读并再追加一次，任务仍能关闭。具体触发未能在本机复现。
- **上限核实**：任务卡 200 条上限按会话独立，完成时清空，不占下一个任务；项目卡“已完成任务”每工作区共享 1000 条，追加保留最新、不会因满额拒绝新增。新增回归覆盖两个会话各自建卡、完成后新任务从 G2 开始、任务卡满 1000 条后仍能追加。
- **测试**：新增 6 项；462 项测试（461 通过、1 跳过）与 npm run check 通过。虚拟 DSH 实测一句话任务和新建会话的第一次工具调用都是 task_brief，完成过的会话新任务从 G2 开始，项目卡 T1–T3 递增。

- **File the card before acting**: when a turn asks for work, the model files the task brief before the first other tool call; a one-line task counts too. The first-step reminder now arrives before that first call (it used to wait for a step) and no longer requires a long message. The guidance also suggests a small first call with the goal and its acceptance check, then adding constraints and context in later calls, so a cut-off long call cannot cost the whole card. The text lives only in the task-card section and context and disappears when task cards are off; the base persona is unchanged.
- **Rare missing cards hardened**: the task-brief projection registration is retried briefly (four attempts, increasing waits), so one transient failure no longer turns the brief off for the rest of the process, including conversations created later. A completed-task archive that meets a concurrent write conflict re-reads and appends once more; the task still closes. The exact trigger could not be reproduced locally.
- **Caps checked**: the 200-item brief cap is per conversation and cleared on completion, so a finished task does not occupy the next one; the project tasks card is shared per workspace with 1,000 entries, keeps the newest and still accepts the next. Regressions cover two conversations with separate briefs, a new task starting at G2 after completion, and appending at 1,000 entries.
- **Tests**: six regressions added; 462 tests (461 passed, 1 skipped) and npm run check passed. In the virtual DSH, a one-line task and a new conversation both called task_brief first, a task after a completed one filed G2, and the project cards held T1–T3.

## 2.6.7 — 2026-12-01

- **特点卡片作用范围改为折线树、默认更精简**：「访问权限」更名为「编辑特点卡片作用范围」，避免与 DSH 的访问权限混淆。文件夹关系改用折线连接，上下层一目了然；默认只显示父文件夹、本工作区和它的子文件夹，同级文件夹收进一行「N 个同级文件夹」（有勾选时显示已勾选数），点开才列出；更上层文件夹的其他子文件夹同样收起。本工作区用小标签标出，卡片数改为右侧的小计数，去掉了每行的关系说明和底部说明文字。
- **深度睡眠与虚拟 DSH 的说明不再随进度变化**：深度睡眠模式的说明始终是开启前那一句，不再显示「一次性提问中」「无人值守运行中」等阶段；虚拟 DSH 卡片只保留标题和按钮，去掉状态标签、步骤条和测试包说明，启动失败时仍显示原因。
- **测试**：更新面板关系树与深度睡眠的用例，新增虚拟 DSH 卡片不显示进度文字的用例；456 项测试与 npm run check 通过。

- **Project card scope as a line tree, more compact by default**: "Access" is renamed "Edit project card scope" so it is not mistaken for DSH's own access permissions. Folders are joined by connector lines; by default only the parent, this workspace and its children show, and the sibling folders fold into one "N sibling folders" row (with the ticked count) that opens on click; the other folders under higher ancestors fold the same way. This workspace has a small tag, the card count is a small number at the row's end, and the per-row relation labels and the footnote are gone.
- **Deep sleep and the virtual DSH no longer narrate progress**: the deep sleep description stays the sentence shown before it is turned on, without phases such as "Gathering questions" or "Running unattended"; the virtual DSH card keeps its title and buttons only, without the state badge, the step bar or the test-package line, and still shows the reason when it fails to start.
- **Tests**: the panel tree and deep sleep cases updated, and a case added for the virtual DSH card showing no progress text; 456 tests and npm run check passed.

## 2.6.6 — 2026-12-01

- **特点卡片的访问权限，按会话设置**：侧边面板「特点卡片」下新增「访问权限」，展开后是本工作区所在的文件夹关系树：默认从父文件夹起显示一层，即父文件夹、同级文件夹和子文件夹；更上层文件夹和更深的子文件夹可以逐级展开。本工作区的卡片始终可读、不能关闭；勾选其他文件夹后，当前会话就会以只读方式读到那里的卡片。父文件夹默认读取嵌套在其中的子文件夹的卡片，可逐个取消；打开「父文件夹默认不访问子文件夹的特点卡片」后，每一层只负责自己这一层，子文件夹也要勾选才会读取。选择保存在会话自己的记录里，同一工作区的两个会话可以不同；子代理沿用父会话的选择。关联卡片进入上下文快照（总量上限 24,000 字符，超出时提示模型去读文件），project_cards read 也会列出它们；写入仍只落到本工作区的文件。没有工作区服务的宿主不显示这一项。
- **卡片等你时，会话列表显示「等待回答」的小点**：提问卡和其他需要你操作的卡片出现时，DSH 会话列表里该会话不再显示运行中的转圈，而是显示与 DSH 原生提问相同的提示点和「等待回答」。宿主自己的提问或审批同时出现时仍由宿主优先；卡片结算后提示点立即消失。这一提示依赖「DSH Go 也能回答」开关（默认开启）。
- **卡片偶尔弹不出来的防御**：少数用户反映卡片偶尔弹不出来，难以复现；排查出几处可能导致卡片悄悄消失的环节，逐一加了兜底。右下角弹窗遇到画不出的卡片内容时，改为显示只含标题和「去 DSH 处理」的简版提示，连简版也失败时告诉宿主「未显示」，不再悄悄消失；弹窗进程连续三次启动失败后，改为休息 60 秒再试，不再在本次运行中永久停用；一组澄清问题里，下一题的序号若恰好被同时发出的另一张卡占用，会换新序号重新发出，不再被静默丢弃；有卡片记录到达时，等待检测在第一次检查后 0.8 秒再看一次，晚一步写入的卡片也能触发提示音、弹窗、DSH Go 与等待提示点。
- **测试**：新增 9 项（关系树范围与关系、读取规则、记录校验与折叠、关联卡片的只读与长度上限、两个会话各自的选择与工具读取、面板关系树与保存、等待提示点、被占序号的下一题重新发出、晚到卡片的二次检查），并把弹窗进程的失败测试改为验证休息后重试；455 项测试与 npm run check 通过。

- **Per-conversation access to project cards**: the side panel's Project cards section gains an Access tree of the folders around this workspace. It starts one level up (the parent, the siblings and the children), and higher folders and deeper children open level by level. This workspace's own cards are always read and cannot be turned off; ticking another folder lets this conversation read its cards, read-only. A parent reads the cards of the workspaces nested inside it by default, each of which can be unticked; with "Parent folders don't read child folders' cards by default" on, each level covers only itself and a child is read only when ticked. The choice lives in the conversation's own log, so two conversations of one workspace can differ, and a subagent follows its parent's choice. Linked cards join the context snapshot (24,000 characters in all; beyond that the model is told to read the file), and project_cards read lists them; writes still go only to this workspace's file. Hosts without a workspace registry do not show the tree.
- **A waiting card shows the "waiting for an answer" dot in the session list**: while a question card or another card that needs you is open, the DSH session list shows the same dot and label as a native DSH question instead of the running spinner. A host question or approval in the same conversation still takes precedence, and the dot clears as soon as the card settles. The dot relies on the "DSH Go can answer" setting (on by default).
- **Defences for cards that occasionally fail to appear**: a few users saw a card fail to pop up now and then, which is hard to reproduce. The places where a card could vanish silently now each have a fallback. The desktop notice shows a minimal version (title and "Continue in DSH") when a card's content cannot be drawn, and tells the host when even that fails, instead of showing nothing. After three failed starts the notice process rests for 60 seconds and tries again, instead of staying off for the rest of the run. In a series of clarifying questions, a next question whose number was taken by a card posted at the same moment is posted again under a fresh number instead of being dropped. When a card record arrives, the waiting check looks again 0.8 s after its first look, so a card folded a moment late still brings the sound, the notice, DSH Go and the waiting dot.
- **Tests**: 9 regressions added (family scope and relations, the reading rule, record validation and folding, read-only linked cards and their length bound, two conversations with their own choice plus the tool read, the panel tree and saving, the waiting dot, re-posting a next question whose number was taken, the second look for a late card), and the notice-failure test now checks the retry after the rest; 455 tests and npm run check passed.

## 2.6.5 — 2026-12-01

- **项目卡片按 DSH 工作区隔离**：PROJECT-CARDS.md 以前像 AGENTS.md 一样从会话目录逐级向上找，子目录里的独立工作区会继承并使用父工作区的卡片——每轮把父工作区全部卡片注入提示词，在子工作区写入时也落到父文件（#63）。现在先按工作区注册表的会话归属确定工作区根，找不到归属时取最近的包含该目录的工作区；路径固定为工作区根下的 PROJECT-CARDS.md，不再向上搜索。没有工作区服务的旧宿主仍保留原来的向上查找。行为变化：嵌套工作区不再读取父目录的卡片，需要共享时请把文件放到工作区根。
- **回归测试**：新增 9 项（归属匹配、嵌套最长匹配、子目录归属、无服务回退、嵌套读隔离与写隔离）；446 项测试（445 通过、1 跳过）与 npm run check 通过。
- **虚拟 DSH 实测**：注册父工作区 A 与它的子目录工作区 B；B 会话读到自己的路径且看不到父卡片，写入只生成 B 的文件、父文件哈希不变；A 会话仍读到自己的卡片。

- **Project cards follow the DSH workspace**: PROJECT-CARDS.md used to be found like AGENTS.md by walking up from the conversation's folder, so a workspace nested in a parent folder inherited the parent's cards — every request injected all of them, and a write in the child landed in the parent file (#63). The file is now resolved from the workspace root that owns the session (registry membership first, then the closest enclosing workspace), and it never looks above that root. Hosts without a workspace registry keep the old search. Behaviour change: a nested workspace no longer reads its parent's cards; share them by placing the file at the workspace root.
- **Tests**: 9 regressions added (ownership, nested closest match, subfolder membership, no-registry fallback, nested read and write isolation); 446 tests (445 passed, 1 skipped) and npm run check passed.
- **Virtual DSH**: with a parent workspace A and a workspace B in its subfolder registered, the B conversation resolved its own path and saw none of the parent's cards; writing there created only B's file and left the parent's hash unchanged; A still read its own cards.

## 2.6.4 — 2026-11-30

- **裁剪一条提示音不再覆盖其他提示音**：提示音库的裁剪写回索引时，把其余每一条都替换成了被裁剪那条的旧记录，其他提示音随之从列表里消失（文件仍在磁盘上）。现在只改被裁剪的那一条。设置页目前没有调用裁剪接口，此前没有用户受影响。
- **设置里重新打开深度睡眠模式无需重启**：这个开关是即时生效的设置，宿主改动它时不会重新运行插件；以前若 DSH 启动时它是关的，之后再打开，侧边栏开关和 deep_sleep 工具会出现，但命令没有注册，一直提示「尚未就绪」直到重启。现在深度睡眠这一层总是装好，每次使用时读取设置：关闭时不能开启新的深度睡眠，已开启的对话仍可关闭。对话内的开关行为不变。
- **虚拟 DSH 的凭据清理更安全**：`removeTree` 现在先判断路径本身——单个文件直接删除（以前会因「不是目录」报错，`.credentials.yaml` 要等整个虚拟目录清理时才删掉），链接只删除链接本身，不进入它指向的真实目录。虚拟 DSH 硬停止时删除凭据也改用它，不再使用会跟随 Windows 联接点的递归删除。
- **测试**：新增 3 项（多条提示音的裁剪与重命名、设置开关即时生效、单文件与顶层链接的删除）；437 项测试与 npm run check 通过。

- **Trimming one alert sound no longer overwrites the others**: writing the trim back replaced every other row of the sound index with the trimmed sound's old row, so the other sounds vanished from the list (their files stayed on disk). Only the trimmed row changes now. The settings page does not call the trim route yet, so no user was affected.
- **Turning deep sleep mode back on in the settings needs no restart**: the setting is volatile, and the host does not re-run the plugin when it changes. If DSH started with it off, turning it on later showed the side-panel switch and the deep_sleep tool without their command, which kept answering "not ready yet" until a restart. The layer is now always installed and reads the setting on every use: while it is off no new run can start, and a conversation already on can still be turned off. The in-conversation switch behaves as before.
- **Safer credential cleanup in the virtual DSH**: `removeTree` now looks at the path itself first. A single file is deleted (it used to fail as "not a directory", so `.credentials.yaml` stayed until the whole virtual home was swept), and a link loses only the link, never the real directory behind it. A hard stop of the virtual DSH now deletes the credentials with it instead of a recursive delete that follows Windows junctions.
- **Tests**: 3 regressions added (trim and rename with several sounds, the setting read at once, deleting a single file and a top-level link); 437 tests and npm run check passed.

## 2.6.3 — 2026-11-30

- **设置页按用途分成三个模块**：顶部新增吸顶的分段栏「基础设置」「skill 管理」「卡片功能管理」，点击即时切换，也可以用方向键、Home、End 移动。基础设置放执行环境、深度睡眠开关、通知与提示音、外观和诊断；卡片功能管理放会话卡片、项目卡片、任务卡与移动端卡片；skill 管理放 skill 清单与逐项「模型可见」开关。未保存的环境改动与 skill 搜索词在切换模块时保留。
- **提问卡发出前不再显示「本次任务」**：深度睡眠模式会先整理任务卡、再一次性发问，这段时间输入框上方的任务栏一直隐藏，等提问批次真正发出后才出现，避免看起来任务已经开始。
- **确认卡「需要调整」的备注会原文传给模型**：单选卡的「其他」输入此前被整理成自定义答案后整段丢弃；现在备注原文随返回文本一起送达，没有备注时行为不变。
- **回归测试**：新增 3 项（设置页三段切换、提问批次前隐藏任务栏、备注原文转发）；434 项测试（433 通过、1 跳过）与 npm run check 通过。

- **Settings are split into three modules**: a sticky segmented bar at the top of the page switches between Basic, Skills and Cards. Basic holds the execution environment, the deep sleep switch, notifications and sounds, appearance and diagnostics; Cards holds the conversation, project, task and mobile card switches; Skills holds the skill list with its per-skill visibility switch. Arrow keys (and Home/End) move between modules, and an unsaved environment draft or skill filter survives a switch.
- **No task bar before the question batch**: deep sleep files the task card before it posts every open question in one batch; the "This task" row above the composer now stays hidden during that gap and appears once the batch exists.
- **The note under "needs changes" reaches the model**: the free-text "other" answer on the confirmation card used to be stored as a custom answer and then dropped; the note is now forwarded verbatim with the returned text, and an empty note behaves as before.
- **Tests**: 3 regressions added (module switching, the dock held before the batch, note forwarding); 434 tests (433 passed, 1 skipped) and npm run check passed.

## 2.6.2 — 2026-11-28

- **侧边栏的深度睡眠说明行只保留状态短语**：不再拼接「目标：…」「第 N 轮」「已答 x/y 张卡」。运行目标与轮次在对话里的卡片上本来就有，侧边栏因此保持简洁；随之删除三处失效的文案键。开关、阶段与运行控制不变。
- **测试**：431 项测试（430 通过、1 跳过）与 npm run check 通过；面板测试改为断言说明行只有阶段文本、目标不再出现。

- **The deep sleep row in the side panel keeps one short phrase**: it no longer appends the objective, the round or the answered-card count. Both already live in the conversation's cards, so the panel stays compact; the three now-unused locale keys are removed. The switch, the phase and the run controls are unchanged.
- **Tests**: 431 tests (430 passed, 1 skipped) and npm run check passed; the panel test now asserts the row holds only the phase and that the objective no longer appears.

## 2.6.1 — 2026-11-27

- **skill 目录不再每个 step 重复注入**：`agent/pre-step` 只带本步从 inbox 领取的新消息、不含会话历史，旧实现却从 `decision.messages` 里找上一版目录，第一步之后永远找不到，于是每一步都追加一份完整目录（#57：23 步的会话重复约 3.4 万 token）。现在从会话事件里取最后一条仍在会话表面上的目录做 baseline：首次发全量，内容不变不再发，可见性或 skill 清单变化时只发一条 update；无法读取会话日志的宿主退回进程内记忆。
- **测试假宿主改为真实语义**：每步只给本步领取的消息，决策消息写入会话表面。新增 5 项回归：6 个 step 只有 1 条目录、断点续接复用日志里的目录、无会话日志时内存兜底、空目录不发布、权限切换只发一条 update。
- **Live update 兼容**：历史扫描放在新模块 `lib/skill-catalog-history.mjs`，旧模块的导出名保持不变。
- **测试**：431 项测试（430 通过、1 跳过）与 npm run check 通过。

- **The skill catalog is no longer injected on every step**: `agent/pre-step` carries only the messages claimed for the current step and no session history, so the old lookup for a previous catalog in `decision.messages` never matched and every step appended a full copy (#57: a 23-step session repeated about 34k tokens). The baseline now comes from the session's own events: the newest catalog still on the session surface. The first step publishes the full catalog, an unchanged catalog publishes nothing, and a visibility or skill-list change publishes one update. Hosts without a readable log fall back to process memory.
- **The test host now behaves like the real one**: each step receives only its own claimed messages and every decided message lands on the session surface. Five regressions were added: one catalog across six steps, a resumed session reusing the catalog in its log, the process-memory fallback, no catalog while no skill exists, and a single update after a toggle.
- **Live-update compatibility**: the history scan lives in the new `lib/skill-catalog-history.mjs`, and existing modules keep their export names.
- **Tests**: 431 tests (430 passed, 1 skipped) and npm run check passed.

## 2.6.0 — 2026-11-27

- **长需求精简后仍能读回最后一条约束**：任务卡仍只保留前 6000 字符的摘要；`task_brief source` 新增 `offset` 分页读取原文，返回总长度、剩余字符和下一段偏移，精简后的 stub 会指出剩余内容的位置。6017 字符回归用例验证最后一行可读回。
- **Skill 部分快照不再覆盖完整缓存**：只有宿主快照 `complete` 不为 false 时才更新持久缓存；关闭会话后，设置页仍显示上一次完整清单。
- **设置页与执行器统一 Skill 调用权限**：实时清单复用 `invocation.modelInvocable` 判断，缺省视为仅用户可调用，设置页正确显示「仅用户可调用」。
- **Live update 兼容**：取全文的纯函数拆到新模块 `lib/brief-text.mjs`，旧模块的导出名保持不变。
- **测试**：427 项测试（426 通过、1 跳过）与 npm run check 通过。

- **The last constraint survives a condensed long message**: the brief still keeps the first 6,000 characters; `task_brief source` pages the original with `offset` and returns the total, the remaining characters and the next offset, while the condensed stub names where the rest is. A 6,017-character regression reads the last line back.
- **A partial skill discovery no longer replaces the complete cache**: the persistent list updates only when the host snapshot is not `complete: false`, so closing the conversation no longer makes installed skills disappear from settings.
- **Settings and the executor share one skill invocation policy**: the live list reads `invocation.modelInvocable`, treats a missing policy as user-only, and shows the "user only" label correctly.
- **Live-update compatibility**: the full-text helper moved to the new `lib/brief-text.mjs` module; existing modules keep their export names.
- **Tests**: 427 tests (426 passed, 1 skipped) and npm run check passed.

## 2.5.9 — 2026-11-26

- **深度睡眠模式自带虚拟 DSH 额度**：每次运行开始即预置 20 次，前 20 次不再弹使用审批；模型预判超过 20 次时，在初始 deep_sleep 提问批次里用 virtual_uses 申请，按估算值的 3 倍作为总次数（至少 20、最多 200），用户可在额度卡里改。运行结束清零，下一次任务重新预置 20。
- **Deep sleep starts with a virtual DSH quota**: each run is seeded with 20 uses and the first 20 no longer raise the approval card; when the model expects more, it passes virtual_uses in the initial deep_sleep batch and asks for 3x its estimate as the total (at least 20, at most 200), which the user can edit in the quota card. The run clears it on completion and the next task seeds 20 again.

## 2.5.8 — 2026-11-26

- **设置页不再横向滚动**：设置内容限制在容器宽度内，窄窗口自动收缩；skill 列表和介绍按容器作用域拆分，skill 介绍不再被强制成一行，而是在宽度内完整换行、用高度承载，不再出现左右滚动（#50 后续评论）。
- **Settings no longer scroll sideways**: the settings content is bounded by its container and shrinks in narrow windows; the skill list and descriptions are scoped per container, so a description wraps fully and takes height instead of forcing a single wide line and a horizontal scrollbar (follow-up on #50).

## 2.5.7 — 2026-11-26

- **虚拟 DSH 清理不再删除真实插件**：删除临时 home 前先断开里面所有 NTFS junction / symlink，再删空壳；真实插件目录保留，停止虚拟 DSH 不再清空本地插件源码（#55）。
- **会话投影缓存恢复**：任务卡的 waiting 字段和深睡眠状态不再写 undefined；任务卡投影版本 7→8、深睡眠投影版本 1→2，宿主读取时丢弃旧缓存并从日志重建，历史冻结的会话不再变空白或每次从 seq 0 全量回放（#51/#53）。
- **用户原文不再炸提示词**：任务卡、项目卡、子代理直聊、深睡眠目标四个 context，以及两处 section，统一关闭提示词插值；用户写的双花括号文本按原文使用，不再让整轮提示词组装抛错（#52）。
- **桌面端不再同时出现原生提问卡**：镜像提问的监听器改为按注册前后 hook 数量定位，不再比较函数身份；Cordis 把监听器包成 Proxy 时仍能抢到宿主前面，找不到时输出警告（#54）。
- **移除长会话优化**：删除「长会话优化」设置、data-dpt-lazy 属性和 content-visibility 规则；长会话性能交回宿主处理（#50）。
- **测试**：420 项测试（419 通过、1 跳过）与 npm run check 通过。

- **Junction-safe virtual DSH cleanup**: before deleting a temporary home, unlink every NTFS junction or symlink inside it and remove only the empty shell, so stopping a virtual DSH no longer deletes the real local plugin (issue #55).
- **Session projection cache recovered**: the task brief's waiting field and the deep-sleep state no longer write undefined; the brief projection version goes 7→8 and deep sleep 1→2, so the host drops old cache rows and rebuilds from the log instead of hiding the session as blank or replaying it from seq 0 every time (#51/#53).
- **User text no longer breaks prompt assembly**: the task brief, project cards, direct subagent messages and deep-sleep objective contexts, plus two sections, now opt out of prompt interpolation; literal double-brace text is used as written (#52).
- **No duplicate native question card on desktop**: the mirrored-question listener now finds its hook by the before/after hook count instead of callback identity, so it still runs before the host when Cordis wraps listeners in a Proxy, and warns when it cannot (#54).
- **Long-session optimisation removed**: the setting, data-dpt-lazy attribute and content-visibility rule are gone; long-session performance is left to the host (#50).
- **Tests**: 420 tests (419 passed, 1 skipped) and npm run check passed.

## 2.5.6 — 2026-11-26

- **Skill 管理**：设置 → 深度 PTC 新增「Skill 管理」，列出插件内置与 DSH 已装的全部 skill，每个可单独设置「模型可见」。隐藏的 skill 不进入模型目录，skill 工具按名加载会被拒绝；聊天里自己写 /skill-name 仍可显式加载。名单按 profile 保存在 $DSH_HOME/storages/deep-ptc-skills/。实现上深度 PTC 的预设行替换了官方 @deepseek-ai/dsh-tool-skill 的目录与加载器（官方行停用保留），其他模式不受影响，已加载正文不因隐藏而消失。
- **Skill management**: Settings → Deep PTC gains Skills, listing every skill from this plugin and from DSH with a per-skill model-visibility switch. A hidden skill leaves the model catalog and the skill tool refuses it by name, while a typed /skill-name still loads it explicitly. The list lives per profile under $DSH_HOME/storages/deep-ptc-skills/. Deep PTC's preset row replaces the official @deepseek-ai/dsh-tool-skill catalog and loader (the official row is disabled, not removed); other modes are unaffected, and instructions already in context are not removed by hiding.

## 2.5.5 — 2026-11-26

- **互动卡片不再有上限**：提问卡（ask_user）每张可带任意多个问题，深度睡眠的提问批次可带任意多张卡、确认卡可带任意多行摘要（此前为每张 5 题、每批 8 张、摘要 8 行）。
- **特点卡片上限大幅提高**：每张卡片最多 1000 条（原 60），单条最多 2000 字符（原 500），模型收到的快照预算 48k 字符（原 16k）；已完成任务保留 1000 条、模型读最近 100 条（原 60 / 8）。
- **任务卡上限提高、归档后不占位**：任务卡一次最多 200 条（原 40），单条最多 600 字符（原 300）；完成并归档后条目清空，归档记录进入特点卡片的「已完成任务」，不再占用任务卡的位置。
- **验收边做边清、新任务补验收**：任务卡指南改为每完成一项就核对并把对应验收条目标为完成，不再攒到整轮结束；任务卡状态行显示「Acceptance: x/y verified」和仍未验收的条目。模型提交新目标却没有验收条目时会收到缺验收的提醒；你中途提出的新任务会把目标与验收标准一起增量写进同一张卡，而不是只有第一轮设置验收。深度睡眠运行中收到新消息时也先补验收再继续。
- **Acceptance runs with the work, and new tasks bring their checks**: the guidance now verifies each acceptance item and marks it done as soon as its work finishes instead of waiting for the end of the round, and the brief state shows `Acceptance: x/y verified` with the items still open. A new goal filed without any acceptance item gets a missing-check reminder; a task added mid-way carries its acceptance criteria into the same brief, instead of the first round owning every check. Deep sleep does the same for a message that arrives during a run.
- **No cap on interactive cards**: a question card takes any number of questions and a deep-sleep batch any number of cards (previously 5 and 8).
- **Much higher project-card limits**: 1000 items per card (was 60), 2000 characters per item (was 500), a 48k-character model snapshot (was 16k), 1000 archived tasks kept with the newest 100 shown to the model (was 60 / 8).
- **A higher task-brief limit, and archiving frees the card**: 200 items (was 40) of up to 600 characters (was 300); completing a task empties the brief and files the record under Completed tasks, which no longer occupies a task-brief slot.

## 2.5.4 — 2026-11-25

- **侧边栏「深度睡眠模式」改为开关**：和「深度创造模式」用同一个开关组件与标题行布局，不再占一行文字按钮「打开/关闭」；阶段、已答卡片数、目标与轮次移到开关下方的说明行，说明文字写明它面向长程任务、不想中途逐项把关的场景。
- **A switch for Deep sleep mode in the side panel**: it now uses the same switch and label row as Deep creative mode instead of a text button, with the phase, answered cards, objective and round moved to the note under the switch and a description that names its purpose: long-running work without gating every detail.

## 2.5.3 — 2026-11-25

- **深度睡眠模式**：侧边栏新增「深度睡眠」开关，同一个对话里可以反复开关。打开后模型把还缺的问题一次性问完（多张小卡，最多 8 张、每张 5 问；全部答完后合并成一条消息送回模型），再发一张确认卡列出目标、路线、约束、验收与交付物；只有你选「满意，开始」才真正进入无人值守运行。运行由宿主的 goal 续跑驱动：一轮结束自动开下一轮，直到模型确认目标完成并结束运行；期间没问到的细节由模型自己拿主意，并用任务卡记录下来。运行中你发消息会暂停续跑，模型就新信息再次提问并确认后才继续；关掉开关即暂停，再打开继续。深度睡眠期间任务卡不再逐条要求确认（由确认卡统一授权）。旧的宿主没有 goal 服务时会明确说明无法跨回合续跑。
- 设置页新增「深度睡眠模式」开关；关闭后侧边栏开关和 deep_sleep 工具都不再出现。

- **Deep sleep mode**: a switch in the side panel, on or off any number of times in one conversation. Turning it on makes the model ask every open question in one batch of small cards (at most 8 cards, 5 questions each; the answers arrive together as one message), then post a confirmation card listing the goal, route, constraints, acceptance and deliverable. Only your "满意/开始" starts the unattended run. The host's goal rounds drive it: finishing a turn starts the next round until the model marks the goal complete through deep_sleep. Details it never asked about are its own decision, recorded in the task brief. A message from you pauses the run so the model can ask about the new information and confirm again; turning the switch off pauses it and turning it back on resumes. While the mode is on the task brief is filed without item-by-item confirmation (the confirmation card covers it). An older host without the goal service says so instead of looping.
- The settings page gains a Deep sleep mode switch; when it is off, the side-panel switch and the deep_sleep tool do not exist.

## 2.5.2 — 2026-11-24

- 提示音可调：设置里新增音量滑杆（拖动即以新音量试听）、自定义音频上传（进度条、波形选段、试听后保存）、多个提示音保存与切换；两类提示音各自选音源，内置提示音仍是默认。音频存放于 $DSH_HOME/storages/deep-ptc-sounds/，清浏览器缓存不丢；Windows 桌面弹窗由宿主播放并受音量控制。
- Sounds you can adjust: a volume slider that previews at the new level while it moves, upload of your own audio with a progress bar, a waveform clip picker and a preview before saving, several saved sounds to switch between, one source per notice, and the built-in sounds as the default. Audio lives in $DSH_HOME/storages/deep-ptc-sounds/, so clearing the browser cache never loses it; the Windows desktop notice plays it from the host with the chosen volume.
- 卡片按钮不再保持可点（#48）：任何按钮按一次后卡片立即结算并显示结果，按钮不再可交互；按钮上的 "keep" 字段仍被接受但忽略，需要再次执行时由模型重新发卡。
- Card buttons no longer stay pressable (#48): one press settles the card and shows the outcome; the "keep" field is still accepted but ignored, and the model posts a new card when the action is needed again.

## 2.5.1 — 2026-11-23

- 修复在线更新失败：打开过深度 PTC 会话时，从 2.4.4 更新到 2.5.0 会因旧模块仍在内存里而加载失败并回滚。新增的接口改放新文件，发布前会与以往版本逐一核对。更新后请重启 DSH 让新功能完整生效。
- Fixes the live update: with a Deep PTC conversation opened, updating 2.4.4 to 2.5.0 failed to load against modules still in memory and was rolled back. New interfaces now live in new files, and releases are checked against earlier versions. Restart DSH after updating for the new features to take full effect.

## 2.5.0 — 2026-11-23

- **提示音和右下角弹窗**：有卡片等你处理、任务结束时各响一声，自己停止的不响。Windows 桌面版在屏幕右下角弹出小窗，一次一道题，多张卡片用 ‹ 2/5 › 切换，可以直接回答，也可以回到 DSH。设置里可分别关闭；弹窗可选总是、DSH 在后台时或不弹出。审批和宿主提问只提醒，仍在 DSH 里处理。网页版只有声音。
- **DSH Go 能用卡片了（#43）**：等你处理的卡片同时作为 DSH Go 的原生提问出现，哪边先回答都算；指标、图表、任务卡和答案作为原生工具卡显示。
- **可以直接和子代理对话（#44）**：子代理恢复输入框，它问你的卡片由你在它的对话里回答；主代理下发的卡片仍是填好的。你对子代理说的话由它整理成内部卡片交给主代理，聊天里不显示；没来得及整理时原话先送到。
- **底栏不再抖动（#45）**：125% 等缩放下，输入区高度按设备像素对齐，正文行距改为整像素。
- **虚拟 DSH 真正可用**：模型申请若干次使用，你在卡片上调整次数。从打开到关闭算一次，其间重启和更换测试包不另计；你在侧栏打开的不占次数，也只能由你关闭；同时只存在一个。批准、启动和测试不再受 run_code 的时限打断，结果自动送达。启动后自动在右侧栏打开。测试包可以直接给插件目录。新增 `answer`（回答里面等待的提问和审批）和 `ui`（用本机 Edge 或 Chrome 读取、点击、输入、截图）。打开深度创造模式后，正在进行的对话立即可用。
- 修复虚拟 DSH：`sessions` 必报错；正常停止被记成失败；Windows 临时文件清理会删掉运行中的凭据和依赖，现在放在用户目录的 `.dsh-virtual`。
- **Sounds and a notice at the bottom right**: one sound when a card waits, one when a task ends, none when you stop it. The Windows desktop app shows a small window, one question at a time with ‹ 2/5 › to switch; answer there or in DSH. Each can be turned off; the notice can appear always, with DSH in the background, or never. Approvals and host questions are announced and answered in DSH. The web version has the sounds.
- **Cards work in DSH Go (#43)**: what waits for you also appears as a DSH Go native question, answered on either side; metrics, charts, the task brief and answers appear as native tool cards.
- **Talk to subagents directly (#44)**: their input box is back, and you answer their cards in their conversation; cards from the parent stay filled in. The subagent files what you said as an internal card for the parent, not shown in the chat; your words go first when it has not filed them yet.
- **A steady composer (#45)**: at 125 % and similar scaling the composer's height is aligned to device pixels, and reply text uses whole-pixel line spacing.
- **A virtual DSH the model can really use**: it asks for a number of uses and you adjust it on the card. One use runs from opening to closing; restarts and new builds in between are free. What you open in the side panel costs none and is yours to close; only one exists at a time. Approval, start and test turns no longer run into run_code's time limit, and results arrive by themselves. It opens in the right sidebar. A package can be the plugin's directory. New `answer` (questions and approvals that wait there) and `ui` (read, click, type and take screenshots with the machine's Edge or Chrome). Turning deep creative mode on reaches conversations already open.
- Virtual DSH fixes: `sessions` always failed; a normal stop was recorded as a failure; Windows temporary-file cleanup deleted the sign-in and packages of a running one, which now lives in `.dsh-virtual` in the user's home.

## 2.4.4 — 2026-11-23

- 任务卡审阅完最后一条即视为确认：已整理的原话在下一次请求前自动换成指向任务卡的替身，不需要再点一次「确认并精简上下文」。未归档原文逐字保留，聊天与会话记录仍是原文，`task_brief source` 可读回，「恢复原文」可撤销。审阅中途不会提前精简；以版本选择结束审阅时同样适用；本次改动之前建立的任务卡保留手动按钮。
- 虚拟 DSH 的授权改为聊天内审批卡：模型请求启动时在对话里发一张卡，提议可调整的启动次数（默认 10，最多 50），用户点「允许」后本会话获得该配额，模型在次数内自行启动、重启、安装插件和使用，不再逐次询问；次数用尽会重新发卡。侧栏启动仍可作为兜底授权；审批策略为「从不询问」时不再只报一句“用户拒绝”。
- Finishing the last review item is the confirmation: the reviewed messages move out of the model's context before the next request, with no second click on Confirm and condense. Unfiled text stays verbatim, the chat and log keep the originals, `task_brief source` reads them back and Restore original undoes it. Nothing condenses while the review is still open, a version choice that ends the review behaves the same, and cards from before this change keep the manual button.
- Virtual DSH authorization is now an approval card in the chat: the model posts it when it asks to start, proposing a start count the user can change (default 10, max 50). Allowing grants the conversation that many starts, and the model can start, restart, install plugins and use it within the count without asking again; when the count runs out it posts a new card. A side-panel start still authorizes as a fallback, and a "never" approval policy no longer produces a bare decline.

## 2.4.3 — 2026-11-22

- 卡片待决不再卡死整个回合：用户不回答卡片、改用一条消息回复时，等待立即结束，回合继续推进，卡片仍留在对话里可后补点击。待决期间只有卡片类工具（ui_card、ask_user、task_brief、project_cards）被拒绝，读文件、跑命令等无关调用不再报 “Awaiting a card decision”（#40）。
- 带选项的提问卡永远多一个「其他：填写我的想法」：选项不合适时直接写自己的答案，模型收到的就是这段文字。审批卡原本就有，现在所有提问卡都有。ui_card 的选项块在不被按钮命令引用时也带「其他」；会被 {name} 拼进命令的选项保持原样，自由文本永不进入命令。
- A pending card no longer freezes the turn: when the user writes a message instead of answering, the wait ends at once and the turn continues, with the card still answerable. Only card tools (ui_card, ask_user, task_brief, project_cards) are refused while a card waits, so unrelated calls no longer fail with “Awaiting a card decision” (#40).
- Every option question now ends with 「其他」: write your own answer and the model receives that text. Review cards already had it; now every question card does. A ui_card choice offers it too when no button command substitutes its value; where a command reads the value the options stay as listed, so free text never reaches a command.

## 2.4.2 — 2026-11-21

- 主代理用 `task_brief assign` 向直属的可继续子代理下发任务卡。两个代理可在执行中通过 `send_message` 双向沟通。子代理自行处理可逆细节，将阻塞任务的决定与建议报给主代理。
- 提问、互动卡与审批由主代理处理。子会话以只读方式展示任务和记录。旧版项目引导继续在主对话进行。

- The parent can assign scoped work to a direct continuable subagent with `task_brief assign`. Both agents can exchange updates and decisions with `send_message`.
- User questions and approval stay with the parent. Child conversations display assignments and records with a read-only composer.

## 2.4.1 — 2026-11-21

- 侧栏不再忽上忽下：子代理区块常驻，空时一行写「无」；后台任务只列出运行超过 1.5 秒的任务（实测一个会话里六成命令在 1.5 秒内结束），结束后原位停留几秒再离开，宿主提前移除的任务也一样；运行中与已结束的数量写在标题行，点击查看最近结束的任务。命令只显示第一行，时间列宽度固定，执行环境按钮按文字宽度排布。
- 新增内置 Skill `ui-visual-design`（界面视觉设计），附可运行的明暗变量与组件示例页；`frontend-design` 指向它。
- 中文 README 开头改为介绍 2.4 的任务流程。

- A steady side panel: Subagents is always present, one line while empty; background jobs list only jobs running longer than 1.5 s (60% of commands in a measured session finished sooner), finished rows stay briefly in place even when the host drops them at once, and the header carries running and finished counts that open the recently finished list. Commands show their first line, the time column keeps its width, and the environment switch sizes buttons by label.
- New built-in skill `ui-visual-design` with a runnable light/dark variables and components page; `frontend-design` points to it.
- The Chinese README opens with the 2.4 task flow.

## 2.4.0 — 2026-11-21

- 本次任务有了完整的生命周期：一次整理出的条目在同一张卡里逐条确认，确定后下一条立刻出现在原位置，也可以「其余全部按此设置」一次确认；审批结束后卡片折叠成一行摘要。确认后的任务显示在输入框上方、与计划同一位置，一行写明当前任务和验收进度，展开即是可勾选的规划；侧边面板不再显示本次任务。
- 任务完成或放弃后归档：模型核对验收后调用 `task_brief complete`，你也可以点「完成并归档」或「放弃任务」。任务记入特点卡片的「已完成任务」（T 编号，整个工作区共享，保留最近 60 条，模型只看到最近 8 条），对话里留一张可收起的回执，任务卡清空迎接下一个任务。
- 特点卡片页顶部显示本次任务和整个工作区的过往任务；所有特点卡片、提案与任务卡改用和展示卡、提问卡相同的外壳，按家族区分颜色。已处理的提案折叠成一行，可展开查看。
- 展示卡更容易并排：同一轮里连续发出、中间没有回复文字的展示卡归为一组；半宽可容纳的内容放宽到 4 个数字块、6 行、280 字。同一张卡的更新只显示最新版本。待处理的审批卡、提案和提问不再互相排队隐藏。

- The task brief has a full life cycle. One filing is reviewed item by item in a single card; the next item appears in place, and "Set all the rest as written" confirms the remainder at once. The settled review folds to one line. The confirmed task sits above the composer beside the host plan, as one line with acceptance progress that opens the checkable plan; the side panel no longer shows it.
- Finished or abandoned tasks are archived: the model calls `task_brief complete` after checking acceptance, or you press Complete and archive / Give up task. The task is recorded in the project cards as a completed task (T ids, workspace-wide, newest 60 kept, the model sees the newest 8), a foldable receipt stays in the chat, and the brief empties for the next task.
- The Project cards view starts with this conversation's task and the workspace's past tasks. Project cards, proposals and task cards share the display and question card shell, coloured by family. Settled proposals fold to one line.
- Display cards pair more often: cards posted back to back in a turn with no reply text between them share a row, and a half holds up to 4 stat tiles, 6 rows or 280 characters. A card shown again keeps only its newest version in the row. Pending reviews, proposals and questions no longer hide behind each other.

## 2.3.4 — 2026-11-21

- 任务条目与项目提案支持模型拟定的问题和多个候选版本。每个选项带有独立内容与可选说明，用户提交后只采用选中的版本，也可自填意见让模型重拟。
- Task and project reviews support model-authored questions and selectable candidate drafts. The chosen version is applied and recorded in its original conversation card.

## 2.3.3 — 2026-11-21

- 本次任务逐条询问，特点卡片逐张询问。选择「按此设置」「不设置」或最后一项「其他：填写我的想法」。自填意见退回模型重拟，修订稿另起一张提问卡确认，保留每次决定。任务与项目的多题澄清依次显示。
- Task items and project proposals are reviewed individually in the transcript. Custom input requests a revision and fresh approval. Each decision keeps its own record.

## 2.3.2 — 2026-11-21

- 展示卡、提问卡、任务卡和特点提案在产生时插入对话正文，随消息滚动。处理结果在原位置留档。任务卡的逐项操作常显，支持退回并请模型列出可能的理解。任务和项目设定有歧义时可以直接询问具体选项，接受自定义解释，再整理草案。特点提案支持修改后批准。
- Cards render inline at their original conversation event. Task and project clarification cards support concrete alternatives and custom answers. Task reviews expose per-item actions and a request for clarification. Project proposals can be edited before approval.

## 2.3.1 — 2026-11-21

- 审批卡进入主对话：任务卡和特点卡片提案在运行中一创建就停靠在输入框上方，不必打开侧边面板或特点卡片页。
- 审批完成后卡片不消失：任务卡确认后、提案批准或驳回后转为只读归档卡，留在该轮对话里，刷新和重开仍在；同轮多次确认分别保留。
- 提问、按钮选择和审批在当前工具调用结束前等待结果。中断后未处理的请求仍在主对话可操作，纯展示卡继续直接返回。
- 侧栏「本次任务」仍是信息展示，「特点卡片」页仍是汇总与编辑补充。

- Approval cards move into the main conversation: the task brief and project card proposals dock above the composer as soon as they exist, without opening the side panel or the Project cards view.
- Settled cards stay: a confirmed brief and an approved or rejected proposal become read-only archived cards in that turn, still there after a refresh or restart; successive approvals within one turn keep separate receipts.
- The Task brief section stays informational, and the Project cards view stays the summary and editing supplement.

## 2.3.0 — 2026-11-20

- 深度创造模式在侧栏有了独立分区，新增「虚拟 DSH 环境」：一键启动与当前宿主版本、插件、Skill 和设置一致的全新 DSH，不含会话、工作区和记忆，在右侧栏打开。启动进度显示在卡片里，可随时停止。登录凭据在启动时从当前 DSH 复制，停止时最先删除；临时目录在停止时清理，残留在下次启动时清除。
- 创造模式新增 `virtual_dsh` 工具：启动、重启、停止、状态、日志，增删额外插件，读写 `cordis.patch.yml`，在虚拟 DSH 中对话并读回每一轮的回复、工具调用和错误。每个对话审批一次；无论谁启动，侧栏都会实时显示。
- 内置 Skill 增至十个：新增 `windows-wsl`、`dsh-plugin-dev`、`virtual-dsh-testing`、`tool-evaluation`；`dsh-operations` 补充卡片等待规则、审批、失效工具和常见误用。Skill 卡片上的简介跟随 DSH 界面语言。图表与资料核验 Skill 先检查 Python 依赖。
- 侧栏更简洁：空分区一行显示，工具状态为「正常 · 重载」，说明改为悬停提示；虚拟 DSH 状态不再以命令行出现在对话里。

- Deep creative mode gets its own side-panel section with a Virtual DSH card: a fresh DSH with the same host version, plugins, skills and settings, without sessions, workspaces or memory, opened in the right sidebar. The card shows startup steps and can stop it any time. Credentials are copied from the launching DSH at start and deleted first at stop; its directory is removed on stop and leftovers are swept at the next start.
- New `virtual_dsh` tool in creative mode: start, restart, stop, status, logs, extra plugins, its `cordis.patch.yml`, and test conversations with replies, tool calls and errors read back. One approval per conversation; every start shows in the side panel.
- Ten built-in skills: new `windows-wsl`, `dsh-plugin-dev`, `virtual-dsh-testing` and `tool-evaluation`; `dsh-operations` adds card waiting rules, approvals, quarantined tools and common mistakes. Skill card descriptions follow the DSH display language. The figure and source skills check Python dependencies first.
- A quieter side panel: one-line empty sections, "OK · Reload" tool state, explanations as tooltips; virtual DSH status no longer shows as command rows in the chat.

## 2.2.0 — 2026-11-20

- 侧栏新增「深度创造模式」开关，开启后新建会话即可使用官方创造工具和开发资料。开发包可在独立进程、临时目录和 Web profile 中安装测试。
- 深度 PTC 新增六个按需 Skill，覆盖宿主操作、本地 Web 验证、前端实现、原始资料核验、办公交付与科学图表。后四项附有可运行的示例。科学图表可从同一组观测值生成 SVG、统计表和结果卡片。
- 对话进行中即可在输入框上方看到卡片。项目卡使用运行时上下文快照，并将省略名单计入 16,000 字符预算。修复新旧客户端重复通知模型和关闭卡片后仍被要求使用卡片工具的问题。

- Enable Deep creative mode in the side panel for new conversations. Test plugin archives in a separate DSH Web process with its own home and profile.
- Six on-demand skills cover DSH operations, local web testing, frontend implementation, primary-source research, Office delivery and scientific figures. Four include runnable examples. The figure generator produces an SVG, a statistical summary and a conversation card from the same measurements.
- Cards appear above the composer during a running turn. Project cards use a runtime snapshot with a 16,000-character budget including omitted titles. Delivery receipts handle mixed client versions, and project setup follows the active question-tool settings.

## 2.1.0 — 2026-11-19

- 新增任务卡「本次任务」：模型把用户消息整理成目标、约束、验收、背景和待确认条目，复述用户的条目附经过核对的原话引文，隐含需求标为推断；逐段覆盖检查，未归档原文原样列出。
- 确认后可精简上下文：原话在模型上下文里换成替身，原事件保留在聊天和会话记录中，可读回、可恢复。用户确认的条目模型不能改写或删除。
- 任务卡内容走运行时上下文快照，不改动系统提示；实测每次更新的未缓存输入从约 18,500 token 降到 600–2,600。
- 内容较多的消息未整理时提醒模型；收尾前核对验收项。
- 提问卡回答和按钮选择由服务端以结构化格式送达模型（卡片 id、问题 id、选项值和用户看到的文字），旧客户端回退到文字回复；卡片回答可作为任务卡引文。
- 修复 `ask_user`、`ui_card`、`project_cards` 参数在 PTC SDK 中显示为 `unknown` 的问题，新增 schema 回归测试。`ui_card` 返回值去掉展示字段。
- 设置新增「任务卡」开关，侧边面板新增「本次任务」。
- Task brief: the model files goals, constraints, acceptance criteria, context and open questions from the user's messages, with checked verbatim quotes, inferred items marked, and clause-level coverage showing unfiled text.
- Confirm and condense replaces filed messages in the model's context with stubs; originals stay in the chat and the log and can be read back or restored. Confirmed items are the user's.
- The brief travels as a runtime-context snapshot instead of the system prompt: 600–2,600 uncached tokens per update instead of about 18,500 in a live rerun.
- Reminders for unfiled substantive messages; acceptance items are checked before the final answer.
- Question-card answers and button choices reach the model in a structured form delivered by the server; older clients fall back to text; card answers can be quoted in the brief.
- Fix the `ask_user`, `ui_card` and `project_cards` parameters showing as `unknown` in the PTC SDK, with a schema regression test; `ui_card` results drop presentation fields.
- Task brief switch in settings and a Task brief section in the side panel.

## 2.0.1 — 2026-11-18

- 对话卡片按版本留在历史中，只有最新一轮可以点，旧版本只读存档，关闭的卡片收成一行。
- 新增不阻塞的 `ask_user` 提问卡片，开启对话卡片时取代官方提问工具，回答作为下一条消息送达。
- 卡片未指定 `size` 时自动并排排版。
- 特点卡片作为受保护提示词中的独立模块注入，增删改和润色立即以 steer 消息送达模型；超长时整张略去并列名。润色支持子代理或当前对话，由用户决定是否采用。
- 侧边面板加入特点卡片入口：编辑（不打扰模型）或让模型在主对话引导设置；兼容「更多会话视图」菜单。
- 新增「面板位置」设置，可把整个面板放进右侧栏，并适配 dsh-better-sidebar（#25）。
- shell 沙箱提权改为立即返回 `approval-N` 审批任务，`job_output` 查询状态，不再卡住。
- 新增受保护的进度汇报指引，开局静默即提醒。
- Cards stay in history by version (latest turn clickable, older ones archived); non-blocking `ask_user` question cards replace the official question tool; automatic side-by-side card layout.
- Project cards become modular protected prompt constraints; every change reaches the model at once; whole-card truncation; user-reviewed polishing via subagent or chat; project card entry in the side panel.
- Panel location setting with sidebar and dsh-better-sidebar support (#25); sandbox escalations become queryable approval jobs; protected progress-reporting guidance.

## 2.0.0 — 2026-11-18

- 恢复原版 1.9.9 主提示词。深度 PTC 会话主动汇报、展示实测结果并提供可交互选项。
- 面板子代理支持就地建卡、结束后重新开始。项目记住未完成的引导和暂缓决定。不同来源的提案独立保存，冲突时合并后再次审批。
- F 卡指导模型验证相关既有行为并列出实测、失败和待测结果。新增通过 DSH 账号运行的真实模型验收脚本。
- Restore the original 1.9.9 persona. Add in-panel guide conversations, workspace setup memory, source-aware proposal review and F-record regression reporting.

## 1.9.9 — 2026-11-17

- 对话卡片升级为可组合的卡片接口：页头 + 最多 6 个块 + 脚注 + 最多 4 个按钮。新增 11 种展示块（指标卡、键值行、进度条、条形图、折线图、环形图、步骤、表格、标签、段落、提示）和 2 种交互块（选项、时间/日期/数字输入）。按钮可以在宿主上执行（删除定时任务或运行命令）、把用户的选择作为下一条消息发给模型，或两者兼做；`keep` 让卡片按完后继续可用。命令中的 `{name}` 只接受时间、日期、数字和卡片声明的选项值，服务端再次校验。1.9.7/1.9.8 的 `lines` 与 `stop` 仍可读取。
- 卡片外观重做：统一的排版与配色，跟随明暗主题；图表配色经色盲安全校验且每个数值都直接印出；折线图悬停显示数值，环形图悬停联动图例；关闭按钮移到页头。修复卡片在每一轮末尾重复显示的问题，现在只在最新一轮末尾出现一次。
- 对话卡片、20 个开发场景样板和项目卡片维护各有一份按需 Skill。样板用真实解析器校验。需判断权限、进程归属或部署目标的按钮把选择交回模型。
- 卡片代码拆分为 `card-blocks.mjs`（块词汇与校验）、`cards.mjs`（卡片状态）、`card-runner.mjs`（按所选环境运行命令）、`card-skill.mjs`（skill）与 `cards-context.mjs`（宿主接线）；输入校验与存储状态解析共用同一套读取器。
- 卡片按钮通过当前会话绑定的 Harness Shell、工作目录、沙箱与审批执行。拒绝旧版卡片操作和已关闭的功能。长任务可以返回宿主后台任务 ID。
- 修复：安全模式会整体回到官方组合，Windows 上即变成 PowerShell。现在只要故障不在执行环境行，安全模式保留所选 Shell。WSL 说明补充：默认用 WSL 内的 Linux 工具，只在确实需要 Windows 时才通过互操作调用 powershell.exe。
- 新增通用 `toolOverrides`（#23）。在当前预设停用指定工具行、屏蔽继承的同名工具并声明可选替代工具。支持 Shell 与其他插件工具，旧 `disabledShellTools` 继续有效。感谢 @Hermuc 提出问题。
- 界面特效开关从侧边面板移到「设置 → 深度 PTC → 外观」。
- 新增「特点卡片」。工作区的 `PROJECT-CARDS.md` 保存用户设定 R、已实现功能 F 和用户要求 Q。DSH 系统提示词每次请求读取当前文件，历史消息中引用的内容按历史版本处理。
- 深度 PTC 会话新增「特点卡片」页，支持编辑、润色、审批、历史与回滚。提交比较编辑时的文件版本，遇到外部更新会保留草稿并提供合并，写入保留插件管理范围外的 Markdown。
- 设置 → 深度 PTC 新增「卡片」：对话卡片、特点卡片各一个开关，默认开启，即时生效。
- 对话卡片新增 `size`（full / half / third）：多张卡片排成网格，可两张并排或三张一行，窄窗口自动堆叠；skill 增加多卡片排版规范与并排样板。
- 侧边面板的执行环境、子代理、后台任务、输出文件、SSH、工具状态可拖动排序（或聚焦后按 ↑ ↓），顺序按浏览器保存。
- Conversation cards become a composable card interface: a header, up to 6 blocks, a note and up to 4 buttons. Adds 11 display blocks (stats, rows, progress, bars, line, donut, steps, table, tags, text, callout) and 2 interactive blocks (choice; time/date/number field). A button can run on the host (delete scheduled tasks or run a command), send the user's choice to the model as their next message, or both; `keep` leaves the card usable. `{name}` placeholders accept only times, dates, numbers and option values the card declared, validated again on the server. Cards from 1.9.7/1.9.8 (`lines`, `stop`) still load.
- Redesigned card look: one type and colour system following light and dark themes; a colour-vision-safe chart palette with every value printed; a line-chart hover tooltip and a donut hover linked to its legend; the close button moves to the header. Fixes cards repeating after every turn: they now draw once, after the latest turn.
- Separate on-demand skills cover the card interface, 20 validated development examples and project card maintenance. Actions requiring ownership or deployment checks hand the decision back to the model.
- Card code splits into `card-blocks.mjs` (block vocabulary and readers), `cards.mjs` (card state), `card-runner.mjs` (commands in the selected environment), `card-skill.mjs` (the skill) and `cards-context.mjs` (host wiring); tool input and stored state share one reader.
- Card buttons use the session’s bound Harness shell, working directory, sandbox and approval pipeline. The service rejects obsolete card actions and honors the feature switch. Long commands can return a managed job ID.
- Fixed: safe mode fell back to the whole official composition, which is PowerShell on Windows. It now keeps the selected shell unless the execution rows failed. The WSL instructions now prefer Linux tools inside WSL and use powershell.exe interop only for steps that need Windows.
- Add `toolOverrides` (#23) to disable a preset row, mask an inherited tool and suggest an optional replacement, for shells and other tools. Existing `disabledShellTools` settings still work. Thanks to @Hermuc for the report.
- The visual effects switch moves from the side panel to Settings → Deep PTC → Appearance.
- Project cards live in `PROJECT-CARDS.md` as user settings (R), implemented features (F) and user requirements (Q). The system prompt reads the current file on each request. Earlier quotes in chat remain historical.
- The Project cards tab supports edits, draft polishing, approvals, history and rollback. Submissions check the file version, keep drafts on conflict and preserve surrounding Markdown.
- Settings → Deep PTC gains a Cards section: one switch each for conversation cards and project cards, on by default and applied at once.
- Conversation cards gain `size` (full / half / third): several cards form a grid, two side by side or three in a row, stacking in narrow windows; the skill adds multi-card layout rules and side-by-side samples.
- The side panel's sections (environment, subagents, jobs, output files, SSH, tool state) can be reordered by dragging or with ↑ ↓ on a focused handle; the order is kept per browser.
- F 卡片用于回归检查。改新功能前读取相关已实现行为，验证受影响的既有功能。精简常驻提示词，按功能拆分卡片界面源码。预设注册失败时尝试恢复上一个可用定义。
- Use F cards as regression references for related changes. Shorten the resident persona and split card UI source by feature. Restore the last usable preset after a rejected registration.

## 1.9.8 — 2026-11-17

- 修复：更新已有卡片时写入的状态里带了一个 `undefined` 字段，宿主判定为不可序列化而拒绝写入。现在更新会清除旧结果，状态保持纯 JSON。新增严格序列化守卫测试，这类问题以后会在提交前被测试拦下。
- 1.9.7 的对话卡片能力不变：`ui_card` 工具、`deep-ptcCards` 投影、`deep-ptc-card-act` 命令与 `turnTail` 渲染。
- Fixed: updating an existing card wrote a state with an `undefined` field, which the host rejects as non-serializable. Updating now clears the previous result and keeps the state pure JSON, and a strict serializability guard in the tests catches this class of bug before release.
- The card capability from 1.9.7 is unchanged: the `ui_card` tool, the `deepPtcCards` projection, the `deep-ptc-card-act` command and the `turnTail` rendering.

## 1.9.7 — 2026-11-17

- 卡片改为插件自己的实现：会话投影保存卡片、宿主命令处理按钮、`conversation.chat.turnTail` 渲染、新增 `ui_card` 工具负责创建/更新/删除。不再依赖宿主 `actionCards` 的 `propose_action`——那个工具是“按需动态声明”的，进不了深度 PTC 的 `run_code` 工具集，卡片因此无法在 PTC 会话里出现。现在与 Skill 卡片同一套机制，在 PTC 和其它会话里都能用。
- 卡片按钮执行真实动作：删除卡片指定的定时任务、运行一条命令（30 秒超时）；执行中/成功/失败三态直接显示在卡片上。
- 移除 1.9.6 的 action-card 种类、技能与客户端 body（改用 `ui_card` 工具），并新增纯逻辑单测。
- Cards now use the plugin's own mechanism: a session projection holds them, a host command handles the button, `conversation.chat.turnTail` renders them, and a new `ui_card` tool creates, updates and removes them. The host's `actionCards` `propose_action` is no longer used: that tool is declared conditionally and never reaches Deep PTC's `run_code` tool set, so cards could not appear in PTC sessions. This is the same mechanism the skill card uses, so cards work in PTC and elsewhere.
- A card button really runs: it deletes the scheduled tasks the card names and runs one command (30s timeout); working/done/failed states render on the card itself.
- Removes 1.9.6's action-card kind, skill and client body in favour of `ui_card`, and adds unit tests for the pure card logic.

## 1.9.6 — 2026-11-17

- 新增「小卡片」：插件向宿主注册一个通用操作卡片种类（`deep-ptc-card`），模型可以在回答下方留一张静态卡片——标题、键值行、脚注——卡片上的按钮由宿主真正执行：删除指定的定时任务，或运行一条命令。卡片用宿主原生的 action-cards 界面渲染，不遮挡输入框；未注册 body 的宿主会退化成只有「暂不」的兜底卡片，不影响其他功能。
- 新增 `deep-ptc-cards` 技能，说明何时、如何放一张卡片，以及 details 的字段与限制（每轮最多一张）。
- 新增卡片 body 的客户端实现、中英文案与轻量样式；卡片种类与技能都是可选层，缺少宿主服务时只关掉卡片本身。
- New "small card" action kind (`deep-ptc-card`): the model can leave a static card under an answer — title, labelled rows, note — whose button really runs on the host: deleting the scheduled tasks it names or running one command. Cards use the host's native action-card UI and never cover the composer; a host without our body falls back to a dismiss-only card, so nothing else changes.
- New `deep-ptc-cards` skill describing when and how to place a card, its details fields and the one-card-per-turn limit.
- Adds the client card body, bilingual copy and lightweight styles. The kind and the skill are both optional layers: a missing host service disables the card alone.

## 1.9.5 — 2026-11-14

- 插件启动不再等待任何宿主服务（#18）。技能卡、工具状态和输出/SSH 记录在各自服务就绪后自行启动；晚注册的会话投影首次读取时会折叠完整日志，不丢记录。预设在后台发布，只有打开深度 PTC 会话时才会等待首次发布完成，不会拖住整个 Host 启动。感谢 @Freezecatmeow 定位问题并提交 #19。
- 界面特效不再改写宿主的配色变量、字体和全站控件过渡（#17）。特效只作用于输入框、发送键、消息气泡、回复排版和会话行，私有变量固定定义在根元素上；在深度 PTC 会话之间切换时特效不会先摘后挂，离开时延迟 150ms 关闭。减少动态效果模式只针对这些元素生效。
- README 新增贡献者名单。
- Plugin startup no longer waits for any host service (#18). The skill card, tool state and output/SSH activity start when their services are ready; a projection registered late folds the whole log on first read. The preset publishes in the background, and only opening a Deep PTC conversation waits for the first publication, so the Host boot is never held. Thanks to @Freezecatmeow for the diagnosis and #19.
- Visual effects no longer rewrite host colour tokens, fonts or transitions on every control (#17). They touch only the composer, send button, message bubbles, reply typography and session rows; private variables are defined once on the root. Moving between Deep PTC conversations keeps the effects on instead of removing and re-adding them, and leaving waits 150ms before switching off. Reduced motion applies to those elements only.
- Add a contributors section to the README.

## 1.9.4 — 2026-11-13

- 胶囊位置可选：自动 / 输入框下方 / 工具栏 / 隐藏。「自动」检测到 dsh-claude-style 时把胶囊放进输入框工具栏（`conversation.input.right`），不再单独占一行（#16，也补上 #12 的第 3 点）。隐藏后，右侧栏新建页签引导中会出现「深度 PTC」，页签内的按钮可打开面板。
- 侧边面板左边缘可拖动调整宽度，也可用方向键（Shift 加大步长）、Home/End 调整，双击恢复 280px。宽度按浏览器保存，并限制在 240–640px；停靠时对话区至少保留 540px。
- 固定在右下角的悬浮挂件（dsh-whale-widget）不再遮住面板底部按钮：面板正文按重叠高度留出空间。
- Capsule position: auto, below the composer, toolbar or hidden. Auto puts the capsule in the composer toolbar (`conversation.input.right`) beside dsh-claude-style instead of on its own row (#16; also #12 item 3). When the capsule is hidden, the Deep PTC tab appears on the sidebar's new-tab guide and opens the panel.
- The side panel's left edge resizes it by dragging, arrow keys (Shift for larger steps) or Home/End; a double click restores 280px. The width is remembered per browser and kept within 240–640px, leaving at least 540px for a docked conversation.
- A widget pinned to the bottom-right corner (dsh-whale-widget) no longer covers the panel's last controls.

## 1.9.3 — 2026-11-12

- 侧边输出文件可点击，使用 DSH 原生文件资源接口按所属会话打开；兼容折叠列表、相对路径、Windows/UNC 路径及带中文和特殊字符的文件名，预览不可用时显示提示。
- 子代理行精简为状态指示、名字与同一行最右侧的用时，移除可见状态文字、统计摘要和 token 消耗。状态仍供辅助阅读工具使用。
- Output files open through DSH's native session-scoped viewer, including folded entries, relative/Windows/UNC paths and special characters; unavailable previews show a message.
- Subagent rows show the state indicator, name and right-aligned duration. Visible state text, summaries and token usage are removed; state remains available to assistive technology.

## 1.9.2 — 2026-11-12

- 文档与简介说明 DrawAI 绘图、归藏设计技能、Agentero 论文工具、dsh-ops 执行环境及 DSH Go 连接辅助的协作方式，并标明验证范围。26 个真实工具通过隔离注册、发现、选用和宿主双语言 SDK 渲染；DrawAI 的文件编辑、SVG 导出和 revision 冲突保护通过。统一分类层将明确的并发编辑冲突归为输入状态过旧，修复连续旧 revision 拒写导致工具误隔离；保留实现缺陷、不可用和部分完成的处理。
- Document the workflows and verification limits for DrawAI diagrams, guizang-design skills, Agentero paper tools, dsh-ops execution environments and DSH Go connection assistance. Twenty-six actual tools passed isolated interface checks and both host SDK renderers. DrawAI file edits, SVG export and revision-conflict protection passed. Classify explicit optimistic-lock conflicts as stale input so repeated safe rejections cannot quarantine a working editor; retain defect, unavailability and partial-effect handling.

- 面板回到对话区侧边，保留输入框下方的胶囊，使用布局事件更新位置。旧侧栏页签显示迁移提示。
- 命令与 Skill 投影跟随宿主当前预设选择，修复空白会话先创建再选择 Deep PTC 时的模式门禁。
- 通用 SSH 增加检查命令复制，并提供按需复制的 DSH Go 连接资料。

- Restore the conversation-side panel and retain the capsule below the composer. Layout events update its position. Old sidebar tabs show a migration hint.
- Follow the host's current preset selection in command gates and the skill projection, including a blank session switched to Deep PTC after creation.
- Add a general SSH check-command copy action and optional DSH Go connection details.

## 1.9.1 — 2026-11-11

- 更新 npm 与 DSH 插件管理器中的简介：写明右侧栏面板（子代理、后台任务、输出文件、SSH 连接）以及对官方与第三方插件的兼容；README 的「五个基本问题」补充新的提问与工作纪律规则。代码与 1.9.0 相同。

- The npm and DSH plugin-manager descriptions now cover the right-sidebar panel (subagents, background jobs, output files, SSH connections) and compatibility with official and third-party plugins; the README's five basic problems include the new asking and work-discipline rules. The code is unchanged from 1.9.0.

## 1.9.0 — 2026-11-11

- 面板移入 DSH 官方入口：设置里新增独立的「深度 PTC」页（执行环境、界面特效、可复制的诊断信息）；右侧栏新增「深度 PTC」页签，也出现在右侧栏的新建页签引导中，停靠、浮动、全屏由 DSH 管理；输入框下方的小胶囊打开它，没有右侧栏的宿主在原地展开。原来悬浮的侧边卡片、挤压对话区的停靠列和右上角胶囊全部移除，右侧栏全屏时不再残留悬浮胶囊（#11），也不再遮挡消息（#12）。
- 设置左导航不再出现两个「Agent 预设」（#9、#13）：去掉对 `settings.section` 的同 id 影子注册，改为注册自己的设置页。
- 深度 PTC 会话里的官方插件（如 Computer Use）不再静默缺席（#14）：除子代理、定时任务、预设注册表和应用自身代码外，官方插件一律按角色收到基础预设 `ptc`，不再逐个读取源码判断。仅在深度 PTC 会话中生效。
- 感谢 @GYT-Lucas 在 #13、#14 中定位根因并提交修复，本版以自己的实现吸收了这两个问题。
- 新增「输出文件」：本会话写入或交付的文件，最新在前；最多三个位置，超出时折叠占一个位置。规则与 DSH 官方交付卡片一致，并包括 `run_code` 内写入的文件。
- 新增 SSH：面板列出本会话连接过的主机及结果，以及 `~/.ssh/config` 的主机别名；模型获得本机 OpenSSH 客户端位置、主机别名和非交互使用规则（`BatchMode`、超时、认证失败即停、长任务转后台）。只读取主机名称、地址、用户和端口，不读取密钥。
- 预设名称与描述改为与语言无关（`Deep PTC · PowerShell`），模式选择器和会话头部仍按 DSH 语言显示本地化文字；安全模式会写出宿主给出的原因。
- 安全模式只在预设行真正启动失败时启用；仅在等待服务的行不再触发安全模式（#5）。修改设置或上游声明后重新尝试完整预设。
- 识别 Microsoft Store 安装的 PowerShell 7：用 `lstat` 和 `readlink` 读取应用执行别名，不再把“拒绝访问”的路径一律当作存在；同一安装只列一次，标为「PowerShell 7（应用商店）」（#10）。
- 界面特效轻量化（#6）：样式直接作用于 DSH 的 `data-composer-card`、`data-message-bubble` 等稳定属性，不再逐帧计算元素样式；循环动画只改透明度或位移；光点画布只覆盖输入框附近，像素密度上限 1.5，空闲或窗口隐藏时停止；不再定时轮询当前会话。检测到 dsh-claude-style、dsh-refined-ui 等外观插件时特效默认关闭，手动打开后保留选择（#7）。
- 移除本插件添加的全部快捷键：Ctrl/⌘+K 命令面板（与 DSH「搜索会话」冲突）、`/`、Alt+↑/↓ 和 Ctrl+Alt+D。诊断信息移到设置页。
- 人设新增「遵循用户指令」和「工作纪律」：不认识的词先问用户，用户不知道时再自行查证；用户说明优先于模型的既有认识；不擅自换方案；多项请求逐项核对；不虚报验证结果。
- 预设身份兼容层在宿主 `composedPreset` 签名不符时不安装。

- The panel moves into official DSH entry points: a Deep PTC settings page (environment, visual effects, copyable diagnostics), and a Deep PTC tab in the right sidebar, also listed on its new-tab guide, which DSH docks, floats and expands like its own tabs. The capsule under the composer opens it, or opens the panel in place on a host without a right sidebar. The floating side card, the docked column that narrowed the conversation and the top-right pill are gone, so nothing floats over a fullscreen sidebar (#11) or covers messages (#12).
- The settings navigation lists Agent presets once (#9, #13): the same-id shadow entry in `settings.section` is replaced by Deep PTC's own settings page.
- Official plugins such as computer use no longer go missing in Deep PTC sessions (#14): apart from subagents, schedules, the preset registry and the application's own code, every official plugin sees the base preset `ptc` by its role, without its source being read. Only Deep PTC sessions are affected.
- Thanks to @GYT-Lucas for tracing the causes and contributing fixes in #13 and #14; this release absorbs both with its own implementation.
- Output files: files this conversation wrote or delivered, newest first, in three positions with overflow folded into one. The rule matches DSH's deliverables card and also counts files written from `run_code`.
- SSH: the panel lists hosts this conversation reached with their outcome, and the host aliases from `~/.ssh/config`. The model is told where the OpenSSH client is, which aliases exist, and the non-interactive rules (`BatchMode`, timeouts, stop on authentication failure, long work as a background job). Only names, addresses, users and ports are read, never keys.
- The preset name and description are language-neutral (`Deep PTC · PowerShell`); the mode picker and conversation header still show localized text. Safe mode publishes the host's reason.
- Safe mode starts only when a preset row actually fails; rows still waiting for a service no longer trigger it (#5). Changing settings or upstream declarations retries the full preset.
- Microsoft Store PowerShell 7 is discovered: the app execution alias is read with `lstat` and `readlink` instead of treating any access-denied path as present, and one install is listed once as "PowerShell 7 (Microsoft Store)" (#10).
- Lighter visual effects (#6): styles target DSH's stable attributes such as `data-composer-card` and `data-message-bubble` instead of measuring elements every frame; looping animations change only opacity or transforms; the spark canvas covers only the composer area at no more than 1.5 device pixels per CSS pixel and stops when idle or hidden; the active session is no longer polled. With an appearance plugin such as dsh-claude-style or dsh-refined-ui installed, effects start off, and an explicit choice is kept (#7).
- All keyboard shortcuts added by this plugin are removed: the Ctrl/Cmd+K palette (which collided with DSH's session search), `/`, Alt+Up/Down and Ctrl+Alt+D. Diagnostics move to the settings page.
- The persona adds "Follow the user's instructions" and "Work discipline": ask the user about an unfamiliar term first and research it only when they do not know; the user's statements outrank the model's prior beliefs; no silent change of approach; check off every part of a multi-part request; never report unverified results as verified.
- The preset identity layer is not installed when the host's `composedPreset` has an unexpected signature.

## 1.8.8 — 2026-11-10

- 模式选择器、会话模式标签、设置页、侧栏和命令面板随 DSH 的语言设置切换中英文。切换语言会保留当前预设选择和未保存的表单输入。
- 第三方插件通过同一套两层规则识别预设。适配优先使用 `deep-ptc`，需要兼容时默认返回 `ptc` 别名。DSH 仍实际挂载 `deep-ptc`。探测现在覆盖 `dist`，忽略注释和无关比较，并在插件升级后刷新。
- 工具隔离要求错误消息明确标注 HTTP 状态。带 `ERR_MODULE_NOT_FOUND` 或 `MODULE_NOT_FOUND` 的模块加载失败会立即隔离，工具内部缺陷累计三次才隔离。
- PowerShell 等待检测识别真正的 `Start-Job` 和 `Start-ThreadJob` 脚本块，继续检查同一条命令里的前台等待。
- `ask_user_question` 要求正数超时。若宿主提问记录为空或结构不兼容，保留官方等待。结构不兼容时记录一次诊断。
- 映射执行器抽到独立模块，并合并宿主执行器的兼容性检查。

- The mode picker, conversation preset label, settings, sidebar, and command palette follow DSH's Chinese or English language setting. Switching languages preserves the selected preset and unsaved form input.
- Third-party plugins share a two-layer preset check. It prefers `deep-ptc` and defaults to the `ptc` alias when compatibility is needed. DSH still mounts `deep-ptc`. Detection covers `dist` packages, ignores comments and unrelated comparisons, and refreshes after plugin updates.
- Tool quarantine requires an explicit HTTP status in error text. Module load failures carrying `ERR_MODULE_NOT_FOUND` or `MODULE_NOT_FOUND` quarantine immediately. Defects inside a tool still require three consecutive failures.
- PowerShell wait detection recognises actual `Start-Job` and `Start-ThreadJob` script blocks and still checks foreground waits in the same command.
- `ask_user_question` requires a positive timeout. Empty or incompatible host question records preserve the official wait, and incompatible records are logged once.
- The mapped executor now lives in a standalone module with a shared check for the host executor interface.

## 1.8.7 — 2026-11-10

- 在深度 PTC 侧栏加入界面特效开关。关闭后即时撤掉界面美化和动画，设置保存在当前客户端。使用外部主题或 UI 插件时建议关闭。
- 新增后台任务卡片。默认最多六个位置，运行中的任务优先且最多五条，已结束最多三条。折叠入口占一个位置并显示隐藏数量。
- 合并 PTC 和创造模式的 Skill 目录，修复重复注册文件系统提供器后误退安全模式的问题。
- 修复 Electron 特效层覆盖窗口拖动区的问题，区分工具重载命令不可用和执行失败，并添加中英文插件详情。
- Windows 可填写 Niubash 的 `bash.exe` 路径来使用原生 Bash。受限模式可选 PowerShell。宿主最低版本为 DSH `0.2.2-rc.1`。

- Add a visual effects switch to the Deep PTC side card. It applies immediately and remembers the choice in the current client. Keep it off when using an external theme or UI plugin.
- Show background jobs in six preview positions. Up to five active jobs take priority over up to three finished jobs. The overflow row uses one position and shows the hidden count.
- Merge PTC and creative-mode skill directories into one filesystem provider to avoid an unnecessary fallback to safe mode.
- Restore Electron window dragging with effects enabled, distinguish unavailable reload commands from execution errors, and add English and Chinese plugin details.
- Support native Windows Bash through an explicit Niubash `bash.exe` path. Use PowerShell for confined Windows work. The minimum host version is DSH `0.2.2-rc.1`.

## 1.8.6 — 2026-11-09

- 运行中的输入框泛蓝光：对话运行时输入框边框转蓝并持续呼吸发光。1.8.5 已移植这段动效，但发送后输入框处于聚焦状态，聚焦样式的 `!important` 阴影压过了动画，所以看不到；现在聚焦样式只在空闲时生效。
- 侧边卡片改为白底蓝点缀：底色与宿主一致（暗色主题跟随宿主深色），分割线与边框为浅灰色，只有选中的执行环境、按钮描边和子代理状态小方块用蓝色；文字与其他地方一样用宿主的黑色与灰色。
- 侧边卡片停靠时不再是悬浮卡片，而是从对话区右侧分出的一栏：贴住右边缘、上下通高，只留左侧分隔线；对话区让出这一栏的宽度，滚动条不会被遮住。窄屏收起的小胶囊点开后仍是悬浮卡片。
- 运行中的子代理只有行首的状态小方块闪烁蓝光，整行不发光；收起成小胶囊时也一样。系统开启“减少动态效果”时停止闪烁。
- 修复：子代理的运行状态改为同时参考会话列表里的实时状态。父会话的子代理目录只在打开官方下拉框时刷新，之前正在运行的子代理会显示为“空闲”。
- 官方声明的升级检测不再每 5 秒读一次：只在设置变更时，以及每个深度PTC对话创建或恢复、宿主确定预设之前确认一次；声明有变化时先重新派生，新对话直接用上最新预设。确认最多等 5 秒，出错或超时都照常继续。
- 预设身份兼容层的诊断改写到宿主日志，不再写入固定的本机路径（此前 1.8.0–1.8.5 的包里带有一个写死的 Windows 用户目录）。
- 工具启动自己的程序失败（`spawn … ENOENT`，无论是否带错误码）判为不可用；外部工具执行的命令不存在（command not found / not recognized）算一次普通失败，连续三次才隔离，不再当作输入错误。
- 与 refined ui 一致，子代理运行期间也算对话在运行：主代理交出这一轮后，输入框仍保持蓝光和冒泡，直到子代理结束。
- 输入框上方冒出的光点更多、稍大：频率翻倍，半径略增，样式不变。

- The composer glows blue while the conversation runs. 1.8.5 carried the animation, but the composer keeps focus after sending and the focus style's `!important` shadow beat the animation; the focus style now applies only when idle.
- The side card is white with blue accents: the host's own background (dark themes follow the host), light grey dividers and borders, and blue only on the selected environment, button outlines and the subagent status squares; text keeps the host's black and grey as elsewhere.
- Docked, the side card is no longer a floating card but a column split off the right of the conversation: flush with the edge, full height, with only a left divider. The conversation gives up that width, so its scrollbar stays visible. Opened from the narrow-window pill it is still a floating card.
- For a running subagent only the small status square flashes blue; the row itself does not glow, and the folded pill behaves the same. Reduced motion stops the flashing.
- Fix: a subagent's running state also follows the live session list. The parent's subagent catalog refreshes only when the official dropdown opens, so a running subagent used to show as idle.
- The upstream-declaration check no longer reads every 5 seconds: it runs when settings change and once before each Deep PTC conversation is created or resumed, right before the host resolves its preset; a changed declaration is re-derived first, so the new conversation gets the fresh preset. The check waits at most 5 seconds and never blocks on an error.
- The preset identity layer logs through the host logger instead of a fixed path on one machine (1.8.0–1.8.5 shipped a hard-coded Windows user directory).
- A tool that cannot start its own program (`spawn … ENOENT`, with or without the code) is unavailable; a command an external tool ran that is not installed (command not found / not recognized) is an ordinary failure, quarantined only after three in a row, instead of wrong input.
- As in dsh-refined-ui, a running subagent keeps the conversation working: after the main agent hands off its turn, the composer keeps its glow and bubbles until the subagent finishes.
- More, slightly larger sparks rise from the composer: twice as often and a little bigger, in the same style.

## 1.8.5 — 2026-11-09

- 插件实验台改为**始终开启**，移除设置开关：新建深度 PTC 会话会读取宿主创造模式并加载相对 PTC 的差量行。
- 旧 profile 中的 `pluginLab` 键仅为兼容保留，值会被忽略；创造模式读不到或进入安全模式时，会话仍只使用 PTC 工具。
- 设置页不再显示插件实验台选项；其余执行环境与工具设置不变。
- persona 删去“在 DeepSeek / 深度求索工作”的公司身份表述，改为“你拥有 unlimited token”；预算与反注水规则不变。
- 新增 Skill 上下文卡片：每轮结束只列当前仍加载、未关闭的 Skill，提供逐项滑动开关与“全部保留 / 全部关闭”；下一条消息发送时固定，关闭项在下轮前从模型上下文移除，历史仍完整保留。卡片同时识别官方 `skill` 工具与 `run_code` 内 PTC 子调用加载的 Skill。状态投影在插件根部注册并按会话 header 激活，升级后已有 Deep PTC 会话也能恢复卡片。

- Make the plugin lab **always on** and remove the settings toggle: a new Deep PTC session reads the host creative preset and appends only the rows it adds.
- Keep the legacy `pluginLab` key accepted but ignored; if the creative preset cannot be read or the preset enters safe mode, the session keeps the PTC tools only.
- No plugin-lab option is shown in settings; execution-environment and tool settings are unchanged.
- Remove the “works at DeepSeek” company identity from the persona and state “you have an unlimited token budget” instead; the budget and anti-padding rules are unchanged.
- Add the skill context card: after each turn it lists only the skills still loaded and not closed, with per-skill switches and Keep all / Close all. The choice is fixed when the next message is sent; closed skills leave the model context before the next turn while the durable history stays complete. It recognises both direct `skill` tool results and skills loaded by a PTC inner call inside `run_code`. The state is registered at the plugin root and activated by the session header, so existing Deep PTC sessions recover it after an upgrade.
- Keep every runtime feature inside the `deep-ptc` preset/session: other modes only see the plugin settings page; the client dock returns null before reading Deep PTC projections or mounting controls.
- 重做 Skill 卡片并移到对话区：挂在最新一轮末尾（官方计划卡片所在的 `conversation.chat.turnTail`），不再塞在输入框下方挤占状态栏；按宿主设计变量重绘卡片、按钮与开关，提示将被移除的数量，超过 4 个折叠。
- 并入 dsh-refined-ui 的界面精修（换肤、输入框与发送键、气泡、侧栏、Ctrl+K、追光、涟漪、磁吸、快捷键、动效、诊断），只在当前显示深度PTC会话时生效；检测到独立的 refined ui 仍在运行时不重复绘制。
- 切换 Skill 开关不再在对话里显示 `deep-ptc-skill-state` 命令回显：为该命令登记官方 `conversation.chat.commandview` 渲染器，成功时不显示，失败时原位显示错误；会话日志照常记录。
- 不并入 refined ui 的任务星图浮窗，改为对话区右侧的子代理面板：按官方子代理目录与计时数据显示状态、用时与 token，点击在官方右侧栏打开子代理对话；窄屏收成胶囊。
- Rebuild the skill card in the conversation: it sits at the end of the latest turn (`conversation.chat.turnTail`, where official plan cards appear) instead of under the composer, uses the host design tokens, counts the skills about to leave, and folds after four rows.
- Merge the dsh-refined-ui look and interactions, active only while a Deep PTC conversation is on screen; the standalone plugin is not drawn twice.
- Skill switches no longer leave a `deep-ptc-skill-state` command row in the conversation: the plugin registers an official `conversation.chat.commandview` renderer that shows nothing on success and the error on failure; the session log still records the command.
- 侧边卡片收纳执行环境切换（写同一份宿主设置，对新建会话生效）、子代理列表和“重载所有工具状态”；输入框下方不再放任何深度PTC控件。
- 修复：工具状态与重载命令原先注册在预设内部，会话闲置时客户端读不到状态、命令也不被受理，重载按钮因此一直不显示或点了无效。现改为与 Skill 卡片一样在插件根部注册，预设层复用这份状态；根部不可用时预设层退回自行注册。
- The side card holds the execution-environment switch (the same host settings, for new sessions), the subagent list and “Reload all tool states”; nothing from Deep PTC sits under the composer any more.
- Fix: the tool state and the reset command were registered inside the preset, so an idle conversation could neither read the state nor accept the command, and the reload button stayed hidden or did nothing. They are now registered at the plugin root like the skill card, and the preset layer reuses that state, falling back to its own registration when the root one is unavailable.
- Replace refined ui's floating task windows with a subagent panel beside the conversation, fed by the official subagent catalog and timing data; a row opens the official subagent chat in the right sidebar.

## 1.8.2 — 2026-11-07

- 修正 npm 元数据：描述控制在 registry 的 255 字符以内，避免被截断；仅描述变更，不改变行为。

- Keep the npm description within the registry's 255-character limit so it is not truncated. Description only; no behavior change.
## 1.8.1 — 2026-11-07

- 重写简介与 README：以“五个基本问题”为主线，再梳理“一切皆插件”的六项能力（动态预设/工具读取、创造模式、dsh-go 界面控制、多环境、外部插件工具/工作流适配、Skill 与工具读取）。
- 更新 npm 描述与 GitHub About；不承诺适配所有第三方插件，dsh-ops 为已专门测试的场景，其他插件走同一接口。
- 仅简介与文档变更，不改变运行时行为。

- Rewrite the introduction and README around the five basic problems, followed by the six “everything is a plugin” capabilities (dynamic preset/tool loading, creative mode, dsh-go screen control, multi-shell support, external tool/workflow adaptation, and leaner skill/tool loading).
- Update the npm description and GitHub About. No promise to fit every third-party plugin: dsh-ops is the specifically tested case and other plugins use the same interface.
- Documentation and description only; no runtime behavior change.

## 1.8.0 — 2026-11-07

- 会话级 preset 身份兼容，两次尝试：不限制预设名称的外部插件拿原生 `deep-ptc`（第一层，直接可用）；限制预设名称、列表里没有 `deep-ptc` 的插件拿基座 `ptc`（第二层，对包含 `ptc` 的列表必定通过）。显式支持 `deep-ptc` 的插件也拿原生。宿主内部（子代理 header、定时任务、注册表自身）保持精确 id，不影响继承与调度。
- 兼容层在插件本体内实现（`lib/preset-compat.mjs`），随插件启动安装：不需要改 DSH，也不需要给外部插件写逐插件配置。判定先看调用方插件是否限制预设名称：不限制就返回原生，限制就立即返回基座。宿主没有拒绝回调，因此两次尝试在返回前按调用方决定，不做运行时重试。
- 普通 PTC 与其他预设原样返回；官方 PTC 预设没有被替换。新增设置：`presetCompat`（默认开）、`presetFallback`（默认 `ptc`）、`presetSupport`（按包名覆盖 `native` / `base`）。
- 修复调用方识别：跳过 Cordis 服务代理插入的 `Object.apply` 帧，否则真实插件会被当成宿主、dsh-ops 门控被误关。
- 创造模式/插件实验台安全：加载只读 `agentPresets.list/readDocument`，不调用 `composedPreset`（测试保证）；实验台挂入深 PTC 会话的创造模式行若只认 `cordis`，第二层返回 `cordis`，认 `ptc` 的仍返回 `ptc`；普通创造模式会话（`cordis`）原样不变。

- Session-scoped preset identity compatibility as two attempts: an external plugin that does not limit preset names receives the native `deep-ptc` (layer 1, usable as-is); a plugin that limits preset names and does not list `deep-ptc` receives the base `ptc` (layer 2, guaranteed for an allowlist that includes `ptc`). A plugin that explicitly supports `deep-ptc` also receives the native id. Host internals (subagent child headers, scheduled session creation, the registry itself) keep the exact id, so inheritance and scheduling are unaffected.
- Implemented inside the plugin (`lib/preset-compat.mjs`) and installed at plugin startup: no DSH change and no per-plugin configuration. The decision first checks whether the calling plugin limits preset names: no limit keeps the native id; a limit falls back immediately. The host offers no rejection callback, so both attempts are decided per caller before returning, with no runtime retry.
- Normal PTC and other presets are returned unchanged; the official PTC preset is not replaced. New settings: `presetCompat` (on by default), `presetFallback` (default `ptc`), `presetSupport` (per-package `native` / `base` override).
- Caller detection now skips the `Object.apply` frame inserted by the Cordis service proxy; before this, a real plugin looked like the host and dsh-ops stayed inert.
- Creative mode and the plugin lab stay safe: loading reads `agentPresets.list/readDocument` only and never calls `composedPreset` (covered by a test). A creative row mounted into a Deep PTC session that accepts only `cordis` receives `cordis`; one that accepts `ptc` still receives `ptc`. A normal creative session (preset `cordis`) is unchanged.

## 1.7.4 — 2026-11-07

- 支持当前桌面端 DSH RC `>=0.2.2-rc.1`。只声明支持 RC，不支持 alpha。
- PowerShell、Bash、Zsh 可以选择本机已发现的可执行文件。未选择或文件消失时仍走官方自动查找。WSL 仍只选择发行版。PowerShell 写入官方执行器的 `pwshPath`；Bash 和 Zsh 只替换启动参数，沙箱与批准仍用官方执行器。
- 新增插件实验台，默认关闭。打开后按读取 PTC 的同一方式，动态读取宿主正在发布的官方创造模式，只追加相对 PTC 多出来的行，模块名以该预设原文为准。实验在内存中检查、定义并经宿主批准后运行，不写仓库、已发布预设、桌面组合或本插件源码。预设读不到时继续使用官方 PTC 工具。
- 适配 dsh-go 的屏幕控制：这类工具留在初始 SDK，失败不隔离。识别依据是工具自己的常驻标记、`dsh-go/view`、屏幕控制工具名，或提供者标记，不把 dsh-go 写成依赖，也不占用它的槽位和设置表单。其他外部工具仍是能力优先、官方兜底，普通扩展按需加载。
- 工具状态按钮在界面投影失败时留空，输入区和屏幕控制界面保持原位。

- Declare support for the installed desktop DSH release candidate, `>=0.2.2-rc.1`. Alpha builds are not supported.
- PowerShell, Bash and Zsh can use a discovered executable. An empty or missing choice keeps the official lookup. WSL still selects a distribution only. PowerShell writes the official `pwshPath`; Bash and Zsh change argv only, and sandbox plus approval stay on the official executor.
- Add plugin lab, off by default. When on, load the official creative mode the same way PTC is loaded and append only the extra rows, using the module names in that document. Lab packages stay in memory: inspect, define, then run through host approval. They do not write the repository, shipped presets, the desktop composition, or this plugin. If that preset cannot be read, official PTC tools remain.
- Adapt dsh-go screen control: those tools stay in the initial SDK and are not quarantined. Recognition uses the tool's own resident flag, `dsh-go/view`, screen-control names, or the provider mark. dsh-go is not a dependency, and its slots and settings forms stay its own. Other external tools stay capability-first, with official tools as the fallback. Ordinary extensions stay on demand.
- The tool-state control renders nothing when the composer projection fails, leaving the input row and the screen-control chrome in place.

## 1.7.3 — 2026-11-05

- 优先读取运行宿主的官方预设注册表并自动检测更新；修复官方工具误隔离、暂停误判和桌面重载按钮的依赖/返回值处理。保留后台运行与插话。

- Protect official tools from stale quarantine across guard, search, SDK, loading and reporting. Keep unattributed tools available; only positively attributed external providers can be quarantined.
- Prefer the running host’s public PTC registry and detect PTC/base declaration changes automatically without a pinned inventory. Invalidate changed module-source caches; avoid rebuilding on unrelated settings events.
- Integrate 125 pause adversarial cases, align language-aware expectations, defer oversized schemas to the full host SDK, tolerate missing optional output metadata, distinguish missing executables, and dispose partially mounted adapters before official fallback.
- Fix the composer reset action: inject the remote namespace explicitly and unwrap the gateway `{ ok, value }` response before checking the command result. Verified by clicking the actual desktop button.


- Keep every official row exactly as declared. Only the persona, shell, job and question rows differ; the `official-tools` wrapper is gone. The host's compatibility preflight, composition diagnostics and plugin inventory again see the official modules.
- Attribute tools from the installed source of the composed rows, without running it: official tools are recognised wherever they are composed, and a failed third-party tool is reported under its own plugin.
- Fail open: a failure in the quarantine, catalog, recovery-context or reachability hooks leaves tool calls and prompts as the host would have them. Previously a throwing guard failed every tool.
- If a wrapped official plugin fails with Deep PTC behaviour or rejects Deep PTC's options, run it as declared. If the preset still cannot mount, fall back to safe mode: the official composition with the Deep PTC persona. A malformed `toolPreferences` is ignored with a warning.
- Add `scripts/check-parity.mjs`: official PTC and Deep PTC on a real host composition, compared tool by tool, with third-party plugins that know nothing about Deep PTC.
- Read tool error codes from `error.info.code`, where the host reports them. Every code-based decision was silently skipped before, so one invalid-arguments call quarantined a working tool.
- Quarantine only a capability that is clearly unavailable, or that fails three times in a row with temporary or unexplained errors; a success clears the count. Wrong input, a failed build reported in a normal result, and names no plugin provides no longer quarantine anything. The persona allows correcting input and retrying temporary failures twice.
- Recognise official tools outside the PTC preset (the profile root composition, such as `lsp`, `terminal_*` and `session_*`) by reading the names their installed packages declare, without running them. Those tools stay in the SDK and are never quarantined. Shell rows kept by the environment fallback are official too.
- Run tool discovery and quarantine in a child fiber: a missing session module, service or API turns that layer off with a log line instead of rejecting the preset mount.

## 1.7.2 — 2026-11-05

- Add local tool/skill discovery and complete-schema loading with bounded pages, byte budgets and recent selections. Reuse the installed official PTC SDK renderer, reducing only its untouched generated section. Skill discovery reads metadata and invocation controls; the official loader owns skill bodies.
- Quarantine failed external tools in durable conversation state. Block subsequent calls until the user resets; no automatic probing, retries or root-cause analysis. Capture provenance/reset generation before dispatch; keep cancellation, permission decisions and normal pagination intact.
- Add a bilingual Reload all tool states button below the composer and a user-only host command. Preserve running jobs. Project failed tool/provider lists at turn completion and request concise final-task reporting.
- Identify baseline registrations from the inherited composition rather than package naming patterns; support class-style official plugins while retaining their metadata.
- Preserve the original execution, reachability, question, planning and shell policies. Add regression coverage for quarantine persistence, reset races, SDK disclosure, skill metadata and UI actions.

## 1.7.1 — 2026-11-05

- Publish the plugin-cooperation release with bilingual README introductions and package/repository descriptions: external capabilities first, multiple providers working together, and the current official PTC composition as fallback, following the “everything is a plugin” composition model. Preserve the original interruptible background-work behavior and document integration boundaries.
- Set the DSH engine and DSH peer-package minimum to `>=0.2.2-rc.1`, matching the currently installed runtime, with no upper bound. Synchronize the lockfile and install documentation.
- Clarify that official fallback capabilities still derive from the installed PTC declaration at load/rebuild time, following the 1.6.1 mechanism; snapshots remain a logged fallback. No tool-selection, reachability, execution or planning code changes.

## 1.7.0 — 2026-11-05

- Add two-layer task-level tool cooperation: search and prefer an available extension capability for the function, then use an admitted inherited official PTC capability if no enhancement fits or a provider fails. No new capability, alias, argument translation, result conversion or silent replay is registered.
- Observe final host results and publish bounded, agent-local recovery context. Preserve denials, cancellation, code-less pre-dispatch guard failures, partial effects and active background jobs; retain original tool schemas, output contracts, conditions and execution ownership. Successful calls and provider replacement clear stale failure evidence.
- Tag official capability registrations by provenance while loading their actual upstream modules/config. Keep activation options (`when`) and exact registration disposers when adapting the tool registry. Official web search/fetch remain official and retain provider-readiness gating.
- Add optional `toolCompatibility` (default true) and `toolPreferences` settings. Explicit preferences describe choices between existing tools, not a dispatch mapping. Hidden/removed fallbacks and a replaced/unloaded whole executor are not bypassed.
- Keep persona, task planning, WSL/PowerShell/Zsh/Bash selection, foreground cap, steering, managed jobs, completion wakeups and timed questions unchanged. Add offline unit coverage and an actual-host compatibility harness; run the existing reachability integration with the compatibility observer enabled.

## 1.6.1 — 2026-11-04

- Follow the official modules instead of naming them. The shell, job and question wrappers no longer import `@deepseek-ai/dsh-tool-bash`, `dsh-tool-pwsh`, `dsh-tool-jobs` or `dsh-tool-ask-user`: each derived row carries the module name and options of the official row it replaces (`upstream`, `options`), and the wrapper loads that module through the installed runtime's module graph with the official plugin's own `inject` and `Config`. A renamed or replaced official tool is followed rather than breaking the mount.
- Read the shell executors from the base deployment declaration (`@deepseek-ai/dsh-base/cordis.patch.yml`, rows `bash-sandbox` and `pwsh-sandbox`), including their official options; only the foreground cap is added. The WSL/Zsh executor extends the official bash executor class named there instead of importing `dsh-bash-local`/`dsh-bash-sandbox`.
- Fall back to the official shell rows when the chosen environment cannot be mapped: no official shell tool row, no declared executor, or an official bash executor whose API WSL/Zsh can no longer extend (probed before the preset is published). The reachability guard still applies; the preset never publishes rows that cannot mount.
- Keep `lib/base-snapshot.json` as the executor fallback beside `lib/preset.json`; `npm run sync:snapshot` regenerates both. Drop the official tool and executor packages from `peerDependencies` and add `@deepseek-ai/dsh-base`.
- `scripts/check-preset.cjs` also resolves the official modules the wrappers name. The runtime checks (`check-reachability.mjs`, `check-host.cjs`) now also run on `0.2.2-rc.1`, whose tool batches go through a selected executor and whose preset registry requires the agent registry.

## 1.6.0 — 2026-11-04

- Derive the preset from the PTC preset the installed Harness declares (`@deepseek-ai/dsh-web-app/presets/ptc.patch.yml`) instead of freezing a copy. Official rows, settings and additions are inherited; Deep PTC still replaces only its persona, execution environment, reachability guard, and the official job/question wrappers.
- Fix the failure after the DSH `0.2.2-rc.1` update: the frozen 1.5.0 snapshot still named the `@deepseek-ai/dsh-tool-subagent-control/list-agents` subpath, which `0.2.2-rc.1` removed, so the preset could not mount and existing Deep PTC sessions were reported as unusable. Sessions were never migrated or rewritten; they open again once the preset mounts.
- Keep `lib/preset.json` only as a fallback snapshot and refresh it to `0.2.2-rc.1`; `npm run sync:snapshot` regenerates it from the installed declaration.
- Declare every imported host package in `peerDependencies`, including `@deepseek-ai/dsh-web-app`: the host only routes a linked plugin's bare specifier to the installation when the name is peer-declared, so without it a `link:` install silently fell back to the snapshot. `npm run check` now fails if a peer is missing.
- Match official rows recursively (persona, shell/executor rows, job and question rows may move into a group) and accept only a declaration whose id is `ptc`. Tests cover nested groups, a non-PTC declaration, and the peer-declaration guard.
- `compatibility.json` now records the checked upstream release plus fixture hash; `scripts/check.mjs` verifies inheritance invariants and fallback/dedaration parity instead of exact-snapshot equality.
- Add derivation tests for future compositions (unknown rows, reordering, missing shell or wrapped rows) and `scripts/check-preset.cjs`, a live-runtime check that every derived row resolves through the installed module graph.

## 1.5.0 — 2026-10-31

- Enforce reachability in code. Foreground shell commands move to background jobs after `foregroundSeconds` (default 30, configurable 5–600); a larger requested timeout is capped. Commands still run; only the wait ends.
- A user message steered into the turn ends the current foreground wait within about 2 s: shell commands move to the background, `job_output` returns, and a timed question becomes pending. Waiting again with job_output while the message is unread is refused.
- Refuse foreground pauses over 5 s (`sleep`, `Start-Sleep`, `timeout /t`), `run_code` programs that wait on long or non-literal timers, `setInterval` and `Atomics.wait`, and more than 3 polls of one running job inside a program.
- Run `ask_user_question` in timed mode (120 s default, 300 s cap, `-1` refused) and fix the persona, which named a non-existent `timeoutMs` parameter.
- Wrap the official bash, pwsh, job and question tools instead of replacing them; the upstream check verifies exactly which rows are wrapped.
- Add `scripts/check-reachability.mjs`, an integration check on a real DSH runtime, and extend the Windows host check to activate the guard.

## 1.4.0 — 2026-10-31

- Restore the 1.2.0 intent in the persona while keeping 1.3.0's execution environments: the DeepSeek identity and unlimited-budget contract with anti-padding guardrails; size-based planning (internal up to five minutes, shown without approval up to twenty, approved beyond); asking about meaning instead of searching for it.
- Make waiting reachable: background jobs, non-blocking progress checks, ending the turn when idle, and handling mid-task user messages first, based on the runtime's step-boundary steering and job wakeups.
- Restore one-sentence progress before each run_code and a stated "not doing" list in plans.

## 1.3.0 — 2026-10-30

- Add bilingual settings for Automatic, WSL Bash, Windows PowerShell, native Zsh and native Bash. WSL distribution is optional. Unsupported choices are disabled according to the host platform.
- Isolate executors inside the preset. Settings apply to new sessions; existing sessions and jobs retain their revision. Global shell configuration stays independent.
- Launch WSL explicitly with separate argv entries. Reuse official process, terminal and approval implementations. Refuse confined WSL execution before spawning.
- Allow focused fact lookup before semantic questions, preserve authorization when work takes longer, and distinguish finite jobs from servers and unregistered external tasks.
- Add verification stopping conditions and collect delegated results through the actual tool's channel.
- Remove unsupported unlimited-budget and DeepSeek-employment claims. Reduce the persona from about 2,203 to 1,091 English words.
- Add upstream composition checks, platform/argv tests, revision lifecycle tests and rendered settings-form tests.
- Raise the minimum DSH version to `0.2.1-rc.5`, the runtime used for integration verification.

## 1.2.0

Previous persona-only PTC preset with semantic questions, duration-based planning, progress updates and delegation instructions.
