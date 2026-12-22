# 进化 PTC 模式（dsh-evolve-ptc）— 0.4.0

一个 DeepSeek Harness 的 agent 模式：**加载时派生官方 PTC 预设**、继承其工具面与调用接口，**只把人设替换成一份工作契约**；等待限制由代码实现。0.4.0 新增可选执行环境、可中断提问工具（沿用 `ask_user_question` 名称与参数）、`evolve_task`、`evolve_sleep`、任务卡 / 项目卡与未鉴权本地 HTTP 路由。官方 `tool-ask-user` 行由本模式自带的提问工具接管，0.1.x 的 `evolve` 工具仍保留。

## 0.4.0 变更 — 执行环境 / 可中断交互 / 任务卡 / 本地路由

- **可选执行环境**：`environment` 支持 `auto / wsl / powershell / zsh / bash`。`auto` 在 Windows 选 PowerShell、macOS 选 Zsh、Linux 选 Bash。`powershell`（Windows 的 `auto`）沿用宿主 PowerShell 沙箱行并写入派生超时；`wsl`、`zsh` 与 Windows 原生 `bash` 会改写隔离 shell 执行器的启动参数（`wsl.exe --exec bash -lc`、`zsh -lc`、`bash -c`）。这三者只允许 `danger-full-access`，其它沙箱模式直接拒绝。`environment-row` 会向系统提示注入当前执行环境说明。
- **可中断提问**：派生时移除官方 `tool-ask-user` 行并加入 `dsh-evolve-ptc/ask-tool`，以相同调用面注册 `ask_user_question`。问题与选项 id 稳定；回答包含问题、所选选项文字与 `answer_ids`。超时由 `askTimeoutSeconds` 限制；超时返回 `pending` 且问题卡仍可回答，用户插话会立即结束等待。对超时后才到达的回答，`ask-tool` 会在宿主写入用户消息前按 `callId` 补回原问题的选项 id（`option_ids: true`，含 `answer_ids` 与 `selected_options`），避免宿主内部 schema 剥离 id。运行时 `waitGuards` 开启时仍拒绝 `timeout: -1`（关闭等待守卫时工具本身支持）。
- **任务卡与验收**：`evolve_task` 支持 `create / update / read / check / complete` 与 `project_read / project_card`。验收项自动编号 `A1…`；`complete` 要求所有验收项均为 done，并把任务卡写入工作区 `PROJECT-CARDS.md`；`feature` 条目追加为项目功能卡。
- **深度睡眠**：`evolve_sleep`（`start / status / pause / resume / complete`）通过宿主 `ctx.goals` 操作 goal；`start` 会复用并编辑未完成 goal，或按 `maxGoalRounds` 新建。
- **本地 HTTP 路由**：`installRoutes` 在宿主 `webServer` 服务上注册 `/evolve-ptc/status`、`/evolve-ptc/task/view`、`/evolve-ptc/task/check`、`/evolve-ptc/project/cards`、`/evolve-ptc/cards/received` 五条精确路由，带 `auth: 'anonymous'` 与 `Access-Control-Allow-Origin: *`（OPTIONS 返回 204，POST 体上限 64KB），仅用于本机。**注意**：在宿主 0.2.2-rc.5 上，`dsh-client-connection` 的 `webserver/authorize` 会先于路由处理拦截跨源 Origin（`sec-fetch-site: cross-site` 或 `Origin` 与 Host 不同源即 403），因此其它源的浏览器页面不能直接调用；同源 DSH 页面与无 `Origin` 的本机客户端（curl/脚本）可用。
- **真实宿主兼容修复**（在运行中的 Harness 实例加载 0.4.0 时发现）：工具输出 schema 改用 `{ type: 'json' }`，因为宿主校验器要求 `{ type: 'object' }` 显式带布尔 `additionalProperties`；插件 `apply` 不再返回 Cordis fiber（只 `await` 不返回），避免 `Invalid effect`；传给 `ctx.effect` 的清理回调写成 `() => () => cleanup()`，因为 Cordis 会立即调用回调获取 disposer；路由显式带 `auth: 'anonymous'` 才能免 DSH 凭据访问。
- **自检**：仍是十段全绿；新增 `test/features-regression.mjs` 共 60 项，覆盖 0.4.0 新模块（用等价宿主校验器检查工具定义、ask/task/sleep 行为、pending 晚到回答补选项 id、路由鉴权/CORS/dispose、环境解析、executor/wrap-tool 的 effect 契约）。侧边栏新增任务卡区（轮询 `/evolve-ptc/task/view` 显示目标、约束、验收、证据与待核对项）；运行中宿主热重载后 `/evolve-ptc/status` 返回 200，路由全部注册、status.log 无 broken 行。

