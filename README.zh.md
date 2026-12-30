# Evolve PTC 0.6.3

[English](README.md) · [下载与界面预览](https://github.com/kkdykksk/dsh-evolve-ptc/actions/workflows/check.yml?query=branch%3Afeat%2Fevolve-deep-3.5) · [真机验收清单](docs/LOCAL-ACCEPTANCE.zh.md) · [开发说明](docs/INTEGRATION.md)

在一个 **进化 PTC** 会话内使用任务卡、Deep Group、Skill、虚拟 DSH，以及 Evolve 的开发账本、纠错规则、证据和交接。内置引擎基于 [Deep PTC 3.7.0](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/tree/1b78b31ee055f9cde9ae7e270f1bf1b3664f2347)。桌面插件只注册一个 `evolve-ptc` 预设和一个 `evolve-ptc-settings` 配置入口。

## 安装或升级

首次打开桌面版时会看到一次常用设置提醒。会话右侧栏的「Deep Group → 子代理与协作」可调整最大并发（默认 4，受 DSH 上限限制）和子代理权限（默认只读咨询）。在「设置 → 进化 PTC」可调整执行环境、前台命令转后台阈值、台账保留天数及是否自动保留已加载的 Skill。提示只展示默认值，保留已保存的配置。更新后首次启用会再次提醒。

1. 备份当前配置、会话、Evolve 数据和项目卡。建议先在新的测试配置中安装。0.5.0 双预设已合并，原 Evolve 预设和配置标识保持不变。旧 `deep-ptc` 会话与独立设置不会自动迁移，请保留原配置以便继续处理或回退。
2. 选择目标提交对应的绿色 [Evolve checks](https://github.com/kkdykksk/dsh-evolve-ptc/actions/workflows/check.yml?query=branch%3Afeat%2Fevolve-deep-3.5)，下载并解压 `evolve-ptc-packages`。按照 `SHA256SUMS` 检查选中的文件。
3. **桌面版**在插件管理器导入 `desktop/dsh-evolve-ptc-0.6.3.tgz`。**dsh-TUI** 单独安装 `terminal/dsh-evolve-ptc-0.6.3-tui.tgz`。两个包都包含后端。同一配置只启用一份，请勿同时启用原版 Deep，以免事件和路由冲突。
4. 重启 DSH，桌面版刷新页面，新建 **进化 PTC** 会话。打开设置，搜索 `taskSystem`，按 Enter 定位任务系统。如果只显示旧表单，检查正在运行的插件版本、配置表单服务和宿主日志。

适用于 0.3.0-rc.1 起的 DSH RC 版本，Node.js 须满足 `^24.22.3 || >=26.13.1`。如使用目录链接安装，请保留源码目录。回退时停用新版并恢复备份。

也可在桌面版使用插件工具，将路径替换为实际的绝对路径。

```js
plugin_manager({ action: "install_bundle", target: "C:/path/desktop/dsh-evolve-ptc-0.6.3.tgz" })
```

## 确认前看执行计划

新任务卡会提示模型用你的语言填写 **执行步骤**（S，按顺序列出 2–6 项）和 **交付物**（D，列出 1–3 项内容与形式）。两组都标为预览。点「需要修改」可以给单独一项留言。终端用户可选「查看逐项内容」。

确认后可在约定范围内微调。改变方向或范围需要在调整卡上重新征得同意。只有目标和验收项需要逐项提供通过证据。旧卡无须补填。独立的 `evolve_task` 文件清单不受影响。

## 找到需要的功能

| 设置页 | 用途 |
| --- | --- |
| 基础设置 | 执行环境、可用 Shell、WSL 发行版、深度创造、虚拟 DSH、Deep Group、通知、提示音、外观和诊断 |
| Skill 管理 | 压缩时自动保留、筛选、刷新、模型可见性与锁定依赖。隐藏后已进入上下文的正文仍保留 |
| 卡片功能管理 | 对话卡片、提问卡、任务系统、深度睡眠、项目卡提案、DSH Go、通知内作答和特点卡片 |
| Deep Group | 纯文本 CLI 辅助、成员评分、成本、备注、领域能力和可执行文件路径 |
| 开发与纠错 | 运行诊断、前台超时、插话、轮询、纠错阈值、规则、账本、插件工作区、快照与回滚 |

搜索框支持显示名或配置键，如 `deepSleep`、`groupCliPaths` 和 `hardBlockAfter`。Enter 跳转，Esc 清空，标签栏支持左右方向键与 Home、End。切页保留草稿。环境、CLI 路径、成员评分和开发表单单独保存。若其他窗口先改了配置，请核对草稿并重新载入。现有会话和后台命令沿用原执行环境。

### 设置开了，为什么工具还没出现

在「开发与纠错」查看最近成功注册的提问和任务工具，点击刷新核对。卡片开启时可见 `ask_user` 与 `task`，关闭提问卡后通常为 `ask_user_question`。若有差异，请依次检查父开关、工具覆盖、宿主注册错误、安全模式和同配置中其他 Deep 插件。诊断显示最近注册的预设，已有会话可能仍使用上一代。切换执行环境后请新建会话确认。

## 完成一次开发任务

试着提出“修复空输入崩溃，先给我任务卡，验收包含回归测试及运行结果”。核对原生 `task` 卡后确认开始。关闭上层开关会暂时停用依赖项，恢复时保留原选择。关闭提问卡后由 Evolve 的限时 `ask_user_question` 接管，除非已禁用该工具。

在会话的 Deep Group 面板勾选允许使用的 CLI 或 DSH API 模型，指定权限和并发。评分和纯文本选项不授予子代理权限。OpenCode 支持 Plan 讨论、授权后 Build 执行，不用于严格只读咨询、摘要或自动审查。仅向已授权的 CLI 提交可共享内容。安装 CLI 或换账号后可手动刷新。持续暂停时先回答待处理卡片或重新确认任务，再由用户单独恢复。

### 已有清单与文件交接

需要维护旧清单或输出 `PROJECT-CARDS.md` 时，使用 `evolve_task` 和 Evolve 侧栏。原生交互任务和文件清单独立保存，不会自动相互勾选。每项需求通常只需使用一种记录方式。

1. 要求助手为需求建立任务，列明约束与可验收的结果。开启 `require_evidence` 后，每个勾选动作都需要证据。
2. 在侧栏跟踪后台任务、子代理、输出文件、SSH、执行环境和验收项。暂停或取消只控制 Evolve 任务卡，已启动的系统进程仍要单独处理。
3. 在面板填写证据并勾选。多人或多窗口同时修改时，旧修订会被拒绝。保留草稿，刷新核对后再提交。
4. 使用 `/evolve-status` 查看进度，使用 `/evolve-handoff` 生成最多 4096 字符的 Markdown 交接。它会隐藏常见凭据格式，分享前仍需人工复核。
5. 全部验收后执行 `complete`，任务和可选功能写入工作区的 `PROJECT-CARDS.md`。重复完成不会反复追加同一条记录。

以下是工具调用示例。实际使用时采用上一步返回的修订号。

```js
evolve_task({ action: "create", objective: "修复空输入崩溃", acceptance: ["新增回归用例并通过"], require_evidence: true })
evolve_task({ action: "read" })
evolve_task({ action: "check", acceptance_id: "A1", expected_revision: 1, evidence: "npm test 通过，覆盖空输入" })
evolve_task({ action: "complete", expected_revision: 2 })
```

原有的 `evolve` 计划、阶段、记录、自检、反思、规则、插件与覆盖操作仍保留。提问工具保留问题和选项 ID，支持超时后回答与插话。长命令可转后台，`evolve_sleep` 依赖宿主 goal 服务。模型选择和推理预算由提供商与宿主控制。

## 诊断与构建

```sh
npm ci --ignore-scripts
npm run doctor -- --json
npm run doctor -- --preset test/fixtures/ptc-0.3.0-rc.5.patch.yml
npm run check
npm test
npm run test:tui
npm run bundle
```

完整构建使用 Node 24.22.3 和系统 tar。输出在 `dist/packages`。诊断默认离线，只检查包、默认环境和覆盖文件。服务启动后运行 `node dist/full/bin/doctor.mjs --port <实际端口> --json` 检查本机注册状态。退出码 1 表示存在错误。诊断不打印覆盖值。若出现 `FILE_BUSY`，先确认是否有另一个进程正在写入，异常退出可能遗留锁文件。

[接口与维护说明](docs/INTEGRATION.md) · [Evolve 设计与版本历史](docs/DETAIL.zh.md) · [Deep 3.7.0 使用指南](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/blob/1b78b31ee055f9cde9ae7e270f1bf1b3664f2347/README.zh.md) · [变更记录](CHANGELOG.md)

## Evolve 配置

下列 Evolve 字段支持文件覆盖。优先级从低到高依次为默认值、设置面板或插件配置、`$DSH_HOME/evolve/config.json`。设置 `EVOLVE_ROOT` 后，状态与覆盖文件改用该目录。修改覆盖文件后重启。使用与当前沙箱策略兼容的执行器，不要为绕过报错而降低工作区防护。

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `foregroundSeconds` | 30（5–600） | 前台命令 / 单次等待上限，到点由宿主转后台 job |
| `strictSurface` | true | 不追加 Evolve 创造模式增量行，核心工具仍会注入 |
| `waitGuards` | true | Evolve 额外等待限制。内置引擎仍保留自身默认限制 |
| `maxPauseSeconds` | 5（1–60） | 拒绝更长的前台暂停 / 定时器 |
| `askTimeoutSeconds` | 30（5–600） | 提问限时上限，运行时守卫开启时拒绝 `-1` 无限等待 |
| `abortOnUserInput` | true | 用户插话立即结束当前等待 |
| `maxPollsPerProgram` | 3（1–20） | 单个 `run_code` 程序内对同一后台 job 的轮询上限 |
| `correctiveBlocks` | true | 0.1.x 检测器开关（与等待包装相互独立） |
| `hardBlockAfter` | 3（2–8） | 重复失败升级硬拦截的次数 |
| `processInjection` / `injectionEvery` / `stallSeconds` | true / 1 / 240 | 注入与检测器的既有设置 |
| `rulesInjection` / `maxRules` | true / 8 | 规则库注入 |
| `creationMode` / `pluginWorkspace` / `autoRollback` / `snapshotBeforeInstall` | true / 空 / true / true | 创造模式 |
| `ledgerRetentionDays` | 14 | 账本保留天数 |
| `environment` | auto | `auto / wsl / powershell / zsh / bash`，`auto` = Windows 用 PowerShell、macOS 用 Zsh、Linux 用 Bash |
| `wslDistribution` | 空 | WSL 发行版名（`environment: wsl` 时使用，会校验） |
| `shellExecutable` | 空 | Windows 原生 `bash` 的 Bash 可执行文件 |

> ⚠️ 不要手改 `profiles/<profile>/cordis.patch.yml`：宿主每次退出/重启会整体重写它。

