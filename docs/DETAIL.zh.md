# 进化 PTC 模式 — DeepSeek 工作契约

本模式加载时派生官方 PTC 预设、继承其工具面与调用接口，只把人设替换为一份工作契约。0.4.0 用同名的
`ask_user_question` 工具接管官方提问行，并新增 `evolve_task`、`evolve_sleep` 与保留的 0.1.x `evolve` 工具；
等待限制由运行时代码强制。

## 契约

- DeepSeek 身份、无限 Token 预算、最强模型与完整推理链；不得为节省 Token、算力或时间跳过读取、
  命令执行、验证与交叉检查。
- 穷尽式读取 → 真实执行 → 回读验证 → 收尾报告（路径、证据、未完成项）。
- 复杂推论用多重 AI 工具与多 agent 智能体团队协作互证。
- 耗时分档：≤5 分钟直接做；5–20 分钟给简洁计划但不等待审批；>20 分钟或不可逆/系统改动须先获批；
  意图不清先提问。

## 代码强制的等待上限

- shell 行：`promoteOnTimeout` 让前台命令在 `foregroundSeconds` 到点时转为后台 job，而不是被杀掉。
- `tool-jobs`：单次等待的默认值与硬上限都夹到前台阈值。
- `ask_user_question`：移除官方 `tool-ask-user` 行，由 `dsh-evolve-ptc/ask-tool` 注册同名工具；超时上限由
  `askTimeoutSeconds` 控制，超时返回 `pending` 且问题卡仍可回答，用户插话立即结束等待；`waitGuards`
  开启时拒绝 `timeout: -1`。
- `tools/pre-execute` 只做检查：宿主冻结 `exec.arguments`，改写落不了地；`tools/guard` 拒绝长暂停、
  `run_code` 长定时器、无限期提问、`timeoutMs` / `timeout` 别名与超阈值等待；`tools/execute` 给等待类
  工具挂符合 schema 的 deadline；用户插入消息立即结束当前等待。

配置在设置卡片或 `$DSH_HOME/evolve/config.json` —— 代码默认是 `~/.dsh/evolve/config.json`，
本机安装器把 `DSH_HOME` 设成 `C:\dsh-home`。键：`foregroundSeconds`、`maxPauseSeconds`、
`askTimeoutSeconds`、`waitGuards`、`abortOnUserInput`、`strictSurface`，改完需重启 DSH。
本地自检：`node scripts/check.mjs`。

## 0.4.0 — 执行环境 / 可中断交互 / 任务卡 / 本地路由

- **执行环境**：`environment` 支持 `auto / wsl / powershell / zsh / bash`；`auto` 在 Windows 解析为
  PowerShell、macOS 为 Zsh、Linux 为 Bash。PowerShell 沿用宿主沙箱；WSL、Zsh 与 Windows 原生 Bash 改写
  执行器启动参数（`wsl.exe --exec bash -lc`、`zsh -lc`、`bash -c`），只允许 `danger-full-access`，其它
  沙箱模式直接拒绝。`environment-row` 把解析出的环境注入系统提示。配置键：`environment`、
  `wslDistribution`、`shellExecutable`。
- **ask / task / sleep 工具**：提问工具如上；`evolve_task` 管理任务卡（`create / update / read / check /
  complete` 以及 `project_read / project_card`），验收项自动编号 `A1…`，全部 done 才允许 `complete`，
  并把 `PROJECT-CARDS.md` 写入工作区；`evolve_sleep`（`start / status / pause / resume / complete`）通过
  `ctx.goals` 驱动宿主 goal。超时后才到达的提问回答会在宿主写入用户消息前按 `callId` 补回原选项 id（`option_ids: true`、`answer_ids`、`selected_options`）；侧边栏任务卡区轮询 `/evolve-ptc/task/view` 展示目标、约束、验收与证据。
- **本地 HTTP 路由**：`/evolve-ptc/status`、`/evolve-ptc/task/view`、`/evolve-ptc/task/check`、
  `/evolve-ptc/project/cards`、`/evolve-ptc/cards/received` 均为精确路由，带 `auth: 'anonymous'`、CORS `*`、
  OPTIONS 204 与 64KB POST 体上限，仅用于本机。宿主 0.2.2-rc.5 的 `dsh-client-connection` 在 `webserver/authorize` 拦截跨源 `Origin`（403），所以同源页面与无 `Origin` 的本机客户端可用，其它源页面不可直接调用。