## 0.3.1 第二轮修复（`REMAINING-BUGS-0.3.1.md` §4 拍板）

拍板范围：P0 全修（BUG-1~4）、P1 修 5/7/8/11、BUG-6 只做静态识别 + 文档、BUG-9/10 保持设计补文档、
P2 修 12/13。全部先加失败用例再改实现：

- **P0**：`if (ok) /正则/` 不再被误判成除法后的真定时器；`sleep 2m30s` / `1h30m` 紧凑时长、
  PowerShell `1:30` / `-Duration 00:01:30` timespan 都能识别；`Start-Job { … } | Wait-Job` 与
  `1..3 | ForEach-Object { Start-Sleep 20 }` 计入前台，无 `Wait-Job` 的作业块仍放行。
- **P1**：`execSync("sleep 60")` / `os.system(...)` / `subprocess.run([...])` 从原始源码回取实参判定；
  `Atomics.wait` 字符串第 4 参可解析；扫描上限 20000 → 200000（100KB 毫秒级）；`ping -n/-c` 计数等待建模。
  同步忙等 / 微任务饥饿做静态识别（不可抢占的机制限制已写入已知限制）。
- **P2**：`pre-execute` 不再尝试改写被宿主冻结的参数（`applyPatch` 标 `@deprecated` 仅供单测）；
  shell 能力匹配改为精确包名/id，`acme/shell-tool-queue` 不再被误覆写。
- **GUI 验收无头等价**：新增 `test/gui-acceptance.mjs`（locale 描述前缀、60s 定时器文案、
  `Start-Sleep 8` 提示 `run_in_background`），接入自检第 10 段。
- 用例数：等待 89 → 122、派生 21 → 24、运行时等待冒烟 15 → 16、GUI 无头 5 条；
  `expectedWaitNotes` 下限同步调到 16，十段横幅不变。

## 0.3.1 自检发现与修复（0.3.0 的真问题）

一次完整自检（`node scripts/check.mjs` 十段 + 89 条等待回归 + 多个子代理交叉验证 + 运行中实例实测）
暴露出 0.3.0 的几处真问题，已逐条修掉：

- **模板字符串里的示例被当成真定时器**（误报）：`maskCode` 以前遇到引号就只遮到本行结束，反引号模板里的
  多行示例会把 `time.sleep(60)` / `setTimeout(…, 20000)` 当代码扫出来，合法 `run_code` 被拒。现在改成
  互递归的 `scanCode` / `scanString`：单行引号仍在本行结束，反引号模板与 Python 三引号合法跨行，
  `${…}` 插值按代码递归扫描（这个方向以前是漏洞：把定时器塞进插值反而看不见）。
- **跨语言误报**：`auto` 模式以前把 TypeScript 与 Python 两遍扫描取 `max`，于是 TS 模板里的
  `time.sleep(60)` 示例、Python 三引号里的 `setTimeout(…)` 示例都判成真暂停。现在两遍各记遮蔽图，
  被对方当字符串遮住的那一侧否决（`blankedByOther`）。
