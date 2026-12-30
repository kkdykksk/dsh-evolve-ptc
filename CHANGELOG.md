# Changelog

## 0.6.3

- 任务结项前检查重复判定和失效编号，提示核对当前验收清单。步骤和交付物继续只作预览。
- 新会话的子代理最大并发默认值由 2 调至 4。DSH 的并发上限和已保存的会话权限继续生效。
- 桌面版安装或更新后首次打开时，弹窗提醒核对六项常用设置。刷新、重启或重复启用同一安装不会再次弹出。

## 0.6.2

- 长计划优先保留进度、阶段、最近反思和高优先级规则。插话和纠错提示出现时，按剩余空间展示完整步骤和未展开数量。
- 插件安装后检查失败时，自动回滚和手动回滚共用安装快照，复核配置、锁文件和插件链接。遇到真实目录或后续改动时保留现场并提示差异。
- 修正快速入门中的旧安装包名。打包时核对中英文安装说明和实际生成的桌面、终端包名。

## 0.6.1

- 任务确认、沿用和调整卡新增「执行步骤」「交付物」预览，支持逐项反馈、模型状态、子代理、Deep Group、通知、DSH Go 和终端。
- 提示模型在建卡时填写步骤和交付形式。预览数量不阻断旧卡，完成判定仍只检查目标和验收。单独修改预览无法解除宿主停机保护。
- 任务投影缓存从 4 升到 5，继续读取 v1 任务记录。保留 3.7.0 的上游快照。

## 0.6.0

- 桌面版改用单一进化 PTC 预设与配置表单，集成 Deep PTC 3.7.0 的交互任务、卡片、Skill、Deep Group、深度创造与虚拟 DSH。
- 同步逐会话模型授权、CLI 探测缓存、持续暂停指引及 OpenCode 的模型和权限选项。
- 保留 Evolve 账本、纠错、规则、限时提问、文件清单与交接。交互卡使用原生任务流程，文件清单独立维护。按开关与工具覆盖选择提问入口。
- 新增五页中英文设置、按键或名称搜索、键盘定位、Skill 刷新与草稿冲突保护。终端包内置同一 Evolve 后端。
- 桌面和终端包分别构建、解包、校验。增加浏览器交互测试、双语截图、模拟宿主生命周期与集成版功能回放。
- 升级前请备份。原版 Deep 的独立预设、设置行和旧会话不会自动迁移。旧配置可用于回退，同一配置不要同时启用原版 Deep。

## 0.5.0

- 新增双预设完整版和兼容既有安装的独立版。锁定 Deep PTC 桌面与 TUI 3.5.0 系列，保留上游 MIT 声明。
- 支持 Evolve 任务修订、证据要求、暂停、恢复、取消确认和跨窗口冲突处理。更新项目卡时保留手写内容，重复完成不会重复记账。
- 新增双语设置、运行诊断、交接摘要和只读诊断命令。修复长计划、压缩后进度、迟到回执和配置重载状态。
- 兼容 DSH 注册表返回的插件列表。校验通过再保存快照，卸载中完成的注册会被回收。
- 本机接口限定回环和同源，新增工作区路径检查与回执容量上限。旧的任意目录访问和通配 CORS 不再支持。
- 增加 Windows、Linux、上游回放、打包验证和独立的[本地验收清单](docs/LOCAL-ACCEPTANCE.zh.md)。

## 0.4.0 — 执行环境 / 可中断交互 / 任务卡与项目卡 / 本地路由

在 0.3.1 的执行可靠性底座上，补齐「可选执行环境 + 可中断交互 + 任务/项目可视化 + 本地 HTTP 路由」，
由宿主 PTC 预设在加载时派生，官方行的增删改名仍不影响本插件。

- **可选执行环境**：新增 `auto / WSL / PowerShell / Zsh / Bash` 选择；经 `environment / host / adapt /
  reachable / mapped-shell` 解析宿主环境并探测能力，缺失时优雅降级；`environment-row` 提示行写入派生结果。
- **可中断交互与等待**：`ask-tool` 接管官方 `tool-ask-user`（保留工具名与参数，回答附问题/选项 id 与
  用户看到的选项文字；超时后才到达的回答也会在写入用户消息前按 `callId` 补回原选项 id）；`wrap-tool` 包装 shell 工具、`task-tool` 承接任务卡工具、`deep-sleep` 实现
  host-goal 深度休眠；jobs 前台/后台可中断。