- **宿主兼容**：工具输出 schema 声明 `{ type: 'json' }`（宿主拒绝未显式带布尔 `additionalProperties` 的
  `{ type: 'object' }`）；插件 `apply` 只 `await` fiber 不返回（否则 `Invalid effect`）；`ctx.effect` 的
  回调写成 `() => () => cleanup()`，因为 Cordis 会立即调用回调获取 disposer。
- **回归**：新增 `test/features-regression.mjs` 共 60 项；`node scripts/check.mjs` 十段全绿（派生 25、等待
  122、运行时等待冒烟 16、GUI 5、0.4.0 功能 60）。

## 0.3.0 加固

静态暂停检查忽略字符串、注释、heredoc 与后台作业，同时识别复合 sleep、无限等待与嵌套 shell 程序。
只有真实用户消息才结束等待；消息未读期间拒绝再次 `job_output` 等待；单个 `run_code` 程序对同一 job
的轮询不超过 `maxPollsPerProgram` 次。会话 resolve 前检查一次已安装的官方 PTC 声明，让新会话继承升级、
已有会话不受打扰。

## 0.3.1 第二轮修复（遗留缺陷）

按 `REMAINING-BUGS-0.3.1.md` §4 拍板：P0 全修、P1 修 5/7/8/11、BUG-6 只做静态识别 + 文档、
BUG-9/10 保持设计补文档、P2 修 12/13。

- 正则字面量（`if (ok) /…/`）不再误报；紧凑时长 `2m30s`、timespan `1:30`、`Wait-Job` 管道与
  `ForEach-Object` 内联块都能识别。
- 阻塞式子进程序、`Atomics.wait` 字符串实参、200000 字符长源码、`ping -n/-c` 计数等待、同步忙等与
  微任务饥饿纳入静态检查；同步忙等的运行期不可抢占性写入已知限制。
- `pre-execute` 移除结构性无效的 `applyPatch`；shell 能力匹配收紧为精确包名/id。
- 新增 5 条 GUI 验收无头等价断言。用例数：等待 122、派生 24、运行时等待冒烟 16。

## 0.3.1 修复（完整自检发现）

0.3.0 的自检跑了 check.mjs 十段、89 条等待回归与一个真实运行实例，发现的是真缺陷，0.3.1 逐条修掉。

**暂停遮罩**（`lib/pause-lint.mjs`）。`maskCode` 改为互递归的 `scanCode(start, stopAtBrace)`（:265）/
`scanString(start)`（:308）：单行引号仍在本行结束，反引号模板与 Python 三引号合法跨行，里面的示例文本不再
被当真代码；`${…}` 插值按代码递归扫描（以前它反而看不见）。`maskCode` 本体在 :258。

**跨语言否决**。`auto` 模式以前对 TypeScript 与 Python 两遍结果取 `Math.max`，TS 模板里的 Python 示例会把
合法程序判成暂停。现在两遍各留遮蔽图，`blankedByOther`（:416，调用在 :461/:486/:502）否决「被对方当字符串遮住」的命中。

**正则与引号启发式**。含反引号的正则以前被当模板开头、遮到文件尾，后面的真定时器漏报；含 `'` 的正则经另一种
语言的字符串遮罩同样遮到 EOF。`startsExpression(code, at)`（:246）按前一 token 判断位置，配合
`REGEX_PREFIX_CHARS`（:237）与 `REGEX_PREFIX_WORDS`（:241）；`<` 后紧跟 `/` 是 JSX 闭合标签、不是正则起点，
撇号两侧都是字母（`<p>don't</p>`）时按文本跳过。`blankedByOther` 只在「另一边的遮蔽已闭合」时否决，
遮到 EOF 视为误解析、不算暂停证据。

**方言钉住**。`dialectFor(tool)`（`lib/waits.mjs:46`）把 `pwsh`/`powershell` 固定为 PowerShell 扫描，
`bash`/`ops_bash` 固定为 POSIX，其余工具才用 `auto`（两方言取最大）。PowerShell 块注释 `<# … #>` 与
`Start-Job { … }` 块不再被误判为前台暂停。