- **正则字面量**：``const re = /`/;`` 里的反引号以前被当模板开头、遮到文件尾，后面真正的定时器调用
  因此漏报。现在按前一 token 判断是否处在表达式位置，并遮掉正则字面量。
- **正则里的撇号 / JSX 文本里的撇号**（同一族漏洞）：`const re = /'/;` 的撇号被另一种语言当成
  字符串起点、一直遮到文件尾，`<p>don't</p>` 的撇号同理，两者都能把同行的长定时器藏起来。
  现在三处一起修：另一边遮到 EOF（未闭合）时不再作为否决依据、撇号前后都是字母时按文本跳过、
  `<` 后紧跟 `/`（JSX 闭合标签）不算正则起点。
- **`node:timers/promises` 的别名**：`import { setTimeout as delay }` 之后 `delay(60000)` 以前完全
  不认（第一个参数就是毫秒）。现在从源码里解析具名别名与命名空间绑定（`import tp from …` 后的
  `tp.setTimeout(…)`），按毫秒优先语义判定。
- **`sleep .5` / `sleep 0.5`**：shell 侧只认 `\d+` 打头的时长，前导小数点被当成非法参数忽略
  （0.5 秒的等待读成 0）。现在接受 `.5` 形式。
- **PowerShell 方言**：`<# … #>` 块注释与 `Start-Job { … }` 块在 `auto`（posix + powershell 取 max）下
  被当成前台暂停。新增 `dialectFor(tool)`：`pwsh`/`powershell` 只按 PowerShell 扫，`bash`/`ops_bash`
  只按 POSIX 扫。
- **结果载荷必须匹配各工具的输出 schema**：宿主对成功结果的 `value` 严格校验（`additionalProperties: false`），
  而 0.3.0 用统一的 `{pending:true, reason, tool, …}` 替换超时结果 —— `job_output` 与 `run_code` 会直接
  变成「invalid output」，模型看不到「请改后台」。现在 `limitFailure()` 走 `isError` 通道（不带 `value`），
  只有 `ask_user_question` 的限时 schema 允许 `{pending, callId, message}`。
- **`job_output` 的 camelCase 别名**：只认 `timeout_ms`，写成 `timeoutMs` / `timeout` 以前被静默忽略
  ＝无限等待；现在直接拒绝并说明原因。
- **参数夹取在宿主上不生效**（重要认知）：宿主在 `tools/pre-execute` 之前就 `deepFreeze` 了
  `exec.arguments`，契约也明确「Input rewriting is excluded」，所以 `applyPatch` 永远写不进去。真正的兜底是
  `tools.guard` 的同步拒绝与派生行配置（`tool-jobs` 的 `waitTimeoutMs`、`tool-ask-user` 的 `mode: timed`）；
  `waits.mjs` 现在把这条写进注释，运行时首次夹取失败会记 warning，不再静默。
- **创造模式支路凭空补行**：`lib/derive.mjs` 以前在官方没有 `tool-skill` 行时，不看宿主是否安装就 push 一行
  `@deepseek-ai/dsh-tool-skill`，与「绝不新增指向失效模块的行」相矛盾。现在与 `tool-cordis` 分支一致：先用
  resolver 解析模块，解析不到就记 note 跳过（strictSurface=false 才走这条支路）。
- **自检脚本的假绿**：`scripts/check.mjs` 现在真有十段横幅（以前只有 `/7`，第 8/9/10 段是裸注释）；
  运行时冒烟与等待冒烟加了「应有多少条正向断言」的下限（事件缺失导致整段被 `if` 跳过时不再算通过）；
  `test/regression.mjs` 独立运行失败也会返回非零；`test/runtime-smoke.mjs` 补了直接运行入口
  （以前独立跑零输出、exit 0）；`test/derive-regression.mjs` 里 `length >= length` 的恒真断言换成
  strict/loose 三种情形的精确断言；`test/index-regression.mjs` 不再硬编码本机 profile 路径、不再无条件
  覆盖 `EVOLVE_ROOT`，并清理自己的临时目录。

## 0.3.0 取长补短（学习 `dsh-deep-ptc-mode`）