- **任务卡与验收**：`task-card` 提供任务卡读写、验收检查、卡片渲染与待验收清单。
- **项目功能卡**：`project-cards` 在工作区维护 `PROJECT-CARDS.md` 功能卡，支持读取、追加与渲染。
- **会话侧边栏**：`session-activity` / `session-util` 汇总环境、子 agent、后台 job、输出文件、SSH 与工具状态。
- **本地 HTTP 路由**：`routes.mjs` 提供未鉴权本地路由（`/evolve-ptc/status`、`/task/view`、`/task/check`、
  `/project/cards`、`/cards/received`），请求体上限 64KB，仅用于本机。宿主 0.2.2-rc.5 的
  `dsh-client-connection` 会在 `webserver/authorize` 拦截跨源 `Origin`（403），因此同源页面与无 `Origin`
  的本机客户端可用，其它源的浏览器页面不可直接调用。
- **真实宿主加载修复**：真实 Harness 实例加载 0.4.0 时暴露并修掉四类问题——
  `ask-tool` / `task-tool` / `deep-sleep` 的 `output.schema` 由 `{type:'object'}` 改为 `{type:'json'}`
  （宿主校验器要求 `type:'object'` 显式声明布尔 `additionalProperties`）；`wrap-tool` 与 `executor` 的
  `apply` 不再返回 Cordis fiber（只 `await` 不返回），消除 `Invalid effect`；`routes` 改为
  `child.effect(() => () => dispose(), ...)`，`task-tool` 的 `ctx.effect` 改为返回清理函数，修掉
  Cordis 立即调用回调导致注册后当场反注册的问题；`routes` 全部显式 `auth: 'anonymous'`，免 DSH 凭据访问；但跨源浏览器请求仍受宿主
  `webserver/authorize` 的 Host/Origin 围栏限制（403）。侧边栏新增任务卡区（轮询 `/evolve-ptc/task/view`）。
- **自检与回归**：`scripts/check.mjs` 新增 16 个模块语法检查、执行环境行 / 任务卡工具行断言，并在
  第 10 段接入 `test/features-regression.mjs`（60 项，覆盖 ask/task/sleep 工具定义与行为、pending 晚到回答补选项 id、路由
  匿名鉴权 / CORS / dispose、执行环境解析、executor/wrap-tool 的 effect 契约）；`test/derive-regression.mjs`
  扩充上游增删改名回归（25 例）。`npm test` 全绿（10 段横幅 + 8 组回归，0 失败），运行中宿主热重载后
  `/evolve-ptc/status` 返回 200、无 broken 行。

## 0.3.1 — 第二轮：按 `REMAINING-BUGS-0.3.1.md` §4 拍板修复

拍板范围：P0 全修（BUG-1~4）、P1 修 5/7/8/11 且 BUG-6 只做静态识别 + 文档、BUG-9/10 保持设计补文档、
P2 修 12/13。先加失败用例再改实现，用例数只增不减（等待 89 → 122、派生 21 → 24、
运行时等待冒烟 15 → 16、`expectedWaitNotes` 下限同步调到 16、新增 GUI 无头验收 5 条）。

- **BUG-1（P0 误报）**：`startsExpression` 遇到右括号时向左找配对左括号，只有
  `if/while/for/with/switch/catch` 之后的 `/` 才算正则起点；`f(a) / 2` 仍是除法，
  同行后面的真定时器不会被遮掉。
- **BUG-2/3（P0 漏报）**：`compactDuration` 逐段解析 `2m30s` / `1h30m`；
  `timespanDuration` 解析 PowerShell `1:30`（90s）、`00:01:30`（90s）、`-Duration 0:00:04`（4s）。
- **BUG-4（P0 漏报）**：`splitCommands` 记录管道组号与 PowerShell 脚本块；
  `Wait-Job`/`Wait-Process` 把同组 `Start-Job` 块的等待拉回前台，`ForEach-Object`/`ForEach`/`%`
  内联块按一次迭代计；无 `Wait-Job` 的作业块仍放行。
- **BUG-5/7/8/11（P1）**：`blockingPause` 从原始源码回取被遮罩抹掉的实参，
  识别 `execSync` / `execFileSync` / `spawnSync` / `os.system` / `subprocess.run|call|check_output|Popen`；
  `Atomics.wait` 第 4 参字符串从源码回取（`'60000'` → 60s，三参仍为无限）；
  `MAX_SOURCE` 20000 → 200000（100KB 程序 <100ms）；`ping -n/-c` 计数等待建模，叠加 `-w`/`-W`。
- **BUG-6（P1 静态）**：`busyWaitSeconds` 识别 `while (Date.now() < end) {}` 同步忙等与
  `while (true) { await Promise.resolve(); }` 微任务饥饿，按「时长不可知」拒绝；普通计数循环不误报。
  机制层不可抢占已写入 README 已知限制（需宿主执行器超时或 worker 隔离）。
