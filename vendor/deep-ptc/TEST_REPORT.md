# Deep PTC 测试报告 / Test report

## 3.7.0 · 2026-12-28

Windows x64，Node.js 24.24.0。普通版 812 项通过，0 项失败，1 项 Windows WPF 弹窗测试未启用。包含在普通 Windows 环境复测的 19 项虚拟 DSH 测试，沙箱内无法创建其中两项所需的目录联接。终端版 15 项通过。

- 在隔离目录运行官方 OpenCode CLI 1.19.6 和 2.6.7，使用本机模拟模型服务验证两轮文字对话、模型切换、原生会话恢复、两轮均调用团队 MCP 工具、停止第三轮。未使用付费推理服务。
- 在 DSH 0.4.0-rc.1 与 0.3.0-rc.5 中使用离线模型验证主模型切换、拒绝严格只读委派、确认任务后启动 Build 子代理、交付与复核。Chrome 在隔离的 DSH Web 0.4 环境中验证模型菜单、授权、任务确认、验收和打开子会话。
- 自动化测试覆盖 Windows、macOS 和 Linux 路径规则、模型与模式失效、审批中断和凭据隔离。仅 Windows 实测 CLI 二进制。

## 3.6.0 · 2026-12-28

Windows x64，Node.js 24.24.0。普通版 789 项通过，0 项失败，1 项 Windows WPF 弹窗测试未启用。终端版 15 项通过。

- 真实 DSH 0.4.0-rc.1 和 0.3.0-rc.5 分别在全局选模关闭和全局列表仅含无关模型时完成受管子代理派发。CLI 和 API 回复均由离线测试程序提供。
- Chrome 在隔离的 DSH 0.4 Web 环境中同时勾选 API 和 CLI，验证任务确认、派发、交付、验收、打开子会话、恢复默认与 375 像素宽布局。
- #118 的回归测试覆盖 Windows npm 安装路径、隐藏启动参数、跳过多余的 MSIX 查询、缓存与手动刷新。本机三种 CLI 均返回了模型目录。未在报告者的 Windows Terminal 环境目测复验。
- #119 的回归测试覆盖聊天、重发确认卡、应用调整、等待问题卡作答、拒绝提前恢复、用户恢复后继续一轮。未调用真实付费推理。

## 3.5.0 · 2026-12-27

Windows x64，Node.js 24.24.0。普通版 784 项通过，0 项失败，1 项 Windows WPF 弹窗测试未启用。终端版 15 项通过。客户端构建、热更新、接口快照、10 种环境组合及终端清单检查通过。

- DSH 0.4.0-rc.1 与 0.3.0-rc.5 均在独立环境验证模型注册、切换和续聊、官方子会话、项目引导、提案审批、工具按需加载、强制回退及压缩后状态恢复。0.4 额外验证目录重新排序、移除旧主目录和可选会话搜索、时间线、自动恢复的组合。
- Chrome 中使用临时 DSH Web 配置及模拟模型，完成 Markdown 预览、导入和导出校验，从官方输入框选择模型、授权交接、确认任务、派发子代理、报告进度、交付证据、审核、结案和打开原生子会话。另验证原有高级协作的审批、恢复和窄屏界面。
- 本机 CLI 仅做不提交模型提示的能力检查。隔离配置下 Codex 与 Claude Code 可以列举模型，Antigravity 未返回可用模型。使用模拟进程检查协议、取消、拒绝、隔离和失败路径。未进行真实计费请求或原生桌面窗口操作。

## 3.2.0 · 2026-12-26

Windows x64 · Node.js 24.24.0 · DSH 0.4.0-rc.1。普通版 751 项通过，0 项失败，跳过 1 项需单独启用的 Windows WPF 弹窗测试。终端版 15 项通过。客户端构建一致性、热更新兼容、接口快照、10 种环境配置和终端清单检查通过。

- #117 先用 React 测试在旧客户端上复现 `t is not a function`。修复后，单选与多选问题卡在对话区和等待栏都能显示暂停标记，选择后可以提交，后面的卡片正常显示。
- 另用缺少选项的损坏卡片验证：该卡片隐藏，后续卡片不受影响。
- 真实 0.4.0-rc.1 宿主的 11 个场景、Web 宿主、终端命令、团队演练 21 项和真实 Chrome 中的 Deep Group 界面通过。
- 未重新实测 0.3.x 宿主。未使用真实模型对话，未操作原生桌面窗口。

## 3.0.9 · 2026-12-26

Windows x64 · Node.js 24.24.0 · DSH 0.4.0-rc.1。普通版 749 项通过，0 项失败，跳过 1 项需单独启用的 Windows WPF 弹窗测试。终端版 15 项通过。客户端构建一致性、热更新兼容、接口快照、10 种环境配置和终端清单检查通过。

- 先在 0.4.0-rc.1 宿主上用 3.0.2 复现两处问题：工作区目录全部读不到，项目卡写入子文件夹；第三方工具说明未精简。新增 7 项回归测试，换回旧逻辑时 6 项失败，修复后全部通过。另加入 0.4.0-rc.1 官方预设与基础声明样本。
- 真实 0.4.0-rc.1 宿主的 11 个场景通过。在含大型第三方工具的测试场景中，工具说明由 231052 字符降到 43934 字符。Web 宿主在子文件夹中创建会话，验证项目卡位于工作区根目录、工具按需披露、暂停、恢复和深睡状态。
- 团队演练 21 项通过，Deep Group 界面在真实 Chrome 中通过，成员决策由脚本模拟。终端配置加载后六条命令均已注册并能调用。
- 未重新实测 0.3.x 宿主，仅由单元测试和既有预设样本覆盖。未使用真实模型对话，未操作原生桌面窗口和完整交互式终端。

## 3.0.2 · 2026-12-25

Windows x64 · Node.js 24.24.0。普通版 741 项通过，0 项失败，跳过 1 项需单独启用的 Windows WPF 弹窗测试。终端版 15 项通过。客户端构建一致性、热更新兼容、接口快照、10 种环境配置和终端清单检查通过。

- #114 使用含来源 ID 的会话头验证普通分叉的任务卡状态、项目卡设定与提案、Deep Group 主会话识别和子 Agent 汇报边界。覆盖显式来源、正委派深度与旧记录。未连接真实 QQBot。
- #115 在 React 测试中切换中英文和开关，核对默认值和配置写入。模拟上下文压缩事件，验证自动保留时跳过卡片与等待、恢复已加载技能且不生成用户确认回执。任务卡仍按原流程确认。
- 本次自动化测试未使用真实模型，也未操作原生桌面窗口。

## 3.0.1 · 2026-12-23

Windows x64 · Node.js 24.24.0 · DSH 0.3.0-rc.5。普通版 736 项通过，0 项失败，跳过 1 项需要单独启用的 Windows WPF 弹窗测试。终端版 15 项通过。项目检查、终端清单和 10 种预设环境配置验证通过。

- 使用 `--input-type=module --eval` 模拟桌面宿主的引导方式。3.0.0 复现 #113，检测线程在搜索前报错。修复后通过 PATH 和指定目录均找到实际安装的 Codex、Claude Code 和 Antigravity。RC5 独立 Web 宿主通过接口验证带空格和中文的测试路径。macOS、Linux 路径采用模拟文件系统。
- 对照 RC4 与 RC5 的 PowerShell 调用，验证 RC5 执行时允许省略内层描述，且命令转后台后可取回结果。RC5 Web 宿主覆盖预设隔离、技能、暂停、恢复和深睡状态。团队演练 21 项通过，成员决策由脚本模拟。
- RC4 与 RC5 基础宿主加载终端配置后，六条命令均已注册并能调用。另测命令服务延迟就绪、卸载、重新注册及禁用。未运行完整交互式终端、原生桌面窗口或付费模型对话。

## 3.0.0

Windows · Node.js 24.22.3 · 虚拟 DSH 0.3.0-rc.4 Web · Codex CLI 0.179.0。普通版自动测试 730 项通过，0 项失败，1 项需真实 Windows WPF 弹窗的可选测试跳过。终端版 14 项通过，清单检查通过。

- 虚拟 DSH 加载真实插件、会话存储和工具管线。待开始、请求取消但未确认、保留、运行和暂停期间均拒绝关闭深睡。确认取消或验收完成后可关闭。旧版关闭记录重放后可手动重开并从原卡开始。
- 使用真实 Codex app-server、MCP 服务和团队桥接，本机模拟端点按固定顺序发出工具请求。只读讨论可创建待确认卡。未确认时创建分工、使用过期任务版本提案均被拒。通过 Codex 每轮记录核对讨论、继续已确认任务、回到讨论三轮的权限切换。
- 独立 Web 宿主演练通过团队计划授权、交接、复核、暂停、重启与撤销。成员决策由脚本模拟。MCP 界面状态另由 React 测试覆盖，未使用在线模型账户。

## 2.9.9 · 2026-12-17

Windows · Node.js 24.22.3 · DSH 0.3.0-rc.3。使用真实 Web 宿主、会话存储和认证桥接，成员决策由脚本与离线模型模拟。覆盖四成员轮换带队、聊天授权卡、拒绝后重新提案、额度恢复、暂停和重启。未使用商业模型账户，未测量实际账单变化。

## 2.9.8 · 2026-12-16

Windows x64 与 WSL Ubuntu，Node.js 24.22.3、npm 11.19.1。主包 669 项：Windows 669/669 全部通过（设置 `DPT_POPUP_SMOKE=1`，含真实 WPF 弹窗回归）；WSL 667 通过、2 项按平台/开关跳过、0 失败。终端版 14/14，`npm run check`（win32）、`npm run check:tui` 通过。仍以 DSH 0.3.0-rc.2 宿主源码核对了桌面主文档与通知接口；未把候选包安装到活动 profile。

- **桌面通知与打开会话**：回归覆盖当前 DSH 桌面真实 origin 形状（`dsh-app://app` + 主框架 `dshDesktop.fileActions.save` 能力）、旧 localhost 页面、仅有 `protocolVersion` 的子框架标记、远程页面和 `notifyHost=client`。只有可信桌面主文档订阅 SSE 并调用一次 `openSession`；打开事件只发布会话 id，不再调用二次启动；显示通知携带宿主 pid，弹窗聚焦只取一个目标窗口并按最小化/隐藏状态做一次恢复或显示。
- **多题弹窗**：在 Windows PowerShell 5.1 用真实 WPF 窗口和 UIAutomation 驱动隔离假数据：1/2 选 A → 「下一题」到 2/2 且进程存活 → 「上一题」回 1/2 仍选 A → 「下一题」选 C → 提交。收到一次 `submit`，两题值分别为 a、c，stderr 为空。运行时曾出现 `Animate` 未定义错误，回归同时检查函数定义并真实走动画路径。
- **卡片草稿**：新增慢投影回归：提交成功但账本投影尚为 open 时卡片与等待栏输入保持禁用，已发送值不作为草稿回填；离开当前锚点/卸载后看到已结算版本，会清理该会话所有版本的草稿，重新打开旧修订输入为空。原有跨会话隔离、失败保留可重试、修订不串草稿测试继续通过。

真实 Windows 弹窗自动回归命令：`DPT_POPUP_SMOKE=1 node --test test/popup-pages.test.mjs`（未设置时在无 PowerShell 环境跳过）。未在活动 DSH 窗口上点击真实待答通知来验收候选包；桌面窗口闪动的视觉效果仍以发布后在真实桌面点击为最终检查。

## 2.9.7 · 2026-12-15

Windows x64，Node.js 24.22.3。主包 663 项、终端版 14 项测试全部通过。客户端构建、热更新兼容性、契约快照和终端清单检查通过。

针对 #105，测试把任务卡命令实际生成的回执送回会话，不再补发聊天消息。覆盖整卡和逐项意见、连续修订、单字意见、旧回执回放、引文拒绝后阻止重发、缺失项和错误条目序号。模型调用由测试脚本模拟，未使用付费模型。

## 2.9.6 · 2026-12-14

在 Windows 与 DSH 0.3.0-rc.2 隔离 Web 宿主中用 Chrome 比较两个版本。2.9.5 切换对话后输入为空，修复后聊天区与等待栏均恢复最后一次编辑。回归用例还覆盖同名卡片的跨会话隔离、新修订、失败重试、任务意见和项目编辑冲突。未使用真实付费模型。未在桌面 WebView2 中单独验证。

## 2.9.5 · 2026-12-14

Windows x64，Node.js 24.22.3，隔离的 DSH 0.3.0-rc.1。

- 主包 655 项、终端 14 项、团队演练 21 项通过。覆盖任命版本、唤醒状态、同伴求助的单次授权、临时卡过期、子代理报告归属、任务版本和暂停约束。
- 隔离演练使用真实宿主、会话记录、本机桥接、独立客户端进程和临时 Git 仓库。成员决策由脚本模拟。重启后核对会话序号、暂停状态和未读消息。
- 用 React 组件输出和 Chrome 检查 375 与 1180 像素宽度下的评级、额度和求助审批区域。未用真实付费模型执行任务，也未查询真实账户余额。额度换算使用模拟数据。

The tests use a real isolated host with scripted participants. Live model quality and commercial account balances are outside the test scope.

## 2.9.2 · 2026-12-13

发布检查使用 Windows、Node.js 24.22.3、npm 11.16.0 与隔离的 DSH 0.3.0-rc.1。另在 Node.js 24.18.0 上做过开发阶段的回归检查。

- 子代理测试对照了省略权限、当前权限、更窄权限、未知权限与实际提权。使用 RC 的工具注册器和执行前检查核对了参数及拒绝路径。没有连接反馈者的 GPT 服务或 ADB 设备。
- 任务卡回归覆盖首次拒绝、执行中发现风险、原始确认请求、修改意见、重新确认和深度睡眠终止。使用模拟模型输入验证，未评估真实模型识别风险的准确率。
- #97 在 Chrome 无头浏览器中检查输入框增高、变窄、移动、恢复与重新挂载。动画帧后画布对齐，红字警告颜色符合预期。未在 Windows 桌面 WebView2 中人工验收。
- #98 检查新声明只提供 `actions`，旧卡片仍可解析。主包测试 647 项，终端测试 14 项。Windows 目录链接测试需要允许创建测试链接。

## 2.9.1 · 2026-12-12

在 Windows x64 上使用隔离的 Node.js 24.22.3、npm 11.16.0 与 DSH 0.3.0-rc.1。所有计数均来自实际运行。

| 检查 | 结果 |
| --- | --- |
| 主包与终端版 | 主包 640/640，终端 14/14，均无跳过。构建一致性、热更新导出、契约、上游预设和 TUI 清单检查通过。 |
| 卡片与任务 | 覆盖未建草稿时的执行拦截、聊天插话、同题重发、旧通知与并发操作、暂停和恢复、取消回执、验收证据、睡眠授权换版失效。 |
| 上下文与宿主 | 六次 AgentLoop 请求保留前缀，压缩后重建当前模块并验证回放。RC Web 默认、Timeline、自动续跑及两者同时启用四种配置均通过。 |
| 界面 | 开发期间在隔离 RC Web 中验证官方侧栏、虚拟 DSH 入口、特点卡片范围、任务取消、动态展示卡与宽窄布局。点击标签、筛选和移动滑块未生成待答请求。卡内为示例数据。 |
| 技能 | 核对 20 个内置技能的注册。覆盖功能依赖和手动隐藏，验证新增的两份可选技能按需加载。六秒镜头示例检查了 144 帧相机参数，未渲染视频。 |
| 团队协作 | 17/17 步通过。使用真实 RC 宿主、独立进程、临时 Git 仓库和脚本化成员决策。未调用商业模型。 |

**验证边界**　尚未实测桌面原生 Computer Use 视频流、真实模型发卡频率、跨机器协作、商业 CLI 全链路，以及 macOS 和 Linux 真机。取消任务不会回滚文件，也不保证已启动的外部进程退出。

**English** — Windows x64 with Node.js 24.22.3 and DSH 0.3.0-rc.1. All 640 core tests, 14 TUI tests, four RC Web configurations and 17 scripted team checks passed. Browser checks used isolated sessions with sample data. Native desktop capture, real-model behavior, commercial CLI sessions, cross-machine workflows, macOS and Linux remain unverified.

## 2.9.0 · 2026-12-12

Windows x64，隔离 Node 24.22.3，npm 版 DSH 0.3.0-rc.1，Git 2.55。普通版 v2.8.9 为共同基线。下表为发布提交的复跑结果；团队进度先在独立开发分支完成验证，再合入发布分支后整体复跑。

