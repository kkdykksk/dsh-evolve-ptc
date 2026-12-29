# 插件协作与验证范围 / Plugin workflows and verification

## 3.7.0 · 2026-12-28

在 DSH 0.4.0-rc.1 和 0.3.0-rc.5 验证 Deep Group 主模型和子代理流程。OpenCode 需要本机 CLI 支持 [ACP](https://opencode.ai/docs/cli/acp/) 的会话恢复、模型与模式配置。Windows x64 已验证 1.19.6、2.6.7。OpenCode 的 Plan 受本地配置影响，严格只读咨询和辅助模型任务不会交给它。请为摘要和自动审查配置独立的 DSH 模型。详见[接入说明](docs/model-workspace.zh.md#使用-opencode-cli)。

OpenCode runs in a local workspace with its own configuration and tool permissions. Its Plan mode cannot guarantee read-only access. Select **Execute confirmed work** to authorize individual OpenCode models for delegation. The model picker and Deep Group panel are available on desktop and web.

## 3.6.0 · 2026-12-28

DSH 0.4.0-rc.1 和 0.3.0-rc.5 均已验证。Deep Group 的会话勾选独立于 DSH 全局子智能体选模设置。未自选和恢复默认的会话继续使用 DSH 原生策略。CLI 需要本地工作区和可用的原生协议，Antigravity 仅支持按确认任务执行。详见[使用指南](docs/model-workspace.zh.md)。

Deep Group grants checked CLI and API models only to the current conversation. Restoring defaults returns delegation to DSH. Choose a separate DSH model for long-session summaries.

## 3.5.0 · 2026-12-27

桌面与网页端新增官方模型菜单接入、按会话的子代理授权及工作项审核。以 DSH 0.4.0-rc.1 为主要验证环境，使用 0.3.0-rc.5 回归兼容。子代理需要宿主启用可选模型及其允许列表。项目卡依赖 DSH 工作区身份，未绑定的会话不会按目录推断规则。使用前请阅读[使用与迁移指南](docs/model-workspace.zh.md)。

Deep PTC 3.5.0 for desktop and web. The official picker can list native CLI channels. Native execution is restricted to Deep PTC. Use the DSH subagent allowlist before granting a narrower set for the current session. For long CLI conversations configure a separate DSH summarization model. Native CLI auto-review is disabled. Existing project card files remain available for migration and explicit export.

## 3.2.0 · 2026-12-26

桌面与网页使用 `dsh-deep-ptc-mode@3.2.0`。终端使用 `dsh-deep-ptc-tui@3.2.0-tui`，固定依赖 3.2.0 内核。运行要求与 3.0.9 相同，在 DSH 0.4.0-rc.1 宿主上验证。

升级后重启 DSH 并刷新页面。之前因「选后暂停」选项无法显示的问题卡，只要仍未回答，会重新出现并可以作答。

Requirements are unchanged from 3.0.9. Restart DSH and reload the page after upgrading. Unanswered cards that could not be shown before appear again.

## 3.0.9 · 2026-12-26

桌面与网页使用 `dsh-deep-ptc-mode@3.0.9`。终端使用 `dsh-deep-ptc-tui@3.0.9-tui`，固定依赖 3.0.9 内核。运行要求仍为 DSH 0.3.0-rc.1 起的 RC 版本和 Node.js `^24.22.3 || >=26.13.1`。

本版在 DSH 0.4.0-rc.1 宿主上验证。0.4.0 将工作区目录移到环境记录中，插件改为读取环境的主目录，并保留对 0.3.x 目录字段的读取。第三方工具的精简说明改由宿主自身的工具注册表生成。0.3.x 宿主未在本版重新实测。

升级后请重启 DSH。仅刷新页面时，旧版模块可能仍在内存中，按需加载要到重启后才生效。

Restart DSH after upgrading. This release was verified on DSH 0.4.0-rc.1. DSH 0.3.x remains in the supported range but was not retested on a live host for this release.

## 3.0.2 · 2026-12-25

桌面与网页使用 `dsh-deep-ptc-mode@3.0.2`。终端使用 `dsh-deep-ptc-tui@3.0.2-tui`，固定依赖 3.0.2 内核。运行要求仍为 DSH 0.3.0-rc.1 起的 RC 版本和 Node.js `^24.22.3 || >=26.13.1`。

升级后重启 DSH 并重新打开原会话，以便按新规则重建缓存。保留来源 ID 的普通分叉在未设置 `origin` 且 `delegationDepth` 明确为 0 时按主会话处理。仅记录来源 ID、缺少委派深度和来源类型的旧日志沿用原有限制。显式标记的子 Agent、侧栏会话和回退会话仍按各自类型处理。

Restart DSH and reopen the affected session after upgrading. The new skill retention switch is available in desktop and web settings. It leaves task confirmation unchanged.

## 3.0.1 · 2026-12-23

桌面与网页使用 `dsh-deep-ptc-mode@3.0.1`。终端使用 `dsh-deep-ptc-tui@3.0.1-tui`，它固定依赖 3.0.1 内核。支持 DSH 0.3.0-rc.1 起的 RC 版本，Node.js 要求为 `^24.22.3 || >=26.13.1`。本次使用 0.3.0-rc.5 验证。

升级后请重启对应的 DSH 宿主。Deep Group 查找的是宿主所在机器上的程序。可填写可执行文件或安装目录，查找范围包括该目录和它的 `bin` 子目录。自动探测成功仅表示找到了程序，登录与模型权限由各客户端管理。

Restart the host after upgrading. Deep Group checks for CLI programs on the host machine. Discovery does not verify account access. See the [test report](TEST_REPORT.md) for coverage.

## 2.9.5 · 2026-12-14

延续 2.9.2 的 DSH 与 Node.js 要求。桌面和网页安装主包，终端安装固定依赖主包的 2.9.5-tui。升级前已配对的外部客户端需要先读取一次团队状态，才能被视为在线。建议更新外部客户端使用的成员技能及 MCP 接入文件。

独立配对客户端的本地工具执行由客户端自身负责。分享项目卡片前请核对成员权限。实际额度取决于宿主登录状态和客户端事件支持。详情见[团队说明](docs/deep-group-team.zh.md)。

Existing paired clients should read the board to establish presence before assignment. The desktop and web apps provide the leadership and rating controls. Independent clients control their own local execution.

## 2.9.2 · 2026-12-13

- 延续 2.9.1 的运行要求。终端包 `2.9.2-tui` 精确依赖主包 `2.9.2`。升级后建议在新会话中验证子代理工具声明。
- 新发卡统一用 `ui_card.actions`。历史卡片继续解析单按钮和旧按钮字段。任务工具新增可选字段 `requiresHostShutdown`，由模型报告对当前宿主的关闭或重启依赖。此功能只约束任务卡流程，不监控系统进程。
- The task card now accepts a model-reported dependency on shutting down its own host. Historical card records remain readable. Runtime requirements are unchanged.

## 2.9.1 · 2026-12-12

- 主包与终端包均要求 DSH 0.3.0-rc.1 起的 RC 版本以及 Node.js `^24.22.3 || >=26.13.1`。终端包精确依赖同版主包。桌面与网页 profile 安装主包，dsh-TUI profile 只安装终端包。
- 从 2.9.0 升级时保留原会话记录。卡片投影更新到 9，睡眠投影更新到 5。宿主按日志重建当前状态。旧卡片保留历史展示，聊天插话不授权，旧版休眠授权不能跨任务版本沿用。
- 桌面与网页通过 `conversation.session.panel.section` 注册分区。仅在当前会话有官方 App Cast 画面且支持挂载时使用预览区，保留浮窗入口。实际投屏取决于宿主、权限和应用支持。旧面板仍可作为备用入口。
- 动态展示块 `explorer` 在 Web 客户端提供本地交互。DSH Go 使用静态内容。终端版保留原生对话框与任务控制。升级后建议重新打开界面，确保前端和内核使用同一版本。
- The RC and Node requirements carry over from 2.9.0. Upgrading rebuilds the card and deep sleep projections from existing logs. Reload the client after upgrading. Native screen capture depends on the desktop host. The Web explorer and the terminal UI have different capabilities.

## 2.9.0 · 团队进度

- 宿主：沿用 2.9.0 的 RC 范围。冷会话通过 `sessionController.resolveAgent` 恢复，不运行模型回合。RC 的工作树服务会移动调用方会话，因此团队进度只绑定已有检出目录，不自行创建工作树。
- 接入：桥接只监听回环地址；外部客户端需要能加载 stdio MCP 服务或执行本机命令。Claude Code、Codex 等真实商业客户端未在本轮实测，演练使用真实进程与协议、脚本化决策。
- Git：只读调用（`GIT_OPTIONAL_LOCKS=0`，不 fetch）。测过 Git 2.55 / Windows / 中文路径；远程执行主机上的工作区不支持绑定成员工作树，进度共享不受影响。
- 新增契约：投影 `deepPtcTeam`、上下文 `deep-ptc:team-state`、`deep_group` 工具描述变化、路由 `/deep-ptc/group/team`、运行时桥 `teamRuntime`。

## 2.9.0 · 2026-12-12

- 仅支持 DSH 0.3.0-rc.1 起的 RC 通道。安装时用 engines.dsh 限定下界，加载主包时复核宿主版本后缀。安装成功不能代表通道合规。旧版样本用于派生回归。
- 以 2.8.9 为升级来源，保留 task、deepPtcTask、taskSystem、旧任务书和卡片事件。RC 通过 session-store 写入，任务和卡片投影采用新版本重新折叠历史。旧会话中的未标记选项不会仅凭标题触发自动暂停。
- 主预设通过 PtcToolRegistry.bindings 读取程序内工具。每个步骤沿用宿主固定的工具集合。新控制命令按会话、修订号和来源字段校验；宿主命令接口未提供可验证的客户端身份，受信任的其他插件仍可调用命令。
- Timeline 与会话续跑由宿主管理，不主动启用。任务树与验收独立。深睡恢复不会授予新权限。外部 CLI 已发出的操作需单独核实。测试范围见 TEST_REPORT.md。

## 2.8.9 · 2026-12-12

追加消息要求本机 Codex app-server 支持 turn/steer。请求绑定当前回合 ID。旧版拒收时保留输入内容，不自动开启新回合。DSH 与 Node.js 版本要求沿用 2.8.8。

## 2.8.8 · 2026-12-12

- 当前回退预设与宿主验证基准为 DSH `0.2.2-rc.5`。主包保留 `0.2.2-rc.1` 的最低版本声明。两个版本的官方预设样本都参与派生测试，实际宿主组合验证使用 rc.5。
- rc.5 提供 Office 工具，并为子代理控制工具设置 `interrupt: false`。运行中优先使用宿主声明，无法读取时才使用内置快照。
- 主包与 TUI 的 Node 要求均为 `>=24`。TUI 依赖主包，本次将其原先单独声明的 Node 22.19 支持范围与主包对齐。
- Deep Group 的工具仅向 Deep PTC 主会话开放。普通 PTC 保留原来的提问方式。Deep PTC 的 `ask_user` 承担卡片提问，`skill` 支持检查历史结果。
- 保留原会话事件类型、配置键和 CLI 入口。新版在设置中显示当前 CLI 支持的模型和权限。检测到无匹配权限时暂停发送，可在更新配置后刷新选项。

## 2.8.2 · 2026-12-09

### 不适配的插件

- **改变上下文顺序的插件**（例如 billion-context、其他会重排、替换或删减上下文的压缩插件）：不适配。Deep PTC 的提示词、任务卡和卡片状态只在末尾追加变化，只在压缩后的第一次请求里重排；别的插件改动顺序会让模型读到过期或重复的状态。Deep PTC 不抵抗压缩：压缩生成什么上下文，就在它后面追加需要保留的部分（硬性提示词和最新任务卡）。只读取、展示上下文的插件（例如 dsh-context）不受影响，支持。
- **dsh-claude-style**：不适配。早期版本为它做的胶囊位置处理还在，但不再维护，也不保证显示正确。

### 测过的插件

在隔离的 DSH 0.2.2-rc.5 实例里（独立 DSH_HOME 与 HOME，不碰本机 DSH），把下面 13 个插件和 Deep PTC 2.8.2 装进同一个 profile，用脚本模型跑完整流程：

| 类别 | 插件与版本 |
| --- | --- |
| 手机与远程 | dsh-mobile-plugin 0.5.175 |
| 上下文辅助 | dsh-context 0.91.1 |
| 作图 | @tt-a1i/archify-dsh 1.2.0、@next-ai-drawio/dsh 0.1.1、dsh-image-gen 0.12.7 |
| 办公文档 | dsh-univer-office 0.6.3、dsh-ppt 1.2.1、dsh-mineru 0.1.21 |
| 金融 | @hithink-tech/dsh-finance 0.1.3 |
| 搜索与浏览器 | dsh-free-search 1.0.2、dsh-union-search 0.41.3、@liustack/modsearch 5.10.17、@wxg-prc-cpg/browser-skill-dsh-plugin 0.6.0 |

结果：

- 启动日志没有错误；程序里能调用的 72 个工具没有重名，Deep PTC 自己的 task、ui_card、ask_user、answer_subagent、project_cards 都在。
- 任务流程走通：提问并建任务卡 → 确认卡在网页上等你、这一轮停住 → 点「确认任务卡」后放行 → 交工验收 → 归档。
- 子代理流程走通：主代理用 task assign 派任务 → 子代理的内部问题卡送到主代理 → 主代理用 answer_subagent 作答 → 子代理继续并完成 → 主代理收到结果。
- 网页界面：桌面宽度和 375 像素手机宽度下，等待中的任务卡、两个按钮、输入框上方的等待栏、已确认卡都不变形、不错位。
- 装完插件后第一次启动时，dsh-mobile-plugin 在后台自我更新（0.5.172 → 0.5.175）。那次启动里有一个会话的程序找不到 `tools.task`；重启后没有再出现，没能复现。如果遇到「tools.task is not a function」，重启 DSH 即可。

没测：各插件自己的功能（没有实际作图、开文档、查行情、搜索或开浏览器）；dsh-mobile-plugin 的手机 App 没有连真机，只看了网页的手机宽度；@hithink-tech/dsh-finance 依赖的 CLI 安装脚本按 pnpm 默认没有运行；dsh-tui 没在真终端里跑，TUI 版由 10 项单元测试和 manifest 检查覆盖。

### 没测过的插件

Deep PTC 不改其他插件的工具注册和执行方式。只提供工具的插件（作图、办公、金融、搜索、浏览器、数据库、MCP 连接器等）一般不会有问题。会改预设、提示词或上下文顺序的插件，以及重做整个界面的插件，可能和 Deep PTC 冲突，请先在新会话里试用。

### English

**Not supported.** Plugins that reorder, replace or trim the context (for example billion-context and other compaction plugins that rearrange it) are not supported: Deep PTC changes its prompts, task card and card state only by appending, and rearranges them only in the first request after a compaction. Deep PTC does not resist compaction; whatever context a compaction produces, it appends what must stay (the fixed prompts and the latest task card) after it. Plugins that only read or show the context, such as dsh-context, are supported. dsh-claude-style is not supported either: the capsule placement made for it earlier remains but is no longer maintained.

**Tested.** On an isolated DSH 0.2.2-rc.5 (own DSH_HOME and HOME), the 13 plugins in the table above shared one profile with Deep PTC 2.8.2 under a scripted model. The boot log had no errors; the 72 tools reachable from a program had no name clashes and included every Deep PTC tool. The task flow (questions, task card, a confirmation card that holds the turn, release on confirm, verified completion, archive) and the subagent flow (assign, the child's internal question reaching the parent, answer_subagent, the child finishing) both passed. The web cards and waiting dock kept their shape at desktop width and at 375 px. On the first boot after installing, dsh-mobile-plugin updated itself (0.5.172 → 0.5.175) and one session's program could not find `tools.task`; it did not recur after a restart. If you see "tools.task is not a function", restart DSH.

Not tested: each plugin's own features, the dsh-mobile-plugin phone app (only the web layout at phone width), the finance CLI's install script (pnpm skipped it), and dsh-tui in a real terminal (the TUI package is covered by 10 unit tests and the manifest check).

**Untested plugins.** Deep PTC does not change how other plugins register or run their tools, so tool-only plugins (drawing, office, finance, search, browser, databases, MCP connectors) are generally fine. Plugins that change presets, prompts or context order, or redraw the whole interface, may conflict; try them in a new conversation first.

## 1.9.5 – 1.9.9

Deep PTC **1.9.9** 的卡片、宿主执行和预设兼容回归见 [测试报告](TEST_REPORT.md)。下方界面插件和第三方工具协作结果保留当时的验证版本。

For the **1.9.9** card, host execution and preset checks, see the [test report](TEST_REPORT.md). The UI plugin and third-party tool results below retain their original tested versions.

Deep PTC **1.9.5** · 核对日期：2026-11-13（界面插件）；插件协作部分核对于 2026-11-12。接口验证使用 DSH Desktop 0.2.2-rc.2 的校验器与 SDK 渲染器、内嵌 Node 24.21.0。

## 可以配合完成哪些工作

插件需要安装在 Deep PTC 所在的同一运行配置中，并完成各自要求的账号、CLI 或服务设置。下表按实际工作流说明配合方式和已有证据。

| 插件及核对版本 | 在 Deep PTC 任务中的作用 | 验证范围 |
| --- | --- | --- |
| [DrawAI](https://github.com/fourzkw/dsh-drawai) 0.4.6 | 读取和修改画布，在讨论、编码或整理需求时制作流程图与架构图，再导出 SVG 交付 | 实际注册 19 个工具和 2 条内嵌技能；读图→改图→回读、SVG 导出通过。连续旧 revision 拒写后工具仍可用，新 revision 写入通过。浏览器画面、PNG、语音及视频渲染未做端到端验证 |
| [归藏设计](https://github.com/op7418/dsh-guizang-design) 0.1.4 | 按需读取页面、PPT、图文卡片、文案润色与语气技能，并使用作品库和语气工具，把任务内容整理为设计交付物 | 实际注册 2 个工具；5 条技能可列出并读取全文。工具经过 Deep PTC 发现、选用及宿主 SDK 渲染。技能中的脚本、浏览器缩略图和设计生成未做端到端验证 |
| [Agentero](https://github.com/poco-ai/agentero-dsh-plugin) 0.1.8 | 在论文阅读和研究任务中选用论文列表、导入、笔记读取/搜索和 arXiv 发现工具 | host 的实际注册函数提供 5 个工具；参数校验、发现、选用及宿主 SDK 渲染通过。需配置 Agentero CLI 与论文库；未联网导入论文、翻译或执行外部 CLI |
| dsh-ops：实际包验证 0.5.0，源码研究 0.5.4 | 让依赖官方预设 ID 的执行环境在 Deep PTC 会话中识别为 PTC；Niubash 可作为 Windows 原生 Bash 后端 | 既有真实包预设识别路径及 Windows Niubash 命令验证通过，见 [1.9.0 记录](CHANGELOG.md#190--2026-11-11)。本轮未重做其全部业务验证 |
| DSH Go / dsh-go | 保持屏幕控制工具初始可用，配合 Deep PTC 的任务处理；需要 SSH 时可复制主机、端口、用户等连接资料 | 屏幕工具保留规则和资料复制有自动化覆盖。手机连接、认证和隧道由 DSH Go 管理；未连接真实手机或 SSH 主机 |
| [dsh-context](https://github.com/bowenliang123/dsh-context) 0.83.1 | 按当前 Agent 的服务读取 Skill 信息，便于检查 Deep PTC 会话的上下文 | 已核对 `agentPresets.serviceFor(agent, 'skills')` 读取路径。属于源码接口核对，图表和 Token 统计未做实机验证 |

“隔离接口验证”使用已发布包的真实注册函数、工具代码和宿主参数/SDK 实现，其余服务上下文为模拟。它证明所列调用路径可用，不代表插件的全部业务功能已验收。

## DrawAI 的调用方式

选择 Deep PTC 后，DrawAI 仍注册自己的工具和技能。Deep PTC 通过现有通用目录接入，保留完整工具定义。

1. 发现所需画布/视频能力，再选用工具。`diagram_apply` 定义较大时，通过现有完整 SDK 披露机制接入，不截断参数。
2. 修改前调用 `diagram_read`，将返回的 `revision` 交给 `diagram_apply.expectRevision`。DrawAI 的并发保护继续拒绝过旧版本，Deep PTC 将明确的 revision/ETag 冲突归为输入状态过旧，允许重读，不累计工具故障。
3. 交付矢量图时可调用 `diagram_export`，无需打开浏览器画布。该 SVG 是宿主侧的近似重绘，视觉验收仍需浏览器画布。
4. 视频和其他异步任务由 DrawAI 自己的状态工具管理。其任务 ID 不转换成 Harness job ID，也不保证出现在 Deep PTC 后台任务卡片中。
5. `pending`、`not-open`、`timeout` 等正常返回状态不等同于工具实现故障。缺少附件/图像服务的隔离环境返回 `look.status="unsupported"`，读图和改图仍正常。

## SSH 与 DSH Go

SSH 辅助也服务于日常远程命令、文件传输和端口转发。面板可以复制非交互 SSH 检查命令；模型沿用认证失败即停、长任务转后台、隧道显式绑定回环地址的规则。

DSH Go 的连接资料是额外便利：按远端系统选择托管启动或连接已有服务，使用实际服务端口，并在客户端配置认证。复制资料不会发起连接，也不会收集或修改密钥。

## 界面与轻量化

外观重叠时，可关闭 Deep PTC 额外界面特效，必要时收起对话侧边面板。关闭特效不修改其他插件的工具注册与执行方式。

### 界面插件（关闭特效后）

不为其他界面插件单独适配主题。目标是：关闭 Deep PTC 界面特效后，Deep PTC 的胶囊、侧边面板和按钮不变形、不错位。特效关闭时，`body[data-dpt-ui]` 不挂载，所有特效规则和指针、键盘监听都不生效。保留的只有 `.dpt-*` 命名空间内的胶囊、侧边面板（`position:fixed; z-index:20`）和 Skill 卡片。

2026-11-13 按 GitHub `dsh-plugin` 话题的 star 数，选取主要功能为网页界面的前 10 个插件，对 npm/GitHub 发布包做静态核对（未安装、未执行）：

| 插件 | 核对版本 | 关闭特效后的情况 |
| --- | --- | --- |
| 第三方 DeepSeek 鲸鱼挂件 | 0.4.2 | 鲸鱼固定在窗口右下角。侧边面板按重叠高度留出底部空间，避免挂件遮住按钮。 |
| dsh-wallpaper-engine | 1.4.2 | 只改背景与玻璃效果，不改 Deep PTC 控件；面板沿用宿主背景变量 |
| dsh-pet | 0.4.8 | 独立 Electron 窗口，不进入网页 DOM |
| DSH-better-sidebar | 0.32.1 | 底部工作台压缩对话列高度；面板按对话区实际尺寸测量，会跟随 |
| dsh-context | 0.84.1 | 使用右侧栏页签与 `conversation.input.overlay`，与 Deep PTC 控件无重叠 |
| dsh-deep-whale（皮肤管理器） | 0.1.9 | 通过宿主变量换肤；面板使用同一组变量 |
| dsh-genui | 0.16.0 | 在回复内渲染组件，并使用 `conversation.input.dock`（输入框上方） |
| dsh-startup-screen | 1.3.0 | 启动遮罩层级 2147483000，高于面板，仅在启动时出现 |
| dsh-ads | 0.1.4 | 弹窗层级高于面板，属该插件的设计 |
| dsh-synapse | 0.5.7 | 画布工作区层级 100/200，高于面板 |
| dsh-claude-style（议题 #16） | 0.21.0 | 输入框收成一行后，胶囊会单独占一行。**已处理**：胶囊移入工具栏槽位 `conversation.input.right`，见下 |

胶囊位置在「设置 → 深度 PTC → 外观」中调整：

- **自动**（默认）：检测到 dsh-claude-style 时放进工具栏，否则放在输入框下方。
- **输入框下方** / **工具栏** / **隐藏**：手动指定。

选择「隐藏」时，右侧栏的新建页签引导会列出「深度 PTC」页签，可从页签里的按钮打开面板。dsh-cost-meter 同样占用 `composer.dock`，两者各占一行，不会重叠。

本版没有为这些插件增加运行时依赖、轮询、固定常驻工具清单或每款插件专属提示词。只有用户选择 Deep PTC 的会话使用其适配逻辑；第三方自身的权限、沙箱和运行条件仍生效。

## 验证与来源

- npm 固定版本发布包经过 SHA-512 校验，仅在忽略目录中解包；第三方安装脚本未执行，也未安装到用户日常 profile。
- DrawAI、归藏设计和 Agentero host 合计 26 个真实工具通过宿主 JSON Schema 校验、Deep PTC 发现/选用及 TypeScript / Python SDK 渲染；7 条技能全文读取通过。
- 在临时工作区复现并发编辑问题：修复前，三次旧 revision 拒写会误隔离 `diagram_apply`；修复后同样三次拒写保持文件不变，工具仍可调用，新 revision 写入通过。临时文件在验证后清理。
- 新增两项错误分类回归。完整 199 项自动化测试通过；缺模块、实现缺陷及明确部分完成仍保持原分类。
- 归藏设计、context 和 Agentero 的推荐来源可追溯到官方 11 月 8 日文章：[原文](https://x.com/DeepSeekHarness/status/2119431663642153128)、[保留原作者与编号的正文镜像](https://threadnavigator.com/thread/2119431663642153128/)。原文在核对时返回 403，正文通过镜像读取。DrawAI 是 fourzkw 的社区项目。本表不代表官方对 Deep PTC 的认证。

## English

Deep PTC 1.9.5 can use DrawAI for diagram editing and SVG delivery, guizang-design for design/writing skills and library tools, and Agentero for paper/note tools. dsh-ops supplies compatible execution environments, DSH Go can combine screen tools with SSH connection assistance, and dsh-context can inspect skills through the current Agent's service.

Twenty-six published DrawAI 0.4.6, guizang-design 0.1.4 and Agentero host 0.1.8 tool definitions passed isolated registration, host 0.2.2-rc.2 schema validation, Deep PTC discovery/selection and both host SDK renderers. Seven skill contents were readable. DrawAI read/edit/readback, SVG export and repeated stale-revision rejection followed by a fresh-revision write passed. The generic conflict-classification fix preserves unavailable-provider, defect and partial-effect handling. All 199 automated tests pass.

With the Deep PTC visual effects off, the ten most-starred web UI plugins on the `dsh-plugin` topic (checked statically on 2026-11-13) leave the capsule, side panel and buttons intact. Two cases are handled: the bottom-right whale widget no longer covers the panel's last controls, and with dsh-claude-style the capsule joins the composer toolbar (`conversation.input.right`) instead of taking its own row (#16). The capsule position (auto, below the composer, toolbar, hidden) is a viewer setting. When the capsule is hidden, the Deep PTC sidebar tab provides the way back to the panel.

The table distinguishes those checks from prior dsh-ops evidence, automated DSH Go rules and source-only context inspection. Browser visuals, design generation, external paper CLI workflows, real phone/SSH connections, PNG and video rendering were not validated end to end. Plugins retain their own setup and authorization requirements. No runtime dependencies, polling or vendor-specific resident tool lists were added.