- **BUG-9/10（保持设计）**：未导入的 `foo.setTimeout(...)`、裸 `await sleep(...)` 不判；
  watchdog 豁免仍只看首参。两者与「命令 30s 不可注入」一并写入 README 已知限制。
- **BUG-12（P2 死代码）**：宿主 deepFreeze 参数且禁止改写输入，`applyPatch` 结构性无效；
  `runtime.mjs` 的 `pre-execute` 不再尝试写入，越界等待由 `tools.guard` 同步拒绝、
  上限由 `derive` 写入的官方行 config 生效。`applyPatch` 导出保留但标 `@deprecated`（仅供单测）。
- **BUG-13（P2 过宽）**：shell 能力 hints 改为精确包名 / 精确 id；
  `acme/shell-tool-queue` 不再被误当 shell 行覆写，官方行改 id 后仍能按包名命中。
- **GUI 验收无头等价**：新增 `test/gui-acceptance.mjs`，覆盖 locale 描述无 `description": "` 前缀、
  60s 定时器拒绝文案（`长定时器 60000ms 超过 5s`）、`Start-Sleep 8` 拒绝并提示 `run_in_background`，
  接入 `scripts/check.mjs` 第 10 段（十段横幅不变）。

## 0.3.1 — 自检发现并修掉 0.3.0 的真问题

对 v0.3.0 做完整自检（`node scripts/check.mjs` 十段 + 等待回归 + 多个子代理交叉验证 + 运行中实例实测）后修正：

- **`lib/pause-lint.mjs`**：`maskCode` 改为 `scanCode` / `scanString` 互递归——跨行模板字符串与 Python
  三引号里的示例不再被当成真定时器，`${…}` 插值改为按代码扫描（此前是反向漏洞：把定时器塞进插值反而看不见）。
  新增正则字面量识别（按前一 token 判断是否处在表达式位置）。`auto` 模式下两遍扫描各记遮蔽图，
  被对方当字符串遮住的一侧否决，修掉「TS 模板里的 `time.sleep(60)` 示例」「Python 三引号里的定时器示例」
  两类跨语言误报（此前 `Math.max` 取最坏值，会拦掉合法 `run_code`）。同一轮还修掉三种「整行被遮成文本」的
  漏报：`const re = /'/;` 的撇号、`<p>don't</p>` 的撇号（另一边遮到 EOF 时不再作为否决依据、字母夹住的
  撇号按文本处理、`<` 后紧跟 `/` 不当正则起点）；新增 `node:timers/promises` 别名识别
  （`import { setTimeout as delay }` 后的 `delay(60000)`、命名空间 `tp.setTimeout(60000)`）；
  shell 侧 `sleep .5` / `sleep 0.5` 的前导小数点不再被忽略。
- **`lib/waits.mjs`**：新增 `dialectFor(tool)`——`pwsh`/`powershell` 只按 PowerShell 扫、`bash`/`ops_bash`
  只按 POSIX 扫，修掉 `<# … #>` 块注释与 `Start-Job { … }` 块被当成前台暂停；`job_output` 的 `timeoutMs` /
  `timeout` 别名直接拒绝（以前只读 `timeout_ms`，别名被静默忽略＝无限等待）；新增 `limitFailure()`；
  文件头写明「宿主在 pre-execute 前 `deepFreeze` 参数、改写输入不可行」这一现实约束。
- **`lib/runtime.mjs`**：截断等待结果按各工具输出 schema 成形（`ask_user_question` 用
  `{pending, callId, message}`，其余走 `isError` 通道、不带 `value`），修掉 `job_output` / `run_code`
  在宿主侧变成 `invalid output` 的问题；首次夹取失败记 warning，不再静默。
- **`lib/derive.mjs`**：创造模式支路（`strictSurface=false`）在官方没有 `tool-skill` 行时，以前不看宿主是否
  安装就 push 一行 `@deepseek-ai/dsh-tool-skill`，违反「绝不新增指向失效模块的行」；现在与 `tool-cordis`
  分支一致，先解析模块，解析不到就记 note 跳过。
- **`scripts/check.mjs`**：补齐第 8/9/10 段横幅（现在真的是十段，此前只有 `/7`）；新增 `nodeBinary()`
  （Electron 宿主里 `process.execPath` 是 GUI 二进制，不能用来跑 `--check` 与 .mjs）；给运行时冒烟与
  等待冒烟加「应有多少条正向断言」的下限。