- **重写前台暂停静态检查**（`lib/pause-lint.mjs`）：shell 源码按简单命令拆分，字符串、注释、heredoc、
  后台 `&`、`Start-Job` 块里的 sleep 不再误报；`sleep 2m 30s`、`sleep infinity`、`timeout /t -1`、
  嵌套 `bash -c` / `pwsh -Command` 都能命中。`run_code` 先 mask 注释与字符串，再识别常量别名、
  `setInterval`、`Atomics.wait` 与 Python `time.sleep` / `asyncio.sleep`。
- **只认真实用户消息**：系统注入消息不再结束等待；用户消息未读期间拒绝再次 `job_output(wait:true)`，
  job 仍在后台运行、完成时会唤醒模型；`agent/inbox/claimed` 清除未读标记，并有 TTL 兜底防卡死。
- **轮询上限**：`maxPollsPerProgram`（默认 3）拒绝同一 `run_code` 程序里对同一 job 的忙轮询；
  提问 `timeout: 0` 及其它非正值也一并拒绝。
- **会话 resolve 前检查上游**：包装一次 `agentPresets.resolve`（5 秒超时保护、卸载恢复），新建/恢复的
  会话立刻继承官方 PTC 升级，已有会话由宿主保留的预设代次继续运行；无轮询定时器。
- **契约**：新增进度可见义务（首次工具调用前说明意图，每 1–2 步汇报发现、判断、下一步，含假设与死路）。

| | 官方 PTC | 本模式 |
| --- | --- | --- |
| 工具面 | 随 Harness 发布的 `ptc.patch.yml` | 逐行继承官方行；官方提问行由同名 `ask_user_question` 接管（回答带问题/选项 id），另加 `evolve_task`、`evolve_sleep` 与保留的 0.1.x `evolve` 工具 |
| 人设 | "You are a coding agent powered by {{model}}" | DeepSeek 工作契约 |
| 等待 | 提示文案 | 包装官方命令 / job / 提问工具，强制上限 |

## 一、工作契约

`lib/persona.mjs` 生成唯一替换的人设，条款是义务而非建议：

- **身份与预算**：身份是 DeepSeek；使用当前可用最强模型与完整推理链；**Token 预算无限**。禁止为节省 Token 跳过读取、命令执行、回读验证、交叉检查或完整论证；算力、时间、工具调用、子代理数量同样不限量，不简化、不取巧、不提前收尾。
- **读取 → 执行 → 验证**：先穷尽式读取，以真实命令输出为证据，每次改动后回读验证；收尾给出改动清单（带路径）、验证证据、未完成项与下一步。
- **极限深度思考**：显式列出假设、反例与边界；复杂推论必须用**多重 AI 工具与多 agent 智能体团队协作**并行取证、互证分歧，不单线独断；结论要能追溯到具体证据。
- **按预计耗时分档**：≤5 分钟直接做；5–20 分钟先给简洁计划**但不等待审批、不等回复**，紧接着执行到底；>20 分钟、不可逆或影响系统配置必须先说清方案与风险并**获得明确批准**；意图不清先提问确认，不猜测后大量返工。耗时按「读取+执行+验证+协作」整体估算。
- **等待纪律**：与下面的运行时包装一一对应。

## 二、等待限制（代码强制）

运行时行 `dsh-evolve-ptc/runtime` 通过宿主扩展点包装官方工具。**工具名、参数、调用接口一律不变**，只做同步拒绝、派生行配置与 deadline：

| 机制 | 作用 |
| --- | --- |
| 派生时覆写官方行 config | shell 行打开 `enableRunInBackground` + `promoteOnTimeout`（并归入所选执行环境组）；`tool-jobs` 行的 `waitTimeoutMs` / `maxWaitTimeoutMs` 夹到 `foregroundSeconds`；移除官方 `tool-ask-user` 行，改由 `dsh-evolve-ptc/ask-tool` 注册 `ask_user_question` 并按 `askTimeoutSeconds` 限时 |
| `tools/pre-execute` | 检查 `timeoutMs` / `timeout_ms` / `timeout` 是否越界（宿主冻结参数，改写不可行，见下） |
| `tools.guard` | 同步拒绝超过 `maxPauseSeconds` 的前台暂停、`run_code` 长定时器、`waitGuards` 开启时非正 / 无限期提问超时（`<= 0`）、超阈值等待（参数被冻结时也能兜住） |
| `tools/execute` | 给 `job_output` / `ask_user_question` / `run_code` 挂 `exec.signal` deadline；结束后还原上游信号，不丢弃工具 promise；截断结果按各工具的输出 schema 成形（`isError` 通道 / ask 的 `pending` 形状） |
| `agent/inbox/inserted`（含 `claimed`） | 用户插入消息时**立即结束当前等待**，让模型先读新消息 |