| 项目 | 结果与边界 |
| --- | --- |
| 主包 | 624 项通过，0 跳过（含 #93 与 RC 迁移、Deep Group 桥接身份修复、团队进度与 Git 交接）。check、热更新导出、契约与提示词快照通过。 |
| 终端 | TUI 14 项通过，manifest 结构检查通过。未运行真实交互终端。 |
| 预设与契约 | 10 组平台配置派生。检查构建产物、热更新导入、声明与提示词快照。旧配置仅作回归样本。 |
| RC 上下文 | 真实 Agent Loop 配合脚本模型。6 次请求、一次真实压缩、重新构造会话并回放。保持已发送前缀，压缩后只保留一份最新任务和项目状态。卡片等待期间通知未触发模型，用户消息优先。 |
| RC Web | 隔离临时 profile 分别测试默认、仅 Timeline、仅会话续跑、二者同时启用。对比 Deep PTC 与普通 PTC，新建会话后通过只读观察钩子检查首步工具与 SDK。测试用扩展首步隐藏、按需加载后可见。程序绑定流水线能读项目卡 Skill，目录有全部 14 项。Deep Group 只在 Deep PTC 对照会话出现。 |
| #93 | 旧版在等待答复后连续注入 3 次 continue，带暂停效果的选项在相同 3 个窗口内为 0 次。普通选项正常继续。真实 RC 命令验证暂停、旧 rev 被拒、仍保持暂停、正确 rev 恢复；暂停期间提交验收结论被拦。历史自由文本仍依赖模型按意图调用 pause。 |
| 界面 | Playwright 无头 Chromium 在隔离 RC Web 打开有暂停记录的测试会话。1360 和 375 像素视口各有一个完整恢复按钮，窄屏点击只发出一次控制请求，投影更新后恢复按钮消失。测试会话无已确认版本，验证没有 vnull。 |
| 跨系统协作 | 用模拟成员验证目录与主机变更、暂停、过期事件、投递回执。新增启动中暂停的回归测试，自动发送从 1 次降至 0 次，未产生已接收回执。 |
| 桥接身份 | 先写 7 个失败用例（在 086a3a5 上 7/7 失败），修复后通过：桥接凭据可冒充其他成员与会话、成员代用户回复审批卡、快照 cwd 与 CLI 实际目录不一致。 |
| 端到端演练 | `scripts/check-team-e2e.mjs`：真实 DSH Host、按包文件清单安装的插件、浏览器路由、两个独立客户端进程、一个只读 MCP 观察者进程、真实临时 Git 仓库与工作树、Host 重启。成员决策为脚本，不运行模型或商业 CLI。在发布工作树 17 步全部通过：配对、无 Git 进度、问答与回执、暂停中只记录、离线补齐、交付冻结与未提交提示、v1 退回与过期通过被拒、v2 验收、只读试合并、样本仓库内合并后按祖先确认、无 Git 调研任务、撤销与重新配对、重启后历史/暂停/未读请求保留。会话中模型回合记录 0 条。 |
| Git | 真实临时仓库（中文路径）：分支前移不改交付、未提交改动计数、其他仓库拒绝、对象缺失、基点错误、同文件不同区段/同区段/重命名/删除/二进制试合并、Git 不可用与非仓库目录、工作树被删除后不回退到主目录。试合并前后仓库、索引与工作树不变。 |
| Git 面板 | 隔离 RC Web 的团队进度页中点击：授权第二个仓库（双击只记录一次）、为尚未加入的 Codex 绑定现有工作树、解除绑定、对已合入的交付试合并并检查合入状态，结果更新到最新目标提交。点击前后样本仓库与两个工作树的 HEAD、状态、引用、索引和工作树列表不变。外部成员视图不含绝对路径。375 像素下控件无横向溢出。 |
| 外部成员 Skill | `skills/deep-group-member` 的读取、上报、请求（含 `interface_change` 的编号差异与版本）、交付与复核示例与服务端校验一致。真实外部 CLI 加载该 Skill 未测。 |
| Skill 示例 | Office 示例三行数据含退款、中文和通配符。回读 Excel 与 Word，均为 9.20。科学绘图与资料定位的测试记录见本次协作交接。 |

### 复跑

使用上述 Node 和独立安装的 DSH，把 PTC_RUNTIME_MODULES 指向该安装的 node_modules。Web 检查需要其父目录可写，在临时 profile 的插件副本加入观测代码，退出时删除该测试目录。

```sh
npm run check
npm test
npm run test:tui
npm run check:tui
node scripts/check-context-host.cjs
node scripts/check-rc-web.mjs
node scripts/check-rc-web.mjs --timeline
node scripts/check-rc-web.mjs --resume
node scripts/check-rc-web.mjs --timeline --resume
npm run check:team-e2e
```

未验证真实模型或外部 CLI 委派、真实 Claude Code / Codex / Antigravity 作为团队外部成员接入（成员决策为脚本）、跨机器提交传递、远程执行主机上的成员工作树、TUI 中的团队进度、生产账号、真实崩溃后跨进程续跑、真实多机 SSH、桌面专属功能、手机 App、macOS 与 Linux 真机。开关组合检查证明共存及关键接口可用，未覆盖可选插件的全部行为。

## 2.8.9 · 2026-12-12

Windows、Node.js 24.18.0。主包 560 项测试、TUI 10 项测试、主包构建与契约检查、TUI 清单校验均通过。新增覆盖 Codex 回合 ID 匹配、拒收与草稿恢复、输入法选字和启动期间停止。

## 2.8.8 · 2026-12-12

验证环境为 Windows、Node 24.18.0、桌面及 npm 版 DSH 0.2.2-rc.5。

| 项目 | 结果 |
| --- | --- |
| 主包回归 | 558 项通过，零跳过 |
| TUI | 通过 10 项本地源码测试及清单结构检查 |
| 预设派生 | rc.1 与 rc.5 样本各通过 10 种平台配置，桌面及 CLI 的 rc.5 声明一致 |
| 宿主集成 | 普通与创意模式、技能目录、工具覆盖、第三方工具按需加载、热更新和降级检查通过 |
| 上下文 | 测试适配器记录 6 次请求，验证压缩、回放和用户消息优先顺序 |
| 构建与打包 | 客户端生成一致性、热更新导出、契约通过。npm 模拟打包包含全部 172 个 lib 下的 MJS 文件 |

回归用例覆盖同一卡片并发回答、延迟返回的状态、停止期间 CLI 尚未启动、无响应的 Codex 握手、会话释放、通知正文与队列、权限冲突、项目版本冲突和技能配置损坏。模拟 8 次会话切换并卸载后，8 条推送连接均已关闭。

实机目录探测读到 Codex 9 个模型、Antigravity 8 个模型。在隔离的 DSH rc.5 Web 实例安装 2.8.8 候选包，运行 scripts/smoke-deep-group.mjs，通过 CLI 列表、创建 Deep PTC 会话、唤醒 Codex、经 MCP 调用 deep_group_read_state、返回四个成员标识和休眠。未运行可选的审批写入步骤，未实测 Claude，也未进行桌面视觉验收。平台参数测试不能代替 macOS 和 Linux 真机测试。

## 2.8.7 · 2026-12-11

- **单元测试**：Windows（Node 24）主包 534 项全部通过（0 跳过，新增 7 项，在 `test/deep-group-turns.test.mjs`）：重启残留的"运行中"显示为空闲且不挡停止/发送；并发发送第二条被拒；发送路由对忙碌成员返回 409；探测在 worker 中运行（假 worker 的成功、报错、超时）且 `listClis` 不等待、`loadClis` 等待；Codex 批准请求与答复按 app-server 协议映射（命令、文件、权限、旧版两种）；越出沙箱的命令等待卡片、批准后 Codex 收到 accept；拒绝回 decline、停止回 cancel、重启后的旧卡片标为已失效。另改了 3 项既有测试：MCP 批准改为所有服务放行；两项路由容错测试改为等待异步的 CLI 列表路由，并加上 `loadClis` 报错的降级。
- **检查**：`npm run check` 通过（记录 2.8.7 热更新导出与契约快照）；`npm run check:tui` 通过；TUI 测试 10 项在临时副本（以 junction 解析主包）中全部通过。
- **虚拟 DSH 实测**（隔离的 rc.5 Web 实例，不触碰本机 DSH；Codex 为 MSIX 桌面版 `codex.exe`）：
  - 新增的 `npm run smoke:group <地址> --approval` 在两个构建上各跑一次均为 PASS：CLI 列表、唤醒、经 MCP 调用 `deep_group_read_state`、Codex 请求在工作区外写文件 → 权限卡片 → 批准 → 文件写成、休眠。
  - 网页界面：权限请求卡片显示命令、原因和三个按钮，头部计入待批准数；点"拒绝"后 Codex 收到 decline 并回复 DECLINED，文件未写出。
  - 并发：连发两条，第一条 202、第二条 409 "Codex is already running a turn"。
  - 重启：Codex 执行 90 秒命令期间停掉 DSH（无残留 Codex/MCP 进程），换装新构建后重启：界面显示空闲，直接发送成功，Codex 接上原线程并复述上一轮回复。
- **未做 / 边界**：Claude 与 Antigravity 未实测（批准卡片只接了 Codex；另两个 CLI 的运行方式没变）；"本会话允许同类请求"只在单元测试里验证了映射，未实跑；未在本机 DSH 桌面版上安装验证（等发布后由用户更新）。