- **测试**：修掉五处假绿——`runtime-waits-smoke` 的 `if (guard && inbox && claimed)` 整段静默跳过、
  `regression.mjs` 独立运行失败仍 exit 0、`derive-regression` 里 `length >= length` 的恒真断言、
  `runtime-smoke` 的 `guard2?.()` 与缺失直接运行入口、`check.mjs` 只查 failures 不查条数。
  `index-regression` 去掉硬编码 `C:\\dsh-home\\profiles\\desktop` 与无条件覆盖 `EVOLVE_ROOT`，并清理临时目录；
  `check.mjs` 与 `index-regression` 另挂 `process.on('exit')`，断言失败或中断也会删掉临时状态目录。
- **用例数**：等待回归 58 → 89、派生回归 17 → 21、运行时等待冒烟 13 → 15、运行时冒烟 0 → 7（可独立运行）。
- **文档**：README 的工具面表述（额外多一个 `evolve` 工具）、`tools/pre-execute` 的真实行为、
  命令工具超时不可注入、配置路径默认值、自检数字与 asar 复核证据一并更正。
## 0.3.0 — 学习 `dsh-deep-ptc-mode` 后的加固

对照 Deep PTC 2.x 的「五个基本问题」与本地 1.9.3 源码，取长补短（工具面仍保持官方 PTC 原样）：

- **重写前台暂停静态检查**：新增 `lib/pause-lint.mjs`（借鉴 deep-ptc 的 `sleep-lint.mjs` 思路，独立精简实现）。
  shell 按简单命令分词，字符串/注释/heredoc/后台 `&`/`Start-Job` 块不再误报；支持 `sleep 2m 30s`、
  `sleep infinity`、`timeout /t -1`、`-Milliseconds`、嵌套 `bash -c` / `pwsh -Command` / `wsl`。
  `run_code` 先 mask 注释与字符串，再识别常量别名、`setInterval`、`Atomics.wait`、watchdog 定时器、
  Python `time.sleep` / `asyncio.sleep`。旧的两组正则被替换。
- **插话语义收紧**（借鉴 `reachable.mjs`）：只认 `message.source.kind === 'user'` 的真实用户消息；
  维护「未读用户消息」Map，未读期间 `guard` 拒绝再次 `job_output(wait:true)`（job 仍在后台，完成会通知）；
  `agent/inbox/claimed` 清除标记，并用 TTL 兜底避免宿主不发 claimed 时卡死；注入段给出相应提示。
- **轮询上限与提问边界**：新增 `maxPollsPerProgram`（默认 3，1–20），按 `rootCallId + jobId` 计数，
  拒绝 `run_code` 内忙轮询；`ask_user_question` 的 `timeout <= 0`（不只是 -1）一律拒绝。
- **会话 resolve 前检查上游**（借鉴 `freshness.mjs`）：包装一次 `ctx.agentPresets.resolve`，仅在解析
  `evolve-ptc` 时触发幂等的 `install('pre-resolve')`，5 秒超时保护、`Symbol.for` 防重复包装、卸载恢复
  原方法。官方 PTC 升级能被新建/恢复的会话立刻继承，已有会话由宿主保留的预设代次继续运行，无轮询定时器。
- **契约增强**：新增进度可见义务（首次工具调用前说明意图，每 1–2 步汇报发现、判断与下一步，含假设与死路）。
- **验证扩充**：等待回归 34 → 58 例、运行时等待冒烟 9 → 13 例、index 回归 7 → 12 例；
  自检新增契约「进度必须可见」断言。文档、locale 与版本同步。

保留 0.2.0 的全部能力；未移植 Deep PTC 的两层 `composedPreset` 身份适配与按需工具/技能目录
（会改变本模式承诺保留的工具面），已在 README「已知限制」说明。

## 0.2.0 — DeepSeek 工作契约 + 代码化等待限制

- **人设只换一份工作契约**：`lib/persona.mjs` 明确 DeepSeek 身份与无限 Token 预算；禁止为省 Token
  跳过读取、命令执行、验证、交叉检查与完整论证；要求最强模型 + 完整推理链的极限深度思考、多重 AI
  工具与多 agent 智能体团队协作互证；不简化、不吝惜 Token / 算力 / 时间。按预计耗时分档：≤5 分钟
  直接做、5–20 分钟告知计划但不等待审批、>20 分钟必须先获批、意图不清先提问确认。
- **工具面与调用接口保持官方 PTC 原样**：新增 `strictSurface`（默认 true），派生不再追加创造模式
  增量行；只覆写官方行的 config（shell 的 `promoteOnTimeout` / `enableRunInBackground`、
  `tool-jobs` 的 `waitTimeoutMs` / `maxWaitTimeoutMs`、`tool-ask-user` 的 `mode: timed` + `timeout`）。