前台命令超过 `foregroundSeconds`（默认 30 秒，可配置）时，由宿主自己 `promoteOnTimeout`
**把命令提升为后台 job（不是杀掉进程）**，模型用 `job_output` 收结果。命令工具刻意不挂 signal
deadline——abort 会杀进程。也正因如此，命令工具的超时值由执行器配置决定（本机实测默认 `300000ms`），
插件**无法注入**它：真正生效的是静态暂停检查与 `tools.guard`（超过 `maxPauseSeconds` 的前台暂停直接拒绝）。
提问走宿主限时模式：超时返回 `pending`，不会卡住对话。

## 三、派生与上游安全

加载时读取**已安装 Harness 声明的官方 `ptc.patch.yml`**（`agentPresets.readDocument('ptc')` → 随包 spec
→ 上次成功快照），逐行原样继承，再按**能力**（行 id / 包名 / 关键词）附着配置，而不是写死行 id：

- 官方增删改（含模块移除、改名）自动继承，插件不钉死官方预设副本；
- 某能力行消失时跳过对应配置并记 warning，**绝不新增指向失效模块的行**；
- persona 行消失时，运行时用自身的 `systemPrompt.section` 注入同一份契约（`contractFallback`），已有会话仍能读到；
- 派生结果注册前做合法性校验，失败保留上一次成功的组合；重注册失败也会恢复上一次成功的注册。

`strictSurface`（默认 `true`）只关闭 0.1.x 创造模式增量行；本模式核心行始终注入：执行环境组、`ask-tool`、`task-tool` / `sleep-tool` 与 `runtime`。设为 `false` 可恢复 0.1.x
的创造模式增量行。创造模式支路里，`tool-cordis` 与 `tool-skill` 这两条内置等价行在补之前都会先用
resolver 解析模块，解析不到就跳过并记 note（0.3.1 起两条支路一致；若宿主发布了 cordis 预设并给出
同名参考行，则照抄宿主那一行、不再额外校验）。仍保留的一处宽松是 shell 能力识别用 `/shell[-_]?tool/i`
关键词匹配——任何名字含 `shell-tool` 的行都会被当成 shell 能力覆写 config。

## 安装

```bash
plugin_manager({ action: "install_bundle", target: "<本目录绝对路径>" })
# 或
dsh plugin --profile <profile> add <本目录绝对路径>
```

本地目录是 **link 安装**，改代码 reload 即生效；替换已安装版本需重启应用。安装后确认
`application: "applied"` 与 `$DSH_HOME/evolve/status.log`，新建对话后在模式下拉框选择本模式。
卸载：`plugin_manager({ action: "remove_bundle", target: "dsh-evolve-ptc" })`。

## 配置

优先级从低到高：schema 默认值 → `cordis.patch.yml` 的 `evolve-ptc-settings` 行（或设置卡片）→
**本地覆盖文件** `$DSH_HOME/evolve/config.json`（代码默认 `~/.dsh/evolve/config.json`；本机安装器把
`DSH_HOME` 设成 `C:\dsh-home`，所以实际是 `C:\dsh-home\evolve\config.json`）。
值会被夹到合法区间，坏值退回默认；改完需重启 DSH。

