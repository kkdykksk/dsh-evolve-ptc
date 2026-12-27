# Evolve PTC 0.5.0

[English](README.md) · [下载构建产物](https://github.com/kkdykksk/dsh-evolve-ptc/actions/workflows/check.yml) · [本地验收清单](docs/LOCAL-ACCEPTANCE.zh.md)

在 DeepSeek Harness 里按会话选择工作方式。**进化 PTC** 适合持续开发，保留原有账本、纠错、规则库和创造模式。**深度 PTC** 保留上游 3.5.0 的交互卡片、Deep Group、虚拟 DSH、技能管理和工作区规则。完整版在一个插件里注册两套独立预设。各自的任务、命令和设置保持原有语义，切换预设不会自动迁移任务。

## 选包与安装

从对应提交的绿色 **Evolve checks** 运行下载 `evolve-ptc-packages`，解压并核对 `SHA256SUMS`。先备份原 profile，尤其是使用 link 安装时。

| 你的环境 | 安装选择 |
| --- | --- |
| 新的桌面 profile，想用两种预设 | `full/dsh-evolve-ptc-0.5.0.tgz` |
| 已有原版 Deep，希望保留原配置，或只需 Evolve | `standalone/dsh-evolve-ptc-0.5.0.tgz` |
| 对照上游行为，请在另一个 profile 使用 | `reference/dsh-deep-ptc-mode-3.5.0.tgz` |
| dsh-TUI，依赖原版 Deep 3.5.0 后端 | `terminal/dsh-deep-ptc-tui-3.5.0-tui.tgz` |

完整版与独立版的包名和版本相同，只安装一份。完整版内含 Deep，请避免在同一个 profile 再装原版。完整版和终端版沿用上游要求，DSH 需为 0.3.0-rc.1 起的 RC 版本，Node 需满足 `^24.22.3 || >=26.13.1`。独立版保留 Node ≥22.15、DSH ≥0.2.2-rc.1 的声明。

在插件管理器选择包，或执行以下调用，将 target 替换为对应文件的绝对路径。

```js
plugin_manager({ action: "install_bundle", target: "C:/path/full/dsh-evolve-ptc-0.5.0.tgz" })
```

重启 DSH 并刷新页面。打开新会话选择模式，在设置里查看运行诊断。若使用目录安装，仓库根目录对应独立版，构建后的 `dist/full` 对应完整版。不要删除仍在被 link 使用的目录。

## 用进化 PTC 完成一次修改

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

[接口与维护说明](docs/INTEGRATION.md) · [Evolve 设计与版本历史](docs/DETAIL.zh.md) · [Deep 3.5.0 使用指南](https://github.com/lishize20040802-rgb/dsh-deep-ptc-mode/blob/91794f295644d8c090e8ad0de156c61660ff9889/README.zh.md) · [变更记录](CHANGELOG.md)

## 配置

优先级从低到高依次为默认值、设置面板或插件配置、`$DSH_HOME/evolve/config.json`。设置 `EVOLVE_ROOT` 后，状态与覆盖文件改用该目录。修改覆盖文件后重启。WSL、Zsh 和 Windows 原生 Bash 的映射执行器仅支持 `danger-full-access`，不要为绕过报错而降低工作区防护。

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `foregroundSeconds` | 30（5–600） | 前台命令 / 单次等待上限，到点由宿主转后台 job |
| `strictSurface` | true | 不追加 创造模式增量行，核心工具仍会注入 |
| `waitGuards` | true | 等待包装总开关 |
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