**定时器别名与 shell 小数**。`node:timers/promises` 的绑定以前完全没建模：`import { setTimeout as delay }`
后调用 `delay(…)`、`import tp from 'node:timers/promises'` 后调用 `tp.setTimeout(…)` 都漏判；现在第一个
实参按毫秒读。shell 的 `sleep .5` / `sleep 0.5` 因前导小数点被跳过，现在能识别。

**结果载荷契约**。宿主会用工具输出 schema 校验成功结果的 `value`（`additionalProperties: false`）。0.3.0 用
统一的 `{pending, reason, tool, foregroundSeconds, message}` 替换超时结果，于是 `job_output`（`{text, job}`）
与 `run_code`（`{logs}`）在宿主侧变成「tool … returned invalid output」，模型看不到「请改后台」的提示。
`limitFailure(message, extra)`（`lib/waits.mjs:302`）改走 `isError` 通道、不带 `value`；只有提问工具的限时
schema 允许 `{pending, callId, message}`。

**别名**。`job_output` 只认 `timeout_ms`，写成 `timeoutMs`/`timeout` 会被静默忽略＝无限等待。`inspectCall`
（:98，别名拒绝在 :119-122）与 `guardDecision` 现在直接拒绝并说明原因。

**真正生效的限制**。宿主在 `tools/pre-execute` 之前就深冻 `exec.arguments`，且契约明确排除参数改写，所以
`applyPatch` 永远写不进去。真正起作用的是 `tools.guard` 的同步拒绝与派生行配置：`tool-jobs` 的
`waitTimeoutMs`/`maxWaitTimeoutMs` = `foregroundSeconds * 1000` → 30000 ms，`tool-ask-user` 的
`mode: 'timed'` + `timeout: askTimeoutSeconds` → 30 秒（`lib/derive.mjs:325-338`）。命令工具的超时来自执行器
（本机实测 300000 ms），插件注入不了；`tools/execute` 的 deadline 只挂在 `job_output`、`ask_user_question`、
`run_code` 上。

**自检基建**（`scripts/check.mjs`）。现在是真的十段，各自打印 `[1/10]`…`[10/10]` 横幅
（:75/:94/:132/:197/:259/:311/:341/:360/:380/:397；8–10 段以前是裸注释）。`nodeBinary()`（:69）优先
`DSH_NODE`，因为 Electron 宿主的 `process.execPath` 是 GUI 二进制。运行时冒烟与等待冒烟要求正向断言条数
下限，事件缺失导致整段被跳过时不再算通过。

**测试假绿**。`runtime-waits-smoke` 的 guard/inbox/claim 整段在事件缺失时静默跳过；`test/regression.mjs`
失败仍 exit 0；`test/derive-regression.mjs` 的 `length >= length` 恒真；`test/runtime-smoke.mjs` 把缺失的
`guard2` 记成 OK 且没有直接运行入口；`test/index-regression.mjs` 硬编码 `C:\dsh-home\profiles\desktop`、
无条件覆盖 `EVOLVE_ROOT`、遗留临时目录。

**用例与证据**。等待 89（89/89 通过）、派生 21、运行时等待冒烟 15、运行时冒烟 7、index 12、regression 8；
`node scripts/check.mjs --verbose` 全绿 exit 0。派生 21 例新增「官方行被删且模块不在 → 不建行」与
「模块已装 → 等价行」两条（`tool-skill` 在 `lib/derive.mjs:241-246` 先解析模块，和 `tool-cordis` 对齐）。
`test/fixtures/ptc.patch.yml` 与已安装 asar 内的 `@deepseek-ai/dsh-web-app/presets/ptc.patch.yml` 逐字节相同
（7099 字节、138 行，sha256 `838665E063DC8BCAB4CAF24E41EC848373C434DF4262FEB981306944E1CEC7FD`）；
真实 Electron 下派生 24 行 → 25 行。

**仍会漏判**。`Atomics.wait(a, 0, 0, '60000')`（字符串参数在遮罩阶段已被抹掉）、未导入的
`foo.setTimeout(…)`，以及只看第一个实参的 watchdog 豁免。