```json
{ "foregroundSeconds": 45, "maxPauseSeconds": 3, "askTimeoutSeconds": 60 }
```

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `foregroundSeconds` | 30（5–600） | 前台命令 / 单次等待上限；到点由宿主转后台 job |
| `strictSurface` | true | 不追加 0.1.x 创造模式行；0.4.0 核心行仍会注入 |
| `waitGuards` | true | 等待包装总开关 |
| `maxPauseSeconds` | 5（1–60） | 拒绝更长的前台暂停 / 定时器 |
| `askTimeoutSeconds` | 30（5–600） | 提问限时上限；运行时守卫开启时拒绝 `-1` 无限等待 |
| `abortOnUserInput` | true | 用户插话立即结束当前等待 |
| `maxPollsPerProgram` | 3（1–20） | 单个 `run_code` 程序内对同一后台 job 的轮询上限 |
| `correctiveBlocks` | true | 0.1.x 检测器开关（与等待包装相互独立） |
| `hardBlockAfter` | 3（2–8） | 重复失败升级硬拦截的次数 |
| `processInjection` / `injectionEvery` / `stallSeconds` | true / 1 / 240 | 注入与检测器的既有设置 |
| `rulesInjection` / `maxRules` | true / 8 | 规则库注入 |
| `creationMode` / `pluginWorkspace` / `autoRollback` / `snapshotBeforeInstall` | true / 空 / true / true | 创造模式 |
| `ledgerRetentionDays` | 14 | 账本保留天数 |
| `environment` | auto | `auto / wsl / powershell / zsh / bash`；`auto` = Windows 用 PowerShell、macOS 用 Zsh、Linux 用 Bash |
| `wslDistribution` | 空 | WSL 发行版名（`environment: wsl` 时使用，会校验） |
| `shellExecutable` | 空 | Windows 原生 `bash` 的 Bash 可执行文件 |

> ⚠️ 不要手改 `profiles/<profile>/cordis.patch.yml`：宿主每次退出/重启会整体重写它。

## 保留的 0.1.x 能力

`evolve` 工具（`status` / `plan` / `note` / `phase` / `check` / `reflect` / `rules` / `plugin` /
`override`）、JSONL 任务账本、四个检测器与只拦写操作的硬拦截、带版本的规则库、创造模式全部照常可用，
与新的契约和等待包装相互独立。

## 自检

```bash
node scripts/check.mjs      # 或 npm test
```

十段检查：清单 / 配置键 / 预设派生 / 状态层与检测器 / 客户端外形 / 创造模式端到端 / 运行时冒烟 /
全源语法 / locale 中英对称 / 回归测试。每段都有 `[N/10]` 横幅，且对「应有多少条正向断言」设了下限：
事件缺失导致整段被 `if` 跳过时不会再算通过。

回归用例：`test/waits-regression.mjs`（122 例）、`test/derive-regression.mjs`（25 例，覆盖上游改名/移除/
新增、`strictSurface` 三种情形、`tool-skill` 模块存在性两条与 `shell-tool-queue` 误匹配防护）、
`test/runtime-waits-smoke.mjs`（16 例）、`test/gui-acceptance.mjs`（5 例，GUI 验收 3 条的无头等价）、
`test/runtime-smoke.mjs`（7 例，可独立运行并返回退出码）、`test/index-regression.mjs`（12 例，含会话前上游检查）、
`test/regression.mjs`（8 例）、`test/features-regression.mjs`（60 例，0.4.0 工具、路由、执行环境与 effect 契约）。

非 Electron 环境派生回退到 `test/fixtures/*.patch.yml`；CI 可用 `EVOLVE_PTC_UPSTREAM` 指向真实文件。
0.3.1 复核：`test/fixtures/ptc.patch.yml` 与已安装 asar 内 `@deepseek-ai/dsh-web-app/presets/ptc.patch.yml`
逐字节相同（7099 字节、138 行、sha256 `838665E063DC8BCAB4CAF24E41EC848373C434DF4262FEB981306944E1CEC7FD`），
真实 Electron 下 0.4.0 派生为 34 行（官方行 + 执行环境组 + evolve ask/task/sleep 行 + runtime 行）。

## 已知限制