- **等待限制由代码实现**（新增 `lib/waits.mjs` 纯函数层 + runtime 接入）：
  - `tools/pre-execute` 原地夹取 `timeoutMs` / `timeout_ms` / `timeout`；
  - `tools.guard` 同步拒绝超过 `maxPauseSeconds` 的前台暂停、`run_code` 长定时器、无限期提问与
    超阈值等待（参数被冻结时也能兜住）；
  - `tools/execute` 给 `job_output` / `ask_user_question` / `run_code` 挂 `exec.signal` deadline，
    结束后还原上游信号、不丢弃工具 promise；命令工具不挂 deadline，避免误杀进程；
  - 监听 `agent/inbox/inserted` / `claimed`，用户插入消息时立即结束当前等待；
  - 前台命令超时由宿主 `promoteOnTimeout` 自动转后台 job，用 `job_output` 收结果。
- **上游增删改不破坏已有会话**：派生按能力（id / 包名 / 关键词）定位行，不写死 id；官方移除某行
  时跳过配置且不新增失效模块行；persona 行缺失时由运行时 `systemPrompt.section` 注入同一份契约
  （`contractFallback`）；派生结果注册前做合法性校验，失败保留上一次成功组合，重注册失败恢复旧注册。
- **新增配置键**：`strictSurface`、`waitGuards`、`maxPauseSeconds`、`askTimeoutSeconds`、
  `abortOnUserInput`，贯通 DEFAULTS / schema / `cordis.patch.yml` / runtimeConfig / 本地覆盖文件。
- **自检增强**：`scripts/check.mjs` 断言新契约条款与官方行 config 覆写，新增
  `test/waits-regression.mjs`（34 例）、`test/derive-regression.mjs`（17 例，覆盖上游改名/移除/新增）、
  `test/runtime-waits-smoke.mjs`（9 例）；`npm run check` 覆盖 `lib/waits.mjs`。
- 文档（README / README.zh / locale / DETAIL / DETAIL.zh）与 `package.json` 同步到 0.2.0。

验证：`node --check` 全部源文件通过；`node scripts/check.mjs` 全绿（7 段 + 回归 4 组 + 13 源文件
语法 + locale 对称）；另用**已安装 Harness asar 内的官方 `ptc.patch.yml`** 作为
`EVOLVE_PTC_UPSTREAM` 实跑派生，全部检查通过。

保留 0.1.x 的 `evolve` 工具、任务账本、四个检测器、规则库与创造模式，行为不变。

## 0.1.5

修复冒烟测试发现的四处问题（安装/回滚的失败路径此前会误导调用方）：

- **install 失败不再假装「profile 没被改动」**：读宿主返回的 `error.code / error.diagnostic / nextStep` 原样透出，
  并用 `bundleResidue` 核对 package.json / node_modules / pnpm-lock，明确区分「宿主报失败但磁盘已写入」
  与「确实没装」，后者才给「重试」，前者给「doctor 或 rollback」二选一。
- **rollback 会真正清掉依赖残留**：快照写回前先请宿主 `removeBundle`（此时包还在 catalog 里），
  写回后再用 `cleanBundleResidue` 兜底删 node_modules 链接与 pnpm-lock 条目，并如实报告
  「已清理了什么 / 还剩什么」。不再用 `profileDoctor` 判断回滚结果（它检查的是「包装好了没」，
  与回滚后应有的「包不在」语义相反）。
- **冒烟测试桩按注入契约校验**：`ctx.tools` 改为 getter，入口没有 `export const inject = ['tools']`
  时访问即抛错；`ctx.get(name)` 同样只放行 inject 里声明过的服务，让「忘记声明 inject」在试跑阶段
  就暴露，而不是等宿主拒绝激活。
- **rollback 不带包名也能清对**：`evolve({action:"plugin",op:"rollback"})` 的常见形态没有 name/path，
  现在用「当前 profile 比快照多出来的 dependencies + dsh.profile.bundles」反推目标包，逐个
  宿主卸载 → 本地清残留 → 复核，不再依赖默认猜一个包名。
- **测试子进程用真实 node**：优先 `DSH_NODE`，其次 PATH 上的 `node`，最后才退回 `process.execPath`，
  修掉在桌面客户端里 `process.execPath` 指向 GUI 二进制导致 harness 输出为空的问题；
  临时目录也改为只接受绝对且存在的候选，避免 `os.tmpdir()` 异常值。

验证：`node scripts/check.mjs` 全绿（含创造模式端到端与运行时冒烟）；另用假 profile 对
install 失败、rollback 残留两条路径做了独立子进程回归。