- **Unit tests**: all 534 main tests passed on Windows (Node 24, 0 skipped, 7 new, in `test/deep-group-turns.test.mjs`): a "running" left by a restart shows idle and blocks neither Stop nor send; a second concurrent send is refused; the send route answers 409 for a busy member; detection runs in a worker (a fake worker's success, error and timeout) and `listClis` never waits while `loadClis` does; Codex approval requests and answers map to the app-server protocol (command, file, permissions, both legacy requests); an out-of-sandbox command waits on a card and Codex gets accept once approved; reject answers decline, Stop answers cancel, and an old card after a restart is marked expired. 3 existing tests changed: MCP approval now allows every server, and the two route fault-isolation tests await the async CLI list route and cover a failing `loadClis`.
- **Checks**: `npm run check` passed (2.8.7 live-update exports and contract snapshots recorded); `npm run check:tui` passed; the 10 TUI tests passed in a scratch copy with the main package junctioned in.
- **Virtual-DSH live run** (an isolated rc.5 web instance, the local DSH untouched; Codex is the MSIX desktop `codex.exe`):
  - The new `npm run smoke:group <URL> --approval` passed on both builds: CLI list, wake, `deep_group_read_state` over MCP, Codex asking to write a file outside its workspace → permission card → approved → file written, sleep.
  - Web view: the permission card showed the command, the reason and three buttons, and the header counted it; after Reject, Codex got decline and replied DECLINED, and no file was written.
  - Concurrency: two sends in a row answered 202 and then 409 "Codex is already running a turn".
  - Restart: DSH was stopped while Codex ran a 90-second command (no Codex/MCP process left behind), the new build installed and DSH restarted: the view showed idle, a send went straight through, and Codex resumed its thread and recalled its earlier reply.
- **Not done / boundaries**: Claude and Antigravity were not real-run (approval cards are wired for Codex only; the other two CLIs run as before); "Allow similar requests this session" is verified as a mapping in unit tests only, not live; not installed on the local DSH desktop app (the user updates after release).

## 2.8.6 · 2026-12-11

- **单元测试**：Windows（Node 24）主包 527 项全部通过（0 跳过，新增 6 项，均先确认在 2.8.5 代码上失败）：
  - `test/layer.test.mjs`（1 项）：`startLayer` 只把清理函数交给宿主，对象、字符串等返回值被丢弃。
  - `test/deep-group-codex.test.mjs`（5 项）：Deep Group 核心层 `apply` 不返回对象且 manager 保持绑定；Electron 宿主才给 MCP 传 `ELECTRON_RUN_AS_NODE`；只批准 `deep_group` 的 MCP 工具请求；Codex runner 回应批准请求并按工具名记录 MCP 调用；宿主记录函数同步返回时 Codex 回合正常完成。
- **检查**：`npm run check` 通过（记录 2.8.6 热更新导出与契约快照）；`npm run check:tui` 通过；TUI 测试 10 项在临时副本（以 junction 解析主包）中全部通过（仓库内 `npm run test:tui` 的 runtime 测试仍因包名自引用无法解析而失败，与 2.8.5 相同的既有环境问题）。
- **虚拟 DSH 实测**：隔离的 rc.5 Web 实例（独立 DSH_HOME / HOME，不触碰本机 DSH）由真实宿主加载插件；先复现 2.8.5 的 `clis: []`（核心层 apply 后被卸载），修复后：探测到 Codex（MSIX 桌面版 `codex.exe`）、Claude、Antigravity；在深度 PTC 会话中唤醒 Codex，第一轮经 MCP 调用 `deep_group_read_state` 返回四个成员，第二轮在同一线程里经 `deep_group_send_card` 给 DSH 发出提醒卡并复述上一轮内容。另以 DeepSeek Harness.exe（`ELECTRON_RUN_AS_NODE`）运行 runner + 真实桥：修复前 Codex 回复 NO-MCP、桥零调用，修复后桥收到 `readState`。
- **未做 / 边界**：Claude 与 Antigravity 未实测（本次只改 Codex 路径与公共层）；未在本机 DSH 桌面版上安装验证（等发布后由用户更新）。

- **Unit tests**: all 527 main tests passed on Windows (Node 24, 0 skipped, 6 new, each first confirmed to fail on the 2.8.5 code): 1 in `test/layer.test.mjs` (`startLayer` hands the host only a dispose function and drops objects, strings and other results) and 5 in `test/deep-group-codex.test.mjs` (the Deep Group core layer's apply resolves to nothing and keeps the manager bound; `ELECTRON_RUN_AS_NODE` is passed to MCP only on an Electron host; only `deep_group` MCP tool requests are approved; the Codex runner answers the approval and records MCP calls by tool name; a Codex turn completes when the host record writer returns nothing).
- **Checks**: `npm run check` passed (2.8.6 live-update exports and contract snapshots recorded); `npm run check:tui` passed; the 10 TUI tests passed in a scratch copy with the main package junctioned in (inside the repo `npm run test:tui` still fails on the runtime test because the package self-reference does not resolve, the same pre-existing environment issue as 2.8.5).
- **Virtual-DSH live run**: an isolated rc.5 web instance (own DSH_HOME / HOME, the local DSH untouched) loaded the plugin through the real host. It first reproduced 2.8.5's `clis: []` (the core layer unloaded after apply); after the fix it detected Codex (the MSIX desktop `codex.exe`), Claude and Antigravity; in a Deep PTC conversation Codex was woken, its first turn called `deep_group_read_state` over MCP and listed the four members, and its second turn, on the same thread, sent DSH a reminder card via `deep_group_send_card` and recalled the first turn. The runner with a real bridge under DeepSeek Harness.exe (`ELECTRON_RUN_AS_NODE`) answered NO-MCP with zero bridge calls before the fix and reached `readState` after it.
- **Not done / boundaries**: Claude and Antigravity were not real-run (only the Codex path and the shared layer changed); not installed on the local DSH desktop app (the user updates after release).

## 2.8.5 · 2026-12-11

- **单元测试**：Windows（Node 24）主包 521 项全部通过（0 跳过，新增 11 项）：
  - `test/deep-group-platform.test.mjs`（10 项）：Codex 桌面版 MSIX 探测、Windows 注册表 PATH 命中自定义目录（D 盘 agy）、agy 官方默认目录、env > config > 自动探测优先级、macOS `path_helper`/Homebrew 与 POSIX 自定义 npm prefix、探测抛错时降级为不可用（绝不崩）、`augmentedPath` 去重合并、manager 缺失与探测抛错时路由优雅降级。
  - `test/deep-group.test.mjs`（新增 1 项）：Antigravity runner 解析 agy 1.5 stream-json（`init`/`step_update.text_delta`/`result.response`）正确提取会话 id 与回复；并锁定 `--print=` 附着、`--mode` 无头、无 `--mcp-config`。
- **检查**：`npm run check` 通过（客户端构建校验、记录 2.8.5 热更新导出与桥接、contract 快照、预设与 peer 依赖检查）；`npm run check:tui` 通过。
- **虚拟 DSH 实测**：以虚拟 DSH harness（模拟会话 + 真实探测/桥接/runner，不触碰真实 DSH）驱动真实二进制各跑一轮：Codex 命中 MSIX 桌面版 `codex.exe`、回复 "OK"、建立 thread；Antigravity 经注册表 PATH 命中 `D:\agy\bin\agy.exe`、回复 "OK"、建立 conversation。
- **未做 / 边界**：Claude 未实机实测（仅注入式单测）；macOS 未实跑（本机 Windows，以注入式单测覆盖 path_helper/Homebrew/posix 路径）。`tui/test/runtime.test.mjs` 在本 checkout 因包名自引用无法解析而失败，stash 掉本次改动后同样失败，属既有环境问题，与本次无关。

- **Unit tests**: all 521 main tests passed on Windows (Node 24, 0 skipped, 11 new): 10 in `test/deep-group-platform.test.mjs` (Codex MSIX discovery, Windows registry PATH hitting a custom D-drive agy dir, the official agy default dir, env > config > auto-detect priority, macOS path_helper/Homebrew and POSIX custom npm prefix, exception-free degradation when probes throw, `augmentedPath` de-duplication, and graceful route degradation when the manager is missing or a probe throws) plus 1 in `test/deep-group.test.mjs` (Antigravity runner parsing agy 1.5 stream-json `init`/`step_update.text_delta`/`result.response`, and locking `--print=` attachment, headless `--mode`, no `--mcp-config`).
- **Checks**: `npm run check` passed (client bundle check, 2.8.5 live-update exports & bridges, contract snapshots, preset & peer checks) and `npm run check:tui` passed.
- **Virtual-DSH live run**: a virtual-DSH harness (simulated session + real detection/bridge/runners, no real DSH touched) drove the real binaries for one turn each: Codex hit the MSIX desktop `codex.exe`, replied "OK", established a thread; Antigravity hit `D:\agy\bin\agy.exe` via registry PATH, replied "OK", established a conversation.
- **Not done / boundaries**: Claude was not real-run (injected unit tests only); macOS was not real-run (this host is Windows; path_helper/Homebrew/posix paths covered by injected unit tests). `tui/test/runtime.test.mjs` fails in this checkout because the package name self-reference does not resolve; it fails identically with these changes stashed, so it is a pre-existing environment issue unrelated to this release.

## 2.8.4 · 2026-12-10

- **单元测试**：Windows（Node 24）主包 510 项全部通过（0 跳过，新增 9 项 `test/deep-group.test.mjs`）：
  - `cli-detect`：检测本地 Codex（含 DSH profile 内置）、Claude Code、Antigravity `agy`，并正确区分仅桌面端 `Antigravity.exe` 与环境变量覆盖。
  - `group-state`：验证唤醒/休眠、跨智能体卡片内联写入双方线程、会话授权规则及 `groupContextText` 输出。
  - `group-bridge` & `mcp-server`：验证 Bearer Token 鉴权（未授权 401）以及全部 6 个 MCP 工具的 JSON-RPC 2.0 端到端转发。
  - `cli-runners`：验证 Codex `app-server --stdio` 多轮复用 `threadId` 与 MCP 配置注入、Claude Code `stream-json` 捕获 `session_id` 后自动 `--resume`、Antigravity 流式输出与续聊。
  - `group-manager`：验证普通提醒卡不打断空闲成员、高优 Bug 报告卡自动唤醒空闲成员、任务委派单次授权与会话级自动放行规则以及增量游标防重复注入。
  - `group-ui` & `lib/client.js`：验证顶栏 Deep Group 按钮、悬浮面板 CLI 列表与授权按钮、独立 CLI 对话页签渲染，以及打包产物插槽注册。
- **检查**：`npm run check` 通过（客户端构建校验、记录 2.8.4 热更新导出与 `groupRuntime` 桥接、contract 快照、预设与 peer 依赖检查）；`npm run check:tui` 通过。
- **未做**：隔离 DSH 实机与真实外部 CLI 账号端到端交互复测（本机已实测 `detectClis()` 识别到 `codex.exe` 与 `claude.exe`，Antigravity 识别为桌面端 `appOnly`）。

- **Unit tests**: all 510 main tests passed on Windows (Node 24, 0 skipped, 9 new Deep Group tests covering CLI detection, projection folding, authenticated loopback bridge + 6-tool stdio MCP server, persistent Codex/Claude/Antigravity runners, high-priority card auto-wake, once vs session delegation authorization, incremental context cursors, and client UI rendering).
- **Checks**: `npm run check` passed (client bundle check, 2.8.4 live-update exports & `groupRuntime` bridge, contract snapshots, preset & peer checks) and `npm run check:tui` passed.
- **Not done**: live end-to-end run against authenticated external CLI backends inside an isolated DSH instance (`detectClis()` was verified live on this Windows host).

## 2.8.3 · 2026-12-09

- **单元测试**：Windows（Node 24）主包 501 项全部通过（0 跳过，新增 7 项回归）：
  - `subagent-interaction`：profile 级 `applyInteraction` 绑定 `parentRuntime.ctx`，挂载并销毁多个 `question-tool` 预设行后不清空全局上下文。
  - `attention`：子代理 `to: 'parent'` 问题卡不进入 `cardDecisions`、不触发桌面/手机通知；带文字 `said` 关闭卡片只发送一条决策消息且不附带矛盾关闭文案。
  - `intervention`：`flush` 与 `passOn` 不在 `session/event` 回调内同步重入 `append`，首次写入失败后待投递内部卡保留并在下次事件重试成功。
  - `task-flow`：调整卡删改条目自动将旧原话写入 `skipped`（`unfiledText` 为空）；删光全部目标被拒且卡片保持打开；深睡确认卡等待期间拦截任务卡修改；深睡运行中通过调整卡升版同步推进 `sleep.task` 并归零 `from`；功能树关闭 `deepSleep` 后立即放行提问并隐藏深睡规则与状态；`settingsOf` 随 `creativeMode` 与 `surface` 变化。
- **检查**：`npm run check` 通过（客户端构建检查、记录 2.8.3 热更新导出与桥接位置、contract 快照、预设与 peer 依赖检查）。
- **TUI**：2.8.3-tui 的 10 项单元测试（临时本地链接主包运行，测后移除）与 manifest 检查通过。
- **未做**：隔离 DSH 实机与真实模型复测、dsh-tui 真终端与 DSH Go 真机复测（本次为 2.8.2 内核边界修复，全部改动均由自动化回归覆盖）。

- **Unit tests**: all 501 main tests passed on Windows (Node 24, 0 skipped, 7 new regressions covering profile-level `parentRuntime.ctx` lifetime across `question-tool` disposals, filtering `to: 'parent'` cards from `cardDecisions` and `attention`, single-message written `dismiss`, deferred non-reentrant `intervention` flush with retry on failure, `task-adjust` quote skipping and no-goals refusal, `sleep-confirm` blocking task mutations, mid-run `sleep` version/from sync, `deepSleep` feature-tree disabling, and `settingsOf` reflecting `creativeMode`).
- **Checks**: `npm run check` passed (client build check, 2.8.3 live-update exports and runtime bridges, contract snapshots, preset and peer checks).
- **TUI**: all 10 unit tests of 2.8.3-tui (run via a temporary local junction to the main package, removed afterwards) and the manifest check passed.
- **Not done**: isolated DSH / live model rerun, real TTY dsh-tui and real-device DSH Go reruns (changes are targeted kernel boundary fixes covered by unit regressions).

## 2.8.2 · 2026-12-09

- **单元测试**：Windows（Node 24）主包 494 项全部通过（0 跳过）。被替换模块（旧卡片状态、card-wait、card-hold、card-unanswered、旧深睡、任务书界面）的测试随模块一起删除；新增 interaction-core（账本的 show / phase / dismiss 与来源规则、闸门在卡片等待和任务忙时扣住、有效互动放行、用户消息排在最前、待发通知追加在用户消息之后、卡片等待时拒绝改动类工具、子代理闸门，13 项）、task-flow（提问 → 建条目 → 提案 → 确认 → 调整 → 进度 → 交工验收 → 归档的完整处理链、卡片作答不降级而用户消息降级、续跑及其停止条件、深睡、功能树，7 项）、task-ui（任务停靠栏、等待栏列出问主代理的卡、子代理收到的派任务只读显示）；subagent-interaction 6 项（子代理的提问交给主代理、主代理用 answer_subagent 作答放行且提醒写明子代理名字、用户直接对子代理说话结算问题卡、assign 派已确认任务卡、report 把用户的话记进子代理任务卡）；其余受影响文件按新目录和新接口更新。
- **检查**：npm run check 通过（客户端构建、热更新导出、contract、预设）；check-live-update 记录 2.8.2 导出；`scripts/check-context-host.cjs` 用真实 rc.5 运行时检查通过：上下文变化只追加、压缩后每个模块只留一份重排后的副本、闸门让用户消息排在最前。
- **TUI**：2.8.2-tui 的 10 项测试（以本地主包链接运行，测后移除链接）与 manifest 检查通过。
- **隔离的 DSH 0.2.2-rc.5**（独立 DSH_HOME 与 HOME，不碰本机 DSH；脚本模型按固定剧本出招）：
  - 任务流程：建条目（带原话）→ 确认卡在网页上等待、这一轮停在闸门上（input-required）、侧栏标「待回答」→ 在网页上点「确认任务卡」放行 → 进度与交工验收 → 归档为 T1。
  - 子代理流程：task assign 派任务 → 子代理 ask_user 变成发给主代理的内部问题卡（`[Deep PTC · subagent]` 提醒）→ answer_subagent 作答 → 子代理收到 `[Deep PTC · parent answer]`、记进度并交工（「检查完成：全量目录齐全，没有缺文件。」）→ 主代理收到结束通知。子代理结束后再 answer_subagent 被拒（「Choose one of your direct subagents that is running」）。
  - 插件共存：与 dsh-mobile-plugin、dsh-context、3 个作图、3 个办公文档、1 个金融、4 个搜索与浏览器插件同装，结果见 [COMPATIBILITY.md](COMPATIBILITY.md)。启动日志无错误；72 个工具无重名；任务流程与子代理流程照常；网页在桌面宽度和 375 像素宽度下卡片不变形、不错位。
- **发现并修正**：主代理收到的子代理提问只写了会话 id，没写子代理名字；现在从宿主的子代理目录读出名字（读不到时退回子代理自己的标签），已加测试。
- **未复现的一次异常**：装完插件后首次启动、dsh-mobile-plugin 正在后台自我更新时，有一个会话的程序里没有 `tools.task`；重启后没再出现，未复现。
- **未做**：真实模型下的长流程；用户在网页上直接对子代理说话的实机操作（由单元测试覆盖）；dsh-tui 真终端实机；dsh-mobile-plugin 手机 App 真机；各插件自身功能。

- **Unit tests**: all 494 main tests passed on Windows (Node 24, 0 skipped). Tests of replaced modules (old card state, card-wait, card-hold, card-unanswered, old deep sleep, the task brief UI) went with them. New: interaction-core (ledger show / phase / dismiss and surface rules; the gate holding while a card waits or work is busy; release on a valid interaction; the user's messages first; outbox notices after them; mutating tools refused while a card waits; the subagent gate; 13 tests), task-flow (the whole chain from asking, filing, proposing and confirming through adjusting, progress, verified completion and archiving; a card answer never demoting the task while the user's message does; continuation and what stops it; deep sleep; the feature tree; 7 tests) and task-ui (the task dock, the waiting dock naming a question for the parent, a read-only assignment in the subagent); subagent-interaction has 6 tests (a subagent's questions go to its parent; answer_subagent releases it and the notice names it; the user writing to the subagent settles the question; assign hands over a confirmed card; report files the user's words on the subagent's card). Other affected files were updated for the new layout and interfaces.
- **Checks**: npm run check passed (client build, live-update exports, contract, preset); check-live-update recorded the 2.8.2 exports; `scripts/check-context-host.cjs` passed against the real rc.5 runtime: context changes are only appended, a compaction leaves one rebased copy of each module, and the gate puts the user's messages first.
- **TUI**: the 10 tests of 2.8.2-tui (run against the local main package through a temporary link, removed afterwards) and the manifest check passed.
- **Isolated DSH 0.2.2-rc.5** (own DSH_HOME and HOME, the local DSH untouched; a scripted model plays a fixed script):
  - Task flow: items filed with quotes → the confirmation card waits in the web UI while the turn stops at the gate (input-required) and the sidebar shows 待回答 → clicking 确认任务卡 releases it → progress and verified completion → archived as T1.
  - Subagent flow: task assign → the subagent's ask_user becomes an internal question card for its parent (a `[Deep PTC · subagent]` notice) → answer_subagent → the subagent receives `[Deep PTC · parent answer]`, records progress and completes → the parent receives the settled notice. A later answer_subagent to the finished subagent is refused.
  - Plugin coexistence with dsh-mobile-plugin, dsh-context and 11 drawing, office, finance, search and browser plugins: see [COMPATIBILITY.md](COMPATIBILITY.md). No boot errors, 72 tools without name clashes, both flows unchanged, and cards intact at desktop width and at 375 px.
- **Found and fixed**: the parent's notice of a subagent question named only the session id; it now reads the subagent's name from the host's catalog (falling back to the subagent's own label), with a test.
- **One unreproduced failure**: on the first boot after installing the plugins, while dsh-mobile-plugin updated itself in the background, one session's program had no `tools.task`; it did not recur after a restart.
- **Not done**: a long run under a real model; the user talking to a subagent directly in the web UI (covered by unit tests); dsh-tui in a real terminal; the dsh-mobile-plugin phone app on a device; the plugins' own features.

## 2.8.1 · 2026-12-07

- 主包新增 8 项回归：哪些消息算用户操作；后台任务唤醒在卡片未答时被挂起且消息保留，由用户消息、卡片回答、中止或关闭放行；用户消息、后续步骤、子代理、其他预设、已答卡片不挂起；展示卡或关闭卡片功能时不挂起；不带来源的卡片命令被拒并记录。
- Windows（Node 24）主包 577 项测试全部通过（0 跳过）；TUI 包 8 项测试（以本地主包链接运行）与 manifest 检查通过；win32 npm run check 通过（重录 contract 与提示词快照，唯一提示词差异是提问卡规则末尾追加的一句）。
- 隔离的 DSH 0.2.2-rc.5 实例（独立 DSH_HOME 与 HOME，不碰本机 DSH）冒烟：Deep PTC 会话正常创建，普通回合约 0.1 秒结束未被挂起；不带来源的 /deep-ptc-card-act 返回「只有用户本人能处理这张卡」，带来源的返回正常的未知卡片错误；启动日志无警告。
- 未做：真实模型下的长时挂起实测与 TUI 实机复测（TUI 代码本版未改）；rc.5 的 pre-step 拒绝会丢失已领取的消息，所以挂起采用在 pre-step 中等待而不是拒绝。

- 8 new main regressions: which messages count as user operations; a job wakeup is held while a card waits, its messages kept, and released by a user message, a card answer, abort or dispose; no hold for a user message, a later step, a subagent, another preset or an answered card; no hold for a display card or with cards off; a card command without a surface is refused and logged.
- Windows (Node 24): all 577 main tests passed (0 skipped); the TUI package's 8 tests (run against the local main package) and its manifest check passed; npm run check passed on win32 (contract and prompt snapshots re-recorded; the only prompt difference is the line appended to the question-card guidance).
- Isolated DSH 0.2.2-rc.5 (own DSH_HOME and HOME, the local DSH untouched): the Deep PTC session starts, an ordinary turn ends in about 0.1 s without being held, /deep-ptc-card-act without a surface returns "Only the user can settle this card" while one with a surface returns the normal unknown-card error, and the boot log has no warnings.
- Not done: no long hold under a real model and no real-TTY rerun (the TUI code is unchanged). On rc.5 a pre-step rejection loses the claimed messages, so the hold waits inside pre-step instead of rejecting.

## 2.8.0 · 2026-12-07

- 主包新增 4 项回归：已注册的深睡投影版本等于 PROJECTION_VERSION（deep-sleep.mjs 改回字面量以通过热更新检查）；开启后的首条任务消息与批量提问期间的补充不触发重开与通知、批次保留；确认卡等待时发消息与运行结束后发新任务重新开始一批且不带作废原因、不通知；开关不撤销用户自己用 /goal 设的目标。更新断言：开启后提示词保留完整规则与阶段行，门禁行区分「尚未确认」/「确认已作废」；门禁覆盖 pwsh、apply_patch、workflow，拒绝原因区分两种情况。
- Windows（Node 24）主包 569 项测试全部通过（0 跳过）；TUI 包 8 项测试（以本地主包链接运行）与 manifest 检查通过；win32 npm run check 通过（重录 2.8.0 contract 与 live-update 导出；2.7.9 的代码在 check-live-update 与 contract 两步都不通过，已修正）。
- 未做：虚拟 DSH 与真实 TTY 的实机复测（改动集中在深睡状态机、提示词与门禁名单，均由单测覆盖）；2.7.9 记录的深睡确认卡自动通过来源仍未定位，2.7.9 起卡片回答记录来源（via），TUI 回答自 2.8.0 也带 via=tui，便于下次出现时追查。

- 4 new main regressions: the registered deep-sleep projection version equals PROJECTION_VERSION (deep-sleep.mjs uses a literal again to pass the live-update check); the first task message after turning the mode on, and a note during the question batch, neither reopen nor notify, and the batch is kept; a message on the confirmation card and a new task after a finished run start a new batch with no void reason and no notice; the switch leaves a goal the user set with /goal alone. Updated assertions: the prompt keeps the full rules and phase line while gated, with a gate line for "not confirmed yet" or "confirmation void"; the gate covers pwsh, apply_patch and workflow and its denial names which case applies.
- Windows (Node 24): all 569 main tests passed (0 skipped); the TUI package's 8 tests (run against the local main package) and its manifest check passed; npm run check passed on win32 after re-recording the 2.8.0 contract and live-update exports (2.7.9's code failed both the live-update and the contract step; fixed).
- Not done: no virtual DSH or real-TTY rerun (the changes sit in the deep-sleep state machine, prompt and gate list, all covered by unit tests). The deep-sleep confirmation auto-start source noted in 2.7.9 is still not located; card answers record their surface (via) since 2.7.9, and TUI answers carry via=tui from 2.8.0, for tracing a recurrence.

## 2.7.9 · 2026-12-07

- 主包新增/更新回归：分句与覆盖（文件后缀、小数点、版本号、盘符、URL、时间）、card-wait 对 PENDING_CARD 的等待、needsConfirm 硬门禁、插话撤销旧 goal + 新确认 create 新 goal、开关不立即 notify、卡片答案的 via/session 记录。
- WSL 565 项测试 564 通过、1 跳过、0 失败；npm run check 通过；TUI 8 项测试与 manifest 检查通过。
- 虚拟 DSH（2.7.8 候选，DeepSeek-V4.1-Flash，session-08f49874-78c5-456e-a1bb-ffe235e561e9）：深睡开启后未确认就调用 bash 写 /tmp/dpt-gate-test-20261207.txt，被 ToolCallError 拒绝且文件不存在；带提交按钮的 ui_card 返回 input-required，卡片保持等待；开关只产生命令输出，不触发模型回合；goal 撤销/新建由单测覆盖。
- 未覆盖/仍未解决：深睡确认卡 3.8/4.8 秒自动通过的真实来源（goal 轮次已排除、无手机端、无 4~5 秒插件定时器、虚拟 DSH Web 未复现）；活动 profile 未安装。

## 2.7.8 · 2026-12-06

- 主包新增 7 项回归：监听模块只对真实用户消息（source.kind=user，且不是重写）结算，卡片回答与非 Deep PTC 会话不触发；卡片新增 `unanswered` 终止阶段，`archivedReason` 与客户端都判为不可再操作；任务卡审阅结算 `reviewSettled`，下一轮审阅记录按 rev 清除；更换卡 `unanswered` 撤回提案、不可再 apply；深度创造仅桌面/网页（creativeLabEnabled 按 surface 关闭，TUI 组合不装配预设行与工具）。TUI 新增 1 项视图测试（`reviewSettled` 透传，待确认项保留给重问）。
- WSL 560 项测试 559 通过、1 跳过；Windows 本地副本 560 项全部通过（0 跳过）；TUI 包 8 项纯逻辑测试通过；win32 npm run check 通过（重录 2.7.8 contract）。
- 虚拟 DSH 真实模型验证（DeepSeek-V4.1-Flash，2.7.8 包）：ask_user 发出「导出用 PDF 还是 Word？」并等待；不点卡片直接发「我改主意了，用 Markdown」后，旧卡显示「未回答」、三个选项全部 disabled，消息标记「已注入上下文」；模型据此重新整理并重问。
- 真实 TTY（dsh-TUI 0.20.2 + 2.7.8/2.7.8-tui 内核）：模型用 ask_user 发卡后，原生对话框出现「PDF / Word」选项；Esc 关掉旧卡并输入「我改主意了，用 Markdown」，模型收到补充后重问（第二轮对话框出现新的导出选项），旧卡不再弹出；侧栏状态行显示 PTC 0/0。TUI 精简后不再装配深度创造行/工具，状态面板与 tui/README 无虚拟 DSH 段。

## 2.7.7 · 2026-12-05

- WSL（Linux、Node 24）下主包 553 项测试 552 通过、1 跳过。新增 #73 回归：项目卡镜像目标已断开或不可写时，当前会话的项目卡命令仍然成功并完成镜像，只有该目标被跳过；原实现两类都会抛错。
- TUI 包新增 7 项纯逻辑测试：任务卡/项目卡/对话卡视图（待确认条目、验收进度、最新版本、提案过滤）、组合等待数、运行时快照引用稳定性（useSyncExternalStore 要求同一对象）与无宿主服务时的回执/toast/scene 返回值；TUI manifest 预检（v0.15 形状、版本与 package.json 对齐、包内携带 manifest）通过。
- 两个平行版本：普通版 2.7.7 与 TUI 专供版 2.7.7-tui；TUI 包依赖同版本主包，patch 只插入内核行与 TUI 行，surface=tui 跳过桌面/网页层。正式安装路径（dsh plugin --profile dsh-tui add，pnpm hoisted）已验证能把主包与 TUI 包提升到 profile 顶层。
- Windows 本地副本 553 项测试全部通过（0 跳过；startup-hang 的 1 秒计时断言在 D: 本地副本通过，在 \wsl.localhost 共享路径上会因 9p I/O 延迟失败）；win32 npm run check 通过。真实 TTY 见下。

On WSL (Linux, Node 24) the main package's 553 tests ran, 552 passed and 1 skipped. A new #73 regression proves a detached or unwritable mirror target no longer fails the current project-card command; the old code threw for both. The TUI package adds 7 pure tests (brief/project/card views, the composed waiting count, runtime snapshot reference stability for useSyncExternalStore, and receipt/toast/scene fallbacks without host services) and its manifest precheck passes. The two parallel versions (normal 2.7.7 and TUI-only 2.7.7-tui) were installed through the real path (dsh plugin --profile dsh-tui add with pnpm hoisted), which lifts the main and TUI packages to the profile top level. All 553 main tests passed on a Windows-local copy (0 skipped; under WSL 552 of 553 passed with 1 skipped), and npm run check passed on win32 after re-recording the 2.7.7 contract. Real-TTY verification is reported below; the \wsl.localhost share adds 9p I/O latency that breaks the timing assertions, so the Windows run uses a D: local copy.

- 真实 TTY（WSL + dsh-TUI 0.20.2 + 两个包，/preset deep-ptc）：四个侧栏面板注册并渲染（Deep PTC 任务卡、项目卡、技能、PTC 状态；余额显示「2.7.4 起已下线」，技能为只读说明，状态显示深睡与虚拟 DSH 的 TUI 说明）；提示框上方状态行显示「PTC 0/1 · 待处理 1」；模型通过 run_code 调用 task_brief 建卡（G1/A1），原生审阅对话框显示「将「…」列入本次任务吗？/按此设置/不设置/其他」，回车确认后任务卡 rev 2、状态行更新；同一会话第二轮让模型调用 task_brief change 撤销 G1，全屏更换卡显示「Deep PTC · 撤销任务 · …」「[x] − A1 …」「空格勾选/取消 · ↑↓ 移动 · 回车确认 · Esc 关闭」，回车提交后任务卡 rev 5、G1 与 A1 撤销，模型收到「撤销已确认生效…你确认了这张变更卡里的依赖行」。侧栏面板在会话与全屏场景之间保持打开。
- 未覆盖：项目提案对话框、ask_user 与通用卡的 TTY 实际作答（一次 run_code 同时调用 task_brief 与 project_cards 时，脚本只答了任务卡审阅，项目提案对话框 15 秒内无人作答，导致该次 run_code 失败；这是脚本未答卡，不是对话框逻辑；项目提案与通用卡的入口有待逐项 TTY 验证）；任务卡完成归档后的最终卡；深睡开关（面板只读）；虚拟 DSH（TUI 版按设计不加载）；TUI 文本条目渲染（TUI renderer 只接受 plugin/event 形状，Deep PTC 记录类型不匹配；卡片以面板/对话框呈现）。
- Windows 本地副本 553 项测试全部通过（0 跳过；WSL 下 553 项 552 通过、1 跳过），win32 npm run check（contract 已按 2.7.7 重新 record）通过。
- 9p 共享路径说明：在 \wsl.localhost 上直接跑 Windows 测试时，apply 的首次文件访问会被 9p 延迟放大，startup-hang 的 1 秒断言与 resolve 保持断言会误报；同一代码在 D: 本地副本全部通过。发布验证使用本地副本。

## 2.7.6 · 2026-12-05

- Windows、Node 24 上 552 项测试全部通过；WSL（Linux）下 552 项中 551 通过、1 跳过。npm run check 在 win32 下通过。新增 6 项回归：确认卡只应用勾选项（撤销、改写、新增）、取消勾选保留一项、取消变更不改动、更改卡未决时根调用等待且任务卡其他编辑被挡住、完成或放弃任务时结算挂起的更改、撤销无原话出处的推断条目时记录不含 undefined。
- 虚拟 DSH 2.7.6 真实模型实测（deepseek-flash，High）：模型建卡 → 用户确认 → 用户中途要求「Word 取消、改 Markdown」→ 模型发「更换任务」确认卡（目标 G2；连带 C2/C4/A2 撤销并附原因；A4/K1/K3 同步改写）。界面取消勾选 A5 后点「确认更换」，卡片原地结算为「已更新」，每行显示 更换/撤销/保留；特点卡片里 G2 已是 Markdown、C2/C4/A2 消失、A5 保留，验收 0/4。模型收到「Revoked / Reworded / Kept」通知后停止 Word 相关工作。过程中发现并修复一处真实缺陷：结算记录带 undefined 时宿主拒绝写入（撤销无原话出处的推断条目），改为省略该字段并加回归。
- 未覆盖：桌面通知窗与 DSH Go 上这张卡只有决策契约的单元测试，未在真机点击；原卡重拟也只有单元测试。

552 tests passed on Windows with Node 24 (551 passed and 1 skipped on WSL/Linux), and npm run check passed on win32. Six new regressions cover applying only the ticked rows, keeping one by clearing its tick, cancelling without change, the root call waiting while the card is open (and other brief edits refused), settling a waiting card when the task finishes, and records carrying no undefined. A real-model virtual DSH run filed the brief, switched Word to Markdown mid-way, cleared one tick, confirmed, and the brief updated while the model stopped the old task. The desktop notice and DSH Go confirmation were covered by unit tests only.

## 2.7.5 · 2026-12-04

- Windows、Node 24 上 546 项测试通过，`npm run check` 通过。回归覆盖实际事件构建、过期投影、迟到的刷新响应、项目提案和批次回执、会话重连、点击超时、根调用失败与后续调用。两条核心回归在 2.7.4 上先确认失败。
- 只追加变化与压缩重排的新测试覆盖：逐行差异与变化说明、状态记录和变化说明只追加、首轮宿主快照作为基准、系统提示词冻结与压缩后换新、重启后恢复基准、压缩重排（占位、快照剥离、Skill 目录合并）、总结请求附加说明、压缩时的 Skill 决定（无人可问全部保留、移出留标记、被摘要吸收的补回最新版、旧副本让位、卡片未送达或用户插话时全部保留）、Skill 目录只追加增删改，以及任务卡原话精简只在压缩后进行。
- `scripts/check-context-host.cjs` 在 DSH Desktop 0.2.2-rc.5 的真实 AgentLoop 和官方压缩引擎下运行，离线适配器记录每次请求。任务改动、功能开启、项目卡改一条规则这三次变化中，每次请求都以上一次请求为不变前缀，会话里没有任何改写。项目卡改一条规则只增加 812 个 UTF-16 代码单元，第四次请求共 24,588 个。一次真实压缩后，系统提示词换成含新功能的版本，项目卡正文、最新任务和改动后的规则各只剩一份，旧任务不再出现；之后的请求重新以前一次为前缀。会话经 JSON 序列化重放后消息一致。
- 无界面 Edge 加载插件客户端，用本地替身提供会话事件和网络响应。验证自动刷新、实时状态接管、隐藏容器不确认送达、重新显示后确认和切换会话。
- DSH Desktop 0.2.2-rc.5 的真实工具执行流程配合本地测试工具，验证有无回执均保留原错误。另按默认期限验证未送达可在 15 秒后退出，已送达的卡片继续等待。
- 虚拟 DSH 真实模型实测：三份隔离的虚拟 DSH 运行同一个开发任务（给侧边面板加子代理模型与思考强度选择，补回归并说明验证），初始仓库文件树均为 e832f6d1，项目卡里是相同的六条开发约定，主模型均为官方 API 的 deepseek-flash、思考强度 max，未启动付费子代理。任务卡核对按默认全部通过。计量插件从每条回复的用量记录命中与未命中 token，并统计请求里的卡片正文。

  | | 2.7.2 | 2.7.5 首版（未发布） | 2.7.5 |
  | --- | ---: | ---: | ---: |
  | 请求次数 | 123 | 128 | 87 |
  | 耗时（分钟） | 15.1 | 22.3 | 10.9 |
  | 总 token | 26,089,802 | 40,522,532 | 18,477,885 |
  | 缓存未命中 token | 240,248 | 1,190,339 | 182,891 |
  | 平均每次请求未命中 | 1,953 | 9,300 | 2,102 |
  | 缓存命中率 | 99.07% | 97.05% | 99.00% |
  | 缓存序列（含开头一次） | 2 | 6 | 1 |
  | 单次未命中超过 5 万 | 0 | 2 次（452,382、455,260） | 0 |
  | 输入峰值 | 365,408 | 485,212 | 313,680 |
  | 末次请求卡片正文（UTF-16 代码单元） | 72,594 | 1,233 | 10,562 |
  | 压缩次数 | 0 | 0 | 0 |

  未发布的首版在原位改写早期卡片，两次各丢掉约 45 万 token 的缓存。2.7.5 全程只在开头建立一次缓存，系统提示词只发送一次，会话里没有消息被改写；平均每次请求的未命中回到 2.7.2 的水平。2.7.2 末次请求带着 43 份项目卡和 40 份任务卡；2.7.5 带 1 份项目卡和 27 条变化说明，其中 24 条是旧版进度提醒（连续 2 步无文字）的出现与消失，提醒放宽到 5 步后会更少。三次都完成了任务，2.7.5 这次交出的代码通过 `npm run check`，543 项测试全过。总 token 和耗时主要取决于模型走了多少步，每版只跑一次，不代表平均值。本次没有触发压缩，压缩时的重排与 Skill 卡片只由上面的真实运行时检查和单元测试覆盖。另有一次放在 D 盘的尝试因 Windows 沙箱授权失败而中止，用掉 85,154 token，不计入表中。
- 未在桌面版界面里手动走一遍压缩时的 Skill 卡片，也未测真实计费。最初造成用户会话状态延迟的原因仍未知。未在真实用户会话或手机上复测。浏览器没有报告该会话在线时，插件保留无界面等待方式。网页在线标记最多保留两分钟。

All 546 tests and `npm run check` passed on Windows with Node 24. In DSH 0.2.2-rc.5's own agent loop and compaction engine, every request between compactions extended the previous one unchanged; a one-rule card edit added 812 UTF-16 code units to a 24,588-unit request; a real compaction left one current copy of each module and a rebased system prompt, and replay matched. In isolated virtual DSH runs of the same development task with deepseek-flash at max effort (one run per version), 2.7.5 started its cache series once and never again, with 182,891 missed tokens against 240,248 for 2.7.2 and 1,190,339 for the unreleased first 2.7.5 draft, and 10,562 characters of card text in the last request against 72,594 for 2.7.2. All runs completed the task; the 2.7.5 run's code passed 543 of 543 tests. Totals follow the model's step count and are not averages. Headless Edge exercised the client with controlled events and responses. Billing and the desktop skill card during a compaction were not tested. The original cause of the delayed state remains unknown. No live account or phone was used.

## 2.7.4 · 2026-12-04

Windows、Node 24 上 520 项测试全部通过。构建、热更新兼容性和契约检查通过。旧版侧边面板布局中已移除的区块会被清理，其余区块的顺序保持不变。

用 `scripts/check-context-host.cjs` 在 DSH Desktop 0.2.2-rc.5 的实际 AgentLoop 下加载两个版本的提示层。测试用项目卡含 40 条各 400 字符的规则。离线适配器记录初始请求、提醒出现、提醒消失、任务更改、任务清空这五次请求的消息正文。

| 版本 | 各次请求中项目卡正文的份数 | 第五次请求的正文长度（UTF-16 代码单元） |
| --- | --- | ---: |
| 2.7.3 | 1、2、3、4、5 | 91,106 |
| 2.7.4 | 1、1、1、1、1 | 24,406 |

模拟压缩移除唯一项目卡后，第六次请求恢复了一份正文。会话经 JSON 序列化和重放后，两个卡片工具都能读回原文。未测真实模型的理解效果、token 计费、缓存或第三方压缩插件。

All 520 tests passed on Windows with Node 24. The table compares copies of the project record and the length of the fifth request's text in UTF-16 code units. Both runs used the actual DSH 0.2.2-rc.5 loop with a recording adapter and identical inputs. The sixth request restored a record removed by simulated compaction. Both history tools retrieved their originals after replay. Model quality, billing, cache performance and third-party compactors were outside this test.

## 2.7.3 · 2026-12-03

[2.7.3 发布记录 / Release archive](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/blob/v2.7.3/TEST_REPORT.md)

## 2.7.2 · 2026-12-03

- **一次弹卡失败不再让整个对话永久失败（issue #69）**：等待拆成「送达（有界 15 秒）+ 决定（无界）」；客户端渲染出卡片后回执 POST /deep-ptc/cards/received，收不到回执就以错误结束本步；投影缺失时卡片按节点自带记录渲染只读兜底卡并可刷新（GET /deep-ptc/brief/view）；任务卡保存后回读校验；每类卡片单独注册；卡片送达计数泄漏时 60 秒后忽略。没有 Web 视图连接时保持原有无界等待。
- **测试**：513 项（512 通过、1 跳过），新增 13 项回归，覆盖未送达限时结束、送达后无界、别的卡回执不放行、无 Web 视图保持原语义、泄漏计数不再阻塞、同会话一次失败后下一张恢复、两条新路由、投影缺失时的兜底渲染。
- **检查**：构建检查（scripts/build-client.mjs --check）、live-update 检查（scripts/check-live-update.mjs）与 scripts/check.mjs 通过；scripts/contract.mjs 在本机仅剩平台差异（快照按 win32 记录，本机是 linux；干净 HEAD 同样报这三项），词典快照已补齐本次三条新文案。
- **虚拟 DSH**：候选包 2.7.2 在虚拟 DSH 中加载成功；Deep PTC 会话里任务卡与 ui_card 均能弹出、作答、模型继续，没有出现 15 秒「未送达」误判。
- **未做到**：虚拟 DSH 里没能人为造出「卡片不挂载」的端到端场景（客户端总会挂载并回执），所以「未送达」路径是模块级回归，不是端到端注入。活动 profile 未安装。

- **One missed card no longer kills the conversation (issue #69)**: a wait is split into delivery (bounded, 15 seconds) and decision (unbounded); the conversation view reports a drawn card with POST /deep-ptc/cards/received, and a turn without that receipt ends instead of hanging; a missing projection renders a read-only card from the record on the node, with GET /deep-ptc/brief/view to refresh; a saved task brief is read back; each card kind registers on its own; a leaked delivery count is ignored after 60 seconds. With no web view connected the old unbounded wait stays.
- **Tests**: 513 (512 passed, 1 skipped) with 13 new regressions covering the bounded wait without a receipt, unbounded after one, another card's receipt not releasing it, no web view keeping the old semantics, a leaked delivery no longer blocking, one failure then recovery in the same session, the two new routes, and the fallback render.
- **Checks**: the build check, the live-update check and scripts/check.mjs passed; scripts/contract.mjs reports only the platform difference on this machine (the snapshot was recorded on win32, this host is linux; a clean HEAD reports the same three lines), and the dictionary snapshot now carries the three new strings.
- **Virtual DSH**: the 2.7.2 candidate loaded; a Deep PTC conversation posted a task card and a ui_card, answered both, and continued, with no premature 15-second "not delivered" error.
- **Not covered**: the virtual DSH could not be made to drop a card (the client always mounts and reports it), so the "not delivered" path is a module-level regression rather than an end-to-end injection. Not installed into the active profile.

## 2.7.1 · 2026-12-02

- **点「去 DSH 处理」会进入对应会话**：以前弹窗只启动第二个 DSH 实例，靠单实例机制把窗口带到前台，没有携带会话 id。现在弹窗点击后先用 Win32 把 DSH 窗口恢复到前台，再把 sessionId 交给宿主；宿主通过插件自己的 SSE 路由（/deep-ptc/notices/open）送到网页端，网页端调用 uiWorkspace.openSession 切到该会话。点击后弹窗立即收起自己，卡片仍在 DSH 里。
- **多会话提醒自下而上堆叠**：每个会话一个窗口；最多同时显示前 3 个会话，第 4 个会话起不再展开详情，而是显示一张汇总卡「当前超过3个会话需要回答，请前往dsh处理」，点击置顶 DSH 并打开最近一个等待会话。关闭前 3 个中的一个后，第 4 个会话的卡片会自动补位；再出现新会话时汇总卡重新出现。
- **一轮任务完成也会弹出提醒卡**：显示「任务完成」或「任务失败」与会话名，点击进入对应会话；完成卡单独一组、最多 1 张，不占等待回答卡的最多 3 个名额，并在用户关闭或该会话出现新活动时收起。
- **测试**：新增通知打开通道、路由、客户端桥接、完成卡展示与收起、完成/汇总点击事件等回归；499 项测试（498 通过、1 跳过）与 npm run check 通过。离线 WPF 弹窗测试验证 4 个会话 + 完成卡时只出现前 3 个会话窗 + 汇总窗 + 完成窗，位置自下而上不重叠，汇总文案逐字正确；真实 DSH 窗口置顶测试通过。活动 profile 未安装。
- **虚拟 DSH**：候选包 2.7.1 在虚拟 DSH 中加载成功，Deep PTC 会话回复 ok；启动日志没有本插件报错（宿主原有的 0.2.0 工具插件版本不兼容与 webhook 缺失停用与本次改动无关）。虚拟 DSH 是 Web 版，桌面原生通知与窗口置顶无法在那里验证。

- **"Continue in DSH" now opens the right conversation**: the notice used to start a second DSH instance and rely on single-instance focusing; it carried no session id. The click now restores the DSH window with Win32 and hands the session id to the host, which publishes it on the plugin's own SSE route (/deep-ptc/notices/open); the web client calls uiWorkspace.openSession and switches to that conversation. The notice hides itself at once; the card stays in DSH.
- **Several waiting conversations stack upward**: one window per conversation, up to three conversation windows; from the fourth conversation on, details are replaced by one summary card ("More than 3 conversations need an answer. Continue in DSH.") that brings DSH to the front and opens the latest waiting conversation. When one of the first three closes, the fourth conversation's card takes its place; a new conversation brings the summary back.
- **A finished turn also shows a notice**: "Task finished" or "Task failed" with the conversation name; clicking opens that conversation. Done notices are a separate group of at most one, do not use the three waiting slots, and close when the user hides them or the conversation sees new activity.
- **Tests**: new regressions cover the notice opener, its SSE route, the client bridge, done-notice display and closing, and the concrete click events for done and summary cards; 499 tests (498 passed, 1 skipped) and npm run check passed. The offline WPF notice test showed three conversation windows plus the summary and done windows for four conversations, stacked bottom-up without overlap and with the exact summary text; bringing the real DSH window to the front passed. Not installed into the active profile.
- **Virtual DSH**: the 2.7.1 candidate loaded and a Deep PTC conversation answered ok; the startup log had no error from this plugin (the host's existing disabled 0.2.0 tool plugins and the missing webhook are unrelated). The virtual DSH is the web app, so desktop native notices and window activation cannot be tested there.

## 2.7.0 · 2026-12-02

- Windows、Node 24：490 项测试与 npm run check 通过；完整测试连续 8 轮全部通过。新增回归：契约快照比对与提示词快照、运行时共享对象固定在原文件、子目录的热更新检查、中英词典键一致、客户端与服务端名称一致、插件路由在 Web 服务晚挂载时仍注册、原子写在 Windows 瞬时锁下重试、定时器与记录写入的同步拒绝（其中 #49 定时器、深度睡眠写入与钩子归属三项在旧代码上失败）、项目卡片存储测试不再依赖临时目录之外有没有 PROJECT-CARDS.md。
- 与 2.6.9 对照：同一份契约脚本分别在 2.6.9 与本版上运行，注册项、导出常量、派生预设、客户端插槽与词典一致；英文化之前提示词逐字相同，英文化只改动九个内置 Skill 正文。拆分出的每个文件都核对过：原文件导入过的名字在新文件中均已导入。
- 测试隔离：完整测试前后对比 ~/.dsh/storages 与 ~/.dsh-virtual 的文件清单与修改时间，无任何变化。
- 虚拟 DSH（2.7.0 候选，--no-credentials）：插件加载无 Deep PTC 相关警告或错误；模式选择器显示「深度 PTC 模式」；设置 → 深度 PTC 的三个分区渲染；新建 Deep PTC 会话后出现胶囊与「特点卡片」页，侧边面板显示执行环境、深度睡眠、深度创造、特点卡片与作用范围、子代理、后台任务、输出文件、SSH 与工具状态；打开深度创造模式返回「Deep creative mode is on in this conversation.」，虚拟 DSH 状态命令成功；客户端控制台从加载起无报错。提示音路由修复前在该环境返回 404，修复由回归测试覆盖。
- 未覆盖：真实模型的行为验收（live-behavior）需要登录，未运行；在已打开 Deep PTC 对话的桌面版里实际热更新未演练，热更新只做了导出名与共享对象位置的静态检查。

- Windows and Node 24: 490 tests and npm run check passed; the full suite passed 8 runs in a row. New regressions: the contract and prompt snapshots, runtime bridges pinned to their files, live-update checks across subfolders, zh/en dictionary parity, client/server name parity, plugin routes registering when the web server mounts late, the atomic-write retry under a transient Windows lock, and synchronous refusals in timers and record writes (the #49 timer, deep sleep writes and hook ownership fail on the old code), and the project-card store test no longer depending on PROJECT-CARDS.md outside its temp folder.
- Against 2.6.9: one contract script run on 2.6.9 and on this version gives the same registrations, exported constants, derived presets, client slots and dictionaries; before the English step the prompts were identical word for word, and the English step changed only the nine bundled skill bodies. Every split file was checked for names its original imported that it uses without importing.
- Test isolation: listings of ~/.dsh/storages and ~/.dsh-virtual with modification times before and after a full test run are identical.
- Virtual DSH (2.7.0 candidate, --no-credentials): no Deep PTC warning or error at load; the mode picker shows the Deep PTC label; Settings → Deep PTC renders its three modules; a new Deep PTC conversation shows the capsule and the project-cards view, and the side panel shows environment, deep sleep, deep creative mode, project cards with scope, subagents, jobs, output files, SSH and tool state; turning deep creative mode on returned "Deep creative mode is on in this conversation." and the virtual DSH status command succeeded; no client console errors from load on. The sound route answered 404 there before its fix, which a regression test covers.
- Not covered: the real-model behavior run (live-behavior) needs a signed-in account and was not run; a live update inside a desktop app with an open Deep PTC conversation was not rehearsed — live updates were checked statically (exported names and bridge locations).

## 2.6.9 · 2026-12-02

- Windows、Node 24：468 项测试（467 通过、1 跳过）与 npm run check 通过。新增回归覆盖：两个 Deep PTC 会话独立开关、子代理与非 Deep PTC 会话拒绝、创造工具目录过滤与直接调用守卫、项目卡提示词/工具/命令/面板只对 Deep PTC、投影注册重试。面板测试确认开关发送 /deep-ptc-creative，且不再写 profile 表单；子代理状态隐藏开关。
- 虚拟 DSH（2.6.9 候选，2.6.9 预设行）：会话 C 点击「深度创造模式」后开关 checked，投影缓存为 on:true；会话 D 新建后为 on:false；C 调用 deep_ptc_tools 搜 cordis 返回 2 条（cordis_inspect_list/query），D 返回 0；C 从系统上下文读到项目卡 R1，standard 会话 E 回答没有，且 E 的界面没有「特点卡片」页。开关切换没有重建预设或中断会话。子代理开关隐藏由面板单测覆盖，虚拟 DSH 未另建子代理。
- 会话归属审计（2.6.9）：

| 功能 / 状态 | 归属 | 证据与结论 |
| --- | --- | --- |
| 任务卡 task_brief | 每会话投影 deepPtcBrief | 2.6.8 回归验证两个会话各自建卡、完成清空；2.6.9 未改 |
| 深睡眠运行态 | 每会话投影 deepPtcSleep | 运行状态、提问批次与额度按会话；deepSleep 只是 profile 功能开关 |
| 会话卡 / 特点卡 | 每会话投影 deepPtcCards | 卡片工具、发卡状态与投影按会话 |
| skill 卡 | 每会话投影 deepPtcSkills | 已加载 skill 的展示按会话；skill 可见性名单是 profile 偏好 |
| 工具状态 | 每会话投影 deepPtcTools | 重载/停用只改当前会话的工具状态 |
| 深度创造模式 | 每会话投影 deepPtcCreative | 2.6.9 新增；C/D 交叉实测；工具目录与执行守卫读同一状态；子代理不显示开关 |
| 虚拟 DSH | 单实例进程，访问与额度按会话 | 只在创造模式开启的会话可用；额度存在会话自己的状态里 |
| 项目卡片 | 工作区文件 PROJECT-CARDS.md + 每会话投影 deepPtcProject | 文件按工作区根解析；提示词、工具、命令、侧栏页只对 Deep PTC；同工作区其他模式不可见 |
| 项目卡访问范围 | 每会话投影 deepPtcProject | 父/子/同级文件夹选择存在会话记录里，2.6.6 回归覆盖 |
| 子代理交互 | 会话投影 / 每会话记录 | 子代理任务卡、直聊与开关按会话 |
| 预设 revision | 每会话固定 | 创造开关不再触发预设重建；创造工具行常驻 Deep PTC 预设 |
| profile 偏好 | profile 级，按设计保留 | 执行环境/shell、通知、工具兼容与偏好、紧凑目录、skill 可见性、功能开关（深睡眠/卡片） |

- 结论：2.6.9 前确认的运行态跨会话泄漏只有深度创造模式与项目卡提示词，均已修复；其余运行态本来就有会话投影。项目卡是工作区文件，通用文件工具仍可直接读取 PROJECT-CARDS.md，插件只保证提示词、工具、命令与侧栏页不对非 Deep PTC 会话开放。未安装到活动 profile。

- Windows and Node 24: 468 tests (467 passed, 1 skipped) and npm run check passed. New regressions cover two Deep PTC conversations with independent switches, refusal for subagents and non-Deep-PTC conversations, creative tool-catalog filtering and the direct-call guard, project cards limited to Deep PTC in prompt/tool/command/panel, and projection-registration retry. Panel tests confirm the switch sends /deep-ptc-creative and no longer writes profile forms; subagent state hides the switch.
- Virtual DSH (2.6.9 candidate, 2.6.9 preset row): conversation C clicked Deep creative mode and the switch became checked with on:true in the projection cache; new conversation D was on:false; C's deep_ptc_tools search for cordis returned 2 entries (cordis_inspect_list/query), D returned 0; C read project-card R1 from its system context, standard conversation E answered no and its UI had no project-card page. Toggling did not rebuild the preset or interrupt the conversation. Subagent hiding is covered by the panel unit test; no separate subagent was created in the virtual DSH.
- Audit conclusion: before 2.6.9, the runtime state that crossed conversations was deep creative mode and the project-card prompt; both are fixed. The other runtime features already used session projections. Project cards are a workspace file and general file tools can still read PROJECT-CARDS.md; the plugin only keeps the prompt, tool, command and side-panel page away from non-Deep-PTC conversations. Not installed into the active profile.

## 2.6.8 · 2026-12-02

- Windows、Node 24：462 项测试（461 通过、1 跳过）与 npm run check 通过。新增 6 项：一句话任务的建卡提醒与 asksWork、首步提醒在第一次工具调用前出现、投影注册瞬时失败重试、两个会话任务卡互不影响且完成后新任务从 G2 开始、项目卡“已完成任务”满 1000 条后仍能追加、基础人设不含任务卡提示。
- 虚拟 DSH（2.6.8 候选，与发布包同一份代码）：一句话任务「创建 hello.txt」的第一次工具调用是 task_brief，确认任务卡后才写文件；新建会话的第一次工具调用同样是 task_brief；完成过任务的会话再发一句话任务，新目标为 G2，项目卡的已完成任务为 T1–T3。
- 任务卡层验证：提示只来自任务卡 section 与首步提醒；关闭任务卡时 section、context 和工具行都不安装，基础人设没有这段文字。
- 未安装到活动 profile。

- Windows and Node 24: 462 tests (461 passed, 1 skipped) and npm run check passed. Six regressions added: the one-line task reminder and asksWork, the first-step reminder before the first tool call, retrying a transient projection registration failure, two conversations with separate briefs and a new task starting at G2 after completion, the tasks card still accepting an entry at 1,000, and the base persona free of the task-card guidance.
- Virtual DSH (2.6.8 candidate, the same code as the release): the one-line task "create hello.txt" called task_brief first and wrote the file only after the brief was confirmed; a new conversation also called task_brief first; after a completed task, the next one-line task filed G2, and the project cards held T1–T3.
- Task-card layer check: the guidance comes only from the task-card section and the first-step reminder; with task cards off, the section, context and tool row are not installed, and the base persona carries no such text.
- Not installed into the active profile.

## 2.6.7 · 2026-12-01

- Windows、Node 24：456 项测试与 npm run check 通过。更新面板关系树（默认只显示父文件夹、本工作区与子文件夹，同级与更上层的其他文件夹收起后可展开）和深度睡眠说明（运行中与结束后都保持开启前的说明）的用例；新增虚拟 DSH 卡片在安装中不显示状态标签、步骤和测试包说明的用例。
- 虚拟 DSH（2.6.7 候选，不带凭据）实测：注册 top、top/app、top/app/child、top/app/child/deep、top/lib、top/docs；app 会话中标题为「编辑特点卡片作用范围」，默认显示 top → app（本工作区标签）→ child 的折线树和一行「2 个同级文件夹」；展开后 docs、lib 与 child 下的 deep 都以折线挂在各自的上层下面。
- 未安装到活动 profile。

- Windows and Node 24: 456 tests and npm run check passed. The panel tree case (by default only the parent, this workspace and its children; siblings and other folders under higher ancestors fold and open on click) and the deep sleep case (the pre-run description while running and after) were updated; a case was added for the virtual DSH card showing no state badge, steps or test-package line while installing.
- Virtual DSH (2.6.7 candidate, no credentials): with top, top/app, top/app/child, top/app/child/deep, top/lib and top/docs registered, the app conversation showed the title "编辑特点卡片作用范围" and, by default, a line tree top → app (with its tag) → child plus one "2 个同级文件夹" row; opened, docs, lib and deep hung from their parents with connector lines.
- Not installed into the active profile.

## 2.6.6 · 2026-12-01

- Windows、Node 24：455 项测试与 npm run check 通过。新增 9 项（其中两项在去掉对应修复后失败）：被占序号的下一题重新发出、晚到卡片的二次检查，以及关系树的范围与关系、读取规则（本工作区始终可读、子文件夹默认可读与排除、「父文件夹默认不访问子文件夹」）、访问记录校验与折叠、关联卡片只读且总量有上限、同一工作区两个会话各自的选择与 project_cards read、面板关系树的展开与保存、提问卡等待时的会话列表提示点。
- 虚拟 DSH（2.6.6 候选，不带凭据）实测：注册 top、top/app、top/app/child、top/app/child/deep、top/lib 五个工作区；在 app 的深度 PTC 会话里，「访问权限」显示 top（父文件夹）、app（本工作区，勾选且不可取消）、child（子文件夹，默认勾选）、lib（同级文件夹），摘要为「本工作区 + 2 个」；勾选 lib 后变为 + 3 个，打开「父文件夹默认不访问子文件夹的特点卡片」后 child 取消、变为 + 1 个；刷新页面后选择保留；同一工作区新开的第二个会话仍是默认的 + 2 个；展开 child 后显示 deep（更深的子文件夹，默认勾选）；控制台无错误，聊天中不出现命令行。
- 弹窗兜底实测：用真实的 popup.ps1 显示一张内容无法绘制的卡片（进度条比例为非数字），完整渲染在第 159 行抛错后改显示简版提示，未回报 hide，进程正常退出。
- 会话列表提示点按宿主源码核对（会话列表只按待处理交互的 kind 显示「等待回答」，宿主的提问与审批优先级为 0，深度 PTC 用 -1）；虚拟 DSH 不带凭据无法让模型发卡片，未做端到端实测。
- 未安装到活动 profile。

- Windows and Node 24: 455 tests and npm run check passed. Nine regressions added (two of them fail without their fix): re-posting a next question whose number was taken, the second look for a late card, and the family's scope and relations, the reading rule (own workspace always, nested by default and excludable, the "parent doesn't read children" switch), access record validation and folding, read-only linked cards with a total bound, two conversations of one workspace with their own choice plus project_cards read, the panel tree's expansion and saving, and the session-list dot while a question card waits.
- Virtual DSH (2.6.6 candidate, no credentials): with workspaces top, top/app, top/app/child, top/app/child/deep and top/lib registered, the Access tree of a Deep PTC conversation in app showed top (parent), app (this workspace, ticked and locked), child (child, ticked by default) and lib (sibling), summarised as "This workspace + 2". Ticking lib made it + 3; turning on "Parent folders don't read child folders' cards by default" unticked child, giving + 1; the choice survived a page reload; a second conversation in the same workspace still showed the default + 2; expanding child showed deep (deeper child, ticked by default). No console errors, and no command rows in the chat.
- Notice fallback, run for real: popup.ps1 was given a card it cannot draw (a non-numeric meter share); the full render threw at line 159, the minimal notice was shown instead, no hide was reported, and the process exited cleanly.
- The session-list dot was checked against the host source (the list shows "waiting for an answer" from the pending interaction's kind; host questions and approvals rank 0, Deep PTC ranks -1). Without credentials the virtual DSH cannot make the model post a card, so it was not tested end to end.
- Not installed into the active profile.

## 2.6.5 · 2026-12-01

- Windows、Node 24：446 项测试（445 通过、1 跳过）与 npm run check 通过。新增 9 项：工作区归属匹配、嵌套工作区取最长包含匹配、子目录会话归属、无工作区服务时回退、嵌套工作区读隔离、写隔离与面板路径。
- 虚拟 DSH（2.6.5 候选）实测：注册父工作区 A 与子目录工作区 B；B 会话的 project_cards read 返回自己的路径且看不到父卡片，写入只生成 B 的文件、父文件哈希不变；A 会话仍读到自己的卡片。
- 未安装到活动 profile；2.6.5 只发布到 GitHub 与 npm。

- Windows and Node 24: 446 tests (445 passed, 1 skipped) and npm run check passed. Nine regressions added: workspace ownership, the closest enclosing workspace for a nested one, subfolder membership, the fallback without a registry, nested read isolation, write isolation and the panel path.
- Virtual DSH (2.6.5 candidate): with a parent workspace A and a workspace B in its subfolder registered, a project_cards read in B returned its own path and none of the parent's cards; writing there created only B's file and left the parent's hash unchanged; A still read its own cards.
- Not installed into the active profile; 2.6.5 was published to GitHub and npm only.

## 2.6.4 · 2026-11-30

- Windows、Node 24：437 项测试全部通过，npm run check（含实时更新导出检查）通过。新增 3 项：三条提示音中裁剪一条、重命名一条后其余保持原样；设置关闭时拒绝开启深度睡眠、设置打开后无需重装即可开启、设置关闭时仍可关闭；`removeTree` 删除单个文件、只删除顶层链接而不碰其目标、路径不存在时不报错。三项新测试在修复前的代码上均失败。
- 未在 DSH 桌面版中实测；本版只改服务端模块，未改客户端。

- Windows and Node 24: all 437 tests and npm run check (including the live-update export check) passed. Three regressions added: trimming one of three sounds and renaming another leaves the rest unchanged; with the setting off deep sleep refuses to start, turns on without reinstalling once the setting is on, and can still be turned off; `removeTree` deletes a single file, removes only a top-level link without touching its target, and ignores a missing path. All three fail on the code before the fix.
- Not exercised in the DSH desktop app; this release changes server modules only, not the client.

## 2.6.3 · 2026-11-30

- Windows、Node 24：434 项测试（433 通过、1 跳过）与 npm run check 通过。新增 3 项：设置页三个模块的切换与可见性、深睡眠尚未发出提问批次时隐藏「本次任务」、确认卡「其他」备注原文转发。
- 虚拟 DSH（2.6.3 候选）实测：设置页顶部显示「基础设置 / Skill 管理 / 卡片功能管理」三个标签，默认选中基础设置；切换到 Skill 管理只显示 skill 清单与逐项可见性开关，切换到卡片功能管理只显示四个卡片开关；环境选择、深睡眠开关、通知与提示音、外观和诊断都留在基础设置。界面无渲染报错。
- 未安装到活动 profile；2.6.3 只发布到 GitHub 与 npm。

- Windows and Node 24: 434 tests (433 passed, 1 skipped) and npm run check passed. Three regressions added: switching the three settings modules and their visibility, the task dock held while the deep sleep batch does not exist, and verbatim forwarding of the confirmation card's free-text note.
- Virtual DSH (2.6.3 candidate): the settings page showed the three tabs Basic / Skills / Cards with Basic selected; Skills showed only the skill list and its visibility switches; Cards showed only the four card switches; the environment, deep sleep switch, sounds, appearance and diagnostics stayed under Basic. No render errors appeared.
- Not installed into the active profile; 2.6.3 was published to GitHub and npm only.

## 2.6.2 · 2026-11-28

- Windows、Node 24：431 项测试（430 通过、1 跳过）与 npm run check 通过。面板测试改为断言深睡眠说明行只含阶段文本（sleepPhase_running），并显式断言运行目标不再出现。
- 虚拟 DSH（2.6.2 候选）实测：打开深度睡眠模式后，侧边栏说明行显示阶段短语，不含目标、轮次或卡数；开关与深度创造模式区块正常。
- 未安装到活动 profile；2.6.2 只发布到 GitHub 与 npm。

- Windows and Node 24: 431 tests (430 passed, 1 skipped) and npm run check passed. The panel test now asserts the deep sleep row holds only the phase (sleepPhase_running) and that the run objective no longer appears.
- Virtual DSH (2.6.2 candidate): with deep sleep on, the side panel row showed the phase phrase only, with no objective, round or card count; the switch and the Deep creative mode section were unaffected.
- Not installed into the active profile; 2.6.2 was published to GitHub and npm only.

## 2.6.1 · 2026-11-27

- Windows、Node 24：431 项测试（430 通过、1 跳过）与 npm run check 通过。新增 5 项：6 个 step 只有 1 条目录、断点续接复用会话日志里的目录、无会话日志时进程内记忆兜底、空目录不发布、可见性切换只发一条 update；测试假宿主改为真实 pre-step 语义（每步只给本步领取的消息，决策消息写入会话表面）。
- 修复前实测：本机 3 个会话 step 数 = 目录条数（20/20、23/23、72/72），update 全为 false、每份 6330 字符，确认重复副本会随 deriveMessages() 全部进入请求。
- 虚拟 DSH（2.6.1 候选）实测：7 个 step 的会话只有 1 条 skill-catalog（修复前同条件应为 7 条），update=false、24 条、6330 字符；测试会话 session-5d30d268。
- 未安装到活动 profile；2.6.1 只发布到 GitHub 与 npm。

- Windows and Node 24: 431 tests (430 passed, 1 skipped) and npm run check passed. Five new tests: one catalog across six steps, a resumed session reusing the catalog in its log, the process-memory fallback, no catalog while no skill exists, and a single update after a toggle; the fake host now matches the real pre-step semantics (only the step's claimed messages, and every decided message lands on the session surface).
- Before the fix: on this machine three sessions had catalog counts equal to their step counts (20/20, 23/23, 72/72), all update=false, 6,330 characters each, confirming every copy entered the request through deriveMessages().
- Virtual DSH (2.6.1 candidate): a 7-step session held exactly one skill-catalog message (the same conditions produced 7 before the fix), update=false, 24 entries, 6,330 characters; session session-5d30d268.
- Not installed into the active profile; 2.6.1 was published to GitHub and npm only.

## 2.6.0 · 2026-11-27

- Windows、Node 24：427 项测试（426 通过、1 跳过）与 npm run check 通过。新增 4 项：长消息分页读回、部分快照不覆盖缓存、实时清单读取嵌套调用权限、缓存回退保留仅用户调用标记；并扩展现有设置页测试断言「仅用户可调用」标签。
- 本次未另启虚拟 DSH 手测；任务卡集成、设置页路由与 React 组件测试覆盖上述路径。
- 未安装到活动 profile；2.6.0 只发布到 GitHub 与 npm。

- Windows and Node 24: 427 tests (426 passed, 1 skipped) and npm run check passed. Four new tests: paging a long message back to its last line, a partial snapshot not replacing the cache, the live list reading the nested invocation policy, and the cache fallback preserving the user-only flag; the existing settings-page test now also asserts the "user only" label.
- No separate virtual-DSH manual run this time; the task-brief integration, settings route and React component tests cover these paths.
- Not installed into the active profile; 2.6.0 was published to GitHub and npm only.

## 2.5.9 · 2026-11-26

- Windows、Node 24：423 项测试（422 通过、1 跳过）与 npm run check 通过。新增 2 项：配额模块单测（20 起、90 批、结束清零、下一轮重置、文本解析与上限）与深度睡眠集成测试（开启即 20、virtual_uses=60 生成额度卡、答 90 生效、结束后新批次重新 20）。
- 虚拟 DSH（2.5.9 候选）实测：开启深度睡眠后，模型直接调用 virtual_dsh action=start 成功，uses_left 从 20 降到 19，全程没有审批卡；再以 virtual_uses=60 调 deep_sleep action=ask，初始提问批次第一张就是「虚拟 DSH 使用额度」卡（建议 60 次、可改），答 90 后简报显示 starts = «90»。启动时唯一警告仍是宿主自带的 dsh-webhook 缺包，与本插件无关。
- 未安装到活动 profile；2.5.9 只发布到 GitHub 与 npm。

- Windows and Node 24: 423 tests (422 passed, 1 skipped) and npm run check passed. Two new tests: the quota module (seed 20, grant 90, clear at completion, reseed next run, text parsing and cap) and the deep sleep integration (20 on start, virtual_uses=60 adds the quota card, an answer of 90 takes effect, and a new batch after completion reseeds 20).
- Virtual DSH (2.5.9 candidate): after enabling deep sleep, the model called virtual_dsh action=start successfully and uses_left went from 20 to 19 with no approval card; with virtual_uses=60, the initial deep_sleep action=ask batch led with the virtual DSH quota card (suggested 60, editable), and answering 90 made the briefing show starts = «90». The only startup warning was still the host's own missing dsh-webhook package, unrelated to this plugin.
- Not installed into the active profile; 2.5.9 was published to GitHub and npm only.

## 2.5.8 · 2026-11-26

- Windows、Node 24：421 项测试（420 通过、1 跳过）与 npm run check 通过。新增 1 项设置页布局回归：设置根容器 width:100% / min-width:0 / minmax(0,1fr)，skill 行允许收缩，介绍 white-space:normal + overflow-wrap:anywhere，右侧面板的 nowrap 仍只作用于侧栏。
- 虚拟 DSH（2.5.8 候选）实测：打开设置 → 深度 PTC，在 1280×860 的界面里截图；设置页无横向滚动条，skill 介绍完整换行（如 deep-ptc-dsh-plugin-dev 的介绍分成三行），开关与筛选框都在容器内。启动时唯一警告是宿主自带 dsh-webhook 缺包，与本插件无关。
- 未安装到活动 profile；2.5.8 只发布到 GitHub 与 npm。

- Windows and Node 24: 421 tests (420 passed, 1 skipped) and npm run check passed. One new settings-layout regression: the settings root uses width:100% / min-width:0 / minmax(0,1fr), skill rows may shrink, descriptions use white-space:normal + overflow-wrap:anywhere, and the side panel's nowrap stays scoped to the side panel.
- Virtual DSH (2.5.8 candidate): opened Settings → Deep PTC and screenshotted at 1280×860; there is no horizontal scrollbar, skill descriptions wrap fully (for example deep-ptc-dsh-plugin-dev takes three lines), and every switch and the filter stay inside the container. The only startup warning was the host's own missing dsh-webhook package, unrelated to this plugin.
- Not installed into the active profile; 2.5.8 was published to GitHub and npm only.

## 2.5.7 · 2026-11-26

- Windows、Node 24：420 项测试（419 通过、1 跳过）与 npm run check 通过。新增 5 项、替换 2 项为 1 项：虚拟 home 的 junction 清理、任务卡 waiting/完成分支无 undefined、deep-sleep 全生命周期无 undefined、四个 context 与两个 section 的 interpolate:false；#54 的假宿主改为 Cordis 式 Proxy 包装，原测试即可复现并验证监听顺序。
- 复现与修复：#55 在隔离 Electron 环境里先复现 rmSync 跟随 junction 删除真实文件，再验证断开 junction 后目标保留；#51/#53 直接导入宿主模块确认 snapshotJsonValue(blankSleep()) 无效；#54 Cordis 4.1.0 实测 callback 是 Proxy；#52 宿主插值路径与四处 context 已核对。
- 行为变化：#50 的「长会话优化」设置与 content-visibility 已移除；任务卡投影版本 7→8、深睡眠投影版本 1→2，旧冻结缓存读取时丢弃并重建。
- 未安装到活动 profile；2.5.7 只发布到 GitHub 与 npm。

- Windows and Node 24: 420 tests (419 passed, 1 skipped) and npm run check passed. Five new tests and one replacement for two: junction cleanup in a virtual home, no undefined in the task brief's waiting/completed branches, no undefined across the deep-sleep lifecycle, and interpolate:false on four contexts and two sections; the #54 fake host now wraps listeners in a Cordis-style Proxy, so the original test reproduces and verifies the listening order.
- Reproduction and fixes: #55 was reproduced in an isolated Electron tree where rmSync followed a junction and deleted the real file, then verified that unlinking the junction preserves it; #51/#53 imported the host module and confirmed snapshotJsonValue(blankSleep()) is invalid; #54 observed a Proxy callback under Cordis 4.1.0; #52 checked the host interpolation path and the four contexts.
- Behaviour change: the long-session optimisation setting and content-visibility are removed (#50); the task brief projection version goes 7→8 and deep sleep 1→2, so old frozen cache rows are dropped and rebuilt.
- Not installed into the active profile; 2.5.7 was published to GitHub and npm only.

## 2.5.6 · 2026-11-26

- Windows、Node 24：416 项测试（415 通过、1 跳过）与 npm run check 通过。新增 13 项：目录过滤与转义、隐藏项拒绝加载、目录替换与 /手势显式加载、store 校验与去重、设置页开关与保存、路由列表/保存/边界、工具 schema 形状、本地渲染器。
- 本轮验证修掉三个真实问题：工具输出 schema 改用 PTC 支持的 required 数组；webServer 晚于插件挂载时等待服务出现再注册路由；skill store 每次读文件，设置页改动立即对运行中的会话生效。
- 在虚拟 DSH（2.5.6 构建）实测：初始模型目录 24 个 skill；在设置页关闭 deep-ptc-dsh-operations 后，新会话目录变为 23、skill 工具加载报 hidden by the Deep PTC skill settings；恢复后回到 24 且加载成功。设置页逐项开关正常渲染。
- 未安装到活动 profile；2.5.6 只发布到 GitHub 与 npm。

- Windows and Node 24: 416 tests (415 passed, 1 skipped) and npm run check passed. Thirteen new tests: catalog filtering and escaping, refusing a hidden load, catalog replacement and explicit /gesture loading, store validation and de-duplication, the settings switch and save, the route list/save/edges, the tool schema shape, and the local renderer.
- Three real defects were fixed while verifying: the tool output schema now uses the required array form PTC supports; the route waits for webServer instead of registering during apply; and the skill store reads the file each time so a settings change applies to a running conversation.
- In a virtual DSH (2.5.6 build): the initial model catalog held 24 skills; turning off deep-ptc-dsh-operations in settings made a new session show 23 and the skill tool refuse the name with "hidden by the Deep PTC skill settings"; restoring it brought back 24 and the load succeeded. The per-skill switches rendered correctly.
- Not installed into the active profile; 2.5.6 was published to GitHub and npm only.

## 2.5.5 · 2026-11-26

- Windows、Node 24：403 项测试（402 通过、1 跳过）与 `npm run check` 通过。新增 8 项：互动卡一张 40 题、一次 40 张批量卡、确认卡 40 行摘要、特点卡 300 条记录、任务卡 200 条、10 张卡端到端、验收进度状态行、缺验收提醒与中途任务补验收。
- 旧断言按新语义调整：5 题、每批 8 张、每卡 60 条、任务只回显 8 条等旧上限不再成立；提示词快照预算改为按新常量断言。
- 未安装到活动 profile；2.5.5 只发布到 GitHub 与 npm。

- Windows and Node 24: 403 tests (402 passed, 1 skipped) and `npm run check` passed. Eight new tests: 40 questions on one card, a 40-card batch, 40 summary rows on the confirmation card, 300 items in a project card, 200 items in the task brief, a 10-card end-to-end batch, the acceptance progress line, and the missing-check reminder with a mid-task acceptance addition.
- Older assertions moved to the new semantics: the 5-question, 8-card, 60-item and 8-newest-task limits no longer hold, and the snapshot budget asserts against the new constant.
- Not installed into the active profile; 2.5.5 was published to GitHub and npm only.

## 2.5.4 · 2026-11-25

- Windows、Node 24：391 项测试（390 通过、1 跳过）与 npm run check 通过。面板测试改为断言「深度睡眠」与「深度创造模式」同款开关（role=switch、aria-checked、命令 on/off）；新增 0 项。
- 在虚拟 DSH（DSH 0.2.2-rc.5）里截图确认侧边栏两个开关并排的样式，用户确认后发布。

- Windows and Node 24: 391 tests (390 passed, 1 skipped) and npm run check passed. The panel test now asserts the Deep sleep switch uses the same switch as Deep creative mode (role=switch, aria-checked, on/off commands). No new tests.
- A virtual DSH (DSH 0.2.2-rc.5) screenshot confirmed the two switches side by side; published after the user's approval.

## 2.5.3 · 2026-11-25

- Windows、Node 24：391 项测试（390 通过、1 跳过）和 `npm run check` 通过。新增覆盖：深度睡眠状态机（开关、确认、调整、重开、续开）、批次卡片一次性投递、确认卡启动与拒绝、运行中新消息重开、开关关闭暂停/再开续跑、提示词分区；面板新增深度睡眠开关的渲染与命令调用。
- 检查脚本新增两条防回归断言：预设里每个 Deep PTC 行都必须在 `lib/` 有同名模块、并在 `package.json` 的 exports 白名单里（缺一即整预设退回安全模式）。
- 在虚拟 DSH（DSH 0.2.2-rc.5，DSH 桌面端同版本宿主）用真实模型实测：插件按 2.5.3 加载，预设不再退安全模式（deep_sleep、task_brief、project_cards、ask_user 四个工具都在）；侧边栏「深度睡眠」开关连续开关四次，状态都正确；打开后模型把 4 个问题拆成 2 张卡（第 1/2、2/2 张），全部作答后模型一次性收到合并回答；确认卡渲染目标/版式/排序/说明来源/验收/交付六行摘要，点「满意，开始」后宿主创建 goal（界面出现「进行中的目标」），模型自行写完 目录.md、逐条自检、把验收标为 1/1 并结束运行，过程中没有再问过用户；深度睡眠开启期间任务卡不再逐条要求确认。
- 未在真机验证：Windows 桌面弹窗；跨多轮的长时间续跑（本次任务在一轮内完成，续跑机制由宿主 goal-round-driver 提供并有单元测试覆盖）；运行中关掉再打开续跑（单元测试覆盖，界面只验证了开关本身）。

- Windows and Node 24: 391 tests (390 passed, 1 skipped) and `npm run check` passed. New coverage: the deep sleep state machine (switch, confirm, revise, reopen, resume), one-shot delivery of a multi-card batch, the confirmation card starting or refusing the run, a message during the run reopening the brief, the switch pausing and resuming the run, and the prompt sections; the panel test renders the new switch and calls its command.
- The checks gained two regressions: every Deep PTC preset row must have a matching module in `lib/` and an entry in the package's exports map (one missing either falls the whole preset back to safe mode).
- In a virtual DSH (DSH 0.2.2-rc.5, the same host version as the desktop app) with a real model: the plugin loaded as 2.5.3 and the preset no longer fell back to safe mode (deep_sleep, task_brief, project_cards and ask_user were all present); the side-panel switch went on and off four times with the right state each time; turning it on made the model split four questions into two cards (Card 1/2 and 2/2), and the answers reached it once, together, after the last card; the confirmation card rendered the six summary rows (goal, format, order, description source, acceptance, deliverable), and pressing "satisfied, start" created the host goal (the UI showed the running objective); the model then wrote 目录.md, checked it line by line, marked acceptance 1/1 and ended the run without asking anything; while the mode was on the task brief was filed without item-by-item confirmation.
- Not verified on a real device: the Windows desktop notice; a long run across many rounds (this task finished in one); pausing and resuming a live run from the switch (covered by unit tests).

## 2.5.2 · 2026-11-24

- Windows、Node 24：377 项测试（376 通过、1 跳过）和 npm run check 通过。新增音频存储与路由 3 项、设置页 1 项；真实 HTTP 走通上传、保存、Range 播放、改名、裁剪、删除；PowerShell 播放器冒烟通过（有效 wav 播放、坏路径记录失败）。
- 卡片按钮一次性：keep 卡片点击一次即结算、二次点击被拒绝，已由自动化测试覆盖。
- 未在真机验证：桌面弹窗的实际音量与片段听感、浏览器上传大文件的手感。

- Windows and Node 24: 377 tests (376 passed, 1 skipped) and npm run check passed. New coverage: 3 sound store/route tests and 1 settings page test; a real HTTP round trip of upload, save, range playback, rename, trim and delete; a PowerShell player smoke test (a valid wav plays, a missing file is reported).
- One-shot card buttons: a kept card settles after one press and a second press is refused; covered by automated tests.
- Not verified on a real device: the audible volume and clip of the desktop notice, and a large browser upload.

## 2.5.0 · 2026-11-23

- Windows、Node 24：372 项自动化测试和 `npm run check` 通过。
- 在 DSH 0.2.2-rc.5 的虚拟 DSH 中用真实模型实测：右下角弹窗作答；模拟的 DSH Go 客户端收到原生提问、作答和撤回；子代理直接对话、卡片回答和内部卡片送达主代理；模型申请 3 次虚拟 DSH、卡片改为 2 次后完成启动、重启、停止、再启动、再停止，以及对话和界面读取。
- DSH Go 视图通过其官方检查器，未在真机上验证。#45 以人为构造的半像素高度验证对齐，未做原始抖动的前后对比。

- Windows and Node 24: all 372 automated tests and `npm run check` passed.
- With a real model in a virtual DSH on 0.2.2-rc.5: answering in the notice; a stand-in DSH Go client receiving, answering and losing native questions; direct subagent talk, its cards and the internal card reaching the parent; a request for 3 virtual DSH uses changed to 2 on the card, then start, restart, stop, start, stop, plus chat and reading the interface.
- DSH Go views pass its own checker; no real phone was used. #45 was checked with a constructed half-pixel height, not by comparing the original flicker.

## 2.4.2 · 2026-11-21

- Windows、Node 24：332 项自动化测试通过，`npm run check` 通过。测试覆盖拦截子代理提问和审批、保留代理间消息、校验任务下发对象以及只读任务卡和输入区。
- 在独立 DSH 0.2.2-rc.5 实例核对主代理下发的任务和子代理回报均写入收件方记录，发送者身份正确。消息由测试夹具触发。

- Windows and Node 24: all 332 automated tests and `npm run check` passed. Coverage includes blocking child questions and approvals, preserving agent messages, validating assignment recipients, and rendering the read-only card and composer.
- In an isolated DSH 0.2.2-rc.5 instance, the parent assignment and child report appeared in their recipients' journals with the correct sender. A test fixture sent both messages.

## 2.4.1 · 2026-11-21

- Windows、Node 24：328 项自动化测试通过，`npm run check` 通过。后台任务测试改为覆盖：不足 1.5 秒的任务不显示、首次看到时已结束的任务不弹出、按开始时间排序、超过 4 条时的「另有」行、标题行计数与失败数、点击查看最近结束的任务，以及宿主在运行中移除的任务以「已结束」原位停留。
- DSH 桌面版 0.2.2-rc.5：让模型依次运行三条 echo 与 sleep 4/6/8。快速命令不再出现在列表里；运行较久的任务在 1.5 秒后出现，结束后变为「已完成」或「已结束」停留约 4 秒再离开；标题行始终是一行；点击「已结束」展开最近任务。执行环境四个按钮完整显示。

- Windows and Node 24: 328 automated tests and `npm run check` pass. The background job tests now cover hiding jobs under 1.5 s, not popping in jobs already finished when first seen, start order, the overflow line past 4 rows, header and failure counts, the recently finished list, and a job the host drops while running staying briefly as ended.
- DSH desktop 0.2.2-rc.5 with three echo commands and sleep 4/6/8: quick commands no longer appear; longer jobs appear after 1.5 s, turn completed or ended and stay about 4 s before leaving; the header stays one line; clicking the finished count opens the recent jobs. All four environment buttons show in full.

## 2.4.0 · 2026-11-21

- Windows、Node 24：328 项自动化测试通过，`npm run check` 通过。新增测试覆盖展示卡分组（回复文字、交互卡和新一轮会断开分组）、同一张卡内逐条审批、退回后原卡等待重拟、「其余全部按此设置」、完成与放弃归档、模型在验收未勾完时不能归档、归档后原话不再参与覆盖检查、T 编号记录的读写与只给模型最近 8 条，以及输入框上方的任务条。
- DSH 桌面版 0.2.2-rc.5（deepseek-flash）实测两个任务：6 条与 5 条条目在同一张卡里逐条出现，确认后 2 秒内显示下一条；「其余全部按此设置」后审批卡收成一行，任务出现在输入框上方并可展开勾选；模型连续发出的两张展示卡并排；模型调用 complete 与点击「完成并归档」都写入了 T 编号并留下可收起的回执；特点卡片页显示本次任务与过往任务。测试中发现并修复：模型在验收未勾完时归档、自拟问题时看不到条目原文、展开的任务条被输入框遮挡。测试写入的 T 记录已从工作区删除。

- Windows and Node 24: 328 automated tests and `npm run check` pass. New tests cover display card grouping (broken by reply text, interactive cards and new turns), item-by-item review in one card, waiting in place for a redraft, confirming the rest, completing and dropping tasks, refusing a model completion with open acceptance items, leaving archived messages out of coverage, the T record with only the newest 8 in the prompt, and the task bar above the composer.
- DSH desktop 0.2.2-rc.5 (deepseek-flash), two tasks: 6 and 5 items appeared one by one in a single card, the next within 2 seconds of each decision; after confirming the rest the review folded to one line and the task appeared above the composer, expandable and checkable; two display cards posted in a row paired up; both the model's complete and the Complete and archive button recorded a T entry and left a foldable receipt; the Project cards view showed the current and past tasks. Found and fixed during the run: completion with open acceptance items, a hidden item text under model-written questions, and the expanded task bar under the composer. The test T entries were removed from the workspace.

## 2.3.4 · 2026-11-21

- Windows、Node 24：322 项自动化测试通过。测试覆盖候选版本选择、过期审批、提案合并、退回重拟和逐张询问。
- 使用 DSH 0.2.2-rc.5 的 Web 界面与预设候选内容实测：分别选择第二个任务版本和第二个项目版本，核对任务条目与 PROJECT-CARDS.md 的实际内容，刷新后所选答案仍在原位。自填意见后的修订稿单独询问。

- Windows and Node 24: 322 automated tests passed, covering candidate selection, stale approvals, rebasing proposals, revisions and sequential review.
- Browser checks on DSH 0.2.2-rc.5 used fixture-authored drafts. Selecting the second task and project options wrote the corresponding content and kept the decisions visible after reload. Custom feedback led to a separate review of the revised draft.

## 2.3.0 · 2026-11-20

- Windows、Node 24，306 项自动化测试通过，`npm run check` 通过。新增测试覆盖环境复制（不含会话与记忆）、残留目录清理、启动参数、桌面版 CLI 查找、侧栏命令、`virtual_dsh` 工具与审批（每个对话一次）、状态推送和对话记录摘要。
- DSH 桌面版 0.2.2-rc.5：用户从侧栏启动虚拟 DSH，插件、Skill 与设置和真实环境一致；停止按钮确实结束进程，再次启动得到全新实例。模型操作虚拟 DSH 的功能由用户试用，未发现问题。
- 通过 Web API 在未登录的虚拟 DSH 中发起对话：会话创建、消息送达和事件读取正常，该轮以模型请求错误结束，符合预期。新侧栏布局在桌面版中截图核对。

- Windows, Node 24: 306 automated tests and `npm run check` pass. New tests cover environment mirroring without sessions or memory, sweeping leftovers, launcher arguments, desktop CLI lookup, the panel command, the `virtual_dsh` tool with one approval per conversation, status pushes and transcript summaries.
- DSH desktop 0.2.2-rc.5: the user started the virtual DSH from the side panel with the same plugins, skills and settings; Stop ended it and a new start was fresh. The user also tried the model-driven controls without finding problems.
- A test conversation through the Web API in a signed-out virtual DSH created the session, delivered the message and read the events; the turn ended with the expected model request error. The compact panel was checked in the desktop app.

## 2.2.0 · 2026-11-20

- Windows、Node 24，296 项自动化测试通过。客户端构建一致性和 10 种环境组合通过检查。
- 真实 DSH 0.2.2-rc.1 分别以普通深度 PTC 和深度创造模式加载。六篇新增 Skill 的正文和示例可读取，创造工具按开关挂载。
- 两个独立 Web 预览并行运行，一个测试插件使所在进程以退出码 37 终止后，另一实例仍返回 HTTP 200。Chrome 加载了打包插件的客户端。
- 科学图表生成器的 SVG、CSV 和结果卡片使用同一组数据；办公生成器的 Excel 与 Word 汇总值一致。前端示例在 Chrome 验证了延迟响应、错误恢复和窄屏布局。此次验证未测真实模型的汇报频率。

## 2.1.0 · 2026-11-19

Windows、Node 24 与 DSH 桌面版 0.2.2-rc.5（deepseek-flash），285 项自动化测试通过，`npm run check` 通过。

| 场景 | 观察 |
| --- | --- |
| 杂乱的出行请求（目标、约束、验收与客套话混在一条） | 模型在作答前主动整理出 9 条，覆盖 10/10 段；对「1500 是否两人合计」记为推断，并在回答里说明这个假设。 |
| 确认并精简后追问 | 会话日志中原话节点被 `replace` 为替身，原事件保留；后续回答仍遵守预算和饮食约束。 |
| 防偷懒提醒 | 模型首次调用出错、尚未整理时触发一次提醒。 |
| 提问卡回答 | 模型收到 `[Card answer: …]` 加 `city = philadelphia «费城»` 的结构化消息；聊天显示为一行。 |
| 工具参数 | 修复前 `ask_user` 等工具在 SDK 中为 `unknown`，一次提问卡花 2 分 31 秒试参数；修复后首次调用成功。 |
| 缓存 | 任务卡改走上下文快照前后，同一对话每次更新的未缓存输入：18,769 / 18,389 / 18,477 → 2,635 / 647 / 597；第 1 轮结束时上下文 69.4k → 32.7k。精简原话会让其后的前缀重算一次（本例 12,490）。 |

以上为单次实测个例，不代表模型稳定的成功率。

- Windows, Node 24, DSH desktop 0.2.2-rc.5 (deepseek-flash): 285 automated tests and `npm run check` pass.
- Live: the model filed a scattered request before answering (10/10 clauses covered), condensing replaced the message node while keeping the original event, card answers arrived in the structured form, the card tools' arguments are typed again, and moving the brief into the context snapshot cut uncached input per update from about 18,500 to 600–2,600 tokens. Single observed runs, not a success-rate evaluation.

## 2.0.0 · 2026-11-18

Windows、Node 24 与 DSH 0.2.2-rc.1，263 项自动化测试通过。隔离宿主验证了面板子代理提问、接收回答、提交提案及面板审批，也验证了 PowerShell、WSL、受限调用拒绝、第三方工具替换和预设降级。

通过 DSH 的 deepseek-account 路由使用 deepseek-flash（high）运行临时项目。以下为个例观察。汇报间隔按宿主提交助手消息的时间计量，包含工具等待，不代表流式界面首字延迟。

| 场景 | 观察 |
| --- | --- |
| 空设定项目 | 模型主动提问并生成带选项的仓库诊断卡；首问涉及当前任务方向，用户未回答，未产生获批设定。 |
| 排查空输入错误 | 一次运行有 6 条可见助手消息，最长记录间隔约 12.7 秒。实际验证空输入与普通输入并生成结果表。 |
| 三个版本的延迟 | 实际展示 48、35、29 ms，使用指标、条形图和表格，指出 v3 最快。 |
| 格式选择 | 早期运行使用宿主提问工具，在无人回答时等待约 120 秒。补充非阻塞卡片调用示例后，同一问题复测生成两按钮选择卡，约 24 秒交回控制。该次 4 次工具调用仅有最后一条可见文字，汇报提醒仍依赖模型执行。 |
| 修改已有功能 | 在修复空数组之前引用 F1，并在同一张结果卡汇总新行为和非空均值的回归验证。个别首条汇报使用英文。 |

复测入口为 `node scripts/check-parity.mjs live`，需设置 `PTC_RUNTIME_MODULES` 并有可用的 DSH 登录。可附加 setup、investigation、display、choice、regression 仅运行选定场景。每次生成新的临时工作区和结果 JSON。

## 1.9.9 · 2026-11-17

- Windows、Node 24.18.0：258 项自动化测试通过。验证过期卡片按钮、卡片设置关闭、项目文件外部修改、保留 Markdown 和未提交草稿、按需 Skill 样板及预设恢复。
- 实际 DSH 0.2.2-rc.1（隔离配置）：从卡片入口执行真实 PowerShell 和 WSL Bash 命令，验证宿主策略拒绝以及受限 WSL 拒绝。通过项目卡片命令创建设定、调用工具提出修改，再从宿主命令审批。核对工具作用域、预设声明更新、兼容降级与第三方工具按需加载。工具替换覆盖 Shell、非 Shell 工具、宿主继承与后加载的模拟提供者。
- 界面交互由客户端组件测试覆盖。上述宿主测试无需模型调用。此轮未验证 macOS 或 Linux 的原生桌面交互，也未评估提示词改写对模型任务成功率的影响。

- Windows, Node 24.18.0: 258 automated tests passed. Coverage includes stale buttons, the conversation-card switch, external file edits, Markdown and draft preservation, on-demand skill examples, and preset recovery.
- Installed DSH 0.2.2-rc.1 (isolated profiles): card commands ran in PowerShell and WSL Bash, honored host policy, and refused confined WSL execution. Host commands and the project tool covered settings creation, proposal and approval. Composition checks covered tool scope, upstream refresh, fallback and on-demand external tools. Tool overrides covered a shell, a non-shell tool, inherited registrations and a stand-in provider loaded later.
- Client behavior was verified with component tests; host checks required no model calls. Native macOS/Linux desktop interaction and model task success after the prompt rewrite were outside this run.

## 历史记录 / Earlier releases

> 1.9.5 启动与特效性能：210 项自动化测试及结构检查通过。新增覆盖：宿主服务永不就绪时 apply() 立即返回；预设仍在后台发布；深度 PTC 的 resolve 会等到首次发布完成，其他预设不等待；两个深度 PTC 会话之间切换时特效属性不被摘除；特效样式不包含宿主配色变量、字体、全站控件规则或通配元素规则。在本地 DSH 0.2.2-rc.1 测试 profile 中：启动正常，预设注册；开启特效时宿主变量（背景、文字、字体）与关闭时一致；4 个深度 PTC 会话之间切换，特效属性翻转 0 次。浏览器窗格处于隐藏状态，页面不渲染，因此未测量切换耗时。
> Version 1.9.5 startup and effects performance: 210 tests and structural checks pass. New coverage: apply() returns at once when host services never become ready; the preset still publishes in the background; a Deep PTC resolve waits for the first publication while other presets do not; switching between two Deep PTC conversations never removes the effects attribute; the effects stylesheet contains no host colour tokens, fonts, page-wide control rules or universal rules. In a local DSH 0.2.2-rc.1 test profile, boot succeeded and the preset registered; host background, label and font variables were identical with effects on and off; moving among four Deep PTC conversations flipped the effects attribute 0 times. The browser pane was hidden, so the page did not render and switch timing was not measured.

> 1.9.4 胶囊位置与面板宽度：205 项自动化测试及结构检查通过。新增覆盖：默认位置、dsh-claude-style 下胶囊移入工具栏且两处胶囊控制同一面板、隐藏后右侧栏引导出现并可打开面板、位置偏好持久化、左边缘拖动/方向键/双击调整宽度及上下限、右下角挂件留白。在本地 DSH 0.2.2-rc.1 测试 profile 中实测：拖动后面板由 280px 变为 482px，对话区边距同步，宽度被记住；用 claude-style 的页面标记模拟时，胶囊与模型选择器、发送按钮同处一行；窄屏浮动面板保留拖动边缘；客户端无本插件报错。未与 dsh-claude-style、dsh-whale-widget 实际同装运行；10 个界面插件为发布包静态核对，见 [协作说明](COMPATIBILITY.md)。
> Version 1.9.4 capsule position and panel width: 205 tests and structural checks pass, covering default placement, the toolbar capsule beside dsh-claude-style controlling the same panel, the sidebar guide entry when hidden, remembered placement, edge drag/keys/double-click resizing with bounds, and the corner-widget inset. In a local DSH 0.2.2-rc.1 test profile, dragging widened the panel from 280px to 482px with the conversation margin following and the width remembered; with dsh-claude-style's page marker simulated, the capsule shared the toolbar row with the model selector and send button; the floating panel kept its resize edge; no client errors from this plugin. dsh-claude-style and dsh-whale-widget were not installed alongside; the ten UI plugins were reviewed statically from their published packages.

> 1.9.3 界面调整：201 项自动化测试及结构检查通过。输出文件按钮覆盖普通/折叠列表、所属会话、相对/Windows/UNC 路径、中文及特殊字符、旧版预览接口和打开失败后的恢复。另使用真实 DSH Desktop 0.2.2-rc.2 文件地址解析器确认四类路径可由当前面板的打开函数正确还原。子代理行保留状态指示与辅助阅读标签，可见内容仅为名称和同一行右侧的用时。未做整窗目视验收。
> Version 1.9.3 UI changes: 201 tests and structural checks pass. Output-opening coverage includes folded entries, owning sessions, path encodings, the older viewer API and failure recovery. The actual DSH Desktop 0.2.2-rc.2 file-address parser correctly decodes four path cases generated by the current panel opener. Subagent rows retain indicators and accessible state labels, with only the name and right-aligned duration visible. No full-window visual review was performed.

> 2026-11-12 插件协作验证：已发布包的实际注册代码在隔离服务上下文中注册 DrawAI 0.4.6 的 19 个工具、归藏设计 0.1.4 的 2 个工具和 Agentero host 0.1.8 的 5 个工具。使用桌面宿主 0.2.2-rc.2 的实际参数校验器及 TypeScript / Python SDK 渲染器，26 个工具的发现和选用路径通过。7 条技能全文读取通过；DrawAI 临时文件的读→改→回读、SVG 导出及旧 revision 拒写通过。修复前连续三次旧 revision 拒写会误隔离改图工具；通用分类修复后文件保持不变、工具仍可用，最新 revision 写入通过。新增两项回归测试，全部 199 项通过。context 为源码接口核对。完整来源、版本和未验证项目见 [协作说明](COMPATIBILITY.md)。未做浏览器/模型/外部 CLI/视频端到端验证。
> Plugin workflow verification: 26 actual published tool definitions passed isolated registration, host 0.2.2-rc.2 schema validation, Deep PTC selection and both host SDK renderers. Seven skill contents, DrawAI read/edit/readback and SVG export passed. Three stale-revision rejections reproduced incorrect quarantine before the generic conflict-classification fix; afterwards safe rejection and a fresh-revision write passed. All 199 tests pass, including two new regressions. Context received source review. See the linked report for versions and limits; no browser, model, external CLI or video end-to-end test was performed.

> 2026-11-12 的本地修订通过 197 项自动化测试。新增覆盖独立侧边面板的收起、缩放和原生侧栏全屏避让，空白会话选择 Deep PTC 后的工具门禁与 Skill 投影，以及通用 SSH / DSH Go 资料复制。本机 DSH Desktop 0.2.2-rc.2 的实际选择方法允许空白会话切换，并拒绝首轮已开始后的切换。新布局尚未做整窗目视验证，也未连接真实 SSH 主机或手机。
> The local revision on 2026-11-12 passes 197 tests, including side-panel collapse, resizing and fullscreen avoidance, command gates and skill state after blank-session selection, and SSH / DSH Go information copying. The installed DSH Desktop 0.2.2-rc.2 selection method accepts blank-session changes and refuses them once a turn has started. The new layout has no full-window visual check, and no real SSH host or phone was connected.

> 1.9.0 在 Windows 和 Node 24 上通过 191 项自动化测试，新增输出文件与 SSH 记录、应用商店 PowerShell 识别、安全模式判定、右侧栏页签和设置页。另在隔离的测试 profile 中启动 DSH 0.2.2-rc.1 Web 界面实测：设置左导航只有一个「Agent 预设」并新增「深度 PTC」页；模式选择器显示本地化名称与当前环境；右侧栏引导页列出「深度 PTC」，页签内容完整；胶囊位于输入区停靠位，点击可展开已收起的右侧栏；右侧栏全屏时胶囊被遮住，不再悬浮；客户端无本插件报错。未在测试中发送消息，因此输出文件与 SSH 记录的实际写入只由自动化测试覆盖。下方保留 1.7.3 的桌面实测记录。
> Version 1.9.0 passes 191 automated tests on Windows and Node 24, adding output-file and SSH activity, Microsoft Store PowerShell discovery, safe-mode diagnosis, the right sidebar tab and the settings page. A DSH 0.2.2-rc.1 Web UI run in an isolated test profile confirmed one Agent presets entry plus the new Deep PTC page in settings, the localized preset label with its environment, the Deep PTC tab on the right sidebar guide with complete content, the capsule in the composer dock opening a collapsed sidebar, the capsule covered rather than floating over a fullscreen sidebar, and no client errors from this plugin. No message was sent, so recorded outputs and SSH activity are covered by automated tests only. The desktop audits below document 1.7.3.

日期 / Date: 2026-11-05。测试宿主：Windows 桌面 DSH 0.2.2-rc.1 + WSL Ubuntu、Node 24。此版本是测试样本，运行时不据此固定工具清单。

## 中文

本版修复官方工具被旧隔离记录误拦、工具来源缓存不更新、暂停检测误判、缺失可执行程序误分类、大 schema 无法加载、适配失败后残留部分注册，以及重载按钮依赖缺失和网关返回结构处理错误。官方预设优先从运行宿主公开注册表读取，接口不可用时查找实际安装声明；仅最终兜底使用快照并告警。声明变化自动更新新预设，不强切换旧会话。

| 检查 | 汇总结果 |
| --- | --- |
| 自动化回归 | 77 项全通过；暂停检测另含 125 条断言用例，0 不符 |
| 官方适配 | 隔离宿主实际提供的 28 个官方工具身份、参数和可见性对照通过；官方工具不隔离，来源不明工具保留可用 |
| 动态更新 | 运行中改变官方声明，新增能力自动进入新预设；旧作用域保持不变。公开注册表变更与来源缓存刷新测试通过 |
| 降级与协作 | 可选模块/服务缺失、外部插件故障、自身适配失败时，官方 PTC 保持可用；部分注册回滚、大 schema 完整披露通过 |
| 桌面实测 A | 日志记录 43 次调用、19 种工具（含目录入口）。文件、图片、搜索、shell、job、联网和目标工具正常；4 次有意读取不存在文件失败后，官方 read 仍正常 |
| 桌面实测 B | 普通 subagent、fork、代理列表、限时提问正常；自有 WSL job 取消后 Linux PID 已消失。对子代理 UUID 使用 teammate 通信接口不满足前置条件，按此记录，不归因插件故障 |
| 真实插话 | 自动在真实命令开始约 1 秒后发送消息，调用约 2 秒后返回后台 job，原命令继续并完成；区别于伪造事件的单元测试 |
| 重载按钮 | 实际桌面点击成功，界面和会话命令日志均确认；不触发模型调用、不终止后台任务 |
| 打包 | 干净目录中在宿主依赖图下加载通过；交接文档与原始审计数据不进入发行包 |

边界：静态暂停检测不是完整语言解释器，未知时长放行；任意 `run_code`、同步子进程和长 workflow 内部等待不能保证被插话提前结束，应使用受管理的后台任务。`wsl -- sleep 20` 的实际暂停仍被拒绝。实际桌面未提供 workflow；未为测试创建真实定时任务/工作树，未在 macOS 真机执行。报告不宣称穷尽所有 bug 或全部第三方插件组合。

## English

The release fixes stale official-tool quarantine, source-cache refresh, false pause detection, missing-executable classification, oversized schema disclosure, partial registration rollback, and the composer's reset dependency/response handling. It prefers the running host's public PTC registry, discovers installed declarations as fallback, and warns before using a bundled snapshot. Changed declarations refresh new generations without switching leased sessions.

77 regression tests pass, including a 125-case pause table. Actual-host comparison covers the 28 official capabilities and their identity, schema and visibility. Missing optional services, incompatible plugins and adapter failures preserve official operation. Live declaration changes and registration rollback pass.

Desktop audit A records 43 calls across 19 tool names, including the directory; four intentional missing-file reads do not disable official read. File/image/search/shell/job/web/goal operations succeed. Audit B covers subagents, fork, lists and timed questions; cancelling the owned WSL job removes its Linux PID. Teammate-only communication with a subagent UUID is recorded as an unmet precondition, not a plugin defect.

A real interjection sent about one second after command start releases its foreground wait about two seconds later; the job continues and completes. The actual composer reset button and command log both confirm success. Clean-package loading passes; private handoffs and raw session logs are excluded.

Limits: static pause detection is not a full interpreter; unresolved waits pass through. Arbitrary run_code/synchronous/workflow waits cannot guarantee early steering. Use managed jobs. The real `wsl -- sleep 20` pause remains blocked. No workflow was exposed in the desktop session; live schedules/worktrees and native macOS were not exercised. This is bounded coverage, not a universal defect-free claim.