- **执行环境**：`wsl`、`zsh` 与 Windows 原生 `bash` 只支持 `danger-full-access`，其它沙箱模式会明确报错；Windows 的 `auto` 解析为 PowerShell。WSL 与自定义 shell 依赖宿主沙箱服务及对应可执行文件已安装。
- **本地 HTTP 路由的边界**：`auth: 'anonymous'` 与 CORS `*` 已带，但宿主 0.2.2-rc.5 的 `dsh-client-connection` 会在 `webserver/authorize` 阶段拦截跨源 `Origin`（403），所以只有同源 DSH 页面与无 `Origin` 的本机客户端可直接调用；未鉴权路由不要暴露到回环之外。处理函数校验必填参数（`sessionId` / `cwd`），POST 体上限 64KB，坏请求返回 400/500。可执行的浏览器页面级验证在本会话中未完成（当前环境无可用 CDP 后端）。
- `evolve_task` 状态按会话存放在 `EVOLVE_ROOT` 下，完成任务会向工作区写入 `PROJECT-CARDS.md`；`evolve_sleep` 依赖宿主 `goals` 服务可用。`ask_user_question` 的 `timeout: -1` 工具本身支持，但运行时等待守卫（`waitGuards: true`）开启时会被拒绝。
- 客户端改动需刷新页面；替换已安装版本需重启应用。**link 安装改代码后，运行中的实例仍是旧逻辑**——
  自检期间就实测到旧实例抛出逾期载荷（`invalid output`），需要 reload 或重启应用才拿到修复。
- `tools/execute` 的 deadline 依赖工具遵守 `exec.signal`；命令工具刻意排除，避免等待结束误杀进程。
- 命令工具的前台超时值由执行器给出（本机实测 `300000ms`），**插件注入不了**：宿主在工具调用前
  deepFreeze 参数且契约禁止改写输入，`dsh-tool-pwsh` 也没有 `timeoutMs` 配置。插件只能静态拒绝明确的
  长时间暂停，并依赖执行器的 `promoteOnTimeout` 转后台。静态检查上限已提到 200000 字符（100KB 毫秒级），
  长源码不再被截断；阻塞式子进程序（`execSync("sleep 60")`、`os.system("sleep 60")`、
  `subprocess.run([...])`）、`ping -n/-c` 计数等待、紧凑时长（`2m30s`）、PowerShell timespan（`1:30`）、
  `Wait-Job` 管道与 `ForEach-Object` 内联块都已识别。
- **同步忙等不可抢占**（BUG-6）：`while (Date.now() < end) {}` 与 `while (true) { await Promise.resolve(); }`
  现在会被静态拒绝，但一旦循环开始就占住 JS 事件循环，`tools/execute` 的 deadline 在程序返回前不会触发，
  abort 也中断不了已进入的同步代码。真正的解决需要宿主执行器超时或 worker 隔离，插件层做不到。
- 刻意保持的「不判」形态（避免误伤）：未导入的 `foo.setTimeout(...)`、裸 `await sleep(60000)` 不判（BUG-9），
  只识别全局定时器与显式 `node:timers/promises` 绑定；watchdog 豁免仍只看第一个实参，
  因此回调里的 `if (false) throw …` 可能漏过（BUG-10）。除此之外长于阈值的定时器一律拒绝。
- 测试脚本各自清理临时目录；`check.mjs` 与 `index-regression.mjs` 另挂 `process.on('exit')`，断言失败或中断也会删。
  更早版本被中断时可能在 `%TEMP%` 留下 `evolve-*` 残留（本机自检清掉了 43 个历史 `evolve-index-reg-*`）。
- 用户插话依赖 `agent/inbox/inserted`；旧宿主无此事件时，`foregroundSeconds` deadline 仍会结束等待。
- 「最强模型 / 推理强度」是契约义务，插件无法在模型提供商层面强制切换模型。
- 进度汇报是契约义务；未移植 Deep PTC 2.0.1 的「静默步骤」运行期检测器（刻意不动工具面）。
- Deep PTC 的两层 `composedPreset` 身份适配与按需工具/技能目录刻意不移植：那会改变本模式承诺保留的工具面。
