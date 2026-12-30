// Evolve PTC 客户端：在 DSH 设置页注册「进化 PTC」分区，并在插件管理页显示同一张设置卡片。
// 外形照 dsh-deep-ptc-mode 的 lib/client.js：window.__ModuleLoader__.load + factory(require)。
window.__ModuleLoader__.load({ id: 'dsh-evolve-ptc', factory: require => {
  const React = require('react');
  const h = React.createElement;
  // 设置表单的命名空间，与 cordis.patch.yml 里那一行的 id 一致，表单由宿主按此 id 提供。
  const NS = 'evolve-ptc-settings';
  // 文案字典的命名空间，供 locale 服务、槽位 label 与 locale/*.json 对应。
  const LOCALE_NS = 'evolve-ptc';
  // 插件 package 名，用作槽位条目的稳定 id 前缀。
  const PLUGIN = 'dsh-evolve-ptc';
  // 设置页分区的短 id，和 deep-ptc 用 'deep-ptc' 的做法一致。
  const SLOT_ID = 'evolve-ptc';
  // 宿主客户端上下文：侧栏打开子代理会话与输出文件时需要 sidebarRight 服务。
  let hostCtx = null;
  // 与 deep-ptc 相同：只依赖这三个客户端服务。
  // 只声明真的存在的客户端服务：本构建的客户端服务目录里没有 configForms，
  // 把它写进 inject 会让 apply 永远等不到依赖而静默不执行（槽位一个都不会注册）。
  // 表单服务因此改为按需用 ctx.get('configForms') 取，取不到就走只读展示。
  const inject = ['slots', 'locale'];
  // 配置默认值，与 cordis.patch.yml 的 config 段保持一致。
  const DEFAULTS = {
    environment: 'auto', wslDistribution: '', shellExecutable: '', foregroundSeconds: 30,
    strictSurface: true, waitGuards: true, maxPauseSeconds: 5, askTimeoutSeconds: 30,
    abortOnUserInput: true, maxPollsPerProgram: 3, processInjection: true, injectionEvery: 1,
    stallSeconds: 240, correctiveBlocks: true, hardBlockAfter: 3, rulesInjection: true,
    maxRules: 8, creationMode: true, pluginWorkspace: '', autoRollback: true,
    snapshotBeforeInstall: true, ledgerRetentionDays: 14,
  };
  // 两套内联文案；键名与深 PTC 的字典形状对齐（title/summary/save/saving/saved/failed/readOnly/loading）。
  const dictionaries = {
    zh: {
      waitGuards: '等待保护', waitGuardsHint: '限制长时间前台等待与重复轮询。',
      abortOnUserInput: '用户插话时停止等待', abortOnUserInputHint: '收到新消息后及时交还控制权。',
      maxPauseSeconds: '前台暂停上限（秒）', maxPauseSecondsHint: '1–60 秒，默认 5 秒。',
      askTimeoutSeconds: '限时提问上限（秒）', askTimeoutSecondsHint: '5–600 秒，默认 30 秒。',
      maxPollsPerProgram: '单次程序轮询上限', maxPollsPerProgramHint: '针对同一后台任务，1–20 次。',
      correctiveBlocks: '纠错提示', correctiveBlocksHint: '检测到问题时注入纠错提示。',
      hardBlockAfter: '连续命中拦截阈值', hardBlockAfterHint: '同一检测器连续命中 2–8 次后要求反思。',
      strictSurface: '保留官方工具集', strictSurfaceHint: '开启时不追加创造模式工具，核心任务与提问工具仍可用。',
      processInjection: '注入进度摘要', processInjectionHint: '将任务台账摘要加入系统提示。',
      injectionEvery: '摘要刷新间隔', injectionEveryHint: '每 1–20 步刷新一次。',
      snapshotBeforeInstall: '安装前快照', snapshotBeforeInstallHint: '安装插件前备份配置。',
      autoRollback: '自动回滚', autoRollbackHint: '插件安装或健康检查失败时回滚。',
      ledgerRetentionDays: '台账保留天数', ledgerRetentionDaysHint: '0–365 天，填 0 关闭自动清理。',
      pluginWorkspace: '插件工作区', pluginWorkspaceHint: '留空使用 $DSH_HOME/evolve/workspace。',
      waitGroup: '等待与中断', evolveGroup: '进度与纠错', installGroup: '插件开发与安装',
      discard: '放弃修改', settingsConflict: '设置已在别处更改。放弃草稿后可载入最新值。',
      taskLoading: '正在读取任务卡…', active: '进行中', paused: '已暂停', completed: '已完成', cancelled: '已取消',
      pause: '暂停任务卡', resume: '继续任务卡', cancel: '取消任务卡', confirmCancel: '确认取消',
      cancelHint: '取消后此任务卡不可恢复。任务卡操作不会终止正在执行的命令。',
      keepTask: '保留任务卡', progress: '已通过 {done}/{total}', edit: '编辑验收', done: '验收通过', pending: '待核对',
      evidence: '证据', evidenceRequired: '标记通过前，请填写验证结果。', applyCheck: '保存验收',
      conflict: '任务卡已变化。请核对最新内容。如有草稿请先复制，再放弃并重新编辑。', taskSaved: '任务卡已更新。',
      writeFailed: '任务卡更新失败。', oldTask: '此版本未提供任务修订号，只能查看。',
      providerConflict: '检测到另一个 Deep PTC 预设。请在当前配置只启用一份插件，避免路由或卡片重复。',
      reduced: '宿主进入安全模式，部分功能已停用。请检查插件日志。', snapshotMode: '正在使用备用预设，请检查宿主声明和运行日志。',
      published: '最近注册的预设工具', publishedQuestion: '提问', publishedTask: '任务',
      pendingChange: '当前设置与已注册工具不同。请稍后刷新，检查工具覆盖或注册错误。',
      revision: '修订 {revision}', diagnostics: '运行诊断', diagnosticsFailed: '无法获取运行诊断。',
      registered: '已注册', unregistered: '未注册', unknown: '未知', upstream: 'PTC 来源', target: '目标版本',
      overrides: '本地配置覆盖项', generation: '加载代次', enabled: '已启用', disabled: '已关闭',
      lastError: '最近错误', bundled: '内置', external: '外部', none: '无', showAll: '全部展开', showLess: '收起',
      openAgentFailed: '无法打开子代理会话。',
      title: '进化 PTC',
      welcomeTitle: '先看看这 6 项常用设置',
      welcomeIntro: '以下是初始值，已有设置和会话授权保持不变。安装或更新后只提醒一次。',
      welcomeSession: '会话右侧栏 → Deep Group → 子代理与协作',
      welcomeLimit: '最大并发', welcomeCount: '{n} 个子代理',
      welcomeLimitHint: '实际并发受 DSH 上限限制。遇到限流时可先降到 1 或 2。',
      welcomePermission: '子代理权限', welcomeConsult: '只读咨询',
      welcomePermissionHint: '查问题、审代码时保持只读。需要执行时再核对任务并授权。',
      welcomeSettings: '设置 → 进化 PTC',
      welcomeAuto: '自动', welcomeSeconds: '{n} 秒', welcomeDays: '{n} 天',
      welcomeShell: '基础设置 · 项目需要特定 Shell 时再切换，保存后新建会话。',
      welcomeForeground: '开发与纠错 → 等待与中断 · 超过阈值后命令转到后台继续运行。',
      welcomeLedger: '开发与纠错 → 进度与纠错 · 需要长期回溯时可调大，填 0 关闭清理。',
      welcomeSkills: '自动保留全部已加载的 Skill', welcomeOff: '关闭',
      welcomeSkillsHint: 'Skill 管理 · 开启后，压缩上下文时会保留所有已加载的技能。',
      welcomeDone: '知道了',
      waitingForForms: '正在等待宿主提供 evolve-ptc-settings 配置表单。若一直未显示五个标签页，请核对桌面插件版本及加载日志，重新载入插件。',
      summary: '执行环境、Skill、卡片、Deep Group 协作、开发与纠错。',
      description: '这些设置写入 Evolve PTC 的插件配置，保存后对之后新建的会话生效。',
      presetName: '进化 PTC 模式',
      presetDescription: '在官方 PTC 之上加入可验证的电脑操作契约、任务台账、自我纠错检测与跨会话规则积累。',
      environment: '执行环境',
      environmentHint: '命令实际使用的 Shell。auto 在 Windows 用 PowerShell，macOS 用 Zsh，其他平台用 Bash。',
      auto: '自动（按当前系统选择）',
      wsl: 'WSL Bash（Windows）',
      powershell: 'PowerShell（Windows）',
      zsh: 'Zsh（macOS / Linux）',
      bash: 'Bash（macOS / Linux；Windows 需自带 bash.exe）',
      foreground: '前台命令转后台阈值',
      foregroundHint: '前台命令超过该秒数会转为后台任务，范围 5–600，默认 30。',
      creationMode: '创造模式',
      creationModeHint: '开启后先脚手架、校验、冒烟测试再安装新插件，失败自动回滚。',
      rulesInjection: '自进化规则注入',
      rulesInjectionHint: '把跨会话积累的规则注入系统提示，让改过的问题不再复发。',
      maxRules: '每次注入的规则上限',
      maxRulesHint: '单次注入的规则条数上限，范围 1–20，默认 8。',
      stallSeconds: '停滞判定秒数',
      stallSecondsHint: '后台任务连续无变化超过该秒数即报告为停滞，范围 60–3600，默认 240。',
      invalid: '有数值不在允许范围内，请先修正。',
      save: '保存', saving: '保存中…', saved: '已保存，之后新建的会话将使用这些设置。',
      failed: '未能保存，请检查数值范围，或设置是否已在其他窗口被修改。',
      readOnly: '当前设置为只读。', loading: '正在读取设置…',
      unavailable: '当前宿主未提供这项设置的配置表单。',
      wslDistribution: 'WSL 发行版（可选）',
      wslDistributionHint: '留空使用默认发行版；设置后 WSL Bash 会通过 wsl.exe --distribution 进入该发行版。',
      shellExecutable: 'Shell 可执行文件（可选）',
      shellExecutableHint: 'zsh/bash 的绝对路径；Windows 上可填写 bash.exe 路径。留空使用系统默认。',
      sideTitle: '进化 PTC 面板',
      sideDescription: '任务控制、运行诊断、子代理、后台任务、输出文件、SSH 连接与工具状态。',
      sideEnvTitle: '执行环境',
      sideEnvEffective: '当前生效：{shell}',
      sideAgentsTitle: '子代理',
      sideAgentsEmpty: '没有子代理。',
      sideJobsTitle: '后台任务',
      sideOutputsTitle: '输出文件',
      sideSshTitle: 'SSH 连接',
      sideToolsTitle: '工具状态',
      sideToolsPreset: '当前预设：{preset}',
      sideToolsAsk: '提问卡：ask_user_question（回传问题/选项 id 与选项文字）',
      sideToolsTask: '任务卡：evolve_task（目标、约束、验收标准）',
      sideToolsSleep: '深度睡眠：evolve_sleep（由宿主 goal 轮次驱动）',
      sideToolsRoutes: '本机路由 /evolve-ptc/status · /evolve-ptc/diagnostics',
      sideTaskTitle: '任务卡',
      sideTaskEmpty: '当前会话还没有任务卡。',
      sideTaskRefresh: '刷新',
      sideTaskObjective: '目标',
      sideTaskConstraints: '约束',
      sideTaskAcceptance: '验收',
      sideTaskPending: '待核对 {ids}',
      sideTaskCompleted: '任务卡已完成',
      sideTaskFailed: '读取任务卡失败。',
      agentRunning: '运行中', agentCompleted: '已完成', agentIdle: '空闲', agentExternal: '外部',
      agentOpen: '打开子代理会话',
      jobRunning: '运行中', jobStopping: '停止中', jobCompleted: '已完成', jobKilled: '已终止', jobFailed: '失败',
      jobsEmpty: '没有后台任务。', jobsMore: '还有 {count} 项',
      outputsEmpty: '还没有输出文件。', outputPresented: '已呈现', outputTurn: '第 {turn} 轮',
      outputsMore: '还有 {count} 项', outputOpenFailed: '无法打开文件。',
      sshEmpty: '还没有 SSH 连接。', sshUsed: '第 {turn} 轮使用 {count} 次', sshFailed: '第 {turn} 轮失败 {count} 次',
      sshHint: '来自会话命令活动记录',
      durationHours: '{h} 小时 {m} 分', durationMinutes: '{m} 分 {s} 秒', durationSeconds: '{s} 秒',
    },
    en: {
      waitGuards: 'Wait guards', waitGuardsHint: 'Limit long foreground waits and repeated polling.',
      abortOnUserInput: 'Interrupt waits on new input', abortOnUserInputHint: 'Return control when a new message arrives.',
      maxPauseSeconds: 'Foreground pause limit (seconds)', maxPauseSecondsHint: '1–60 seconds, default 5.',
      askTimeoutSeconds: 'Timed question limit (seconds)', askTimeoutSecondsHint: '5–600 seconds, default 30.',
      maxPollsPerProgram: 'Polls per program', maxPollsPerProgramHint: '1–20 checks of the same background job.',
      correctiveBlocks: 'Corrective prompts', correctiveBlocksHint: 'Inject guidance when a detector reports a problem.',
      hardBlockAfter: 'Repeated detection threshold', hardBlockAfterHint: 'Require reflection after 2–8 consecutive hits from one detector.',
      strictSurface: 'Keep the official tool set', strictSurfaceHint: 'Omit additional creation tools. Core tasks and questions remain available.',
      processInjection: 'Progress summaries', processInjectionHint: 'Include task ledger summaries in the system prompt.',
      injectionEvery: 'Summary interval', injectionEveryHint: 'Refresh every 1–20 steps.',
      snapshotBeforeInstall: 'Snapshot before installation', snapshotBeforeInstallHint: 'Back up the profile before installing a plugin.',
      autoRollback: 'Automatic rollback', autoRollbackHint: 'Roll back if installation or health checks fail.',
      ledgerRetentionDays: 'Ledger retention in days', ledgerRetentionDaysHint: '0–365 days. Use 0 to disable cleanup.',
      pluginWorkspace: 'Plugin workspace', pluginWorkspaceHint: 'Leave empty to use $DSH_HOME/evolve/workspace.',
      waitGroup: 'Waiting and interruptions', evolveGroup: 'Progress and correction', installGroup: 'Plugin development and installation',
      discard: 'Discard edits', settingsConflict: 'Settings changed elsewhere. Discard your edits to load the latest values.',
      taskLoading: 'Loading task card…', active: 'Active', paused: 'Paused', completed: 'Completed', cancelled: 'Cancelled',
      pause: 'Pause card', resume: 'Resume card', cancel: 'Cancel card', confirmCancel: 'Confirm cancellation',
      cancelHint: 'Cancellation is permanent. Task card controls leave running commands untouched.',
      keepTask: 'Keep card', progress: '{done}/{total} passed', edit: 'Edit check', done: 'Passed', pending: 'Pending',
      evidence: 'Evidence', evidenceRequired: 'Enter a verification result before marking this check as passed.', applyCheck: 'Save check',
      conflict: 'The task changed. Review the latest values. Copy any draft you need before discarding edits.', taskSaved: 'Task card updated.',
      writeFailed: 'Could not update the task card.', oldTask: 'Read-only card. This server does not provide task revisions.',
      providerConflict: 'Another Deep PTC preset is registered. Enable a single provider to avoid duplicate routes or cards.',
      reduced: 'Safe mode is active. Some features are unavailable. Check the plugin log.',
      snapshotMode: 'Using a fallback preset. Check host declarations and plugin logs.',
      published: 'Last registered preset tools', publishedQuestion: 'Questions', publishedTask: 'Tasks',
      pendingChange: 'The current settings and registered tools differ. Refresh and check overrides or registration errors.',
      revision: 'Revision {revision}', diagnostics: 'Runtime diagnostics', diagnosticsFailed: 'Could not load runtime diagnostics.',
      registered: 'Registered', unregistered: 'Unregistered', unknown: 'Unknown', upstream: 'PTC provider', target: 'Target version',
      overrides: 'Local overrides', generation: 'Load generation', enabled: 'Enabled', disabled: 'Disabled',
      lastError: 'Latest error', bundled: 'Bundled', external: 'External', none: 'None', showAll: 'Show all', showLess: 'Show less',
      openAgentFailed: 'Could not open the subagent session.',
      title: 'Evolve PTC',
      welcomeTitle: 'Six settings to check before you start',
      welcomeIntro: 'These are defaults. Your settings and existing grants stay intact. This reminder appears once per installation or update.',
      welcomeSession: 'Session sidebar → Deep Group → Agents & work',
      welcomeLimit: 'Concurrent agents', welcomeCount: '{n} agents',
      welcomeLimitHint: 'DSH may impose a lower limit. Try 1 or 2 if you hit rate limits.',
      welcomePermission: 'Agent permission', welcomeConsult: 'Read-only',
      welcomePermissionHint: 'Keep reviews read-only. Check the task before granting execution access.',
      welcomeSettings: 'Settings → Evolve PTC',
      welcomeAuto: 'Automatic', welcomeSeconds: '{n} seconds', welcomeDays: '{n} days',
      welcomeShell: 'Basic · If your project needs a specific shell, save it and start a new session.',
      welcomeForeground: 'Developer → Waiting and interruptions · Longer commands continue in the background.',
      welcomeLedger: 'Developer → Progress and correction · Increase for longer histories. Set 0 to disable cleanup.',
      welcomeSkills: 'Automatically keep all loaded skills', welcomeOff: 'Off',
      welcomeSkillsHint: 'Skills · Enable to keep all loaded skills when context is compacted.',
      welcomeDone: 'Got it',
      waitingForForms: 'Waiting for the evolve-ptc-settings form. If the five tabs do not appear, check the desktop plugin version and logs, then reload the plugin.',
      summary: 'Environment, skills, cards, Deep Group, developer tools and feedback.',
      description: 'These settings write into the Evolve PTC plugin configuration and apply to sessions created afterwards.',
      presetName: 'Evolve PTC Mode',
      presetDescription: 'Adds a verifiable computer-operation contract, a task ledger, self-correcting detectors and cross-session rules on top of official PTC.',
      environment: 'Execution environment',
      environmentHint: 'Shell used for commands. auto picks PowerShell on Windows, Zsh on macOS and Bash elsewhere.',
      auto: 'Automatic (follows the current system)',
      wsl: 'WSL Bash (Windows)',
      powershell: 'PowerShell (Windows)',
      zsh: 'Zsh (macOS / Linux)',
      bash: 'Bash (macOS / Linux; Windows needs bash.exe)',
      foreground: 'Foreground-to-background threshold',
      foregroundHint: 'A foreground command running longer than this moves to a background job. Range 5-600, default 30.',
      creationMode: 'Creation mode',
      creationModeHint: 'Scaffold, validate and smoke-test a new plugin before installing it, then roll back on failure.',
      rulesInjection: 'Rule injection',
      rulesInjectionHint: 'Inject rules accumulated across sessions so a fixed problem does not come back.',
      maxRules: 'Rules injected per turn',
      maxRulesHint: 'Upper bound of injected rules. Range 1-20, default 8.',
      stallSeconds: 'Stalled job threshold',
      stallSecondsHint: 'A background job unchanged this long is reported as stalled. 60–3600 seconds, default 240.',
      invalid: 'A value is outside its allowed range. Fix it before saving.',
      save: 'Save', saving: 'Saving…', saved: 'Saved. Sessions created afterwards will use these settings.',
      failed: 'Could not save. Check the value ranges, or whether the settings changed in another window.',
      readOnly: 'Settings are read-only.', loading: 'Loading settings…',
      unavailable: 'This host does not serve a settings form for this plugin.',
      wslDistribution: 'WSL distribution (optional)',
      wslDistributionHint: 'Leave empty for the default distribution; WSL Bash enters the named distribution with wsl.exe --distribution.',
      shellExecutable: 'Shell executable (optional)',
      shellExecutableHint: 'Absolute path to zsh or bash; on Windows a bash.exe path. Leave empty for the system default.',
      sideTitle: 'Evolve PTC panel',
      sideDescription: 'Task controls, runtime diagnostics, subagents, jobs, files, SSH and tool state.',
      sideEnvTitle: 'Execution environment',
      sideEnvEffective: 'Effective: {shell}',
      sideAgentsTitle: 'Subagents',
      sideAgentsEmpty: 'No subagents.',
      sideJobsTitle: 'Background jobs',
      sideOutputsTitle: 'Output files',
      sideSshTitle: 'SSH connections',
      sideToolsTitle: 'Tool state',
      sideToolsPreset: 'Current preset: {preset}',
      sideToolsAsk: 'Question card: ask_user_question (returns question/option ids and option text)',
      sideToolsTask: 'Task card: evolve_task (objective, constraints, acceptance)',
      sideToolsSleep: 'Deep sleep: evolve_sleep (driven by host goal rounds)',
      sideToolsRoutes: 'Local routes /evolve-ptc/status · /evolve-ptc/diagnostics',
      sideTaskTitle: 'Task card',
      sideTaskEmpty: 'No task card for this session yet.',
      sideTaskRefresh: 'Refresh',
      sideTaskObjective: 'Objective',
      sideTaskConstraints: 'Constraints',
      sideTaskAcceptance: 'Acceptance',
      sideTaskPending: 'Pending {ids}',
      sideTaskCompleted: 'Task card completed',
      sideTaskFailed: 'Could not read the task card.',
      agentRunning: 'Running', agentCompleted: 'Completed', agentIdle: 'Idle', agentExternal: 'External',
      agentOpen: 'Open subagent session',
      jobRunning: 'Running', jobStopping: 'Stopping', jobCompleted: 'Completed', jobKilled: 'Killed', jobFailed: 'Failed',
      jobsEmpty: 'No background jobs.', jobsMore: '{count} more',
      outputsEmpty: 'No output files yet.', outputPresented: 'Presented', outputTurn: 'Turn {turn}',
      outputsMore: '{count} more', outputOpenFailed: 'Could not open the file.',
      sshEmpty: 'No SSH connections yet.', sshUsed: 'Used {count}× in turn {turn}', sshFailed: 'Failed {count}× in turn {turn}',
      sshHint: 'From session command activity',
      durationHours: '{h}h {m}m', durationMinutes: '{m}m {s}s', durationSeconds: '{s}s',
    },
  };
  // 内联样式：只用宿主主题变量，不写死颜色，也不引入 CSS 文件。
  const STYLE = {
    page: { display: 'grid', gap: '12px', maxWidth: '640px' },
    form: { display: 'grid', gap: '12px', maxWidth: '600px' },
    field: { display: 'grid', gap: '4px' },
    label: { color: 'var(--dsw-alias-label-primary)', fontWeight: 500, fontSize: '13px' },
    hint: { margin: 0, color: 'var(--dsw-alias-label-tertiary)', fontSize: '12px', lineHeight: 1.6 },
    note: { margin: 0, color: 'var(--dsw-alias-label-secondary)', fontSize: '13px', lineHeight: 1.6 },
    error: { margin: 0, color: 'var(--dsw-alias-state-error-primary)', fontSize: '12px', lineHeight: 1.6 },
    ok: { margin: 0, color: 'var(--dsw-alias-state-success-primary)', fontSize: '12px', lineHeight: 1.6 },
    control: {
      width: '100%', padding: '8px 10px', borderRadius: '6px', boxSizing: 'border-box',
      font: 'inherit', color: 'inherit', background: 'var(--dsw-alias-bg-base)',
      border: '1px solid var(--dsw-alias-border-l1)',
    },
    switchRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' },
    switchText: { display: 'grid', gap: '2px' },
    track: {
      position: 'relative', flex: '0 0 auto', width: '40px', height: '22px', padding: 0,
      borderRadius: '999px', border: '1px solid var(--dsw-alias-border-l1)',
      transition: 'background-color 120ms ease',
    },
    thumb: {
      position: 'absolute', top: '2px', width: '16px', height: '16px', borderRadius: '50%',
      background: 'var(--dsw-alias-bg-base)', transition: 'left 120ms ease',
    },
    actions: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' },
    button: {
      justifyContent: 'start', padding: '7px 16px', borderRadius: '6px', font: 'inherit',
      cursor: 'pointer', color: 'var(--dsw-alias-label-primary)',
      background: 'var(--dsw-alias-bg-base)', border: '1px solid var(--dsw-alias-border-l1)',
    },
    summary: { cursor: 'pointer', fontSize: '13px', fontWeight: 500, padding: '6px 0' },
    box: { display: 'grid', gap: '6px', minWidth: 0, padding: '8px', borderRadius: '8px', border: '1px solid var(--dsw-alias-border-l1)' },
    smallButton: { justifySelf: 'start', cursor: 'pointer', padding: '4px 8px', background: 'transparent',
      color: 'inherit', fontSize: '12px', border: '1px solid var(--dsw-alias-border-l1)', borderRadius: '6px' },
    sidePanel: { overflowWrap: 'anywhere', gridTemplateColumns: 'minmax(0, 1fr)', display: 'grid', gap: '14px', padding: '12px', alignContent: 'start' },
    sideSection: { minWidth: 0, display: 'grid', gap: '6px' },
    sideLabel: { flexWrap: 'wrap', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', color: 'var(--dsw-alias-label-primary)', fontWeight: 600, fontSize: '12px' },
    sideNote: { margin: 0, color: 'var(--dsw-alias-label-tertiary)', fontSize: '12px', lineHeight: 1.6 },
    sideList: { listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '4px' },
    sideItem: { display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 },
    sideButton: { display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, width: '100%', padding: '4px 0', border: 0, background: 'transparent', color: 'inherit', font: 'inherit', textAlign: 'left', cursor: 'pointer' },
    sideName: { flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--dsw-alias-label-primary)', fontSize: '12px' },
    sideMeta: { flex: '0 0 auto', color: 'var(--dsw-alias-label-tertiary)', fontSize: '11px' },
    sideDot: { flex: '0 0 auto', width: '6px', height: '6px', borderRadius: '50%', background: 'var(--dsw-alias-label-tertiary)' },
  };
  // 没有订阅可加时的空实现，形状与真订阅的返回值一致。
  const noSubscribe = () => () => {};
  // form 缺失时给 useSyncExternalStore 用的静态快照。
  const NO_FORM = { status: 'unavailable' };
  // 静态快照工厂。
  const noSnapshot = () => NO_FORM;
  // 把 {name} 占位符换成实际值，宿主 locale 是否插值都能得到正确文案。
  const fill = (text, values) => String(text).replace(/\{(\w+)\}/gu,
    (whole, key) => (values[key] === undefined ? whole : String(values[key])));
  // 取一条带占位符的文案并填好。
  const tf = (t, key, values) => fill(t(key, values), values);
  // 页内唯一前缀，避免设置分区与插件条目同时挂载时表单控件 id 冲突。
  let fieldSeq = 0;
  // 生成下一个表单控件前缀。
  const nextFieldPrefix = () => `${SLOT_ID}-${++fieldSeq}`;
  // 订阅宿主配置表单快照；没有表单时退化为一个不可用的静态快照。
  function useSettingsForm(form) {
    const usable = !!form && typeof form.subscribe === 'function' && typeof form.getSnapshot === 'function';
    const subscribe = React.useCallback(
      listener => { try { return usable ? form.subscribe(listener) : noSubscribe(); } catch { return noSubscribe(); } },
      [form, usable]);
    const read = React.useCallback(
      () => { try { return usable ? form.getSnapshot() : NO_FORM; } catch { return NO_FORM; } },
      [form, usable]);
    return React.useSyncExternalStore(usable ? subscribe : noSubscribe, usable ? read : noSnapshot, usable ? read : noSnapshot);
  }
  // 可选服务一律走 ctx.get：直接读未 inject 的服务在 Cordis 里是抛错。
  function optionalService(ctx, key) {
    try {
      if (ctx && typeof ctx.get === 'function') return ctx.get(key) || undefined;
      return ctx ? ctx[key] : undefined;
    } catch {
      return undefined;
    }
  }
  // 从宿主的 configForms 服务里取出本插件行的表单对象，取不到时返回 undefined。
  function readForm(ctx) {
    try {
      const service = optionalService(ctx, 'configForms');
      if (!service || typeof service.get !== 'function') return undefined;
      return service.get(NS) || undefined;
    } catch {
      return undefined;
    }
  }
  // 把一组 { op, path, value } 提交给宿主表单：优先用参考插件的 mutate，其次 update。
  async function applyOps(form, ops, revision) {
    if (form && typeof form.mutate === 'function') return form.mutate(ops, revision);
    if (form && typeof form.update === 'function') return form.update(ops, revision);
    throw new Error('unsupported form api');
  }
  // 一个数字配置项：标签、数字输入框、范围提示与非法值提示。
  function NumberField({ id, label, hint, value, min, max, disabled, bad, badText, onChange }) {
    return h('div', { style: STYLE.field },
      h('label', { htmlFor: id, style: STYLE.label }, label),
      h('input', {
        id, type: 'number', min, max, step: 1, inputMode: 'numeric', value, disabled,
        'aria-invalid': bad ? 'true' : undefined,
        style: bad ? { ...STYLE.control, borderColor: 'var(--dsw-alias-state-error-primary)' } : STYLE.control,
        onChange: event => onChange(event.target.value),
      }),
      h('p', { style: bad ? STYLE.error : STYLE.hint }, bad ? badText : hint));
  }
  // 一个布尔配置项：左侧标题与说明，右侧 role="switch" 的开关。
  function Switch({ id, label, hint, value, disabled, onChange }) {
    const labelId = `${id}-label`;
    return h('div', { style: STYLE.switchRow },
      h('div', { style: STYLE.switchText },
        h('span', { id: labelId, style: STYLE.label }, label),
        h('p', { style: STYLE.hint }, hint)),
      h('button', {
        type: 'button', role: 'switch', 'aria-checked': value ? 'true' : 'false',
        'aria-labelledby': labelId, title: label, disabled,
        onClick: () => { if (!disabled) onChange(!value); },
        style: {
          ...STYLE.track,
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.6 : 1,
          background: value ? 'var(--dsw-alias-label-primary)' : 'var(--dsw-alias-border-l2)',
        },
      }, h('span', { style: { ...STYLE.thumb, left: value ? '20px' : '2px' }, 'aria-hidden': 'true' })));
  }
  // Every control maps to one host schema field. Commit only the edited fields.
  const GROUPS = [
    ['environment', ['environment', 'wslDistribution', 'shellExecutable', 'foregroundSeconds']],
    ['waitGroup', ['waitGuards', 'abortOnUserInput', 'maxPauseSeconds', 'askTimeoutSeconds', 'maxPollsPerProgram']],
    ['evolveGroup', ['processInjection', 'injectionEvery', 'stallSeconds', 'correctiveBlocks', 'hardBlockAfter',
      'rulesInjection', 'maxRules', 'ledgerRetentionDays']],
    ['installGroup', ['strictSurface', 'creationMode', 'pluginWorkspace', 'snapshotBeforeInstall', 'autoRollback']],
  ];
  const LIMITS = {
    foregroundSeconds: [5, 600], maxPauseSeconds: [1, 60], askTimeoutSeconds: [5, 600],
    maxPollsPerProgram: [1, 20], injectionEvery: [1, 20], stallSeconds: [60, 3600],
    hardBlockAfter: [2, 8], maxRules: [1, 20], ledgerRetentionDays: [0, 365],
  };
  function invalidNumber(key, raw) {
    if (!LIMITS[key]) return false;
    const [min, max] = LIMITS[key];
    return String(raw).trim() === '' || !Number.isInteger(Number(raw)) || raw < min || raw > max;
  }
  function SettingsCard({ view, form, t }) {
    const state = useSettingsForm(form);
    const prefix = React.useMemo(nextFieldPrefix, []);
    const [draft, setDraft] = React.useState(null);
    const [saving, setSaving] = React.useState(false);
    const pendingSave = React.useRef(false);
    const [message, setMessage] = React.useState('');
    if (view === 'summary') return t('summary');
    if (!state || state.status !== 'ready' || !state.value) {
      return h('p', { style: STYLE.note }, t(state?.status === 'loading' ? 'loading' : 'unavailable'));
    }
    const writable = state.writable !== false && (typeof form?.mutate === 'function' || typeof form?.update === 'function');
    const stale = draft && (draft.revision !== state.revision || draft.form !== form);
    const disabled = !writable || saving || !!stale;
    const values = { ...DEFAULTS, ...state.value, ...draft?.changes };
    const invalid = Object.keys(LIMITS).some(key => invalidNumber(key, values[key]));
    const discard = () => { setDraft(null); setMessage(''); };
    async function save(event) {
      event.preventDefault();
      if (disabled || !draft || invalid || pendingSave.current) return;
      pendingSave.current = true;
      setSaving(true);
      setMessage('');
      try {
        const ops = Object.entries(draft.changes).map(([key, raw]) => ({
          op: 'set', path: [key], value: LIMITS[key] ? Number(raw) : typeof raw === 'string' ? raw.trim() : raw,
        }));
        const result = await applyOps(form, ops, draft.revision);
        if (!result || result.ok === false) throw new Error(result?.error || t('failed'));
        setDraft(null);
        setMessage('saved');
      } catch (error) {
        setMessage(error?.message || t('failed'));
      } finally {
        pendingSave.current = false;
        setSaving(false);
      }
    }
    function field(key) {
      const id = prefix + '-' + key;
      const name = key === 'foregroundSeconds' ? 'foreground' : key;
      const value = values[key] ?? DEFAULTS[key];
      const onChange = next => {
        setMessage('');
        setDraft(previous => ({
          form, revision: previous ? previous.revision : state.revision,
          changes: { ...previous?.changes, [key]: next },
        }));
      };
      const props = { key, id, label: t(name), hint: t(name + 'Hint'), value, disabled, onChange };
      if (LIMITS[key]) {
        const [min, max] = LIMITS[key];
        return h(NumberField, { ...props, min, max, bad: invalidNumber(key, value), badText: t('invalid') });
      }
      if (typeof DEFAULTS[key] === 'boolean') return h(Switch, props);
      const input = { id, value, disabled, style: STYLE.control, onChange: event => onChange(event.target.value) };
      return h('div', { key, style: STYLE.field },
        h('label', { htmlFor: id, style: STYLE.label }, props.label),
        key === 'environment'
          ? h('select', input, ...['auto', 'wsl', 'powershell', 'zsh', 'bash'].map(value =>
            h('option', { key: value, value }, t(value))))
          : h('input', { ...input, type: 'text', placeholder: key === 'wslDistribution' ? 'Ubuntu' : key === 'shellExecutable' ? '/bin/zsh' : '' }),
        h('p', { style: STYLE.hint }, props.hint));
    }
    return h('form', { onSubmit: save, style: STYLE.form, 'aria-label': t('title') },
      h('p', { style: STYLE.note }, t('description')),
      ...GROUPS.map(([group, fields], index) => h('details', {
        key: group, open: index === 0 || undefined,
      }, h('summary', { style: STYLE.summary }, t(group)),
      h('div', { style: STYLE.form }, ...fields.map(field)))),
      !writable ? h('p', { style: STYLE.note, role: 'status' }, t('readOnly')) : null,
      h('div', { style: STYLE.actions },
        h('button', { type: 'submit', disabled: disabled || !draft || invalid, style: STYLE.button }, t(saving ? 'saving' : 'save')),
        draft ? button(t('discard'), discard, saving) : null),
      stale ? alertText(t('settingsConflict')) : invalid ? alertText(t('invalid'))
        : message === 'saved' ? h('p', { role: 'status', style: STYLE.ok }, t('saved'))
          : message ? alertText(message) : null);
  }
  // 设置页分区内容：标题下的说明加设置卡片，没有表单时只显示不可用提示。
  function SettingsPage({ form, t }) {
    return h('section', { style: STYLE.page, 'aria-label': t('title') },
      h(EnvironmentSection, { form, t }),
      form ? h(SettingsCard, { form, t }) : h('p', { style: STYLE.note }, t('unavailable')));
  }
  // 设置页导航图标，用 currentColor 跟随主题着色。
  const SettingsIcon = ({ size = 16 }) => h('svg', {
    width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true',
  },
  h('path', {
    d: 'M8 1.8 9.3 4l2.5.4-1.3 2.2.4 2.5-2.4-.9-2.4.9.4-2.5L5.2 4.4 7.7 4 8 1.8Z',
    stroke: 'currentColor', strokeWidth: 1.2, strokeLinejoin: 'round',
  }),
  h('path', { d: 'M3 13.6h10', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' }));
  // ---- 侧栏面板：执行环境、子代理、后台任务、输出文件、SSH 连接与工具状态 ----
  const JOB_STATUS = new Map([
    ['running', 'jobRunning'], ['stopping', 'jobStopping'], ['completed', 'jobCompleted'],
    ['killed', 'jobKilled'], ['failed', 'jobFailed'],
  ]);
  const OUTPUT_PREVIEW_LIMIT = 3;
  const AGENT_ROWS = 24;
  function projectionValue(useProjection, key) {
    try { return typeof useProjection === 'function' ? useProjection(key) : undefined; } catch { return undefined; }
  }
  function subagentRows(sessions, rootId, now) {
    const catalogOf = id => {
      const value = sessions && sessions.projectionsBySession && sessions.projectionsBySession[id]
        ? sessions.projectionsBySession[id].values && sessions.projectionsBySession[id].values.subagentCatalog
        : sessions && sessions.byId && sessions.byId[id] ? sessions.byId[id].projectionValues && sessions.byId[id].projectionValues.subagentCatalog : undefined;
      return Array.isArray(value) ? value : [];
    };
    const rows = [];
    const seen = new Set([rootId]);
    const visit = (parentId, depth) => {
      if (depth > 2) return;
      for (const entry of catalogOf(parentId)) {
        if (rows.length >= AGENT_ROWS) return;
        if (!entry || typeof entry.id !== 'string' || seen.has(entry.id)) continue;
        seen.add(entry.id);
        const summary = sessions && sessions.byId ? sessions.byId[entry.id] : undefined;
        const timing = summary && summary.projectionValues ? summary.projectionValues.subagentTiming : undefined;
        const external = entry.mode === 'external';
        const running = !external && (entry.activity === 'running' || (summary && summary.running === true));
        const completed = !external && entry.activity === 'inactive' && timing && timing.lastTurnCompleted === true;
        const duration = timing === undefined || external ? undefined : timing.active === undefined ? timing.settledMs
          : timing.settledMs + Math.max(0, (running ? now : timing.active.through) - timing.active.since);
        rows.push({ id: entry.id, parentId: parentId, mode: entry.mode, depth: depth,
          label: entry.label || (summary && (summary.title || summary.displayTitle)) || entry.id,
          state: external ? 'external' : running ? 'running' : completed ? 'completed' : 'idle',
          duration: Number.isFinite(duration) ? duration : undefined });
        visit(entry.id, depth + 1);
      }
    };
    visit(rootId, 0);
    return rows;
  }
  function formatDuration(ms, t) {
    const total = Math.floor(Math.max(0, ms) / 1000);
    const hours = Math.floor(total / 3600), minutes = Math.floor(total / 60) % 60, seconds = total % 60;
    if (hours > 0) return t('durationHours', { h: hours, m: minutes });
    if (total >= 60) return t('durationMinutes', { m: minutes, s: seconds });
    return t('durationSeconds', { s: seconds });
  }
  function openSubagent(row) {
    const sidebar = hostCtx && typeof hostCtx.get === 'function' ? hostCtx.get('sidebarRight') : undefined;
    if (sidebar && typeof sidebar.openResource === 'function') {
      const address = 'dsh-resource://subagentchat/session/' + encodeURIComponent(row.id)
        + '?' + new URLSearchParams({ parent: row.parentId, mode: row.mode || 'unknown' }).toString();
      return sidebar.openResource(address, { kind: 'subagentchat', preferNewPane: true });
    }
    const workspace = hostCtx && typeof hostCtx.get === 'function' ? hostCtx.get('uiWorkspace') : undefined;
    if (workspace && typeof workspace.openSession === 'function') {
      return workspace.openSession({ parentSessionId: row.parentId, childSessionId: row.id, mode: row.mode });
    }
    throw new Error('subagent view unavailable');
  }
  function fileNameOf(path) {
    const text = String(path).replace(/\\/g, '/');
    const index = text.lastIndexOf('/');
    return index >= 0 ? text.slice(index + 1) : text;
  }
  function openOutputFile(sessionId, path) {
    const segment = value => encodeURIComponent(value).replace(/%3A/gi, ':');
    const normalized = String(path).replace(/\\/g, '/').replace(/^(?:\.\/)+/, '');
    const address = 'dsh-resource://file/session/' + segment(sessionId) + '/' + normalized.split('/').map(segment).join('/');
    const sidebar = hostCtx && typeof hostCtx.get === 'function' ? hostCtx.get('sidebarRight') : undefined;
    if (sidebar && typeof sidebar.openResourceIn === 'function') return sidebar.openResourceIn(sessionId, address);
    if (sidebar && typeof sidebar.openResource === 'function') return sidebar.openResource(address);
    throw new Error('file preview is unavailable');
  }
  function button(label, onClick, disabled = false) {
    return h('button', { type: 'button', style: STYLE.smallButton, onClick, disabled }, label);
  }
  function alertText(message) {
    return h('p', { role: 'alert', style: STYLE.error }, message);
  }
  async function request(path, signal, body) {
    const response = await fetch('/evolve-ptc/' + path, {
      signal, cache: 'no-store',
      ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.ok !== true) {
      throw Object.assign(new Error(data?.error || 'HTTP ' + response.status), { status: response.status });
    }
    return data;
  }
  // Run at desktop activation, independently of opening settings or a conversation.
  function firstRunNotice(t) {
    if (typeof document === 'undefined' || typeof AbortController === 'undefined') return;
    const dialog = document.createElement('dialog');
    if (typeof dialog.showModal !== 'function') return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer, attempts = 0, pending = false;
    function dispose() {
      controller.abort();
      clearTimeout(timer);
      if (dialog.open) dialog.close();
      dialog.remove();
    }
    function show({ version, concurrency }) {
      const add = (parent, tag, text) => {
        const node = document.createElement(tag);
        if (text != null) node.textContent = text;
        parent.append(node);
        return node;
      };
      dialog.id = 'ev-first-run';
      dialog.setAttribute('aria-labelledby', 'ev-first-title');
      add(dialog, 'style', `
        #ev-first-run{--ink:#152a3e;--muted:#4b5e72;--accent:#086c64;--tint:#e3f5f0;--rule:#dde5eb;--bg:#fff;
          box-sizing:border-box;width:min(580px,94vw);max-width:none;max-height:90dvh;margin:auto;padding:0;
          border:1px solid var(--rule);border-radius:18px;box-shadow:0 18px 60px #06132238;
          background:var(--bg);color:var(--ink);font:14px/1.5 system-ui,sans-serif;overflow:auto;overscroll-behavior:contain}
        body[data-ds-dark-theme="true"] #ev-first-run{--ink:#f1f5f9;--muted:#bdc9d5;--accent:#85e5cf;--tint:#183d39;--rule:#374450;--bg:#18212c}
        #ev-first-run::backdrop{background:#07172880}
        #ev-first-run article{padding:22px clamp(16px,4vw,26px) 0}
        #ev-first-run h2{margin:5px 0;font-size:21px;line-height:1.3;color:var(--ink)}
        #ev-first-run p{margin:4px 0;color:var(--muted);font-size:13px}
        #ev-first-run h3,#ev-first-run small{color:var(--accent);font-size:13px;font-weight:650}
        #ev-first-run h3{margin:18px 0 2px;padding-bottom:6px;border-bottom:1px solid var(--rule)}
        #ev-first-run div{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px}
        #ev-first-run b{font-size:14px;font-weight:600;color:var(--ink)}
        #ev-first-run span{flex:none;border-radius:6px;padding:2px 8px;color:var(--accent);background:var(--tint);font-weight:600;font-size:13px}
        #ev-first-run footer{position:sticky;bottom:0;background:var(--bg);padding:12px 22px;text-align:right}
        #ev-first-run button{cursor:pointer;font:inherit;font-weight:600;border:0;border-radius:8px;padding:8px 24px;background:var(--accent);color:var(--bg)}
        #ev-first-run button:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
      `);
      const content = add(dialog, 'article');
      add(content, 'small', t('title') + '  ·  ' + version);
      add(content, 'h2', t('welcomeTitle')).id = 'ev-first-title';
      add(content, 'p', t('welcomeIntro'));
      function row(label, value, hint) {
        const line = add(content, 'div');
        add(line, 'b', t(label));
        add(line, 'span', value);
        add(content, 'p', t(hint));
      }
      add(content, 'h3', t('welcomeSession'));
      row('welcomeLimit', tf(t, 'welcomeCount', { n: concurrency }), 'welcomeLimitHint');
      row('welcomePermission', t('welcomeConsult'), 'welcomePermissionHint');
      add(content, 'h3', t('welcomeSettings'));
      row('environment', t('welcomeAuto'), 'welcomeShell');
      row('foreground', tf(t, 'welcomeSeconds', { n: DEFAULTS.foregroundSeconds }), 'welcomeForeground');
      row('ledgerRetentionDays', tf(t, 'welcomeDays', { n: DEFAULTS.ledgerRetentionDays }), 'welcomeLedger');
      row('welcomeSkills', t('welcomeOff'), 'welcomeSkillsHint');
      const done = add(add(dialog, 'footer'), 'button', t('welcomeDone'));
      done.type = 'button';
      done.addEventListener('click', () => dialog.close());
      dialog.addEventListener('close', dispose, { once: true });
      document.body.append(dialog);
      dialog.showModal();
      dialog.scrollTop = 0;
    }
    async function check() {
      if (signal.aborted || pending || !document.body || document.hidden) return;
      pending = true;
      try {
        const notice = await request('first-run', signal, { action: 'claim' });
        if (signal.aborted) return;
        if (notice.show === true) show(notice);
        else dispose();
      } catch (error) {
        // The desktop client can load before the profile's HTTP routes.
        if (!signal.aborted && !dialog.isConnected && ++attempts < 5) {
          pending = false;
          timer = setTimeout(check, 500 * 2 ** attempts);
        } else dispose();
      }
    }
    document.addEventListener('DOMContentLoaded', check, { signal, once: true });
    document.addEventListener('visibilitychange', check, { signal });
    void check();
    return dispose;
  }
  // Read the server platform, including when the web UI is on a different OS.
  function EnvironmentSection({ form, t }) {
    const state = useSettingsForm(form);
    const [runtime, setRuntime] = React.useState(null);
    const [failure, setFailure] = React.useState('');
    const [refresh, setRefresh] = React.useState(0);
    React.useEffect(() => {
      const controller = new AbortController();
      let alive = true;
      const timeout = setTimeout(() => controller.abort(), 10000);
      request('diagnostics', controller.signal).then(data => {
        if (alive) { setRuntime(data); setFailure(''); }
      }).catch(error => {
        if (alive) { setRuntime(null); setFailure(error.message || t('diagnosticsFailed')); }
      }).finally(() => clearTimeout(timeout));
      return () => { alive = false; clearTimeout(timeout); controller.abort(); };
    }, [refresh, state?.revision]);
    const value = state?.status === 'ready' ? state.value : undefined;
    const config = runtime?.config;
    const upstream = runtime?.upstream;
    const integration = runtime?.integration;
    const published = integration?.published;
    const actualTasks = [published?.tasks, published?.checklist && 'evolve_task'].filter(Boolean);
    const features = integration?.features;
    const different = features && published && (
      (typeof features.questionCards === 'boolean' && features.questionCards !== (published.questions === 'ask_user')) ||
      (typeof features.taskSystem === 'boolean' && features.taskSystem !== (published.tasks === 'task'))
    );
    const environment = config?.environment || value?.environment || 'auto';
    const effective = runtime?.environment?.effective || (environment === 'auto' ? 'unknown' : environment);
    const distribution = effective === 'wsl' && !runtime?.overrideKeys?.includes('wslDistribution') ? value?.wslDistribution : '';
    const row = (label, value) => h('p', { style: STYLE.sideNote }, h('strong', null, label), ' · ', String(value));
    const registration = value => t(value == null ? 'unknown' : value ? 'registered' : 'unregistered');
    return h('section', { style: STYLE.sideSection, 'aria-label': t('sideEnvTitle') },
      h('div', { style: STYLE.sideLabel }, t('sideEnvTitle'), button(t('sideTaskRefresh'), () => setRefresh(n => n + 1))),
      h('p', { style: STYLE.note }, t(environment)),
      h('p', { style: STYLE.sideNote }, tf(t, 'sideEnvEffective', { shell: t(effective) }),
        distribution ? ' · ' + distribution : ''),
      failure ? alertText(t('diagnosticsFailed') + ' ' + failure) : null,
      integration?.competingPreset ? alertText(t('providerConflict')) : null,
      integration?.safeMode ? alertText(t('reduced')) : runtime?.degraded ? alertText(t('snapshotMode')) : null,
      different && !integration?.safeMode ? h('p', { style: STYLE.note, role: 'status' }, t('pendingChange')) : null,
      published ? h('section', { 'data-evolve-key': 'published', 'aria-label': t('published'), style: STYLE.sideSection },
        h('strong', { style: STYLE.label }, t('published')),
        row(t('publishedQuestion'), published.questions || t('none')),
        row(t('publishedTask'), actualTasks.join(' · ') || t('none'))) : null,
      runtime ? h('details', null,
        h('summary', { style: STYLE.summary }, t('diagnostics'), ' · ', registration(runtime.registered)),
        row('Evolve PTC', runtime.version + ' · ' + t('generation') + ' ' + runtime.generation),
        row('Node', runtime.node + ' · ' + runtime.environment?.platform),
        upstream ? row(t('upstream'), [t(upstream.provider), upstream.version || t('unknown'),
          registration(upstream.registered), t('target') + ' ' + upstream.target].join(' · ')) : null,
        config ? row(t('foreground'), tf(t, 'durationSeconds', { s: config.foregroundSeconds })) : null,
        config ? row(t('waitGuards'), t(config.waitGuards ? 'enabled' : 'disabled')) : null,
        config ? row(t('correctiveBlocks'), t(config.correctiveBlocks ? 'enabled' : 'disabled')) : null,
        published ? row('Skill', t(published.skills ? 'enabled' : 'disabled')) : null,
        published ? row('Evolve', t(published.workflow ? 'enabled' : 'disabled')) : null,
        row(t('overrides'), runtime.overrideKeys?.join(', ') || t('none'))) : null,
      runtime?.lastError ? alertText(t('lastError') + ' · ' + runtime.lastError) : null);
  }
  function AgentsSection({ rows, t, onOpen }) {
    const [failed, setFailed] = React.useState(false);
    async function open(row) {
      setFailed(false);
      try { await onOpen(row); } catch { setFailed(true); }
    }
    const stateText = row => row.state === 'running' ? t('agentRunning') : row.state === 'completed' ? t('agentCompleted')
      : row.state === 'external' ? t('agentExternal') : t('agentIdle');
    return h('section', { style: STYLE.sideSection, 'aria-label': t('sideAgentsTitle') },
      h('div', { style: STYLE.sideLabel }, h('span', null, t('sideAgentsTitle')),
        rows.length ? h('span', { style: STYLE.sideMeta }, String(rows.length)) : null),
      rows.length ? h('ul', { style: STYLE.sideList }, ...rows.map(row => h('li', { key: row.id, style: STYLE.sideItem },
        h('button', {
          type: 'button', style: STYLE.sideButton, title: t('agentOpen'), disabled: row.state === 'external',
          'aria-label': row.label + ' · ' + stateText(row), onClick: () => { void open(row); },
        },
        h('span', { style: { ...STYLE.sideDot, background: row.state === 'running' ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-label-tertiary)' }, 'aria-hidden': 'true' }),
        h('span', { style: STYLE.sideName }, row.label),
        row.duration !== undefined ? h('span', { style: STYLE.sideMeta }, formatDuration(row.duration, t)) : null,
        h('span', { style: STYLE.sideMeta }, stateText(row))))))
        : h('p', { style: STYLE.sideNote }, t('sideAgentsEmpty')),
      failed ? alertText(t('openAgentFailed')) : null);
  }
  function JobsSection({ jobs, t }) {
    const [expanded, setExpanded] = React.useState(false);
    const active = [], finished = [];
    for (const job of Array.isArray(jobs) ? jobs : []) {
      if (job.status === 'running' || job.status === 'stopping') active.push(job);
      else if (JOB_STATUS.has(job.status)) finished.push(job);
    }
    active.sort((left, right) => left.startedAt - right.startedAt);
    finished.sort((left, right) => (right.finishedAt || right.startedAt) - (left.finishedAt || left.startedAt) || left.startedAt - right.startedAt);
    const total = active.length + finished.length;
    const rows = [...active, ...finished].slice(0, expanded ? total : 6);
    const row = job => h('li', { key: job.id, style: STYLE.sideItem },
      h('span', { style: { ...STYLE.sideDot, background: job.status === 'running' ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-label-tertiary)' }, 'aria-hidden': 'true' }),
      h('span', { style: STYLE.sideName, title: job.label || job.kind || job.id }, job.label || job.kind || job.id),
      h('span', { style: STYLE.sideMeta }, t(JOB_STATUS.get(job.status))));
    return h('section', { style: STYLE.sideSection, 'aria-label': t('sideJobsTitle') },
      h('div', { style: STYLE.sideLabel }, h('span', null, t('sideJobsTitle')),
        total ? h('span', { style: STYLE.sideMeta }, String(total)) : null),
      total ? h('ul', { style: STYLE.sideList }, ...rows.map(row)) : h('p', { style: STYLE.sideNote }, t('jobsEmpty')),
      total > 6 ? button(t(expanded ? 'showLess' : 'showAll'), () => setExpanded(!expanded)) : null);
  }
  function LiveJobs({ sessionId, useJobs, watchJobs, t }) {
    const jobs = useJobs(state => state && state.rows ? state.rows[sessionId] : undefined);
    React.useEffect(() => {
      const dispose = watchJobs(sessionId);
      return typeof dispose === 'function' ? dispose : undefined;
    }, [sessionId, watchJobs]);
    return h(JobsSection, { jobs: jobs, t: t });
  }
  function OutputsSection({ sessionId, outputs, t }) {
    const [failed, setFailed] = React.useState(false);
    React.useEffect(() => { setFailed(false); }, [sessionId]);
    async function open(path) {
      setFailed(false);
      try { await openOutputFile(sessionId, path); } catch { setFailed(true); }
    }
    const rows = Array.isArray(outputs) ? outputs : [];
    const [expanded, setExpanded] = React.useState(false);
    const visible = expanded ? rows : rows.slice(0, OUTPUT_PREVIEW_LIMIT);
    const row = item => h('li', { key: item.path, style: STYLE.sideItem },
      h('button', { type: 'button', style: STYLE.sideButton, title: item.path, onClick: () => { void open(item.path); } },
        h('span', { style: STYLE.sideName }, fileNameOf(item.path)),
        h('span', { style: STYLE.sideMeta }, item.kind === 'presented' ? t('outputPresented') : t('outputTurn', { turn: item.turn }))));
    return h('section', { style: STYLE.sideSection, 'aria-label': t('sideOutputsTitle') },
      h('div', { style: STYLE.sideLabel }, h('span', null, t('sideOutputsTitle')),
        rows.length ? h('span', { style: STYLE.sideMeta }, String(rows.length)) : null),
      rows.length ? h('ul', { style: STYLE.sideList }, ...visible.map(row))
        : h('p', { style: STYLE.sideNote }, t('outputsEmpty')),
      rows.length > OUTPUT_PREVIEW_LIMIT ? button(t(expanded ? 'showLess' : 'showAll'), () => setExpanded(!expanded)) : null,
      failed ? alertText(t('outputOpenFailed')) : null);
  }
  function SshSection({ ssh, t }) {
    const [expanded, setExpanded] = React.useState(false);
    const used = Array.isArray(ssh) ? ssh : [];
    return h('section', { style: STYLE.sideSection, 'aria-label': t('sideSshTitle') },
      h('div', { style: STYLE.sideLabel }, h('span', null, t('sideSshTitle')),
        h('span', { style: STYLE.sideMeta }, t('sshHint'))),
      used.length ? h('ul', { style: STYLE.sideList }, ...used.slice(0, expanded ? used.length : 8).map(item => h('li', { key: item.host, style: STYLE.sideItem },
        h('span', { style: { ...STYLE.sideDot, background: item.ok ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-label-tertiary)' }, 'aria-hidden': 'true' }),
        h('span', { style: STYLE.sideName }, item.host),
        h('span', { style: STYLE.sideMeta }, item.ok
          ? t('sshUsed', { turn: item.turn, count: item.count })
          : t('sshFailed', { turn: item.turn, count: item.count })))))
        : h('p', { style: STYLE.sideNote }, t('sshEmpty')),
      used.length > 8 ? button(t(expanded ? 'showLess' : 'showAll'), () => setExpanded(!expanded)) : null);
  }
  function ToolStateSection({ preset, t }) {
    const name = preset === 'evolve-ptc' ? t('presetName') : (preset || t('unavailable'));
    return h('section', { style: STYLE.sideSection, 'aria-label': t('sideToolsTitle') },
      h('div', { style: STYLE.sideLabel }, h('span', null, t('sideToolsTitle'))),
      h('p', { style: STYLE.sideNote }, t('sideToolsPreset', { preset: name })),
      h('ul', { style: STYLE.sideList },
        h('li', { style: STYLE.sideNote }, t('sideToolsAsk')),
        h('li', { style: STYLE.sideNote }, t('sideToolsTask')),
        h('li', { style: STYLE.sideNote }, t('sideToolsSleep')),
        h('li', { style: STYLE.sideNote }, t('sideToolsRoutes'))));
  }
  // SidebarPanel keys this component by session. Each edit keeps the revision the user saw.
  function TaskCardSection({ sessionId, t }) {
    const [task, setTask] = React.useState(undefined);
    const [draft, setDraft] = React.useState(null);
    const [saving, setSaving] = React.useState(false);
    const [readError, setReadError] = React.useState('');
    const [writeError, setWriteError] = React.useState('');
    const [saved, setSaved] = React.useState(false);
    const [refresh, setRefresh] = React.useState(0);
    const reading = React.useRef(null);
    const writing = React.useRef(null);
    const reload = () => setRefresh(n => n + 1);
    function applyView(data) {
      if (!Object.hasOwn(data, 'task') || (data.sessionId && data.sessionId !== sessionId)
        || (data.task?.sessionId && data.task.sessionId !== sessionId)) throw new Error(t('sideTaskFailed'));
      setTask(data.task);
      setReadError('');
    }
    React.useEffect(() => () => {
      writing.current?.abort();
      writing.current = null;
    }, []);
    React.useEffect(() => {
      if (!sessionId) return;
      const load = async () => {
        if (reading.current || writing.current) return;
        const controller = new AbortController();
        reading.current = controller;
        const timeout = setTimeout(() => controller.abort(), 10000);
        try {
          const data = await request('task/view?sessionId=' + encodeURIComponent(sessionId), controller.signal);
          if (reading.current === controller) applyView(data);
        } catch (error) {
          if (reading.current === controller) setReadError(error.message || t('sideTaskFailed'));
        } finally {
          clearTimeout(timeout);
          if (reading.current === controller) reading.current = null;
        }
      };
      load();
      const timer = setInterval(() => {
        if (typeof document === 'undefined' || !document.hidden) load();
      }, 5000);
      return () => {
        clearInterval(timer);
        reading.current?.abort();
        reading.current = null;
      };
    }, [sessionId, refresh]);
    function edit(next) {
      setDraft(next);
      setWriteError('');
      setSaved(false);
    }
    const stale = !!draft && (draft.revision !== task?.revision || draft.conflict);
    const versioned = Number.isSafeInteger(task?.revision) && task.revision >= 0;
    const active = task?.status === 'active';
    const mutable = versioned && (active || task.status === 'paused');
    async function submit(path, payload) {
      if (writing.current || stale || !mutable || readError) return;
      reading.current?.abort();
      reading.current = null;
      const controller = new AbortController();
      writing.current = controller;
      const timeout = setTimeout(() => controller.abort(), 15000);
      setSaving(true);
      setSaved(false);
      setWriteError('');
      try {
        const data = await request('task/' + path, controller.signal, {
          sessionId, ...payload, expected_revision: draft?.revision ?? task.revision,
        });
        if (writing.current !== controller) return;
        applyView(data);
        setDraft(null);
        setSaved(true);
      } catch (error) {
        if (writing.current !== controller) return;
        if (error.status === 409) {
          if (draft) setDraft({ ...draft, conflict: true });
          else setWriteError(t('conflict'));
        } else {
          setWriteError(t('writeFailed') + ' ' + error.message);
        }
        // A failed response may still have reached the server. Never replay automatically.
        reload();
      } finally {
        clearTimeout(timeout);
        if (writing.current === controller) {
          writing.current = null;
          setSaving(false);
        }
      }
    }
    const acceptance = Array.isArray(task?.acceptance) ? task.acceptance : [];
    const constraints = Array.isArray(task?.constraints) ? task.constraints : [];
    const passed = acceptance.filter(item => item.status === 'done').length;
    const locked = saving || !!readError;
    const discard = () => edit(null);
    const cancel = draft?.action === 'cancel';
    const needsEvidence = !!(draft?.done && task?.requireEvidence && !draft.evidence.trim());
    const editor = draft && h('div', { style: STYLE.box },
      stale ? alertText(t('conflict')) : null,
      cancel ? h('p', { style: STYLE.note }, t('cancelHint'))
        : h('div', { style: STYLE.field },
          h('strong', { style: STYLE.label }, draft.id + ' · ' + draft.text),
          h('label', { style: STYLE.note },
            h('input', { type: 'checkbox', checked: draft.done, disabled: saving || stale,
              onChange: event => edit({ ...draft, done: event.target.checked }) }), ' ', t('done')),
          h('label', { style: STYLE.label }, t('evidence'),
            h('textarea', { style: STYLE.control, rows: 3, value: draft.evidence, readOnly: saving || stale,
              'aria-invalid': needsEvidence, onChange: event => edit({ ...draft, evidence: event.target.value }) })),
          needsEvidence ? alertText(t('evidenceRequired')) : null),
      h('div', { style: STYLE.actions },
        cancel ? button(t('confirmCancel'), () => submit('control', { action: 'cancel', confirm: true }), locked || stale)
          : button(t('applyCheck'), () => submit('check', {
            acceptance_id: draft.id, done: draft.done, evidence: draft.evidence.trim(),
          }), locked || stale || !active || needsEvidence),
        button(t(cancel ? 'keepTask' : 'discard'), discard, saving)));
    const itemRow = item => h('li', { key: item.id, style: STYLE.box },
      h('div', { style: STYLE.sideLabel }, item.id, h('span', {
        style: item.status === 'done' ? STYLE.ok : STYLE.sideNote,
      }, t(item.status === 'done' ? 'done' : 'pending'))),
      h('p', { style: STYLE.note }, item.text),
      item.evidence ? h('p', { style: { ...STYLE.sideNote, whiteSpace: 'pre-wrap' } }, t('evidence'), ' · ', item.evidence) : null,
      draft?.id === item.id ? editor
        : active && mutable && !draft ? button(t('edit') + ' ' + item.id, () => edit({
          id: item.id, text: item.text, done: item.status === 'done', evidence: item.evidence || '', revision: task.revision,
        }), locked) : null);
    const action = active ? 'pause' : 'resume';
    return h('section', { style: STYLE.sideSection, 'aria-label': t('sideTaskTitle'), 'aria-busy': saving },
      h('div', { style: STYLE.sideLabel }, t('sideTaskTitle'), button(t('sideTaskRefresh'), reload, saving)),
      readError ? alertText(t('sideTaskFailed') + ' ' + readError) : null,
      writeError ? alertText(writeError) : null,
      saved ? h('p', { role: 'status', style: STYLE.ok }, t('taskSaved')) : null,
      !task ? !readError && h('p', { style: STYLE.sideNote }, t(task === undefined && sessionId ? 'taskLoading' : 'sideTaskEmpty'))
        : h('div', { style: STYLE.sideSection },
          h('div', { style: STYLE.sideLabel }, task.title, h('span', { style: STYLE.sideMeta }, t(task.status))),
          versioned ? h('span', { style: STYLE.sideMeta }, tf(t, 'revision', { revision: task.revision })) : null,
          h('p', { style: STYLE.note }, t('sideTaskObjective'), ' · ', task.objective),
          constraints.length ? h('details', null,
            h('summary', { style: STYLE.summary }, t('sideTaskConstraints') + ' (' + constraints.length + ')'),
            h('ul', { style: STYLE.sideList }, ...constraints.map(item =>
              h('li', { key: item.id, style: STYLE.note }, item.id + ' · ' + item.text)))) : null,
          !versioned ? h('p', { style: STYLE.sideNote }, t('oldTask')) : null,
          mutable && !draft ? h('div', { style: STYLE.actions },
            button(t(action), () => submit('control', { action }), locked),
            button(t('cancel'), () => edit({ action: 'cancel', revision: task.revision }), locked)) : null,
          cancel ? editor : null,
          acceptance.length ? h('div', { style: STYLE.sideSection },
            h('div', { style: STYLE.sideLabel }, t('sideTaskAcceptance'), tf(t, 'progress', { done: passed, total: acceptance.length })),
            h('progress', { style: { width: '100%' }, value: passed, max: acceptance.length, 'aria-label': t('sideTaskAcceptance') }),
            h('ul', { style: STYLE.sideList }, ...acceptance.map(itemRow))) : null),
      draft && (!task || (!cancel && !acceptance.some(item => item.id === draft.id))) ? editor : null);
  }
  function SidebarPanel(props) {
    const sessionId = props.sessionId, form = props.form, t = props.t;
    const sessions = typeof props.useSessions === 'function' ? props.useSessions(state => state) : undefined;
    const preset = projectionValue(props.useProjection, 'agentPreset');
    const activity = projectionValue(props.useProjection, 'evolvePtcActivity');
    const [now, setNow] = React.useState(() => Date.now());
    const rows = subagentRows(sessions, sessionId, now);
    let running = 0;
    for (const row of rows) if (row.state === 'running') running++;
    React.useEffect(() => {
      if (running === 0) return undefined;
      const timer = setInterval(() => { setNow(Date.now()); }, 1000);
      return () => { clearInterval(timer); };
    }, [running > 0]);
    const canLiveJobs = typeof props.useJobs === 'function' && typeof props.watchJobs === 'function';
    const staticJobs = sessions && sessions.jobsBySession ? sessions.jobsBySession[sessionId] : undefined;
    return h('div', { style: STYLE.sidePanel, 'aria-label': t('sideTitle') },
      h('p', { style: STYLE.sideNote }, t('sideDescription')),
      h(EnvironmentSection, { form: form, t: t }),
      h(TaskCardSection, { key: sessionId, sessionId: sessionId, t: t }),
      h(AgentsSection, { rows: rows, t: t, onOpen: openSubagent }),
      canLiveJobs
        ? h(LiveJobs, { sessionId: sessionId, useJobs: props.useJobs, watchJobs: props.watchJobs, t: t })
        : h(JobsSection, { jobs: staticJobs, t: t }),
      h(OutputsSection, { sessionId: sessionId, outputs: activity ? activity.outputs : undefined, t: t }),
      h(SshSection, { ssh: activity ? activity.ssh : undefined, t: t }),
      h(ToolStateSection, { preset: preset, t: t }));
  }
  function TabTitle({ t }) {
    return h('span', { style: STYLE.sideName }, t('sideTitle'));
  }
  function sessionTools(child) {
    return sessionId => {
      const jobs = child.get && typeof child.get === 'function' ? child.get('jobs') : undefined;
      if (jobs && jobs.state && typeof jobs.watchRows === 'function') {
        return { hooks: { jobs: jobs.state }, watchJobs: id => jobs.watchRows(id) };
      }
      return {};
    };
  }
  // 注册设置页分区、插件管理页条目与分区图标；任何一个槽缺失都不影响其余注册。
  function apply(ctx) {
    hostCtx = ctx;
    let translate = key => key;
    try { translate = ctx.locale.bind(LOCALE_NS); } catch { /* 语言服务不可用时回落到中文原文 */ }
    // 取一条文案：语言服务异常或缺少键时用中文字典兜底，避免界面出现裸键名。
    const t = (key, values) => {
      let text;
      try { text = typeof translate === 'function' ? translate(key, values) : undefined; } catch { text = undefined; }
      if (typeof text !== 'string' || text === '' || text === key) text = dictionaries.zh[key] || key;
      return values ? fill(text, values) : text;
    };
    // 语言变化时的订阅，供槽位组件重渲染。
    const subscribeLocale = listener => {
      try { return ctx.locale.subscribe(listener) || noSubscribe(); } catch { return noSubscribe(); }
    };
    // 语言快照的版本号，变化即触发重渲染。
    const readLocale = () => {
      try { return (ctx.locale.getSnapshot() || {}).revision || 0; } catch { return 0; }
    };
    // 订阅语言版本，使槽位里的文案跟随 DSH 中英文切换。
    const useLocaleRevision = () => React.useSyncExternalStore(subscribeLocale, readLocale, readLocale);
    // 槽位包装组件：注入当前语言的 t，并在语言切换时重新渲染。
    function LocalizedSlot({ component, ...props }) {
      useLocaleRevision();
      return h(component, { ...props, t: props.t || t });
    }
    // 注册本插件的文案字典，注销时由宿主清理。
    try {
      // 交给 effect 管理注册的存活期，服务缺失时只注册一次。
      const registerLocale = () => ctx.locale.register(LOCALE_NS, dictionaries);
      if (typeof ctx.effect === 'function') ctx.effect(registerLocale, `${PLUGIN}: locale`);
      else registerLocale();
    } catch { /* 字典注册失败时仍用内联兜底文案 */ }
    if (typeof ctx.effect === 'function') ctx.effect(() => firstRunNotice(t), 'evolve-ptc first run');
    // 逐个安全注册槽位，把返回的注销函数收进数组。
    function registerAll() {
      const disposers = [];
      // 执行一次注册并收集注销函数；单个槽注册失败就跳过它，不影响其余槽。
      const add = register => {
        try {
          const dispose = register();
          if (typeof dispose === 'function') disposers.push(dispose);
        } catch { /* 这个槽不存在，继续注册其余槽 */ }
      };
      // 设置页里的「进化 PTC」分区。
      add(() => ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section', id: SLOT_ID, order: 25,
        label: () => t('title'), locale: LOCALE_NS,
      }, props => h(LocalizedSlot, { ...props, form: props.form ?? readForm(ctx), component: SettingsPage }))));
      // 插件页里本 bundle 自己的配置卡片：keyed 槽，键就是 bundle 的包名。
      add(() => ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
        name: 'plugins.bundle.config', key: PLUGIN,
        label: () => t('title'), locale: LOCALE_NS,
      }, props => h(LocalizedSlot, { ...props, form: props.form ?? readForm(ctx), component: SettingsCard }))));
      // 设置页导航图标，缺失时宿主保留默认图标。
      add(() => ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
        name: 'settings.section.icon', id: SLOT_ID,
      }, SettingsIcon)));
      // 注销时反序释放，避免宿主先清父槽再清子槽。
      return () => {
        disposers.reverse().forEach(dispose => { try { dispose(); } catch { /* 已释放 */ } });
      };
    }
    // 表单行被宿主提供期间才注册槽位；没有 whileServed 的宿主直接注册。
    const mountGated = () => {
      const service = optionalService(ctx, 'configForms');
      if (service && typeof service.whileServed === 'function') {
        return service.whileServed([NS], registerAll);
      }
      return registerAll();
    };
    try {
      if (typeof ctx.effect === 'function') ctx.effect(mountGated, `${PLUGIN}: settings slots`);
      else mountGated();
    } catch {
      try { registerAll(); } catch { /* 完全无法注册时保持设置页原样 */ }
    }
    // 侧栏页签：把执行环境、子代理、后台任务、输出文件、SSH 连接和工具状态放进会话右侧栏。
    // 指南页条目让用户可以像内置页签一样打开它；旧宿主没有 sidebarRightTabs 时静默跳过。
    const registerSidebar = () => {
      try {
        if (typeof ctx.inject !== 'function') return;
        ctx.inject(['sidebarRightTabs'], child => {
          try {
            const register = () => child.sidebarRightTabs.register({
              id: PLUGIN,
              kind: PLUGIN,
              title: () => t('sideTitle'),
              keepMounted: true,
              guide: [{ id: 'panel', order: 45, title: () => t('sideTitle'), description: () => t('sideDescription') }],
            });
            if (typeof child.effect === 'function') child.effect(register, PLUGIN + ': sidebar tab type');
            else register();
          } catch { /* 旧宿主或重复注册时保持其余槽位注册 */ }
          try {
            child.slots.inject('sidebar.right.pane.tab', () => child.slots.register({
              name: 'sidebar.right.pane.tab', key: PLUGIN, locale: LOCALE_NS,
              inject: sessionTools(child),
            }, props => h(LocalizedSlot, { ...props, form: readForm(ctx), component: SidebarPanel })));
          } catch { /* 旧宿主没有这个槽位 */ }
          try {
            child.slots.inject('sidebar.right.pane.tab.title', () => child.slots.register({
              name: 'sidebar.right.pane.tab.title', key: PLUGIN, locale: LOCALE_NS,
            }, TabTitle));
          } catch { /* 旧宿主没有这个槽位 */ }
        });
      } catch { /* sidebarRightTabs 不可用时保持设置页原样 */ }
    };
    registerSidebar();
  }
  return { apply, inject };
} });
