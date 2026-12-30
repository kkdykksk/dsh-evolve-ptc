window.__ModuleLoader__.load({ id: 'dsh-evolve-ptc', factory: require => ({
  inject: ['slots', 'locale'],
  apply(ctx) {
    let current;
    const listeners = new Set();
    const publish = page => { current = page; for (const listener of listeners) listener(); };
    const joinedSettings = {
      get: () => current,
      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      attach(page) { publish(page); return () => { if (current === page) publish(undefined); }; },
    };
    const core = ({ id: 'dsh-evolve-ptc', factory: require => {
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
  const DEVELOPER_GROUPS = [
    ['waitGroup', ['foregroundSeconds', ...GROUPS[1][1]]], ...GROUPS.slice(2),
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
  function SettingsCard({ view, form, t, developer = false }) {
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
      ...(developer ? DEVELOPER_GROUPS : GROUPS).map(([group, fields], index) => h('details', {
        key: group, open: index === 0 || undefined,
      }, h('summary', { style: STYLE.summary }, t(group)),
      h('div', { style: STYLE.form }, ...fields.map(key => developer
          ? h('div', { key, 'data-evolve-key': key }, field(key)) : field(key))))),
      !writable ? h('p', { style: STYLE.note, role: 'status' }, t('readOnly')) : null,
      h('div', { style: STYLE.actions },
        h('button', { type: 'submit', disabled: disabled || !draft || invalid, style: STYLE.button }, t(saving ? 'saving' : 'save')),
        draft ? button(t('discard'), discard, saving) : null),
      stale ? alertText(t('settingsConflict')) : invalid ? alertText(t('invalid'))
        : message === 'saved' ? h('p', { role: 'status', style: STYLE.ok }, t('saved'))
          : message ? alertText(message) : null);
  }
  // 设置页分区内容：标题下的说明加设置卡片，没有表单时只显示不可用提示。
  function SettingsPage({ form, t, developer = false }) {
    return h('section', { style: STYLE.page, 'aria-label': t('title') },
      h(EnvironmentSection, { form, t }),
      form ? h(SettingsCard, { form, t, developer }) : h('p', { style: STYLE.note }, t('unavailable')));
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
    function UnifiedSettings({ view, form, t }) {
      const feature = React.useSyncExternalStore(joinedSettings.subscribe, joinedSettings.get, joinedSettings.get);
      if (view === 'summary') return t('summary');
      if (!feature?.form) return h(React.Fragment, null,
        h('p', { role: 'status', style: STYLE.note }, t('waitingForForms')),
        h(SettingsPage, { form, t }));
      const developerKeys = DEVELOPER_GROUPS.flatMap(([group, keys]) =>
        keys.map(key => [key, t(key === 'foregroundSeconds' ? 'foreground' : key), t(group)]));
      return h(feature.Page, {
        form: feature.form, t: feature.t, developerKeys,
        developer: h(SettingsPage, { form: feature.form, t, developer: true }),
      });
    }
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
      }, props => h(LocalizedSlot, { ...props, form: props.form ?? readForm(ctx), component: UnifiedSettings }))));
      // 插件页里本 bundle 自己的配置卡片：keyed 槽，键就是 bundle 的包名。
      add(() => ctx.slots.inject('plugins.item', () => ctx.slots.register({
        name: 'plugins.item', id: SLOT_ID, order: 41, label: () => t('title'), locale: LOCALE_NS,
      }, props => h(LocalizedSlot, { ...props, form: props.form ?? readForm(ctx), component: UnifiedSettings }))));
      add(() => ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
        name: 'plugins.bundle.config', key: PLUGIN,
        label: () => t('title'), locale: LOCALE_NS,
      }, props => h(LocalizedSlot, { ...props, form: props.form ?? readForm(ctx), component: UnifiedSettings }))));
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
    const mountGated = registerAll;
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
} }).factory(require);
    core.apply(ctx);
    function formsOf(child) {
      try { const service = child.get?.("configForms"); if (service) return service; } catch {}
      try { return child.configForms; } catch { return undefined; }
    }
    function start(child) {
      if (typeof child?.effect !== "function") return;
      const forms = formsOf(child);
      if (typeof forms?.get !== "function") return;
      const tools = ({ id: 'dsh-deep-ptc-mode', factory: require => {
  const React = require('react');
  const h = React.createElement;
  let ReactDOM;
  try { ReactDOM = require('react-dom'); } catch { /* hosts without portals keep the inline panel */ }
  const NS = 'evolve-ptc-settings';
  const inject = ['slots', 'locale', 'configForms'];
  // The plugin's interface text in Chinese and English, registered by apply() as the deep-ptc locale
  // namespace. Placeholders such as {count} are filled by tf() in index.js.
  function createDictionaries() {
    const dictionaries = {
      zh: {
        'gs_plan': '团队计划', gs_when:'条件', gs_actual:'实际执行',
        gs_planned:'规则最多启动', gs_overBudget:'全部触发将超过个人上限',
        'gs_none': '尚无计划',
        'gs_pending': '等待授权',
        'gs_active': '已启用',
        'gs_stale': '需要重审',
        'gs_revoked': '已撤销',
        gs_rejected:'已拒绝', gs_request:'计划授权请求', gs_later:'稍后处理', gs_reopen:'查看请求',
        gs_ruleCount:'共 {count} 条安排',
        gs_cardScope:'仅授权上述安排，扩大范围需再次确认。',
        gs_adviceOnly:'仅允许本次咨询。不会授予工作委派或额外操作权限。',
        'gs_paused': '暂停或等待中',
        'gs_ready': '已就绪',
        'gs_condition': '等待条件',
        'gs_authorization': '等待授权',
        'gs_started': '已开始',
        'gs_expired': '条件已失效',
        'gs_changed': '分工已更改',
        'gs_delivery': '等待交付',
        'gs_verdict': '等待复核',
        'gs_inactive': '工作未开始或已提交',
        'gs_dependency': '等待上游验收',
        'gs_blocked': '存在阻塞',
        'gs_unplanned': '计划未授权',
        'gs_rework-limit': '已达返工上限',
        'gs_budget': '已达启动上限',
        'gs_asleep': '成员未启用',
        'gs_busy': '等待成员空闲',
        'gs_quota-low': '额度偏低',
        'gs_quota-unknown': '额度待核实',
        'gs_quota-empty': '额度已用尽',
        'gs_workspace': '工作区变化',
        'gs_unavailable': '执行器不可用',
        'gs_sending': '正在派发',
        'gs_accepted': '已接收',
        'gs_finished': '回合结束',
        'gs_uncertain': '结果待核对',
        'gs_retry': '等待重试', gs_failed:'未启动',
        'gs_start': '开始',
        'gs_review': '复核',
        'gs_revise': '修改',
        'gs_resume': '恢复本人工作',
        'gs_decide': '负责人决策',
        'gs_remind': '个人提醒',
        'gs_approved': '已批准',
        'gs_authorize': '授权此计划',
        'gs_revoke': '撤销自动执行',
        'gs_reject': '拒绝',
        'gs_hold': '稍后处理',
        'gs_allow': '同意转交',
        'gs_notSent': '确认从未执行，允许重试',
        'gs_handled': '标记已处理，不重发',
        'gs_confirm': '确认此决定',
        'gs_cancel': '取消',
        'gs_log': '派发记录',
        'gs_personal': '成员安排',
        'gs_disable': '取消安排',
        'gs_wait': '等待检查点',
        'gs_unresolved': '需要核对',
        'gs_error': '无持久化确认，禁止自动派发。',
        'gs_controls': '按当前工作项生成计划',
        'gs_ask': '协作申请',
        'gs_advice': '请负责人按单次求助流程处理咨询。',
        'gs_policy': '可用额度与预留',
        'gs_low': '额度偏低时优先',
        'gs_unknown': '额度未知时最多',
        'gs_unknownLimit': '额度未知时，每项工作最多启动',
        'gs_disclaimer': '授权列出的工作、条件和次数。改名或收紧次数沿用授权，扩大范围需重新确认。额度和暂停限制始终生效。',
        gs_fallbackReviewer: '额度不足时由其复核', gs_apply: '应用授权范围内的调整',
        'gs_capacity': '总启动上限',
        'gs_perMember': '每人上限',
        'gs_remaining': '已启动',
        'gs_each': '上限',
        'gs_rev': '版本',
        'gs_onStall': '停滞时提醒负责人',
        'gs_all': '全部满足',
        'gs_any': '任一满足',
        'gs_open': '工作项有效',
        'gs_submitted': '已交付',
        'gs_changesRequested': '要求修改',
        'gs_unblocked': '解除阻塞',
        'gs_available': '空闲',
        'gs_due': '到期',
        'gs_milestone': '里程碑',
        'gs_receipt': '回执',
        'gs_response': '回复',
        'gs_silentSince': '无进度',
        'gs_limit': '返工上限',
        'gs_preview': '预览计划',
        'gs_publish': '提交待授权计划',
        'gs_previewHint': '只编排已确认任务中的内置成员。每项使用第一位独立复核人。',
        'gs_fallback': '当前无可编排的工作项',
        'gs_reserve': '保留这项工作',
        'gs_guide': '请负责人先制定计划，或根据现有工作项生成。',
        'gs_freeze': '该窗口此前已耗尽，等待新的有效数据。',
        'gs_done': '已处理',
        'gs_check': '已签收',
        'gs_board': '仅看板',
        'gs_inbox': '收件箱',
        'gs_withWork': '随工作送达',
        'gs_everyone': '所有成员',
        'gs_only': '适用工作',
        'gs_member': '接收人',
        'gs_needsAck': '要求逐人签收',
        'gs_at': '预计可复查',
        'gs_rule': '规则',
        'gs_activity': '进度',
        'gs_progress': '汇报进度',
        'gs_ticket': '依据',
        'gs_signed': '已签收',
        'gs_personalMax': '个人恢复上限',
        'gs_blockedHint': '未核实前不会重发。先确认成员是否已执行。',
        'gs_stalled': '协作停滞',
        teamContinueTask: '本条消息继续执行已确认的任务（不勾选仅讨论）',
        teamCost: '使用成本', teamCost_unknown: '成本未设置', teamCost_low: '低成本', teamCost_medium: '中等成本', teamCost_high: '高成本',
        teamHelp: '负责人请求协助', teamAllowHelp: '仅批准这次求助', teamRefuseHelp: '拒绝', teamAsleep: '未唤醒', teamAwake: '已唤醒',
        teamCapacity: '成员与可用额度', teamCapUnknown: '额度未知', teamCap_ample: '充裕', teamCap_low: '偏低', teamCap_empty: '耗尽',
        teamCapHint: '额度仅向你和当前负责人显示，15 分钟后过期。DeepSeek 人民币余额满 5 元算充裕。仅当 DSH 使用此账户时，才用它估算 DSH 余量。',
        teamRefreshDS: '用 DeepSeek 账户余额估算 DSH', teamQuotaInput: '填写剩余额度', teamQuotaUpdate: '更新', teamQuotaClear: '清除', teamCapManual: '手动',
        teamQuotaUnavailable: '未取得人民币余额，请核对当前账户或手动填写。', teamCapSource: '来源',
        settingsTabGroup: 'Deep Group', teamRatings: '成员能力评级', teamUnrated: '未评级', teamScore: '综合评级',
        teamRatingsHint: '按你的使用体验评分，5 分最高。领域评分优先，未评级仍可参与。当前配置下同名成员共用评级，只有你和被任命的负责人能在团队中查看。备注会发给负责人，请勿填写隐私信息。',
        teamNote: '分工建议，例如擅长调试复杂问题', teamDomain: '领域，例如测试', teamAddSkill: '+ 领域评分',
        teamSaveRatings: '保存评级', teamAddExternal: '添加外部成员', teamExternalId: '配对成员 ID，例如 x-alice',
        teamSaved: '已保存', teamSaveFailed: '保存失败，请重新载入后再试。', teamReload: '放弃修改并重新载入', teamRemove: '移除',
        teamInvalidSkill: '请填写领域名称，同一成员的领域不能重复。', teamLead: '团队负责人', teamPeer: '平级协作', teamSelf: '我来带队',
        teamLeadThis: '让该成员带队', teamLeadHint: '负责人安排分工与复核，不能代你授权。换任会停止当前托管回合并使临时卡失效。',
        teamBriefs: '临时团队卡', teamBriefTitle: '约定标题', teamBriefBody: '仅用于当前任务，不修改项目卡片', teamBriefPost: '发布 4 小时', teamWithdraw: '撤下',
        teamPlanning: '当前仅可讨论和规划。确认任务后才能执行。', teamBriefExpiry: '到期', teamRebind: '关联当前任务并重新验收',
        teamTaskGuide: '可让负责人提出任务卡，确认后由它分工。用设置里的 Deep Group 栏目调整成员评级。',
        title: '进化 PTC', summary: '选择执行环境，应用于之后新建的进化 PTC 会话。',
        presetName: '进化 PTC 模式',
        presetDescription: '先确认任务卡，再逐项验收。支持插话、暂停、取消、动态展示卡和 Deep Group 协作。',
        presetEnvironment: '当前环境：{env}', presetSafeMode: '当前为安全模式', presetOfficial: '官方默认',
        environment: '执行环境', auto: '自动（Windows：PowerShell；macOS：Zsh；Linux：Bash）',
        wsl: 'WSL Bash（Windows）', powershell: 'PowerShell（Windows）',
        zsh: 'Zsh（macOS / Linux）', bash: '原生 Bash（macOS / Linux）',
        windowsBash: '原生 Bash（Windows）', bashPath: 'bash.exe 的绝对路径',
        bashPathHint: '可填写 dsh-ops 随包的 Niubash。路径不可用时保留官方 Shell。受限模式请选 PowerShell。',
        distribution: 'WSL 发行版', distributionHint: '留空使用 Windows 的默认发行版，例如 Ubuntu。',
        shell: 'Shell 版本', shellAuto: '自动（沿用官方查找顺序）',
        shellSystem: '{name}（系统自带）', shellPreview: 'PowerShell 7 预览版',
        shellHint: '只列出本机已发现的常见版本。文件消失后自动回退。WSL 仍只选择发行版。',
        sessions: '保存后请新建一个“进化 PTC模式”会话。已有会话与后台任务保留原环境。',
        wslHint: 'WSL 暂不支持 Windows 的受限沙箱；受限调用会明确失败，不会自动切换或绕过限制。',
        save: '保存', saving: '保存中…', saved: '已保存，新会话将使用所选环境。',
        failed: '未能保存，请检查环境是否适用于宿主、发行版名称及配置是否已被其他窗口修改。',
        readOnly: '当前设置为只读。', loading: '正在读取设置…',
      },
      en: {
        'gs_plan': 'Team plan', gs_when:'When', gs_actual:'Assigned',
        gs_planned:'Rule maximum', gs_overBudget:'All duties would exceed the member limit',
        'gs_none': 'No plan',
        'gs_pending': 'Awaiting permission',
        'gs_active': 'Active',
        'gs_stale': 'Needs review',
        'gs_revoked': 'Revoked',
        gs_rejected:'Declined', gs_request:'Team plan approval', gs_later:'Later', gs_reopen:'Review request',
        gs_ruleCount:'{count} planned actions',
        gs_cardScope:'Only the listed work is authorized. Expanding scope requires your approval.',
        gs_adviceOnly:'Allow this consultation only. No delegation or extra permissions are granted.',
        'gs_paused': 'Paused or waiting',
        'gs_ready': 'Ready',
        'gs_condition': 'Waiting',
        'gs_authorization': 'Awaiting permission',
        'gs_started': 'Started',
        'gs_expired': 'Expired',
        'gs_changed': 'Assignment changed',
        'gs_delivery': 'Awaiting delivery',
        'gs_verdict': 'Awaiting review',
        'gs_inactive': 'No active duty',
        'gs_dependency': 'Waiting for acceptance',
        'gs_blocked': 'Blocked',
        'gs_unplanned': 'Outside plan',
        'gs_rework-limit': 'Rework limit',
        'gs_budget': 'Start limit',
        'gs_asleep': 'Member asleep',
        'gs_busy': 'Waiting for idle',
        'gs_quota-low': 'Low quota',
        'gs_quota-unknown': 'Quota unknown',
        'gs_quota-empty': 'No quota',
        'gs_workspace': 'Workspace changed',
        'gs_unavailable': 'Unavailable',
        'gs_sending': 'Sending',
        'gs_accepted': 'Accepted',
        'gs_finished': 'Turn ended',
        'gs_uncertain': 'Check outcome',
        'gs_retry': 'Retry pending', gs_failed:'Not started',
        'gs_start': 'Start',
        'gs_review': 'Review',
        'gs_revise': 'Revise',
        'gs_resume': 'Resume work',
        'gs_decide': 'Leader decision',
        'gs_remind': 'Reminder',
        'gs_approved': 'Approved',
        'gs_authorize': 'Authorize plan',
        'gs_revoke': 'Revoke automation',
        'gs_reject': 'Decline',
        'gs_hold': 'Defer',
        'gs_allow': 'Forward request',
        'gs_notSent': 'Confirm never executed and retry',
        'gs_handled': 'Mark handled without retry',
        'gs_confirm': 'Confirm decision',
        'gs_cancel': 'Cancel',
        'gs_log': 'Dispatch history',
        'gs_personal': 'Member arrangements',
        'gs_disable': 'Cancel arrangement',
        'gs_wait': 'Waiting for checkpoint',
        'gs_unresolved': 'Needs attention',
        'gs_error': 'Automatic dispatch requires durable storage.',
        'gs_controls': 'Build from work items',
        'gs_ask': 'Collaboration request',
        'gs_advice': 'Use a one-time Leader consultation for advice.',
        'gs_policy': 'Quota policy',
        'gs_low': 'Keep when low',
        'gs_unknown': 'Starts if unknown',
        'gs_unknownLimit': 'Unknown quota starts per duty',
        'gs_disclaimer': 'Authorize the listed duties and limits. Renames and reductions retain approval. Expanding scope requires approval. Quota and pause still apply.',
        gs_fallbackReviewer: 'Backup reviewer if quota is low', gs_apply: 'Apply within existing authorization',
        'gs_capacity': 'Total starts',
        'gs_perMember': 'Per member',
        'gs_remaining': 'Starts used',
        'gs_each': 'Limit',
        'gs_rev': 'Version',
        'gs_onStall': 'Escalate stalled work',
        'gs_all': 'All of',
        'gs_any': 'Any of',
        'gs_open': 'Open',
        'gs_submitted': 'Submitted',
        'gs_changesRequested': 'Changes requested',
        'gs_unblocked': 'Unblocked',
        'gs_available': 'Available',
        'gs_due': 'Due',
        'gs_milestone': 'Milestone',
        'gs_receipt': 'Receipt',
        'gs_response': 'Response',
        'gs_silentSince': 'No progress',
        'gs_limit': 'Rework limit',
        'gs_preview': 'Preview plan',
        'gs_publish': 'Submit for authorization',
        'gs_previewHint': 'Uses built-in members on this confirmed task and the first independent reviewer per item.',
        'gs_fallback': 'No eligible work items',
        'gs_reserve': 'Prioritize this work',
        'gs_guide': 'Ask the Leader for a plan or build one from existing items.',
        'gs_freeze': 'Exhausted window. Waiting for a new reading.',
        'gs_done': 'Handled',
        'gs_check': 'Received',
        'gs_board': 'Board only',
        'gs_inbox': 'Inbox',
        'gs_withWork': 'With work',
        'gs_everyone': 'All members',
        'gs_only': 'Applies to',
        'gs_member': 'Recipient',
        'gs_needsAck': 'Require receipts',
        'gs_at': 'Recheck after',
        'gs_rule': 'Rule',
        'gs_activity': 'Progress',
        'gs_progress': 'Report progress',
        'gs_ticket': 'Evidence',
        'gs_signed': 'Signed',
        'gs_personalMax': 'Personal resumes',
        'gs_blockedHint': 'Check the original turn before allowing a retry.',
        'gs_stalled': 'Team stalled',
        teamContinueTask: 'Continue the confirmed task for this message (leave unchecked to discuss only)',
        teamCost: 'Cost', teamCost_unknown: 'Cost unknown', teamCost_low: 'Low cost', teamCost_medium: 'Medium cost', teamCost_high: 'High cost',
        teamHelp: 'Leader requests assistance', teamAllowHelp: 'Approve this request once', teamRefuseHelp: 'Reject', teamAsleep: 'Asleep', teamAwake: 'Awake',
        teamCapacity: 'Members and remaining capacity', teamCapUnknown: 'Unknown quota', teamCap_ample: 'Ample', teamCap_low: 'Low', teamCap_empty: 'Exhausted',
        teamCapHint: 'Only you and the leader see quota estimates. They expire after 15 minutes. CNY 5 or more is ample for DeepSeek. Only use the account balance for DSH if that account powers the current session.',
        teamRefreshDS: 'Use DeepSeek balance for DSH', teamQuotaInput: 'Remaining quota', teamQuotaUpdate: 'Update', teamQuotaClear: 'Clear', teamCapManual: 'Manual',
        teamQuotaUnavailable: 'No CNY balance available. Check your account or enter a value.', teamCapSource: 'Source',
        settingsTabGroup: 'Deep Group', teamRatings: 'Member ratings', teamUnrated: 'Unrated', teamScore: 'Overall',
        teamRatingsHint: 'Rate from 1 to 5, with 5 highest. Domain ratings take priority. Unrated members remain eligible. Ratings apply to the same member ID across this profile. Only you and the appointed leader see them in the team. Keep private details out of notes.',
        teamNote: 'Assignment advice, e.g. good at debugging', teamDomain: 'Domain, e.g. testing', teamAddSkill: '+ Domain rating',
        teamSaveRatings: 'Save ratings', teamAddExternal: 'Add external member', teamExternalId: 'Paired ID, e.g. x-alice',
        teamSaved: 'Saved', teamSaveFailed: 'Could not save. Reload and try again.', teamReload: 'Discard and reload', teamRemove: 'Remove',
        teamInvalidSkill: 'Enter distinct, nonempty domain names for this member.', teamLead: 'Team leader', teamPeer: 'Peer collaboration', teamSelf: 'I will lead',
        teamLeadThis: 'Appoint as leader', teamLeadHint: 'The leader plans and coordinates reviews. You retain authorization. Changing leaders interrupts managed turns and expires temporary cards.',
        teamBriefs: 'Temporary team cards', teamBriefTitle: 'Agreement title', teamBriefBody: 'For this task only. Project cards stay unchanged.', teamBriefPost: 'Publish for 4 hours', teamWithdraw: 'Withdraw',
        teamPlanning: 'Planning only. Confirm the task before execution.', teamBriefExpiry: 'Expires', teamRebind: 'Link to current task and recheck',
        teamTaskGuide: 'Ask the leader for a task card. Confirm it before delegation. Adjust member ratings in Deep Group settings.',
        title: 'Evolve PTC', summary: 'Choose the execution environment for new Evolve PTC sessions.',
        presetName: 'Evolve PTC Mode',
        presetDescription: 'Confirm tasks and review evidence. Steer, pause or cancel work, explore interactive cards and collaborate in Deep Group.',
        presetEnvironment: 'Current environment: {env}', presetSafeMode: 'Safe mode is active', presetOfficial: 'Official default',
        environment: 'Execution environment', auto: 'Automatic (Windows: PowerShell; macOS: Zsh; Linux: Bash)',
        wsl: 'WSL Bash (Windows)', powershell: 'PowerShell (Windows)',
        zsh: 'Zsh (macOS / Linux)', bash: 'Native Bash (macOS / Linux)',
        windowsBash: 'Native Bash (Windows)', bashPath: 'Absolute path to bash.exe',
        bashPathHint: 'You can use the Niubash bundled with dsh-ops. An unavailable path keeps the official shell. Choose PowerShell for confined work.',
        distribution: 'WSL distribution', distributionHint: 'Leave blank for the Windows default distribution, for example Ubuntu.',
        shell: 'Shell version', shellAuto: 'Automatic (official lookup)',
        shellSystem: '{name} (system)', shellPreview: 'PowerShell 7 Preview',
        shellHint: 'Lists common executables found on this machine. A missing file falls back to automatic. WSL still selects a distribution only.',
        sessions: 'After saving, create a new Evolve PTC session. Existing sessions and background jobs keep their environment.',
        wslHint: 'WSL does not support the confined Windows sandbox. Confined calls fail without execution or fallback.',
        save: 'Save', saving: 'Saving…', saved: 'Saved. New sessions will use this environment.',
        failed: 'Could not save. Check host compatibility, distribution name, and concurrent configuration changes.',
        readOnly: 'Settings are read-only.', loading: 'Loading settings…',
      },
    };
    Object.assign(dictionaries.zh, {
      visualEffects: '界面特效', visualEffectsHint: '使用外部主题或 UI 插件时，建议关闭此开关。',
      sleepSection: '深度睡眠模式',
      sleepHintOff: '适合长程任务，或不想中途逐项把关时使用：模型把还缺的问题一次问完，你确认设定后它自行运行到目标完成。',
      sleepFailed: '切换失败', questionBatch: '第 {index}/{total} 张',
      sleepSwitch: '深度睡眠模式', sleepSwitchHint: '侧边栏开关与 deep_sleep 工具；关闭后开关不出现，模型也没有这个工具。',
      jobsTitle: '后台任务', jobsEmpty: '本会话暂无后台任务。', jobsMore: '另有 {count} 个在运行', jobsRunningCount: '{count} 运行中', jobsDoneCount: '{count} 已结束', jobsFailedCount: '{count} 失败', jobsShowRecent: '查看最近结束的任务', jobsHideRecent: '收起最近结束的任务',
      jobRunning: '运行中', jobStopping: '正在停止', jobCompleted: '已完成', jobEnded: '已结束', jobKilled: '已取消', jobFailed: '已失败',
      toolReset: '重载所有工具状态', toolResetShort: '重载', toolsOk: '正常', sideNone: '无', sshNone: '未配置', toolResetBusy: '正在重载…', toolResetDone: '本对话工具状态已重载。',
      toolResetFailed: '未能重载工具状态。', toolResetUnavailable: '当前会话无法调用工具重载命令。',
      commandNoSession: '当前没有活动对话。', commandWrongMode: '该功能仅在进化 PTC 会话中可用。', commandInvalidSkill: '无效的 Skill 卡片操作。',
      toolResetHint: '清除本对话的故障标记和按需加载选择；正在运行的任务继续执行。',
      toolFailures: '工具适配提醒', toolFailureHint: '以下外部工具调用失败，可能存在适配问题，已在本对话中禁用。任务会优先使用其他可用工具；未进一步排查故障原因。',
    });
    Object.assign(dictionaries.en, {
      visualEffects: 'Visual effects', visualEffectsHint: 'Keep this off when using an external theme or UI plugin.',
      jobsTitle: 'Background jobs', jobsEmpty: 'No background jobs in this conversation.', jobsMore: '{count} more running', jobsRunningCount: '{count} running', jobsDoneCount: '{count} finished', jobsFailedCount: '{count} failed', jobsShowRecent: 'Show recently finished jobs', jobsHideRecent: 'Hide recently finished jobs',
      jobRunning: 'Running', jobStopping: 'Stopping', jobCompleted: 'Completed', jobEnded: 'Ended', jobKilled: 'Canceled', jobFailed: 'Failed',
      toolReset: 'Reload all tool states', toolResetShort: 'Reload', toolsOk: 'OK', sideNone: 'None', sshNone: 'None configured', toolResetBusy: 'Reloading…', toolResetDone: 'Tool states reloaded for this conversation.',
      toolResetFailed: 'Could not reload tool states.', toolResetUnavailable: 'The reload command is unavailable in this conversation.',
      commandNoSession: 'No active conversation.', commandWrongMode: 'This command is available in Evolve PTC sessions only.', commandInvalidSkill: 'Invalid skill card command.',
      toolResetHint: 'Clear quarantine and on-demand selections in this conversation. Running jobs continue.',
      toolFailures: 'Tool compatibility notice', toolFailureHint: 'These external tools failed and may have compatibility issues. They are disabled in this conversation. Continue with working alternatives; no root-cause investigation was performed.',
    });
    Object.assign(dictionaries.zh, {
      skillTitle: '压缩上下文：保留哪些 Skill', skillLoaded: '{count} 个已加载', skillClosing: '{count} 个将移出上下文',
      skillHint: '上下文正在压缩。保留的 Skill 以最新版本留在上下文中；关闭的 Skill 移出上下文，模型需要时会重新加载。历史记录不受影响。',
      skillConfirm: '确定', skillKeepAll: '全部保留', skillCloseAll: '全部关闭', skillNoDescription: '无描述',
      // Summaries of Evolve PTC's own skills for the skill card, in the display language.
      'skillDesc:deep-ptc-cards': '用对话卡片展示结果、图表和进度，或请你做决定；说明各种块、排版和按钮。',
      'skillDesc:deep-ptc-card-examples': '开发场景的卡片样板：任务、测试、CI、评审、部署、提醒和多卡片排版。',
      'skillDesc:deep-ptc-project-cards': '维护工作区项目卡：提案与审批、润色、需求与功能记录。',
      'skillDesc:deep-ptc-dsh-operations': 'DSH 与进化 PTC 操作导航：选工具、Skill、卡片和任务状态，哪些卡片要等你回答，审批与失效工具。',
      'skillDesc:deep-ptc-local-web-testing': '在真实浏览器里验证本地网页交互：真实点击、防重复提交、界面状态、长连接页等待与请求次数核对。',
      'skillDesc:deep-ptc-frontend-design': '实现前端页面和可靠交互状态：React 19 约束、窄屏焦点、异步错误、防重提与会话切换，附可运行示例。',
      'skillDesc:deep-ptc-ui-visual-design': '界面视觉设计：沿用已有设计系统与明暗变量，定字阶、层级、状态文字表达与稳定布局，避免模板味，附变量与组件示例。',
      'skillDesc:deep-ptc-primary-source-research': '用原始资料核验主张、数据、版本和出处，附网页段落定位器。',
      'skillDesc:deep-ptc-office-delivery': '交付可编辑的办公文件并跨文件对账，附 CSV 转 Excel 和 Word 月报生成器。',
      'skillDesc:deep-ptc-scientific-figures': '把实验数据做成科学图、统计表和结果卡片，处理单位、误差和缺失值。',
      'skillDesc:deep-ptc-windows-wsl': 'Windows 与 WSL 双环境：路径映射与中文路径、互操作、PowerShell 5.1 的坑、编码与换行、两侧 localhost、文件占用。',
      'skillDesc:deep-ptc-dsh-plugin-dev': 'DSH 插件开发：提示词段与快照的缓存代价、SDK schema 子集、会话投影、插槽渲染时机、历史替换、测试开发版本。',
      'skillDesc:deep-ptc-virtual-dsh-testing': '在虚拟 DSH 里测试插件、预设、Skill 或配置的改动：带测试包启动、确认加载、在浏览器或请你实际操作验证、迭代、汇报并清理。',
      'skillDesc:deep-ptc-tool-evaluation': '评测模型能否选对工具、填对参数并完成任务：固定用例、可机器核对的结果、新旧版本对照。',
      skillShowAll: '显示全部 {count} 个', skillShowLess: '收起',
      cardLabel: '对话卡片', cardStopDefault: '停止', cardDismiss: '关闭',
      virtualTitle: '虚拟 DSH 环境', virtualStart: '启动虚拟 DSH', virtualOpen: '在侧栏打开', virtualStop: '停止',
      virtualHint: '一个全新的 DSH：宿主版本、插件、Skill 和设置与当前一致，不含会话、工作区和记忆。在右侧栏里操作，停止后自动清理。',
      creativeSwitch: '深度创造模式', creativeHint: '只对当前会话生效，开关即时生效；开启后可在独立 DSH 中测试插件。',
      cardLiveLabel: '等待你操作的卡片', cardLiveNote: '模型在等你回答，同时继续做不依赖答案的部分；回答会立刻送到它手上。',
      cardStopping: '正在处理…', cardStopped: '已执行', cardFailed: '执行失败', cardDismissed: '已关闭', cardUnanswered: '未回复',
      delegatedAssignment: '主代理下发的任务', delegatedDirect: '你在和子代理直接对话。你的话立即生效，并会整理后同步给主代理。',
      noticeSound: '卡片提示音', noticeSoundHint: '有卡片等你回答、选择或确认时响一声。',
      noticeDone: '任务结束提示音', noticeDoneHint: '进化 PTC 的一轮任务结束时响一声；你自己停止的不响。',
      soundSection: '提示音',
      soundVolume: '音量', soundVolumeHint: '拖动时立即以新音量试听当前卡片提示音，松手后保存。',
      soundCardSource: '卡片提示音', soundDoneSource: '任务结束提示音', soundDefault: '默认（内置）', soundPreview: '试听',
      soundLibrary: '已保存的提示音', soundEmpty: '还没有自定义提示音。', soundUnavailable: '当前宿主不支持音频存储与试听。',
      soundUpload: '上传音频', soundUploadHint: '支持 mp3 / wav / m4a，单个文件不超过 {max} MB。',
      soundUploading: '上传中：{name} · {progress}%',
      soundTrim: '选择片段', soundTrimHint: '拖动两个滑块选择起止，最长 {max} 秒。',
      soundStart: '起点', soundEnd: '终点', soundLength: '本段 {length} 秒', soundName: '名称',
      soundPlaySelection: '试听本段', soundSave: '保存为候选提示音', soundCancel: '取消',
      soundDelete: '删除', soundConfirmDelete: '确认删除', soundSaved: '已保存。',
      soundFormat: '不支持的音频格式（mp3 / wav / m4a）。', soundTooBig: '文件超过大小上限。', soundFailed: '操作失败，请重试。',
      noticePopup: '屏幕右下角弹窗', noticePopupHint: '卡片同时出现在屏幕右下角，可以直接在里面回答，也可以回到 DSH 处理。',
      noticePopup_always: '总是', noticePopup_away: 'DSH 在后台时', noticePopup_off: '不弹出',
      mobileSwitch: '在 DSH Go 里显示卡片', mobileSwitchHint: '等你处理的卡片同时作为 DSH Go 的原生提问出现，展示卡片作为原生工具卡出现。在哪边回答都可以。',
      briefTitle: '本次任务', briefGoal: '目标', briefConstraint: '约束', briefAcceptance: '验收', briefContext: '背景', briefQuestion: '待确认',
      briefBasisUser: '原话', briefBasisInferred: '推断', briefBasisConfirmed: '已确认', briefDone: '已完成',
      briefConfirmOne: '确认', briefEdit: '改', briefRemove: '删', briefMarkDone: '完成', briefReopen: '重开', briefSave: '保存',
      briefAdd: '+ 添加一条', briefAddPlaceholder: '一条目标、约束或验收标准', briefSection: '分区', briefFrom: '出自消息 {ref}',
      briefMessage: '第 {turn} 轮的消息', briefCovered: '已整理 {covered}/{total} 段', briefUnfiled: '未归档原文',
      briefCondensed: '已移出上下文', briefCondensedHint: '模型上下文里这条消息已换成任务卡替身；原话仍在聊天和会话记录中，模型需要时可以读回。',
      briefCondensing: '下一步移出上下文', briefRestoring: '下一步恢复原文', briefRestore: '恢复原文',
      briefCount: '{count} 条', briefInferredCount: '{count} 条推断待确认', briefUnfiledCount: '{count} 段未归档', briefCondensedCount: '{count} 条消息已精简',
      briefRethink: '理解有偏差', briefFeedback: '哪里需要重新理解？可直接补充，也可请模型列出选项。', briefAskOptions: '请模型澄清', briefReturned: '已退回澄清', briefContentQuestion: '将「{text}」列入本次任务吗？', projectContentQuestion: '项目的「{title}」要怎样设置？', versionPreview: '查看「{label}」的内容', reviewSet: '可以，按此设置', reviewSkip: '不设置这张卡片', reviewOther: '其他：填写我的想法', questionOtherHint: '写下你的答案，模型会当成你的决定', cardOtherHint: '写下你的答案', reviewRewriteHint: '写下你的想法，模型会重新整理并再次询问。', briefSetQuestion: '是否设置下面这项任务？', projectSetQuestion: '是否设置下面这张特点卡片？', briefClarify: '本次任务 · 澄清需求', projectClarify: '特点卡片 · 澄清设定', reviewOwnAnswer: '我有其他理解', reviewUseOptions: '返回选项', projectMsgRethink: '请按以下意见重新整理「{title}」，再单独询问我是否设置。{feedback}', amendProposal: '修改提案', projectApproveEdits: '批准修改后的提案', briefManage: '管理当前任务', briefPending: '待确认', briefArchived: '已归档', briefConfirmAll: '全部确认', briefCondense: '确认并精简上下文',
      briefCondenseNote: '已确认。模型下一次请求前，这些原话会换成任务卡替身，聊天里的原话不变。',
      briefCondenseHint: '核对无误后可精简上下文：原话移出模型上下文但不删除，未归档的原文会逐字保留。',
      briefFootHint: '模型按这张卡工作，并在结束前逐条核对验收。',
      briefMore: '更多操作', briefInProgress: '进行中', briefUnanswered: '未回复', briefPendingCount: '待确认 {count} 条', briefAcceptanceProgress: '验收 {done}/{total}',
      briefSourcesSummary: '原话来源 · {count} 条消息', briefReadyToArchive: '验收已全部完成，核对无误就可以归档了。', briefDrop: '放弃任务', briefDropConfirm: '确认放弃',
      briefComplete: '完成并归档', briefDecidedConfirmed: '已确认', briefDecidedDeclined: '不设置', briefDecidedReturned: '已退回', briefRedraftingChip: '重拟中',
      briefYourNote: '你的意见：{text}', briefRedraftedFrom: '按你的意见重拟：{text}', briefSetThis: '按此设置', briefSkipThis: '不设置',
      briefRemaining: '确定后还剩 {count} 条', briefLastItem: '这是最后一条', briefConfirmRest: '其余全部按此设置',
      briefRoundTitle: '核对我整理的 {count} 条', briefRoundSub: '从你的消息里整理，逐条确认；确定后下一条会出现在这里。', briefRoundSummary: '已确认 {confirmed} · 不设置 {declined}',
      briefReviewProgress: '待确认 {at}/{total}', briefExpand: '展开', briefCollapse: '收起', briefRedrafting: '模型正在按你的意见重写 {id}，写好后会出现在这里再问你一次。',
      briefChangeRevoke: '撤销任务', briefChangeReplace: '更换任务', briefChangeQuestion: '确认按下面的更改更新任务卡吗？',
      briefChangePending: '待确认', briefChangeApplied: '已更新', briefChangeDeclined: '已取消', briefChangeUnanswered: '未回复',
      briefChangeConfirmRevoke: '确认撤销', briefChangeConfirmReplace: '确认更换', briefChangeCancel: '取消',
      briefChangeDependentNote: '只跟被撤销任务有关的条目已一并列出；默认勾选，取消勾选就可保留。',
      briefChangeBecause: '原因：{text}', briefChangeNewItem: '新增', briefChangeDependentToggle: '是否随任务一起更改',
      briefChangeRowRemoved: '撤销', briefChangeRowReplaced: '更换', briefChangeRowKept: '保留', briefChangeRowAdded: '新增',
      briefChangeKeptNote: '你保留了 {ids}，未勾选的条目保持原样。', briefChangeDegraded: '任务卡的更改正在等确认，刷新卡片查看内容。',
      briefChangeRowUnchanged: '未更改', briefChangeAppliedNote: '已按你的选择更新任务卡。', briefChangeDeclinedNote: '未更改，任务卡保持原样。', briefChangeUnansweredNote: '你在聊天中补充了信息，这张更换卡没有生效；模型会据此重新提案。', briefReviewUnansweredNote: '你在聊天中补充了信息，这张审阅卡不可再操作；模型会据此重新提问。',
      briefStateDone: '已完成', briefStateDropped: '已放弃', briefReceiptStub: '本次任务 · {title} · {state}', briefRecordedAs: '已记入特点卡片 · 已完成任务 {id} · {date}',
      briefRecordedDropped: '已记入特点卡片 · {id}（放弃）· {date}', briefArchivedHere: '已归档 · {date}', briefArchivedItems: '归档时的 {count} 条条目',
      briefClearedNote: '任务卡已清空，下一个任务从这里开始。', briefOpenProject: '在特点卡片中查看', briefSnapshotStub: '本次任务 v{rev} · {count} 条 · 已折叠', briefDegradedNote: '这张卡暂时读不到会话状态（投影没有更新）。卡片还在，刷新后可以继续作答。', briefDegradedRefresh: '刷新卡片', briefDegradedFailed: '刷新失败，稍后再试。',
      briefThisConversation: '这个对话', briefNoTask: '这个对话暂无进行中的任务。',
      projectPastTasks: '过往任务', projectWholeWorkspace: '整个工作区', projectNoPastTasks: '这个工作区还没有归档过任务。任务完成或放弃后会记在这里。',
      projectKindTasks: '记录 · 自动归档', projectCompletedTasks: '已完成任务', projectTaskCount: '{count} 个任务', projectSettledStub: '特点卡片 · {title} · {outcome}',
      briefSources: '来源消息',
      briefSwitch: '任务卡', briefSwitchHint: '模型把你消息里的目标、约束和验收标准整理成「本次任务」卡，附上原话出处并标出推断的部分。核对后可把原话移出模型上下文，原话不会删除。',
      cardLast: '上次：{action}', cardNeeds: '先填写：{names}', cardReplyFailed: '未能把选择发送给模型，请直接在对话里告诉它。',
      settingsTabs: '设置模块', settingsTabBasic: '基础设置', settingsTabSkills: 'Skill 管理', settingsTabCards: '卡片功能管理',
      autoKeepSkills: '自动保留全部已加载的 Skill',
      autoKeepSkillsHint: '从下次上下文压缩起，跳过 Skill 保留卡片。任务卡仍需你确认。',
      modesSection: '模式',
      cardsSection: "卡片",
      skillsSection: "Skill 管理",
      skillsHint: "这里列出插件内置与 DSH 已装的 skill。关闭「模型可见」后，模型看到的 skill 目录不再包含它，也不能用 skill 工具加载；已经加载进上下文的正文不会被删除。",
      skillsFilter: "筛选名称或描述",
      skillsLoading: "正在读取 skill…",
      skillsFailed: "读取或保存失败，请稍后重试。",
      skillsEmpty: "还没有可列出的 skill。打开一次进化 PTC 对话后再回到这里。",
      skillsNoMatch: "没有匹配的 skill。",
      skillsOriginBuiltin: "当前显示插件内置清单；打开一次进化 PTC 对话后会补全 DSH 已装 skill。",
      skillsUserOnly: "仅用户可调用",
      skillsHiddenNote: "改动即时生效：模型下一次请求前会收到更新后的目录。",
      skillSourcePlugin: "插件内置",
      skillSourceBundled: "DSH 内置",
      skillSourceProject: "项目",
      skillSourceUser: "用户",
      skillSourceOther: "其他",
      cardsSwitch: "对话卡片",
      cardsSwitchHint: "模型可以在对话末尾放置指标、图表、选项和按钮卡片。关闭后模型不再看到卡片工具，已有卡片隐藏。",
      projectSwitch: "特点卡片",
      projectSwitchHint: "每个工作区单独保存一套项目卡，自动用于该工作区的进化 PTC 会话。",
      projectTab: "特点卡片",
      projectIntro: "长期设定和记录按工作区保存，换目录或模型时继续生效。可用 Markdown 备份或分享。",
      projectNoFile: "当前工作区还没有项目卡",
      projectLegacyExport: '导出当前目录的旧项目卡',
      projectTransfer: '导入、导出与恢复', projectExport: '导出 Markdown', projectImport: '选择 Markdown 文件',
      projectMerge: '合并导入', projectReplace: '替换并备份', projectRestore: '还原上次导入前的版本', projectSkip: '从空白开始',
      projectUnbound: '当前对话尚未绑定工作区。请在 DSH 选择工作区后刷新，或在这里绑定。',
      projectBind: '绑定此工作区', projectMigrate: '请核对旧项目卡来源。可选多项合并，原文件保留。暂不处理可直接关闭此页。',
      projectMigrated: '已从旧版复制项目卡。之后的更改仅保存在本工作区。',
      projectOldScope: '旧版关联工作区的规则不再自动读取，如有需要请手动导入。',
      projectIncoming: '将导入', projectWas: '当前内容', projectRemoved: '替换时将移除', projectPendingCount: '待审核提案 {count} 个',
      projectConfirmRestore: '确认还原', projectConfirmEmpty: '确认从空白开始', projectCancelTransfer: '取消',
      projectRefresh: "刷新",
      projectNewCard: "新建设定卡片",
      projectWarnings: "有 {count} 行未解析为卡片，原文会保留。",
      projectDraftConflict: "文件已更新，草稿已保留。请先查看新版本，再合并草稿。",
      projectLatestVersion: "当前已保存版本", projectDraftRebase: "合并到最新版本", projectDraftMakeNew: "保留为新卡片草稿",
      projectProposals: "待你批准的修改",
      projectProposalChange: "修改「{title}」",
      projectProposalNew: "新建「{title}」",
      projectApprove: "批准",
      projectReject: "拒绝",
      projectProposalApproved: "已批准",
      projectProposalUnanswered: "未回复",
      projectProposalRejected: "已驳回",
      projectEmptyTitle: "还没有特点卡片",
      projectEmptyHint: "可以让模型先问你几个问题（技术栈、规范、约束、协作方式），再整理成卡片交给你批准；也可以自己新建。",
      projectBootstrap: "让模型引导建立",
      projectEndGuide: "结束本次建卡", projectDefer: "暂缓建卡", projectSetup_deferred: "项目已暂缓建卡，可随时重新开始", projectSetup_pending: "项目已有待审批草稿", projectSetup_guiding: "项目已开始引导", projectChatSource: "对话", projectProposalStale: "原卡已更新，请合并后重新审阅；若原卡或条目已删除，请重新提案。", projectReviewMerge: "合并并查看差异",
      projectGuide: "建卡助手", projectYou: "你", projectAnswer: "回复建卡助手", projectGuideWorking: "助手正在处理…", projectGuideStart: "请在这个面板用中文引导我建立项目设定。",
      projectKindSetting: "项目设定",
      projectKindFeatures: "已实现功能 · 模型维护",
      projectKindRequirements: "用户要求 · 模型维护",
      projectStatusActive: "生效",
      projectStatusDone: "已满足",
      projectStatusSuperseded: "被 {by} 替代",
      projectNoItems: "暂无条目。",
      projectQuestion: "质疑",
      projectQuestionPlaceholder: "哪里不对？",
      groupSteer: "追加",
      projectSend: "发送",
      projectCancel: "取消",
      projectTitlePlaceholder: "卡片标题，例如：代码规范",
      projectNew: "新",
      projectItemPlaceholder: "一条规则或要求",
      projectRemoveItem: "删除这条",
      projectAddItem: "+ 添加一条",
      projectPolish: "提交前让模型润色",
      projectDelete: "删除卡片",
      projectSendPolish: "发给模型润色",
      projectSubmit: "提交",
      projectHistory: "历史",
      projectEdit: "编辑",
      projectNoHistory: "没有历史版本。",
      projectClose: "收起",
      projectRollback: "回滚到 v{rev}",
      projectUnavailable: "当前 DSH 版本没有为这个页面提供会话数据。",
      projectMsgSubmit: "我更新了特点卡片「{title}」（{change}）。请按最新版本继续，旧版本已失效。",
      projectMsgCreate: "我新建了特点卡片「{title}」（{change}）。请从现在起遵守。",
      projectMsgDelete: "我删除了特点卡片「{title}」，其中的设定不再适用。",
      projectMsgRollback: "我把特点卡片「{title}」回滚到了 v{rev}（现为 {change}）。请按这个版本继续。",
      projectMsgApprove: "我批准了提案 {id}，特点卡片「{title}」已更新（{change}）。",
      projectMsgReject: "我拒绝了提案 {id}（特点卡片「{title}」），这份提案不采用；卡片以特点卡片页里的当前版本为准。",
      projectMsgQuestion: "我对特点卡片「{title}」中的 {id}「{text}」有疑问：{question}。请核实，必要时用 project_cards 修改。",
      projectMsgPolish: "请润色我对特点卡片「{title}」（{id}）的修改：保持原意，把每条写成准确、可执行的规范，不要增加我没提的要求；然后用 project_cards propose 提交给我批准：card 填 \"{id}\"（修改这张已有卡片，不要新建）。只提交改动：改写的条目带原 id（如 R1），新条目不写 id，要删除的 id 放进 remove；没提到的条目保持不变。草稿： 分类为 {category}。调用提案工具时原样传入 baseVersion={version}。\n{items}{removed}",
      projectMsgPolishNew: "请润色我要新建的特点卡片「{title}」：保持原意，把每条写成准确、可执行的规范，不要增加我没提的要求；然后用 project_cards propose 提交给我批准。草稿： 分类为 {category}。调用提案工具时原样传入 baseVersion={version}。\n{items}",
      projectMsgBootstrap: "请帮我为这个项目建立特点卡片：先用交互卡片问我几个关键问题（技术栈、代码规范、约束、协作方式），也可以参考 AGENTS.md 和 README；整理好后用 project_cards propose 提交给我批准。",
      projectCategory: "分类",
      projectRecords: "模型维护的记录",
      projectRemoved: "\n删除：{ids}",
      projectCat_stack: "技术与环境",
      projectCat_conventions: "代码规范",
      projectCat_constraints: "约束与禁止",
      projectCat_workflow: "协作流程",
      projectCat_product: "产品与需求",
      projectCat_other: "其他",
      panelMove: "移动「{name}」",
      panelMoveHint: "拖动调整顺序，或聚焦后按 ↑ ↓",
      cardArchived: "已存档",
      cardSuperseded: "已更新",
      cardClosedStub: "已关闭 · {title}",
      cardChose: "已选：{action}",
      questionKicker: "需要你决定",
      questionWaiting: "等你回答",
      questionAnswered: "已回答并发给模型", questionRecorded: "已记录",
      questionUnanswered: "未回复",
      questionOptional: "可选",
      questionSubmit: "提交回答",
      questionRemaining: "还有 {count} 题未答",
      questionReady: "提交后模型会立刻收到，正在工作也一样。",
      questionSkipped: "（未回复）",
      questionReplyHead: "【回答 · {title}】",
      projectPolishNow: "润色",
      polishBy: "由谁润色",
      polishBySubagent: "子代理",
      polishByChat: "当前对话",
      polishBySubagentHint: "单独润色，不打断当前对话",
      polishByChatHint: "交给当前对话的模型，它了解刚才聊的内容",
      polishWorkingSubagent: "子代理正在润色…",
      polishWorkingChat: "已交给当前对话润色，模型下一步就会处理…",
      polishFailed: "润色没有完成。",
      polishReview: "润色建议",
      polishChanges: "{count} 处改动",
      polishNoChange: "没有需要改的地方",
      polishTake: "采用",
      polishTakeDelete: "删除",
      polishKeep: "保留原文",
      polishTakeAll: "全部采用",
      polishApply: "应用到草稿",
      polishDiscard: "放弃建议",
      projectPanelNone: "这个工作区还没有特点卡片。",
      projectPanelCount: "{count} 张设定卡片 · {records} 张模型记录",
      projectPanelPending: "{count} 个待批准",
      projectPanelEdit: "编辑特点卡片",
      projectPanelEditHint: "打开特点卡片页，不打扰模型",
      projectPanelGuideFirst: "帮我设置",
      projectPanelGuideMore: "帮我设置",
      projectPanelGuideHint: "在主对话里由模型提问，引导你建立或完善特点卡片；模型正在工作时也会立刻收到",
      projectPanelGuideSent: "已发到主对话，模型会在那里引导你。",
      projectPanelNoTab: "找不到特点卡片页，请先打开这个对话。",
      castTitle: "电脑操作预览",
      sessionExecution: '会话执行', taskCancelBtn: '取消任务', taskCancelConfirm: '确认取消', taskRetain: '保留任务',
      taskCancelled: '已取消', taskRetained: '已保留', taskCancelHint: '停止后续执行，保留历史。已有改动不会回滚，运行中的后台进程需单独停止。',
      panelFeatureOff: "已在设置中关闭",
      featureSkillRequired: '{feature} · 已锁定',
      featureSkillOff: '随{feature}关闭',
      'skillDesc:deep-ptc-question-cards': '单选、多选、文本回答和聊天打断后的重新提问。',
      'skillDesc:deep-ptc-task-cards': '任务立项、确认、调整、验收、暂停和取消。',
      'skillDesc:deep-ptc-sleep': '无人值守授权范围、轮次预算与停止条件。',
      'skillDesc:deep-ptc-group': '团队卡片、委派授权、交接和结果核验。',
      'skillDesc:deep-ptc-clean-code': '代码设计、重构与评审。追溯根因，理清状态归属，减少重复规则，让代码清晰、整洁、易维护。',
      'skillDesc:deep-ptc-code-video-3d': '用代码制作视频、动画与 3D 模型。涵盖造型、构图、材质、灯光、镜头运动、节奏和成片检查。',
      exploreFilter: '筛选表格', exploreEmpty: '没有匹配的行', explorePosition: '切换场景', exploreSummary: '选中的数据',
      sleepNeedsConfirmation: "在睡眠确认卡上点开始，才会无人值守。",
      sleepLocked: "任务完成后可关闭深睡。要提前关闭，请在任务栏点“取消任务”并确认。",
      sleepRestore: "还有未结束的深睡任务。请重新开启后操作确认卡，或在任务栏取消任务。",
      castFloat: "浮窗显示",
      castDock: "放回侧栏",
      projectMsgGuideFirst: "请在这个对话里引导我为项目建立特点卡片：先用 project_cards read 和工作区里的 AGENTS.md / README 了解现状，再按当前提问设置一次问我几个关键问题（技术栈、代码规范、约束、协作方式）。根据回答用 project_cards propose 提交卡片，我在特点卡片页批准。",
      projectMsgGuideMore: "请在这个对话里引导我完善现有的特点卡片：先用 project_cards read 看看哪些地方缺失、含糊或过时，再按当前提问设置问我需要补充的内容。根据回答用 project_cards propose 提交修改，我在特点卡片页批准。",
      panelLocation: "面板位置",
      locationBeside: "对话区侧边",
      locationSidebar: "侧边栏",
      locationHint: "「侧边栏」把整个进化 PTC 面板放进右侧栏的页签，点胶囊即打开；「对话区侧边」保持面板贴在对话旁边。",
      locationBetter: "已检测到 dsh-better-sidebar：面板作为它的页面打开，也可以放进它的底部工作台。",
      cardTotal: '合计', cardStep_done: '已完成', cardStep_active: '进行中', cardStep_todo: '待办', cardStep_failed: '失败',
      agentsTitle: '子代理', agentsCount: '共 {count} 个',
      agentRunning: '运行中', agentCompleted: '已完成', agentIdle: '空闲', agentExternal: '外部',
      agentOpen: '在右侧栏打开这个子代理的对话',
      sideTitle: '协作与卡片', toolsSection: '工具状态', envAuto: '自动', envForNew: '新会话生效', envThisSession: '本会话保持创建时的环境。',
      envAutoNow: '当前按自动选择：{env}。本会话保持创建时的环境。', envSaved: '已保存，之后新建的会话使用 {env}。',
      envFailed: '未能保存，请检查发行版名称或设置是否已在别处修改。', envDefaultDistribution: '默认发行版',
      durationSeconds: '{s} 秒', durationMinutes: '{m} 分 {s} 秒', durationHours: '{h} 小时 {m} 分',
      sideGuide: '执行环境、子代理、后台任务、输出文件与 SSH', sideOtherMode: '当前对话不是进化 PTC 模式。这里的执行环境用于之后新建的进化 PTC 会话。',
      capsuleOpen: '展开或收起侧边面板', panelClose: '收起侧边面板',
      panelMoved: '进化 PTC 面板已回到对话区侧边，请使用输入框下方的胶囊展开。',
      panelMovedToolbar: '进化 PTC 面板在对话区侧边，请使用输入框工具栏里的胶囊展开。',
      panelMovedHidden: '胶囊已隐藏。可以用下面的按钮打开进化 PTC 面板，或在「设置 → 进化 PTC → 外观」里重新显示胶囊。',
      panelOpen: '打开进化 PTC 面板', panelResize: '拖动调整侧边面板宽度，双击恢复默认',
      capsulePlacement: '胶囊位置', placementAuto: '自动', placementDock: '输入框下方', placementToolbar: '工具栏', placementHidden: '隐藏',
      placementHint: '「自动」在检测到 dsh-claude-style 等紧凑输入框时放进工具栏，否则放在输入框下方。隐藏后可从右侧栏「进化 PTC」页签打开面板。',
      placementAutoNow: '「自动」当前放在：{place}。',
      outputsTitle: '输出文件', outputsEmpty: '本会话暂无输出文件。', outputsMore: '另有 {count} 个文件',
      outputPresented: '已交付', outputTurn: '第 {turn} 轮',
      outputOpenFailed: '无法打开文件，请检查文件是否仍存在，以及宿主文件预览是否可用。',
      sshTitle: 'SSH 连接', sshHint: '非交互连接', sshNoClient: '未找到 OpenSSH 客户端', sshConfigured: '已配置',
      sshUsed: '第 {turn} 轮 · {count} 次', sshFailed: '第 {turn} 轮失败', sshEmpty: '~/.ssh/config 中没有主机别名，本会话也未连接过远程主机。',
      sshCopy: '复制 SSH 检查命令', sshGoCopy: '复制 DSH Go 连接资料', sshCopied: '已复制', sshCopyFailed: '复制失败，请检查剪贴板权限。',
      sshGoDetails: 'DSH Go SSH 连接\n主机：{host}\n端口：{port}\n用户：{user}\nSSH 别名（本机）：{alias}\n\n在 DSH Go 中选择 SSH 并配置认证。远端为 Linux/macOS 时可选托管启动 dsh web；远端为 Windows 时选择仅连接已有服务，端口取自实际启动结果。服务监听 127.0.0.1，授权信息在客户端填写。手机需要能访问这里的主机地址。',
      sshUserNeeded: '在客户端填写远程用户名',
      appearance: '外观', visualEffectsAuto: '检测到外观插件 {name}，特效默认关闭。手动打开后会保留你的选择。',
      diagTitle: '诊断信息', diagHint: '复制后可附在 issue 中，便于排查界面问题。', diagCopy: '复制诊断信息', diagCopied: '已复制',
      shellStore: 'PowerShell 7（应用商店）', presetSafeReason: '当前为安全模式：{reason}',
    });
    Object.assign(dictionaries.en, {
      skillTitle: 'Compacting: which skills stay?', skillLoaded: '{count} loaded', skillClosing: '{count} will leave the context',
      skillHint: 'The context is being compacted. Kept skills stay in their latest version; a closed skill leaves the context and the model loads it again when needed. The history stays complete.',
      skillConfirm: 'Confirm', skillKeepAll: 'Keep all', skillCloseAll: 'Close all', skillNoDescription: 'No description',
      // Summaries of Evolve PTC's own skills for the skill card, in the display language.
      'skillDesc:deep-ptc-cards': 'Show results, charts and progress with conversation cards, or ask you to decide; blocks, layout and buttons.',
      'skillDesc:deep-ptc-card-examples': 'Card templates for development: jobs, tests, CI, review, deployment, reminders and multi-card layouts.',
      'skillDesc:deep-ptc-project-cards': 'Maintain workspace project cards: proposals and approval, polishing, requirement and feature records.',
      'skillDesc:deep-ptc-dsh-operations': 'Navigate DSH and Evolve PTC: tools, skills, cards and task state; which cards wait for you; approvals and quarantined tools.',
      'skillDesc:deep-ptc-local-web-testing': 'Verify a local web interaction in a real browser: real clicks, duplicate-submit checks, visible updates and network request counts.',
      'skillDesc:deep-ptc-frontend-design': 'Build frontend pages with reliable interaction states: React 19 rules, narrow screens, focus, async errors and session switching, with a runnable example.',
      'skillDesc:deep-ptc-ui-visual-design': 'Interface visual design: reuse the existing system, define colour, type, spacing and light/dark variables, express states clearly, keep layouts steady and avoid template looks, with a runnable example.',
      'skillDesc:deep-ptc-primary-source-research': 'Check claims, numbers, versions and citations against primary sources, with a web passage locator.',
      'skillDesc:deep-ptc-office-delivery': 'Deliver editable Office files with cross-file reconciliation, with a CSV to Excel and Word report generator.',
      'skillDesc:deep-ptc-scientific-figures': 'Turn experimental data into scientific figures, statistics tables and result cards, with units, error bars and missing values.',
      'skillDesc:deep-ptc-windows-wsl': 'Windows and WSL: path mapping and non-ASCII paths, interop, PowerShell 5.1 pitfalls, encodings and line endings, localhost, file locks.',
      'skillDesc:deep-ptc-dsh-plugin-dev': 'DSH plugin development: prompt section vs snapshot cache cost, SDK schema subset, projections, slot timing, history replacement, testing a build.',
      'skillDesc:deep-ptc-virtual-dsh-testing': 'Test plugin, preset, skill or configuration changes in a virtual DSH: start with a package, check it loaded, verify in the browser or with you, iterate, report and clean up.',
      'skillDesc:deep-ptc-tool-evaluation': 'Evaluate whether a model picks the right tool, fills its arguments and finishes the task: fixed cases, checkable results, version comparison.',
      skillShowAll: 'Show all {count}', skillShowLess: 'Show less',
      cardLabel: 'Conversation cards', cardStopDefault: 'Stop', cardDismiss: 'Dismiss',
      virtualTitle: 'Virtual DSH', virtualStart: 'Start virtual DSH', virtualOpen: 'Open in sidebar', virtualStop: 'Stop',
      virtualHint: 'A fresh DSH with the same host version, plugins, skills and settings as this one, without sessions, workspaces or memory. Use it in the right sidebar; it is cleaned up when stopped.',
      creativeSwitch: 'Deep creative mode', creativeHint: 'Applies to this conversation only; the switch takes effect at once. Test plugins in a separate DSH instance.',
      cardLiveLabel: 'Cards waiting for you', cardLiveNote: 'The model is waiting for your answer and keeps working on what does not depend on it; your answer reaches it at once.',
      cardStopping: 'Working…', cardStopped: 'Done', cardFailed: 'Failed', cardDismissed: 'Dismissed', cardUnanswered: 'Not answered',
      delegatedAssignment: 'Assignment from the parent agent', delegatedDirect: 'You are talking to the subagent directly. Your words take effect at once and are passed on to the parent agent.',
      noticeSound: 'Card sound', noticeSoundHint: 'Rings once when a card waits for your answer, choice or confirmation.',
      noticeDone: 'Task end sound', noticeDoneHint: 'Rings once when a Evolve PTC turn ends, not when you stop it yourself.',
      sleepSection: 'Deep sleep mode',
      sleepHintOff: 'For long-running work, or when you would rather not gate every detail: the model asks every open question once, and after you confirm the settings it runs on its own until the objective is complete.',
      sleepFailed: 'Could not switch', questionBatch: 'Card {index}/{total}',
      sleepSwitch: 'Deep sleep mode', sleepSwitchHint: 'The side-panel switch and the deep_sleep tool; when off, neither exists.',
      soundSection: 'Sounds',
      soundVolume: 'Volume', soundVolumeHint: 'Moving it plays the current card sound at the new volume; the value is saved when you stop.',
      soundCardSource: 'Card sound', soundDoneSource: 'Task end sound', soundDefault: 'Default (built in)', soundPreview: 'Preview',
      soundLibrary: 'Saved sounds', soundEmpty: 'No custom sound yet.', soundUnavailable: 'This host cannot store or preview sounds.',
      soundUpload: 'Upload audio', soundUploadHint: 'mp3 / wav / m4a, one file up to {max} MB.',
      soundUploading: 'Uploading: {name} · {progress}%',
      soundTrim: 'Choose a clip', soundTrimHint: 'Drag the two handles to set start and end; at most {max} seconds.',
      soundStart: 'Start', soundEnd: 'End', soundLength: 'This clip is {length} seconds', soundName: 'Name',
      soundPlaySelection: 'Preview clip', soundSave: 'Save as a sound', soundCancel: 'Cancel',
      soundDelete: 'Delete', soundConfirmDelete: 'Confirm delete', soundSaved: 'Saved.',
      soundFormat: 'Unsupported audio format (mp3 / wav / m4a).', soundTooBig: 'The file is over the size limit.', soundFailed: 'That did not work. Try again.',
      noticePopup: 'Notice at the bottom right', noticePopupHint: 'The card also appears at the bottom right of the screen: answer it there, or go back to DSH.',
      noticePopup_always: 'Always', noticePopup_away: 'DSH in background', noticePopup_off: 'Never',
      mobileSwitch: 'Show cards in DSH Go', mobileSwitchHint: 'Cards that wait for you also appear as DSH Go native questions, and display cards as native tool cards. Answer on either side.',
      briefTitle: 'Task brief', briefGoal: 'Goals', briefConstraint: 'Constraints', briefAcceptance: 'Acceptance', briefContext: 'Context', briefQuestion: 'Open questions',
      briefBasisUser: 'Your words', briefBasisInferred: 'Inferred', briefBasisConfirmed: 'Confirmed', briefDone: 'Done',
      briefConfirmOne: 'Confirm', briefEdit: 'Edit', briefRemove: 'Remove', briefMarkDone: 'Done', briefReopen: 'Reopen', briefSave: 'Save',
      briefAdd: '+ Add an item', briefAddPlaceholder: 'A goal, constraint or acceptance criterion', briefSection: 'Section', briefFrom: 'From message {ref}',
      briefMessage: 'Message in turn {turn}', briefCovered: '{covered}/{total} clauses filed', briefUnfiled: 'Unfiled text',
      briefCondensed: 'Out of context', briefCondensedHint: "In the model's context this message is replaced by a stub pointing to the brief; the original stays in the chat and the log, and the model can read it back.",
      briefCondensing: 'Leaves context next step', briefRestoring: 'Restored next step', briefRestore: 'Restore original',
      briefCount: '{count} items', briefInferredCount: '{count} inferred to check', briefUnfiledCount: '{count} unfiled', briefCondensedCount: '{count} messages condensed',
      briefRethink: 'Revisit interpretation', briefFeedback: 'Add a correction or ask for alternative interpretations.', briefAskOptions: 'Request clarification', briefReturned: 'Returned for clarification', briefContentQuestion: 'Include “{text}” in this task?', projectContentQuestion: 'How should “{title}” be set for this project?', versionPreview: 'Preview {label}', reviewSet: 'Yes, use this', reviewSkip: 'Do not set this card', reviewOther: 'Other: write my suggestion', questionOtherHint: 'Write your answer; the model treats it as your decision', cardOtherHint: 'Write your answer', reviewRewriteHint: 'Describe the change. The model will redraft and ask again.', briefSetQuestion: 'Set this task item?', projectSetQuestion: 'Set this project card?', briefClarify: 'Task brief · Clarification', projectClarify: 'Project card · Clarification', reviewOwnAnswer: 'Describe another interpretation', reviewUseOptions: 'Back to options', projectMsgRethink: 'Revise {title} using my feedback and ask me to approve the new draft. {feedback}', amendProposal: 'Edit proposal', projectApproveEdits: 'Approve edited proposal', briefManage: 'Manage current brief', briefPending: 'Awaiting review', briefArchived: 'Archived', briefConfirmAll: 'Confirm all', briefCondense: 'Confirm and condense',
      briefCondenseNote: "Confirmed. Before the model's next request these messages are replaced by stubs; the chat keeps your words.",
      briefCondenseHint: "Once it is right, condense: your messages leave the model's context without being deleted, and unfiled text is kept verbatim.",
      briefFootHint: 'The model works from this card and checks each acceptance item before it finishes.',
      briefMore: 'More actions', briefInProgress: 'In progress', briefUnanswered: 'Not answered', briefPendingCount: '{count} to review', briefAcceptanceProgress: 'Acceptance {done}/{total}',
      briefSourcesSummary: 'Sources · {count} messages', briefReadyToArchive: 'Every acceptance item is done. Archive the task once you have checked it.', briefDrop: 'Give up task', briefDropConfirm: 'Confirm give up',
      briefComplete: 'Complete and archive', briefDecidedConfirmed: 'Confirmed', briefDecidedDeclined: 'Left out', briefDecidedReturned: 'Returned', briefRedraftingChip: 'Redrafting',
      briefYourNote: 'Your note: {text}', briefRedraftedFrom: 'Redrafted from your note: {text}', briefSetThis: 'Set as written', briefSkipThis: 'Leave it out',
      briefRemaining: '{count} more after this', briefLastItem: 'This is the last item', briefConfirmRest: 'Set all the rest as written',
      briefRoundTitle: 'Check the {count} items I filed', briefRoundSub: 'Filed from your message. Decide each one; the next appears here.', briefRoundSummary: '{confirmed} confirmed · {declined} left out',
      briefReviewProgress: 'Reviewing {at}/{total}', briefExpand: 'Expand', briefCollapse: 'Collapse', briefRedrafting: 'The model is rewriting {id} from your note; it will be asked here again.',
      briefChangeRevoke: 'Revoke task', briefChangeReplace: 'Replace task', briefChangeQuestion: 'Apply these changes to the task brief?',
      briefChangePending: 'Awaiting confirmation', briefChangeApplied: 'Applied', briefChangeDeclined: 'Cancelled', briefChangeUnanswered: 'Not answered',
      briefChangeConfirmRevoke: 'Revoke these', briefChangeConfirmReplace: 'Replace these', briefChangeCancel: 'Cancel',
      briefChangeDependentNote: 'Items that only served this task are listed with it; they are ticked, and clearing a tick keeps one.',
      briefChangeBecause: 'Because: {text}', briefChangeNewItem: 'New', briefChangeDependentToggle: 'Change this item with the task',
      briefChangeRowRemoved: 'Revoked', briefChangeRowReplaced: 'Replaced', briefChangeRowKept: 'Kept', briefChangeRowAdded: 'Added',
      briefChangeKeptNote: 'You kept {ids}; they stay in the brief.', briefChangeDegraded: 'A task change waits for your confirmation; refresh the card.',
      briefChangeRowUnchanged: 'Unchanged', briefChangeAppliedNote: 'The task brief follows your choices.', briefChangeDeclinedNote: 'Nothing changed; the brief is as it was.', briefChangeUnansweredNote: 'You wrote in the chat instead; this change card did not apply. The model will propose again from your message.', briefReviewUnansweredNote: 'You wrote in the chat instead; this review card can no longer be used. The model will ask again from your message.',
      briefStateDone: 'Done', briefStateDropped: 'Given up', briefReceiptStub: 'Task · {title} · {state}', briefRecordedAs: 'Recorded in Project cards · Completed tasks {id} · {date}',
      briefRecordedDropped: 'Recorded in Project cards · {id} (given up) · {date}', briefArchivedHere: 'Archived · {date}', briefArchivedItems: 'The {count} items at archive time',
      briefClearedNote: 'The brief is empty; the next task starts here.', briefOpenProject: 'Open in Project cards', briefSnapshotStub: 'Task brief v{rev} · {count} items · folded', briefDegradedNote: 'This card cannot read the conversation state (the projection stopped updating). It is still here; refresh to answer it.', briefDegradedRefresh: 'Refresh card', briefDegradedFailed: 'Refresh failed; try again.',
      briefThisConversation: 'this conversation', briefNoTask: 'No task in progress in this conversation.',
      projectPastTasks: 'Past tasks', projectWholeWorkspace: 'whole workspace', projectNoPastTasks: 'No task has been archived in this workspace yet. Finished or abandoned tasks are recorded here.',
      projectKindTasks: 'Record · archived automatically', projectCompletedTasks: 'Completed tasks', projectTaskCount: '{count} tasks', projectSettledStub: 'Project cards · {title} · {outcome}',
      briefSources: 'Source messages',
      briefSwitch: 'Task brief', briefSwitchHint: "The model files the goals, constraints and acceptance criteria in your messages into a Task brief card, quoting your words and marking what it inferred. Once checked, your messages can leave the model's context; they are never deleted.",
      cardLast: 'Last: {action}', cardNeeds: 'Fill in first: {names}', cardReplyFailed: 'Could not send the choice to the model; tell it in the conversation instead.',
      settingsTabs: 'Settings modules', settingsTabBasic: 'Basic', settingsTabSkills: 'Skills', settingsTabCards: 'Cards',
      autoKeepSkills: 'Automatically keep all loaded skills',
      autoKeepSkillsHint: 'Skip the skill selection card starting with the next context compaction. Task cards still require your confirmation.',
      modesSection: 'Modes',
      cardsSection: "Cards",
      skillsSection: "Skills",
      skillsHint: "Every skill from this plugin and from DSH. Turning off \"model visible\" removes it from the model's skill catalog and the skill tool refuses to load it; instructions already in context are not deleted.",
      skillsFilter: "Filter by name or description",
      skillsLoading: "Reading skills…",
      skillsFailed: "Could not read or save. Try again in a moment.",
      skillsEmpty: "No skills to list yet. Open a Evolve PTC conversation once and come back.",
      skillsNoMatch: "No skill matches the filter.",
      skillsOriginBuiltin: "Showing the plugin's built-in list; opening a Evolve PTC conversation adds the DSH-installed skills.",
      skillsUserOnly: "user only",
      skillsHiddenNote: "Changes apply at once: the model receives the updated catalog before its next request.",
      skillSourcePlugin: "plugin",
      skillSourceBundled: "DSH",
      skillSourceProject: "project",
      skillSourceUser: "user",
      skillSourceOther: "other",
      cardsSwitch: "Conversation cards",
      cardsSwitchHint: "The model can leave cards with figures, charts, options and buttons at the end of the conversation. When off, the model no longer sees the card tool and existing cards are hidden.",
      projectSwitch: "Project cards",
      projectSwitchHint: "Each workspace has its own project cards, applied to its Evolve PTC conversations.",
      projectTab: "Project cards",
      projectIntro: "Rules and records stay with this workspace across directory and model changes. Export Markdown for backup or sharing.",
      projectNoFile: "No cards for this workspace yet",
      projectLegacyExport: 'Export legacy cards from this folder',
      projectTransfer: 'Import, export and restore', projectExport: 'Export Markdown', projectImport: 'Choose Markdown file',
      projectMerge: 'Merge', projectReplace: 'Replace and back up', projectRestore: 'Restore previous import backup', projectSkip: 'Start empty',
      projectUnbound: 'This conversation has no workspace. Select one in DSH and refresh, or attach it here.',
      projectBind: 'Attach workspace', projectMigrate: 'Review legacy sources. Select several to merge, or close this page to decide later. Original files stay intact.',
      projectMigrated: 'Legacy cards copied. Changes now stay with this workspace.',
      projectOldScope: 'Previously linked workspaces are no longer read automatically. Import any rules you still need.',
      projectIncoming: 'Incoming', projectWas: 'Current content', projectRemoved: 'Removed on replace', projectPendingCount: '{count} pending proposals',
      projectConfirmRestore: 'Confirm restore', projectConfirmEmpty: 'Confirm empty workspace', projectCancelTransfer: 'Cancel',
      projectRefresh: "Refresh",
      projectNewCard: "New setting card",
      projectWarnings: "{count} lines are outside the card format and will be preserved.",
      projectDraftConflict: "The file changed. Review the latest version before merging your draft.",
      projectLatestVersion: "Current saved version", projectDraftRebase: "Merge draft into latest", projectDraftMakeNew: "Keep as a new-card draft",
      projectProposals: "Changes waiting for your approval",
      projectProposalChange: "Change “{title}”",
      projectProposalNew: "New “{title}”",
      projectApprove: "Approve",
      projectReject: "Reject",
      projectProposalApproved: "Approved",
      projectProposalUnanswered: "Not answered",
      projectProposalRejected: "Rejected",
      projectEmptyTitle: "No project cards yet",
      projectEmptyHint: "Let the model ask you a few questions (stack, conventions, constraints, how you work) and turn the answers into cards for you to approve, or create one yourself.",
      projectBootstrap: "Set up with the model",
      projectEndGuide: "End setup", projectDefer: "Defer setup", projectSetup_deferred: "Project setup deferred; restart when ready", projectSetup_pending: "Drafts await review", projectSetup_guiding: "Project setup started", projectChatSource: "Chat", projectProposalStale: "The card changed. Review a merged proposal, or request a new one if the original was deleted.", projectReviewMerge: "Merge and review",
      projectGuide: "Project card assistant", projectYou: "You", projectAnswer: "Reply to the assistant", projectGuideWorking: "Assistant working…", projectGuideStart: "Help me set up this project's settings here in the panel.",
      projectKindSetting: "Project setting",
      projectKindFeatures: "Implemented features · kept by the model",
      projectKindRequirements: "User requirements · kept by the model",
      projectStatusActive: "Active",
      projectStatusDone: "Done",
      projectStatusSuperseded: "Superseded by {by}",
      projectNoItems: "No entries yet.",
      projectQuestion: "Question",
      projectQuestionPlaceholder: "What is wrong?",
      groupSteer: "Steer",
      projectSend: "Send",
      projectCancel: "Cancel",
      projectTitlePlaceholder: "Card title, e.g. Code style",
      projectNew: "new",
      projectItemPlaceholder: "One rule or requirement",
      projectRemoveItem: "Remove",
      projectAddItem: "+ Add an entry",
      projectPolish: "Let the model polish it first",
      projectDelete: "Delete card",
      projectSendPolish: "Send for polishing",
      projectSubmit: "Submit",
      projectHistory: "History",
      projectEdit: "Edit",
      projectNoHistory: "No earlier versions.",
      projectClose: "Close",
      projectRollback: "Roll back to v{rev}",
      projectUnavailable: "This DSH version does not provide session data to this view.",
      projectMsgSubmit: "I updated the project card “{title}” ({change}). Continue with the latest version; the old one no longer applies.",
      projectMsgCreate: "I created the project card “{title}” ({change}). Follow it from now on.",
      projectMsgDelete: "I deleted the project card “{title}”; its settings no longer apply.",
      projectMsgRollback: "I rolled the project card “{title}” back to v{rev} (now {change}). Continue with that version.",
      projectMsgApprove: "I approved proposal {id}; the project card “{title}” is updated ({change}).",
      projectMsgReject: "I rejected proposal {id} (project card “{title}”); that proposal is not adopted. The card stays as its current version in the Project cards view.",
      projectMsgQuestion: "I question {id} in the project card “{title}” (“{text}”): {question}. Please check it and update it with project_cards if needed.",
      projectMsgPolish: "Please polish my edit of the project card “{title}” ({id}): keep the meaning, make each entry a precise, actionable rule, and add nothing I did not ask for; then propose it to me with project_cards propose, with card set to \"{id}\" (change this card, do not create a new one). Send only the changes: reworded entries keep their id (such as R1), new entries have none, ids to delete go in remove; entries you leave out stay as they are. Draft: Keep category {category} and pass baseVersion={version} exactly.\n{items}{removed}",
      projectMsgPolishNew: "Please polish the new project card “{title}”: keep the meaning, make each entry a precise, actionable rule, and add nothing I did not ask for; then propose it to me with project_cards propose. Draft: Keep category {category} and pass baseVersion={version} exactly.\n{items}",
      projectMsgBootstrap: "Please set up project cards for this project: first ask me a few key questions with interactive cards (stack, code conventions, constraints, how I like to work), and use AGENTS.md and README if present; then propose the cards to me with project_cards propose.",
      projectCategory: "Category",
      projectRecords: "Records kept by the model",
      projectRemoved: "\nDelete: {ids}",
      projectCat_stack: "Stack and environment",
      projectCat_conventions: "Code conventions",
      projectCat_constraints: "Constraints",
      projectCat_workflow: "Workflow",
      projectCat_product: "Product",
      projectCat_other: "Other",
      panelMove: "Move “{name}”",
      panelMoveHint: "Drag to reorder, or focus and press ↑ ↓",
      cardArchived: "Archived",
      cardSuperseded: "Updated",
      cardClosedStub: "Closed · {title}",
      cardChose: "Chose: {action}",
      questionKicker: "Your decision",
      questionWaiting: "Waiting for you",
      questionAnswered: "Answered · sent to the model", questionRecorded: "Recorded",
      questionUnanswered: "Not answered",
      questionOptional: "optional",
      questionSubmit: "Submit answers",
      questionRemaining: "{count} left to answer",
      questionReady: "The model receives your answers at once, even mid-task.",
      questionSkipped: "(no answer)",
      questionReplyHead: "[Answers · {title}]",
      projectPolishNow: "Polish",
      polishBy: "Polished by",
      polishBySubagent: "Subagent",
      polishByChat: "This chat",
      polishBySubagentHint: "Polish on its own, without interrupting the conversation",
      polishByChatHint: "Ask the model in this conversation, which knows what was discussed",
      polishWorkingSubagent: "A subagent is polishing…",
      polishWorkingChat: "Sent to this conversation; the model picks it up at its next step…",
      polishFailed: "Polishing did not finish.",
      polishReview: "Suggested wording",
      polishChanges: "{count} changes",
      polishNoChange: "Nothing to change",
      polishTake: "Take",
      polishTakeDelete: "Delete",
      polishKeep: "Keep mine",
      polishTakeAll: "Take all",
      polishApply: "Apply to draft",
      polishDiscard: "Discard",
      projectPanelNone: "No project cards in this workspace yet.",
      projectPanelCount: "{count} setting cards · {records} model records",
      projectPanelPending: "{count} waiting for approval",
      projectPanelEdit: "Edit project cards",
      projectPanelEditHint: "Open the Project cards view without involving the model",
      projectPanelGuideFirst: "Set up with the model",
      projectPanelGuideMore: "Refine with the model",
      projectPanelGuideHint: "The model asks you questions in the main conversation to set up or refine the cards; it receives this at once, even mid-task",
      projectPanelGuideSent: "Sent to the main conversation; the model guides you there.",
      projectPanelNoTab: "The Project cards view is not available; open this conversation first.",
      castTitle: "Computer Use preview",
      sessionExecution: 'Session', taskCancelBtn: 'Cancel task', taskCancelConfirm: 'Confirm cancellation', taskRetain: 'Keep task',
      taskCancelled: 'Cancelled', taskRetained: 'Kept', taskCancelHint: 'Ends future work and keeps history. Existing changes remain. Stop running jobs separately.',
      panelFeatureOff: "Off in settings",
      featureSkillRequired: 'Locked by {feature}',
      featureSkillOff: 'Off with {feature}',
      'skillDesc:deep-ptc-question-cards': 'Choice and text answers, including reissues after chat.',
      'skillDesc:deep-ptc-task-cards': 'Scope, confirm, revise, verify, pause and cancel tasks.',
      'skillDesc:deep-ptc-sleep': 'Unattended authorization, budgets and stop conditions.',
      'skillDesc:deep-ptc-group': 'Team cards, delegation, handoffs and verification.',
      'skillDesc:deep-ptc-clean-code': 'Readable design, refactoring and reviews. Trace root causes, clarify state ownership and eliminate duplicate rules.',
      'skillDesc:deep-ptc-code-video-3d': 'Code-driven video, animation and 3D modeling. Plan forms, composition, materials, light, camera motion, timing and render checks.',
      exploreFilter: 'Filter table', exploreEmpty: 'No matching rows', explorePosition: 'Select scenario', exploreSummary: 'Selected data',
      sleepNeedsConfirmation: "Press Start on the sleep card to begin unattended work.",
      sleepLocked: "Deep sleep stays on until completion. To turn it off sooner, select Cancel task in the task bar and confirm.",
      sleepRestore: "An unfinished sleep task remains. Turn deep sleep back on to use the card, or cancel the task in the task bar.",
      castFloat: "Float preview",
      castDock: "Dock preview",
      projectMsgGuideFirst: "Please guide me through setting up project cards here: read the current state with project_cards read and the workspace AGENTS.md / README, then follow the current asking settings to ask me a few key questions together (stack, conventions, constraints, how I work). Propose the cards with project_cards propose; I approve them in the Project cards view.",
      projectMsgGuideMore: "Please guide me through refining the existing project cards here: check with project_cards read what is missing, vague or outdated, then follow the current asking settings to ask me what to add. Propose the changes with project_cards propose; I approve them in the Project cards view.",
      panelLocation: "Panel location",
      locationBeside: "Beside conversation",
      locationSidebar: "Sidebar",
      locationHint: "Sidebar puts the whole Evolve PTC panel in a right-sidebar tab that the capsule opens; Beside conversation keeps it next to the chat.",
      locationBetter: " dsh-better-sidebar is loaded: the panel opens as one of its pages and can also go in its bottom workbench.",
      cardTotal: 'Total', cardStep_done: 'Done', cardStep_active: 'In progress', cardStep_todo: 'To do', cardStep_failed: 'Failed',
      agentsTitle: 'Subagents', agentsCount: '{count} total',
      agentRunning: 'Running', agentCompleted: 'Done', agentIdle: 'Idle', agentExternal: 'External',
      agentOpen: 'Open this subagent in the right sidebar',
      sideTitle: 'Collaboration and cards', toolsSection: 'Tool state', envAuto: 'Auto', envForNew: 'for new sessions', envThisSession: 'This session keeps the environment it was created with.',
      envAutoNow: 'Automatic picks {env}. This session keeps the environment it was created with.', envSaved: 'Saved. New sessions use {env}.',
      envFailed: 'Could not save. Check the distribution name, or whether settings changed elsewhere.', envDefaultDistribution: 'Default distribution',
      durationSeconds: '{s}s', durationMinutes: '{m}m {s}s', durationHours: '{h}h {m}m',
      sideGuide: 'Environment, subagents, background jobs, output files and SSH', sideOtherMode: 'This conversation is not in Evolve PTC mode. The environment here applies to new Evolve PTC sessions.',
      capsuleOpen: 'Expand or collapse the side panel', panelClose: 'Collapse the side panel',
      panelMoved: 'The Evolve PTC panel is beside the conversation. Use the capsule below the composer to expand it.',
      panelMovedToolbar: 'The Evolve PTC panel is beside the conversation. Use the capsule in the composer toolbar to expand it.',
      panelMovedHidden: 'The capsule is hidden. Open the Evolve PTC panel with the button below, or show the capsule again in Settings → Evolve PTC → Appearance.',
      panelOpen: 'Open the Evolve PTC panel', panelResize: 'Drag to resize the side panel; double-click to reset',
      capsulePlacement: 'Capsule position', placementAuto: 'Auto', placementDock: 'Below composer', placementToolbar: 'Toolbar', placementHidden: 'Hidden',
      placementHint: 'Auto puts the capsule in the toolbar when a compact composer such as dsh-claude-style is present, and below the composer otherwise. When hidden, open the panel from the Evolve PTC tab in the right sidebar.',
      placementAutoNow: 'Auto currently uses: {place}.',
      outputsTitle: 'Output files', outputsEmpty: 'No output files in this conversation.', outputsMore: '{count} more files',
      outputPresented: 'Delivered', outputTurn: 'Turn {turn}',
      outputOpenFailed: 'Could not open the file. Check that it still exists and the host file preview is available.',
      sshTitle: 'SSH connections', sshHint: 'non-interactive', sshNoClient: 'OpenSSH client not found', sshConfigured: 'Configured',
      sshUsed: 'Turn {turn} · {count}×', sshFailed: 'Failed in turn {turn}', sshEmpty: 'No host aliases in ~/.ssh/config and no remote host reached in this conversation.',
      sshCopy: 'Copy SSH check command', sshGoCopy: 'Copy DSH Go connection details', sshCopied: 'Copied', sshCopyFailed: 'Could not copy. Check clipboard permissions.',
      sshGoDetails: 'DSH Go SSH connection\nHost: {host}\nPort: {port}\nUser: {user}\nLocal SSH alias: {alias}\n\nChoose SSH and configure authentication in DSH Go. Use managed dsh web on a Linux/macOS remote host, or attach-only with an existing service on a Windows host. Read the actual service port from its launch result. Bind the service to 127.0.0.1 and enter authorization in the client. The phone must be able to reach this host address.',
      sshUserNeeded: 'Enter the remote user in the client',
      appearance: 'Appearance', visualEffectsAuto: '{name} is installed, so effects start off. Turning them on keeps your choice.',
      diagTitle: 'Diagnostics', diagHint: 'Copy and attach to an issue to help investigate interface problems.', diagCopy: 'Copy diagnostics', diagCopied: 'Copied',
      shellStore: 'PowerShell 7 (Microsoft Store)', presetSafeReason: 'Safe mode: {reason}',
    });
    // 2.8.2: the feature tree, the task cards, the waiting bar and the task panel.
    Object.assign(dictionaries.zh, {
      featureBlocked: '需先打开「{parent}」才会生效；你的选择会保留。',
      questionSwitch: '提问卡', questionSwitchHint: '模型用提问卡向你提问，替代宿主的提问框。关闭后模型改用宿主的提问框。',
      taskSwitch: '任务系统', taskSwitchHint: '模型先用任务卡问清目标、细节和要求，你确认后才动手，并按验收条目逐条交工。开启时取代 DSH 的 goal；关闭后恢复 goal。',
      sleepSwitch: '深度睡眠模式', sleepSwitchHint: '任务卡确认后，可在侧边栏打开深度睡眠：再确认一次后模型无人值守地做到验收完成。关闭后侧边栏不出现这个开关。',
      sleepHintOff: '适合长程任务：任务卡确认后，模型发一张深度睡眠确认卡，你点开始后它在约定范围内自行决定细节，一直做到验收完成。',
      proposalSwitch: '项目卡提案', proposalSwitchHint: '模型可以在对话里提议修改项目规则卡，由你批准或拒绝。关闭后模型只能用文字建议。',
      noticeAnswerSwitch: '在桌面通知里作答', noticeAnswerSwitchHint: '等你处理的卡片出现在桌面通知时，可以直接在通知里回答。关闭后通知只提醒，不能作答。',
      creativeModeSwitch: '深度创造模式', creativeModeSwitchHint: '在侧边栏为单个对话打开插件开发能力。关闭后侧边栏不出现这个开关。',
      virtualSwitch: '虚拟 DSH', virtualSwitchHint: '深度创造模式下，模型可以在隔离的虚拟 DSH 里安装并测试插件，不影响你正在用的 DSH。',
      soundsSwitch: '提示音', soundsSwitchHint: '总开关：关闭后卡片提示音和完成提示音都不响。',
      taskTitle: '任务卡', taskThisConversation: '本对话', taskVersion: '任务卡 v{v}', taskDraft: '草稿（待确认）',
      taskNone: '本对话还没有任务卡。', taskChecks: '{done}/{total} 项已验收', taskHistory: '历史版本（{count}）', taskItemCount: '{count} 条',
      taskStatus_pending: '待确认', taskStatus_confirmed: '已确认', taskStatus_wasConfirmed: '待重新确认', taskStatus_done: '已完成', taskStatus_dropped: '已取消',
      taskVia_new: '确认', taskVia_reconfirm: '重新确认', taskVia_keep: '沿用', taskVia_adjust: '调整', taskVia_assign: '主代理分派',
      taskLegacyBrief: '旧版任务书（只读）', taskLegacyInline: '旧版任务书（只读，在「特点卡片」里查看）',
      taskSection_goal: '目标', taskSection_constraint: '要求与约束', taskSection_acceptance: '验收', taskSection_context: '背景',
      taskSection_step: '执行步骤', taskSection_deliverable: '交付物', taskPreview: '预览', taskPreviewHint: '可在任务范围内微调，不计入验收。',
      taskGroup_goal: '目标', taskGroup_detail: '细节', taskGroup_requirement: '要求',
      taskAskKicker: '任务提问', taskConfirmKicker: '请确认任务卡', taskReconfirmKicker: '请重新确认任务卡', taskKeepKicker: '沿用当前任务卡？',
      taskAdjustKicker: '任务调整', taskBlockedKicker: '模型做不到，请求调整',
      taskQuote: '原话：「{quote}」', taskEvidence: '证据：{evidence}', taskInferred: '推断',
      taskItemNote: '这一条要怎么改（可留空）', taskItemNoteFor: '{id} 的修改意见',
      taskConfirm: '确认任务卡', taskKeep: '沿用', taskRevise: '需要修改', taskBack: '返回', taskSendRevision: '发送修改意见',
      taskReviseNote: '整体还要改什么（可留空）', taskReviseHint: '写下要改的地方，模型会改好后再请你确认。',
      taskConfirmHint: '确认后模型才会开始动手，并按验收条目交工。', taskKeepHint: '你刚才的消息没有改变任务的话，沿用即可。',
      taskConfirmed: '已确认', taskRevising: '已请求修改',
      taskHostRefused: '无法接受任务，请修改',
      taskHostWarning: '警告：我不能关闭或重启承载本次对话的 DSH 宿主，否则任务会中断。请调整任务范围，例如让我准备好更新，由你手动重启。',
      taskOp_add: '新增', taskOp_edit: '修改', taskOp_remove: '删除', taskOp_drop: '取消任务', taskDropText: '结束当前任务，归档为已取消。',
      taskAdjustNote: '补充说明（可留空）', taskAdjustHint: '取消勾选的行不会生效。',
      taskApply: '应用', taskApplySelected: '应用所选', taskReject: '拒绝', taskApplied: '已应用', taskRejected: '已拒绝',
      sleepConfirmKicker: '开始深度睡眠？', sleepRounds: '轮次上限', sleepQuota: '虚拟 DSH 次数', sleepQuotaChosen: '虚拟 DSH 可用 {count} 次',
      sleepRulesText: '运行中未说明的技术细节由模型自行决定，任务卡上约定的内容必须遵守。你随时发消息即可打断，本次运行随之结束。',
      sleepConfirmHint: '开始后模型无人值守，做到验收完成或达到轮次上限。', sleepStart: '开始深度睡眠', sleepStarted: '已开始', sleepRunning: '深度睡眠中',
      waitTitle: '等你处理的卡片', waitCount: '{count} 张卡片在等你', waitHint: '直接发消息会把待答卡标为未回复。请在新卡上确认。',
      waitAnswer: '回答', waitCollapse: '收起',
      waitKind_card: '卡片', waitKind_question: '提问', waitKind_taskAsk: '任务提问', waitKind_taskConfirm: '任务确认', waitKind_taskAdjust: '任务调整', waitKind_sleep: '深度睡眠', waitKind_parent: '问主代理',
      deepGroupSwitch: 'Deep Group 模型协作', deepGroupSwitchHint: '在官方输入框选择本机 CLI 模型。右侧 Deep Group 管理本会话的子代理、工作项和交付审核。',
      nativeText: '允许 CLI 处理纯文本辅助任务', nativeTextHint: '仅限可隔离工具的 Codex 和 Claude Code。开启后，DSH 的标题、翻译、时间线配置或回退到主模型时可能向 CLI 发送文本并消耗额度。自动审查和摘要请单独选择 DSH 模型。',
      mcClose: "关闭",
      mcPast: "已处理的工作项 · {count}",
      mcExpired: '工作区已变更，请重新选择允许的模型。',
      mcBackground: '仅支持文字。长会话请预先在 DSH 为摘要和自动审查配置独立模型。',
      mcOpen: "管理本次对话的子代理与委派权限",
      mcDelegation: "子代理与协作",
      mcPending: "{count} 项待处理",
      mcCount: "已选 {count} 个",
      mcOff: "关闭委派",
      mcChoose: "选择模型",
      mcInherit: "恢复 DSH 默认",
      mcDepends: "等待验收",
      mcChecks: "验收条件与证据",
      mcReview: "填写核对依据或返工要求",
      mcAccept: "验收通过",
      mcChanges: "退回修改",
      mcView: "查看子会话",
      mcStop: "停止",
      mcCheckStop: "核对中断状态",
      mcCancelConfirm: "确认取消工作项",
      mcCancel: "取消工作项",
      mcMain: "当前主模型",
      mcSwitchHint: "在对话输入框切换主模型。",
      mcAllowed: "本会话允许的子代理模型",
      mcConsult: "只读咨询",
      mcExecute: "按确认任务执行",
      mcDefaultHint: "当前使用 DSH 默认设置。直接勾选下方模型即可授权本会话，不影响其他会话。",
      mcOnly: "仅允许已选模型，主代理会按任务挑选。清空后停止委派。",
      mcDisabled: "委派已关闭。勾选模型重新允许。",
      mcGlobal: "未找到可用模型，请检查 DSH 渠道和本机 CLI，点击刷新重试。",
      mcGlobalShort: "渠道不可用",
      mcNoConsult: "不支持只读，需选「按确认任务执行」",
      mcLimit: "最大并发",
      mcSearch: "搜索模型或提供方",
      mcFinish: "取消勾选时让本次运行结束",
      mcWork: "工作项",
      mcStopAll: "停止全部委派",
      mcMore: "连接与高级协作",
      mcUnknown: "上次中断的执行结果待核对。请检查变更后再重置，任务不会自动重发。",
      mcReset: "重置本会话的 CLI 连接",
      mcConfirmReset: "确认断开原生线程，保留 DSH 记录",
      mcScope: "控制台管理 DSH 托管的委派。外部独立进程和 CLI 内部的执行仍受其自身策略控制。",
      mcHistory: "旧版历史",
      mcLegacyOff: "收起旧版入口",
      mcLegacyOn: "使用旧版团队入口",
      mcFailed: "模型列表不可用，请检查 CLI 配置或刷新。",
      mc_running: "运行中",
      mc_starting: "启动中",
      mc_stopping: "停止中",
      mc_unknown: "待核对",
      mc_outdated: "需重新分配",
      mc_stopped: "已中断",
      mc_unclaimed: "待启动",
      mc_active: "进行中",
      mc_delivered: "待验收",
      mc_blocked: "受阻",
      mc_changes_requested: "待返工",
      mc_accepted: "已通过",
      mc_cancelled: "已取消",
      groupTitle: 'Deep Group', groupSubtitle: '旧版团队入口 · 共享状态与卡片',
      groupTriggerHint: '展开 Deep Group，唤醒本地 Codex、Claude Code、Antigravity、OpenCode 或查看跨智能体卡片',
      groupLocalClis: '本地 CLI 成员', groupInstalled: '已安装', groupNotFound: '未检测到', groupAppOnly: '仅检测到桌面端（需安装 agy CLI）',
      groupOpenCodeAppOnly: '仅检测到桌面端，请安装 OpenCode CLI 或指定其路径',
      groupAwake: '已唤醒', groupWake: '唤醒', groupWaking: '唤醒中…', groupSleep: '休眠', groupOpenChat: '进入对话',
      groupRefreshing: '检测中…', groupAllMembers: '全体成员',
      groupTabCodex: 'Codex 对话', groupTabClaude: 'Claude 对话', groupTabAntigravity: 'Antigravity 对话', groupTabOpenCode: 'OpenCode 对话',
      groupPendingAuthTitle: '等你批准（{count}）', groupApprovalCommand: '请求在沙箱外运行命令', groupApprovalFile: '请求修改沙箱外的文件', groupApprovalPermissions: '请求额外权限', groupAuthRules: '本会话已授权自动派发', groupRevoke: '撤销',
      groupRecentCards: '跨智能体卡片动态', groupSeverity: '严重程度',
      groupKindReminder: '提醒卡片', groupKindBug: 'Bug 报告卡片', groupKindHandoff: '交接卡片', groupKindQuestion: '提问卡片', groupKindDelegation: '任务委派卡片', groupKindUiCard: 'Evolve PTC 卡片',
      groupStatusOpen: '进行中', groupStatusDelivered: '已送达', groupStatusAcked: '已确认', groupStatusPendingAuth: '待用户授权', groupStatusApproved: '已授权', groupStatusRejected: '已拒绝', groupStatusCompleted: '已完成', groupStatusCancelled: '已取消', groupStatusExpired: '已失效', groupKindApproval: '权限请求',
      groupApproveOnce: '仅批准本次', groupApproveSession: '本会话允许 {from} → {to} 自动派发', groupApproveSimilar: '本会话允许同类请求', groupReject: '拒绝',
      groupReplyCard: '回复卡片', groupReplyPlaceholder: '写下回复或处理结果…',
      groupMcpStarting: 'MCP 连接中', groupMcpSynced: 'MCP 已连接', groupMcpFailed: 'MCP 连接失败',
      groupMcpDenied: 'MCP 审批被拒', groupMcpCallFailed: 'MCP 调用失败',
      groupMcpReconnect: '下次发送消息时将重新连接。请先查看有无待确认的任务卡，避免重复提交。',
      groupMcpDeniedHint: '请检查 Codex 审批策略。任务确认前，负责人只能通过团队工具查询信息、提交任务卡。',
      groupMcpCallHint: '请查看团队进度和待确认卡片，核对负责人和任务版本后再试。',
      groupComposeCard: '发团队卡片', groupClear: '清空会话',
      groupCardTitlePlaceholder: '卡片标题（如：提醒 / Bug 简述 / 任务目标）', groupCardBodyPlaceholder: '详细说明、复现步骤或约束…',
      groupEmptyTitle: '直接与 {name} 对话', groupEmptyHint: '你的消息会直接发送给本地 CLI 的持久会话；它可读取 Evolve PTC 任务卡与项目卡、调用卡片功能，并以卡片和其他智能体协作。',
      groupInputPlaceholder: '直接向 {name} 发送消息（Enter 发送，Shift+Enter 换行）…',
      groupProbeFailed: '检测失败，请刷新重试', groupInvalidPath: '请检查 CLI 路径',
      groupCliPathsTitle: 'Deep Group CLI 路径', groupCliPathsHint: '填写可执行文件或安装目录的绝对路径。目录内会查找对应命令及 bin 子目录。优先使用 DEEP_GROUP_<ID>_PATH 环境变量，其次使用这里的设置，找不到时自动探测。保存后请在 Deep Group 刷新。',
      groupCliPathPlaceholder: '文件或目录，留空自动探测', groupCliPathsSave: '保存路径', groupCliPathsSaved: '已保存', groupCliPathsFailed: '保存失败',
      groupDetectedPath: '路径', groupDetectedSource: '来源',
      groupWorkspaceBadge: '同工作区：{name}',
      groupWorkspaceBoundHint: '已自动建立在主对话同工作区下：{path}',
      groupPermMenuTitle: '权限模式',
      groupPermTriggerAria: '选择权限模式，当前：{perm}',
      groupPermDefaultTag: '默认',
      groupPerm_build: 'Build · 执行',
      groupPermDesc_build: '使用 OpenCode 的 Build 模式，按本地权限配置调用工具和修改文件。',
      groupPerm_openCodePlan: 'Plan · 规划',
      groupPermDesc_openCodePlan: '使用 OpenCode 的 Plan 模式分析任务、制定计划。可用工具由本地配置决定。',
      groupPerm_autoReview: '自动审查',
      groupPermDesc_autoReview: '自动审查并放行安全操作，高风险或越界操作前拦截确认',
      groupPerm_workspaceWrite: '工作区内修改',
      groupPermDesc_workspaceWrite: '允许在主工作区内修改文件，越界或联网时弹出卡片询问',
      groupPerm_readOnly: '仅可查看',
      groupPermDesc_readOnly: '只读沙箱模式，写入或执行修改命令前需先授权',
      groupPermUnavailable: '没有符合当前限制的权限模式',
      groupSelectionMissing: '已保存的选项 {choices} 不再可用，请重新选择后再发送。',
      groupPerm_readOnlySilent: '只读（不询问）',
      groupPerm_never: '沙箱静默执行',
      groupPermDesc_never: '在工作区沙箱内直接执行，不弹出交互审批提示',
      groupPerm_sandboxAuto: '终端沙箱 · 自动审查',
      groupPermDesc_sandboxAuto: '启用终端沙箱限制并配合自动审查执行',
      groupPerm_acceptEdits: '自动接受修改',
      groupPermDesc_acceptEdits: '自动允许工作区内的文件编辑操作',
      groupPerm_plan: '仅规划模式',
      groupPermDesc_plan: '仅分析与制定计划，不直接执行修改',
      groupPerm_dontAsk: '静默拒绝未授权操作',
      groupPermDesc_dontAsk: '仅执行预授权工具，其余操作静默跳过',
      groupPerm_fullAccess: '完全权限',
      groupPermDesc_fullAccess: '跳过沙箱与权限询问，直接执行所有操作（仅在信任任务时使用）',
      groupModelMenuTitle: '模型与对话强度',
      groupModelTriggerAria: '选择模型与对话强度，当前：{model}',
      groupModelSection: '可用模型',
      groupEffortSection: '对话强度',
      groupModelLoading: '正在获取模型…',
      groupModelFallback: '默认模型',
      groupModelEmpty: '暂未获取到模型列表，将使用 CLI 默认配置',
      groupNoEffort: '当前模型为固定对话强度',
      // 2.9.0: task pause/resume controls & Deep Group delivery receipts / workspace guards.
      taskExecWaiting: '待用户回答',
      taskWaitForResume: '等待你恢复任务',
      taskExecPaused: '已暂停',
      taskExecStopped: '已停止',
      taskExecActive: '主任务生效中',
      taskInForce: '主任务仍有效',
      taskPauseBtn: '暂停',
      taskResumeBtn: '恢复',
      taskPausing: '正在暂停…',
      taskResuming: '正在恢复…',
      taskHoldReason: '暂停原因：{reason}',
      taskHoldSource_card: '来源：卡片选择',
      taskHoldSource_panel: '来源：用户面板',
      taskHoldSource_tui: '来源：终端 TUI',
      taskHoldSource_model: '来源：任务暂停',
      taskStoppedHint: '上一轮由停止键中止；主任务仍有效，可明确暂停或继续。',
      taskWaitingHint: '当前有卡片在等你回答；请先在卡片中作答。',
      taskReconfirmBeforeResume: '你在确认后又发了消息，需先重新确认任务卡再恢复。',
      taskControlUnavailable: '当前环境未提供任务控制命令通道，仅展示状态。',
      taskDelegatedReadonly: '子代理任务只读显示；暂停与恢复由主会话控制。',
      taskControlErr_invalid: '无效的任务操作。',
      taskControlErr_wrongSession: '会话不匹配，已拒绝跨会话操作。',
      taskControlErr_noSurface: '缺少可信的操作来源标记。',
      taskControlErr_unavailable: '当前会话的任务控制不可用。',
      taskControlErr_inProgress: '上一条暂停或恢复操作仍在处理中，请稍候。',
      taskControlErr_notPaused: '当前任务未处于暂停状态。',
      taskControlErr_stale: '任务版本已变化，请按最新状态重试。',
      taskControlErr_notApplied: '操作未生效，请刷新后重试。',
      cardEffectPause: '选后暂停',
      groupDelivery_recorded: '已记录',
      groupDelivery_queued: '已排队',
      groupDelivery_delivered: '已送达',
      groupDelivery_accepted: '已接收执行',
      groupDelivery_completed: '已完成',
      groupDelivery_failed: '失败',
      groupRemoteBlocked: '当前为远程执行主机（{host}），不启动本地 CLI。',
      groupWorkspaceUnknown: '当前工作目录不明，未启动本地 CLI。',
      groupPausedNotice: 'Evolve PTC 已暂停：仅接收和展示回报，阻止自动唤醒与派发。',
      groupProcessStillRunning: '外部 CLI 进程仍在运行',
    });
    Object.assign(dictionaries.en, {
      featureBlocked: 'Takes effect once "{parent}" is on; your choice is kept.',
      questionSwitch: 'Question cards', questionSwitchHint: "The model asks you with question cards instead of the host's question box. When off, it uses the host's question box.",
      taskSwitch: 'Task system', taskSwitchHint: "The model first clarifies goals, details and requirements on task cards, starts only after you confirm, and hands the work over item by item. Replaces DSH's goal while on; goal returns when off.",
      sleepSwitch: 'Deep sleep mode', sleepSwitchHint: 'Once a task card is confirmed, turn on deep sleep in the side panel: after one more confirmation the model works unattended until acceptance. When off, the switch is not shown.',
      sleepHintOff: 'For long-running work: once the task card is confirmed, the model posts a deep sleep card; after you press Start it decides details within what was agreed and keeps going until acceptance.',
      proposalSwitch: 'Project card proposals', proposalSwitchHint: 'The model can propose changes to project rule cards in the chat for you to approve or reject. When off, it can only suggest in text.',
      noticeAnswerSwitch: 'Answer from desktop notices', noticeAnswerSwitchHint: 'A card that waits for you can be answered right in its desktop notice. When off, notices only remind you.',
      creativeModeSwitch: 'Deep creative mode', creativeModeSwitchHint: 'Turns on plugin development for one conversation from the side panel. When off, the switch is not shown.',
      virtualSwitch: 'Virtual DSH', virtualSwitchHint: 'In deep creative mode the model can install and test plugins in an isolated virtual DSH, without touching the DSH you use.',
      soundsSwitch: 'Sounds', soundsSwitchHint: 'Master switch: when off, neither the card sound nor the done sound plays.',
      taskTitle: 'Task card', taskThisConversation: 'This conversation', taskVersion: 'Task card v{v}', taskDraft: 'Draft (awaiting confirmation)',
      taskNone: 'No task card in this conversation yet.', taskChecks: '{done}/{total} accepted', taskHistory: 'Version history ({count})', taskItemCount: '{count} items',
      taskStatus_pending: 'Awaiting confirmation', taskStatus_confirmed: 'Confirmed', taskStatus_wasConfirmed: 'Needs reconfirmation', taskStatus_done: 'Done', taskStatus_dropped: 'Dropped',
      taskVia_new: 'Confirmed', taskVia_reconfirm: 'Reconfirmed', taskVia_keep: 'Kept', taskVia_adjust: 'Adjusted', taskVia_assign: 'Assigned by the parent',
      taskLegacyBrief: 'Earlier task brief (read-only)', taskLegacyInline: 'Earlier task brief (read-only; see the project cards view)',
      taskSection_goal: 'Goals', taskSection_constraint: 'Requirements and constraints', taskSection_acceptance: 'Acceptance', taskSection_context: 'Context',
      taskSection_step: 'Execution steps', taskSection_deliverable: 'Deliverables', taskPreview: 'Preview', taskPreviewHint: 'May vary within scope. Excluded from completion checks.',
      taskGroup_goal: 'Goal', taskGroup_detail: 'Detail', taskGroup_requirement: 'Requirement',
      taskAskKicker: 'Task questions', taskConfirmKicker: 'Confirm the task card', taskReconfirmKicker: 'Confirm the task card again', taskKeepKicker: 'Keep the current task card?',
      taskAdjustKicker: 'Task change', taskBlockedKicker: 'The model cannot do this and asks to adjust',
      taskQuote: 'You said: "{quote}"', taskEvidence: 'Evidence: {evidence}', taskInferred: 'Inferred',
      taskItemNote: 'How should this item change (optional)', taskItemNoteFor: 'Change for {id}',
      taskConfirm: 'Confirm task card', taskKeep: 'Keep', taskRevise: 'Request changes', taskBack: 'Back', taskSendRevision: 'Send changes',
      taskReviseNote: 'Anything else to change (optional)', taskReviseHint: 'Say what to change; the model revises the card and asks you again.',
      taskConfirmHint: 'The model starts only after you confirm, and hands over against the acceptance items.', taskKeepHint: 'If your last message did not change the task, keep the card.',
      taskConfirmed: 'Confirmed', taskRevising: 'Changes requested',
      taskHostRefused: 'Task refused · Changes required',
      taskHostWarning: 'Warning! I cannot close or restart the DSH host running this conversation. That would interrupt the task. Please revise the scope. I can prepare the update and leave the restart to you.',
      taskOp_add: 'Add', taskOp_edit: 'Change', taskOp_remove: 'Remove', taskOp_drop: 'Drop task', taskDropText: 'Give up the whole task and archive it as dropped.',
      taskAdjustNote: 'Note (optional)', taskAdjustHint: 'Unchecked rows do not take effect.',
      taskApply: 'Apply', taskApplySelected: 'Apply selected', taskReject: 'Reject', taskApplied: 'Applied', taskRejected: 'Rejected',
      sleepConfirmKicker: 'Start deep sleep?', sleepRounds: 'Round limit', sleepQuota: 'Virtual DSH uses', sleepQuotaChosen: 'Virtual DSH: {count} uses',
      sleepRulesText: 'While it runs, the model decides unstated technical details itself and keeps to everything on the task card. Send a message at any time to interrupt; the run ends there.',
      sleepConfirmHint: 'Once started the model works unattended until acceptance or the round limit.', sleepStart: 'Start deep sleep', sleepStarted: 'Started', sleepRunning: 'Deep sleep running',
      waitTitle: 'Cards waiting for you', waitCount: '{count} card(s) waiting for you', waitHint: 'Typing locks pending cards as unanswered. Confirm on the new card.',
      waitAnswer: 'Answer', waitCollapse: 'Collapse',
      waitKind_card: 'Card', waitKind_question: 'Question', waitKind_taskAsk: 'Task questions', waitKind_taskConfirm: 'Task confirmation', waitKind_taskAdjust: 'Task change', waitKind_sleep: 'Deep sleep', waitKind_parent: 'For the parent',
      deepGroupSwitch: 'Deep Group models', deepGroupSwitchHint: 'Choose local CLI models in the official composer. Manage child access, work and reviews in the Deep Group section.',
      nativeText: 'Allow isolated CLI text jobs', nativeTextHint: 'For compatible Codex and Claude Code versions. DSH title, translation and timeline routes including fallback may send text to these CLIs and use quota. Choose a separate host model for auto-review and summaries.',
      mcClose: "Close",
      mcPast: "Reviewed and cancelled · {count}",
      mcExpired: 'The workspace changed. Choose allowed models again.',
      mcBackground: 'Text only. Configure separate DSH models for summaries and automatic review before a long run.',
      mcOpen: "Manage delegation for this conversation",
      mcDelegation: "Agents & work",
      mcPending: "{count} pending",
      mcCount: "{count} selected",
      mcOff: "Disable delegation",
      mcChoose: "Choose models",
      mcInherit: "Restore DSH defaults",
      mcDepends: "Waiting for",
      mcChecks: "Checks & evidence",
      mcReview: "Review evidence or changes requested",
      mcAccept: "Accept",
      mcChanges: "Request changes",
      mcView: "Open chat",
      mcStop: "Stop",
      mcCheckStop: "Check interruption",
      mcCancelConfirm: "Confirm cancellation",
      mcCancel: "Cancel item",
      mcMain: "Main model",
      mcSwitchHint: "Change the main model in the composer.",
      mcAllowed: "Allowed child models",
      mcConsult: "Read-only",
      mcExecute: "Execute confirmed work",
      mcDefaultHint: "DSH defaults apply. Check models to authorize them for this conversation only.",
      mcOnly: "Only checked models may run. The agent chooses from them for each task. Clearing all stops delegation.",
      mcDisabled: "Delegation disabled. Check a model to allow it.",
      mcGlobal: "No models available. Check DSH providers and local CLIs, then refresh.",
      mcGlobalShort: "Unavailable",
      mcNoConsult: "No strict read-only. Requires Execute confirmed work.",
      mcLimit: "Concurrent agents",
      mcSearch: "Find model or provider",
      mcFinish: "Finish current run when unchecked",
      mcWork: "Work items",
      mcStopAll: "Stop delegation",
      mcMore: "Connections & advanced",
      mcUnknown: "Check previous changes before reconnecting. Uncertain actions are never retried automatically.",
      mcReset: "Reset CLI connections for this chat",
      mcConfirmReset: "Disconnect native threads, retain DSH history",
      mcScope: "These controls apply to DSH-managed work. Independent processes and native CLI tools follow their own policies.",
      mcHistory: "Legacy history",
      mcLegacyOff: "Hide legacy controls",
      mcLegacyOn: "Show legacy controls",
      mcFailed: "Model list unavailable. Check CLI settings or refresh.",
      mc_running: "Running",
      mc_starting: "Starting",
      mc_stopping: "Stopping",
      mc_unknown: "Check outcome",
      mc_outdated: "Stale assignment",
      mc_stopped: "Interrupted",
      mc_unclaimed: "Ready",
      mc_active: "In progress",
      mc_delivered: "Awaiting review",
      mc_blocked: "Blocked",
      mc_changes_requested: "Changes requested",
      mc_accepted: "Accepted",
      mc_cancelled: "Cancelled",
      groupTitle: 'Deep Group', groupSubtitle: 'Legacy team · shared state & cards',
      groupTriggerHint: 'Open Deep Group to wake local Codex, Claude Code, Antigravity or OpenCode, or review inter-agent cards',
      groupLocalClis: 'Local CLI members', groupInstalled: 'Installed', groupNotFound: 'Not detected', groupAppOnly: 'Desktop app only (install agy CLI)',
      groupOpenCodeAppOnly: 'Desktop app only. Install OpenCode CLI or set its path.',
      groupAwake: 'Awake', groupWake: 'Wake', groupWaking: 'Waking…', groupSleep: 'Sleep', groupOpenChat: 'Open chat',
      groupRefreshing: 'Scanning…', groupAllMembers: 'All members',
      groupTabCodex: 'Codex Chat', groupTabClaude: 'Claude Chat', groupTabAntigravity: 'Antigravity Chat', groupTabOpenCode: 'OpenCode Chat',
      groupPendingAuthTitle: 'Awaiting your approval ({count})', groupApprovalCommand: 'Run a command outside the sandbox', groupApprovalFile: 'Change files outside the sandbox', groupApprovalPermissions: 'Extra permissions', groupAuthRules: 'Session auto-delegation rules', groupRevoke: 'Revoke',
      groupRecentCards: 'Inter-agent card feed', groupSeverity: 'Severity',
      groupKindReminder: 'Reminder card', groupKindBug: 'Bug report card', groupKindHandoff: 'Handoff card', groupKindQuestion: 'Question card', groupKindDelegation: 'Task delegation', groupKindUiCard: 'Evolve PTC card',
      groupStatusOpen: 'Open', groupStatusDelivered: 'Delivered', groupStatusAcked: 'Acknowledged', groupStatusPendingAuth: 'Awaiting approval', groupStatusApproved: 'Approved', groupStatusRejected: 'Rejected', groupStatusCompleted: 'Completed', groupStatusCancelled: 'Cancelled', groupStatusExpired: 'Expired', groupKindApproval: 'Permission request',
      groupApproveOnce: 'Approve once', groupApproveSession: 'Allow {from} → {to} in this session', groupApproveSimilar: 'Allow similar requests this session', groupReject: 'Reject',
      groupReplyCard: 'Reply to card', groupReplyPlaceholder: 'Write a reply or status update…',
      groupMcpStarting: 'MCP connecting', groupMcpSynced: 'MCP connected', groupMcpFailed: 'MCP connection failed',
      groupMcpDenied: 'MCP approval denied', groupMcpCallFailed: 'MCP call failed',
      groupMcpReconnect: 'Your next message will reconnect. Check for a pending task card before resubmitting.',
      groupMcpDeniedHint: 'Check the Codex approval policy. Before confirmation the leader can only read team information and propose a task through the team tool.',
      groupMcpCallHint: 'Check Team progress and pending cards. Verify the leader and task version before retrying.',
      groupComposeCard: 'Send group card', groupClear: 'Clear thread',
      groupCardTitlePlaceholder: 'Card title (reminder, bug summary, or task title)', groupCardBodyPlaceholder: 'Details, repro steps, or constraints…',
      groupEmptyTitle: 'Chat directly with {name}', groupEmptyHint: 'Your messages go straight to the local CLI persistent session. It can read Evolve PTC task/project cards, post cards, and collaborate with peer agents via cards.',
      groupInputPlaceholder: 'Message {name} directly (Enter to send, Shift+Enter for newline)…',
      groupProbeFailed: 'Detection failed. Refresh to retry.', groupInvalidPath: 'Check CLI path',
      groupCliPathsTitle: 'Deep Group CLI paths', groupCliPathsHint: 'Enter the full path to the executable or its installation folder. We also check the bin subfolder. Deep Group checks DEEP_GROUP_<ID>_PATH first, then these settings, then automatic locations. Refresh Deep Group after saving.',
      groupCliPathPlaceholder: 'File or folder, blank for auto-detection', groupCliPathsSave: 'Save paths', groupCliPathsSaved: 'Saved', groupCliPathsFailed: 'Save failed',
      groupDetectedPath: 'Path', groupDetectedSource: 'Source',
      groupWorkspaceBadge: 'Workspace: {name}',
      groupWorkspaceBoundHint: 'Automatically bound to the main conversation workspace: {path}',
      groupPermMenuTitle: 'Permission mode',
      groupPermTriggerAria: 'Select permission mode, current: {perm}',
      groupPermDefaultTag: 'Default',
      groupPerm_build: 'Build',
      groupPermDesc_build: 'Use OpenCode Build mode to run tools and edit files under local permissions.',
      groupPerm_openCodePlan: 'Plan',
      groupPermDesc_openCodePlan: 'Use OpenCode Plan mode for analysis and planning. Local settings control tool access.',
      groupPerm_autoReview: 'Auto-review',
      groupPermDesc_autoReview: 'Automatically review and approve safe operations; gate risky or out-of-workspace actions',
      groupPerm_workspaceWrite: 'Workspace Write',
      groupPermDesc_workspaceWrite: 'Allow edits in the workspace; ask on a card before acting outside',
      groupPerm_readOnly: 'Read Only',
      groupPermDesc_readOnly: 'Read-only mode; ask before modifying files or running writes',
      groupPermUnavailable: 'No compatible permission mode',
      groupSelectionMissing: 'Saved choices unavailable ({choices}). Select replacements before sending.',
      groupPerm_readOnlySilent: 'Read Only (no prompts)',
      groupPerm_never: 'Sandbox Silent',
      groupPermDesc_never: 'Execute inside the workspace sandbox without interactive prompts',
      groupPerm_sandboxAuto: 'Terminal Sandbox · Auto-review',
      groupPermDesc_sandboxAuto: 'Enable terminal sandbox restrictions with automatic review',
      groupPerm_acceptEdits: 'Accept Edits',
      groupPermDesc_acceptEdits: 'Automatically approve file edits inside the workspace',
      groupPerm_plan: 'Plan Only',
      groupPermDesc_plan: 'Analyze and plan carefully before executing changes',
      groupPerm_dontAsk: "Don't Ask",
      groupPermDesc_dontAsk: 'Run pre-approved tools only and silently skip unapproved actions',
      groupPerm_fullAccess: 'Full Access',
      groupPermDesc_fullAccess: 'Skip sandbox and permission prompts for all actions (use only for trusted tasks)',
      groupModelMenuTitle: 'Model & reasoning effort',
      groupModelTriggerAria: 'Select model and effort, current: {model}',
      groupModelSection: 'Available models',
      groupEffortSection: 'Reasoning effort',
      groupModelLoading: 'Loading models…',
      groupModelFallback: 'Default model',
      groupModelEmpty: 'No models returned yet; CLI default will be used',
      groupNoEffort: 'Fixed reasoning effort for this model',
      // 2.9.0: task pause/resume controls & Deep Group delivery receipts / workspace guards.
      taskExecWaiting: 'Waiting for answer',
      taskWaitForResume: 'Waiting for you to resume',
      taskExecPaused: 'Paused',
      taskExecStopped: 'Stopped',
      taskExecActive: 'Task active',
      taskInForce: 'Main task still in force',
      taskPauseBtn: 'Pause',
      taskResumeBtn: 'Resume',
      taskPausing: 'Pausing…',
      taskResuming: 'Resuming…',
      taskHoldReason: 'Pause reason: {reason}',
      taskHoldSource_card: 'Source: card choice',
      taskHoldSource_panel: 'Source: user panel',
      taskHoldSource_tui: 'Source: TUI',
      taskHoldSource_model: 'Source: task pause',
      taskStoppedHint: 'The previous turn was stopped by you; the main task remains in force.',
      taskWaitingHint: 'A card is waiting for your answer; answer it directly instead of resuming.',
      taskReconfirmBeforeResume: 'New messages arrived after confirmation; reconfirm the task card before resuming.',
      taskControlUnavailable: 'Task control command channel is unavailable; status is read-only.',
      taskDelegatedReadonly: 'Subagent task is read-only; pause and resume are controlled in the main session.',
      taskControlErr_invalid: 'Invalid task control.',
      taskControlErr_wrongSession: 'Session mismatch: cross-session control rejected.',
      taskControlErr_noSurface: 'Missing control surface identifier.',
      taskControlErr_unavailable: 'Task control is unavailable for this session.',
      taskControlErr_inProgress: 'Another pause/resume request is already in progress.',
      taskControlErr_notPaused: 'Task is not currently paused.',
      taskControlErr_stale: 'Task revision changed; retry against the latest state.',
      taskControlErr_notApplied: 'Control action was not applied; refresh and retry.',
      cardEffectPause: 'Pauses',
      groupDelivery_recorded: 'Recorded',
      groupDelivery_queued: 'Queued',
      groupDelivery_delivered: 'Delivered',
      groupDelivery_accepted: 'Accepted',
      groupDelivery_completed: 'Completed',
      groupDelivery_failed: 'Failed',
      groupRemoteBlocked: 'Remote execution host ({host}): local CLIs will not launch.',
      groupWorkspaceUnknown: 'Workspace directory unknown: local CLIs will not launch.',
      groupPausedNotice: 'Evolve PTC is paused: incoming reports are recorded and shown, while auto-wake and auto-dispatch are blocked.',
      groupProcessStillRunning: 'External CLI process still running',
    });
    // Deep Group team progress.
    Object.assign(dictionaries.zh, {
      teamTab: "团队进度",
      teamLoading: "正在读取团队进度…",
      teamNever: "暂无记录",
      teamJustNow: "刚刚",
      teamMinutesAgo: "{n} 分钟前",
      teamHoursAgo: "{n} 小时前",
      teamStatItems: "工作项",
      teamStatVersion: "任务版本",
      teamStatExec: "执行",
      teamStatBlockers: "阻塞",
      teamStatUser: "等你处理",
      teamStatReview: "待验收",
      teamPaused: "已暂停",
      teamWaiting: "等待中",
      teamRunning: "可执行",
      teamNoVersion: "无版本",
      teamPausedNote: "Evolve PTC 已暂停：成员的进度和请求照常保存、显示，但不会自动派发或唤醒任何成员。",
      teamWaitingYou: "等你处理（{count}）",
      teamFilter_all: "全部",
      teamFilter_mine: "与我有关",
      teamFilter_blocked: "阻塞",
      teamFilter_review: "待验收",
      teamEmpty: "还没有工作项。新建一项，或让成员通过 deep_group 上报。",
      teamEmptyFilter: "此过滤条件下没有工作项。",
      teamOwner: "负责人 {name}",
      teamReviewers: "复核 {names}",
      teamUpdated: "更新于 {when}",
      teamDone: "已完成",
      teamNext: "下一步",
      teamNeeds: "需要",
      teamNoProgress: "尚无进度",
      teamDependsOn: "依赖 {ids}",
      teamBlockedOn: "阻塞：{what}",
      teamNoEvents: "暂无时间线",
      teamReviewNote: "复核说明（请求修改时必填）",
      teamAccept: "验收通过",
      teamRequestChanges: "请求修改",
      teamWorking: "处理中…",
      teamFiles: "{n} 个文件",
      teamDirty: "工作树另有 {n} 个未提交改动，未包含在交付中",
      teamObjectsMissing: "本机没有该提交的对象，未自动获取",
      teamBaseMismatch: "基点不是交付提交的祖先",
      teamTests: "测试：{text}",
      teamTest_pass: "通过",
      teamTest_fail: "失败",
      teamTest_skipped: "跳过",
      teamTest_blocked: "受阻",
      teamTest_unknown: "未注明",
      teamDelivery_submitted: "已提交，待验收",
      teamDelivery_accepted: "已验收",
      teamDelivery_changes_requested: "已退回",
      teamDelivery_rejected: "未通过",
      teamDelivery_superseded: "已被新版取代",
      teamMerge_merged: "已合入（祖先关系已证实）",
      teamMerge_equivalent: "疑似已合入（挑选或压缩，待核实）",
      teamMerge_not_merged: "未合入",
      teamMerge_unknown: "合入状态未知",
      teamMerge_error: "合入状态核验失败",
      teamPhase_unclaimed: "未签收",
      teamPhase_claimed: "已签收",
      teamPhase_active: "进行中",
      teamPhase_blocked: "阻塞",
      teamPhase_delivered: "已交付，待验收",
      teamPhase_changes_requested: "需修改",
      teamPhase_accepted: "已验收",
      teamPhase_accepted_merged: "已验收并合入",
      teamPhase_closed: "已关闭",
      teamPhase_unknown: "未知",
      teamKind_handoff: "交接",
      teamKind_question: "提问",
      teamKind_interface_change: "接口变更",
      teamKind_review: "复核请求",
      teamKind_bug: "问题报告",
      teamKind_decision: "待决策",
      teamReceipt_saved: "已保存",
      teamReceipt_received: "已收到",
      teamReceipt_acknowledged: "已签收",
      teamReceipt_changes_requested: "请求修改",
      teamReceipt_blocked: "受阻",
      teamReceipt_done: "已完成",
      teamReplyPlaceholder: "回复内容（请求修改时必填）",
      teamRespondDone: "完成",
      teamRespondAck: "签收",
      teamRespondChanges: "请求修改",
      teamGitSetup: "Git 仓库与工作树",
      teamGitHelp: "授权团队读取本机仓库的提交、分支和文件变更。无需 Git 也可以共享进度。",
      teamRepoPath: "本机仓库绝对路径",
      teamRepoAdd: "授权仓库",
      teamRepoAdded: "仓库已授权",
      teamTreePath: "已有工作树的绝对路径",
      teamGitMember: "选择成员",
      teamBind: "绑定工作树",
      teamUnbind: "解除绑定",
      teamBound: "已绑定工作树",
      teamUnbound: "已解除绑定",
      teamLeaseHelp: "请先保存工作。更改绑定会停用该成员的旧线程，新任务将在所选目录运行。",
      teamGitChecks: "Git 交付核验",
      teamGitReadOnly: "只读检查，不会实际合并。结果对应下方标明的目标提交。",
      teamTarget: "目标分支或提交，如 main",
      teamTrial: "试合并",
      teamCheckMerge: "检查合入状态",
      teamTrial_clean: "试合并未发现冲突",
      teamTrial_conflicts: "试合并存在冲突",
      teamTrial_error: "试合并检查失败",
      teamPaths_conflicts: "冲突文件",
      teamPaths_overlap: "共同修改的路径",
      teamPaths_binary: "二进制文件",
      teamPaths_renames: "重命名",
      teamPaths_deletes: "删除",
      teamChangedFiles: "查看交付文件",
      teamMembers: "成员",
      teamOnline: "在线",
      teamOffline: "离线，最后活动于 {when}",
      teamRevoked: "已撤销",
      teamRevoke: "撤销",
      teamPair: "配对外部客户端",
      teamPairId: "成员 ID",
      teamPairLabel: "显示名称",
      teamPairedHint: "{id} 已配对。把下面的配对文件交给该客户端（含凭据，勿外传）：",
      teamNewItem: "新工作项标题",
      teamOwnerPick: "负责人",
      teamReviewerPick: "复核人",
      teamNoReviewer: "不指定复核",
      teamCreate: "新建",
      teamFoot: "序号 #{seq} · 成员上报不会唤醒模型；主任务的验收仍由 Deep Assignment Block 决定。",
    });
    Object.assign(dictionaries.en, {
      teamTab: "Team progress",
      teamLoading: "Loading team progress…",
      teamNever: "never",
      teamJustNow: "just now",
      teamMinutesAgo: "{n} min ago",
      teamHoursAgo: "{n} h ago",
      teamStatItems: "Work items",
      teamStatVersion: "Task version",
      teamStatExec: "Execution",
      teamStatBlockers: "Blockers",
      teamStatUser: "Waiting for you",
      teamStatReview: "To accept",
      teamPaused: "Paused",
      teamWaiting: "Waiting",
      teamRunning: "Running",
      teamNoVersion: "none",
      teamPausedNote: "Evolve PTC is paused: member progress and requests are saved and shown, but nothing is dispatched and no member is woken.",
      teamWaitingYou: "Waiting for you ({count})",
      teamFilter_all: "All",
      teamFilter_mine: "Mine",
      teamFilter_blocked: "Blocked",
      teamFilter_review: "To accept",
      teamEmpty: "No work items yet. Create one, or let members report through deep_group.",
      teamEmptyFilter: "No work items match this filter.",
      teamOwner: "Owner {name}",
      teamReviewers: "Review {names}",
      teamUpdated: "Updated {when}",
      teamDone: "Done",
      teamNext: "Next",
      teamNeeds: "Needs",
      teamNoProgress: "No progress yet",
      teamDependsOn: "Depends on {ids}",
      teamBlockedOn: "Blocked: {what}",
      teamNoEvents: "No timeline yet",
      teamReviewNote: "Review note (required to request changes)",
      teamAccept: "Accept",
      teamRequestChanges: "Request changes",
      teamWorking: "Working…",
      teamFiles: "{n} files",
      teamDirty: "{n} uncommitted changes in the worktree are not part of this delivery",
      teamObjectsMissing: "This machine does not have the commit; nothing was fetched",
      teamBaseMismatch: "The base is not an ancestor of the delivered commit",
      teamTests: "Tests: {text}",
      teamTest_pass: "pass",
      teamTest_fail: "fail",
      teamTest_skipped: "skipped",
      teamTest_blocked: "blocked",
      teamTest_unknown: "unstated",
      teamDelivery_submitted: "submitted, awaiting review",
      teamDelivery_accepted: "accepted",
      teamDelivery_changes_requested: "changes requested",
      teamDelivery_rejected: "failed review",
      teamDelivery_superseded: "superseded",
      teamMerge_merged: "Merged (ancestry verified)",
      teamMerge_equivalent: "Looks merged (cherry-pick or squash; confirm)",
      teamMerge_not_merged: "Not merged",
      teamMerge_unknown: "Merge state unknown",
      teamMerge_error: "Merge check failed",
      teamPhase_unclaimed: "Unclaimed",
      teamPhase_claimed: "Claimed",
      teamPhase_active: "In progress",
      teamPhase_blocked: "Blocked",
      teamPhase_delivered: "Delivered, to accept",
      teamPhase_changes_requested: "Changes requested",
      teamPhase_accepted: "Accepted",
      teamPhase_accepted_merged: "Accepted and merged",
      teamPhase_closed: "Closed",
      teamPhase_unknown: "Unknown",
      teamKind_handoff: "Handoff",
      teamKind_question: "Question",
      teamKind_interface_change: "Interface change",
      teamKind_review: "Review request",
      teamKind_bug: "Bug",
      teamKind_decision: "Decision",
      teamReceipt_saved: "saved",
      teamReceipt_received: "received",
      teamReceipt_acknowledged: "acknowledged",
      teamReceipt_changes_requested: "changes requested",
      teamReceipt_blocked: "blocked",
      teamReceipt_done: "done",
      teamReplyPlaceholder: "Reply (required to request changes)",
      teamRespondDone: "Done",
      teamRespondAck: "Acknowledge",
      teamRespondChanges: "Request changes",
      teamGitSetup: "Git repositories and worktrees",
      teamGitHelp: "Allow the team to inspect commits, branches and file changes in a local repository. Progress sharing also works without Git.",
      teamRepoPath: "Absolute path to local repository",
      teamRepoAdd: "Authorize repository",
      teamRepoAdded: "Repository authorized",
      teamTreePath: "Absolute path to an existing worktree",
      teamGitMember: "Select member",
      teamBind: "Bind worktree",
      teamUnbind: "Unbind",
      teamBound: "Worktree bound",
      teamUnbound: "Worktree unbound",
      teamLeaseHelp: "Save work first. Changing a binding retires the previous thread for that member. New tasks use the selected directory.",
      teamGitChecks: "Verify Git delivery",
      teamGitReadOnly: "Read-only checks. Results refer to the target commit shown below.",
      teamTarget: "Target branch or commit, e.g. main",
      teamTrial: "Trial merge",
      teamCheckMerge: "Check merge status",
      teamTrial_clean: "Trial merge found no conflicts",
      teamTrial_conflicts: "Trial merge found conflicts",
      teamTrial_error: "Trial merge failed",
      teamPaths_conflicts: "Conflicts",
      teamPaths_overlap: "Overlapping paths",
      teamPaths_binary: "Binary files",
      teamPaths_renames: "Renames",
      teamPaths_deletes: "Deletions",
      teamChangedFiles: "Show delivered files",
      teamMembers: "Members",
      teamOnline: "online",
      teamOffline: "offline, last active {when}",
      teamRevoked: "revoked",
      teamRevoke: "Revoke",
      teamPair: "Pair an external client",
      teamPairId: "Member id",
      teamPairLabel: "Display name",
      teamPairedHint: "{id} is paired. Give this pairing file to that client (it holds a credential; keep it private):",
      teamNewItem: "New work item title",
      teamOwnerPick: "Owner",
      teamReviewerPick: "Reviewer",
      teamNoReviewer: "No reviewer",
      teamCreate: "Create",
      teamFoot: "Seq #{seq} · Member reports never wake a model; the Deep Assignment Block still decides acceptance of the main task.",
    });
    Object.assign(dictionaries.zh, {
      settingsTabEvolve: '开发与纠错', settingsFind: '查找设置', settingsEmpty: '没有匹配项',
      skillsRefresh: '刷新列表', changed: '配置已更新。请先载入最新设置再编辑。', reloadLatest: '放弃草稿并重新载入',
    });
    Object.assign(dictionaries.en, {
      settingsTabEvolve: 'Developer', settingsFind: 'Find a setting', settingsEmpty: 'No matching settings',
      skillsRefresh: 'Refresh list', changed: 'Settings have changed. Reload before editing.', reloadLatest: 'Discard draft and reload',
    });
    return dictionaries;
  }
  const dictionaries = createDictionaries();
  // App Cast already owns the authorized capture, viewer subscription and controls.
  // Borrow its overlay renderer only while this Session's panel can host its portal.
  function createCastPanel({ React, ReactDOM, h, projectionValue }) {
    const overlay = 'shell.overlay';
    const useSnapshot = source => React.useSyncExternalStore(
      fn => source?.subscribe?.(fn) ?? (() => {}), () => source?.getSnapshot?.());

    function CastViewer({ entry, slots, t }) {
      const source = React.useMemo(() => entry.inject?.()?.hooks?.windows, [entry]);
      const windows = useSnapshot(source);
      const target = React.useRef(null);
      const [floating, setFloating] = React.useState(false);
      const visible = Array.isArray(windows) && windows.length > 0;
      React.useLayoutEffect(() => {
        if (!visible) { setFloating(false); return; }
        if (floating || !target.current) return;
        const node = target.current;
        const Portal = ({ children }) => ReactDOM.createPortal(children, node);
        try {
          // Lower priority wins one list cell. Disposing restores the original entry.
          return slots.register({ name: overlay, id: 'app-cast', priority: -1, locale: entry.locale, inject: entry.inject },
            props => h(entry.component, { ...props, useDocumentPortal: () => Portal }));
        } catch { setFloating(true); }
      }, [entry, slots, visible, floating]);
      if (!visible) return null;
      return h('div', { className: 'dpt-cast' },
        h('div', { className: 'dpt-cast-target', ref: target }),
        h('button', { className: 'dpt-btn', type: 'button', onClick: () => setFloating(!floating) },
          t(floating ? 'castDock' : 'castFloat')));
    }

    return function CastPanel({ sessionId, useProjection, slots, mounted, t }) {
      const current = useSnapshot(mounted);
      const preset = projectionValue(useProjection, 'agentPreset');
      const entry = React.useSyncExternalStore(
        fn => slots.subscribe(overlay, fn),
        () => slots.entries(overlay).find(row => row.options?.id === 'app-cast' &&
          (row.options.priority ?? 0) === 0 && row.locale === 'appCast'));
      if (preset !== 'evolve-ptc' || !sessionId || current !== sessionId ||
          !entry?.component || typeof ReactDOM?.createPortal !== 'function') return null;
      return h(CastViewer, { key: sessionId, entry, slots, t });
    };
  }
  const CastPanel = createCastPanel({ React, ReactDOM, h, projectionValue });

  // Placeholders are filled here, so the text is right whether or not the host locale interpolates.
  const fill = (text, values) => String(text).replace(/\{(\w+)\}/gu, (whole, key) => values[key] === undefined ? whole : String(values[key]));
  const tf = (t, key, values) => fill(t(key, values), values);
  const commandMessageKeys = new Map([
    ['No active conversation. / 当前没有活动对话。', 'commandNoSession'],
    ['This command is available in Evolve PTC sessions only. / 该功能仅在进化 PTC 会话中可用。', 'commandWrongMode'],
    ['Invalid skill card command. / 无效的 Skill 卡片操作。', 'commandInvalidSkill'],
  ]);
  // Command texts may start with a stable code, `[dpt:<code>] human text` (lib/model-view.mjs). The
  // client acts on the code, never on the wording.
  const COMMAND_CODE = /^\[dpt:([a-z][a-z0-9-]*(?::[a-z0-9-]+)*)\] ?/u;
  const commandCodeKeys = new Map([
    ['no-session', 'commandNoSession'],
    ['wrong-mode', 'commandWrongMode'],
    ['task-control:invalid', 'taskControlErr_invalid'],
    ['task-control:wrong-session', 'taskControlErr_wrongSession'],
    ['task-control:no-surface', 'taskControlErr_noSurface'],
    ['task-control:unavailable', 'taskControlErr_unavailable'],
    ['task-control:in-progress', 'taskControlErr_inProgress'],
    ['task-control:not-paused', 'taskControlErr_notPaused'],
    ['task-control:stale', 'taskControlErr_stale'],
    ['task-control:not-applied', 'taskControlErr_notApplied'],
  ]);
  function commandCode(text) { return COMMAND_CODE.exec(typeof text === 'string' ? text : '')?.[1]; }
  function stripCode(text) { return typeof text === 'string' ? text.replace(COMMAND_CODE, '') : ''; }
  function commandText(text, t) {
    const key = commandCodeKeys.get(commandCode(text)) ?? commandMessageKeys.get(stripCode(text));
    return key ? t(key) : stripCode(text);
  }
  // The host context apply() received; modules read it when they act, through this holder.
  const HOST = { ctx: undefined };

  // Presence starts the delivery clock for this conversation. A receipt ends
  // it only after a live decision has mounted. Neither request sends card text.
  function createCardDelivery({ React }) {
    async function post(body) {
      try {
        const response = await fetch('/deep-ptc/cards/received', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
        return response.ok;
      } catch { return false; }
    }

    function onResume(fn) {
      globalThis.addEventListener?.('online', fn);
      globalThis.document?.addEventListener?.('visibilitychange', fn);
      return () => {
        globalThis.removeEventListener?.('online', fn);
        globalThis.document?.removeEventListener?.('visibilitychange', fn);
      };
    }

    function useCardPresence(sessionId) {
      React.useEffect(() => {
        if (!sessionId || typeof fetch !== 'function') return;
        const announce = () => {
          if (!globalThis.document?.hidden) void post({ sessionId, viewing: true });
        };
        announce();
        const off = onResume(announce);
        const timer = globalThis.setInterval?.(announce, 45_000);
        return () => { off(); globalThis.clearInterval?.(timer); };
      }, [sessionId]);
    }

    function useCardReceipts(sessionId, keys) {
      const ref = React.useRef(null);
      const signature = JSON.stringify(keys);
      React.useEffect(() => {
        if (!sessionId || !keys.length || typeof fetch !== 'function') return;
        const node = ref.current;
        const pending = new Set(keys);
        let retry, closed = false, sending = false;
        async function send() {
          if (closed || sending || globalThis.document?.hidden || node?.getClientRects().length === 0 ||
              node?.checkVisibility?.({ visibilityProperty: true }) === false) return;
          sending = true;
          for (const key of pending) {
            if (closed) return;
            if (await post({ sessionId, key })) pending.delete(key);
          }
          sending = false;
          if (!pending.size) { off(); observer?.disconnect(); }
          if (!closed && pending.size && retry === undefined) retry = globalThis.setTimeout?.(send, 1000);
        }
        const off = onResume(send);
        const observer = node && globalThis.ResizeObserver && new ResizeObserver(send);
        observer?.observe(node);
        void send();
        return () => {
          closed = true;
          off();
          observer?.disconnect();
          globalThis.clearTimeout?.(retry);
        };
      }, [sessionId, signature]);
      return ref;
    }
    return { useCardPresence, useCardReceipts };
  }
  const { useCardPresence, useCardReceipts } = createCardDelivery({ React });

  // ---------------------------------------------------------------------------------------------
  // Stylesheet. The cards render only in Deep PTC sessions. The visual effects (the refined look and
  // its motion) apply only while the conversation on screen is a Deep PTC session and effects are on:
  // every effect rule is scoped by body[data-dpt-ui]. Effect rules target the host's own stable
  // attributes (data-composer-card, data-message-bubble); the send button is the one element tagged.
  // Looping animations change opacity or transform only, so the compositor runs them without repaints.
  // ---------------------------------------------------------------------------------------------
  const PLUGIN = 'dsh-deep-ptc-mode';
  const ON = 'body[data-dpt-ui]';
  const DARK = 'body[data-ds-dark-theme]:not([data-ds-dark-theme="false"])';
  const ON_DARK = 'body[data-dpt-ui][data-ds-dark-theme]:not([data-ds-dark-theme="false"])';
  const COMPOSER = '[data-composer-card]';
  const BUBBLE = ':is([data-chat-flow-kind="user"],[data-chat-flow-kind="steering"]) [data-message-bubble]';
  // A boundary keeps a failing bridge or panel from taking the conversation with it.
  class Boundary extends React.Component {
    constructor(props) { super(props); this.state = { failed: false }; }
    static getDerivedStateFromError() { return { failed: true }; }
    componentDidCatch(error) { console.warn(`[${PLUGIN}] conversation extras disabled:`, error); }
    render() { return this.state.failed ? null : this.props.children; }
  }

  // The stylesheets: the cards and panel (always), and the visual effects, scoped by body[data-dpt-ui].
  // The selectors come from index.js so the effects and the stylesheet agree on them.
  function createStyles({ ON, DARK, ON_DARK, COMPOSER, BUBBLE }) {
    const CARD_CSS = `
.dpt-card,.dpt-panel,.dpt-sidecar,.dpt-capsule,.dpt-settings{--dpt-accent:var(--dpt-brand,#3370ff);--dpt-ease:cubic-bezier(.22,1,.36,1);--dpt-line:var(--dsw-alias-border-l1,#e3e7ee)}
.dpt-card{--dpt-card-fill:var(--dsw-static-neutral-50,#f7f8fa);box-sizing:border-box;width:100%;margin:2px 0 4px;border:.5px solid var(--dsw-alias-border-l2,#d6dce6);border-radius:var(--dsw-radius-lg,16px);background:var(--dpt-card-fill);color:var(--dsw-alias-label-primary,#101828);font-size:13px;line-height:20px;overflow:hidden;animation:dpt-rise 220ms var(--dpt-ease) both}
${DARK} .dpt-card{--dpt-card-fill:var(--dsw-static-neutral-850,#1a1f29)}
.dpt-card-head{display:flex;align-items:center;gap:10px;padding:10px 12px 6px}
.dpt-card-icon{flex:none;display:grid;place-items:center;width:32px;height:32px;box-sizing:border-box;border-radius:10px;border:.5px solid color-mix(in srgb,var(--dpt-accent) 22%,transparent);background:color-mix(in srgb,var(--dpt-accent) 10%,transparent);color:var(--dpt-accent)}
.dpt-card-titles{flex:1;min-width:0;display:flex;flex-direction:column}
.dpt-card-title{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-card-sub{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,#667085);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-card-sub [data-tone="warn"]{color:var(--dsw-alias-state-warn-primary,#b45309)}
.dpt-card-actions{flex:none;display:flex;gap:6px}
.dpt-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:26px;padding:0 10px;border:1px solid color-mix(in srgb,var(--dpt-accent) 35%,transparent);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-label-primary,#101828);font:inherit;font-size:12px;font-weight:500;line-height:18px;white-space:nowrap;cursor:pointer;transition:background-color 120ms,border-color 120ms,opacity 120ms}
.dpt-btn:hover:not(:disabled){background:color-mix(in srgb,var(--dpt-accent) 8%,var(--dsw-alias-bg-base,#fff))}
.dpt-card .dpt-btn{border:.5px solid var(--dsw-alias-border-l3,#c9d0db);background:var(--dsw-alias-button-floating-fill,#fff);font-weight:400}
.dpt-card .dpt-btn:hover:not(:disabled){background:var(--dsw-alias-button-floating-hover,var(--dsw-alias-interactive-bg-hover,rgba(16,24,40,.05)))}
.dpt-btn:disabled{opacity:.45;cursor:default}
.dpt-btn[aria-busy="true"]{cursor:wait}
.dpt-btn:focus-visible,.dpt-switch:focus-visible,.dpt-agent:focus-visible,.dpt-file-open:focus-visible,.dpt-icon-btn:focus-visible,.dpt-link:focus-visible,.dpt-capsule:focus-visible{outline:2px solid var(--dpt-accent,#3370ff);outline-offset:2px}
.dpt-skill-list{list-style:none;margin:0;padding:0 4px 4px;display:flex;flex-direction:column;gap:2px}
.dpt-skill{display:flex;align-items:center;gap:12px;padding:7px 8px 7px 10px;border-radius:10px;transition:background-color 120ms}
.dpt-skill:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(16,24,40,.05))}
.dpt-skill-text{flex:1;min-width:0;display:flex;flex-direction:column;transition:opacity 160ms}
.dpt-skill[data-off] .dpt-skill-text{opacity:.5}
.dpt-skill .dpt-skill-name{display:flex;align-items:center;gap:6px;min-width:0;font-family:var(--ds-font-family-code,ui-monospace,Consolas,monospace);font-size:12.5px;font-weight:500;line-height:20px}
.dpt-skill .dpt-skill-name>span:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-skill[data-off] .dpt-skill-name>span:first-child{text-decoration:line-through;text-decoration-color:var(--dsw-alias-label-tertiary,#667085)}
.dpt-tag{flex:none;font-family:var(--ds-font-family,inherit);font-size:10px;line-height:16px;padding:0 6px;border-radius:999px;font-weight:500;background:color-mix(in srgb,var(--dpt-accent) 12%,transparent);color:var(--dpt-accent)}
.dpt-skill .dpt-skill-desc{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,#667085);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-switch{position:relative;flex:none;width:32px;height:18px;padding:0;border:0;border-radius:999px;background:var(--dsw-alias-border-l2,#cfd5df);cursor:pointer;transition:background-color 160ms var(--dpt-ease,ease)}
.dpt-switch[aria-checked="true"]{background:var(--dpt-accent,#3370ff)}
.dpt-switch:disabled{opacity:.5;cursor:default}
.dpt-switch-thumb{position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(16,24,40,.28);transition:transform 160ms var(--dpt-ease,ease)}
.dpt-switch[aria-checked="true"] .dpt-switch-thumb{transform:translateX(14px)}
.dpt-card-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0;padding:8px 14px 10px;border-top:.5px solid var(--dsw-alias-border-l1,#e3e7ee);font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,#667085)}
.dpt-link{flex:none;border:0;background:none;padding:0;font:inherit;color:var(--dpt-accent,#3370ff);cursor:pointer}
.dpt-panel{box-sizing:border-box;display:flex;flex-direction:column;height:100%;min-height:0;color:var(--dsw-alias-label-primary,#101828);font-size:13px;line-height:20px}
.dpt-panel[data-inline]{height:auto;max-height:min(60vh,520px);margin:6px 0 2px;border:1px solid var(--dpt-line);border-radius:14px;background:var(--dsw-alias-bg-base,#fff);overflow:hidden;animation:dpt-rise 200ms var(--dpt-ease) both}
.dpt-side-body{flex:1;overflow:auto;min-height:0;padding-top:10px}
.dpt-native-panel{min-width:0;outline-offset:2px}
.dpt-native-panel .dpt-panel{height:auto}
.dpt-native-panel .dpt-side-body{overflow:visible;padding:0}
.dpt-native-panel .dpt-side-section{padding:6px 4px 10px 14px}
.dpt-native-panel .dpt-side-label{flex-wrap:wrap;row-gap:4px}
.dpt-cast{display:grid;gap:6px;min-width:0}
.dpt-cast>.dpt-btn{justify-self:end}
.dpt-cast-target>div{position:static!important;display:grid;gap:8px;width:100%!important;height:auto!important}
.dpt-cast-target>div>section{position:relative!important;inset:auto!important;width:100%!important;height:auto!important;aspect-ratio:16/10;min-height:128px;z-index:auto!important;touch-action:pan-y}
.dpt-cast-target [data-corner]{display:none}
.dpt-cast-target>div>section>div:first-child{cursor:default}
.dpt-side-section{padding:2px 14px 12px}
.dpt-side-section+.dpt-side-section{border-top:1px solid var(--dpt-line);padding-top:10px}
.dpt-side-agents{padding-left:8px;padding-right:8px}
.dpt-side-agents .dpt-agents-list{display:flex;flex-direction:column;gap:4px;padding:2px 0;max-height:min(42vh,360px);overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;border-radius:8px}
.dpt-side-agents>.dpt-side-label{padding:0 6px}
.dpt-side-label{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:6px;font-size:12px;line-height:18px;font-weight:600;color:var(--dsw-alias-label-secondary,#4a5565)}
.dpt-side-hint{min-width:0;font-size:11px;font-weight:400;color:var(--dsw-alias-label-tertiary,#667085);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-seg{display:flex;gap:2px;padding:2px;border-radius:10px;background:color-mix(in srgb,var(--dpt-accent) 9%,transparent)}
.dpt-settings-tabs{position:sticky;top:0;z-index:2;grid-column:1/-1;backdrop-filter:blur(8px);background:color-mix(in srgb,var(--dpt-accent) 9%,var(--dsw-alias-bg-base,#fff))}
.dpt-seg-btn{flex:1 1 auto;min-width:0;height:26px;padding:0 8px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,#4a5565);font:inherit;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;transition:background-color 120ms,color 120ms,box-shadow 120ms}
.dpt-seg-btn:hover:not(:disabled):not([aria-checked="true"]){color:var(--dsw-alias-label-primary,#101828)}
.dpt-seg-btn[aria-checked="true"],.dpt-seg-btn[aria-selected="true"]{background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-label-primary,#101828);font-weight:600;box-shadow:0 1px 3px color-mix(in srgb,var(--dpt-accent) 25%,transparent),0 0 0 1px color-mix(in srgb,var(--dpt-accent) 35%,transparent)}
.dpt-seg-btn:disabled{cursor:default}
.dpt-seg-btn:focus-visible,.dpt-input:focus-visible,.dpt-select:focus-visible{outline:2px solid var(--dpt-accent,#3370ff);outline-offset:1px}
.dpt-field{display:flex;gap:6px;margin-top:8px}
.dpt-input,.dpt-select{flex:1;min-width:0;box-sizing:border-box;height:28px;padding:0 8px;border:1px solid var(--dpt-line);border-radius:8px;background:var(--dsw-alias-bg-base,#fff);color:inherit;font:inherit;font-size:12px}
.dpt-btn-block{display:flex;width:100%}
.dpt-side-hint[data-tone="warn"]{color:var(--dsw-alias-state-warn-primary,#b45309)}
.dpt-tool-failures{margin:0 0 8px;padding:8px 10px;border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 10%,transparent);font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary,#4a5565)}
.dpt-tool-failures p{margin:0 0 4px}
.dpt-tool-failures ul{margin:0;padding-left:16px}
.dpt-tool-failures code{font-family:var(--ds-font-family-code,ui-monospace,monospace)}
.dpt-side-note{margin:6px 0 0;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,#667085)}
.dpt-settings .dpt-skill-list{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px;min-width:0}
.dpt-settings .dpt-skill-row{display:flex;align-items:flex-start;gap:10px;min-width:0;max-width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--dpt-line);border-radius:8px}
.dpt-settings .dpt-skill-main{flex:1;min-width:0;max-width:100%}
.dpt-settings .dpt-skill-name{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;font-size:12.5px}
.dpt-settings .dpt-skill-name code{font-size:12px;padding:0 2px;overflow-wrap:anywhere}
.dpt-settings .dpt-skill-source{font-size:10.5px;line-height:16px;color:var(--dsw-alias-label-tertiary,#667085);border:1px solid currentColor;border-radius:999px;padding:0 6px;white-space:nowrap}
.dpt-settings .dpt-skill-desc{margin:3px 0 0;font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-secondary,#475467);white-space:normal;overflow-wrap:anywhere;word-break:break-word}
.dpt-settings .dpt-skill-filter{width:100%;max-width:100%;box-sizing:border-box;margin-top:8px;padding:6px 8px;font-size:12px;border:1px solid var(--dpt-line);border-radius:8px;background:transparent;color:inherit}
.dpt-side-note[data-tone="ok"]{color:var(--dsw-alias-state-success-primary,#0f7a4f)}
.dpt-side-note[data-tone="error"]{color:var(--dsw-alias-state-error-primary,#c4321f)}
.dpt-agents-list{list-style:none;margin:0;padding:0;overflow:visible;min-height:0}
.dpt-agent{display:flex;align-items:flex-start;gap:10px;width:100%;box-sizing:border-box;padding:7px 8px 7px calc(8px + var(--dpt-depth,0) * 14px);border:0;border-radius:10px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color 120ms}
.dpt-agent:hover:not(:disabled){background:color-mix(in srgb,var(--dpt-accent) 7%,transparent)}
.dpt-agent:disabled{cursor:default}
.dpt-agent-dot{flex:none;width:8px;height:8px;margin-top:6px;border-radius:50%;background:var(--dsw-alias-label-tertiary,#98a2b3)}
.dpt-agent[data-state="running"] .dpt-agent-dot,.dpt-capsule[data-state="running"] .dpt-agent-dot,.dpt-job[data-state="running"] .dpt-agent-dot{background:var(--dpt-accent,#3370ff);box-shadow:0 0 6px 2px color-mix(in srgb,var(--dpt-accent,#3370ff) 60%,transparent)}
${ON} .dpt-capsule[data-state="running"] .dpt-agent-dot,${ON} .dpt-agent[data-state="running"] .dpt-agent-dot{animation:dpt-dot-flash 1.2s ease-in-out infinite}
@keyframes dpt-dot-flash{0%,100%{opacity:1}50%{opacity:.35}}
.dpt-agent[data-state="completed"] .dpt-agent-dot,.dpt-job[data-state="completed"] .dpt-agent-dot{background:var(--dsw-alias-state-success-primary,#0f7a4f)}
.dpt-job[data-state="stopping"] .dpt-agent-dot,.dpt-job[data-state="killed"] .dpt-agent-dot{background:var(--dsw-alias-state-warn-primary,#b45309)}
.dpt-job[data-state="failed"] .dpt-agent-dot{background:var(--dsw-alias-state-error-primary,#c4321f)}
.dpt-side-effects .dpt-side-label{align-items:center}
.dpt-jobs-list{display:grid;gap:4px;list-style:none;padding:0;margin:0}
.dpt-job{display:flex;align-items:center;gap:8px;min-height:26px;padding:0 6px;border-radius:6px;font-size:12px;animation:dpt-row-in 180ms var(--dpt-ease,ease) both}
.dpt-job .dpt-agent-dot{margin-top:0}
.dpt-job .dpt-agent-name{flex:1;min-width:0;font-family:var(--ds-font-family-code,ui-monospace,Consolas,monospace);font-size:11.5px;font-weight:400}
.dpt-job:hover{background:color-mix(in srgb,var(--dpt-accent) 6%,transparent)}
.dpt-jobs-more{padding:2px 6px 0;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,#667085)}
.dpt-jobs-recent{margin-top:4px;padding-top:4px;border-top:1px dashed var(--dpt-line)}
.dpt-jobs-recent .dpt-job{animation:none}
.dpt-side-count{font-size:11px;font-weight:400;line-height:18px;color:var(--dsw-alias-label-tertiary,#667085)}
.dpt-side-count:hover,.dpt-side-count[aria-expanded="true"]{color:var(--dpt-accent,#3370ff)}
.dpt-agent{animation:dpt-row-in 180ms var(--dpt-ease,ease) both}
@keyframes dpt-row-in{from{opacity:0}to{opacity:1}}
.dpt-agent-main{flex:1;min-width:0;display:flex;flex-direction:column}
.dpt-agent-name{font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-side-agents .dpt-agent{align-items:center}
.dpt-side-agents .dpt-agent-dot{margin-top:0}
.dpt-side-agents .dpt-agent-name{flex:1;min-width:0}
.dpt-agent-duration{flex:none;min-width:4.2em;margin-left:auto;font-size:11px;text-align:right;color:var(--dsw-alias-label-tertiary,#667085);font-variant-numeric:tabular-nums;white-space:nowrap}
.dpt-job[data-state="completed"] .dpt-agent-duration{color:var(--dsw-alias-state-success-primary,#0f7a4f)}
.dpt-job[data-state="failed"] .dpt-agent-duration{color:var(--dsw-alias-state-error-primary,#c4321f)}
.dpt-agent-meta{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,#667085);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-capsule-row{display:flex;flex-direction:column;align-items:flex-end;padding:4px 2px 0}
.dpt-capsule{display:inline-flex;align-items:center;gap:8px;max-width:100%;height:26px;padding:0 11px;box-sizing:border-box;border-radius:999px;border:1px solid var(--dpt-line);background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-label-secondary,#4a5565);font:inherit;font-size:12px;cursor:pointer;transition:border-color 120ms,color 120ms}
.dpt-capsule>span:last-child{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-capsule:hover,.dpt-capsule[aria-expanded="true"]{color:var(--dsw-alias-label-primary,#101828);border-color:color-mix(in srgb,var(--dpt-accent) 40%,transparent)}
.dpt-capsule .dpt-agent-dot{margin-top:0}
.dpt-capsule-row>.dpt-panel{align-self:stretch}
.dpt-capsule-row:not([data-placement="dock"]){display:none}
.dpt-capsule[data-compact]{height:28px;max-width:200px;padding:0 10px;gap:6px;flex:none}
.dpt-sidecar{position:fixed;z-index:20;display:flex;flex-direction:column;box-sizing:border-box;background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-label-primary,#101828);border-left:1px solid var(--dpt-line);overflow:hidden}
.dpt-sidecar[data-floating]{border:1px solid var(--dpt-line);border-radius:12px;box-shadow:0 4px 20px #0002}
.dpt-sidecar-head{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--dpt-line);font-size:13px}
.dpt-sidecar-head h3{margin:0;font:inherit;font-weight:600}
.dpt-sidebar-panel{box-sizing:border-box;display:flex;flex-direction:column;height:100%;min-height:0;padding:0 4px}
.dpt-sidebar-panel .dpt-panel{flex:1;height:auto;overflow:hidden}
.dpt-sidecar .dpt-panel{flex:1;height:auto;overflow:hidden}
.dpt-sidecar .dpt-side-body{padding-bottom:var(--dpt-inset-bottom,0px)}
.dpt-resize{position:absolute;left:0;top:0;bottom:0;z-index:1;width:6px;cursor:col-resize;touch-action:none;-webkit-app-region:no-drag;outline:none}
.dpt-resize::after{content:"";position:absolute;left:0;top:0;bottom:0;width:2px;background:transparent;transition:background-color 120ms}
.dpt-resize:hover::after,.dpt-resize:focus-visible::after,.dpt-resize[data-active]::after{background:color-mix(in srgb,var(--dpt-accent,#3370ff) 55%,transparent)}
body[data-dpt-resizing],body[data-dpt-resizing] *{cursor:col-resize!important;user-select:none!important}
[data-conversation-region="chat"][data-dpt-panel-open]{margin-right:var(--dpt-panel-width,280px)!important}
.dpt-tab-title{display:inline-flex;align-items:center;gap:6px}
.dpt-tab-title::before,.dpt-panel-mark::before{content:"";width:8px;height:8px;border-radius:50%;background:linear-gradient(135deg,var(--dpt-brand-light,#7fb0ff),var(--dpt-accent,#3370ff))}
.dpt-settings{display:grid;gap:22px;width:100%;max-width:640px;min-width:0;grid-template-columns:minmax(0,1fr);overflow-wrap:anywhere;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary,#101828)}
.dpt-settings h3{margin:0 0 10px;font-size:14px;line-height:20px;font-weight:600}
.dpt-settings>section,.dpt-settings-panel>section{min-width:0}
.dpt-settings-panel{display:grid;gap:22px;min-width:0}
.dpt-settings-panel[hidden]{display:none}
.ev-settings{max-width:760px;gap:16px}
.ev-settings .dpt-settings-tabs{flex-wrap:wrap;gap:4px;padding:4px}
.ev-settings .dpt-settings-tabs .dpt-seg-btn{flex:1 0 auto;min-height:32px;height:auto;padding:5px 10px;white-space:normal}
.ev-settings .dpt-settings-panel{gap:18px}
.ev-settings .dpt-feature,.ev-settings [data-evolve-key]{scroll-margin-top:88px}
.ev-settings :is(input,select,button){box-sizing:border-box;max-width:100%}
.ev-settings :is(input,select,button,[tabindex]):focus-visible{outline:2px solid var(--dpt-accent,#3370ff);outline-offset:2px}
.ev-lookup>input{font:inherit;width:100%;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);color:inherit;padding:8px 10px}
.ev-results{display:grid;max-height:220px;overflow:auto;padding:4px;gap:2px}
.ev-results>button{background:transparent;color:inherit;font:inherit;display:flex;align-items:baseline;justify-content:space-between;gap:4px 12px;flex-wrap:wrap;text-align:start;cursor:pointer;padding:7px 8px;border:0;border-radius:6px}
.ev-results>button:is(:hover,:focus-visible){background:color-mix(in srgb,var(--dpt-accent,#3370ff) 12%,transparent)}
.ev-results code{font-size:12px;color:var(--dsw-alias-label-secondary);white-space:normal;overflow-wrap:anywhere}
.dpt-settings .dpt-side-section{padding:0}
.dpt-settings .dpt-side-section+.dpt-side-section{border:0;padding:0}
.dpt-settings-row{display:flex;align-items:center;justify-content:space-between;gap:16px;min-width:0;flex-wrap:wrap}
.dpt-settings-row>*{min-width:0}
.dpt-settings-row p{overflow-wrap:anywhere}
.dpt-diag{margin:8px 0 0;padding:10px 12px;max-height:220px;overflow:auto;border-radius:10px;border:1px solid var(--dpt-line);font:11px/16px var(--ds-font-family-code,ui-monospace,monospace);white-space:pre-wrap;word-break:break-word}
.dpt-files{display:grid;gap:1px;list-style:none;margin:0;padding:0}
.dpt-file{display:flex;align-items:center;gap:6px;min-width:0;height:22px;padding:0 6px;border-radius:6px;font-size:12px;line-height:18px}
.dpt-file-open{box-sizing:border-box;width:100%;border:0;background:transparent;color:inherit;font-family:inherit;text-align:left;cursor:pointer}
.dpt-file:hover{background:color-mix(in srgb,var(--dpt-accent) 6%,transparent)}
.dpt-file-name{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11.5px}
.dpt-file-meta{flex:none;max-width:45%;font-size:11px;color:var(--dsw-alias-label-tertiary,#667085);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-file[data-kind="presented"] .dpt-file-name{color:var(--dpt-accent,#3370ff)}
.dpt-files-more{padding:0 6px}
.dpt-files-more summary{cursor:pointer;height:22px;font-size:11px;line-height:22px;color:var(--dsw-alias-label-tertiary,#667085)}
.dpt-host .dpt-agent-dot{width:6px;height:6px;margin-top:0}
.dpt-host[data-state="ok"] .dpt-agent-dot{background:var(--dsw-alias-state-success-primary,#0f7a4f)}
.dpt-host[data-state="failed"] .dpt-agent-dot{background:var(--dsw-alias-state-error-primary,#c4321f)}
.dpt-ssh-actions{display:flex;gap:6px;padding:2px 6px 6px}
.dpt-ssh-actions .dpt-link{font-size:11px}
[data-chat-flow-kind="command"]:has([data-dpt-hidden-command]){display:none!important}
.dpt-command-error{padding:4px 2px;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary,#c4321f)}
@keyframes dpt-rise{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.dpt-card,.dpt-panel,.dpt-capsule,.dpt-agent-dot,.dpt-switch,.dpt-switch-thumb,.dpt-job,.dpt-agent{animation:none!important;transition:none!important}}
`;
    // The effects restyle a few host elements only. Toggling them never touches a design token, font or
    // inherited value, so switching conversations restyles those elements and not the whole page (#17).
    const THEME_CSS = `
:root{--dpt-dur-fast:120ms;--dpt-dur-base:200ms;--dpt-ease-out:cubic-bezier(0.22,1,0.36,1);--dpt-brand:#3370ff;--dpt-brand-light:color-mix(in srgb,var(--dpt-brand) 70%,#7fd0ff)}
${DARK}{--dpt-brand:#5b8cff}
${ON} ${COMPOSER}{position:relative;box-shadow:0 10px 30px rgba(16,24,40,0.07),0 2px 6px rgba(16,24,40,0.05);transition:border-color var(--dpt-dur-base) var(--dpt-ease-out),box-shadow var(--dpt-dur-base) var(--dpt-ease-out)}
${ON_DARK} ${COMPOSER}{box-shadow:0 10px 30px rgba(0,0,0,0.45),0 2px 6px rgba(0,0,0,0.35)}
${ON} ${COMPOSER}::before{content:"";position:absolute;inset:-1px;border-radius:inherit;padding:1.5px;pointer-events:none;background:linear-gradient(115deg,var(--dpt-brand),var(--dpt-brand-light),var(--dpt-brand),var(--dpt-brand-light));background-size:300% 100%;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;opacity:0;transition:opacity var(--dpt-dur-base) var(--dpt-ease-out)}
${ON} ${COMPOSER}:focus-within::before{opacity:1}
${ON} ${COMPOSER}::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;box-shadow:0 0 0 4px color-mix(in srgb,var(--dpt-brand) 22%,transparent),0 0 44px 10px color-mix(in srgb,var(--dpt-brand) 46%,transparent),0 14px 44px color-mix(in srgb,var(--dpt-brand) 22%,transparent);transition:opacity var(--dpt-dur-base) var(--dpt-ease-out)}
${ON}:not([data-dpt-busy]) ${COMPOSER}:focus-within{box-shadow:0 0 0 4px color-mix(in srgb,var(--dpt-brand) 10%,transparent),0 14px 38px color-mix(in srgb,var(--dpt-brand) 16%,transparent) !important}
${ON} ${COMPOSER}:hover:not(:focus-within){background-image:radial-gradient(360px circle at var(--dpt-mx,50%) var(--dpt-my,50%),color-mix(in srgb,var(--dpt-brand) 7%,transparent),transparent 70%)}
@keyframes dpt-sheen{from{background-position:0% 0}to{background-position:300% 0}}
${ON} [data-dpt-send]:not(:disabled):not([aria-disabled="true"]){background-image:linear-gradient(135deg,var(--dpt-brand-light),var(--dpt-brand)) !important;color:#fff !important;box-shadow:0 4px 14px color-mix(in srgb,var(--dpt-brand) 38%,transparent);transition:transform 160ms var(--dpt-ease-out),box-shadow 160ms var(--dpt-ease-out),filter var(--dpt-dur-fast) var(--dpt-ease-out) !important}
${ON} [data-dpt-send]:not(:disabled):not([aria-disabled="true"]):hover{transform:translateY(-1px);box-shadow:0 8px 20px color-mix(in srgb,var(--dpt-brand) 46%,transparent);filter:saturate(1.08)}
${ON} [data-dpt-send]:not(:disabled):not([aria-disabled="true"]):active{transform:translateY(0) scale(0.94);transition-duration:60ms}
${ON} ${BUBBLE}{background-image:linear-gradient(90deg,color-mix(in srgb,var(--dpt-brand) 20%,transparent),color-mix(in srgb,var(--dpt-brand) 7%,transparent)) !important;background-color:transparent !important;color:var(--dsw-alias-label-primary) !important;border-radius:18px 18px 6px 18px !important;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dpt-brand) 16%,transparent)}
// Only a bubble that arrives while the transcript is already on screen animates; a re-mount (page switch, conversation swap) tags nothing and so replays no animation.
${ON} ${BUBBLE}[data-dpt-anim]{animation:dpt-bubble-rise var(--dpt-dur-base) var(--dpt-ease-out) both}
${ON} ${BUBBLE} *{color:inherit}
@keyframes dpt-bubble-rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
${ON} [data-chat-flow-kind="assistant-step"]{font-size:15px}
${ON} [data-chat-flow-kind="assistant-step"] :is(p,li){line-height:28px}
${ON} [data-chat-flow-kind="assistant-step"] p{margin-block:12px}
${ON} [data-chat-flow-kind="assistant-step"] pre{border-radius:14px;border:1px solid var(--dsw-alias-border-l1);box-shadow:0 1px 2px rgba(16,24,40,0.04)}
${ON} [data-chat-flow-kind="assistant-step"] blockquote{border-radius:0 10px 10px 0}
${ON} [data-row-key^="session:"][role="treeitem"]{transition:background-color var(--dpt-dur-fast) var(--dpt-ease-out),color var(--dpt-dur-fast) var(--dpt-ease-out)}
${ON} [data-row-key^="session:"][role="treeitem"]:hover{background-color:color-mix(in srgb,var(--dpt-brand) 7%,transparent)}
${ON} [data-row-key^="session:"][role="treeitem"]:hover:not(:is([aria-selected="true"],[aria-current="true"],[data-selected="true"],.ld-row-selected)){background-image:radial-gradient(160px circle at var(--dpt-mx,50%) var(--dpt-my,50%),color-mix(in srgb,var(--dpt-brand) 18%,transparent),transparent 72%)}
${ON} [data-row-key^="session:"][role="treeitem"]:is([aria-selected="true"],[aria-current="true"],[data-selected="true"],.ld-row-selected){background-image:linear-gradient(90deg,color-mix(in srgb,var(--dpt-brand) 15%,transparent),color-mix(in srgb,var(--dpt-brand) 3%,transparent));font-weight:500}
${ON}[data-dpt-busy] ${COMPOSER}::before{opacity:1;padding:2.5px;animation:dpt-sheen 1.6s linear infinite}
${ON}[data-dpt-busy] ${COMPOSER}{border-color:color-mix(in srgb,var(--dpt-brand) 55%,transparent) !important}
${ON}[data-dpt-busy] ${COMPOSER}::after{animation:dpt-glow 1.9s ease-in-out infinite}
@keyframes dpt-glow{0%,100%{opacity:.3}50%{opacity:1}}
${ON} ${COMPOSER}[data-dpt-done]{animation:dpt-done 900ms var(--dpt-ease-out) 1}
@keyframes dpt-done{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--dpt-brand) 60%,transparent)}100%{box-shadow:0 0 0 26px color-mix(in srgb,var(--dpt-brand) 0%,transparent)}}
${ON}[data-dpt-busy] [data-dpt-send]{position:relative}
${ON}[data-dpt-busy] [data-dpt-send]::after{content:"";position:absolute;inset:-4px;border-radius:50%;padding:2.5px;pointer-events:none;background:conic-gradient(from 0deg,transparent 0 40%,var(--dpt-brand-light) 70%,#fff 100%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:dpt-spin 1.1s linear infinite}
@keyframes dpt-spin{to{transform:rotate(360deg)}}
.dpt-ripple{position:fixed;z-index:2147483000;pointer-events:none;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:2px solid color-mix(in srgb,var(--dpt-brand,#3370ff) 75%,transparent);background:radial-gradient(circle,color-mix(in srgb,var(--dpt-brand,#3370ff) 45%,transparent),color-mix(in srgb,var(--dpt-brand,#3370ff) 12%,transparent) 60%,transparent 72%);animation:dpt-ripple 650ms cubic-bezier(.22,1,.36,1) forwards}
@keyframes dpt-ripple{0%{transform:scale(.3);opacity:1}100%{transform:scale(7);opacity:0}}
.dpt-fx{position:fixed;left:0;top:0;z-index:2147482000;pointer-events:none;-webkit-app-region:initial!important}
@keyframes dpt-card-fade{from{opacity:0}to{opacity:1}}
.dpt-cc[data-family]{animation-name:dpt-card-fade}
.dpt-cc{--cc-surface:var(--dsw-static-neutral-50,#f8f9fb);--cc-raised:var(--dsw-alias-bg-base,#fff);--cc-line:var(--dsw-alias-border-l1,#e6e9ef);--cc-ink:var(--dsw-alias-label-primary,#101828);--cc-ink-2:var(--dsw-alias-label-secondary,#4a5565);--cc-ink-3:var(--dsw-alias-label-tertiary,#667085);--cc-track:color-mix(in srgb,var(--cc-ink) 8%,transparent);--cc-s1:#2a78d6;--cc-s2:#eb6834;--cc-s3:#1baf7a;--cc-s4:#eda100;--cc-s5:#e87ba4;--cc-good:#0ca30c;--cc-warn:#fab219;--cc-bad:#d03b3b;--cc-accent:var(--cc-s1);position:relative;box-sizing:border-box;width:100%;border:.5px solid var(--dsw-alias-border-l2,#d9dee7);border-radius:14px;background:var(--cc-surface);color:var(--cc-ink);font-size:13px;line-height:20px;overflow:hidden;animation:dpt-rise 220ms var(--dpt-ease,cubic-bezier(.22,1,.36,1)) both}
${DARK} .dpt-cc{--cc-surface:var(--dsw-static-neutral-850,#1b1f27);--cc-raised:color-mix(in srgb,#fff 4%,var(--cc-surface));--cc-track:color-mix(in srgb,#fff 10%,transparent);--cc-s1:#3987e5;--cc-s2:#d95926;--cc-s3:#199e70;--cc-s4:#c98500;--cc-s5:#d55181}
.dpt-cc[data-tone="success"]{--cc-accent:var(--cc-good)}.dpt-cc[data-tone="warn"]{--cc-accent:var(--cc-warn)}.dpt-cc[data-tone="danger"]{--cc-accent:var(--cc-bad)}
.dpt-cc::before{content:"";position:absolute;inset:0 0 auto;height:2px;background:linear-gradient(90deg,var(--cc-accent),transparent);opacity:.85}
.dpt-cc-head{display:flex;align-items:flex-start;gap:10px;padding:12px 14px 4px}
.dpt-cc-icon{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:color-mix(in srgb,var(--cc-accent) 13%,transparent);color:var(--cc-accent)}
.dpt-cc-titles{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;padding-top:1px}
.dpt-cc-title{font-size:14px;font-weight:600;line-height:20px;letter-spacing:-.005em;overflow-wrap:anywhere}
.dpt-cc-sub{font-size:12px;line-height:17px;color:var(--cc-ink-3);overflow-wrap:anywhere}
.dpt-cc-pill{flex:none;display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 8px;border-radius:999px;background:var(--cc-track);color:var(--cc-ink-2);font-size:11px;font-weight:500}
.dpt-cc-pill::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.dpt-cc-pill[data-phase="stopping"]::before{animation:dpt-pulse 1.1s ease-in-out infinite}
.dpt-cc-pill[data-phase="stopped"]{color:var(--cc-good)}.dpt-cc-pill[data-phase="failed"]{color:var(--cc-bad)}
.dpt-side-buttons{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.dpt-transfer{margin:8px 0 12px;font-size:13px;overflow-wrap:anywhere}.dpt-transfer summary{cursor:pointer;padding:5px 0}.dpt-transfer label{display:flex;gap:6px;align-items:center;padding:5px 0}.dpt-transfer input[type=file]{max-width:100%}.dpt-transfer ul{padding-inline-start:22px;max-height:240px;overflow:auto}.dpt-transfer .dpt-cc-actions{margin:8px 0;flex-wrap:wrap}.dpt-transfer p{margin:4px 0}
.dpt-mc{font-size:13px;line-height:1.5;color:var(--dsw-alias-label-primary,inherit);overflow-wrap:anywhere;min-width:0;display:flex;flex-direction:column;gap:7px;outline:none}
.dpt-mc-dialog{position:fixed;z-index:1000;max-width:calc(100vw - 16px);width:350px;max-height:70vh;overflow:auto;padding:14px}
.dpt-mc-line,.dpt-mc-switch,.dpt-mc label{display:flex;align-items:center;gap:7px;justify-content:space-between;min-width:0}
.dpt-mc .dpt-mc-switch{border:none;background:transparent;color:inherit;text-align:left;cursor:pointer;padding:4px 0;width:100%;font:inherit}
.dpt-mc .dpt-mc-switch span+span,.dpt-mc-muted,.dpt-mc small{font-size:12px;color:var(--dsw-alias-label-secondary,#808894)}
.dpt-mc p,.dpt-mc ul{margin:0}.dpt-mc ul{padding-inline-start:18px}.dpt-mc [role=alert]{color:var(--dsw-alias-label-error,#c04738)}
.dpt-mc-buttons,.dpt-mc-options{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.dpt-mc-options button{flex:1;cursor:pointer;min-width:76px;background:var(--dsw-alias-fill-tertiary,rgba(100,116,139,.08));border-radius:7px;border:1px solid transparent;color:inherit;min-height:28px;font:inherit;font-size:12px}
.dpt-mc-options [aria-pressed=true]{border-color:var(--dpt-accent,#5281da);background:rgba(82,129,218,.1)}
.dpt-mc input[type=search],.dpt-mc textarea,.dpt-mc select{box-sizing:border-box;padding:6px 8px;border-radius:7px;background:transparent;color:inherit;font:inherit;min-width:0;border:1px solid var(--dsw-alias-border-secondary,rgba(110,120,140,.3))}
.dpt-mc textarea{width:100%;resize:vertical;margin:6px 0}.dpt-mc-models{max-height:290px;overflow:auto}
.dpt-mc-models label{justify-content:flex-start;cursor:pointer;padding:4px 2px}.dpt-mc-models label>span{flex:1;min-width:0;overflow-wrap:anywhere}.dpt-mc input{accent-color:var(--dpt-accent,#5281da)}
.dpt-mc .dpt-mc-label{font-weight:600;margin:6px 0 3px;color:var(--dsw-alias-label-secondary,inherit)}
.dpt-mc-work{border-top:1px solid var(--dsw-alias-border-secondary,rgba(110,120,140,.25));padding:8px 0;display:grid;gap:5px}
.dpt-mc-state{font-size:12px;flex-shrink:0;color:var(--dpt-accent,#5281da)}.dpt-mc summary{cursor:pointer}.dpt-mc :disabled{opacity:.6;cursor:default}
.dpt-virtual{display:flex;flex-direction:column;gap:6px;margin-top:8px;padding:10px 12px;border:.5px solid var(--dpt-line,#e3e7ee);border-radius:10px;background:var(--dsw-static-neutral-50,#f8f9fb)}
${DARK} .dpt-virtual{background:var(--dsw-static-neutral-850,#1b1f27)}
.dpt-virtual-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dpt-virtual-title{font-size:13px;font-weight:600}
@keyframes dpt-spin-pulse{from{opacity:.35}to{opacity:1}}
.dpt-virtual-error{margin:0;font-size:12px;color:#d03b3b;overflow-wrap:anywhere}
.dpt-side-buttons .dpt-btn{flex:1 1 auto}
.dpt-side-section[data-compact]{padding-bottom:9px}
.dpt-side-section[data-compact]>.dpt-side-label{margin-bottom:0}
.dpt-side-tail{display:inline-flex;align-items:baseline;gap:10px;min-width:0}
.dpt-side-label .dpt-link{font-size:11px;font-weight:500;line-height:18px}
.dpt-side-label .dpt-link:disabled{opacity:.5;cursor:default}
.dpt-side-hint[data-tone="ok"]{color:var(--dsw-alias-state-success-primary,#0f7a4f)}
.dpt-side-creative>.dpt-side-label{align-items:center}
.dpt-side-creative>.dpt-side-label>span[title]{cursor:help}
.dpt-virtual{gap:8px;margin-top:6px;padding:9px 10px}
.dpt-virtual-head{justify-content:flex-start}
.dpt-virtual-title{flex:1;min-width:0;font-size:12.5px;cursor:help;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-virtual-dot{flex:none;width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-label-tertiary,#98a2b3);opacity:.6}
.dpt-virtual-dot[data-state="running"]{background:#0ca30c;opacity:1;box-shadow:0 0 0 3px color-mix(in srgb,#0ca30c 18%,transparent)}
.dpt-virtual-dot[data-state="failed"]{background:#d03b3b;opacity:1}
.dpt-virtual-dot:is([data-state="preparing"],[data-state="installing"],[data-state="adding package"],[data-state="starting"],[data-state="restarting"],[data-state="stopping"]){background:var(--dpt-accent,#3370ff);opacity:1;animation:dpt-spin-pulse 1s ease-in-out infinite alternate}
.dpt-virtual .dpt-side-note{margin:0}
.dpt-virtual .dpt-side-buttons{margin-top:0}
.dpt-pv-polish{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dpt-pv-polish .dpt-seg{height:28px}
.dpt-pv-polishing{display:flex;align-items:center;gap:8px;margin:0;font-size:12px;color:var(--cc-ink-2)}
.dpt-pv-spinner{width:12px;height:12px;border-radius:50%;border:1.5px solid color-mix(in srgb,var(--cc-s1) 30%,transparent);border-top-color:var(--cc-s1);animation:dpt-spin .8s linear infinite}
.dpt-pv-editor[data-polishing] .dpt-pv-textarea{opacity:.65}
.dpt-pv-review{display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-radius:10px;border:.5px solid color-mix(in srgb,var(--cc-s1) 35%,var(--cc-line));background:color-mix(in srgb,var(--cc-s1) 4%,var(--cc-raised))}
.dpt-pv-review-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.dpt-pv-review-title{font-size:12.5px;font-weight:600}
.dpt-pv-review .dpt-pv-item{grid-template-columns:34px minmax(0,1fr) auto}
.dpt-pv-note{font-size:11.5px;line-height:16px;color:var(--cc-ink-3)}
.dpt-pv-take{flex:none;align-self:center}
.dpt-pv-take .dpt-seg-btn{padding:0 8px;font-size:11.5px}
.dpt-cc-pill[data-phase="archived"]{background:transparent;color:var(--cc-ink-3);padding:0}
.dpt-cc-pill[data-phase="archived"]::before{display:none}
.dpt-cc-pill[data-phase="question"]{color:var(--cc-s1);background:color-mix(in srgb,var(--cc-s1) 10%,transparent)}
.dpt-cc-pill[data-phase="question"]::before{animation:dpt-pulse 1.6s ease-in-out infinite}
.dpt-cc[data-archived]{background:transparent;border-style:dashed;border-color:var(--cc-line);animation:none}
.dpt-cc[data-archived]::before{opacity:.35}
.dpt-cc[data-archived] .dpt-cc-icon{background:var(--cc-track);color:var(--cc-ink-3)}
.dpt-cc[data-archived] .dpt-cc-option:not([aria-checked="true"]){opacity:.45}
.dpt-cc[data-archived] :is(.dpt-cc-option,.dpt-cc-input){cursor:default}
.dpt-cc-stub{align-self:flex-start;grid-column:1/-1;display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border:.5px dashed var(--cc-line,#e3e7ee);border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary,#667085);font:inherit;font-size:11.5px;cursor:pointer}
.dpt-cc-stub:hover{color:var(--dsw-alias-label-primary,#101828)}
.dpt-cc-stub::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.5}
.dpt-cc-stub-open{grid-column:1/-1;display:flex;flex-direction:column;gap:6px}
.dpt-cq{--cc-accent:var(--cc-s1)}
.dpt-cq .dpt-cq-icon{background:color-mix(in srgb,var(--cc-accent) 12%,transparent);color:var(--cc-accent)}
.dpt-cq-kicker,.dpt-cc-kicker{font-size:11px;line-height:15px;font-weight:600;letter-spacing:.04em;color:var(--cc-accent)}
.dpt-cc[data-archived] .dpt-cc-kicker{color:var(--cc-ink-3)}
.dpt-cq[data-answered] .dpt-cq-kicker,.dpt-cq[data-archived] .dpt-cq-kicker{color:var(--cc-ink-3)}
.dpt-cq-list{margin:0;padding:6px 14px 12px;list-style:none;display:flex;flex-direction:column;gap:14px}
.dpt-cq-item{display:flex;flex-direction:column;gap:8px}
.dpt-cq-prompt{margin:0;display:flex;align-items:baseline;gap:8px;font-size:13px;line-height:20px;font-weight:500}
.dpt-cq-num{flex:none;display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;background:var(--cc-track);color:var(--cc-ink-2);font-size:11px;font-weight:600;font-variant-numeric:tabular-nums}
.dpt-cq-optional{font-size:11px;font-weight:400;color:var(--cc-ink-3)}
.dpt-cq-text{box-sizing:border-box;width:100%;min-height:52px;padding:8px 10px;border-radius:8px;border:.5px solid var(--dsw-alias-border-l3,#c9d0db);background:var(--cc-raised);color:var(--cc-ink);font:inherit;font-size:13px;line-height:19px;resize:vertical}
.dpt-cq-text:focus{outline:2px solid color-mix(in srgb,var(--cc-s1) 55%,transparent);outline-offset:0;border-color:var(--cc-s1)}
.dpt-cq-answer{margin:0;padding-left:26px;font-size:13px;line-height:20px;color:var(--cc-ink-2);white-space:pre-wrap;overflow-wrap:anywhere}
.dpt-cq .dpt-cc-tags{padding-left:26px}
.dpt-tb-manage>summary,.dpt-skills>summary{cursor:pointer}
.dpt-tb-manage>summary{font-size:12px;padding:4px 8px}
.dpt-cc[data-readonly] .dpt-cc-body{padding-bottom:10px}
.dpt-tb{--cc-accent:var(--cc-s3)}
.dpt-tb-body{display:flex;flex-direction:column;gap:10px;padding:6px 14px 10px}
.dpt-tb-heading{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.dpt-tb-preview{font-size:11px;line-height:17px;border-radius:4px;padding:0 5px;background:var(--cc-track);color:var(--cc-ink-2)}
.dpt-tb-group{display:flex;flex-direction:column;gap:4px}
.dpt-tb-group-label{font-size:11px;line-height:15px;font-weight:600;letter-spacing:.04em;color:var(--cc-ink-3)}
.dpt-tb-items{display:flex;flex-direction:column;gap:2px;margin:0;padding:0;list-style:none}
.dpt-tb-item{display:grid;grid-template-columns:28px minmax(0,1fr) auto;align-items:baseline;column-gap:8px;padding:5px 8px;border-radius:8px;background:var(--cc-raised)}
.dpt-tb-item[data-check]{grid-template-columns:16px 28px minmax(0,1fr) auto}
.dpt-tb-id{font-size:11px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--cc-ink-3)}
.dpt-tb-main{display:flex;flex-direction:column;gap:1px;min-width:0}
.dpt-tb-text{overflow-wrap:anywhere}
.dpt-tb-item[data-status="done"] .dpt-tb-text{color:var(--cc-ink-3);text-decoration:line-through;text-decoration-color:color-mix(in srgb,var(--cc-ink-3) 60%,transparent)}
.dpt-tb-quote{font-size:11.5px;line-height:16px;color:var(--cc-ink-3);overflow-wrap:anywhere}
.dpt-tb-basis{font-size:11px;line-height:18px;padding:0 6px;border-radius:999px;background:var(--cc-track);color:var(--cc-ink-2);white-space:nowrap}
.dpt-tb-tools{display:flex;flex-wrap:wrap;gap:12px;padding-top:2px}
.dpt-tb .dpt-pv-link[data-danger]:hover{color:var(--cc-bad)}
.dpt-tb-edit{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.dpt-tb-edit .dpt-cc-input{flex:1;min-width:140px}
.dpt-tb-select{flex:0 0 auto!important;min-width:0!important}
.dpt-tb-msgs{display:flex;flex-direction:column;gap:6px;margin:2px 0 0;padding:8px 0 0;border-top:.5px solid var(--cc-line);list-style:none}
.dpt-tb-msg{display:flex;flex-direction:column;gap:4px}
.dpt-tb-msg-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12px;color:var(--cc-ink-2)}
.dpt-tb-msg-cover{color:var(--cc-ink-3);font-variant-numeric:tabular-nums}
.dpt-tb-unfiled{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:baseline}
.dpt-tb-unfiled-label{font-size:11px;font-weight:600;color:color-mix(in srgb,var(--cc-warn) 60%,var(--cc-ink))}
.dpt-tb-frag{font-size:12px;line-height:18px;padding:0 6px;border-radius:6px;background:color-mix(in srgb,var(--cc-warn) 12%,transparent);overflow-wrap:anywhere}
.dpt-tb-status{padding:0 14px}
.dpt-tb[data-compact]{margin-top:6px;animation:none}
@keyframes dpt-pulse{50%{opacity:.25}}
.dpt-cc-body{display:flex;flex-direction:column;gap:12px;padding:8px 14px 12px}
.dpt-cc-cap{display:flex;justify-content:space-between;gap:8px;margin:0 0 6px;font-size:11.5px;line-height:16px;color:var(--cc-ink-3)}
.dpt-cc-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:8px}
.dpt-cc-stat{display:flex;flex-direction:column;gap:2px;min-width:0;padding:10px 12px;border-radius:10px;background:var(--cc-raised);border:.5px solid var(--cc-line);box-shadow:inset 2px 0 0 var(--cc-tone,transparent)}
.dpt-cc-stat[data-tone="success"]{--cc-tone:var(--cc-good)}.dpt-cc-stat[data-tone="warn"]{--cc-tone:var(--cc-warn)}.dpt-cc-stat[data-tone="danger"]{--cc-tone:var(--cc-bad)}
.dpt-cc-stat-label{font-size:11.5px;line-height:16px;color:var(--cc-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-cc-stat-value{font-size:20px;line-height:26px;font-weight:600;letter-spacing:-.01em;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.dpt-cc-stat-foot{display:flex;flex-wrap:wrap;gap:6px;align-items:baseline;font-size:11.5px;line-height:16px;color:var(--cc-ink-3)}
.dpt-cc-delta{font-weight:500;color:var(--cc-ink-2)}
.dpt-cc-delta[data-tone="success"]{color:var(--cc-good)}.dpt-cc-delta[data-tone="danger"]{color:var(--cc-bad)}
.dpt-cc-rows{display:grid;grid-template-columns:minmax(64px,max-content) 1fr;gap:4px 14px;margin:0}
.dpt-cc-rows>dt{color:var(--cc-ink-3);font-size:12.5px}.dpt-cc-rows>dd{margin:0;min-width:0;overflow-wrap:anywhere;font-size:12.5px}
.dpt-cc-meter+.dpt-cc-meter{margin-top:8px}
.dpt-cc-meter-head{display:flex;justify-content:space-between;gap:8px;font-size:12px;line-height:18px;margin-bottom:4px}
.dpt-cc-meter-head>span:last-child{color:var(--cc-ink-2);font-variant-numeric:tabular-nums}
.dpt-cc-track{position:relative;height:6px;border-radius:999px;background:var(--cc-track);overflow:hidden}
.dpt-cc-fill{position:absolute;inset:0 auto 0 0;border-radius:inherit;background:var(--cc-fill,var(--cc-s1));transform-origin:left;animation:dpt-grow 520ms var(--dpt-ease,ease) both}
.dpt-cc [data-tone="success"]{--cc-fill:var(--cc-good)}.dpt-cc [data-tone="warn"]{--cc-fill:var(--cc-warn)}.dpt-cc [data-tone="danger"]{--cc-fill:var(--cc-bad)}.dpt-cc [data-tone="neutral"]{--cc-fill:color-mix(in srgb,var(--cc-ink) 38%,transparent)}
@keyframes dpt-grow{from{transform:scaleX(0)}}
.dpt-cc-bars{display:grid;grid-template-columns:minmax(56px,max-content) 1fr max-content;gap:6px 10px;align-items:center;margin:0;padding:0;list-style:none}
.dpt-cc-bars>li{display:contents}
.dpt-cc-bar-label{font-size:12px;color:var(--cc-ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:160px}
.dpt-cc-bar-track{position:relative;height:14px}
.dpt-cc-bar{position:absolute;inset:0 auto 0 0;min-width:3px;border-radius:2px 4px 4px 2px;background:var(--cc-fill,var(--cc-s1));transform-origin:left;animation:dpt-grow 520ms var(--dpt-ease,ease) both;transition:filter 120ms}
.dpt-cc-bars>li:hover .dpt-cc-bar{filter:brightness(1.12)}
.dpt-cc-bars>li:hover .dpt-cc-bar-label{color:var(--cc-ink)}
.dpt-cc-bar-value{font-size:12px;color:var(--cc-ink);font-variant-numeric:tabular-nums;text-align:right}
.dpt-cc-chart{position:relative}
.dpt-cc-chart svg{display:block;width:100%;height:96px;overflow:visible}
.dpt-cc-grid{stroke:var(--cc-line);stroke-width:1;vector-effect:non-scaling-stroke}
.dpt-cc-line{fill:none;stroke:var(--cc-s1);stroke-width:2;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}
.dpt-cc-area{fill:var(--cc-s1);opacity:.1}
.dpt-cc-cross{stroke:var(--cc-ink-3);stroke-width:1;stroke-dasharray:2 3;vector-effect:non-scaling-stroke}
.dpt-cc-dot{position:absolute;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:var(--cc-s1);box-shadow:0 0 0 2px var(--cc-surface);pointer-events:none}
.dpt-cc-axis{display:flex;justify-content:space-between;margin-top:4px;font-size:11px;line-height:14px;color:var(--cc-ink-3)}
.dpt-cc-tip{position:absolute;z-index:2;transform:translate(-50%,calc(-100% - 10px));padding:4px 8px;border-radius:6px;background:var(--cc-ink);color:var(--cc-surface);font-size:11.5px;line-height:16px;white-space:nowrap;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.18)}
.dpt-cc-donut{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.dpt-cc-donut svg{flex:none;width:104px;height:104px}
.dpt-cc-seg{fill:none;stroke-width:14;transition:stroke-width 140ms var(--dpt-ease,ease),opacity 140ms}
.dpt-cc-donut[data-hover] .dpt-cc-seg{opacity:.35}.dpt-cc-donut .dpt-cc-seg[data-on]{opacity:1;stroke-width:17}
.dpt-cc-total{font-size:16px;font-weight:600;fill:var(--cc-ink)}.dpt-cc-total-sub{font-size:9px;fill:var(--cc-ink-3)}
.dpt-cc-legend{flex:1;min-width:150px;display:flex;flex-direction:column;gap:3px;margin:0;padding:0;list-style:none}
.dpt-cc-legend>li{display:grid;grid-template-columns:10px 1fr max-content max-content;gap:8px;align-items:center;padding:2px 6px;margin:0 -6px;border-radius:6px;font-size:12px;cursor:default}
.dpt-cc-legend>li[data-on]{background:var(--cc-track)}
.dpt-cc-swatch{width:10px;height:10px;border-radius:3px}
.dpt-cc-legend .dpt-cc-pct{min-width:38px;text-align:right;color:var(--cc-ink-3);font-variant-numeric:tabular-nums}
.dpt-cc-steps{margin:0;padding:0;list-style:none;display:flex;flex-direction:column}
.dpt-cc-step{position:relative;display:grid;grid-template-columns:18px 1fr;gap:10px;padding-bottom:10px}
.dpt-cc-step:last-child{padding-bottom:0}
.dpt-cc-step:not(:last-child)::after{content:"";position:absolute;left:8.5px;top:20px;bottom:2px;width:1px;background:var(--cc-line)}
.dpt-cc-step[data-state="done"]:not(:last-child)::after{background:color-mix(in srgb,var(--cc-good) 45%,var(--cc-line))}
.dpt-cc-mark{display:grid;place-items:center;width:18px;height:18px;margin-top:1px;border-radius:50%;box-sizing:border-box;border:1.5px dashed color-mix(in srgb,var(--cc-ink-3) 70%,transparent);color:#fff}
:is([data-state="done"],[data-state="failed"],[data-state="active"])>.dpt-cc-mark{border-style:solid}
[data-state="done"]>.dpt-cc-mark{border-color:var(--cc-good);background:var(--cc-good)}
[data-state="failed"]>.dpt-cc-mark{border-color:var(--cc-bad);background:var(--cc-bad)}
[data-state="active"]>.dpt-cc-mark{border-color:var(--cc-s1);box-shadow:0 0 0 3px color-mix(in srgb,var(--cc-s1) 18%,transparent)}
[data-state="active"]>.dpt-cc-mark::after{content:"";width:6px;height:6px;border-radius:50%;background:var(--cc-s1);animation:dpt-pulse 1.4s ease-in-out infinite}
.dpt-cc-step-text{display:flex;flex-wrap:wrap;gap:2px 8px;align-items:baseline;min-width:0}
.dpt-cc-step-label{font-size:12.5px}[data-state="todo"] .dpt-cc-step-label{color:var(--cc-ink-2)}[data-state="active"] .dpt-cc-step-label{font-weight:600}
.dpt-cc-step-value{font-size:11.5px;color:var(--cc-ink-3)}
.dpt-cc-table-wrap{overflow-x:auto;border:.5px solid var(--cc-line);border-radius:10px;background:var(--cc-raised)}
.dpt-cc-table{width:100%;border-collapse:collapse;font-size:12.5px;line-height:18px}
.dpt-cc-table th{text-align:left;font-weight:500;font-size:11.5px;color:var(--cc-ink-3);padding:7px 10px;border-bottom:.5px solid var(--cc-line);white-space:nowrap}
.dpt-cc-table td{padding:7px 10px;border-bottom:.5px solid var(--cc-line);font-variant-numeric:tabular-nums}
.dpt-cc-table tr:last-child td{border-bottom:0}.dpt-cc-table tbody tr:hover td{background:var(--cc-track)}
.dpt-cc-table td:first-child{font-weight:500}
.dpt-cc-tags{display:flex;flex-wrap:wrap;gap:6px}
.dpt-cc-tag{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 9px;border-radius:999px;border:.5px solid var(--cc-line);background:var(--cc-raised);font-size:11.5px;color:var(--cc-ink-2)}
.dpt-cc-tag[data-tone]::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--cc-fill)}
.dpt-cc-text{margin:0;font-size:13px;line-height:20px;color:var(--cc-ink-2)}
.dpt-cc-callout{--cc-fill:var(--cc-s1);display:grid;grid-template-columns:16px 1fr;gap:9px;align-items:start;padding:9px 12px;border-radius:10px;background:color-mix(in srgb,var(--cc-fill) 10%,transparent);border:.5px solid color-mix(in srgb,var(--cc-fill) 28%,transparent);font-size:12.5px;line-height:19px}
.dpt-cc-callout>svg{margin-top:2px;color:var(--cc-fill)}
.dpt-cc-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:8px 14px 10px;border-top:.5px solid var(--cc-line);font-size:11.5px;line-height:16px;color:var(--cc-ink-3)}
.dpt-direct{box-sizing:border-box;margin:0;padding:6px 14px 10px;font-size:12px;line-height:16px;color:var(--dsw-alias-label-tertiary,#667085);overflow-wrap:anywhere}
.dpt-cc-note{flex:1;min-width:140px;margin:0;overflow-wrap:anywhere}
.dpt-cc-actions{display:flex;gap:6px;margin-left:auto}
.dpt-cc-btn{height:28px;padding:0 12px;border-radius:8px;border:.5px solid var(--dsw-alias-border-l3,#c9d0db);background:var(--cc-raised);color:var(--cc-ink);font:inherit;font-size:12px;font-weight:500;cursor:pointer;transition:background-color 120ms var(--dpt-ease,ease),opacity 120ms}
.dpt-cc-btn:hover:not(:disabled){background:var(--cc-track)}
.dpt-cc-btn[data-primary]{border-color:transparent;background:var(--cc-ink);color:var(--cc-surface)}
.dpt-cc-btn[data-primary]:hover:not(:disabled){background:color-mix(in srgb,var(--cc-ink) 86%,var(--cc-surface))}
.dpt-cc-btn[data-ghost]{border-color:transparent;background:transparent;color:var(--cc-ink-3)}
.dpt-cc-btn:disabled{opacity:.5;cursor:default}
.dpt-cc-btn:focus-visible{outline:2px solid var(--cc-s1);outline-offset:1px}
.dpt-cc-close{flex:none;display:grid;place-items:center;width:26px;height:26px;margin:-2px -6px 0 0;padding:0;border:0;border-radius:7px;background:transparent;color:var(--cc-ink-3);cursor:pointer;opacity:.7;transition:opacity 120ms,background-color 120ms}
.dpt-cc:hover .dpt-cc-close,.dpt-cc-close:focus-visible{opacity:1}.dpt-cc-close:hover:not(:disabled){background:var(--cc-track);color:var(--cc-ink)}.dpt-cc-close:focus-visible{outline:2px solid var(--cc-s1);outline-offset:1px}.dpt-cc-close:disabled{cursor:default}
.dpt-cc-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.dpt-cc-option{display:flex;align-items:flex-start;gap:9px;min-width:0;padding:9px 11px;border-radius:10px;border:.5px solid var(--cc-line);background:var(--cc-raised);color:var(--cc-ink);font:inherit;text-align:left;cursor:pointer;transition:border-color 120ms,background-color 120ms,box-shadow 120ms}
.dpt-cc-option:hover:not(:disabled){border-color:color-mix(in srgb,var(--cc-s1) 45%,var(--cc-line))}
.dpt-cc-option[aria-checked="true"]{border-color:var(--cc-s1);background:color-mix(in srgb,var(--cc-s1) 8%,var(--cc-raised));box-shadow:0 0 0 1px var(--cc-s1) inset}
.dpt-cc-option:disabled{cursor:default;opacity:.7}
.dpt-cc-option:focus-visible{outline:2px solid var(--cc-s1);outline-offset:1px}
.dpt-cc-option-mark{flex:none;width:14px;height:14px;margin-top:3px;box-sizing:border-box;border-radius:50%;border:1.5px solid var(--cc-ink-3);display:grid;place-items:center}
.dpt-cc-option[data-multiple] .dpt-cc-option-mark{border-radius:4px}
.dpt-cc-option[aria-checked="true"] .dpt-cc-option-mark{border-color:var(--cc-s1);background:var(--cc-s1);box-shadow:inset 0 0 0 2px var(--cc-raised)}
.dpt-cc-option[data-multiple][aria-checked="true"] .dpt-cc-option-mark{box-shadow:none;background:var(--cc-s1) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='m3.5 8.3 3 3 6-6.3' fill='none' stroke='white' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/10px no-repeat}
.dpt-cc-option-text{display:flex;flex-direction:column;min-width:0}
.dpt-cc-option-label{font-size:12.5px;line-height:18px;font-weight:500;overflow-wrap:anywhere}
.dpt-cc-option-hint{font-size:11.5px;line-height:16px;color:var(--cc-ink-3)}
.dpt-cc-field{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.dpt-cc-field>label{font-size:12.5px;color:var(--cc-ink-2)}
.dpt-cc-input-wrap{display:inline-flex;align-items:center;gap:6px}
.dpt-cc-input{height:30px;box-sizing:border-box;padding:0 10px;border-radius:8px;border:.5px solid var(--dsw-alias-border-l3,#c9d0db);background:var(--cc-raised);color:var(--cc-ink);font:inherit;font-size:13px;font-variant-numeric:tabular-nums;color-scheme:light dark}
.dpt-cc-input:focus{outline:2px solid color-mix(in srgb,var(--cc-s1) 60%,transparent);outline-offset:0;border-color:var(--cc-s1)}
.dpt-cc-input:disabled{opacity:.6}
.dpt-cc-input-unit{font-size:12px;color:var(--cc-ink-3)}
.dpt-cc-btn[data-danger]{color:var(--cc-bad);border-color:color-mix(in srgb,var(--cc-bad) 40%,transparent)}
.dpt-cc-btn[data-danger]:hover:not(:disabled){background:color-mix(in srgb,var(--cc-bad) 10%,transparent)}
.dpt-tb .dpt-cc-btn[data-danger],.dpt-tb .dpt-cc-btn[data-danger]:hover:not(:disabled){background:#fff;color:#bc302b;border-color:#efaaa6}
.dpt-tb .dpt-cc-btn[data-danger]:hover:not(:disabled){border-color:currentColor}
.dpt-cc-actions{flex-wrap:wrap;justify-content:flex-end}
.dpt-cards{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;box-sizing:border-box;width:100%;margin:4px 0 6px;container-type:inline-size}
.dpt-cards>.dpt-cc{grid-column:span 6;display:flex;flex-direction:column}
.dpt-cards>.dpt-cc[data-size="half"]{grid-column:span 3}
.dpt-cards>.dpt-cc[data-size="third"]{grid-column:span 2}
.dpt-cc>.dpt-cc-body{flex:1}
.dpt-cc[data-size="third"] .dpt-cc-stats{grid-template-columns:repeat(auto-fit,minmax(76px,1fr));gap:6px}
.dpt-cc[data-size="third"] .dpt-cc-stat{padding:8px 10px}
.dpt-cc[data-size="third"] .dpt-cc-stat-value{font-size:18px;line-height:24px}
@container (max-width:620px){.dpt-cards>.dpt-cc[data-size="third"]{grid-column:span 3}}
@container (max-width:579px){.dpt-cards>.dpt-cc[data-size]{grid-column:span 6}}
.dpt-pv{--cc-surface:var(--dsw-static-neutral-50,#f8f9fb);--cc-raised:var(--dsw-alias-bg-base,#fff);--cc-line:var(--dsw-alias-border-l1,#e6e9ef);--cc-ink:var(--dsw-alias-label-primary,#101828);--cc-ink-2:var(--dsw-alias-label-secondary,#4a5565);--cc-ink-3:var(--dsw-alias-label-tertiary,#667085);--cc-track:color-mix(in srgb,var(--cc-ink) 7%,transparent);--cc-s1:#2a78d6;--cc-good:#0ca30c;--cc-warn:#c98500;--cc-bad:#d03b3b;box-sizing:border-box;width:100%;align-self:stretch;flex:1 1 auto;min-height:0;overflow:auto;max-width:920px;margin:0 auto;padding:20px 20px 40px;color:var(--cc-ink);font-size:13px;line-height:20px;container-type:inline-size;isolation:isolate}
${DARK} .dpt-pv{--cc-surface:var(--dsw-static-neutral-850,#1b1f27);--cc-raised:color-mix(in srgb,#fff 4%,var(--cc-surface));--cc-track:color-mix(in srgb,#fff 9%,transparent);--cc-s1:#3987e5}
.dpt-pv-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap}
.dpt-pv-title{margin:0;font-size:18px;line-height:26px;font-weight:600;letter-spacing:-.01em}
.dpt-pv-sub{margin:2px 0 0;font-size:12px;color:var(--cc-ink-3);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.dpt-pv-intro{margin:10px 0 0;max-width:640px;font-size:12.5px;line-height:19px;color:var(--cc-ink-2)}
.dpt-pv-warn{margin:10px 0 0;font-size:12px;color:var(--cc-warn)}
.dpt-pv-group{margin-top:22px;display:flex;flex-direction:column;gap:10px}
.dpt-pv-tally{font-weight:400;color:var(--cc-ink-3);font-variant-numeric:tabular-nums}
.dpt-pv-cats{display:flex;flex-wrap:wrap;gap:6px}
.dpt-pv-cat{height:24px;padding:0 10px;border-radius:999px;border:.5px solid var(--cc-line);background:var(--cc-raised);color:var(--cc-ink-2);font:inherit;font-size:11.5px;cursor:pointer}
.dpt-pv-cat[aria-checked="true"]{border-color:var(--cc-s1);color:var(--cc-ink);box-shadow:0 0 0 .5px var(--cc-s1) inset}
.dpt-pv-cat:focus-visible{outline:2px solid var(--cc-s1);outline-offset:1px}
.dpt-pv-group-title{display:flex;align-items:center;gap:8px;margin:0;font-size:12px;font-weight:600;letter-spacing:.02em;color:var(--cc-ink-2)}
.dpt-pv-count{display:inline-grid;place-items:center;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:var(--cc-s1);color:#fff;font-size:11px}
.dpt-pv-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}
@container (max-width:640px){.dpt-pv-grid{grid-template-columns:minmax(0,1fr)}}
.dpt-pv-card:not(.dpt-cc),.dpt-pv-proposal{box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:14px 16px;border:.5px solid var(--dsw-alias-border-l2,#d9dee7);border-radius:12px;background:var(--cc-surface)}
.dpt-pv-proposal{background:var(--cc-raised);border-color:color-mix(in srgb,var(--cc-s1) 40%,var(--cc-line))}
.dpt-pv-card[data-kind="features"],.dpt-pv-card[data-kind="requirements"]{background:var(--cc-raised)}
.dpt-pv-grid>.dpt-pv-card:only-child{grid-column:1/-1}
.dpt-pv-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.dpt-pv-card-titles{display:flex;flex-direction:column;gap:1px;min-width:0}
.dpt-pv-card-title{font-size:14px;font-weight:600;line-height:20px;overflow-wrap:anywhere}
.dpt-pv-meta{font-size:11.5px;line-height:16px;color:var(--cc-ink-3)}
.dpt-pv-card-actions{display:flex;gap:12px;flex:none}
.dpt-pv-link{padding:0;border:0;background:none;color:var(--cc-ink-3);font:inherit;font-size:12px;cursor:pointer}
.dpt-pv-link:hover{color:var(--cc-ink)}
.dpt-pv-link:focus-visible,.dpt-pv-add:focus-visible,.dpt-pv-version:focus-visible{outline:2px solid var(--cc-s1);outline-offset:2px;border-radius:4px}
.dpt-pv-items{margin:0;padding:0;list-style:none;display:flex;flex-direction:column}
.dpt-pv-item{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:8px;align-items:start;padding:6px 0;border-top:.5px solid var(--cc-line)}
.dpt-pv-item:first-child{border-top:0;padding-top:0}
.dpt-pv-item .dpt-pv-link{opacity:0;transition:opacity 120ms}
.dpt-pv-item:hover .dpt-pv-link,.dpt-pv-item .dpt-pv-link:focus-visible{opacity:1}
.dpt-pv-id{padding-top:1px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;line-height:19px;color:var(--cc-ink-3)}
.dpt-pv-id[data-new]{color:var(--cc-s1)}
.dpt-pv-item-main{display:flex;flex-direction:column;gap:4px;min-width:0}
.dpt-pv-item-text{font-size:13px;line-height:20px;overflow-wrap:anywhere}
.dpt-pv-item[data-status="superseded"] .dpt-pv-item-text,.dpt-pv-item[data-status="done"] .dpt-pv-item-text{color:var(--cc-ink-3)}
.dpt-pv-status{align-self:flex-start;padding:0 7px;border-radius:999px;background:var(--cc-track);font-size:11px;line-height:18px;color:var(--cc-ink-2)}
.dpt-pv-item[data-diff="added"]{box-shadow:inset 2px 0 0 var(--cc-good)}
.dpt-pv-item[data-diff="changed"]{box-shadow:inset 2px 0 0 var(--cc-s1)}
.dpt-pv-item[data-diff="removed"]{box-shadow:inset 2px 0 0 var(--cc-bad)}
.dpt-pv-item[data-diff] .dpt-pv-id{padding-left:8px}
.dpt-pv-item[data-diff="removed"] .dpt-pv-item-text,.dpt-pv-old{color:var(--cc-ink-3);text-decoration:line-through;text-decoration-color:color-mix(in srgb,var(--cc-bad) 60%,transparent)}
.dpt-pv-old{font-size:12px;line-height:18px}
.dpt-pv-ask{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.dpt-pv-ask .dpt-cc-input{flex:1;min-width:160px}
.dpt-pv-editor{display:flex;flex-direction:column;gap:10px}
.dpt-pv-title-input{width:100%;font-weight:600}
.dpt-pv-textarea{box-sizing:border-box;width:100%;min-height:30px;padding:5px 9px;border-radius:8px;border:.5px solid var(--dsw-alias-border-l3,#c9d0db);background:var(--cc-raised);color:var(--cc-ink);font:inherit;font-size:13px;line-height:19px;resize:vertical}
.dpt-pv-textarea:focus{outline:2px solid color-mix(in srgb,var(--cc-s1) 55%,transparent);outline-offset:0;border-color:var(--cc-s1)}
.dpt-pv-editor .dpt-pv-item .dpt-pv-link{opacity:1;font-size:15px;line-height:28px}
.dpt-pv-add{align-self:flex-start;padding:4px 0;border:0;background:none;color:var(--cc-s1);font:inherit;font-size:12.5px;cursor:pointer}
.dpt-pv-editor-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-top:8px;border-top:.5px solid var(--cc-line)}
.dpt-pv-check{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--cc-ink-2);cursor:pointer}
.dpt-pv-check input{accent-color:var(--cc-s1)}
.dpt-pv-history{display:flex;flex-direction:column;gap:10px}
.dpt-pv-versions{display:flex;gap:6px;flex-wrap:wrap}
.dpt-pv-version{display:inline-flex;gap:6px;align-items:baseline;height:24px;padding:0 9px;border-radius:999px;border:.5px solid var(--cc-line);background:var(--cc-raised);color:var(--cc-ink-2);font:inherit;font-size:11.5px;cursor:pointer}
.dpt-pv-version span{color:var(--cc-ink-3)}
.dpt-pv-version[aria-selected="true"]{border-color:var(--cc-s1);color:var(--cc-ink)}
.dpt-pv-empty{margin-top:20px;padding:28px 24px;border:.5px dashed var(--dsw-alias-border-l3,#c9d0db);border-radius:12px;display:flex;flex-direction:column;align-items:flex-start;gap:4px}
.dpt-pv-empty .dpt-cc-actions{margin:12px 0 0}
.dpt-pv-empty-title{margin:0;font-size:14px;font-weight:600}
.dpt-pv-empty-line{margin:0;font-size:12.5px;color:var(--cc-ink-3)}
.dpt-pv .dpt-cc-actions{margin-left:0}
.dpt-sortable{position:relative;transition:opacity 120ms}
.dpt-sortable+.dpt-sortable>.dpt-side-section{border-top:1px solid var(--dpt-line);padding-top:10px}
.dpt-sortable[data-dragging]{opacity:.45}
.dpt-sortable[data-dragging] .dpt-grip{cursor:grabbing;opacity:1}
.dpt-sortable[data-drop]::before{content:"";position:absolute;left:14px;right:14px;height:2px;border-radius:2px;background:var(--dpt-accent,#3370ff);z-index:1}
.dpt-sortable[data-drop="before"]::before{top:-1px}
.dpt-sortable[data-drop="after"]::before{bottom:-1px}
.dpt-grip{position:absolute;left:1px;top:1px;z-index:1;display:grid;place-items:center;width:12px;height:18px;padding:0;border:0;border-radius:4px;background:none;color:var(--dsw-alias-label-tertiary,#667085);cursor:grab;opacity:0;touch-action:none;transition:opacity 120ms}
.dpt-sortable+.dpt-sortable>.dpt-grip{top:11px}
.dpt-sortable:hover>.dpt-grip,.dpt-grip:focus-visible{opacity:.8}
.dpt-grip:hover{opacity:1;background:var(--dsw-alias-interactive-bg-hover,rgba(16,24,40,.05))}
.dpt-grip:active{cursor:grabbing}
.dpt-grip:focus-visible{outline:2px solid var(--dpt-accent,#3370ff);outline-offset:1px}
.dpt-cc-errors{margin:0;padding:8px 14px 10px;border-top:.5px solid var(--cc-line);font-size:12px;line-height:18px;color:var(--cc-bad);list-style:none}
.dpt-cc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.dpt-cc[data-family="task"]{--cc-accent:var(--cc-s3)}
.dpt-cc[data-family="project"]{--cc-accent:var(--cc-s2)}
.dpt-cc[data-tone="neutral"]{--cc-accent:var(--cc-ink-3)}
.dpt-cc[data-family][data-tone="success"]{--cc-accent:var(--cc-good)}
.dpt-cc[data-family="sleep"]{--cc-accent:#8062d5}
.dpt-cc:not([data-archived]):not([data-bare]){border-color:color-mix(in srgb,var(--cc-accent) 24%,var(--cc-line));background:linear-gradient(155deg,color-mix(in srgb,var(--cc-accent) 8%,var(--cc-surface)),var(--cc-surface) 58%)}
.dpt-cc:not([data-archived])>.dpt-cc-head{padding:13px 15px 10px;background:color-mix(in srgb,var(--cc-accent) 6%,transparent);border-bottom:1px solid color-mix(in srgb,var(--cc-accent) 14%,transparent)}
.dpt-cc:not([data-archived]) .dpt-cc-option[aria-checked="true"]{box-shadow:inset 3px 0 var(--cc-accent);background:color-mix(in srgb,var(--cc-accent) 10%,var(--cc-raised))}
.dpt-cc-stat[data-tone="success"]{--tile:var(--cc-s3)}.dpt-cc-stat[data-tone="warn"]{--tile:var(--cc-warn)}.dpt-cc-stat[data-tone="danger"]{--tile:var(--cc-bad)}
.dpt-cc .dpt-cc-stat{background:color-mix(in srgb,var(--tile,var(--cc-accent)) 8%,var(--cc-raised))}
.dpt-cc .dpt-cc-stat-value{color:color-mix(in srgb,var(--tile,var(--cc-accent)) 53%,var(--cc-ink))}
.dpt-explorer,.dpt-explore-view{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-width:0}
.dpt-explore-tabs{display:flex;flex-wrap:wrap;gap:4px;padding:4px;border-radius:12px;background:var(--cc-track)}
.dpt-explore-tabs button,.dpt-explorer th button{appearance:none;cursor:pointer;border:none;background:none;color:var(--cc-ink-2);font:inherit}
.dpt-explore-tabs button{flex:1 1 auto;min-width:0;padding:7px 10px;border-radius:9px;overflow-wrap:anywhere}
.dpt-explore-tabs button[aria-pressed="true"]{color:var(--cc-ink);background:var(--cc-raised);box-shadow:0 1px 4px #1020501a;font-weight:600}
.dpt-explore-tabs button:hover,.dpt-explorer th button:hover{color:var(--cc-ink);text-decoration:underline}
.dpt-explore-range{display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:10px 12px;background:var(--cc-raised);border-radius:10px;font-variant-numeric:tabular-nums}
.dpt-explore-range input{flex:1 1 95px;min-width:0;accent-color:var(--cc-accent)}
.dpt-explorer .dpt-cc-input{margin-bottom:8px;width:100%;box-sizing:border-box}
.dpt-explorer th button{padding:2px 0;text-align:left}
.dpt-skill-required{font-size:11px;line-height:18px;color:var(--dsw-alias-label-secondary,#445268);background:color-mix(in srgb,var(--dpt-accent,#3370ff) 12%,transparent);padding:2px 7px;border-radius:7px}
@media (prefers-reduced-motion:no-preference){.dpt-explore-view{animation:dpt-rise 160ms ease-out both}}
@media (pointer:coarse){.dpt-explore-tabs button,.dpt-explorer th button,.dpt-explore-range input{min-height:42px}}
button.dpt-cc-pill{border:0;font:inherit;font-size:11px;font-weight:500;cursor:pointer}
button.dpt-cc-pill:hover{color:var(--cc-ink)}
button.dpt-cc-pill:focus-visible{outline:2px solid var(--cc-s1);outline-offset:1px}
.dpt-cc-pill[data-phase="task"]{color:var(--cc-s3);background:color-mix(in srgb,var(--cc-s3) 12%,transparent)}
.dpt-tb-check{display:grid;place-items:center;align-self:center;width:15px;height:15px;padding:0;border-radius:4px;border:1.5px solid var(--cc-ink-3);background:transparent;color:#fff;cursor:pointer}
.dpt-tb-check[aria-checked="true"]{border-color:var(--cc-s3);background:var(--cc-s3)}
.dpt-tb-check:disabled{cursor:default;opacity:.6}
.dpt-tb-check:focus-visible,.dpt-tb-more:focus-visible{outline:2px solid var(--cc-s1);outline-offset:1px}
.dpt-tb-item[data-check] .dpt-tb-id{align-self:center}
.dpt-tb-tail{display:inline-flex;align-items:center;gap:4px}
.dpt-tb-more{width:22px;height:20px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--cc-ink-3);font:inherit;font-size:13px;line-height:20px;letter-spacing:1px;cursor:pointer;opacity:0;transition:opacity 120ms}
.dpt-tb-item:hover .dpt-tb-more,.dpt-tb-item:focus-within .dpt-tb-more,.dpt-tb-more[aria-expanded="true"]{opacity:1}
.dpt-tb-more:hover{background:var(--cc-track);color:var(--cc-ink)}
@media (hover:none){.dpt-tb-more{opacity:1}}
.dpt-tb-basis[data-chip="done"]{background:color-mix(in srgb,var(--cc-s3) 14%,transparent);color:var(--cc-s3)}
.dpt-tb-basis[data-chip="pending"]{background:color-mix(in srgb,var(--cc-s1) 12%,transparent);color:var(--cc-s1)}
.dpt-tb-basis[data-chip="inferred"]{background:color-mix(in srgb,var(--cc-warn) 16%,transparent);color:color-mix(in srgb,var(--cc-warn) 55%,var(--cc-ink))}
.dpt-tb-basis[data-chip="declined"]{background:var(--cc-track);color:var(--cc-ink-3)}
.dpt-tb-item[data-outcome="declined"] .dpt-tb-text{color:var(--cc-ink-3);text-decoration:line-through}
.dpt-tb-meter{display:block;height:4px;margin:6px 14px 0;border-radius:999px;background:var(--cc-track);overflow:hidden}
.dpt-tb-meter>span{display:block;height:100%;border-radius:inherit;background:var(--cc-s3);transition:width 220ms var(--dpt-ease,ease)}
.dpt-tb-prog{display:flex;gap:3px}
.dpt-tb-prog>i{flex:1;height:4px;border-radius:2px;background:var(--cc-track)}
.dpt-tb-prog>i[data-s="ok"]{background:var(--cc-s3)}.dpt-tb-prog>i[data-s="no"]{background:color-mix(in srgb,var(--cc-ink-3) 45%,transparent)}
.dpt-tb-prog>i[data-s="now"]{background:var(--cc-s1)}.dpt-tb-prog>i[data-s="back"]{background:var(--cc-warn)}
.dpt-tb-focus{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:12px;background:var(--cc-raised);border:.5px solid color-mix(in srgb,var(--cc-s1) 40%,var(--cc-line))}
.dpt-tb-focus-meta{font-size:11.5px;line-height:16px;color:var(--cc-ink-3)}
.dpt-tb-quote-block{margin:0;padding-left:10px;border-left:2px solid var(--cc-line);font-size:12px;line-height:18px;color:var(--cc-ink-3);overflow-wrap:anywhere}
.dpt-tb-focus-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-top:2px;font-size:11.5px;line-height:16px;color:var(--cc-ink-3)}
.dpt-tb-chips{flex-direction:row;flex-wrap:wrap;gap:6px;padding-top:2px}
.dpt-tb-chips .dpt-cc-tag{display:inline-block;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:21px}
.dpt-tb-sources>summary{cursor:pointer;font-size:11.5px;line-height:18px;color:var(--cc-ink-3)}
.dpt-tb-sources[open]>summary{margin-bottom:6px}
.dpt-tb-sources .dpt-tb-msgs{border-top:0;padding-top:0}
.dpt-cards>.dpt-cc-stub,.dpt-cc-stub{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dpt-cc.dpt-pv-card .dpt-cc-body{gap:8px}
.dpt-cc.dpt-pv-card .dpt-pv-card-actions{margin-left:auto;padding-top:3px}
.dpt-cc.dpt-pv-editing{padding:14px 16px;gap:10px}
.dpt-cc.dpt-pv-editing::before{display:none}
.dpt-pv-single{grid-template-columns:minmax(0,1fr)}
.dpt-pv-status[data-state="done"]{background:color-mix(in srgb,var(--cc-good) 13%,transparent);color:var(--cc-good)}
.dpt-pv-item[data-status="dropped"] .dpt-pv-item-text{color:var(--cc-ink-3)}
.dpt-pv-group>.dpt-tb{margin-top:0}
.dpt-taskdock{box-sizing:border-box;width:calc(100% - var(--dsh-composer-side-clearance,0px) * 2 - var(--dsh-composer-dock-inset,0px) * 4);max-width:calc(var(--dsh-composer-card-max-width,100%) - var(--dsh-composer-dock-inset,0px) * 4);flex:0 1 auto;min-height:0;display:flex;flex-direction:column;margin:0 auto;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-base,#fff));backdrop-filter:var(--dsw-menu-backdrop-filter);box-shadow:var(--dsw-elevation-panel,0 4px 20px rgba(16,24,40,.12));color:var(--dsw-alias-label-primary,#101828);overflow:hidden;container-type:inline-size}
.dpt-taskdock-bar{display:flex;align-items:center;gap:6px;min-width:0}
.dpt-task-meter{height:3px;flex:none;background:var(--dsw-alias-border-l1,#e3e7ee)}
.dpt-task-meter>span{display:block;height:100%;background:var(--dsw-alias-state-success-primary,#0f7a4f)}
.dpt-taskdock-body .dpt-tb-item{background:var(--dsw-alias-bg-layer-2,#f5f7fa)}
.dpt-taskdock-body .dpt-tb-body{--cc-ink-3:var(--dsw-alias-label-tertiary,#667085);--cc-ink-2:var(--dsw-alias-label-secondary,#4a5565);--cc-track:var(--dsw-alias-border-l1,#e3e7ee);padding-top:12px}
.dpt-taskdock-head{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:6px 12px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dpt-taskdock-ctl{box-sizing:border-box;max-width:100%;flex-wrap:wrap;flex:none;display:inline-flex;align-items:center;gap:6px;padding-right:10px}
.dpt-taskdock-state{flex:none;display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 7px;border-radius:999px;font-size:11px;font-weight:600;line-height:20px;white-space:nowrap}
.dpt-taskdock-state[data-exec="active"]{background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#0f7a4f) 13%,transparent);color:var(--dsw-alias-state-success-primary,#0f7a4f)}
.dpt-taskdock-state[data-exec="paused"]{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#b45309) 16%,transparent);color:var(--dsw-alias-state-warn-primary,#b45309)}
.dpt-taskdock-state[data-exec="waiting"]{background:color-mix(in srgb,var(--dpt-accent,#3370ff) 14%,transparent);color:var(--dpt-accent,#3370ff)}
.dpt-taskdock-state[data-exec="stopped"]{background:color-mix(in srgb,var(--dsw-alias-label-tertiary,#667085) 16%,transparent);color:var(--dsw-alias-label-secondary,#4a5565)}
.dpt-taskdock-reason{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:4px 12px 6px;border-top:.5px solid var(--dsw-alias-border-l1,#e3e7ee);font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary,#4a5565)}
.dpt-taskdock-reason-text{flex:1 1 160px;min-width:0;overflow-wrap:anywhere}
.dpt-taskdock-reason-meta{flex:none;font-size:11px;color:var(--dsw-alias-label-tertiary,#667085)}
.dpt-taskdock-error{margin:0;padding:4px 12px 6px;border-top:.5px solid var(--dsw-alias-border-l1,#e3e7ee);font-size:11.5px;line-height:16px;color:var(--dsw-alias-state-error-primary,#c4321f)}
.dpt-task-ctrl-card{margin:0 10px 8px;padding:9px 11px;border-radius:10px;border:1px solid var(--dpt-line);background:color-mix(in srgb,var(--dpt-accent,#3370ff) 4%,var(--dsw-alias-bg-base,#fff));display:flex;flex-direction:column;gap:6px}
${DARK} .dpt-task-ctrl-card{background:color-mix(in srgb,var(--dpt-accent,#3370ff) 8%,var(--dsw-static-neutral-850,#1a1f29))}
.dpt-task-ctrl-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.dpt-task-ctrl-title{font-size:12px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dpt-task-ctrl-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
@container (max-width:440px){.dpt-taskdock-head{flex-wrap:wrap;gap:4px 8px}.dpt-taskdock-text{min-width:36px}.dpt-taskdock-bar{flex-wrap:wrap;padding-bottom:4px}.dpt-taskdock-ctl{width:100%;justify-content:flex-end;padding:0 12px 4px}}
.dpt-taskdock-head:focus-visible{outline:2px solid var(--dpt-accent,#3370ff);outline-offset:-2px;border-radius:var(--dsw-radius-lg,16px)}
.dpt-taskdock-lead{flex:none;display:grid;place-items:center;color:var(--dsw-alias-label-tertiary,#667085)}
.dpt-taskdock-label{flex:none;font-size:13px;font-weight:500;line-height:24px}
.dpt-taskdock-text{flex:1;min-width:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary,#4a5565);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-taskdock-progress{flex:none;font-size:13px;line-height:20px;color:var(--dsw-alias-label-tertiary,#667085);font-variant-numeric:tabular-nums}
.dpt-taskdock-progress[data-done]{color:var(--dsw-alias-state-success-primary,#0f7a4f)}
.dpt-taskdock-chevron{flex:none;display:grid;place-items:center;color:var(--dsw-alias-label-tertiary,#667085)}
.dpt-taskdock[data-open]{padding-bottom:calc(var(--dsh-composer-stack-gap,8px) + 3px)}
.dpt-taskdock-body{flex:1 1 auto;min-height:0;max-height:min(42vh,380px);overflow:auto;border-top:.5px solid var(--dsw-alias-border-l1,#e3e7ee)}
.dpt-wait{box-sizing:border-box;width:calc(100% - var(--dsh-composer-side-clearance,0px) * 2 - var(--dsh-composer-dock-inset,0px) * 4);max-width:calc(var(--dsh-composer-card-max-width,100%) - var(--dsh-composer-dock-inset,0px) * 4);display:flex;flex-direction:column;margin:0 auto;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-base,#fff));border:.5px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#3370ff) 35%,var(--dsw-alias-border-l1,#e3e7ee))}
.dpt-wait-head{display:flex;align-items:center;gap:8px;padding:6px 12px;font-size:13px;line-height:20px}
.dpt-wait-dot{flex:none;width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-brand-primary,#3370ff)}
.dpt-wait-title{flex:none;font-weight:500}
.dpt-wait-hint{flex:1;min-width:0;color:var(--dsw-alias-label-tertiary,#667085);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-wait-list{margin:0;padding:0 6px 6px;list-style:none;display:flex;flex-direction:column;gap:2px}
.dpt-wait-row{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:5px 8px;border:0;border-radius:10px;background:none;color:inherit;font:inherit;font-size:13px;text-align:left;cursor:pointer}
.dpt-wait-row:hover,.dpt-wait-row[aria-expanded="true"]{background:var(--dsw-alias-bg-hover,rgba(0,0,0,.04))}
.dpt-wait-kind{flex:none;font-size:11px;font-weight:600;color:var(--dsw-alias-brand-primary,#3370ff)}
.dpt-wait-name{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-wait-action{flex:none;font-size:12px;color:var(--dsw-alias-label-tertiary,#667085)}
.dpt-wait-card{max-height:min(48vh,440px);overflow:auto;padding:0 8px 8px}
.dpt-cq-group{flex:none;font-size:11px;line-height:18px;padding:0 6px;border-radius:999px;background:var(--cc-track);color:var(--cc-ink-2);font-weight:500}
.dpt-tk-lead{padding:4px 14px 0}
.dpt-cc .dpt-tk-host-warning{margin:8px 14px;padding:10px 12px;color:#b42318;background:#fff1f0;border-inline-start:3px solid currentColor;border-radius:6px;font-size:13px;line-height:1.6;font-weight:600;overflow-wrap:anywhere}
${DARK} .dpt-cc .dpt-tk-host-warning{color:#ffaaa4;background:#391d20}
.dpt-tk-revise{padding:0 14px 10px}
.dpt-tk-revise .dpt-cc-input{width:100%;box-sizing:border-box}
.dpt-tk-rows{margin:0;padding:6px 14px 10px;list-style:none;display:flex;flex-direction:column;gap:6px}
.dpt-tk-row{display:flex;flex-direction:column;gap:4px;padding:6px 8px;border-radius:8px;background:var(--cc-raised)}
.dpt-tk-row[data-skipped]{opacity:.55}
.dpt-tk-row[data-op="drop"]{background:color-mix(in srgb,var(--cc-bad) 8%,var(--cc-raised))}
.dpt-tk-pick{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12px}
.dpt-tk-op{font-size:11px;font-weight:600;color:var(--cc-accent)}
.dpt-tk-pair{display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:13px;line-height:19px}
.dpt-tk-before{color:var(--cc-ink-3);text-decoration:line-through;text-decoration-color:color-mix(in srgb,var(--cc-ink-3) 60%,transparent);overflow-wrap:anywhere}
.dpt-tk-after{overflow-wrap:anywhere}
.dpt-tk-row[data-op="add"] .dpt-tk-pair,.dpt-tk-row[data-op="remove"] .dpt-tk-pair{grid-template-columns:1fr}
.dpt-tk-quota{display:flex;align-items:center;gap:10px;font-size:12.5px}
.dpt-tk-quota .dpt-cc-input{width:90px}
.dpt-taskdock-progress[data-warn]{color:var(--dsw-alias-state-warning-primary,#b54708)}
.dpt-feature[data-depth="1"]{margin-left:16px}.dpt-feature[data-depth="2"]{margin-left:32px}.dpt-feature[data-depth="3"]{margin-left:48px}
.dpt-feature[data-blocked] .dpt-side-label,.dpt-feature[data-blocked] .dpt-side-note:not(.dpt-feature-blocked){opacity:.5}
.dpt-feature-blocked{margin:-4px 0 6px;font-size:11.5px}
.dpt-cc[data-bare]{border:0;border-radius:0;background:transparent;animation:none;overflow:visible}
.dpt-cc[data-bare]::before,.dpt-cc[data-bare]>.dpt-cc-head,.dpt-cc[data-bare]>.dpt-tb-meter{display:none}
.dpt-cc[data-bare]>.dpt-cc-body{padding-top:10px}
.dpt-cc[data-bare]>.dpt-cc-foot{position:sticky;bottom:0;z-index:1;background:var(--dsw-alias-bg-base,#fff)}
@media (max-width:520px){.dpt-cc-donut svg{width:88px;height:88px}.dpt-cc-bar-label{max-width:96px}}
@media (prefers-reduced-motion:reduce){.dpt-cc,.dpt-cc *,.dpt-cc *::after,.dpt-cc *::before{animation:none!important;transition:none!important}}
@media (prefers-reduced-motion:reduce){
  ${ON} :is(${COMPOSER},[data-dpt-send],${BUBBLE},[data-row-key^="session:"]),${ON} ${COMPOSER}::before,${ON} ${COMPOSER}::after,${ON} [data-dpt-send]::after{animation:none !important;transition:none !important}
}
.dpt-range{width:100%;accent-color:var(--dpt-accent,#3370ff)}
.dpt-sound-source{padding:2px 14px 12px;display:flex;flex-direction:column;gap:6px}
.dpt-sound-source-row{display:flex;gap:8px;align-items:center}
.dpt-sound-select{flex:1;min-width:0;height:26px;border-radius:8px;border:1px solid var(--dpt-line,#e3e7ee);background:var(--dsw-alias-bg-base,#fff);color:inherit;font:inherit;font-size:12px;padding:0 6px}
.dpt-sound-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.dpt-sound-item{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dpt-sound-name{font-size:12px;font-weight:500;min-width:80px}
.dpt-sound-upload{display:flex;align-items:center;gap:10px;margin-top:8px}
.dpt-sound-progress{margin-top:8px;display:flex;flex-direction:column;gap:4px}
.dpt-sound-progress-track{height:6px;border-radius:999px;background:var(--dpt-line,#e3e7ee);overflow:hidden}
.dpt-sound-progress-fill{height:100%;background:var(--dpt-accent,#3370ff);transition:width 120ms linear}
.dpt-sound-draft{margin-top:12px;padding-top:10px;border-top:1px solid var(--dpt-line,#e3e7ee);display:flex;flex-direction:column;gap:8px}
.dpt-sound-draft-head{display:flex;flex-direction:column;gap:2px}
.dpt-wave{position:relative;display:flex;align-items:center;gap:1px;height:64px;padding:4px;border-radius:8px;background:color-mix(in srgb,var(--dpt-accent,#3370ff) 5%,transparent);overflow:hidden}
.dpt-wave-bar{flex:1;min-width:1px;background:color-mix(in srgb,var(--dpt-accent,#3370ff) 45%,transparent);border-radius:1px}
.dpt-wave-sel{position:absolute;top:0;bottom:0;background:color-mix(in srgb,var(--dpt-accent,#3370ff) 18%,transparent);border-left:2px solid var(--dpt-accent,#3370ff);border-right:2px solid var(--dpt-accent,#3370ff);pointer-events:none}
.dpt-sound-field{display:flex;flex-direction:column;gap:4px;font-size:12px}
.dpt-sound-input{height:26px;border-radius:8px;border:1px solid var(--dpt-line,#e3e7ee);background:var(--dsw-alias-bg-base,#fff);color:inherit;font:inherit;font-size:12px;padding:0 8px}
.dpt-sound-actions{display:flex;gap:8px;flex-wrap:wrap}
.dpt-btn-primary{background:var(--dpt-accent,#3370ff)!important;color:#fff!important;border-color:transparent!important}
.dpt-btn-danger{border-color:color-mix(in srgb,#e5484d 45%,transparent)!important;color:#e5484d!important}
.dpt-dg-header{position:relative;display:inline-flex;align-items:center}
.dpt-dg-trigger{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1,#d8dee9);background:var(--dsw-alias-bg-base,#fff);color:inherit;font:inherit;font-size:12.5px;font-weight:500;cursor:pointer;transition:background .15s,border-color .15s}
.dpt-dg-trigger:hover{border-color:var(--dpt-accent,#3370ff)}
.dpt-dg-trigger[data-active]{border-color:color-mix(in srgb,var(--dpt-accent,#3370ff) 55%,transparent);background:color-mix(in srgb,var(--dpt-accent,#3370ff) 8%,var(--dsw-alias-bg-base,#fff))}
.dpt-dg-count{min-width:16px;height:16px;padding:0 5px;border-radius:999px;background:var(--dpt-accent,#3370ff);color:#fff;font-size:11px;line-height:16px;text-align:center}
.dpt-dg-alert-dot{min-width:16px;height:16px;padding:0 5px;border-radius:999px;background:#e5484d;color:#fff;font-size:11px;line-height:16px;text-align:center}
.dpt-dg-popover{z-index:9999;max-height:min(76vh,560px);overflow-y:auto;padding:12px;border-radius:12px;border:1px solid var(--dsw-alias-border-l1,#d8dee9);background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-text-primary,#1f2329);box-shadow:0 12px 32px rgba(15,23,42,.16);display:flex;flex-direction:column;gap:12px}
${DARK} .dpt-dg-popover{background:var(--dsw-alias-bg-l2,#1e222b);color:var(--dsw-alias-text-primary,#eceef2);box-shadow:0 14px 36px rgba(0,0,0,.45)}
.dpt-dg-pop-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;border-bottom:1px solid var(--dsw-alias-border-l1,#e5e7eb);padding-bottom:8px}
.dpt-dg-pop-head strong{display:block;font-size:13.5px}
.dpt-dg-pop-sub{display:block;font-size:11.5px;opacity:.7;margin-top:2px}
.dpt-dg-section{display:flex;flex-direction:column;gap:6px}
.dpt-dg-sec-title{font-size:11.5px;font-weight:600;opacity:.75;letter-spacing:.02em}
.dpt-dg-sec-title[data-tone="warn"]{color:var(--dsw-alias-state-warning-primary,#b54708);opacity:1}
.dpt-dg-cli-list,.dpt-dg-auth-list,.dpt-dg-items,.dpt-dg-replies{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.dpt-dg-cli-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:9px;border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:color-mix(in srgb,var(--dsw-alias-bg-base,#fff) 96%,var(--dpt-accent,#3370ff))}
.dpt-dg-cli-row[data-awake]{border-color:color-mix(in srgb,var(--dpt-accent,#3370ff) 45%,transparent)}
.dpt-dg-cli-info{display:flex;align-items:center;gap:8px;min-width:0}
.dpt-dg-cli-text{display:flex;flex-direction:column;min-width:0}
.dpt-dg-cli-name{font-size:13px;font-weight:600}
.dpt-dg-cli-meta{font-size:11.5px;opacity:.7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dpt-dg-cli-btns{display:flex;align-items:center;gap:6px;flex-shrink:0}
.dpt-dg-auth-row{display:flex;align-items:center;justify-content:space-between;font-size:12px;padding:5px 8px;border-radius:7px;background:color-mix(in srgb,var(--dpt-accent,#3370ff) 7%,transparent)}
.dpt-dg-card-stack{display:flex;flex-direction:column;gap:8px}
.dpt-dg-card{border:1px solid var(--dsw-alias-border-l1,#dce1ea);border-radius:10px;padding:10px 12px;background:var(--dsw-alias-bg-base,#fff);display:flex;flex-direction:column;gap:6px}
${DARK} .dpt-dg-card{background:var(--dsw-alias-bg-l1,#181b22)}
.dpt-dg-card[data-tone="danger"]{border-left:3px solid #e5484d}
.dpt-dg-card[data-tone="warn"]{border-left:3px solid #d97706}
.dpt-dg-card[data-tone="success"]{border-left:3px solid #16a34a}
.dpt-dg-card[data-tone="info"]{border-left:3px solid var(--dpt-accent,#3370ff)}
.dpt-dg-card-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11.5px}
.dpt-dg-badge{padding:1px 7px;border-radius:999px;font-weight:600;background:color-mix(in srgb,var(--dpt-accent,#3370ff) 14%,transparent);color:var(--dpt-accent,#3370ff)}
.dpt-dg-badge[data-tone="danger"]{background:rgba(229,72,77,.14);color:#e5484d}
.dpt-dg-badge[data-tone="warn"]{background:rgba(217,119,6,.15);color:#b54708}
.dpt-dg-badge[data-tone="success"]{background:rgba(22,163,74,.14);color:#15803d}
.dpt-dg-route{opacity:.8;font-weight:500}
.dpt-dg-status{margin-left:auto;font-size:11px;opacity:.75}
.dpt-dg-card-title{font-size:13.5px;font-weight:600;line-height:1.35}
.dpt-dg-meta{font-size:11.5px;opacity:.75}
.dpt-dg-summary{margin:0;font-size:12.5px;line-height:1.5;white-space:pre-wrap}
.dpt-dg-card>.dpt-cc-callout{display:block;white-space:pre-wrap;overflow-wrap:anywhere}
.dpt-dg-card[data-kind="cli_approval"]>.dpt-cc-callout{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px}
.dpt-dg-item{display:flex;align-items:flex-start;gap:6px;font-size:12.5px;line-height:1.45}
.dpt-dg-item-sec{font-size:10.5px;font-weight:700;padding:1px 5px;border-radius:4px;background:color-mix(in srgb,currentColor 10%,transparent);flex-shrink:0}
.dpt-dg-replies{font-size:12px;opacity:.85;border-top:1px dashed var(--dsw-alias-border-l1,#dce1ea);padding-top:6px}
.dpt-dg-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:2px}
.dpt-dg-reply-form{display:flex;gap:6px;align-items:center;margin-top:4px}
.dpt-dg-blocks{display:flex;flex-direction:column;gap:6px}
.dpt-dg-tags{display:flex;flex-wrap:wrap;gap:5px}
.dpt-dg-tag{font-size:11px;padding:2px 7px;border-radius:999px;background:color-mix(in srgb,currentColor 9%,transparent)}
[data-conversation-scroll]:has([data-dpt-group-chat]){overflow:hidden!important;display:flex!important;flex-direction:column!important}
[data-conversation-scroll]:has([data-dpt-group-chat])>[data-composer-seat]{display:none!important}
[data-conversation-scroll]>[data-slot="conversation.session"]:has([data-dpt-group-chat]),
[data-conversation-scroll]>[data-slot="conversation.session"]>div:has([data-dpt-group-chat]),
[data-slot="conversation.view"]:has([data-dpt-group-chat]){flex:1 1 0%!important;min-height:0!important;height:100%!important;width:100%!important;max-width:none!important;padding:0!important;display:flex!important;flex-direction:column!important;overflow:hidden!important}
[data-phase]:has([data-dpt-group-chat]) [data-conversation-scroll]~[data-side]{display:none!important}
.dpt-dg-chat{flex:1 1 0%;display:flex;flex-direction:column;width:100%;height:100%;min-height:0;max-height:100%;overflow:hidden;isolation:isolate}
.dpt-dg-banner{margin:8px 16px 0;padding:7px 11px;border-radius:10px;font-size:12px;line-height:17px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary,#b45309) 35%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#b45309) 10%,transparent);color:var(--dsw-alias-label-primary,#101828);flex-shrink:0}
.dpt-dg-deliveries{display:flex;flex-wrap:wrap;gap:5px;padding-top:2px}
.dpt-dg-delivery{display:inline-flex;align-items:center;gap:4px;padding:1px 7px;border-radius:999px;font-size:11px;line-height:17px;background:color-mix(in srgb,currentColor 8%,transparent)}
.dpt-dg-delivery[data-delivery="recorded"]{color:var(--dsw-alias-label-secondary,#4a5565)}
.dpt-dg-delivery[data-delivery="queued"]{color:var(--dsw-alias-state-warn-primary,#b45309)}
.dpt-dg-delivery[data-delivery="delivered"],.dpt-dg-delivery[data-delivery="accepted"]{color:var(--dpt-accent,#3370ff)}
.dpt-dg-delivery[data-delivery="completed"]{color:var(--dsw-alias-state-success-primary,#0f7a4f)}
.dpt-dg-delivery[data-delivery="failed"]{color:var(--dsw-alias-state-error-primary,#c4321f)}
.dpt-dg-chat-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 20px;border-bottom:1px solid var(--dsw-alias-border-l1,#e5e7eb);flex-shrink:0;flex-wrap:wrap}
.dpt-dg-chat-ident{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.dpt-dg-pill{font-size:11px;padding:2px 8px;border-radius:999px;background:color-mix(in srgb,var(--dpt-accent,#3370ff) 12%,transparent);color:var(--dpt-accent,#3370ff);font-weight:500}
.dpt-dg-ws-pill{display:inline-flex;align-items:center;gap:5px;max-width:240px;font-size:11px;padding:2px 8px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1,#dce1ea);background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-label-secondary,#4a5565);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${DARK} .dpt-dg-ws-pill{background:var(--dsw-alias-bg-l1,#181b22);color:var(--dsw-alias-label-secondary,#a0a8b8)}
.dpt-dg-session-tag{font-size:11px;font-family:monospace;opacity:.65}
.dpt-dg-chat-tools{display:flex;align-items:center;gap:6px}
.dpt-dg-card-composer{max-width:920px;width:calc(100% - 32px);margin:8px auto 0;box-sizing:border-box;padding:10px 14px;border:1px solid var(--dsw-alias-border-l1,#e5e7eb);border-radius:12px;display:flex;flex-direction:column;gap:8px;background:color-mix(in srgb,var(--dpt-accent,#3370ff) 4%,var(--dsw-alias-bg-base,#fff));flex-shrink:0}
.dpt-dg-card-composer-row{display:flex;gap:8px}
.dpt-dg-input,.dpt-dg-textarea{width:100%;box-sizing:border-box;border-radius:8px;border:1px solid var(--dsw-alias-border-l1,#d8dee9);background:var(--dsw-alias-bg-base,#fff);color:inherit;font:inherit;font-size:12.5px;padding:6px 10px}
.dpt-dg-messages{flex:1 1 0%;min-height:0;overflow-y:auto;padding:18px 20px;display:flex;flex-direction:column;gap:12px}
.dpt-dg-messages>*{box-sizing:border-box}
.dpt-dg-thread{width:100%;max-width:920px;margin:0 auto;display:flex;flex-direction:column;gap:12px;flex:1 0 auto}
.dpt-dg-empty{margin:auto;max-width:440px;text-align:center;opacity:.78;display:flex;flex-direction:column;gap:6px}
.dpt-dg-empty p{margin:0;font-size:12.5px;line-height:1.5}
.dpt-dg-msg{max-width:86%;padding:10px 13px;border-radius:12px;border:1px solid var(--dsw-alias-border-l1,#e5e7eb);background:var(--dsw-alias-bg-base,#fff);align-self:flex-start;display:flex;flex-direction:column;gap:5px}
${DARK} .dpt-dg-msg{background:var(--dsw-alias-bg-l1,#181b22)}
.dpt-dg-msg[data-role="user"]{align-self:flex-end;background:color-mix(in srgb,var(--dpt-accent,#3370ff) 11%,var(--dsw-alias-bg-base,#fff));border-color:color-mix(in srgb,var(--dpt-accent,#3370ff) 30%,transparent)}
.dpt-dg-msg[data-streaming]{border-style:dashed}
.dpt-dg-msg-meta{display:flex;align-items:center;gap:8px;font-size:11px;opacity:.7;font-weight:600}
.dpt-dg-tools-used{font-family:monospace;font-weight:400;opacity:.85}
.dpt-dg-streaming-tag{color:var(--dpt-accent,#3370ff)}
.dpt-dg-msg-body{font-size:13px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
.dpt-dg-msg-card{max-width:92%;width:520px;align-self:stretch}
.dpt-dg-error{max-width:920px;width:calc(100% - 32px);box-sizing:border-box;margin:0 auto 8px;padding:7px 12px;border-radius:10px;background:rgba(229,72,77,.1);color:#e5484d;font-size:12px;flex-shrink:0}
.dpt-dg-composer-wrap{flex-shrink:0;width:100%;box-sizing:border-box;padding:6px 16px 16px}
.dpt-dg-composer{max-width:var(--dsh-composer-card-max-width,920px);width:100%;margin:0 auto;box-sizing:border-box;display:flex;flex-direction:column;gap:6px;padding:10px 12px 8px;border-radius:20px;border:1px solid var(--dsw-alias-border-l2,#d6dce6);background:var(--dsw-alias-bg-base,#fff);box-shadow:0 6px 20px rgba(16,24,40,.06);transition:border-color .16s,box-shadow .16s}
${DARK} .dpt-dg-composer{background:var(--dsw-static-neutral-850,#1a1f29);border-color:var(--dsw-alias-border-l2,#2c3342);box-shadow:0 8px 24px rgba(0,0,0,.35)}
.dpt-dg-composer:focus-within{border-color:color-mix(in srgb,var(--dpt-accent,#3370ff) 55%,var(--dsw-alias-border-l2,#d6dce6));box-shadow:0 0 0 3px color-mix(in srgb,var(--dpt-accent,#3370ff) 12%,transparent),0 8px 24px rgba(16,24,40,.08)}
.dpt-dg-composer-input{width:100%;box-sizing:border-box;resize:none;min-height:46px;max-height:180px;border:0;outline:none;background:transparent;color:inherit;font:inherit;font-size:14px;padding:2px 4px;line-height:1.5}
.dpt-dg-composer-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;min-height:32px}
.dpt-dg-bar-left,.dpt-dg-bar-right{display:inline-flex;align-items:center;gap:8px;min-width:0}
.dpt-dg-bar-right{margin-left:auto}
.dpt-dg-picker-wrap{position:relative;display:inline-flex;align-items:center;min-width:0}
.dpt-dg-picker-btn{display:inline-flex;align-items:center;gap:6px;height:30px;max-width:300px;padding:0 10px;border-radius:999px;border:1px solid transparent;background:color-mix(in srgb,var(--dsw-alias-label-primary,#101828) 5%,transparent);color:var(--dsw-alias-label-primary,#101828);font:inherit;font-size:12.5px;font-weight:500;cursor:pointer;transition:background-color .14s,border-color .14s,color .14s}
${DARK} .dpt-dg-picker-btn{background:rgba(255,255,255,.07);color:var(--dsw-alias-text-primary,#eceef2)}
.dpt-dg-picker-btn:hover:not(:disabled),.dpt-dg-picker-btn[aria-expanded="true"]{background:color-mix(in srgb,var(--dpt-accent,#3370ff) 11%,transparent);border-color:color-mix(in srgb,var(--dpt-accent,#3370ff) 32%,transparent)}
.dpt-dg-picker-btn[data-danger]{color:#e5484d;background:rgba(229,72,77,.1);border-color:rgba(229,72,77,.28)}
.dpt-dg-picker-btn:disabled{opacity:.55;cursor:default}
.dpt-dg-picker-label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.dpt-dg-effort-chip{flex:none;font-size:11px;line-height:18px;padding:0 6px;border-radius:999px;background:color-mix(in srgb,var(--dpt-accent,#3370ff) 14%,transparent);color:var(--dpt-accent,#3370ff);font-weight:600}
.dpt-dg-picker-chev{flex:none;opacity:.65;transition:transform .15s}
.dpt-dg-picker-btn[aria-expanded="true"] .dpt-dg-picker-chev{transform:rotate(180deg)}
.dpt-dg-send-btn{height:30px!important;padding:0 14px!important;border-radius:999px!important;font-weight:600!important}
.dpt-dg-menu{z-index:10000;box-sizing:border-box;max-height:min(70vh,460px);padding:10px;border-radius:14px;border:1px solid var(--dsw-alias-border-l1,#d8dee9);background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-text-primary,#1f2329);box-shadow:0 14px 36px rgba(15,23,42,.18);display:flex;flex-direction:column;gap:8px;overflow:hidden}
${DARK} .dpt-dg-menu{background:var(--dsw-alias-bg-l2,#1e222b);color:var(--dsw-alias-text-primary,#eceef2);border-color:var(--dsw-alias-border-l2,#2f3646);box-shadow:0 16px 40px rgba(0,0,0,.5)}
.dpt-dg-menu-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:2px 4px 6px;border-bottom:1px solid var(--dsw-alias-border-l1,#e5e7eb);font-size:12px;font-weight:600}
.dpt-dg-menu-sec{font-size:11px;font-weight:600;opacity:.68;padding:2px 4px 0}
.dpt-dg-menu-list{display:flex;flex-direction:column;gap:3px;overflow-y:auto;min-height:0;max-height:250px;padding-right:2px}
.dpt-dg-menu-opt{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;width:100%;box-sizing:border-box;padding:7px 9px;border:1px solid transparent;border-radius:9px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color .12s,border-color .12s}
.dpt-dg-menu-opt:hover:not(:disabled){background:color-mix(in srgb,var(--dpt-accent,#3370ff) 8%,transparent)}
.dpt-dg-menu-opt[aria-checked="true"]{background:color-mix(in srgb,var(--dpt-accent,#3370ff) 11%,transparent);border-color:color-mix(in srgb,var(--dpt-accent,#3370ff) 32%,transparent)}
.dpt-dg-menu-opt[data-danger][aria-checked="true"]{background:rgba(229,72,77,.1);border-color:rgba(229,72,77,.35)}
.dpt-dg-menu-opt-body{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.dpt-dg-menu-opt-title{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;line-height:1.35}
.dpt-dg-menu-opt[data-danger] .dpt-dg-menu-opt-title{color:#e5484d}
.dpt-dg-menu-opt-desc{font-size:11.5px;line-height:1.4;opacity:.72;white-space:normal;overflow-wrap:anywhere}
.dpt-dg-menu-check{flex:none;font-size:13px;font-weight:700;color:var(--dpt-accent,#3370ff);line-height:18px}
.dpt-dg-effort-box{border-top:1px solid var(--dsw-alias-border-l1,#e5e7eb);padding-top:8px;display:flex;flex-direction:column;gap:6px;flex-shrink:0}
.dpt-dg-effort-grid{display:flex;flex-wrap:wrap;gap:5px}
.dpt-dg-effort-pill{height:26px;padding:0 11px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1,#d8dee9);background:transparent;color:inherit;font:inherit;font-size:12px;font-weight:500;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.dpt-dg-effort-pill:hover:not(:disabled){border-color:var(--dpt-accent,#3370ff)}
.dpt-dg-effort-pill[aria-checked="true"]{background:var(--dpt-accent,#3370ff);border-color:var(--dpt-accent,#3370ff);color:#fff;font-weight:600}
.dpt-dg-menu-note{font-size:11.5px;opacity:.7;padding:4px 6px}
.dpt-team{--dpt-accent:var(--dpt-brand,#3370ff);box-sizing:border-box;max-width:960px;width:100%;margin:0 auto;padding:12px 16px max(240px,32vh);display:flex;flex-direction:column;gap:12px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary,#101828);overflow-y:auto;height:100%}
.dpt-team [data-tone="warn"]{color:var(--dsw-alias-state-warn-primary,#b45309)}
.dpt-team [data-tone="ok"]{color:var(--dsw-alias-state-success-primary,#15803d)}
.dpt-team [data-tone="accent"]{color:var(--dpt-accent)}
.dpt-team-muted{color:var(--dsw-alias-label-tertiary,#667085);font-size:12px}
.dpt-gs{container-type:inline-size;display:flex;flex-direction:column;gap:12px;padding:16px;border:1px solid var(--dpt-line,#d6dce6);border-radius:14px;overflow-wrap:anywhere}
.dpt-gs p{margin:0}
.dpt-gs summary{cursor:pointer;font-weight:500;padding:4px 0}
.dpt-gs-head,.dpt-gs-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px}
.dpt-gs-head strong{font-size:15px}
.dpt-gs-head .dpt-team-muted{margin-inline-start:auto}
.dpt-gs-grid{display:grid;gap:10px;grid-template-columns:minmax(0,1fr)}
.dpt-gs-meta{font-size:12px}
.dpt-gs-badge{inline-size:fit-content;border-radius:7px;padding:2px 8px;background:color-mix(in srgb,currentColor 7%,transparent);font-size:12px}
.dpt-gs-path{list-style:none;display:grid;gap:2px;margin:0;padding:0}
.dpt-gs-path li{display:grid;grid-template-columns:minmax(0,1fr) 18px minmax(0,1fr) minmax(86px,auto);gap:12px;align-items:center;padding:10px 12px;background:color-mix(in srgb,var(--dpt-accent) 5%,transparent)}
.dpt-gs-path li:first-child{border-radius:10px 10px 0 0}
.dpt-gs-path li:last-child{border-end-start-radius:10px;border-end-end-radius:10px}
.dpt-gs-step{display:grid;align-content:start;min-width:0}
.dpt-gs-limits{display:flex;flex-wrap:wrap;column-gap:9px}
.dpt-gs-limits>span{max-width:100%}
.dpt-gs-arrow{color:var(--dpt-accent);font-size:16px}
.dpt-gs .dpt-team-actions{margin:6px 0}
.dpt-gs button,.dpt-gs select{background:transparent;color:inherit;font:inherit;border:1px solid var(--dpt-line,#d6dce6);border-radius:8px;padding:5px 10px;cursor:pointer;max-width:100%}
.dpt-gs button:disabled{opacity:.5;cursor:default}
.dpt-gs button:not(:disabled):hover{border-color:var(--dpt-accent)}
.dpt-gs button.dpt-btn-primary{background:var(--dpt-accent);color:#fff;border-color:transparent}
.dpt-gs-card{--dpt-accent:var(--dpt-brand,#3370ff);--dpt-line:var(--dsw-alias-border-l1,#d6dce6);box-sizing:border-box;width:calc(100% - var(--dsh-composer-side-clearance,0px) * 2 - var(--dsh-composer-dock-inset,0px) * 4);max-width:min(780px,calc(var(--dsh-composer-card-max-width,100%) - var(--dsh-composer-dock-inset,0px) * 4));max-height:min(48dvh,460px);min-width:0;gap:9px;padding:12px 14px;margin:0 auto 6px;font-size:13px;line-height:1.5;background:var(--dsw-specific-menu,var(--dsw-alias-bg-base,#fff));color:var(--dsw-alias-label-primary,#101828);border-color:color-mix(in srgb,var(--dpt-accent) 35%,var(--dpt-line));box-shadow:0 6px 24px rgba(18,37,66,.07);pointer-events:auto}
.dpt-dg-composer-wrap>.dpt-gs-card{width:100%;max-width:var(--dsh-composer-card-max-width,920px);max-height:min(41dvh,410px)}
.dpt-gs-card .dpt-wait-dot{background:var(--dpt-accent)}
${DARK} .dpt-gs-card{background:var(--dsw-static-neutral-850,#1a1f29);color:var(--dsw-alias-label-primary,#f3f4f6)}
.dpt-gs-card[data-collapsed]{padding-block:6px}
.dpt-gs-card .dpt-gs-head{gap:4px 8px}
.dpt-gs-card .dpt-gs-head strong{font-size:14px}
.dpt-gs-card .dpt-gs-head select{min-width:0;max-width:50%}
.dpt-gs-card .dpt-gs-later{margin-inline-start:auto;padding:4px 6px;color:var(--dpt-accent);border-color:transparent}
.dpt-gs-card .dpt-gs-scroll{min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
.dpt-gs-card .dpt-gs-scroll>p{margin-top:8px}
.dpt-gs-card .dpt-gs-path li{padding:7px 10px}
.dpt-gs-card .dpt-gs-decision{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px}
.dpt-gs-card .dpt-team-actions{margin:0 0 0 auto;gap:8px}
.dpt-gs-card .dpt-team-actions button{min-height:34px;padding-inline:16px}
.dpt-gs-card .dpt-dg-error{max-height:4em;overflow:auto}
[data-conversation-scroll]:has([data-dpt-team]) [data-composer-seat] .dpt-gs-card{display:none}
@media (max-width:640px){.dpt-gs-card{padding:9px 10px;gap:6px}.dpt-gs-card .dpt-team-actions{width:100%}.dpt-gs-card .dpt-team-actions button{flex:auto;min-height:38px}.dpt-gs-card .dpt-gs-head strong{font-size:13px}.dpt-gs-card .dpt-gs-head{gap:3px}.dpt-gs-card .dpt-gs-head .dpt-gs-badge{font-size:11px;padding:2px 4px}.dpt-gs-card .dpt-gs-path li{gap:2px 6px;padding:6px 8px}}
@media (max-width:640px) and (min-height:700px){.dpt-gs-card{max-height:min(54dvh,480px)}.dpt-dg-composer-wrap>.dpt-gs-card{max-height:min(46dvh,430px)}}
@media (max-height:580px){.dpt-gs-card{max-height:40dvh;gap:4px;padding-block:5px}}
@media (prefers-reduced-motion:no-preference){.dpt-gs-card:not([data-collapsed]){animation:dpt-gs-open .16s ease-out}}
@keyframes dpt-gs-open{from{opacity:.25;transform:translateY(6px)}to{opacity:1;transform:none}}
@container (max-width:520px){.dpt-gs-path li{grid-template-columns:minmax(0,1fr) 12px minmax(0,1fr);gap:6px;padding:10px}.dpt-gs-badge{grid-column:1/-1}.dpt-gs-head .dpt-team-muted{margin-inline-start:0}}
.dpt-team-stats{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.dpt-team-stat{display:flex;flex-direction:column;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l2,#d6dce6);border-radius:12px;min-width:0}
.dpt-team-stat-value{font-size:18px;font-weight:600;line-height:24px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-team-stat-label{font-size:11px;color:var(--dsw-alias-label-tertiary,#667085);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dpt-team-note{padding:8px 12px;border-radius:10px;background:color-mix(in srgb,#b45309 10%,transparent);color:var(--dsw-alias-state-warn-primary,#b45309);font-size:12px}
.dpt-team h3{margin:0 0 6px;font-size:13px;font-weight:600}
.dpt-team-filters{display:flex;gap:6px;flex-wrap:wrap}
.dpt-team-filter{height:28px;padding:0 12px;border-radius:14px;border:.5px solid var(--dsw-alias-border-l3,#c9d0db);background:transparent;color:inherit;font:inherit;font-size:12px;cursor:pointer}
.dpt-team-filter[aria-selected="true"]{background:var(--dpt-accent);border-color:var(--dpt-accent);color:#fff}
.dpt-team-items,.dpt-team-requests,.dpt-team-members ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.dpt-team-item{border:.5px solid var(--dsw-alias-border-l2,#d6dce6);border-radius:12px;padding:8px 12px;display:flex;flex-direction:column;gap:4px;min-width:0}
.dpt-team-item[data-phase="blocked"]{border-color:color-mix(in srgb,#b45309 45%,transparent)}
.dpt-team-item-head{display:flex;align-items:center;gap:8px;width:100%;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;min-width:0}
.dpt-team-id{flex:none;font-family:ui-monospace,monospace;font-size:12px;color:var(--dsw-alias-label-tertiary,#667085)}
.dpt-team-title{flex:1;min-width:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dpt-team-phase{flex:none;font-size:12px;padding:0 8px;border-radius:10px;background:color-mix(in srgb,currentColor 8%,transparent);white-space:nowrap}
.dpt-team-item-meta{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px}
.dpt-team-latest{font-size:12.5px;overflow-wrap:anywhere}
.dpt-team-delivery{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:12px;overflow-wrap:anywhere}
.dpt-team-detail{display:flex;flex-direction:column;gap:8px;margin-top:4px;padding-top:8px;border-top:.5px solid var(--dpt-line,#e3e7ee)}
.dpt-team-timeline{margin:0;padding-left:16px;font-size:12px;display:flex;flex-direction:column;gap:2px;overflow-wrap:anywhere}
.dpt-team-request{padding:6px 10px;border-radius:10px;background:color-mix(in srgb,currentColor 4%,transparent);overflow-wrap:anywhere}
.dpt-team-request[data-mine]{outline:1px solid color-mix(in srgb,var(--dpt-accent) 40%,transparent)}
.dpt-team-reply{font-size:12px}
.dpt-team-actions{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.dpt-team-input{box-sizing:border-box;height:28px;min-width:0;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3,#c9d0db);border-radius:8px;background:var(--dsw-alias-bg-base,#fff);color:inherit;font:inherit;font-size:12px}
.dpt-team-git{display:grid;gap:8px;min-width:0;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1,#e3e7ee);border-radius:10px;overflow-wrap:anywhere}
.dpt-team-git summary{cursor:pointer;font-weight:500}
.dpt-team-git p,.dpt-team-git ul{margin:4px 0}
.dpt-team-git .dpt-team-actions{margin:6px 0}
.dpt-team-git code,.dpt-team-git .dpt-team-input{min-width:0;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere}
.dpt-team-grow{flex:1 1 200px}
.dpt-team-members li{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px}
.dpt-team-member-name{font-weight:500}
.dpt-team-dot{width:8px;height:8px;border-radius:50%;background:var(--dsw-alias-label-quaternary,#98a2b3)}
.dpt-team-members li[data-online] .dpt-team-dot{background:#16a34a}
.dpt-team-members li[data-revoked]{opacity:.6}
.dpt-team-paired{font-size:12px;display:flex;flex-direction:column;gap:4px}
.dpt-team-paired code{overflow-wrap:anywhere;font-size:11.5px}
.dpt-team-empty{padding:16px;text-align:center;color:var(--dsw-alias-label-tertiary,#667085)}
.dpt-team .dpt-dg-error{width:100%;margin:0}
@media (max-width:640px){.dpt-team{padding:8px 10px max(260px,36vh)}.dpt-team-stats{grid-template-columns:repeat(3,minmax(0,1fr))}.dpt-team-new .dpt-team-input,.dpt-team-new .dpt-btn{flex:1 1 45%}.dpt-team-actions .dpt-btn{min-height:32px}}
`;
    const groupStyles = `
.dpt-settings .dpt-settings-tabs{flex-wrap:wrap}
.dpt-ratings fieldset,.dpt-lead{border:1px solid var(--dsw-alias-border-l1,#8791a34d);border-radius:10px;padding:10px 12px;min-width:0;margin:8px 0}
.dpt-ratings legend,.dpt-lead strong{font-weight:600}
.dpt-ratings fieldset>div,.dpt-ratings>div,.dpt-lead-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0}
.dpt-ratings input,.dpt-lead-row span{flex:1 1 150px}
.dpt-ratings :is(input,select,button),.dpt-lead :is(input,textarea,select,button){box-sizing:border-box;max-width:100%;min-width:0;padding:6px 9px;font:inherit;color:inherit;background:var(--dsw-alias-bg-base,transparent);border:1px solid var(--dsw-alias-border-l1,#8791a361);border-radius:7px}
.dpt-ratings button:enabled,.dpt-lead button:enabled{cursor:pointer;color:var(--dsw-alias-label-link,#3774da)}
.dpt-ratings button:disabled,.dpt-lead button:disabled{opacity:.55}
.dpt-lead{font-size:12px;line-height:1.55;overflow-wrap:anywhere}
.dpt-dg-chat>.dpt-lead,.dpt-group-decisions{margin:0 12px;max-height:28vh;overflow:auto;flex:0 1 auto}
.dpt-group-decisions:empty{display:none}
.dpt-lead p{margin:4px 0;white-space:pre-wrap}
.dpt-lead-briefs article{margin:8px 0;padding:8px;border-inline-start:3px solid var(--dpt-brand,#3370ff)}
.dpt-lead-briefs form{display:grid;gap:6px;margin-top:6px}
.dpt-capacities summary{cursor:pointer;padding:6px 0}
.dpt-capacity,.dpt-capacity form{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.dpt-capacity{padding:8px 0;border-top:1px solid var(--dsw-alias-border-l1,#8791a34d)}
.dpt-capacity>div{flex:1 1 118px}
.dpt-capacity input{width:112px}
`;
    return { CARD_CSS: CARD_CSS + groupStyles, THEME_CSS };
  }
  const { CARD_CSS, THEME_CSS } = createStyles({ ON, DARK, ON_DARK, COMPOSER, BUBBLE });

  function injectCss() {
    if (typeof document === 'undefined') return () => {};
    const id = `${PLUGIN}/style.css`;
    document.querySelector(`style[data-plugin-css=${JSON.stringify(id)}]`)?.remove();
    const tag = document.createElement('style');
    tag.dataset.plugin = PLUGIN;
    tag.dataset.pluginCss = id;
    tag.textContent = CARD_CSS + THEME_CSS;
    document.head.appendChild(tag);
    return () => tag.remove();
  }

  // ---------------------------------------------------------------------------------------------
  // Which session is on screen. Each conversation header mounts a hidden bridge; the visible one
  // in the main conversation decides whether the effects are on and whether the agent works. An
  // IntersectionObserver on each bridge's container reports when a conversation is shown or hidden
  // without remounting (split views, a fullscreen sidebar).
  // ---------------------------------------------------------------------------------------------
  const SESSIONS = {
    map: new Map(), subs: new Set(),
    // Sessions whose subagents are running, reported by the capsule (Deep PTC sessions only).
    working: new Map(),
    visibility: undefined,
    watch(element) {
      if (!element || typeof IntersectionObserver !== 'function') return () => {};
      this.visibility ??= new IntersectionObserver(() => this.emit());
      this.visibility.observe(element);
      return () => this.visibility?.unobserve(element);
    },
    setWorking(id, value) { if (this.working.get(id) === value) return; if (value) this.working.set(id, true); else this.working.delete(id); this.emit(); },
    set(id, value) { this.map.set(id, value); this.emit(); },
    del(id) { this.map.delete(id); this.emit(); },
    emit() { for (const listener of this.subs) { try { listener(); } catch (error) { console.warn(`[${PLUGIN}]`, error); } } },
    current() {
      let pick, fallback;
      for (const value of this.map.values()) {
        const shown = value.el?.parentElement?.getClientRects?.().length > 0;
        if (!shown) { fallback ??= value; continue; }
        const main = value.el.closest?.('[data-slot="main.conversation"]');
        if (main || pick === undefined) pick = value;
      }
      return pick ?? fallback;
    },
  };

  // The visual effects: the refined look and its motion while a Deep PTC conversation is on screen,
  // the effects switch (remembered per browser, off by default beside appearance plugins), the busy
  // glow, the transcript entrance and the composer sparks, and the diagnostics the settings page copies.
  // Every rule is scoped by body[data-dpt-ui]; the stylesheet itself is styles.js.
  function createEffects({ PLUGIN, COMPOSER, BUBBLE, SESSIONS }) {
    // ---------------------------------------------------------------------------------------------
    // The visual effects switch. Without an explicit choice the effects are on, unless an appearance
    // plugin restyles the same composer and bubbles. The host's module loader tags every plugin's
    // <style> with data-plugin, so detection reads only that host-guaranteed marker.
    // ---------------------------------------------------------------------------------------------
    const EFFECTS_KEY = `${PLUGIN}:visual-effects`;

    const APPEARANCE_PLUGINS = ['dsh-claude-style', 'dsh-refined-ui'];

    function appearancePlugin() {
      if (typeof document === 'undefined') return undefined;
      return APPEARANCE_PLUGINS.find(name => document.querySelector(`style[data-plugin="${name}"]`) !== null);
    }

    function storedEffects() {
      try {
        const value = localStorage.getItem(EFFECTS_KEY);
        return value === '1' ? true : value === '0' ? false : undefined;
      } catch { return undefined; }
    }

    let effectsChoice = storedEffects();

    const effectListeners = new Set();

    const getEffects = () => effectsChoice ?? appearancePlugin() === undefined;

    const getEffectsChoice = () => effectsChoice;

    function subscribeEffects(listener) {
      effectListeners.add(listener);
      return () => effectListeners.delete(listener);
    }

    function setEffectsChoice(choice) {
      if (effectsChoice === choice) return;
      effectsChoice = choice;
      for (const listener of effectListeners) listener();
    }

    function toggleEffects() {
      const enabled = !getEffects();
      try { localStorage.setItem(EFFECTS_KEY, enabled ? '1' : '0'); } catch { /* use the in-memory preference */ }
      setEffectsChoice(enabled);
    }

    // The standalone dsh-refined-ui draws the same look; never stack both, whatever the switch says.
    const refinedPresent = () => typeof document !== 'undefined' && document.querySelector('style[data-plugin="dsh-refined-ui"]') !== null;

    const uiOn = () => typeof document !== 'undefined' && document.body?.hasAttribute('data-dpt-ui');

    const BUSY = { on: false, was: false, timer: 0 };

    // How long the effects stay on after the last Deep PTC conversation leaves the screen. A page
    // switch is not a decision: the state is re-read after the grace before anything is torn down.
    const OFF_GRACE_MS = 400;

    function applyBusy() {
      if (typeof document === 'undefined') return;
      const busy = uiOn() && BUSY.on;
      document.body.toggleAttribute('data-dpt-busy', busy);
      if (BUSY.was && !busy && uiOn()) {
        const card = document.querySelector(COMPOSER);
        if (card) {
          card.setAttribute('data-dpt-done', '');
          clearTimeout(BUSY.timer);
          BUSY.timer = setTimeout(() => card.removeAttribute('data-dpt-done'), 1000);
        }
      }
      BUSY.was = busy;
    }

    function watchActiveSession() {
      if (typeof document === 'undefined') return () => {};
      let stopVisuals;
      function disableVisuals() {
        if (!stopVisuals) return;
        clearTimeout(BUSY.timer);
        document.querySelectorAll('[data-dpt-done]').forEach(node => node.removeAttribute('data-dpt-done'));
        stopVisuals();
        stopVisuals = undefined;
      }
      const wanted = () => {
        const current = SESSIONS.current();
        return { current, on: getEffects() && current?.preset === 'evolve-ptc' && !refinedPresent() };
      };
      let painted;
      const render = ({ current, on }) => {
        if (painted !== on) {
          document.body.toggleAttribute('data-dpt-ui', on);
          painted = on;
        }
        // Like dsh-refined-ui, a running subagent keeps the conversation working.
        BUSY.on = on && (current?.busy === true || SESSIONS.working.get(current?.id) === true);
        applyBusy();
        if (on && !stopVisuals) {
          const cleanups = [watchSurfaces(), watchFx()];
          stopVisuals = () => cleanups.reverse().forEach(cleanup => cleanup());
        } else if (!on) disableVisuals();
      };
      // The switch in settings applies at once.
      let offTimer = 0;
      const update = () => {
        clearTimeout(offTimer);
        const next = wanted();
        // A route without an active conversation is not a decision to turn the effects off: keep the
        // state and look again after the grace, so a short trip to another page never flips the page.
        if (next.current === undefined && uiOn()) { offTimer = setTimeout(update, OFF_GRACE_MS); return; }
        render(next);
      };
      // A conversation switch unmounts one header bridge and mounts the next. Session changes settle at
      // the end of the current task, and switching off waits a moment longer, so moving between Deep PTC
      // conversations never removes and re-adds the effects (#17).
      let queued = false;
      const settle = () => {
        queued = false;
        clearTimeout(offTimer);
        const next = wanted();
        if (!next.on && uiOn()) offTimer = setTimeout(update, OFF_GRACE_MS);
        else render(next);
      };
      const schedule = () => {
        if (queued) return;
        queued = true;
        void Promise.resolve().then(settle);
      };
      SESSIONS.subs.add(schedule);
      const unsubscribe = subscribeEffects(update);
      const sync = event => { if (event.key === EFFECTS_KEY || event.key === null) setEffectsChoice(storedEffects()); };
      window.addEventListener('storage', sync);
      update();
      return () => {
        clearTimeout(offTimer);
        SESSIONS.subs.delete(schedule);
        unsubscribe();
        window.removeEventListener('storage', sync);
        document.body.removeAttribute('data-dpt-ui');
        painted = undefined;
        document.body.removeAttribute('data-dpt-busy');
        BUSY.on = false;
        BUSY.was = false;
        disableVisuals();
      };
    }

    // The send button carries no stable host attribute: it is the right-most button in the composer
    // card. Pointer effects (spotlight, magnetic send button, click ripple) read layout at most once
    // per animation frame, whatever the pointer rate.
    function watchSurfaces() {
      if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return () => {};
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
      const tagged = new Set();
      const highlighted = new Set();
      let tagFrame = 0, pointerFrame = 0, pointer = null, magnet = null, composer;
      const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(refreshPointer);
      function tagSend() {
        tagFrame = 0;
        const current = document.querySelector(COMPOSER);
        if (current !== composer) {
          resize?.disconnect();
          composer = current;
          if (composer) resize?.observe(composer);
          refreshPointer();
        }
        for (const card of document.querySelectorAll(COMPOSER)) {
          if (card.querySelector('[data-dpt-send]')) continue;
          let best = null, bestRight = -1;
          for (const button of card.querySelectorAll('button,[role="button"]')) {
            const rect = button.getBoundingClientRect();
            if (rect.width > 0 && rect.right >= bestRight) { best = button; bestRight = rect.right; }
          }
          if (best) { best.setAttribute('data-dpt-send', ''); tagged.add(best); }
        }
        const bubbles = [...pendingBubbles];
        pendingBubbles.clear();
        if (reduce || bubbles.length === 0 || bubbles.length > 4) return;
        for (const bubble of bubbles) {
          if (!bubble.isConnected) continue;
          bubble.setAttribute('data-dpt-anim', '');
          const done = () => { bubble.removeAttribute('data-dpt-anim'); bubble.removeEventListener?.('animationend', done); };
          bubble.addEventListener?.('animationend', done);
          setTimeout(done, 900);
        }
      }
      function track() {
        pointerFrame = 0;
        const event = pointer;
        if (!event || !uiOn()) return;
        const target = document.elementFromPoint ? document.elementFromPoint(event.x, event.y) : event.target;
        const host = target?.closest?.(`[data-row-key^="session:"],${COMPOSER}`);
        for (const previous of highlighted) if (previous !== host) {
          previous.style.removeProperty('--dpt-mx');
          previous.style.removeProperty('--dpt-my');
          highlighted.delete(previous);
        }
        if (host) {
          const rect = host.getBoundingClientRect();
          host.style.setProperty('--dpt-mx', `${event.x - rect.left}px`);
          host.style.setProperty('--dpt-my', `${event.y - rect.top}px`);
          highlighted.add(host);
        }
        if (reduce) return;
        const button = document.querySelector('[data-dpt-send]');
        if (magnet && magnet !== button) { magnet.style.translate = ''; magnet = null; }
        if (!button) return;
        const rect = button.getBoundingClientRect();
        const dx = event.x - (rect.left + rect.width / 2), dy = event.y - (rect.top + rect.height / 2);
        if (Math.hypot(dx, dy) < 70) { button.style.translate = `${(dx * 0.18).toFixed(1)}px ${(dy * 0.18).toFixed(1)}px`; magnet = button; }
        else if (magnet) { button.style.translate = ''; magnet = null; }
      }
      function onMove(event) {
        pointer = { x: event.clientX, y: event.clientY, target: event.target };
        refreshPointer();
      }
      function refreshPointer() {
        if (pointer && !pointerFrame) pointerFrame = requestAnimationFrame(track);
      }
      function onDown(event) {
        if (event.button !== 0 || reduce || !uiOn()) return;
        if (!event.target?.closest?.('button,a,[role=button],[role=treeitem],[role=tab],[role=menuitem],[role=option],summary')) return;
        const ripple = document.createElement('div');
        ripple.className = 'dpt-ripple';
        ripple.style.left = `${event.clientX}px`;
        ripple.style.top = `${event.clientY}px`;
        document.body.appendChild(ripple);
        setTimeout(() => ripple.remove(), 700);
      }
      // Streaming text mutates the document constantly; each burst costs one cheap query per frame.
      // A small batch of arriving bubbles is a new message and may animate. A large batch is the
      // transcript mounting again (a page or conversation switch), and replaying the entrance
      // animation for every old bubble is what stalled long conversations.
      const pendingBubbles = new Set();
      const observer = new MutationObserver(records => {
        for (const record of records) for (const node of record.addedNodes ?? []) {
          if (!node || node.nodeType !== 1) continue;
          if (node.matches?.(BUBBLE)) pendingBubbles.add(node);
          else for (const bubble of node.querySelectorAll?.(BUBBLE) ?? []) pendingBubbles.add(bubble);
        }
        if (!tagFrame) tagFrame = requestAnimationFrame(tagSend);
      });
      observer.observe(document.body, { childList: true, subtree: true });
      document.addEventListener('pointermove', onMove, { capture: true, passive: true });
      document.addEventListener('scroll', refreshPointer, { capture: true, passive: true });
      window.addEventListener('resize', refreshPointer);
      document.addEventListener('pointerdown', onDown, { capture: true, passive: true });
      tagSend();
      return () => {
        observer.disconnect();
        resize?.disconnect();
        document.removeEventListener('scroll', refreshPointer, true);
        window.removeEventListener('resize', refreshPointer);
        document.removeEventListener('pointermove', onMove, true);
        document.removeEventListener('pointerdown', onDown, true);
        if (tagFrame) cancelAnimationFrame(tagFrame);
        if (pointerFrame) cancelAnimationFrame(pointerFrame);
        if (magnet) magnet.style.translate = '';
        for (const node of tagged) node.removeAttribute('data-dpt-send');
        tagged.clear();
        for (const node of highlighted) {
          node.style.removeProperty('--dpt-mx');
          node.style.removeProperty('--dpt-my');
        }
        for (const node of document.querySelectorAll('.dpt-ripple')) node.remove();
      };
    }

    // Send burst, completion sparkle and embers while the agent works. The canvas covers only the
    // composer and the space above it where the sparks rise, at no more than 1.5 device pixels per
    // CSS pixel, and the frame loop stops whenever nothing moves or the window is hidden.
    function watchFx() {
      if (typeof document === 'undefined' || typeof requestAnimationFrame === 'undefined' || typeof MutationObserver === 'undefined'
        || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true) return () => {};
      const canvas = document.createElement('canvas');
      canvas.className = 'dpt-fx';
      canvas.setAttribute('aria-hidden', 'true');
      const paint = canvas.getContext('2d');
      if (!paint) return () => {};
      document.body.appendChild(canvas);
      const PAD_X = 48, PAD_TOP = 240, PAD_BOTTOM = 24, MAX_PARTS = 160;
      const hues = ['#3370ff', '#5b8cff', '#7fd0ff', '#9dbcff', '#b48cff', '#ffffff'];
      let box, parts = [], raf = 0, lastEmber = 0, anchor;
      const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
        if (!box && busy()) kick();
      });
      const busy = () => document.body.hasAttribute('data-dpt-busy');
      let wasBusy = busy();
      function place() {
        if (!anchor?.isConnected) {
          resize?.disconnect();
          anchor = document.querySelector(COMPOSER);
          if (anchor) resize?.observe(anchor);
        }
        const composer = anchor?.getBoundingClientRect();
        if (!composer?.width || !composer.height) { box = undefined; canvas.style.display = 'none'; return; }
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const left = Math.max(0, Math.floor(composer.left - PAD_X)), top = Math.max(0, Math.floor(composer.top - PAD_TOP));
        const width = Math.max(1, Math.ceil(Math.min(window.innerWidth, composer.right + PAD_X) - left));
        const height = Math.max(1, Math.ceil(Math.min(window.innerHeight, composer.bottom + PAD_BOTTOM) - top));
        if (box?.width !== width || box?.height !== height || box?.dpr !== dpr) {
          canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
          canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
          paint.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        if (box?.left !== left || box?.top !== top) canvas.style.transform = `translate(${left}px,${top}px)`;
        if (!box) canvas.style.display = '';
        box = { left, top, width, height, composer, dpr };
      }
      const kick = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
      function burst(x, y, count, power) {
        if (!uiOn()) return;
        for (let index = 0; index < count && parts.length < MAX_PARTS; index++) {
          const angle = Math.random() * Math.PI * 2, speed = (0.4 + Math.random()) * power;
          parts.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - power * 0.35, life: 1,
            decay: 0.014 + Math.random() * 0.016, r: 1.4 + Math.random() * 2.4, color: hues[(Math.random() * hues.length) | 0] });
        }
        kick();
      }
      function frame(now) {
        raf = 0;
        if (document.hidden) return;
        // Docks, scrolling and animated sidebars can move the input without resizing it.
        place();
        if (!box) { parts = []; return; }
        paint.clearRect(0, 0, box.width, box.height);
        // Embers rise from the composer while the agent works.
        if (busy() && now - lastEmber > 35 && parts.length < MAX_PARTS) {
          lastEmber = now;
          // Embers follow the input, including those already in flight. Click bursts stay in viewport coordinates.
          parts.push({ fraction: Math.random(), x: 0, y: 2, vx: (Math.random() - 0.5) * 0.5,
            vy: -(0.5 + Math.random() * 1.1), gravity: -0.004, life: 1, decay: 0.009 + Math.random() * 0.01,
            r: 1.8 + Math.random() * 2.4, color: hues[(Math.random() * 4) | 0] });
        }
        paint.globalCompositeOperation = 'lighter';
        let live = 0;
        for (const part of parts) {
          part.x += part.vx; part.y += part.vy; part.vy += part.gravity ?? 0.09; part.vx *= 0.985; part.life -= part.decay;
          if (part.life <= 0) continue;
          parts[live++] = part;
          paint.globalAlpha = part.life;
          paint.fillStyle = part.color;
          paint.beginPath();
          const ember = part.fraction !== undefined;
          const x = ember ? box.composer.left + 12 + part.fraction * (box.composer.width - 24) : 0;
          const y = ember ? box.composer.top : 0;
          paint.arc(x + part.x - box.left, y + part.y - box.top, part.r * (0.4 + part.life * 0.6), 0, 6.3);
          paint.fill();
        }
        parts.length = live;
        paint.globalAlpha = 1;
        paint.globalCompositeOperation = 'source-over';
        if (parts.length || busy()) raf = document.hidden ? 0 : requestAnimationFrame(frame);
        else paint.clearRect(0, 0, box.width, box.height);
      }
      const center = node => { const rect = node.getBoundingClientRect(); return [rect.left + rect.width / 2, rect.top + rect.height / 2]; };
      function onDown(event) {
        const button = event.target?.closest?.('[data-dpt-send]');
        if (button && event.button === 0) burst(...center(button), 34, 4.2);
      }
      // Sending with Enter bursts like a click; the key event is only observed, never consumed.
      function onSend(event) {
        if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
        if (!event.target?.closest?.('[data-composer-input]')) return;
        const button = document.querySelector('[data-dpt-send]');
        if (button) burst(...center(button), 34, 4.2);
      }
      const observer = new MutationObserver(() => {
        const now = busy();
        if (wasBusy && !now) {
          place();
          const rect = box?.composer;
          if (rect) {
            burst(rect.left + rect.width / 2, rect.top, 22, 3.2);
            burst(rect.left + rect.width * 0.25, rect.top, 10, 2.4);
            burst(rect.left + rect.width * 0.75, rect.top, 10, 2.4);
          }
        }
        if (now) kick();
        wasBusy = now;
      });
      // During remount the loop sleeps until the composer returns.
      const mounts = new MutationObserver(() => { if (!raf && !box && busy() && !anchor?.isConnected) kick(); });
      mounts.observe(document.body, { childList: true, subtree: true });
      const onResize = () => { if (busy()) kick(); };
      const onVisibility = () => { if (!document.hidden && (parts.length || busy())) kick(); };
      window.addEventListener('resize', onResize);
      document.addEventListener('visibilitychange', onVisibility);
      observer.observe(document.body, { attributes: true, attributeFilter: ['data-dpt-busy'] });
      document.addEventListener('pointerdown', onDown, { capture: true, passive: true });
      document.addEventListener('keydown', onSend, { capture: true, passive: true });
      if (wasBusy) kick();
      return () => {
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVisibility);
        document.removeEventListener('pointerdown', onDown, true);
        document.removeEventListener('keydown', onSend, true);
        observer.disconnect();
        mounts.disconnect();
        resize?.disconnect();
        if (raf) cancelAnimationFrame(raf);
        canvas.remove();
      };
    }

    // A read-only outline of what the effects rely on, copied from the settings page for bug reports.
    function diagnostics() {
      const count = selector => typeof document === 'undefined' ? 0 : document.querySelectorAll(selector).length;
      const current = SESSIONS.current();
      return [
        `${PLUGIN} client | effects=${getEffects()} choice=${String(effectsChoice)} appearance=${appearancePlugin() ?? '-'} ui=${uiOn()}`,
        `session=${current?.id ?? '-'} preset=${current?.preset ?? '-'} busy=${current?.busy === true} working=${SESSIONS.working.size}`,
        `host: composer=${count(COMPOSER)} input=${count('[data-composer-input]')} bubble=${count('[data-message-bubble]')} send=${count('[data-dpt-send]')}`,
        `ui: capsule=${count('.dpt-capsule')} panel=${count('.dpt-panel')} skills=${count('.dpt-skills')}`,
        `ua=${typeof navigator === 'undefined' ? '-' : navigator.userAgent}`,
      ].join('\n');
    }

    return { appearancePlugin, getEffects, getEffectsChoice, subscribeEffects, toggleEffects, watchActiveSession, diagnostics };
  }
  const { appearancePlugin, getEffects, getEffectsChoice, subscribeEffects, toggleEffects, watchActiveSession, diagnostics } = createEffects({ PLUGIN, COMPOSER, BUBBLE, SESSIONS });

  // The skill card in the composer dock: shown only while a compaction asks which loaded skills stay.
  // Each skill has a switch; Confirm sends the choice. The turn waits for it once the card is on screen.
  function createSkillCard({ React, h, tf, commandText, SkillSwitch, projectionValue, useCardReceipts }) {
    const SKILL_ROWS = 4;

    const SkillIcon = () => h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
      h('path', { d: 'M3.5 2.75h6.25L12.5 5.5v7.75H3.5z', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round' }),
      h('path', { d: 'M9.5 2.75V5.75h3M5.75 8.5h4.5M5.75 10.75h3', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' }));

    // Deep PTC's own skills carry a summary in the display language; other skills show the catalog text.
    function skillSummary(row, t) {
      if (!row.name.startsWith('deep-ptc-')) return row.description ?? '';
      const key = 'skillDesc:' + row.name;
      const localized = t(key);
      return typeof localized === 'string' && localized !== '' && localized !== key ? localized : row.description ?? '';
    }

    function SkillCard({ sessionId, state, setSkill, setAll, decide, t }) {
      const [busy, setBusy] = React.useState(false);
      const [expanded, setExpanded] = React.useState(false);
      const id = state.decision.id;
      // The receipt tells the waiting turn that the question reached the screen.
      const ref = useCardReceipts(sessionId, ['skills:' + id]);
      async function run(action) {
        setBusy(true);
        try { await action(); } catch { /* the projection is authoritative */ } finally { setBusy(false); }
      }
      const closing = state.skills.filter(row => !row.enabled).length;
      const rows = expanded ? state.skills : state.skills.slice(0, SKILL_ROWS);
      return h('section', { ref, className: 'dpt-card dpt-skills', 'aria-label': t('skillTitle') },
        h('header', { className: 'dpt-card-head' }, h(SkillIcon),
          h('div', { className: 'dpt-card-titles' },
            h('span', { className: 'dpt-card-title' }, t('skillTitle')),
            h('span', { className: 'dpt-card-sub' }, tf(t, 'skillLoaded', { count: state.skills.length }),
              closing ? h(React.Fragment, null, ' · ', h('span', { 'data-tone': 'warn' }, tf(t, 'skillClosing', { count: closing }))) : null)),
          h('div', { className: 'dpt-card-actions' },
            h('button', { type: 'button', className: 'dpt-btn', disabled: busy || closing === 0, 'aria-busy': busy,
              onClick: () => { void run(() => setAll(true)); } }, t('skillKeepAll')),
            h('button', { type: 'button', className: 'dpt-btn', disabled: busy || closing === state.skills.length, 'aria-busy': busy,
              onClick: () => { void run(() => setAll(false)); } }, t('skillCloseAll')),
            h('button', { type: 'button', className: 'dpt-btn', 'data-primary': '', disabled: busy, 'aria-busy': busy,
              onClick: () => { void run(() => decide(id)); } }, t('skillConfirm')))),
        h('ul', { className: 'dpt-skill-list' }, ...rows.map(row => h('li', { key: row.name, className: 'dpt-skill', 'data-off': row.enabled ? undefined : '' },
          h('div', { className: 'dpt-skill-text' },
            h('span', { className: 'dpt-skill-name' }, h('span', null, row.name)),
            h('span', { className: 'dpt-skill-desc', title: skillSummary(row, t) || t('skillNoDescription') }, skillSummary(row, t) || t('skillNoDescription'))),
          h(SkillSwitch, { on: row.enabled, disabled: busy, label: row.name, onChange: value => { void run(() => setSkill(row.name, value)); } })))),
        h('footer', { className: 'dpt-card-foot' }, h('span', null, t('skillHint')),
          state.skills.length > SKILL_ROWS ? h('button', { type: 'button', className: 'dpt-link', onClick: () => setExpanded(!expanded) },
            expanded ? t('skillShowLess') : tf(t, 'skillShowAll', { count: state.skills.length })) : null));
    }

    function SkillDock(props) {
      // Registered for every session; only the main Deep PTC conversation reads the skill projection.
      let preset;
      try { preset = props.useProjection('agentPreset'); } catch { return null; }
      const delegated = projectionValue(props.useProjection, 'deepPtcCards')?.delegated;
      if (preset !== 'evolve-ptc' || delegated) return null;
      return h(SkillQuestion, props);
    }

    // A component of its own so the projection hook runs on every render of a Deep PTC dock.
    function SkillQuestion(props) {
      // Projection failures are not caught: a silent null would make a broken card look like "no question".
      const state = props.useProjection('deepPtcSkills');
      if (!state?.decision?.open || !Array.isArray(state.skills) || state.skills.length === 0) return null;
      return h(SkillCard, { ...props, state });
    }

    // The skill switches run a host command, and the host logs every command. The log keeps it; the
    // conversation shows nothing for a success and a short line for a failure.
    function SkillCommandRow({ node, t }) {
      const outcome = node?.outcome;
      if (outcome?.kind === 'error') return h('div', { className: 'dpt-command-error', role: 'status' }, commandText(outcome.text, t));
      return h('span', { hidden: true, 'data-dpt-hidden-command': SKILL_COMMAND_NAME });
    }

    const SKILL_COMMAND_NAME = 'deep-ptc-skill-state';

    function runSkillCommand(child, sessionId, payload) {
      const execute = child.remote?.commands?.execute;
      if (typeof execute !== 'function') return Promise.resolve({ ok: false, error: { message: 'unavailable' } });
      // The remote command API takes the full line plus attachments. The JSON payload is command input.
      return execute(sessionId, `/${SKILL_COMMAND_NAME} ` + JSON.stringify(payload), []);
    }

    return { SkillDock, SkillCommandRow, SKILL_COMMAND_NAME, runSkillCommand, skillSummary };
  }
  const { SkillDock, SkillCommandRow, SKILL_COMMAND_NAME, runSkillCommand, skillSummary } = createSkillCard({ React, h, tf, commandText, SkillSwitch, projectionValue, useCardReceipts });

  function SkillSwitch({ on, disabled, label, onChange }) {
    return h('button', { type: 'button', role: 'switch', className: 'dpt-switch', 'aria-checked': on, 'aria-label': label, title: label, disabled,
      onClick: () => { if (!disabled) onChange(!on); } }, h('span', { className: 'dpt-switch-thumb', 'aria-hidden': 'true' }));
  }

  function DirectNote({ useProjection, t }) {
    const cards = projectionValue(useProjection, 'deepPtcCards');
    return cards?.delegated ? h('p', { className: 'dpt-direct', role: 'note' }, t('delegatedDirect')) : null;
  }

  function AssignmentCard({ node, t }) {
    return h('section', { className: 'dpt-cc', 'aria-label': t('delegatedAssignment') },
      h('header', { className: 'dpt-cc-head' }, h('div', { className: 'dpt-cc-titles' },
        h('span', { className: 'dpt-cc-sub' }, t('delegatedAssignment')), h('span', { className: 'dpt-cc-title' }, node.data.title))),
      h('ul', { className: 'dpt-tb-items dpt-cc-body' }, ...node.data.items.map((item, index) => h('li', { key: index, className: 'dpt-cc-text' }, item))));
  }

  function ProjectSync({ sessionId, useProjection, form, refresh }) {
    const deep = projectionValue(useProjection, 'agentPreset') === 'evolve-ptc';
    const enabled = useFormValue(form, 'projectCards') !== false;
    React.useEffect(() => { if (deep && enabled) void refresh().catch(() => {}); }, [sessionId, deep, enabled]);
    return null;
  }

  // ---------------------------------------------------------------------------------------------
  // Conversation cards. They are plugin state, not host cards: the model leaves one through the
  // plugin's own tool, the projection stores it in the session log, and the button runs a host
  // command. They render at the end of the latest turn, in the page flow.
  // ---------------------------------------------------------------------------------------------
  const CARD_COMMAND_NAME = 'deep-ptc-card-act';

  function CardCommandRow({ node, t }) {
    const outcome = node?.outcome;
    if (outcome?.kind === 'error') return h('div', { className: 'dpt-command-error', role: 'status' }, commandText(outcome.text, t));
    return h('span', { hidden: true, 'data-dpt-hidden-command': CARD_COMMAND_NAME });
  }

  // The host's session API, injected on its own so a host without it still renders every card.
  const REMOTE_SESSION = { current: undefined };
  async function sendReply(_child, sessionId, text) {
    try {
      const prompt = REMOTE_SESSION.current?.remote?.session?.prompt;
      if (typeof prompt !== 'function') return false;
      const requestId = globalThis.crypto?.randomUUID?.() ?? `dpt-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const result = await prompt({ requestId, sessionId, mode: 'steer', content: [{ type: 'text', text }] });
      return result?.ok !== false;
    } catch (error) {
      console.warn(`[${PLUGIN}] could not send a message to the model`, error);
      return false;
    }
  }

  function runVirtualCommand(child, sessionId, payload) {
    const execute = child.remote?.commands?.execute;
    if (typeof execute !== 'function') return Promise.resolve({ ok: false, error: { message: 'unavailable' } });
    return execute(sessionId, '/deep-ptc-virtual-dsh ' + JSON.stringify(payload), []);
  }

  // `via` names the surface the user acted on (the chat or the waiting bar): the ledger records it.
  async function runCardCommand(child, sessionId, payload, via = 'chat') {
    const execute = child.remote?.commands?.execute;
    if (typeof execute !== 'function') return Promise.resolve({ ok: false, error: { message: 'unavailable' } });
    const result = await execute(sessionId, `/${CARD_COMMAND_NAME} ` + JSON.stringify({ ...payload, sessionId, via, codedReceipt: true }), []);
    const outcome = result?.value?.result ?? result?.value;
    if (result?.ok && outcome?.kind !== 'error') cardDrafts.clear(cardDrafts.ledgerKey(sessionId, payload));
    return result;
  }

  function createNotices() {
    // Deep PTC also asks every decision as a native question for DSH Go (lib/mobile-mirror.mjs). This
    // client shows the card itself, so it keeps such a request open without drawing it: whoever answers
    // first settles it, and a phone that connects later still receives it.
    const MIRROR_PREFIX = 'dpt:';
    const QUESTION_EVENT = 'user-questions/request';
    const isMirror = request => Array.isArray(request?.questions) && request.questions.length > 0
      && request.questions.every(question => typeof question?.id === 'string' && question.id.startsWith(MIRROR_PREFIX));

    const hold = signal => new Promise((resolve, reject) => {
      const abort = () => reject(Object.assign(new Error('settled on the card'), { name: 'UserQuestionError', code: 'ASK_ABORTED' }));
      if (signal?.aborted) abort();
      else signal?.addEventListener('abort', abort, { once: true });
    });

    // A held mirror still waits for the user, so the session list shows the host's "waiting for an
    // answer" dot instead of the running spinner. The host's own question box would publish that, but
    // it never sees a mirror. Precedence -1: a real host question or approval in the same conversation
    // stays the one the composer answers.
    const waiting = { publish: undefined, scopeOf: undefined };
    let waitingSerial = 0;
    function markWaiting(owner) {
      try {
        const sessionId = waiting.scopeOf?.(owner);
        if (typeof sessionId !== 'string' || sessionId === '' || typeof waiting.publish !== 'function') return () => {};
        return waiting.publish({ key: `deep-ptc:${sessionId}:${++waitingSerial}`, kind: 'question', sessionId }, async () => {});
      } catch { return () => {}; }
    }
    function installWaiting(child) {
      const publish = child.uiSession?.registerPendingInteraction?.(() => -1);
      if (typeof publish !== 'function' || typeof child.sessions?.scopeOf !== 'function') return;
      waiting.publish = publish;
      waiting.scopeOf = owner => child.sessions.scopeOf(owner);
      child.effect(() => () => {
        if (waiting.publish !== publish) return;
        waiting.publish = undefined;
        waiting.scopeOf = undefined;
      }, 'deep-ptc: waiting dot');
    }

    // The host's own question box registered before this plugin and answers without passing on, so the
    // listener has to run first. The forwarded event's private name is read from where `$on` put it.
    function listenFirst(child, event, listener) {
      const hooks = () => child.events?._hooks ?? {};
      const before = new Map(Object.keys(hooks()).map(key => [key, Array.isArray(hooks()[key]) ? hooks()[key].length : 0]));
      const dispose = child.remote.$on(event, listener);
      try {
        const all = hooks();
        const candidates = Object.keys(all).filter(key => key.startsWith('internal/') && key.endsWith('/' + event)
          && (Array.isArray(all[key]) ? all[key].length : 0) > (before.get(key) ?? 0));
        // The deepest matching key is the forwarded event we just joined; a shorter prefix belongs to another client.
        const key = candidates.sort((a, b) => b.length - a.length)[0];
        if (key !== undefined) {
          dispose();
          return child.on(key, listener, { prepend: true });
        }
      } catch { /* keep the plain registration */ }
      try { console.warn('[deep-ptc] could not take the front seat for ' + event + '; a mirrored native question may be drawn twice.'); } catch { /* no console */ }
      return dispose;
    }

    // Struck-bell tones, the same as lib/notify/*.wav, or a saved clip from the host route.
    const NOTES = { ask: [[0, 659.25], [0.13, 987.77]], done: [[0, 523.25], [0.11, 659.25], [0.22, 783.99]] };
    let audio;
    let library;
    let libraryAt = 0;
    const volumeOf = value => {
      const number = Number(value);
      return Number.isFinite(number) ? Math.max(0, Math.min(100, number)) / 100 : 0.7;
    };
    function synth(name, volume) {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Context) return;
      audio ??= new Context();
      void audio.resume?.();
      for (const [start, frequency] of NOTES[name]) {
        for (const [ratio, base, seconds] of [[1, 0.16, 0.8], [2, 0.045, 0.5]]) {
          const at = audio.currentTime + 0.02 + start;
          const gain = audio.createGain();
          const tone = audio.createOscillator();
          tone.frequency.value = frequency * ratio;
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, base * volume), at + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
          tone.connect(gain).connect(audio.destination);
          tone.start(at);
          tone.stop(at + seconds + 0.05);
        }
      }
    }
    async function saved(id) {
      if (typeof fetch !== 'function') return undefined;
      if (library === undefined || Date.now() - libraryAt > 30000) {
        const response = await fetch('/deep-ptc/sounds/list');
        if (!response.ok) return undefined;
        const body = await response.json();
        library = Array.isArray(body?.sounds) ? body.sounds : [];
        libraryAt = Date.now();
      }
      return library.find(row => row.id === id);
    }
    function playClip(row, volume) {
      if (typeof Audio !== 'function') return false;
      const element = new Audio('/deep-ptc/sounds/clip/' + encodeURIComponent(row.id));
      element.volume = volume;
      element.addEventListener('loadedmetadata', () => {
        try { element.currentTime = Math.max(0, Number(row.start) || 0); } catch { /* keep from the start */ }
        void element.play?.()?.catch?.(() => {});
      }, { once: true });
      const span = Math.max(0.2, (Number(row.end) || 0) - (Number(row.start) || 0));
      setTimeout(() => { try { element.pause(); element.removeAttribute('src'); } catch { /* gone */ } }, span * 1000 + 120);
      return true;
    }
    function chime(name, setting) {
      try {
        // Two windows of the same DSH ring once.
        const last = Number(globalThis.localStorage?.getItem('dpt-chime') ?? 0);
        if (Date.now() - last < 700) return;
        globalThis.localStorage?.setItem('dpt-chime', String(Date.now()));
        const volume = volumeOf(typeof setting === 'function' ? setting('notifyVolume') : 70);
        const id = typeof setting === 'function' ? setting(name === 'ask' ? 'notifyCardSound' : 'notifyDoneSound') : undefined;
        if (typeof id === 'string' && id !== '' && id !== 'default') {
          void saved(id).then(row => { if (row === undefined || !playClip(row, volume)) synth(name, volume); }).catch(() => synth(name, volume));
          return;
        }
        synth(name, volume);
      } catch { /* a browser that blocks sound stays silent */ }
    }

    /** @param options - `{ setting(key), deep(sessionId) }`. */
    function installNotices(child, { setting, deep }) {
      if (typeof child.remote?.$on !== 'function') return;
      const heard = new Set();
      // The desktop app's host rings and shows its own notice (lib/notify.mjs).
      const rings = key => setting('notifyHost') !== 'native' && setting(key) !== false;
      const question = function (request, next) {
        if (!isMirror(request)) return next();
        const id = request.questions[0].id;
        if (!heard.has(id)) {
          heard.add(id);
          if (rings('notifySound')) chime('ask', setting);
        }
        const unmark = markWaiting(this);
        return hold(request.signal).finally(unmark);
      };
      child.effect(() => listenFirst(child, QUESTION_EVENT, question), 'deep-ptc: mirrored questions');
      const timers = new Map();
      const status = (id, running) => {
        clearTimeout(timers.get(id));
        timers.delete(id);
        if (running || !deep(id) || !rings('notifyDone')) return;
        timers.set(id, setTimeout(() => { timers.delete(id); chime('done', setting); }, 700));
      };
      child.effect(() => {
        const dispose = child.remote.$on('api-session/status', status);
        return () => { for (const timer of timers.values()) clearTimeout(timer); dispose(); };
      }, 'deep-ptc: task end sound');
    }

    return { installNotices, installWaiting, isMirror, listenFirst };
  }
  const { installNotices, installWaiting } = createNotices();

  function createNoticeOpen() {
    // The desktop notice answers in the host process; this bridge turns its "continue" request into an
    // ordinary UI navigation. Only the desktop main document listens: a remote browser must not jump.
    function localPage() {
      try {
        const page = globalThis.location;
        // Older desktop builds and local web builds use a loopback HTTP page.
        if (page?.hostname === 'localhost' || page?.hostname === '127.0.0.1' || page?.hostname === '::1') return true;
        // Current Desktop serves its main window from the privileged application scheme. The product
        // API is exposed only to that main frame; the protocolVersion-only fallback of a subframe is not enough.
        return page?.protocol === 'dsh-app:' && page?.hostname === 'app'
          && typeof globalThis.dshDesktop?.fileActions?.save === 'function';
      } catch { return false; }
    }
    function installOpenBridge(child, { setting, workspace }) {
      if (typeof EventSource !== 'function' || !localPage()) return;
      if (typeof setting === 'function' && setting('notifyHost') !== 'native') return;
      let source;
      try { source = new EventSource('/deep-ptc/notices/open'); } catch { return; }
      source.onmessage = event => {
        let request;
        try { request = JSON.parse(event.data); } catch { return; }
        const sessionId = request?.sessionId;
        if (typeof sessionId !== 'string' || sessionId === '') return;
        const service = workspace?.();
        if (typeof service?.openSession !== 'function') return;
        try { service.openSession(sessionId); } catch (error) { console.warn('[deep-ptc] could not open the waiting conversation', error); }
      };
      child.effect(() => () => { try { source.close(); } catch { /* already closed */ } }, 'deep-ptc: notice open bridge');
    }
    return { installOpenBridge };
  }
  const { installOpenBridge } = createNoticeOpen();

  // The sound settings: a volume that is heard while it moves, two sources (card and turn end), a
  // library saved on the host, and an upload with a real progress bar plus a waveform trim.
  //
  // Audio lives under $DSH_HOME/storages/deep-ptc-sounds/ (lib/sound-store.mjs) and is reached over the
  // plugin route /deep-ptc/sounds (lib/sound-routes.mjs). The desktop host plays it itself; this panel
  // previews with the same files.

  function createSoundSettings({ React, h, tf, useFormValue }) {
    const API = '/deep-ptc/sounds';
    const FALLBACK = { maxBytes: 30 * 1024 * 1024, extensions: ['.mp3', '.wav', '.m4a'], maxClipSeconds: 30, minClipSeconds: 0.2 };

    const seconds = value => {
      const number = Math.max(0, Number(value) || 0);
      return number >= 10 ? number.toFixed(1) : number.toFixed(2);
    };
    const bytes = value => {
      const number = Number(value) || 0;
      return number >= 1024 * 1024 ? (number / 1024 / 1024).toFixed(1) + ' MB' : Math.round(number / 1024) + ' KB';
    };
    const peaksOf = (buffer, count) => {
      const data = buffer.getChannelData(0);
      const step = Math.max(1, Math.floor(data.length / count));
      const peaks = [];
      for (let index = 0; index < count; index++) {
        let peak = 0;
        const start = index * step;
        for (let cursor = 0; cursor < step && start + cursor < data.length; cursor++) peak = Math.max(peak, Math.abs(data[start + cursor]));
        peaks.push(peak);
      }
      return peaks;
    };

    function SoundSettings({ form, t }) {
      const storedVolume = useFormValue(form, 'notifyVolume');
      const storedCard = useFormValue(form, 'notifyCardSound');
      const storedDone = useFormValue(form, 'notifyDoneSound');
      const [volume, setVolume] = React.useState(typeof storedVolume === 'number' ? storedVolume : 70);
      const [library, setLibrary] = React.useState({ sounds: [], limits: FALLBACK, unavailable: false });
      const [draft, setDraft] = React.useState();
      const [upload, setUpload] = React.useState();
      const [status, setStatus] = React.useState();
      const [confirming, setConfirming] = React.useState();
      const context = React.useRef();
      const throttle = React.useRef(0);
      const persist = React.useRef();

      const writable = form?.getSnapshot?.()?.writable !== false && form !== undefined;
      const limits = library.limits ?? FALLBACK;
      const cardSound = typeof storedCard === 'string' && storedCard !== '' ? storedCard : 'default';
      const doneSound = typeof storedDone === 'string' && storedDone !== '' ? storedDone : 'default';

      React.useEffect(() => { if (typeof storedVolume === 'number') setVolume(storedVolume); }, [storedVolume]);

      function save(key, value) {
        try {
          const revision = form.getSnapshot().revision;
          void Promise.resolve(form.mutate([{ op: 'set', path: [key], value }], revision)).then(ok => { if (!ok) setStatus(t('soundFailed')); }, () => setStatus(t('soundFailed')));
        } catch { setStatus(t('soundFailed')); }
      }

      async function load() {
        try {
          const response = await fetch(API + '/list');
          const body = await response.json();
          if (!response.ok) throw new Error(body?.error ?? 'list failed');
          setLibrary({ sounds: Array.isArray(body.sounds) ? body.sounds : [], limits: { ...FALLBACK, ...(body.limits ?? {}) }, unavailable: false });
        } catch { setLibrary(current => ({ ...current, unavailable: true })); }
      }
      React.useEffect(() => { void load(); }, []);

      function audioContext() {
        const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!Context) return undefined;
        context.current ??= new Context();
        void context.current.resume?.();
        return context.current;
      }

      function tone(percent) {
        const ctx = audioContext();
        if (ctx === undefined) return;
        const level = Math.max(0, Math.min(100, Number(percent) || 0)) / 100;
        for (const [start, frequency] of [[0, 659.25], [0.13, 987.77]]) {
          for (const [ratio, base, length] of [[1, 0.16, 0.5], [2, 0.045, 0.35]]) {
            const at = ctx.currentTime + 0.02 + start;
            const gain = ctx.createGain();
            const oscillator = ctx.createOscillator();
            oscillator.frequency.value = frequency * ratio;
            gain.gain.setValueAtTime(0.0001, at);
            gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, base * level), at + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
            oscillator.connect(gain).connect(ctx.destination);
            oscillator.start(at);
            oscillator.stop(at + length + 0.05);
          }
        }
      }

      function playRow(row, percent, span) {
        if (row === undefined) return;
        try {
          const element = new Audio(API + '/clip/' + encodeURIComponent(row.id));
          element.volume = Math.max(0, Math.min(1, (Number(percent) || 0) / 100));
          element.addEventListener('loadedmetadata', () => {
            try { element.currentTime = Math.max(0, Number(row.start) || 0); } catch { /* start from zero */ }
            void element.play?.()?.catch?.(() => {});
          }, { once: true });
          const length = Math.max(0.2, (Number(row.end) || 0) - (Number(row.start) || 0));
          setTimeout(() => { try { element.pause(); } catch { /* already gone */ } }, Math.min(length, span ?? length) * 1000 + 100);
        } catch { /* a browser that blocks sound stays silent */ }
      }

      function preview(percent) {
        if (cardSound === 'default') { tone(percent); return; }
        const row = library.sounds.find(item => item.id === cardSound);
        if (row === undefined) tone(percent); else playRow(row, percent, 1.6);
      }

      function moved(next) {
        setVolume(next);
        const now = Date.now();
        if (now - throttle.current >= 140) { throttle.current = now; preview(next); }
        clearTimeout(persist.current);
        persist.current = setTimeout(() => save('notifyVolume', next), 350);
      }

      function choose(event) {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (file === undefined) return;
        const name = String(file.name ?? 'sound');
        const extension = '.' + (name.split('.').pop() ?? '').toLowerCase();
        if (!limits.extensions.includes(extension)) { setStatus(t('soundFormat')); return; }
        if (file.size > limits.maxBytes) { setStatus(t('soundTooBig')); return; }
        const request = new XMLHttpRequest();
        request.open('POST', API + '/upload?ext=' + encodeURIComponent(extension));
        request.upload.onprogress = event => {
          if (event.lengthComputable) setUpload({ name, progress: Math.min(99, Math.round(event.loaded / event.total * 100)) });
        };
        request.onerror = () => { setUpload(undefined); setStatus(t('soundFailed')); };
        request.onload = () => {
          setUpload({ name, progress: 100 });
          let body;
          try { body = JSON.parse(request.responseText); } catch { body = {}; }
          if (request.status !== 200 || typeof body.id !== 'string') { setUpload(undefined); setStatus(body.error ?? t('soundFailed')); return; }
          const id = body.id;
          const objectUrl = URL.createObjectURL(file);
          void file.arrayBuffer().then(buffer => {
            const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
            if (Context === undefined) throw new Error('no audio context');
            context.current ??= new Context();
            return context.current.decodeAudioData(buffer);
          }).then(buffer => {
            const duration = Math.max(0, buffer.duration);
            const end = Math.min(duration, Math.max(limits.minClipSeconds, 3));
            setDraft({ id, extension, name: name.replace(/\.[^.]+$/u, ''), duration, objectUrl,
              peaks: peaksOf(buffer, 220), start: 0, end, playing: false });
            setUpload(undefined);
            setStatus(undefined);
          }).catch(() => { setDraft({ id, extension, name: name.replace(/\.[^.]+$/u, ''), duration: 0, objectUrl, peaks: [], start: 0, end: 3, playing: false }); setUpload(undefined); });
        };
        setUpload({ name, progress: 0 });
        request.send(file);
      }

      function previewDraft() {
        if (draft === undefined) return;
        try {
          const element = new Audio(draft.objectUrl);
          element.volume = Math.max(0, Math.min(1, volume / 100));
          element.addEventListener('loadedmetadata', () => {
            try { element.currentTime = draft.start; } catch { /* from zero */ }
            void element.play?.()?.catch?.(() => {});
          }, { once: true });
          const length = Math.max(0.2, draft.end - draft.start);
          setTimeout(() => { try { element.pause(); } catch { /* gone */ } }, length * 1000 + 120);
        } catch { /* silent */ }
      }

      async function saveDraft() {
        if (draft === undefined) return;
        try {
          const response = await fetch(API + '/save', { method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ id: draft.id, extension: draft.extension, name: draft.name, start: draft.start, end: draft.end, duration: draft.duration }) });
          const body = await response.json();
          if (!response.ok) throw new Error(body?.error ?? 'save failed');
          setDraft(undefined);
          setStatus(t('soundSaved'));
          await load();
        } catch (error) { setStatus(String(error?.message ?? t('soundFailed'))); }
      }

      async function discard() {
        if (draft === undefined) return;
        try { URL.revokeObjectURL(draft.objectUrl); } catch { /* gone */ }
        try { await fetch(API + '/discard', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: draft.id, extension: draft.extension }) }); } catch { /* best effort */ }
        setDraft(undefined);
      }

      async function remove(id) {
        try {
          const response = await fetch(API + '/item/' + encodeURIComponent(id), { method: 'DELETE' });
          if (!response.ok) throw new Error('delete failed');
          setConfirming(undefined);
          if (cardSound === id) save('notifyCardSound', 'default');
          if (doneSound === id) save('notifyDoneSound', 'default');
          await load();
        } catch { setStatus(t('soundFailed')); }
      }

      const sourceRow = (label, key, value) => h('div', { className: 'dpt-sound-source' },
        h('span', { className: 'dpt-side-label' }, label),
        h('div', { className: 'dpt-sound-source-row' },
          h('select', { className: 'dpt-sound-select', value, disabled: !writable, 'aria-label': label,
            onChange: event => save(key, event.target.value) },
            h('option', { value: 'default' }, t('soundDefault')),
            ...library.sounds.map(row => h('option', { key: row.id, value: row.id }, row.name))),
          h('button', { type: 'button', className: 'dpt-btn', disabled: !writable,
            onClick: () => { const row = library.sounds.find(item => item.id === value); if (row === undefined) tone(volume); else playRow(row, volume); } },
            t('soundPreview'))));

      const draftView = draft === undefined ? null : h('div', { className: 'dpt-sound-draft' },
        h('div', { className: 'dpt-sound-draft-head' }, h('strong', null, t('soundTrim')),
          h('span', { className: 'dpt-side-note' }, tf(t, 'soundTrimHint', { max: limits.maxClipSeconds }))),
        h('div', { className: 'dpt-wave' },
          draft.peaks.map((peak, index) => h('span', { key: index, className: 'dpt-wave-bar', style: { height: Math.round(Math.max(4, peak * 100)) + '%' } })),
          h('span', { className: 'dpt-wave-sel', style: { left: (draft.start / Math.max(0.001, draft.duration) * 100) + '%',
            width: ((draft.end - draft.start) / Math.max(0.001, draft.duration) * 100) + '%' } })),
        h('label', { className: 'dpt-sound-field' }, t('soundStart'),
          h('input', { type: 'range', min: 0, max: Math.max(0.001, draft.end - limits.minClipSeconds), step: 0.05, value: draft.start,
            onChange: event => setDraft(current => current && ({ ...current, start: Math.min(Number(event.target.value), current.end - limits.minClipSeconds) })) }),
          h('span', { className: 'dpt-side-note' }, seconds(draft.start) + ' s')),
        h('label', { className: 'dpt-sound-field' }, t('soundEnd'),
          h('input', { type: 'range', min: Math.min(draft.duration, draft.start + limits.minClipSeconds), max: Math.min(draft.duration, draft.start + limits.maxClipSeconds), step: 0.05, value: draft.end,
            onChange: event => setDraft(current => current && ({ ...current, end: Math.max(Number(event.target.value), current.start + limits.minClipSeconds) })) }),
          h('span', { className: 'dpt-side-note' }, seconds(draft.end) + ' s')),
        h('p', { className: 'dpt-side-note' }, tf(t, 'soundLength', { length: seconds(draft.end - draft.start) })),
        h('label', { className: 'dpt-sound-field' }, t('soundName'),
          h('input', { type: 'text', className: 'dpt-sound-input', value: draft.name, maxLength: 80,
            onChange: event => setDraft(current => current && ({ ...current, name: event.target.value })) })),
        h('div', { className: 'dpt-sound-actions' },
          h('button', { type: 'button', className: 'dpt-btn', onClick: previewDraft }, t('soundPlaySelection')),
          h('button', { type: 'button', className: 'dpt-btn dpt-btn-primary', disabled: !writable, onClick: () => { void saveDraft(); } }, t('soundSave')),
          h('button', { type: 'button', className: 'dpt-btn', onClick: () => { void discard(); } }, t('soundCancel'))));

      return h('div', { className: 'dpt-sound-settings' },
        h('div', { className: 'dpt-side-section' },
          h('div', { className: 'dpt-side-label' }, h('span', null, t('soundVolume')), h('span', { className: 'dpt-side-note' }, volume + '%')),
          h('input', { type: 'range', className: 'dpt-range', min: 0, max: 100, step: 1, value: volume, disabled: !writable,
            'aria-label': t('soundVolume'), onChange: event => moved(Number(event.target.value)) }),
          h('p', { className: 'dpt-side-note' }, t('soundVolumeHint'))),
        sourceRow(t('soundCardSource'), 'notifyCardSound', cardSound),
        sourceRow(t('soundDoneSource'), 'notifyDoneSound', doneSound),
        library.unavailable ? h('p', { className: 'dpt-side-note' }, t('soundUnavailable')) : null,
        h('div', { className: 'dpt-side-section' },
          h('div', { className: 'dpt-side-label' }, h('span', null, t('soundLibrary'))),
          library.sounds.length === 0 ? h('p', { className: 'dpt-side-note' }, t('soundEmpty'))
            : h('ul', { className: 'dpt-sound-list' }, ...library.sounds.map(row => h('li', { key: row.id, className: 'dpt-sound-item' },
              h('span', { className: 'dpt-sound-name' }, row.name),
              h('span', { className: 'dpt-side-note' }, seconds(row.end - row.start) + ' s · ' + bytes(row.size)),
              h('button', { type: 'button', className: 'dpt-btn', onClick: () => playRow(row, volume) }, t('soundPreview')),
              confirming === row.id
                ? h('button', { type: 'button', className: 'dpt-btn dpt-btn-danger', onClick: () => { void remove(row.id); } }, t('soundConfirmDelete'))
                : h('button', { type: 'button', className: 'dpt-btn', onClick: () => setConfirming(row.id) }, t('soundDelete'))))),
          h('div', { className: 'dpt-sound-upload' },
            h('label', { className: 'dpt-btn' }, t('soundUpload'),
              h('input', { type: 'file', accept: limits.extensions.join(','), style: { display: 'none' }, disabled: !writable, onChange: choose })),
            h('p', { className: 'dpt-side-note' }, tf(t, 'soundUploadHint', { max: Math.round(limits.maxBytes / 1024 / 1024) }))),
          upload === undefined ? null : h('div', { className: 'dpt-sound-progress' },
            h('div', { className: 'dpt-sound-progress-track' }, h('div', { className: 'dpt-sound-progress-fill', style: { width: upload.progress + '%' } })),
            h('span', { className: 'dpt-side-note' }, tf(t, 'soundUploading', { name: upload.name, progress: upload.progress }))),
          draftView),
        status === undefined ? null : h('p', { className: 'dpt-side-note', role: 'status' }, status));
    }

    return { SoundSettings };
  }
  const { SoundSettings } = createSoundSettings({ React, h, tf, useFormValue });

  // The feature tree as the settings page and the cards read it: the same tree as lib/core/features.mjs.
  // A feature takes effect only while every feature above it is on; its own switch keeps its value.
  function createFeatures({ React }) {
    const FEATURE_TREE = {
      conversationCards: [],
      questionCards: ['conversationCards'],
      taskSystem: ['questionCards'],
      deepSleep: ['taskSystem'],
      projectProposals: ['conversationCards'],
      mobileCards: ['conversationCards'],
      noticeAnswers: ['conversationCards'],
      projectCards: [],
      creativeMode: [],
      virtualDsh: ['creativeMode'],
      deepGroup: [],
      sounds: [],
      notifySound: ['sounds', 'conversationCards'],
      notifyDone: ['sounds'],
    };
    // `taskBrief` (2.8.1 and earlier) keeps the task system off until `taskSystem` itself is written.
    const LEGACY = { taskSystem: 'taskBrief' };
    // Which feature a card kind belongs to (lib/interaction/interaction.mjs FEATURE_OF_KIND).
    const FEATURE_OF_KIND = { card: 'conversationCards', question: 'questionCards', 'task-ask': 'taskSystem',
      'task-confirm': 'taskSystem', 'task-adjust': 'taskSystem', 'sleep-confirm': 'deepSleep' };

    function featureTree(read) {
      const own = name => {
        const value = read(name);
        if (value === false) return false;
        const legacy = LEGACY[name];
        return !(legacy !== undefined && value === undefined && read(legacy) === false);
      };
      const effective = name => own(name) && (FEATURE_TREE[name] ?? []).every(effective);
      // The first feature above this one that is off, for the hint under a greyed switch.
      const blockedBy = name => {
        for (const parent of FEATURE_TREE[name] ?? []) {
          if (!own(parent)) return parent;
          const above = blockedBy(parent);
          if (above !== undefined) return above;
        }
        return undefined;
      };
      return { own, effective, blockedBy };
    }

    const noSubscribe = () => () => {};
    /** The tree over the settings form, re-read whenever the form changes. */
    function useFeatures(form) {
      const subscribe = React.useCallback(listener => form?.subscribe?.(listener) ?? noSubscribe(), [form]);
      const read = React.useCallback(() => { try { return form?.getSnapshot?.()?.value; } catch { return undefined; } }, [form]);
      const value = React.useSyncExternalStore(subscribe, read, read);
      return React.useMemo(() => featureTree(key => value?.[key]), [value]);
    }

    return { FEATURE_TREE, FEATURE_OF_KIND, featureTree, useFeatures };
  }
  const { FEATURE_OF_KIND, featureTree, useFeatures } = createFeatures({ React });

  // The host command's outcome, reduced to an error text or nothing.
  function commandError(result, t) {
    if (result?.ok === false) return result.error?.message ?? 'failed';
    const outcome = result?.value?.result ?? result?.value;
    return outcome?.kind === 'error' ? commandText(outcome.text, t) : undefined;
  }

  // One in-memory store for the lifetime of this client. Chat, waiting dock and member
  // tabs may mount the same card simultaneously, or unmount it during navigation.
  function createCardDrafts({ React }) {
    const entries = new Map();
    const pending = new Set();
    function begin(id) {
      if (!id || pending.has(id)) return false;
      pending.add(id);
      bump(id);
      return true;
    }
    function release(id) {
      if (pending.delete(id)) bump(id);
      if (!listeners.has(id) && !entries.has(id)) forget(id);
    }
    const listeners = new Map();
    const revisions = new Map();
    const key = (sessionId, ...parts) => sessionId ? JSON.stringify([sessionId, ...parts]) : undefined;
    const ledgerKey = (sessionId, card) => key(sessionId, 'ledger', card.id, card.rev);
    const revision = id => revisions.get(id) ?? 0;
    function notify(id) {
      for (const fn of listeners.get(id) ?? []) fn();
    }
    function bump(id) {
      revisions.set(id, revision(id) + 1);
      notify(id);
    }
    function forget(id) {
      revisions.delete(id);
    }
    function clear(id) {
      if (!id || !entries.delete(id)) return;
      bump(id);
      if (!listeners.has(id)) forget(id);
    }
    function useSubscription(id) {
      const subscribe = React.useCallback(fn => {
        if (!id) return () => {};
        const set = listeners.get(id) ?? new Set();
        listeners.set(id, set);
        set.add(fn);
        return () => {
          set.delete(fn);
          if (!set.size) {
            listeners.delete(id);
            if (!entries.has(id)) forget(id);
          }
        };
      }, [id]);
      return subscribe;
    }
    function usePending(id) {
      const subscribe = useSubscription(id);
      const read = () => !id || pending.has(id);
      return React.useSyncExternalStore(subscribe, read, read);
    }
    function useField(id, field, initial) {
      const [local, setLocal] = React.useState(initial);
      const subscribe = useSubscription(id);
      // Subscribe to a primitive revision. The value itself may come from a fresh initializer
      // after a clear; useSyncExternalStore must not be asked to cache that object for us.
      const snapshot = () => id ? revision(id) : 0;
      React.useSyncExternalStore(subscribe, snapshot, snapshot);
      const fallback = typeof initial === 'function' ? initial() : initial;
      const read = () => {
        if (!id) return local;
        const entry = entries.get(id);
        return entry && Object.hasOwn(entry, field) ? entry[field] : fallback;
      };
      const value = read();
      const write = next => {
        if (!id) return setLocal(next);
        if (pending.has(id)) return;
        const updated = typeof next === 'function' ? next(read()) : next;
        const entry = entries.get(id);
        entries.delete(id);
        entries.set(id, { ...entry, [field]: updated });
        // Bound abandoned drafts without evicting inputs currently shown on screen.
        if (entries.size > 256) {
          for (const old of entries.keys()) if (!listeners.has(old)) { entries.delete(old); forget(old); break; }
        }
        bump(id);
      };
      return [value, write];
    }
    return { key, ledgerKey, useField, clear, begin, release, usePending };
  }
  const cardDrafts = createCardDrafts({ React });
  // The task cards and the deep sleep confirmation as they render in the chat and in the waiting dock.
  // Bodies come from lib/tasks/task-bodies.mjs and lib/sleep/sleep-body.mjs; every answer goes to the
  // server through the card command, which records it and tells the model itself.
  function createTaskCards({ React, h, tf, commandError, cardDrafts }) {
    const SECTION_ORDER = ['goal', 'constraint', 'step', 'deliverable', 'acceptance', 'context'];
    const isPreview = section => section === 'step' || section === 'deliverable';
    const stroke = { stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' };
    const TaskIcon = () => h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': 'true' },
      h('rect', { x: 3, y: 2.5, width: 10, height: 11, rx: 2, ...stroke }),
      h('path', { d: 'm5.5 6.5 1.2 1.2 2.3-2.4M5.5 10.5h5', ...stroke }));
    const MoonIcon = () => h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': 'true' },
      h('path', { d: 'M12.8 9.6A5.2 5.2 0 0 1 6.4 3.2a5.2 5.2 0 1 0 6.4 6.4Z', ...stroke }));

    /** Send one answer; resolves to an error text or undefined. */
    async function answer(run, answers, t) {
      try { return commandError(await run('answer', { answers }), t); } catch (error) { return String(error?.message ?? error); }
    }

    function Head({ card, icon, kicker, status, t }) {
      return h('header', { className: 'dpt-cc-head' },
        h('span', { className: 'dpt-cc-icon dpt-cq-icon' }, h(icon)),
        h('div', { className: 'dpt-cc-titles' },
          h('span', { className: 'dpt-cq-kicker' }, t(kicker)),
          h('span', { className: 'dpt-cc-title' }, card.title)),
        status ? h('span', { className: 'dpt-cc-pill', 'data-phase': status.phase, role: 'status' }, status.text) : null);
    }

    // A waiting card says so; a settled one names the decision; an archived one says why it is closed.
    function statusOf(card, archived, decided, t) {
      if (card.phase === 'answered' && decided) return { phase: 'stopped', text: decided };
      if (archived === 'unanswered') return { phase: 'archived', text: t('cardUnanswered') };
      if (archived === 'superseded') return { phase: 'archived', text: t('cardSuperseded') };
      if (archived !== undefined) return { phase: 'archived', text: t('questionUnanswered') };
      return { phase: 'question', text: t('questionWaiting') };
    }

    /** Task items grouped by section, each beside the words it quotes (or marked inferred). */
    function ItemGroups({ items, notes, onNote, editing, pending, t }) {
      return h('div', { className: 'dpt-tb-body' }, ...SECTION_ORDER.map(section => {
        const rows = items.filter(item => item.section === section);
        if (!rows.length) return null;
        return h('div', { key: section, className: 'dpt-tb-group', 'data-section': section },
          h('div', { className: 'dpt-tb-heading' },
            h('span', { className: 'dpt-tb-group-label' }, t('taskSection_' + section)),
            isPreview(section) ? h('span', { className: 'dpt-tb-preview', title: t('taskPreviewHint') }, t('taskPreview')) : null),
          h(section === 'step' ? 'ol' : 'ul', { className: 'dpt-tb-items', 'aria-label': t('taskSection_' + section) }, ...rows.map(item => h('li', { key: item.id, className: 'dpt-tb-item', 'data-status': item.status ?? (item.done ? 'done' : undefined) },
            h('span', { className: 'dpt-tb-id' }, item.id),
            h('div', { className: 'dpt-tb-main' },
              h('span', { className: 'dpt-tb-text' }, item.text),
              item.quote && item.quote !== item.text ? h('span', { className: 'dpt-tb-quote' }, tf(t, 'taskQuote', { quote: item.quote })) : null,
              item.done?.evidence ? h('span', { className: 'dpt-tb-quote' }, tf(t, 'taskEvidence', { evidence: item.done.evidence })) : null,
              editing ? h('input', { className: 'dpt-cc-input', disabled: pending, value: notes?.[item.id] ?? '', placeholder: t('taskItemNote'),
                'aria-label': tf(t, 'taskItemNoteFor', { id: item.id }), onChange: event => onNote(item.id, event.target.value) }) : null),
            item.inferred ? h('span', { className: 'dpt-tb-basis' }, t('taskInferred')) : null))));
      }));
    }

    function Foot({ message, note, children }) {
      return h(React.Fragment, null,
        message ? h('p', { className: 'dpt-cc-errors', role: 'alert' }, message) : null,
        h('footer', { className: 'dpt-cc-foot' }, note ? h('p', { className: 'dpt-cc-note' }, note) : h('span'),
          h('div', { className: 'dpt-cc-actions' }, children)));
    }
    const button = (label, onClick, { primary, danger, disabled } = {}) => h('button', { key: label, type: 'button', className: 'dpt-cc-btn',
      'data-primary': primary ? '' : undefined, 'data-danger': danger ? '' : undefined, disabled, onClick }, label);

    // ---- task-confirm -----------------------------------------------------------------------------
    function TaskConfirmCard({ card, archived, run, pending, t, draftKey }) {
      const live = archived === undefined;
      const refused = card.requiresHostShutdown === true;
      const [editing, setRevising] = cardDrafts.useField(draftKey, 'editing', false);
      const revising = refused || editing;
      const [notes, setNotes] = cardDrafts.useField(draftKey, 'notes', {});
      const [note, setNote] = cardDrafts.useField(draftKey, 'note', '');
      const [message, setMessage] = React.useState();
      const result = card.result?.answers;
      const decided = result?.decision === 'confirm' ? t('taskConfirmed') : result?.decision === 'revise' ? t('taskRevising') : undefined;
      async function send(answers) { setMessage(await answer(run, answers, t)); }
      const kicker = refused ? 'taskHostRefused' : card.mode === 'keep' ? 'taskKeepKicker' : card.mode === 'reconfirm' ? 'taskReconfirmKicker' : 'taskConfirmKicker';
      const hasRevision = note.trim() !== '' || Object.values(notes).some(text => text.trim() !== '');
      return h('section', { className: 'dpt-cc dpt-cq dpt-tb', 'data-family': 'task', 'data-answered': card.phase === 'answered' ? '' : undefined,
        'data-archived': live ? undefined : archived, 'aria-label': card.title },
        h(Head, { card, icon: TaskIcon, kicker, status: statusOf(card, archived, decided, t), t }),
        refused ? h('p', { className: 'dpt-tk-host-warning', role: live ? 'alert' : undefined }, t('taskHostWarning')) : null,
        card.note ? h('p', { className: 'dpt-cc-note dpt-tk-lead' }, card.note) : null,
        h(ItemGroups, { items: card.items ?? [], notes, editing: live && revising, pending, t,
          onNote: (id, text) => { setNotes(current => ({ ...current, [id]: text })); setMessage(undefined); } }),
        result?.decision === 'revise' ? h('p', { className: 'dpt-cq-answer' }, [result.note, ...Object.entries(result.notes ?? {}).map(([id, text]) => `${id}: ${text}`)].filter(Boolean).join('\n')) : null,
        live && revising ? h('div', { className: 'dpt-tk-revise' },
          h('textarea', { className: 'dpt-cq-text', disabled: pending, value: note, placeholder: t('taskReviseNote'), 'aria-label': t('taskReviseNote'),
            onChange: event => { setNote(event.target.value); setMessage(undefined); } })) : null,
        live ? h(Foot, { message, note: t(revising ? 'taskReviseHint' : card.mode === 'keep' ? 'taskKeepHint' : 'taskConfirmHint') },
          revising
            ? [refused ? null : button(t('taskBack'), () => setRevising(false), { disabled: pending }),
              button(t('taskSendRevision'), () => { void send({ decision: 'revise', ...note.trim() ? { note } : {}, notes }); }, { primary: true, disabled: pending || !hasRevision })]
            : [button(t('taskRevise'), () => setRevising(true), { disabled: pending }),
              button(t(card.mode === 'keep' ? 'taskKeep' : 'taskConfirm'), () => { void send({ decision: 'confirm' }); }, { primary: true, disabled: pending })])
          : null);
    }

    // ---- task-adjust ------------------------------------------------------------------------------
    function AdjustRow({ row, kept, onToggle, live, t }) {
      if (row.op === 'drop') return h('li', { className: 'dpt-tk-row', 'data-op': 'drop' },
        h('span', { className: 'dpt-tk-op' }, t('taskOp_drop')), h('span', { className: 'dpt-tk-after' }, t('taskDropText')),
        row.because ? h('span', { className: 'dpt-tb-quote' }, row.because) : null);
      return h('li', { className: 'dpt-tk-row', 'data-op': row.op, 'data-skipped': kept ? undefined : '' },
        h('label', { className: 'dpt-tk-pick' },
          h('input', { type: 'checkbox', checked: kept, disabled: !live, onChange: () => onToggle(row.key) }),
          h('span', { className: 'dpt-tk-op' }, t('taskOp_' + row.op)),
          row.id ? h('span', { className: 'dpt-tb-id' }, row.id) : null,
          row.section ? h('span', { className: 'dpt-tb-id' }, t('taskSection_' + row.section)) : null,
          isPreview(row.section) ? h('span', { className: 'dpt-tb-preview', title: t('taskPreviewHint') }, t('taskPreview')) : null),
        h('div', { className: 'dpt-tk-pair' },
          row.before ? h('span', { className: 'dpt-tk-before' }, row.before) : null,
          row.after ? h('span', { className: 'dpt-tk-after' }, row.after) : null),
        row.because ? h('span', { className: 'dpt-tb-quote' }, row.because) : null);
    }

    function TaskAdjustCard({ card, archived, run, pending, t, draftKey }) {
      const live = archived === undefined;
      const result = card.result?.answers;
      const [skip, setSkip] = cardDrafts.useField(draftKey, 'skip', () => new Set(result?.skip ?? []));
      const [note, setNote] = cardDrafts.useField(draftKey, 'note', '');
      const [message, setMessage] = React.useState();
      const rows = card.rows ?? [];
      const drop = rows.some(row => row.op === 'drop');
      const decided = result?.decision === 'apply' ? t(drop ? 'taskCancelled' : 'taskApplied') : result?.decision === 'reject' ? t(drop ? 'taskRetained' : 'taskRejected') : undefined;
      const toggle = key => setSkip(current => { const next = new Set(current); if (next.has(key)) next.delete(key); else next.add(key); return next; });
      async function send(answers) { setMessage(await answer(run, answers, t)); }
      const kept = rows.filter(row => !skip.has(row.key)).length;
      return h('section', { className: 'dpt-cc dpt-cq dpt-tb', 'data-family': 'task', 'data-answered': card.phase === 'answered' ? '' : undefined,
        'data-archived': live ? undefined : archived, 'aria-label': card.title },
        h(Head, { card, icon: TaskIcon, kicker: card.blocked ? 'taskBlockedKicker' : 'taskAdjustKicker', status: statusOf(card, archived, decided, t), t }),
        card.reason ? h('p', { className: 'dpt-cc-note dpt-tk-lead' }, card.reason) : null,
        h('ul', { className: 'dpt-tk-rows' }, ...rows.map(row => h(AdjustRow, { key: row.key, row, kept: !skip.has(row.key), onToggle: toggle, live: live && !pending, t }))),
        result?.note ? h('p', { className: 'dpt-cq-answer' }, result.note) : null,
        live ? h('div', { className: 'dpt-tk-revise' },
          h('input', { className: 'dpt-cc-input', disabled: pending, value: note, placeholder: t('taskAdjustNote'), 'aria-label': t('taskAdjustNote'),
            onChange: event => { setNote(event.target.value); setMessage(undefined); } })) : null,
        live ? h(Foot, { message, note: t(drop ? 'taskCancelHint' : 'taskAdjustHint') },
          button(t(drop ? 'taskRetain' : 'taskReject'), () => { void send({ decision: 'reject', ...note.trim() ? { note } : {} }); }, { disabled: pending }),
          button(t(drop ? 'taskCancelConfirm' : rows.length > 1 ? 'taskApplySelected' : 'taskApply'), () => { void send({ decision: 'apply', skip: [...skip], ...note.trim() ? { note } : {} }); },
            { primary: !drop, danger: drop, disabled: pending || kept === 0 }))
          : null);
    }

    // ---- sleep-confirm ----------------------------------------------------------------------------
    function SleepConfirmCard({ card, archived, run, pending, t, draftKey }) {
      const live = archived === undefined;
      const result = card.result?.answers;
      const [quota, setQuota] = cardDrafts.useField(draftKey, 'quota', card.quota !== undefined ? String(card.quota) : '');
      const [revising, setRevising] = cardDrafts.useField(draftKey, 'editing', false);
      const [note, setNote] = cardDrafts.useField(draftKey, 'note', '');
      const [message, setMessage] = React.useState();
      const decided = result?.decision === 'start' ? t('sleepStarted') : result?.decision === 'revise' ? t('taskRevising') : undefined;
      async function send(answers) { setMessage(await answer(run, answers, t)); }
      const rows = [...card.rows ?? [], { label: t('sleepRounds'), value: String(card.rounds ?? '') }];
      return h('section', { className: 'dpt-cc dpt-cq', 'data-family': 'sleep', 'data-answered': card.phase === 'answered' ? '' : undefined,
        'data-archived': live ? undefined : archived, 'aria-label': card.title },
        h(Head, { card, icon: MoonIcon, kicker: 'sleepConfirmKicker', status: statusOf(card, archived, decided, t), t }),
        h('div', { className: 'dpt-cc-body' },
          h('dl', { className: 'dpt-cc-rows' }, ...rows.flatMap((row, index) => [h('dt', { key: 'k' + index }, row.label), h('dd', { key: 'v' + index }, row.value)])),
          h('p', { className: 'dpt-cc-note' }, t('sleepRulesText')),
          live ? h('label', { className: 'dpt-tk-quota' }, h('span', null, t('sleepQuota')),
            h('input', { className: 'dpt-cc-input', disabled: pending, type: 'number', min: 20, max: 200, step: 1, inputMode: 'numeric', value: quota, placeholder: '20',
              onChange: event => { setQuota(event.target.value); setMessage(undefined); } }))
            : result?.quota ? h('p', { className: 'dpt-cc-note' }, tf(t, 'sleepQuotaChosen', { count: result.quota })) : null,
          live && revising ? h('textarea', { className: 'dpt-cq-text', disabled: pending, value: note, placeholder: t('taskReviseNote'), 'aria-label': t('taskReviseNote'),
            onChange: event => { setNote(event.target.value); setMessage(undefined); } }) : null,
          result?.note ? h('p', { className: 'dpt-cq-answer' }, result.note) : null),
        live ? h(Foot, { message, note: t(revising ? 'taskReviseHint' : 'sleepConfirmHint') },
          revising
            ? [button(t('taskBack'), () => setRevising(false), { disabled: pending }),
              button(t('taskSendRevision'), () => { void send({ decision: 'revise', ...note.trim() ? { note } : {} }); }, { primary: true, disabled: pending })]
            : [button(t('taskRevise'), () => setRevising(true), { disabled: pending }),
              button(t('sleepStart'), () => { void send({ decision: 'start', ...quota.trim() ? { quota: quota.trim() } : {} }); }, { primary: true, disabled: pending })])
          : null);
    }

    return { TaskConfirmCard, TaskAdjustCard, SleepConfirmCard, ItemGroups, SECTION_ORDER };
  }
  const { TaskConfirmCard, TaskAdjustCard, SleepConfirmCard, ItemGroups } = createTaskCards({ React, h, tf, commandError, cardDrafts });

  // This pure module also ships in the client bundle. A session owns its ledger.
  // id identifies the subject, rev identifies the issue, posted orders it against
  // chat, and anchor only determines where to render it. Titles carry no identity.
  function createCardLifecycle() {
    const mainOnly = new Set(['task-ask', 'task-confirm', 'task-adjust', 'sleep-confirm']);
    const waitsFor = card => (card.kind ?? 'card') !== 'card' || !!card.actions?.length;
    const isWaiting = card => card.phase === 'stopping' || (card.phase === 'open' && !card.result && waitsFor(card));

    function latestVersions(state) {
      const latest = new Map();
      for (const card of state?.versions ?? []) {
        const prior = latest.get(card.id);
        if (!prior || card.rev > prior.rev) latest.set(card.id, card);
      }
      return latest;
    }

    function readOnly(state, card) {
      if ((state.side || state.delegated) && !(card.posted >= (state.own ?? 0))) return state.side ? 'side-inherited' : 'subagent';
      if (state.side && mainOnly.has(card.kind)) return 'side-readonly';
    }

    function archivedReason(state, card, latest = latestVersions(state)) {
      if (!card) return 'unknown';
      const reason = readOnly(state, card);
      if (reason) return reason;
      if (card.phase === 'unanswered') return 'unanswered';
      if (latest.get(card.id)?.rev !== card.rev) return 'superseded';
      if (card.phase === 'dismissed') return 'dismissed';
      if (card.turn !== state.turn && !isWaiting(card)) return 'earlier-turn';
      if (card.phase === 'stopping') return 'running';
      if (card.phase !== 'open') return 'settled';
    }

    function waiting(state) {
      return [...latestVersions(state).values()].filter(card => !readOnly(state, card) && isWaiting(card))
        .sort((a, b) => a.rev - b.rev);
    }

    // Only unanswered inputs are retired. A button that is already executing
    // must retain its real outcome, and a display remains visible.
    function interrupt(state, seq) {
      const pending = new Set(waiting(state).filter(card => card.phase === 'open' && card.posted < seq));
      if (!pending.size) return state;
      const interruption = { seq, cards: [...pending].map(({ id, rev, kind }) => ({ id, rev, kind })) };
      return { ...state, interruption, versions: state.versions.map(card => pending.has(card)
        ? { ...card, phase: 'unanswered', interruptedAt: seq } : card) };
    }

    function closeTask(state, closed) {
      // Leave the deciding card to record its own receipt. Unrelated questions
      // and already running actions are independent of the task's authority.
      const obsolete = new Set(waiting(state).filter(card => mainOnly.has(card.kind) && card.id !== closed.card));
      if (!obsolete.size) return state;
      return { ...state, versions: state.versions.map(card => obsolete.has(card) ? { ...card, phase: 'dismissed' } : card) };
    }

    return { waitsFor, isWaiting, latestVersions, archivedReason, waiting, interrupt, closeTask };
  }
  function createConversationCards({ lifecycle, React, h, tf, commandError, Boundary, useCardReceipts, useFeatures, FEATURE_OF_KIND, TaskConfirmCard, TaskAdjustCard, SleepConfirmCard, cardDrafts }) {
    const CARD_PHASES = { stopping: 'cardStopping', stopped: 'cardStopped', failed: 'cardFailed', dismissed: 'cardDismissed' };
    // Built-in card layout. The model chooses blocks (lib/card-blocks.mjs); each block has one renderer
    // here, so every card shares one typography, spacing and colour system. Charts carry one series in
    // the validated categorical slots; every value is also printed, so colour never carries meaning alone.
    const svg = (size, children) => h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' }, ...children);
    const stroke = { stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' };
    const CARD_ICONS = {
      info: [h('circle', { key: 1, cx: 8, cy: 8, r: 6, ...stroke }), h('path', { key: 2, d: 'M8 7.2v3.6M8 5.2v.1', ...stroke })],
      chart: [h('path', { key: 1, d: 'M2.5 13.5h11M4.5 11V8M8 11V4.5M11.5 11V6.5', ...stroke })],
      clock: [h('circle', { key: 1, cx: 8, cy: 8, r: 6, ...stroke }), h('path', { key: 2, d: 'M8 4.8V8l2.2 1.4', ...stroke })],
      check: [h('circle', { key: 1, cx: 8, cy: 8, r: 6, ...stroke }), h('path', { key: 2, d: 'm5.4 8.2 1.8 1.8 3.5-3.8', ...stroke })],
      alert: [h('path', { key: 1, d: 'M8 2.5 14 13H2L8 2.5Z', ...stroke }), h('path', { key: 2, d: 'M8 6.5v3M8 11.3v.1', ...stroke })],
      task: [h('rect', { key: 1, x: 3, y: 2.5, width: 10, height: 11, rx: 2, ...stroke }), h('path', { key: 2, d: 'M5.8 6h4.4M5.8 8.5h4.4M5.8 11h2.4', ...stroke })],
      server: [h('rect', { key: 1, x: 2.5, y: 3, width: 11, height: 4, rx: 1.3, ...stroke }), h('rect', { key: 2, x: 2.5, y: 9, width: 11, height: 4, rx: 1.3, ...stroke }), h('path', { key: 3, d: 'M5 5h.1M5 11h.1', ...stroke })],
      spark: [h('path', { key: 1, d: 'M8 2.5 9.3 6.7 13.5 8l-4.2 1.3L8 13.5 6.7 9.3 2.5 8l4.2-1.3L8 2.5Z', ...stroke })],
      list: [h('path', { key: 1, d: 'M6 4.5h7.5M6 8h7.5M6 11.5h7.5M2.8 4.5h.1M2.8 8h.1M2.8 11.5h.1', ...stroke })],
      flow: [h('circle', { key: 1, cx: 4, cy: 4, r: 1.6, ...stroke }), h('circle', { key: 2, cx: 12, cy: 12, r: 1.6, ...stroke }), h('path', { key: 3, d: 'M4 5.6v2.9c0 1.1.9 2 2 2h4.4', ...stroke })],
    };
    const TONE_ICON = { info: 'info', success: 'check', warn: 'alert', danger: 'alert' };
    const CardIcon = ({ name, size = 16 }) => svg(size, CARD_ICONS[name] ?? CARD_ICONS.info);
    const SERIES = ['var(--cc-s1)', 'var(--cc-s2)', 'var(--cc-s3)', 'var(--cc-s4)', 'var(--cc-s5)'];
    const toneOf = value => ['success', 'warn', 'danger', 'neutral'].includes(value) ? value : undefined;

    function formatNumber(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return String(value ?? '');
      const digits = Math.abs(value) >= 100 ? 0 : Math.abs(value) >= 10 ? 1 : 2;
      try { return value.toLocaleString(undefined, { maximumFractionDigits: digits }); } catch { return String(value); }
    }
    const withUnit = (value, unit) => unit ? `${formatNumber(value)} ${unit}`.replace(/ (%)$/u, '$1') : formatNumber(value);
    const caption = (title, side) => title || side ? h('p', { className: 'dpt-cc-cap' }, h('span', null, title ?? ''), side ? h('span', null, side) : null) : null;

    function StatsBlock({ block }) {
      const arrow = { up: '↑', down: '↓', flat: '→' };
      return h('div', { className: 'dpt-cc-stats' }, ...block.items.map((item, index) => h('div', { key: index, className: 'dpt-cc-stat', 'data-tone': toneOf(item.tone) },
        h('span', { className: 'dpt-cc-stat-label', title: item.label }, item.label),
        h('span', { className: 'dpt-cc-stat-value' }, item.value),
        item.delta || item.hint ? h('span', { className: 'dpt-cc-stat-foot' },
          item.delta ? h('span', { className: 'dpt-cc-delta', 'data-tone': toneOf(item.tone) }, `${arrow[item.trend] ?? ''}${item.trend ? ' ' : ''}${item.delta}`) : null,
          item.hint ? h('span', null, item.hint) : null) : null)));
    }

    function RowsBlock({ block }) {
      return h('dl', { className: 'dpt-cc-rows' }, ...block.items.flatMap((row, index) => [
        h('dt', { key: `k${index}` }, row.label), h('dd', { key: `v${index}` }, row.value ?? '')]));
    }

    function ProgressBlock({ block }) {
      return h('div', null, ...block.items.map((item, index) => {
        const max = item.max ?? 100;
        const ratio = Math.max(0, Math.min(1, item.value / max));
        const shown = item.max === undefined ? `${formatNumber(item.value)}%` : `${formatNumber(item.value)} / ${formatNumber(max)}`;
        return h('div', { key: index, className: 'dpt-cc-meter' },
          h('div', { className: 'dpt-cc-meter-head' }, h('span', null, item.label), h('span', null, shown)),
          h('div', { className: 'dpt-cc-track', role: 'progressbar', 'aria-label': item.label, 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': item.value, 'data-tone': toneOf(item.tone) },
            h('span', { className: 'dpt-cc-fill', style: { width: `${ratio * 100}%` } })));
      }));
    }

    function BarsBlock({ block, sharedPeak }) {
      const peak = sharedPeak || Math.max(...block.items.map(item => item.value), 0) || 1;
      return h('figure', { style: { margin: 0 } }, caption(block.title, block.unit),
        h('ul', { className: 'dpt-cc-bars' }, ...block.items.map((item, index) => h('li', { key: index, title: `${item.label}: ${withUnit(item.value, block.unit)}` },
          h('span', { className: 'dpt-cc-bar-label' }, item.label),
          h('span', { className: 'dpt-cc-bar-track' }, h('span', { className: 'dpt-cc-bar', 'data-tone': toneOf(item.tone), style: { width: `${(item.value / peak) * 100}%` } })),
          h('span', { className: 'dpt-cc-bar-value' }, withUnit(item.value, block.unit))))));
    }

    // One series over ordered points, with a crosshair and a tooltip for the nearest point.
    function LineBlock({ block }) {
      const [hover, setHover] = React.useState();
      const points = block.points;
      const lo = Math.min(...points);
      const hi = Math.max(...points);
      const span = hi - lo || 1;
      const W = 300;
      const H = 96;
      const pad = 6;
      const x = index => points.length === 1 ? W / 2 : (index / (points.length - 1)) * W;
      const y = value => pad + (1 - (value - lo) / span) * (H - pad * 2);
      const path = points.map((value, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)} ${y(value).toFixed(1)}`).join(' ');
      const area = `${path} L${W} ${H} L0 ${H} Z`;
      const label = index => block.labels?.[index] ?? `#${index + 1}`;
      const last = points[points.length - 1];
      const move = event => {
        const box = event.currentTarget.getBoundingClientRect?.();
        if (!box || box.width === 0) return;
        const ratio = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
        setHover(Math.round(ratio * (points.length - 1)));
      };
      const summary = points.map((value, index) => `${label(index)} ${withUnit(value, block.unit)}`).join(', ');
      return h('figure', { style: { margin: 0 } },
        caption(block.title, `${withUnit(last, block.unit)}`),
        h('div', { className: 'dpt-cc-chart', onPointerMove: move, onPointerLeave: () => setHover(undefined) },
          h('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': `${block.title ?? ''} ${summary}`.trim() },
            h('line', { className: 'dpt-cc-grid', x1: 0, x2: W, y1: y(hi), y2: y(hi) }),
            h('line', { className: 'dpt-cc-grid', x1: 0, x2: W, y1: y(lo), y2: y(lo) }),
            h('path', { className: 'dpt-cc-area', d: area }),
            h('path', { className: 'dpt-cc-line', d: path }),
            hover !== undefined ? h('line', { className: 'dpt-cc-cross', x1: x(hover), x2: x(hover), y1: 0, y2: H }) : null),
          h('span', { className: 'dpt-cc-dot', style: { left: `${(x(hover ?? points.length - 1) / W) * 100}%`, top: `${(y(points[hover ?? points.length - 1]) / H) * 100}%` } }),
          hover !== undefined ? h('span', { className: 'dpt-cc-tip', role: 'status', style: { left: `${(x(hover) / W) * 100}%`, top: `${(y(points[hover]) / H) * 100}%` } },
            `${label(hover)} · ${withUnit(points[hover], block.unit)}`) : null),
        h('div', { className: 'dpt-cc-axis' },
          h('span', null, block.labels?.[0] ?? `min ${withUnit(lo, block.unit)}`),
          h('span', null, block.labels ? block.labels[points.length - 1] : `max ${withUnit(hi, block.unit)}`)));
    }

    // Share of a whole: segments with a 2px gap, the total in the middle and a labelled legend.
    function DonutBlock({ block, t }) {
      const [hover, setHover] = React.useState();
      const total = block.items.reduce((sum, item) => sum + item.value, 0) || 1;
      const R = 40;
      const C = 2 * Math.PI * R;
      const gap = block.items.filter(item => item.value > 0).length > 1 ? 2 : 0;
      let offset = 0;
      const segments = block.items.map((item, index) => {
        const length = (item.value / total) * C;
        const segment = { index, dash: Math.max(0, length - gap), offset };
        offset += length;
        return segment;
      });
      const pct = value => `${Math.round((value / total) * 1000) / 10}%`;
      return h('figure', { style: { margin: 0 } }, caption(block.title),
        h('div', { className: 'dpt-cc-donut', 'data-hover': hover === undefined ? undefined : '' },
          h('svg', { viewBox: '0 0 100 100', role: 'img', 'aria-label': block.items.map(item => `${item.label} ${withUnit(item.value, block.unit)} (${pct(item.value)})`).join(', ') },
            h('g', { transform: 'rotate(-90 50 50)' }, ...segments.map(segment => h('circle', { key: segment.index, className: 'dpt-cc-seg', cx: 50, cy: 50, r: R,
              stroke: SERIES[segment.index], strokeDasharray: `${segment.dash} ${C}`, strokeDashoffset: -segment.offset,
              'data-on': hover === segment.index ? '' : undefined,
              onPointerEnter: () => setHover(segment.index), onPointerLeave: () => setHover(undefined) }))),
            h('text', { className: 'dpt-cc-total', x: 50, y: 52, textAnchor: 'middle' }, hover === undefined ? withUnit(total, block.unit) : pct(block.items[hover].value)),
            h('text', { className: 'dpt-cc-total-sub', x: 50, y: 64, textAnchor: 'middle' }, hover === undefined ? t('cardTotal') : block.items[hover].label)),
          h('ul', { className: 'dpt-cc-legend' }, ...block.items.map((item, index) => h('li', { key: index, 'data-on': hover === index ? '' : undefined,
            onPointerEnter: () => setHover(index), onPointerLeave: () => setHover(undefined) },
            h('span', { className: 'dpt-cc-swatch', style: { background: SERIES[index] } }),
            h('span', null, item.label),
            h('span', { className: 'dpt-cc-num' }, withUnit(item.value, block.unit)),
            h('span', { className: 'dpt-cc-pct' }, pct(item.value)))))));
    }

    function StepsBlock({ block, t }) {
      const mark = state => state === 'done' ? svg(10, [h('path', { key: 1, d: 'm3.5 8.3 3 3 6-6.3', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' })])
        : state === 'failed' ? svg(10, [h('path', { key: 1, d: 'm4.5 4.5 7 7m0-7-7 7', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' })]) : null;
      return h('ol', { className: 'dpt-cc-steps' }, ...block.items.map((item, index) => h('li', { key: index, className: 'dpt-cc-step', 'data-state': item.state },
        h('span', { className: 'dpt-cc-mark' }, mark(item.state)),
        h('span', { className: 'dpt-cc-step-text' },
          h('span', { className: 'dpt-cc-sr' }, `${t(`cardStep_${item.state}`)}: `),
          h('span', { className: 'dpt-cc-step-label' }, item.label),
          item.value ? h('span', { className: 'dpt-cc-step-value' }, item.value) : null))));
    }

    function TableBlock({ block, explore, t }) {
      const [filter, setFilter] = React.useState('');
      const [sort, setSort] = React.useState(null);
      const rows = block.rows.filter(row => row.some(cell => cell.toLowerCase().includes(filter.trim().toLowerCase())));
      if (sort) rows.sort((a, b) => sort.direction * a[sort.index].localeCompare(b[sort.index], undefined, { numeric: true }));
      const heading = (column, index) => {
        const direction = sort?.index === index ? sort.direction : 0;
        return h('th', { key: index, scope: 'col', 'aria-sort': direction ? (direction > 0 ? 'ascending' : 'descending') : undefined },
          explore ? h('button', { type: 'button', onClick: () => setSort({ index, direction: direction === 1 ? -1 : 1 }) },
            column, direction > 0 ? ' ↑' : direction < 0 ? ' ↓' : ' ↕') : column);
      };
      return h('div', { className: 'dpt-cc-table-wrap' },
        explore ? h('input', { className: 'dpt-cc-input', type: 'search', value: filter, placeholder: t('exploreFilter'),
          'aria-label': t('exploreFilter'), onChange: event => setFilter(event.target.value) }) : null,
        h('table', { className: 'dpt-cc-table' },
          h('thead', null, h('tr', null, ...block.columns.map(heading))),
          h('tbody', null, ...rows.map((row, index) => h('tr', { key: index }, ...row.map((cell, column) => h('td', { key: column }, cell)))))),
        !rows.length ? h('p', { role: 'status' }, t('exploreEmpty')) : null);
    }

    // A presentation has no seat in the decision ledger. Only a separate,
    // explicit card action can send information or execute anything.
    function ExplorerBlock({ block, t }) {
      const [index, select] = React.useState(0);
      const view = block.views[index] ?? block.views[0];
      const label = block.title || t('explorePosition');
      const viewBlock = (child, i) => {
        // Corresponding bars keep one scale, even when the largest reading is on another page.
        const sharedPeak = child.type === 'bars' ? Math.max(...block.views.flatMap(row => {
          const peer = row.blocks[i];
          return peer?.type === 'bars' && peer.unit === child.unit ? peer.items.map(item => item.value) : [];
        })) : undefined;
        return h(BLOCK_VIEWS[child.type], { key: i, block: child, t, explore: true, sharedPeak });
      };
      return h('section', { className: 'dpt-explorer', 'aria-label': label },
        block.title ? h('div', { className: 'dpt-cc-cap' }, block.title) : null,
        block.mode === 'slider'
          ? h('label', { className: 'dpt-explore-range' }, h('span', null, view.label),
            h('input', { type: 'range', min: 0, max: block.views.length - 1, step: 1, value: index,
              'aria-label': label, 'aria-valuetext': view.label, onChange: event => select(Number(event.target.value)) }),
            h('span', null, (index + 1) + ' / ' + block.views.length))
          : h('div', { className: 'dpt-explore-tabs', role: 'group', 'aria-label': label },
            ...block.views.map((row, i) => h('button', { type: 'button', key: i, 'aria-pressed': index === i, onClick: () => select(i) }, row.label))),
        h('div', { key: index, className: 'dpt-explore-view', 'aria-live': 'polite' },
          ...view.blocks.map(viewBlock)));
    }

    const TagsBlock = ({ block }) => h('div', { className: 'dpt-cc-tags' }, ...block.items.map((item, index) =>
      h('span', { key: index, className: 'dpt-cc-tag', 'data-tone': toneOf(item.tone) }, item.label)));
    const TextBlock = ({ block }) => h('p', { className: 'dpt-cc-text' }, block.text);
    const CalloutBlock = ({ block }) => {
      const tone = block.tone && block.tone !== 'info' ? block.tone : undefined;
      return h('div', { className: 'dpt-cc-callout', 'data-tone': tone, role: tone === 'danger' ? 'alert' : undefined },
        h(CardIcon, { name: TONE_ICON[block.tone] ?? 'info' }), h('span', null, block.text));
    };

    // Interactive blocks. Their values stay in the client until a button sends them; the server
    // validates them again before anything runs.
    function ChoiceBlock({ block, value, setValue, disabled, allowCustom, t }) {
      const [writing, setWriting] = React.useState(false);
      const picked = Array.isArray(value) ? value : value === undefined ? [] : [value];
      // A written answer is any value outside the listed options; picking one replaces it.
      const written = allowCustom === true && typeof value === 'string' && value !== ''
        && !block.options.some(option => option.value === value);
      const open = written || (allowCustom === true && writing && value === '');
      const toggle = option => {
        if (!block.multiple) { setWriting(false); return setValue(option); }
        setValue(picked.includes(option) ? picked.filter(item => item !== option) : [...picked, option]);
      };
      return h('div', { className: 'dpt-cc-choice', role: block.multiple ? 'group' : 'radiogroup', 'aria-label': block.label ?? block.name },
        block.label ? h('p', { className: 'dpt-cc-cap' }, h('span', null, block.label)) : null,
        h('div', { className: 'dpt-cc-options' }, ...block.options.map(option => {
          const on = picked.includes(option.value);
          return h('button', { key: typeof option.value === 'symbol' ? ':custom answer' : option.value, type: 'button', className: 'dpt-cc-option', disabled,
            role: block.multiple ? 'checkbox' : 'radio', 'aria-checked': on, 'data-multiple': block.multiple ? '' : undefined,
            onClick: () => toggle(option.value) },
            h('span', { className: 'dpt-cc-option-mark', 'aria-hidden': 'true' }),
            h('span', { className: 'dpt-cc-option-text' },
              option.effect === 'pause'
                ? h('span', { className: 'dpt-cc-option-label' }, option.label, h('span', { className: 'dpt-tag', 'data-effect': 'pause' }, t('cardEffectPause')))
                : h('span', { className: 'dpt-cc-option-label' }, option.label),
              option.hint ? h('span', { className: 'dpt-cc-option-hint' }, option.hint) : null));
        }), allowCustom === true ? h('button', { key: ':written answer', type: 'button', className: 'dpt-cc-option', disabled,
          role: 'radio', 'aria-checked': open, onClick: () => { setWriting(true); setValue(''); } },
          h('span', { className: 'dpt-cc-option-mark', 'aria-hidden': 'true' }),
          h('span', { className: 'dpt-cc-option-text' }, h('span', { className: 'dpt-cc-option-label' }, t('reviewOther')))) : null),
        open ? h('textarea', { className: 'dpt-cq-text', rows: 2, value: written ? value : '', maxLength: 300, disabled,
          placeholder: t('cardOtherHint'), 'aria-label': block.label ?? block.name,
          onChange: event => setValue(event.target.value) }) : null);
    }

    function FieldBlock({ block, value, setValue, disabled }) {
      const id = React.useId ? React.useId() : `dpt-field-${block.name}`;
      return h('div', { className: 'dpt-cc-field' },
        h('label', { htmlFor: id }, block.label),
        h('span', { className: 'dpt-cc-input-wrap' },
          h('input', { id, className: 'dpt-cc-input', type: block.kind, value: value ?? '', disabled,
            ...block.kind === 'number' ? { min: block.min, max: block.max, step: block.step ?? 'any', inputMode: 'decimal' } : {},
            onChange: event => setValue(event.target.value) }),
          block.unit ? h('span', { className: 'dpt-cc-input-unit' }, block.unit) : null));
    }

    const BLOCK_VIEWS = { stats: StatsBlock, rows: RowsBlock, progress: ProgressBlock, bars: BarsBlock, line: LineBlock,
      donut: DonutBlock, steps: StepsBlock, table: TableBlock, tags: TagsBlock, text: TextBlock, callout: CalloutBlock,
      choice: ChoiceBlock, field: FieldBlock, explorer: ExplorerBlock };
    const INTERACTIVE = new Set(['choice', 'field']);

    // A block the client does not know (a newer server) is skipped rather than breaking the card.
    function CardBlock({ block, t, values, setValue, disabled, actions }) {
      const View = BLOCK_VIEWS[block?.type];
      if (!View) return null;
      const input = INTERACTIVE.has(block.type) ? { value: values[block.name], setValue: next => setValue(block.name, next), disabled } : {};
      // A choice the card's commands never substitute keeps the user's 「其他」 answer.
      const custom = block.type === 'choice' && !block.multiple && !commandBound(actions, block.name);
      return h(Boundary, null, h(View, { block, t, ...input, ...(custom ? { allowCustom: true } : {}) }));
    }

    // Initial input values: what the user last sent, else what the card preselects.
    function initialValues(card) {
      const values = {};
      for (const block of Array.isArray(card.blocks) ? card.blocks : []) {
        if (!INTERACTIVE.has(block?.type) || !block.name) continue;
        const sent = card.result?.values?.[block.name];
        values[block.name] = sent !== undefined ? (block.multiple ? sent.split(' ').filter(Boolean) : sent) : block.value;
      }
      return values;
    }

    const PLACEHOLDERS = /\{([A-Za-z][A-Za-z0-9_]{0,23})\}/gu;
    // A value a button command substitutes: a written answer must never reach it.
    const commandBound = (actions, name) => (actions ?? []).some(action =>
      typeof action.run?.command === 'string' && action.run.command.includes('{' + name + '}'));
    const present = value => value !== undefined && value !== '' && !(Array.isArray(value) && value.length === 0);

    // Names a button needs before it can be pressed: every {name} its command or reply uses.
    function missingFor(action, values) {
      const templates = [action.run?.command, typeof action.reply === 'string' ? action.reply : undefined].filter(Boolean);
      return [...new Set(templates.flatMap(template => [...template.matchAll(PLACEHOLDERS)].map(match => match[1])))]
        .filter(name => !present(values[name]));
    }

    const { isWaiting: needsDecision, latestVersions, archivedReason, waiting } = lifecycle;
    const ARCHIVE_LABEL = { superseded: 'cardSuperseded', 'earlier-turn': 'cardArchived', unanswered: 'cardUnanswered' };
    const closeButton = (t, disabled, onClick) => h('button', { type: 'button', className: 'dpt-cc-close', disabled, 'aria-label': t('cardDismiss'), title: t('cardDismiss'), onClick },
      svg(14, [h('path', { key: 1, d: 'm4.5 4.5 7 7m0-7-7 7', ...stroke })]));

    function CardHead({ card, t, badge, onClose, pending }) {
      return h('header', { className: 'dpt-cc-head' },
        h('span', { className: 'dpt-cc-icon' }, h(CardIcon, { name: card.icon ?? TONE_ICON[card.tone] ?? 'info' })),
        h('div', { className: 'dpt-cc-titles' },
          h('span', { className: 'dpt-cc-title' }, card.title),
          card.subtitle ? h('span', { className: 'dpt-cc-sub' }, card.subtitle) : null),
        badge ? h('span', { className: 'dpt-cc-pill', 'data-phase': badge.phase, role: 'status' }, badge.text) : null,
        onClose ? closeButton(t, pending, onClose) : null);
    }

    // A closed card collapses to one line in the history and can be read again.
    function ClosedStub({ card, t }) {
      const [open, setOpen] = React.useState(false);
      if (open) return h('div', { className: 'dpt-cc-stub-open' },
        h('button', { type: 'button', className: 'dpt-cc-stub', 'aria-expanded': true, onClick: () => setOpen(false) }, tf(t, 'cardClosedStub', { title: card.title })),
        h(CardView, { card, archived: 'dismissed', t }));
      return h('button', { type: 'button', className: 'dpt-cc-stub', 'aria-expanded': false, onClick: () => setOpen(true) }, tf(t, 'cardClosedStub', { title: card.title }));
    }

    function CardView({ card, size = card.size, archived, run, pending, t, draftKey }) {
      const blocks = Array.isArray(card.blocks) ? card.blocks
        : Array.isArray(card.lines) && card.lines.length > 0 ? [{ type: 'rows', items: card.lines }] : [];
      const actions = Array.isArray(card.actions) ? card.actions : [];
      const [values, setValues] = cardDrafts.useField(draftKey, 'values', () => initialValues(card));
      const [message, setMessage] = React.useState();
      const live = archived === undefined;
      const errors = Array.isArray(card.result?.errors) ? card.result.errors : [];
      const setValue = (name, value) => { setValues(current => ({ ...current, [name]: value })); setMessage(undefined); };
      async function press(action) {
        setMessage(undefined);
        const result = await run('act', { key: action.id, values });
        const error = commandError(result, t);
        if (error !== undefined) setMessage(error);
      }
      // Settled or archived: say what happened, quietly, in the corner.
      const badge = card.phase === 'stopping' ? { phase: 'stopping', text: t('cardStopping') }
        : card.phase === 'failed' ? { phase: 'failed', text: t('cardFailed') }
        : card.result?.label && card.phase !== 'open' ? { phase: 'stopped', text: tf(t, 'cardChose', { action: card.result.label }) }
        : ARCHIVE_LABEL[archived] ? { phase: 'archived', text: t(ARCHIVE_LABEL[archived]) } : undefined;
      return h('section', { className: 'dpt-cc', 'data-tone': card.tone && card.tone !== 'info' ? card.tone : undefined,
        'data-size': size === 'half' || size === 'third' ? size : undefined, 'data-archived': live ? undefined : archived, 'aria-label': card.title },
        h(CardHead, { card, t, badge, pending, onClose: live ? () => { void run('dismiss'); } : undefined }),
        blocks.length > 0 ? h('div', { className: 'dpt-cc-body' }, ...blocks.map((block, index) =>
          h(CardBlock, { key: index, block, t, values, setValue, disabled: pending || !live, actions }))) : null,
        errors.length > 0 ? h('ul', { className: 'dpt-cc-errors' }, ...errors.map((error, index) => h('li', { key: index }, error))) : null,
        card.result?.jobId ? h('p', { className: 'dpt-cc-note', role: 'status' }, `${t('jobs')} · ${card.result.jobId}`) : null,
        message ? h('p', { className: 'dpt-cc-errors', role: 'alert' }, message) : null,
        card.note || (live && actions.length > 0) ? h('footer', { className: 'dpt-cc-foot' },
          card.note ? h('p', { className: 'dpt-cc-note' }, card.note) : null,
          live && actions.length > 0 ? h('div', { className: 'dpt-cc-actions' }, ...actions.map(action => {
            const missing = missingFor(action, values);
            return h('button', { key: action.id, type: 'button', className: 'dpt-cc-btn',
              'data-primary': action.style === 'primary' ? '' : undefined, 'data-danger': action.style === 'danger' ? '' : undefined,
              disabled: pending || missing.length > 0, 'aria-busy': pending,
              title: missing.length > 0 ? tf(t, 'cardNeeds', { names: missing.join(', ') }) : undefined,
              onClick: () => { void press(action); } }, ...(action.effect === 'pause'
                ? [action.label ?? t('cardStopDefault'), h('span', { className: 'dpt-tag', 'data-effect': 'pause' }, t('cardEffectPause'))]
                : [action.label ?? t('cardStopDefault')]));
          })) : null) : null);
    }

    // ---- Question cards ---------------------------------------------------------------------------
    const QuestionIcon = () => svg(16, [h('circle', { key: 1, cx: 8, cy: 8, r: 6, ...stroke }),
      h('path', { key: 2, d: 'M6.3 6.4a1.8 1.8 0 1 1 2.5 1.7c-.5.2-.8.6-.8 1.1v.4M8 11.3v.1', ...stroke })]);

    function initialAnswers(card) {
      if (card.result?.answers) return card.result.answers;
      const answers = {};
      if (card.review) return answers;
      for (const question of card.questions ?? []) if (question.recommended !== undefined) answers[question.id] = question.recommended;
      return answers;
    }

    const CUSTOM = Symbol('custom answer');
    function QuestionField({ question, value, setValue, disabled, answered, review, t }) {
      if (question.type === 'text') {
        if (answered) return h('p', { className: 'dpt-cq-answer' }, value || '—');
        return h('textarea', { className: 'dpt-cq-text', rows: 2, value: value ?? '', placeholder: question.placeholder, disabled,
          'aria-label': question.prompt, onChange: event => setValue(event.target.value) });
      }
      const block = { name: question.id, options: question.options, multiple: question.type === 'multi' };
      if (answered) {
        if (value?.custom !== undefined) return h('p', { className: 'dpt-cq-answer' }, value.custom);
        // An answered question shows only what was chosen.
        const picked = new Set(Array.isArray(value) ? value : value === undefined ? [] : [value]);
        return h('div', { className: 'dpt-cc-tags' }, ...question.options.filter(option => picked.has(option.value))
          .map(option => h('span', { key: option.value, className: 'dpt-cc-tag', 'data-tone': 'success' }, option.label)));
      }
      // Every option question ends with 「其他」: the options may not cover what the user means, and a
      // written answer reaches the model exactly like a chosen one.
      const custom = value?.custom !== undefined;
      const options = [...block.options, { value: CUSTOM, label: t('reviewOther') }];
      return h(React.Fragment, null,
        h(ChoiceBlock, { block: { ...block, options }, value: custom ? CUSTOM : value, disabled, t,
          setValue: next => {
            if (next === CUSTOM || (Array.isArray(next) && next.includes(CUSTOM) && !custom)) setValue({ custom: value?.custom ?? '' });
            else setValue(Array.isArray(next) ? next.filter(v => v !== CUSTOM) : next);
          } }),
        custom ? h('textarea', { className: 'dpt-cq-text', autoFocus: true, rows: 2, value: value.custom, maxLength: 1000, disabled,
          placeholder: t(review ? 'reviewRewriteHint' : 'questionOtherHint'), 'aria-label': question.prompt,
          onChange: e => setValue({ custom: e.target.value }) }) : null);
    }

    function QuestionCard({ card, archived, run, pending, t, onAnswer, kicker, children, draftKey }) {
      const [draft, setAnswers] = cardDrafts.useField(draftKey, 'answers', () => initialAnswers(card));
      const answers = card.result?.answers ?? draft;
      const [message, setMessage] = React.useState();
      const live = archived === undefined;
      const answered = card.phase === 'answered';
      const questions = live && card.review ? card.questions.slice(0, 1) : card.questions ?? [];
      const missing = questions.filter(question => question.optional !== true && !present(answers[question.id]?.custom?.trim() ?? answers[question.id]));
      async function submit(event) {
        event?.preventDefault?.();
        setMessage(undefined);
        if (!live || pending || missing.length) return;
        if (onAnswer) {
          try { setMessage(await onAnswer(answers.decision)); } catch (error) { setMessage(String(error?.message ?? error)); }
          return;
        }
        const error = commandError(await run('answer', { answers }), t);
        if (error !== undefined) setMessage(error);
      }
      // A briefing card's answer is recorded at once but reaches the model only when the whole batch is
      // answered, so it says "recorded" rather than "sent".
      const status = answered ? { phase: 'stopped', text: t(card.briefing ? 'questionRecorded' : 'questionAnswered') }
        : live ? { phase: 'question', text: t('questionWaiting') } : { phase: 'archived', text: t('questionUnanswered') };
      // A briefing card names the batch and its place in it, so the user knows how many are still open.
      const heading = card.briefing && Number.isSafeInteger(card.seriesIndex) && Number.isSafeInteger(card.seriesTotal)
        ? tf(t, 'questionBatch', { index: card.seriesIndex, total: card.seriesTotal })
        : t(kicker ?? (card.kind === 'task-ask' ? 'taskAskKicker' : card.review === 'brief' ? 'briefClarify' : card.review === 'project' ? 'projectClarify' : 'questionKicker'));
      // The confirmation card of an unattended run shows the settings it will follow as a short table.
      const summary = Array.isArray(card.summary) && card.summary.length > 0
        ? h('dl', { className: 'dpt-cc-rows dpt-cq-summary' }, ...card.summary.flatMap((row, index) => [
          h('dt', { key: `k${index}` }, row.label), h('dd', { key: `v${index}` }, row.value ?? '')]))
        : null;
      return h('form', { className: 'dpt-cc dpt-cq', 'data-answered': answered ? '' : undefined, 'data-archived': live ? undefined : archived,
        'data-family': card.review === 'project' ? 'project' : card.review === 'brief' || card.kind === 'task-ask' ? 'task' : undefined,
        'aria-label': card.title, onSubmit: event => { void submit(event); } },
        h('header', { className: 'dpt-cc-head' },
          h('span', { className: 'dpt-cc-icon dpt-cq-icon' }, h(QuestionIcon)),
          h('div', { className: 'dpt-cc-titles' },
            h('span', { className: 'dpt-cq-kicker' }, heading),
            h('span', { className: 'dpt-cc-title' }, card.title),
            card.subtitle ? h('span', { className: 'dpt-cc-sub' }, card.subtitle) : null),
          h('span', { className: 'dpt-cc-pill', 'data-phase': status.phase, role: 'status' }, status.text)),
        summary,
        h('ol', { className: 'dpt-cq-list' }, ...questions.map((question, index) => h('li', { key: question.id, className: 'dpt-cq-item' },
          card.title === question.prompt && onAnswer ? null : h('p', { className: 'dpt-cq-prompt' }, h('span', { className: 'dpt-cq-num' }, index + 1), question.prompt,
            question.group ? h('span', { className: 'dpt-cq-group' }, t('taskGroup_' + question.group)) : null,
            question.optional ? h('span', { className: 'dpt-cq-optional' }, t('questionOptional')) : null),
          children,
          h(QuestionField, { question, value: answers[question.id], answered, disabled: pending || !live, review: card.review, t,
            setValue: value => { setAnswers(current => ({ ...current, [question.id]: value })); setMessage(undefined); } })))),
        message ? h('p', { className: 'dpt-cc-errors', role: 'alert' }, message) : null,
        live ? h('footer', { className: 'dpt-cc-foot' },
          h('p', { className: 'dpt-cc-note' }, missing.length > 0 ? tf(t, 'questionRemaining', { count: missing.length }) : t('questionReady')),
          h('div', { className: 'dpt-cc-actions' },
            h('button', { type: 'submit', className: 'dpt-cc-btn', 'data-primary': '', disabled: pending || missing.length > 0, 'aria-busy': pending }, t('questionSubmit')))) : null);
    }

    function DecisionCard({ kind, title, text, review, selected, children, onDecide, outcome, feedback, allowYes = true, t, draftKey }) {
      const [busy, setBusy] = React.useState(false);
      const variants = review?.options;
      const candidates = variants?.map(option => ({ value: option.value, label: option.label,
        hint: [option.text !== option.label ? option.text : '', option.hint].filter(Boolean).join(' · ') })) ??
        [{ value: 'yes', label: text }];
      const question = { id: 'decision', type: 'single', prompt: review?.question ?? title,
        options: [...(allowYes ? candidates : []), { value: 'no', label: t('reviewSkip') }] };
      const value = outcome === 'returned' ? { custom: feedback } : outcome === 'declined' ? 'no' : selected ?? 'yes';
      const card = { title: question.prompt, review: kind, questions: [question], phase: outcome ? 'answered' : 'open',
        ...(outcome ? { result: { answers: { decision: value } } } : {}) };
      async function submit(answer) {
        setBusy(true);
        try { return await onDecide(answer); } finally { setBusy(false); }
      }
      return h(QuestionCard, { card, draftKey, archived: outcome, kicker: kind === 'brief' ? 'briefTitle' : 'projectTab',
        onAnswer: submit, pending: busy, t }, children);
    }

    // ---- Layout -----------------------------------------------------------------------------------
    // Pair consecutive displays in order. Decisions and explicit full widths
    // break a row. A trailing unpaired card spans it. Width is handled by CSS.
    function canPair(card) {
      if ((card.kind ?? 'card') !== 'card' || card.actions?.length || card.size === 'full') return false;
      if (card.size) return true;
      const blocks = card.blocks ?? [];
      return blocks.length <= 3 && !blocks.some(block =>
        (block.type === 'table' && block.columns.length > 3) ||
        (block.type === 'line' && block.points.length > 12) ||
        (block.items?.length ?? 0) > 6 || (block.text?.length ?? 0) > 280);
    }

    function layoutSizes(cards) {
      const sizes = new Map();
      for (let i = 0; i < cards.length;) {
        const card = cards[i];
        if (!canPair(card) || !cards[i + 1] || !canPair(cards[i + 1])) {
          sizes.set(card, 'full');
          i++;
          continue;
        }
        // Preserve intentionally authored legacy three-card groups.
        const trio = cards[i + 2] && cards.slice(i, i + 3).every(row => row.size === 'third' && canPair(row));
        const count = trio ? 3 : 2;
        for (let n = 0; n < count; n++) sizes.set(cards[i++], trio ? 'third' : 'half');
      }
      return sizes;
    }

    // Each turn draws the card versions posted in it; only the newest version in the latest turn is live.
    // Every pending card shows where it was posted, at once: no card waits hidden behind another, so a
    // decision left open further up (or by an interrupted turn) never holds the next one back.
    const KIND_VIEWS = { question: QuestionCard, 'task-ask': QuestionCard, 'task-confirm': TaskConfirmCard, 'task-adjust': TaskAdjustCard, 'sleep-confirm': SleepConfirmCard };
    const viewOf = version => KIND_VIEWS[version.kind] ?? CardView;

    /** Whether a version shows now: its feature takes effect. Question cards from older releases name their review. */
    function shown(features, version) {
      if (version.review === 'project') return features.effective('projectCards');
      if (version.review === 'brief') return true;
      return features.effective(FEATURE_OF_KIND[version.kind ?? 'card'] ?? 'conversationCards');
    }

    // Every mounted anchor receives the same immutable projection. Index it once.
    const indexes = new WeakMap();
    function indexOfLedger(state) {
      if (!state) return;
      if (indexes.has(state)) return indexes.get(state);
      const latest = latestVersions(state);
      const anchors = new Map();
      const archived = new Map();
      for (const row of state.versions ?? []) {
        const anchor = String(row.anchor ?? row.rev);
        if (!anchors.has(anchor)) anchors.set(anchor, []);
        anchors.get(anchor).push(row);
        const reason = archivedReason(state, row, latest);
        if (reason) archived.set(row, reason);
      }
      const index = { anchors, archived, waiting: waiting(state), cleaned: new Set() };
      indexes.set(state, index);
      return index;
    }

    function useLedgerIndex(state, sessionId) {
      const index = state?.sessionId && state.sessionId !== sessionId ? undefined : indexOfLedger(state);
      React.useEffect(() => {
        if (!sessionId || !index || index.cleaned.has(sessionId)) return;
        index.cleaned.add(sessionId);
        for (const row of index.archived.keys()) {
          const id = cardDrafts.ledgerKey(sessionId, row);
          cardDrafts.clear(id);
          cardDrafts.release(id);
        }
      }, [sessionId, index]);
      return index;
    }

    function ConversationCards({ anchor, sessionId, useProjection, run, form, t }) {
      const versionKey = version => cardDrafts.ledgerKey(sessionId, version) ?? version.id + ':' + version.rev;
      const index = useLedgerIndex(useProjection('deepPtcCards'), sessionId);
      const features = useFeatures(form);
      const here = (index?.anchors.get(anchor) ?? []).filter(version => shown(features, version));
      const newest = new Map(here.map(version => [version.id, version]));
      const mine = here.filter(version => newest.get(version.id) === version);
      const keys = mine.filter(version => needsDecision(version) && !index.archived.has(version))
        .map(version => 'card:' + version.id + ':' + version.rev);
      const ref = useCardReceipts(sessionId, typeof run === 'function' ? keys : []);
      if (!mine.length) return null;
      const sizes = layoutSizes(mine.filter(version => version.phase !== 'dismissed'));
      return h('section', { ref, className: 'dpt-cards', 'aria-label': t('cardLabel') },
        ...mine.map(version => version.phase === 'dismissed'
          ? h(ClosedStub, { key: versionKey(version), card: version, t })
          : h(CardVersion, { key: versionKey(version), sessionId, version, size: sizes.get(version),
            archived: index.archived.get(version), run, t })));
    }

    function waitingVersions(state, features) {
      return (indexOfLedger(state)?.waiting ?? []).filter(version => shown(features, version));
    }

    // Both surfaces use the same synchronous lock, including across unmounts.
    function CardVersion({ version, sessionId, run, t, archived, size }) {
      const id = archived ? undefined : cardDrafts.ledgerKey(sessionId, version);
      const pending = cardDrafts.usePending(id);
      const guarded = async (action, extra) => {
        if (!cardDrafts.begin(id)) return { ok: false, error: { message: 'unavailable' } };
        let result;
        try { result = await run(version.id, action, { rev: version.rev, ...extra }); }
        catch (error) { result = { ok: false, error }; }
        if (!result?.ok || commandError(result, t) !== undefined) cardDrafts.release(id);
        return result;
      };
      // The host retires the whole card slot of a conversation when one card throws; keep a crash to its card (#117).
      return h(Boundary, null, h(viewOf(version), { draftKey: id, card: version, size, archived,
        pending: !archived && pending, t, run: guarded }));
    }

    return { ConversationCards, DecisionCard, layoutSizes, waitingVersions, useLedgerIndex, CardVersion };
  }
  const { ConversationCards, DecisionCard, waitingVersions, useLedgerIndex, CardVersion } = createConversationCards({ lifecycle: createCardLifecycle(), React, h, tf, commandError, Boundary, useCardReceipts,
    useFeatures, FEATURE_OF_KIND, TaskConfirmCard, TaskAdjustCard, SleepConfirmCard, cardDrafts });

  // The waiting bar above the input box (#69): every card that waits for the user, listed straight from
  // the ledger projection, answerable here. It never depends on the card being drawn in the chat.
  function createWaitingDock({ React, h, tf, commandError, projectionValue, useFeatures, waitingVersions, useLedgerIndex, CardVersion, cardDrafts }) {
    const KIND_LABEL = { card: 'waitKind_card', question: 'waitKind_question', 'task-ask': 'waitKind_taskAsk',
      'task-confirm': 'waitKind_taskConfirm', 'task-adjust': 'waitKind_taskAdjust', 'sleep-confirm': 'waitKind_sleep' };

    function WaitingDock({ sessionId, useProjection, run, form, t }) {
      const state = projectionValue(useProjection, 'deepPtcCards');
      const features = useFeatures(form);
      const [open, setOpen] = cardDrafts.useField(cardDrafts.key(sessionId, 'waiting'), 'open');
      const index = useLedgerIndex(state, sessionId);
      const list = index ? waitingVersions(state, features) : [];
      if (!list.length || typeof run !== 'function') return null;
      const key = version => cardDrafts.ledgerKey(sessionId, version) ?? version.id + ':' + version.rev;
      const current = list.find(version => key(version) === open);
      return h('section', { className: 'dpt-wait', 'aria-label': t('waitTitle') },
        h('div', { className: 'dpt-wait-head' },
          h('span', { className: 'dpt-wait-dot', 'aria-hidden': 'true' }),
          h('span', { className: 'dpt-wait-title' }, tf(t, 'waitCount', { count: list.length })),
          h('span', { className: 'dpt-wait-hint' }, t('waitHint'))),
        h('ul', { className: 'dpt-wait-list' }, ...list.map(version => h('li', { key: key(version) },
          h('button', { type: 'button', className: 'dpt-wait-row', 'aria-expanded': open === key(version),
            onClick: () => setOpen(open === key(version) ? undefined : key(version)) },
            h('span', { className: 'dpt-wait-kind' }, t(version.to === 'parent' ? 'waitKind_parent' : KIND_LABEL[version.kind ?? 'card'] ?? 'waitKind_card')),
            h('span', { className: 'dpt-wait-name' }, version.title || version.id),
            h('span', { className: 'dpt-wait-action' }, t(open === key(version) ? 'waitCollapse' : 'waitAnswer')))))),
        current ? h('div', { className: 'dpt-wait-card' },
          h(CardVersion, { key: key(current), sessionId, version: current, run, size: 'full', t })) : null);
    }

    return { WaitingDock };
  }
  const { WaitingDock } = createWaitingDock({ React, h, tf, commandError, projectionValue, useFeatures, waitingVersions, useLedgerIndex, CardVersion, cardDrafts });

  // ---------------------------------------------------------------------------------------------
  // Settings switches for the two card features, and the 特点卡片 (project cards) view.
  // ---------------------------------------------------------------------------------------------
  function formValue(form, key) {
    try { return form?.getSnapshot?.()?.value?.[key]; } catch { return undefined; }
  }
  function useFormValue(form, key) {
    const subscribe = React.useCallback(listener => form?.subscribe?.(listener) ?? noSubscribe(), [form]);
    const read = React.useCallback(() => formValue(form, key), [form, key]);
    return React.useSyncExternalStore(subscribe, read, read);
  }

  function createProjectCards({ React, h, tf, DecisionCard, commandError, commandCode = () => undefined, stripCode = text => text, projectionValue, useFormValue, useCardReceipts, cardDrafts, openTab = () => false, TaskSection }) {
    const proposalKey = (sessionId, state, p) => cardDrafts.key(sessionId, 'proposal', state?.path, p.id, p.baseRev, p.rev, p.anchor);
    const PROJECT_COMMAND_NAME = 'deep-ptc-project';
    async function runProjectCommand(child, sessionId, payload) {
      const execute = child.remote?.commands?.execute;
      if (typeof execute !== 'function') return { ok: false, error: { message: 'unavailable' } };
      return execute(sessionId, `/${PROJECT_COMMAND_NAME} ` + JSON.stringify({ ...payload, serverNotice: true }), []);
    }
    // The command's success text, or an error text.
    function projectOutcome(result, t) {
      const error = commandError(result, t);
      if (error !== undefined) return { error };
      const outcome = result?.value?.result ?? result?.value;
      const raw = typeof outcome?.text === 'string' ? outcome.text : '';
      // `notified`: the server already told the model (and the setup guide), so the view sends nothing.
      return { text: stripCode(raw), notified: commandCode(raw) === 'notified' };
    }
    // "v4 · stack · +R7 ~R2" → "v4：+R7 ~R2"
    const changeNote = text => {
      const match = /^v(\d+) · [^ ]+ · (.*)$/u.exec(text ?? '');
      return match ? `v${match[1]}${match[2] === '=' ? '' : `：${match[2]}`}` : '';
    };
    const KIND_LABEL = { setting: 'projectKindSetting', features: 'projectKindFeatures', requirements: 'projectKindRequirements', tasks: 'projectKindTasks' };
    const STATUS_LABEL = { active: 'projectStatusActive', done: 'projectStatusDone', superseded: 'projectStatusSuperseded' };
    const svg = children => h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' }, ...children);
    const stroke = { stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' };
    const KIND_ICON = {
      setting: () => svg([h('path', { key: 1, d: 'M6 4.5h7.5M6 8h7.5M6 11.5h7.5M2.8 4.5h.1M2.8 8h.1M2.8 11.5h.1', ...stroke })]),
      features: () => svg([h('circle', { key: 1, cx: 8, cy: 8, r: 6, ...stroke }), h('path', { key: 2, d: 'm5.4 8.2 1.8 1.8 3.5-3.8', ...stroke })]),
      requirements: () => svg([h('rect', { key: 1, x: 3, y: 2.5, width: 10, height: 11, rx: 2, ...stroke }), h('path', { key: 2, d: 'M5.8 6h4.4M5.8 8.5h4.4M5.8 11h2.4', ...stroke })]),
      tasks: () => svg([h('rect', { key: 1, x: 2.5, y: 3, width: 11, height: 3, rx: 1, ...stroke }), h('path', { key: 2, d: 'M3.5 6v6.5h9V6M6.5 8.8h3', ...stroke })]),
    };
    // A completed task line: "title — summary (11/21)".
    const taskParts = text => {
      const match = /^(.*?)(?: — (.*?))?(?: \((\d\d\/\d\d)\))?$/u.exec(text ?? '');
      return { title: match?.[1] || text, detail: [match?.[2], match?.[3]].filter(Boolean).join(' · ') };
    };
    const shortDate = value => typeof value === 'string' && value.length >= 10 ? value.slice(5, 10).replace('-', '/') : '';
    const PROJECT_CATEGORIES = ['stack', 'conventions', 'constraints', 'workflow', 'product', 'other'];
    const draftOf = card => ({ title: card?.title ?? '', category: card?.category ?? 'other', items: (card?.items ?? []).map(item => typeof item === 'string' ? { text: item } : { id: item.id, text: item.text }) });

    function ItemRows({ card, t, onQuestion, draftKey }) {
      const [asking, setAsking] = cardDrafts.useField(draftKey, 'asking');
      const [text, setText] = cardDrafts.useField(draftKey, 'text', '');
      if (card.items.length === 0) return h('p', { className: 'dpt-pv-empty-line' }, t('projectNoItems'));
      const tasks = card.kind === 'tasks';
      const items = tasks ? [...card.items].reverse() : card.items;
      return h('ol', { className: 'dpt-pv-items' }, ...items.map(item => h('li', { key: item.id, className: 'dpt-pv-item', 'data-status': item.status },
        h('span', { className: 'dpt-pv-id' }, item.id),
        h('div', { className: 'dpt-pv-item-main' },
          h('span', { className: 'dpt-pv-item-text' }, tasks ? taskParts(item.text).title : item.text),
          tasks && taskParts(item.text).detail ? h('span', { className: 'dpt-pv-note' }, taskParts(item.text).detail) : null,
          tasks ? h('span', { className: 'dpt-pv-status', 'data-state': item.status }, t(item.status === 'dropped' ? 'briefStateDropped' : 'briefStateDone'))
            : item.status && item.status !== 'active' ? h('span', { className: 'dpt-pv-status' }, tf(t, STATUS_LABEL[item.status], { by: item.by ?? '' })) : null,
          asking === item.id ? h('form', { className: 'dpt-pv-ask', onSubmit: async event => { event.preventDefault(); if (text.trim() && await onQuestion(item, text.trim())) cardDrafts.clear(draftKey); } },
            h('input', { className: 'dpt-cc-input', autoFocus: true, value: text, placeholder: t('projectQuestionPlaceholder'), onChange: event => setText(event.target.value) }),
            h('button', { type: 'submit', className: 'dpt-cc-btn', 'data-primary': '', disabled: !text.trim() }, t('projectSend')),
            h('button', { type: 'button', className: 'dpt-cc-btn', 'data-ghost': '', onClick: () => setAsking(undefined) }, t('projectCancel'))) : null),
        onQuestion ? h('button', { type: 'button', className: 'dpt-pv-link', onClick: () => { setAsking(item.id); setText(''); } }, t('projectQuestion')) : null)));
    }

    // A polish suggestion next to the draft: each entry shows the draft text struck through and the
    // suggested text below; the user takes or keeps each one, then applies the result to the draft.
    function PolishReview({ suggestion, draft, t, onApply, onDismiss }) {
      const byId = new Map(draft.items.filter(item => item.id).map(item => [item.id, item.text]));
      const rows = [
        ...suggestion.items.map(item => ({ kind: item.id === undefined ? 'added' : byId.get(item.id) === item.text ? 'same' : 'changed', item, before: item.id ? byId.get(item.id) : undefined })),
        ...draft.items.filter(item => item.id && !suggestion.items.some(row => row.id === item.id)).map(item => ({ kind: 'dropped', item, before: item.text })),
      ];
      const [take, setTake] = React.useState(() => rows.map(row => row.kind !== 'same'));
      const changes = rows.filter(row => row.kind !== 'same').length;
      function apply() {
        const items = [];
        rows.forEach((row, index) => {
          if (row.kind === 'dropped') { if (!take[index]) items.push({ id: row.item.id, text: row.before }); return; }
          if (row.kind === 'added') { if (take[index]) items.push({ text: row.item.text }); return; }
          items.push({ id: row.item.id, text: take[index] || row.kind === 'same' ? row.item.text : row.before });
        });
        // Draft entries the polisher never saw (typed while it worked) stay at the end.
        for (const item of draft.items) if (!item.id && !rows.some(row => row.item === item)) items.push(item);
        onApply(items);
      }
      return h('section', { className: 'dpt-pv-review', 'aria-label': t('polishReview') },
        h('header', { className: 'dpt-pv-review-head' },
          h('span', { className: 'dpt-pv-review-title' }, t('polishReview')),
          h('span', { className: 'dpt-pv-meta' }, changes === 0 ? t('polishNoChange') : tf(t, 'polishChanges', { count: changes }))),
        h('ol', { className: 'dpt-pv-items' }, ...rows.map((row, index) => row.kind === 'same' ? null : h('li', { key: index, className: 'dpt-pv-item', 'data-diff': row.kind === 'dropped' ? 'removed' : row.kind },
          h('span', { className: 'dpt-pv-id', 'data-new': row.kind === 'added' ? '' : undefined }, row.item.id ?? t('projectNew')),
          h('div', { className: 'dpt-pv-item-main' },
            row.before !== undefined && row.kind !== 'dropped' ? h('del', { className: 'dpt-pv-old' }, row.before) : null,
            row.kind === 'dropped' ? h('del', { className: 'dpt-pv-item-text' }, row.before) : h('span', { className: 'dpt-pv-item-text' }, row.item.text),
            row.item.note ? h('span', { className: 'dpt-pv-note' }, row.item.note) : null),
          h('div', { className: 'dpt-seg dpt-pv-take', role: 'radiogroup', 'aria-label': row.item.id ?? t('projectNew') },
            h('button', { type: 'button', role: 'radio', className: 'dpt-seg-btn', 'aria-checked': take[index], onClick: () => setTake(value => value.map((on, at) => at === index ? true : on)) },
              t(row.kind === 'dropped' ? 'polishTakeDelete' : 'polishTake')),
            h('button', { type: 'button', role: 'radio', className: 'dpt-seg-btn', 'aria-checked': !take[index], onClick: () => setTake(value => value.map((on, at) => at === index ? false : on)) },
              t('polishKeep')))))),
        h('div', { className: 'dpt-cc-actions' },
          h('button', { type: 'button', className: 'dpt-cc-btn', 'data-ghost': '', onClick: onDismiss }, t('polishDiscard')),
          changes > 0 ? h('button', { type: 'button', className: 'dpt-cc-btn', onClick: () => setTake(rows.map(() => true)) }, t('polishTakeAll')) : null,
          h('button', { type: 'button', className: 'dpt-cc-btn', 'data-primary': '', onClick: apply }, t('polishApply'))));
    }

    const newDraftId = () => `d-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

    function CardEditor({ initial, latest, file, busy, suggestions = [], t, onSubmit, onCancel, onDelete, onPolish, onDismissPolish, submitLabel, draftKey, editorId }) {
      const [base, setBase] = cardDrafts.useField(draftKey, 'base', initial);
      const card = base.card;
      const [draft, setDraft] = cardDrafts.useField(draftKey, 'editor', () => card ? draftOf(card) : { ...draftOf(card), items: [{ text: '' }] });
      const draftId = React.useRef(editorId ?? newDraftId()).current;
      const [polishBy, setPolishBy] = React.useState('subagent');
      const suggestion = suggestions.find(row => row.id === draftId);
      const polishing = suggestion?.state === 'working';
      const setItem = (index, text) => setDraft(current => ({ ...current, items: current.items.map((item, at) => at === index ? { ...item, text } : item) }));
      const changed = file.baseVersion !== base.baseVersion || file.path !== base.path;
      const usable = !changed && draft.title.trim() !== '' && draft.items.some(item => item.text.trim() !== '');
      function rebase() {
        if (card && latest) {
          const old = new Map(card.items.map(item => [item.id, item.text]));
          const fresh = new Map(latest.items.map(item => [item.id, item.text]));
          setDraft(value => ({
            title: value.title === card.title ? latest.title : value.title,
            category: value.category === card.category ? latest.category : value.category,
            items: [
              ...value.items.flatMap(item => {
                if (item.id === undefined) return [item];
                if (!fresh.has(item.id)) return item.text === old.get(item.id) ? [] : [{ text: item.text }];
                return [{ ...item, text: item.text === old.get(item.id) ? fresh.get(item.id) : item.text }];
              }),
              ...latest.items.filter(item => !old.has(item.id)),
            ],
          }));
        }
        setBase({ ...file, card: latest });
      }
      const polishable = draft.title.trim() !== '' && draft.items.some(item => item.text.trim() !== '');
      const applySuggestion = items => { setDraft(current => ({ ...current, items })); onDismissPolish(draftId); };
      return h('form', { className: 'dpt-pv-editor', 'data-polishing': polishing ? '' : undefined,
        onSubmit: event => { event.preventDefault(); if (usable && !busy && !polishing) onSubmit(base, draft); } },
        changed ? h('div', { className: 'dpt-pv-warn', role: 'status' },
          h('p', null, t('projectDraftConflict')),
          latest ? h('details', { open: true }, h('summary', null, t('projectLatestVersion')), h(ItemRows, { card: latest, t })) : null,
          h('button', { type: 'button', className: 'dpt-cc-btn', disabled: busy, onClick: rebase },
            t(card && !latest ? 'projectDraftMakeNew' : 'projectDraftRebase'))) : null,
        h('input', { className: 'dpt-cc-input dpt-pv-title-input', value: draft.title, placeholder: t('projectTitlePlaceholder'), 'aria-label': t('projectTitlePlaceholder'),
          onChange: event => setDraft(current => ({ ...current, title: event.target.value })) }),
        h('div', { className: 'dpt-pv-cats', role: 'radiogroup', 'aria-label': t('projectCategory') }, ...PROJECT_CATEGORIES.map(category =>
          h('button', { key: category, type: 'button', role: 'radio', className: 'dpt-pv-cat', 'aria-checked': draft.category === category,
            onClick: () => setDraft(current => ({ ...current, category })) }, t(`projectCat_${category}`)))),
        h('ol', { className: 'dpt-pv-items' }, ...draft.items.map((item, index) => h('li', { key: item.id ?? `new-${index}`, className: 'dpt-pv-item' },
          h('span', { className: 'dpt-pv-id', 'data-new': item.id ? undefined : '' }, item.id ?? t('projectNew')),
          h('textarea', { className: 'dpt-pv-textarea', rows: Math.min(4, Math.max(1, Math.ceil(item.text.length / 48))), value: item.text,
            placeholder: t('projectItemPlaceholder'), disabled: polishing, onChange: event => setItem(index, event.target.value) }),
          h('button', { type: 'button', className: 'dpt-pv-link', 'aria-label': t('projectRemoveItem'), title: t('projectRemoveItem'),
            onClick: () => setDraft(current => ({ ...current, items: current.items.filter((_, at) => at !== index) })) }, '×')))),
        h('button', { type: 'button', className: 'dpt-pv-add', disabled: polishing, onClick: () => setDraft(current => ({ ...current, items: [...current.items, { text: '' }] })) }, t('projectAddItem')),
        polishing ? h('p', { className: 'dpt-pv-polishing', role: 'status' }, h('span', { className: 'dpt-pv-spinner', 'aria-hidden': 'true' }),
          t(suggestion.by === 'chat' ? 'polishWorkingChat' : 'polishWorkingSubagent'),
          h('button', { type: 'button', className: 'dpt-pv-link', onClick: () => onDismissPolish(draftId) }, t('projectCancel'))) : null,
        suggestion?.state === 'failed' ? h('p', { className: 'dpt-pv-warn', role: 'alert' }, suggestion.error ?? t('polishFailed'), ' ',
          h('button', { type: 'button', className: 'dpt-pv-link', onClick: () => onDismissPolish(draftId) }, t('projectClose'))) : null,
        suggestion?.state === 'ready' ? h(PolishReview, { key: suggestion.at, suggestion, draft, t, onApply: applySuggestion, onDismiss: () => onDismissPolish(draftId) }) : null,
        h('div', { className: 'dpt-pv-editor-foot' },
          onPolish ? h('div', { className: 'dpt-pv-polish' },
            h('button', { type: 'button', className: 'dpt-cc-btn', disabled: busy || polishing || !polishable || suggestion?.state === 'ready',
              onClick: () => { void onPolish(base, draft, polishBy, draftId); } }, t('projectPolishNow')),
            h('div', { className: 'dpt-seg', role: 'radiogroup', 'aria-label': t('polishBy') }, ...['subagent', 'chat'].map(by =>
              h('button', { key: by, type: 'button', role: 'radio', className: 'dpt-seg-btn', 'aria-checked': polishBy === by, disabled: polishing,
                title: t(by === 'chat' ? 'polishByChatHint' : 'polishBySubagentHint'), onClick: () => setPolishBy(by) }, t(by === 'chat' ? 'polishByChat' : 'polishBySubagent'))))) : null,
          h('div', { className: 'dpt-cc-actions' },
            card && onDelete ? h('button', { type: 'button', className: 'dpt-cc-btn', 'data-danger': '', disabled: busy || changed, onClick: () => onDelete(base) }, t('projectDelete')) : null,
            h('button', { type: 'button', className: 'dpt-cc-btn', 'data-ghost': '', disabled: busy, onClick: onCancel }, t('projectCancel')),
            h('button', { type: 'submit', className: 'dpt-cc-btn', 'data-primary': '', disabled: busy || !usable || polishing }, t(submitLabel ?? 'projectSubmit')))));
    }

    function HistoryPanel({ card, versions, busy, t, onRollback, onClose }) {
      const [open, setOpen] = React.useState(versions[0]?.rev);
      const shown = versions.find(version => version.rev === open);
      return h('div', { className: 'dpt-pv-history' },
        h('div', { className: 'dpt-pv-versions', role: 'tablist' }, ...versions.map(version => h('button', { key: version.rev, type: 'button', role: 'tab',
          className: 'dpt-pv-version', 'aria-selected': version.rev === open, onClick: () => setOpen(version.rev) }, `v${version.rev}`, h('span', null, shortDate(version.updated))))),
        shown ? h(ItemRows, { card: { ...card, items: shown.items }, t }) : h('p', { className: 'dpt-pv-empty-line' }, t('projectNoHistory')),
        h('div', { className: 'dpt-cc-actions' },
          h('button', { type: 'button', className: 'dpt-cc-btn', 'data-ghost': '', onClick: onClose }, t('projectClose')),
          shown && card.kind === 'setting' ? h('button', { type: 'button', className: 'dpt-cc-btn', disabled: busy, onClick: () => onRollback(shown) }, tf(t, 'projectRollback', { rev: shown.rev })) : null));
    }

    function ProjectCard({ card, versions, busy, act, t, onEdit, file, sessionId }) {
      const [history, setHistory] = React.useState();
      const userOwned = card.kind === 'setting';
      const Icon = KIND_ICON[card.kind] ?? KIND_ICON.setting;
      return h('section', { className: 'dpt-cc dpt-pv-card', 'data-family': 'project', 'data-kind': card.kind, 'aria-label': card.title },
        h('header', { className: 'dpt-cc-head' },
          h('span', { className: 'dpt-cc-icon' }, h(Icon)),
          h('div', { className: 'dpt-cc-titles' },
            h('span', { className: 'dpt-cc-kicker' }, t(KIND_LABEL[card.kind])),
            h('span', { className: 'dpt-cc-title' }, card.kind === 'tasks' && /^Completed tasks/u.test(card.title) ? t('projectCompletedTasks') : card.title),
            h('span', { className: 'dpt-cc-sub' }, `v${card.rev}`, card.updated && card.updated !== '-' ? ` · ${shortDate(card.updated)}` : '', card.kind === 'tasks' ? ` · ${tf(t, 'projectTaskCount', { count: card.items.length })}` : '')),
          history === undefined ? h('div', { className: 'dpt-pv-card-actions' },
            versions.length > 0 ? h('button', { type: 'button', className: 'dpt-pv-link', onClick: () => setHistory({ ...file, baseRev: card.rev }) }, t('projectHistory')) : null,
            userOwned ? h('button', { type: 'button', className: 'dpt-pv-link', disabled: busy, onClick: () => onEdit(card) }, t('projectEdit')) : null) : null),
        h('div', { className: 'dpt-cc-body' }, history !== undefined ? h(HistoryPanel, { card, versions, busy, t, onClose: () => setHistory(undefined),
            onRollback: version => { void act({ ...history, op: 'rollback', card: card.id, rev: version.rev }, 'projectMsgRollback', { title: card.title, rev: version.rev }).then(done => { if (done) setHistory(undefined); }); } })
          : h(ItemRows, { card, t, draftKey: cardDrafts.key(sessionId, 'item-question', file.path, card.id, card.rev),
            onQuestion: userOwned || card.kind === 'tasks' ? undefined : (item, question) => act.question(card, item, question) })));
    }

    function ProposalRow({ proposal, card, busy, act, t, settled, previewOnly, draftKey }) {
      const [editing, setEditing] = cardDrafts.useField(draftKey, 'editing', false);
      const [feedback, setFeedback] = cardDrafts.useField(draftKey, 'feedback', null);
      const outcome = settled ? proposal.outcome : undefined;
      const beforeItems = settled ? (Array.isArray(proposal.before) ? proposal.before : []) : (card?.items ?? []);
      const preview = settled ? (Array.isArray(proposal.after) ? proposal.after : []) : (Array.isArray(proposal.preview) ? proposal.preview : []);
      const removed = beforeItems.filter(item => !preview.some(row => row.id === item.id));
      const before = new Map(beforeItems.map(item => [item.id, item.text]));
      const title = proposal.title ?? card?.title ?? '';
      const created = settled ? proposal.created === true : card === undefined;
      if (editing && !settled && !proposal.stale) {
        return h(CardEditor, { initial: { card: { title, category: proposal.category, items: proposal.items ?? preview } }, file: {}, t, busy,
          draftKey, submitLabel: 'projectApproveEdits', onCancel: () => cardDrafts.clear(draftKey),
          onSubmit: (_base, draft) => act({ op: 'approve', proposal: proposal.id, edit: draft }, 'projectMsgApprove', { id: proposal.id, title: draft.title }) });
      }
      return h('article', { className: 'dpt-pv-proposal', 'data-outcome': outcome },
        h('header', { className: 'dpt-pv-card-head' },
          h('div', { className: 'dpt-pv-card-titles' },
            h('span', { className: 'dpt-pv-card-title' }, created ? tf(t, 'projectProposalNew', { title }) : tf(t, 'projectProposalChange', { title })),
            proposal.reason ? h('span', { className: 'dpt-pv-meta' }, proposal.reason) : null,
            settled ? h('span', { className: 'dpt-cc-pill', 'data-phase': 'archived' }, t(outcome === 'approved' ? 'projectProposalApproved' : outcome === 'returned' ? 'briefReturned' : outcome === 'unanswered' ? 'projectProposalUnanswered' : 'projectProposalRejected')) : null),
          h('span', { className: 'dpt-pv-meta' }, [proposal.id, ...(settled ? [] : [proposal.source === 'guide' ? t('projectGuide') : t('projectChatSource'), proposal.session])].filter(Boolean).join(' · '))),
        !settled && proposal.stale ? h('p', { role: 'status' }, t('projectProposalStale')) : null,
        h('ol', { className: 'dpt-pv-items' },
          ...preview.map(item => {
            const old = before.get(item.id);
            const state = old === undefined ? 'added' : old !== item.text ? 'changed' : 'same';
            return h('li', { key: item.id, className: 'dpt-pv-item', 'data-diff': state },
              h('span', { className: 'dpt-pv-id' }, item.id),
              h('div', { className: 'dpt-pv-item-main' },
                state === 'changed' ? h('del', { className: 'dpt-pv-old' }, old) : null,
                h('span', { className: 'dpt-pv-item-text' }, item.text)));
          }),
          ...removed.map(item => h('li', { key: item.id, className: 'dpt-pv-item', 'data-diff': 'removed' },
            h('span', { className: 'dpt-pv-id' }, item.id), h('del', { className: 'dpt-pv-item-text' }, item.text)))),
        settled && proposal.feedback ? h('p', { className: 'dpt-cc-note' }, proposal.feedback) : null,
        !settled && feedback !== null ? h('form', { className: 'dpt-tb-edit', onSubmit: event => {
          event.preventDefault(); void act({ op: 'rethink', proposal: proposal.id, feedback }, 'projectMsgRethink', { title, feedback });
        } }, h('textarea', { className: 'dpt-cq-text', autoFocus: true, value: feedback, maxLength: 1000,
          placeholder: t('briefFeedback'), 'aria-label': t('briefFeedback'), onChange: event => setFeedback(event.target.value) }),
          h('button', { type: 'submit', className: 'dpt-cc-btn', disabled: busy }, t('briefAskOptions'))) : null,
        settled || previewOnly ? null : h('div', { className: 'dpt-cc-actions' },
          h('button', { type: 'button', className: 'dpt-cc-btn', 'data-ghost': '', disabled: busy,
            onClick: () => { void act({ op: 'reject', proposal: proposal.id }, 'projectMsgReject', { id: proposal.id, title }); } }, t('projectReject')),
          h('button', { type: 'button', className: 'dpt-cc-btn', disabled: busy, 'aria-expanded': feedback !== null,
            onClick: () => setFeedback(feedback === null ? '' : null) }, t('briefRethink')),
          !proposal.stale ? h('button', { type: 'button', className: 'dpt-cc-btn', disabled: busy,
            onClick: () => setEditing(true) }, t('amendProposal')) : null,
          proposal.stale ? h('button', { type: 'button', className: 'dpt-cc-btn', disabled: busy || !card || !proposal.delta,
            onClick: () => { void act({ op: 'rebase', proposal: proposal.id }); } }, t('projectReviewMerge')) :
          h('button', { type: 'button', className: 'dpt-cc-btn', 'data-primary': '', disabled: busy,
            onClick: () => { void act({ op: 'approve', proposal: proposal.id }, 'projectMsgApprove', { id: proposal.id, title }); } }, t('projectApprove'))));
    }

    function ProjectDecision({ proposal, card, act, busy, t, draftKey }) {
      const choose = answer => {
        const op = answer?.custom ? 'rethink' : answer === 'no' ? 'reject' : 'approve';
        const key = { rethink: 'projectMsgRethink', approve: 'projectMsgApprove', reject: 'projectMsgReject' }[op];
        const chosen = proposal.review?.options?.find(option => option.value === answer);
        return act({ op, proposal: proposal.id, ...(chosen ? { choice: chosen.value } : {}), ...(answer?.custom ? { feedback: answer.custom } : {}) },
          key, { id: proposal.id, title: chosen?.title ?? proposal.title, feedback: answer?.custom ?? '' });
      };
      return h(DecisionCard, { kind: 'project', title: tf(t, 'projectContentQuestion', { title: proposal.title }), text: proposal.title, review: proposal.review,
        draftKey, allowYes: !proposal.stale, t, onDecide: choose },
        proposal.review?.options ? proposal.review.options.map(option => h('details', { key: option.value },
          h('summary', null, tf(t, 'versionPreview', { label: option.label })),
          h('p', { className: 'dpt-cc-note' }, t('projectCat_' + option.category)),
          h(ProposalRow, { proposal: { ...proposal, ...option }, card, previewOnly: true, t })))
          : h(ProposalRow, { proposal, card, previewOnly: true, t }),
        proposal.stale && proposal.delta ? h('button', { type: 'button', className: 'dpt-cc-btn', disabled: busy,
          onClick: () => { void act({ op: 'rebase', proposal: proposal.id }); } }, t('projectReviewMerge')) : null);
    }

    function SettledProposal({ row, t }) {
      const [open, setOpen] = React.useState(false);
      const outcome = row.outcome === 'approved' ? 'projectProposalApproved' : row.outcome === 'returned' ? 'briefReturned' : 'projectProposalRejected';
      if (open) return h('div', { className: 'dpt-cc-stub-open' },
        h('button', { type: 'button', className: 'dpt-cc-stub', 'aria-expanded': true, onClick: () => setOpen(false) }, tf(t, 'projectSettledStub', { title: row.title, outcome: t(outcome) })),
        h(DecisionCard, { kind: 'project', title: tf(t, 'projectContentQuestion', { title: row.title }), text: row.title, review: row.review, selected: row.selected,
          outcome: row.outcome === 'rejected' ? 'declined' : row.outcome, feedback: row.feedback, t }, h(ProposalRow, { proposal: row, settled: true, t })));
      return h('section', { className: 'dpt-cc', 'data-family': 'project', 'data-archived': 'settled', 'aria-label': row.title },
        h('header', { className: 'dpt-cc-head' },
          h('span', { className: 'dpt-cc-icon' }, h(KIND_ICON.setting)),
          h('div', { className: 'dpt-cc-titles' },
            h('span', { className: 'dpt-cc-kicker' }, t('projectTab') + (row.id ? ' · ' + row.id : '')),
            h('span', { className: 'dpt-cc-title' }, row.title),
            row.feedback ? h('span', { className: 'dpt-cc-sub' }, row.feedback) : null),
          h('button', { type: 'button', className: 'dpt-cc-pill', 'data-phase': row.outcome === 'approved' ? 'stopped' : 'archived', 'aria-expanded': false, onClick: () => setOpen(true) },
            t(outcome))));
    }

    function ProjectInline({ sessionId, useProjection, anchor, run, reply, form, t }) {
      const state = projectionValue(useProjection, 'deepPtcProject');
      const enabled = useFormValue(form, 'projectCards') !== false;
      const [message, setMessage] = React.useState('');
      const [busy, setBusy] = React.useState(false);
      const delegated = projectionValue(useProjection, 'deepPtcTask')?.delegated;
      const settledRows = (state?.settled ?? []).filter(row => String(row.anchor) === anchor);
      // Every open proposal shows at its own place in the chat, at once.
      const open = (state?.proposals ?? []).filter(row => String(row.anchor) === anchor &&
        ((row.chat ?? row.session) === sessionId || (state.guide && row.session === state.guide.childId)));
      const keys = open.map(row => 'proposal:' + row.id);
      const ref = useCardReceipts(sessionId, enabled && !delegated && typeof run === 'function' ? keys : []);
      if (!enabled || delegated) return null;
      if (!open.length && !settledRows.length && !message) return null;
      const act = async (payload, key, values) => {
        setBusy(true);
        try {
          const outcome = projectOutcome(await run(payload), t);
          setMessage(outcome.error ?? '');
          const proposal = open.find(row => row.id === payload.proposal);
          if (proposal && !outcome.error) cardDrafts.clear(proposalKey(sessionId, state, proposal));
          if (key && !outcome.error && !outcome.notified && !await reply(tf(t, key, { ...values, change: changeNote(outcome.text) }))) setMessage(t('cardReplyFailed'));
        } catch (error) { setMessage(String(error?.message ?? error)); } finally { setBusy(false); }
      };
      return h('section', { ref, className: 'dpt-pv-group', 'aria-label': t('projectProposals') },
        ...settledRows.map(row => h(SettledProposal, { key: row.id + ':' + (row.rev ?? ''), row, t })),
        ...open.map(row => h(ProjectDecision, { key: row.id, draftKey: proposalKey(sessionId, state, row), proposal: row, card: state.cards.find(card => card.id === row.card), act, busy, t })),
        message ? h('p', { role: 'alert' }, message) : null);
    }

    // A file selected by the user is sent as text, never as a host path. Inspect before committing.
    function WorkspaceTransfer({ state, run, t }) {
      const [selection, setSelection] = React.useState([]);
      const [preview, setPreview] = React.useState();
      const [busy, setBusy] = React.useState(false);
      const [error, setError] = React.useState('');
      const [confirm, setConfirm] = React.useState('');
      const request = async (op, more = {}) => {
        const result = projectOutcome(await run({ op, path: state.path, baseVersion: state.fileVersion, ...more }), t);
        if (result.error) throw new Error(result.error);
        return result.text;
      };
      const perform = async action => {
        if (busy) return;
        setBusy(true); setError('');
        try { await action(); setConfirm(''); }
        catch (e) { setError(e.message); }
        finally { setBusy(false); }
      };
      const button = (label, action, disabled = false) => h('button', { type: 'button', className: 'dpt-cc-btn', disabled: busy || disabled,
        onClick: () => { void perform(action); } }, t(label));
      const guarded = (label, second, action) => confirm === label
        ? h(React.Fragment, null, button(second, action), button('projectCancelTransfer', () => setConfirm('')))
        : h('button', { type: 'button', className: 'dpt-cc-btn', disabled: busy, onClick: () => setConfirm(label) }, t(label));
      const choices = (rows, multi) => rows.map(row => {
        const value = row.token ?? row.id;
        return h('div', { key: row.path ?? row.id },
          h('label', null, h('input', { type: multi ? 'checkbox' : 'radio', checked: selection.includes(value),
            disabled: busy || !value, onChange: e => setSelection(!multi ? [value] : e.target.checked ? [...selection, value] : selection.filter(v => v !== value)) }),
          row.path ?? row.title + ' · ' + row.id.slice(-8)),
          row.issue ? h('p', { role: 'alert' }, row.issue) : null,
          row.proposals ? h('p', null, tf(t, 'projectPendingCount', { count: row.proposals })) : null,
          row.setup ? h('p', null, t('projectSetup_' + row.setup)) : null,
          ...(row.cards ?? []).map((card, i) => details(card, i)));
      });
      const details = (card, i) => h('details', { key: i }, h('summary', null, card.title + ' · ' + card.items.length),
        card.before?.length ? h('div', null, t('projectWas'), h('ul', null, ...card.before.map((item, j) => h('li', { key: j }, item)))) : null,
        h('div', null, t('projectIncoming'), h('ul', null, ...card.items.map((item, j) => h('li', { key: j }, item)))));
      const alert = error ? h('p', { className: 'dpt-cc-errors', role: 'alert' }, error) : null;
      if (state.unbound) return h('section', { className: 'dpt-transfer' }, h('p', null, t('projectUnbound')),
        ...choices(state.choices ?? [], false), h('div', { className: 'dpt-cc-actions' },
          button('projectRefresh', () => request('refresh')),button('projectLegacyExport', () => download('legacy-export')),
          selection.length ? button('projectBind', () => request('bind-workspace', { workspaceId: selection[0] })) : null), alert);
      if (state.migration) {
        const migrate = tokens => request('migrate', { tokens, generation: state.migration.generation });
        return h('section', { className: 'dpt-transfer' }, h('p', null, t('projectMigrate')),
          ...choices(state.migration.candidates, true), h('div', { className: 'dpt-cc-actions' },
            button('projectMerge', () => migrate(selection), !selection.length),
            guarded('projectSkip', 'projectConfirmEmpty', () => migrate([])), button('projectRefresh', () => request('refresh'))), alert);
      }
      async function download(op = 'export') {
        const { source } = JSON.parse(await request(op));
        const link = document.createElement('a');
        const url = URL.createObjectURL(new Blob([source], { type: 'text/markdown;charset=utf-8' }));
        link.href = url; link.download = 'PROJECT-CARDS.md';
        try { link.click(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
      }
      const load = async file => {
        setPreview(undefined);
        const source = await file.text();
        const result = JSON.parse(await request('import-preview', { source }));
        setPreview({ ...result, source, version: state.fileVersion });
      };
      const apply = async mode => {
        await request('import', { source: preview.source, token: preview.token, baseVersion: preview.version, mode });
        setPreview(undefined);
      };
      return h('details', { className: 'dpt-transfer' }, h('summary', null, t('projectTransfer')),
        state.migrated ? h('p', null, t('projectMigrated')) : null,
        h('div', { className: 'dpt-cc-actions' }, state.exists ? button('projectExport', download) : null,
          state.backup ? guarded('projectRestore', 'projectConfirmRestore', () => request('restore-import')) : null),
        h('label', null, t('projectImport'), h('input', { type: 'file', accept: '.md,text/markdown', disabled: busy, onChange: event => {
          const file = event.target.files?.[0]; event.target.value = ''; if (file) void perform(() => load(file));
        } })),
        preview ? h('div', null, ...preview.changes.map(details),
          preview.removed.length ? h('p', null, t('projectRemoved') + ' · ' + preview.removed.join(', ')) : null,
          h('div', { className: 'dpt-cc-actions' }, button('projectMerge', () => apply('merge')),
            state.exists ? button('projectReplace', () => apply('replace')) : null, button('projectCancelTransfer', () => setPreview(undefined)))) : null, alert);
    }

    function ProjectView({ sessionId, useProjection, run, reply, t }) {
      const state = projectionValue(useProjection, 'deepPtcProject');
      const [busy, setBusy] = React.useState(false);
      const [message, setMessage] = React.useState();
      const editorKey = cardDrafts.key(sessionId, 'project-editor', state?.path);
      const [editing, setEditing] = cardDrafts.useField(editorKey, 'editing');
      const delegated = projectionValue(useProjection, 'deepPtcTask')?.delegated;
      React.useEffect(() => { if (!delegated) void run?.({ op: 'refresh' }); }, [sessionId, delegated]);
      if (delegated) return null;
      if (typeof useProjection !== 'function') return h('div', { className: 'dpt-pv' }, h('p', { className: 'dpt-pv-empty-line' }, t('projectUnavailable')));
      const cards = Array.isArray(state?.cards) ? state.cards : [];
      const proposals = Array.isArray(state?.proposals) ? state.proposals : [];
      const fileBasis = { path: state?.path, baseVersion: state?.fileVersion };
      const transfer = state?.workspaceId || state?.unbound ? h(WorkspaceTransfer, { key: sessionId + ':' + state.path + ':' + (state.migration?.generation ?? ''), state, run, t }) : null;
      if (state?.migration || state?.unbound) return h('div', { className: 'dpt-pv' }, h('h2', null, state.workspaceTitle || t('projectTab')), transfer);
      const beginEdit = card => setEditing({ initial: { ...fileBasis, card }, id: newDraftId() });
      const closeEdit = done => { if (done) cardDrafts.clear(editorKey); };
      const say = async (key, values) => {
        const sent = await reply?.(tf(t, key, values));
        if (sent === false) setMessage(t('cardReplyFailed'));
        return sent !== false;
      };
      // Run one command; on success tell the model what changed, so it rereads the new version.
      const act = async (payload, messageKey, values = {}) => {
        setBusy(true); setMessage(undefined);
        try {
          const outcome = projectOutcome(await run(payload), t);
          if (outcome.error) { setMessage(outcome.error); return false; }
          const proposal = proposals.find(row => row.id === payload.proposal);
          if (proposal) cardDrafts.clear(proposalKey(sessionId, state, proposal));
          if (messageKey && !outcome.notified) {
            const details = { ...values, change: changeNote(outcome.text) };
            await say(messageKey, details);
          }
          return true;
        } catch (error) { setMessage(String(error?.message ?? error)); return false; } finally { setBusy(false); }
      };
      act.say = (key, values) => { void say(key, values); };
      // A question about a record goes through the server, which tells the model; the text is the fallback.
      act.question = async (card, item, question) => {
        const outcome = projectOutcome(await run({ op: 'question', card: card.id, item: item.id, question }).catch(() => undefined), t);
        if (outcome.error) { setMessage(outcome.error); return; }
        return outcome.notified || await say('projectMsgQuestion', { title: card.title, id: item.id, text: item.text, question });
      };
      // Guided setup happens in the main conversation: the model asks with question cards there, and
      // the request reaches it at once even mid-task. The editor here never involves the model.
      const guideInChat = async () => {
        setMessage(undefined);
        const asked = projectOutcome(await run({ op: 'ask', kind: cards.length === 0 ? 'guide-first' : 'guide-more' }).catch(() => undefined), t);
        const sent = asked.notified || await reply?.(t(cards.length === 0 ? 'projectMsgGuideFirst' : 'projectMsgGuideMore'));
        if (sent === false) { setMessage(t('cardReplyFailed')); return; }
        openTab(sessionId, (_tab, index) => index === 0);
      };
      const cleanItems = draft => draft.items.map(item => ({ ...item, text: item.text.trim() })).filter(item => item.text !== '');
      const submit = async ({ card, ...basis }, draft) => act({ ...basis, op: 'submit', card: card?.id, title: draft.title.trim(), category: draft.category,
        items: cleanItems(draft), baseRev: card?.rev }, card ? 'projectMsgSubmit' : 'projectMsgCreate', { title: draft.title.trim() });
      // Start a polish and return: a subagent works on its own; the conversation gets the request as a
      // steering message, so it arrives even mid-task. The result comes back as a suggestion.
      const polish = async ({ card }, draft, by, draftId) => {
        setMessage(undefined);
        const items = cleanItems(draft);
        const removed = (card?.items ?? []).filter(old => !items.some(item => item.id === old.id)).map(old => old.id);
        const outcome = projectOutcome(await run({ op: 'polish', by, draftId, card: card?.id, title: draft.title.trim(), category: draft.category, items, removed }), t);
        if (outcome.error) { setMessage(outcome.error); return; }
        let started = {};
        try { started = JSON.parse(outcome.text); } catch { /* an older server answered plainly */ }
        if (by === 'chat' && started.instruction && !outcome.notified) {
          const sent = await reply?.(started.instruction);
          if (sent === false) setMessage(t('cardReplyFailed'));
        }
      };
      const dismissPolish = draftId => { void run({ op: 'polish-dismiss', draftId }); };
      const file = state?.path ? state.path.split(/[\\/]/u).slice(-2).join('/') : '';
      return h('div', { className: 'dpt-pv' },
        h('header', { className: 'dpt-pv-head' },
          h('div', { className: 'dpt-pv-titles' },
            h('h2', { className: 'dpt-pv-title' }, t('projectTab')),
            h('p', { className: 'dpt-pv-sub', title: state?.path }, state?.workspaceTitle || (state?.exists ? file : t('projectNoFile')))),
          h('div', { className: 'dpt-cc-actions' },
            cards.length > 0 && !state?.guide ? h('button', { type: 'button', className: 'dpt-cc-btn', disabled: busy, onClick: () => { void guideInChat(); } }, t(cards.length === 0 ? 'projectPanelGuideFirst' : 'projectPanelGuideMore')) : null,
            h('button', { type: 'button', className: 'dpt-cc-btn', 'data-ghost': '', disabled: busy, onClick: () => { void run?.({ op: 'refresh' }); } }, t('projectRefresh')),
            h('button', { type: 'button', className: 'dpt-cc-btn', disabled: busy || editing !== undefined, onClick: () => beginEdit() }, t('projectNewCard')))),
        h('p', { className: 'dpt-pv-intro' }, t('projectIntro')),
        state?.legacyScope ? h('p', { className: 'dpt-pv-warn' }, t('projectOldScope')) : null,
        transfer,
        TaskSection ? h(TaskSection, { sessionId, useProjection, t }) : null,
        h('section', { className: 'dpt-pv-group', 'aria-label': t('projectPastTasks') },
          h('h3', { className: 'dpt-pv-group-title' }, t('projectPastTasks'), h('span', { className: 'dpt-pv-tally' }, t('projectWholeWorkspace'))),
          cards.some(card => card.kind === 'tasks')
            ? h('div', { className: 'dpt-pv-grid dpt-pv-single' }, ...cards.filter(card => card.kind === 'tasks').map(card => h(ProjectCard, { key: card.id, card, onEdit: beginEdit, file: fileBasis,
              versions: Array.isArray(state?.history?.[card.id]) ? state.history[card.id] : [], busy: busy || editing !== undefined, act, t })))
            : h('p', { className: 'dpt-pv-empty-line' }, t('projectNoPastTasks'))),
        !cards.some(card => card.kind === 'setting') ? h('div', { className: 'dpt-cc-actions' },
          state?.setupStatus ? h('span', { role: 'status' }, t('projectSetup_' + state.setupStatus)) : null,
          state?.setupStatus === 'guiding' && state.setupSummary && !state.guide ? h('p', null, state.setupSummary) : null,
          !state?.guide && state?.setupStatus !== 'deferred' ? h('button', { type: 'button', disabled: busy, onClick: () => { void act({ op: 'setup-defer' }); } }, t('projectDefer')) : null) : null,
        message ? h('p', { className: 'dpt-cc-errors', role: 'alert' }, message) : null,
        state?.guide ? h('section', { className: 'dpt-pv-card', 'aria-label': t('projectGuide') },
          h('h3', null, t('projectGuide')),
          h('button', { type: 'button', className: 'dpt-cc-btn', disabled: busy, onClick: () => { void act({ op: 'guide-stop' }); } }, t('projectEndGuide')),
          h('button', { type: 'button', className: 'dpt-cc-btn', disabled: busy, onClick: () => { void guideInChat(); } }, t('projectPanelGuideMore'))) : null,
        (state?.warnings ?? []).length > 0 ? h('p', { className: 'dpt-pv-warn' }, tf(t, 'projectWarnings', { count: state.warnings.length })) : null,
        proposals.length > 0 ? h('section', { className: 'dpt-pv-group', 'aria-label': t('projectProposals') },
          h('h3', { className: 'dpt-pv-group-title' }, t('projectProposals'), h('span', { className: 'dpt-pv-count' }, proposals.length)),
          ...proposals.map(proposal => h(proposal.review ? ProjectDecision : ProposalRow, { key: proposalKey(sessionId, state, proposal),
            draftKey: proposalKey(sessionId, state, proposal), proposal, card: cards.find(card => card.id === proposal.card), busy, act, t }))) : null,
        editing ? h('section', { className: 'dpt-cc dpt-pv-card dpt-pv-editing', 'data-family': 'project', 'data-kind': 'setting' },
          h(CardEditor, { key: editing.id, editorId: editing.id, draftKey: editorKey, initial: editing.initial, latest: cards.find(card => card.id === editing.initial.card?.id), file: fileBasis, busy, t,
            suggestions: Array.isArray(state?.suggestions) ? state.suggestions : [], onPolish: polish, onDismissPolish: dismissPolish,
            onCancel: () => closeEdit(true),
            onDelete: ({ card, ...basis }) => { void act({ ...basis, op: 'delete', card: card.id, baseRev: card.rev }, 'projectMsgDelete', { title: card.title }).then(closeEdit); },
            onSubmit: (base, draft) => { void submit(base, draft).then(closeEdit); } })) : null,
        cards.length === 0 && !editing ? h('section', { className: 'dpt-pv-empty' },
          h('p', { className: 'dpt-pv-empty-title' }, t('projectEmptyTitle')),
          h('p', { className: 'dpt-pv-intro' }, t('projectEmptyHint')),
          h('div', { className: 'dpt-cc-actions' },
            h('button', { type: 'button', className: 'dpt-cc-btn', onClick: () => beginEdit() }, t('projectNewCard')),
            !state?.guide ? h('button', { type: 'button', className: 'dpt-cc-btn', 'data-primary': '', disabled: busy, onClick: () => { void guideInChat(); } }, t(cards.length === 0 ? 'projectPanelGuideFirst' : 'projectPanelGuideMore')) : null)) : null,
        // Setting cards by topic, then the records the model keeps, each group with its own heading.
        ...[...PROJECT_CATEGORIES.map(category => ({ key: category, label: t(`projectCat_${category}`),
          cards: cards.filter(card => card.kind === 'setting' && (card.category ?? 'other') === category) })),
        { key: 'records', label: t('projectRecords'), cards: cards.filter(card => card.kind !== 'setting' && card.kind !== 'tasks') }]
          .filter(group => group.cards.length > 0)
          .map(group => h('section', { key: group.key, className: 'dpt-pv-group', 'aria-label': group.label },
            h('h3', { className: 'dpt-pv-group-title' }, group.label, h('span', { className: 'dpt-pv-tally' }, group.cards.length)),
            h('div', { className: 'dpt-pv-grid' }, ...group.cards.map(card => h(ProjectCard, { key: card.id, sessionId, card, onEdit: beginEdit, file: fileBasis,
              versions: Array.isArray(state?.history?.[card.id]) ? state.history[card.id] : [], busy: busy || editing !== undefined, act, t }))))));
    }
    return { PROJECT_COMMAND_NAME, runProjectCommand, ProjectView, ProjectInline };
  }
  const { PROJECT_COMMAND_NAME, runProjectCommand, ProjectView, ProjectInline } = createProjectCards({ React, h, tf, DecisionCard, commandError, commandCode, stripCode, projectionValue, useFormValue, useCardReceipts, cardDrafts, openTab: openConversationTab, TaskSection: props => h(TaskProjectSection, props) });

  // Keep team tools, chat tabs and path settings in the same order.
  function groupCliNames() {
    return { codex: 'Codex', claude: 'Claude Code', antigravity: 'Antigravity', opencode: 'OpenCode' };
  }
  function createGroupStore({ React, projectionValue, CLI_IDS }) {
    const API_CLIS = '/deep-ptc/group/clis';
    const API_OPTIONS = '/deep-ptc/group/options';
    const API_STATE = '/deep-ptc/group/state';
    const API_STREAM = '/deep-ptc/group/stream';
    const API_ACTION = '/deep-ptc/group/action';

    // Client-side live cache per sessionId, fed by both the session projection and SSE streams.
    const STORE = {
      bySession: new Map(),
      clis: [],
      clisLoaded: false,
      subs: new Set(),
      streams: new Map(),
      subscribers: new Map(),
      awakeBySession: new Map(),
      awakeSubs: new Set(),
      version: 0,
      emit() {
        this.version += 1;
        for (const fn of this.subs) { try { fn(); } catch { /* ignore */ } }
      },
      emitAwake() {
        for (const fn of this.awakeSubs) { try { fn(); } catch { /* ignore */ } }
      },
      setClis(list) {
        if (!Array.isArray(list)) return;
        this.clis = list;
        this.clisLoaded = true;
        this.emit();
      },
      setSnapshot(sessionId, snapshot) {
        if (!sessionId || !snapshot || typeof snapshot !== 'object') return;
        if (snapshot.sessionId && snapshot.sessionId !== sessionId) return;
        const prev = this.bySession.get(sessionId);
        const prevEpoch = Number.isSafeInteger(prev?.contextEpoch) ? prev.contextEpoch : -1;
        const nextEpoch = Number.isSafeInteger(snapshot.contextEpoch) ? snapshot.contextEpoch : prevEpoch;
        if (nextEpoch < prevEpoch) return;
        const sameEpoch = nextEpoch === prevEpoch;
        if (sameEpoch) {
          if (snapshot.snapshotVersion != null && prev?.snapshotVersion != null && snapshot.snapshotVersion < prev.snapshotVersion) return;
          if (snapshot.snapshotVersion == null && prev?.snapshotVersion == null && snapshot.seq != null && prev?.seq != null && snapshot.seq < prev.seq) return;
        }
        if (Array.isArray(snapshot.clis) && snapshot.clis.length) {
          this.clis = snapshot.clis;
          this.clisLoaded = true;
        }
        const nextStreams = !sameEpoch ? (snapshot.streams ?? {}) : (snapshot.streams ?? prev?.streams ?? {});
        const next = { ...(prev ?? {}), ...snapshot, contextEpoch: nextEpoch >= 0 ? nextEpoch : 0, streams: nextStreams };
        if (sameEpoch && prev?.team && next.team?.seq < prev.team.seq) next.team = prev.team;
        this.bySession.set(sessionId, next);
        const prevAwake = (this.awakeBySession.get(sessionId) ?? []).join(',');
        const nextAwake = Array.isArray(next.awake) ? next.awake : CLI_IDS.filter(id => next.members?.[id]?.awake === true);
        if (prevAwake !== nextAwake.join(',')) {
          this.awakeBySession.set(sessionId, nextAwake);
          this.emitAwake();
        }
        this.emit();
      },
      acceptTeam(sessionId, team) {
        if (!sessionId || team?.sessionId !== sessionId || !this.subscribers.has(sessionId)) return;
        const prev = this.bySession.get(sessionId);
        if (!prev || !Number.isSafeInteger(team.seq) || prev.team?.seq > team.seq) return;
        this.bySession.set(sessionId,{...prev,team});
        this.emit();
      },
      setStream(sessionId, member, patch) {
        if (!sessionId || !member) return;
        const prev = this.bySession.get(sessionId) ?? { sessionId, contextEpoch: 0, members: {}, threads: {}, cards: [], authorizations: {}, streams: {} };
        if (Number.isSafeInteger(patch?.contextEpoch) && Number.isSafeInteger(prev.contextEpoch) && patch.contextEpoch < prev.contextEpoch) return;
        if (patch?.snapshotVersion != null && prev.snapshotVersion != null && patch.snapshotVersion < prev.snapshotVersion) return;
        const streams = { ...(prev.streams ?? {}), [member]: patch };
        this.bySession.set(sessionId, { ...prev, streams });
        this.emit();
      },
      syncProjection(sessionId, proj) {
        if (!sessionId || !proj || typeof proj !== 'object') return;
        if (proj.sessionId && proj.sessionId !== sessionId) return;
        const current = this.bySession.get(sessionId);
        const projEpoch = Number(proj.contextEpoch ?? 0);
        const curEpoch = Number(current?.contextEpoch ?? 0);
        if (projEpoch < curEpoch) return;
        const projSeq = Number(proj.seq ?? 0);
        const curSeq = Number(current?.seq ?? -1);
        if (projEpoch > curEpoch || projSeq >= curSeq) {
          this.setSnapshot(sessionId, { ...proj, streams: projEpoch > curEpoch ? {} : (current?.streams ?? {}) });
        }
      },
      awakeOf(sessionId) {
        return this.awakeBySession.get(sessionId) ?? [];
      },
      subscribeSession(sessionId) {
        const count = this.subscribers.get(sessionId) ?? 0;
        this.subscribers.set(sessionId, count + 1);
        if (!count) this.ensureStream(sessionId);
        return () => {
          const remaining = (this.subscribers.get(sessionId) ?? 1) - 1;
          if (remaining > 0) return this.subscribers.set(sessionId, remaining);
          this.subscribers.delete(sessionId);
          this.closeStream(sessionId);
          this.bySession.delete(sessionId);
          // Tab registration can outlive the component. Retain only the lightweight IDs.
          if (this.awakeBySession.size > 64) {
            const old = [...this.awakeBySession.keys()].find(id => !this.subscribers.has(id));
            if (old) this.awakeBySession.delete(old);
          }
        };
      },
      ensureStream(sessionId) {
        if (!sessionId || this.streams.has(sessionId) || typeof EventSource !== 'function') return;
        try {
          const es = new EventSource(`${API_STREAM}?sessionId=${encodeURIComponent(sessionId)}`);
          es.onmessage = event => {
            if (this.streams.get(sessionId) !== es || !this.subscribers.has(sessionId)) return;
            try {
              const payload = JSON.parse(event.data);
              if (payload?.type === 'state' && payload.snapshot) this.setSnapshot(sessionId, payload.snapshot);
              else if (payload?.type === 'stream') this.setStream(sessionId, payload.member, {
                id: payload.id,
                text: payload.text,
                tools: payload.tools ?? [],
                contextEpoch: payload.contextEpoch,
                snapshotVersion: payload.snapshotVersion,
              });
            } catch { /* malformed event */ }
          };
          es.onerror = () => { /* EventSource reconnects automatically */ };
          this.streams.set(sessionId, es);
        } catch { /* Host projections and the initial state fetch still work. */ }
      },
      closeStream(sessionId) {
        const es = this.streams.get(sessionId);
        if (es) { try { es.close(); } catch { /* ignore */ } this.streams.delete(sessionId); }
      },
    };

    async function fetchClis(refresh = false) {
      if (typeof fetch !== 'function') return [];
      const response = await fetch(`${API_CLIS}${refresh ? '?refresh=1' : ''}`);
      const data = await response.json().catch(() => ({}));
      if (response.ok && Array.isArray(data.clis)) {
        STORE.setClis(data.clis);
        return data.clis;
      }
      return STORE.clis;
    }

    async function fetchState(sessionId) {
      if (!sessionId || typeof fetch !== 'function') return undefined;
      const response = await fetch(`${API_STATE}?sessionId=${encodeURIComponent(sessionId)}`);
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.state && STORE.subscribers.has(sessionId)) {
        STORE.setSnapshot(sessionId, data.state);
        return data.state;
      }
      return undefined;
    }

    // Keep probe results local to the active chat. A slow response from the previous
    // workspace must never replace the current model or permission choices.
    function useMemberCatalog(sessionId, member, workspace, workspaceInfo, selectedModel) {
      const [result, setResult] = React.useState({});
      const [revision, refresh] = React.useReducer(n => n + 1, 0);
      const localBlocked = workspaceInfo?.localAvailable === false;
      const key = JSON.stringify([sessionId, member, workspace, workspaceInfo?.kind ?? '', workspaceInfo?.host ?? '']);
      // OpenCode reports effort options only for the active model. Use the persisted
      // choice, never the catalog default, so receiving a probe cannot start another.
      const model = member === 'opencode' ? selectedModel || '' : '';
      React.useEffect(() => {
        if (!sessionId || !member || typeof fetch !== 'function') return undefined;
        if (localBlocked) {
          setResult({ key, revision, model, catalog: { available: false, error: workspaceInfo?.reason || 'Local CLI unavailable.' } });
          return undefined;
        }
        let active = true;
        const controller = typeof AbortController === 'function' ? new AbortController() : undefined;
        const qs = new URLSearchParams({ member, sessionId });
        if (revision) qs.set('refresh', '1');
        async function load() {
          try {
            const response = await fetch(`${API_OPTIONS}?${qs}`, controller ? { signal: controller.signal } : undefined);
            const data = await response.json();
            if (!response.ok || !data.catalog) throw new Error(data.error || response.statusText);
            if (active) setResult({ key, revision, model, catalog: data.catalog });
          } catch (error) {
            if (active && !controller?.signal?.aborted) setResult({ key, revision, model, catalog: { error: error.message } });
          }
        }
        void load();
        return () => { active = false; controller?.abort?.(); };
      }, [sessionId, member, key, revision, model, localBlocked, workspaceInfo?.reason]);
      return {
        catalog: result.key === key ? result.catalog : undefined,
        loadingCatalog: !localBlocked && (result.key !== key || result.revision !== revision || result.model !== model),
        reloadCatalog: refresh,
      };
    }

    async function postAction(sessionId, payload) {
      if (typeof fetch !== 'function') throw new Error('Network unavailable');
      const response = await fetch(API_ACTION, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...payload, sessionId }),
      });
      const data = await response.json().catch(() => ({ ok: false, error: `HTTP ${response.status}` }));
      if (!response.ok || data.ok === false) throw new Error(data.error || `HTTP ${response.status}`);
      if (data.state && STORE.subscribers.has(sessionId)) STORE.setSnapshot(sessionId, data.state);
      return data;
    }

    const subscribeStore = listener => { STORE.subs.add(listener); return () => STORE.subs.delete(listener); };
    const readStoreVersion = () => STORE.version;

    function useGroupState(sessionId, useProjection) {
      React.useSyncExternalStore(subscribeStore, readStoreVersion, readStoreVersion);
      const raw = projectionValue(useProjection, 'deepPtcGroup');
      const proj = raw?.sessionId && raw.sessionId !== sessionId ? undefined : raw;
      React.useEffect(() => { if (sessionId && proj) STORE.syncProjection(sessionId, proj); }, [sessionId, proj]);
      React.useEffect(() => {
        if (!sessionId) return undefined;
        const first = !STORE.subscribers.has(sessionId);
        const release = STORE.subscribeSession(sessionId);
        if (first) {
          void fetchState(sessionId).catch(() => {});
          if (!STORE.clisLoaded) void fetchClis(false).catch(() => {});
        }
        return release;
      }, [sessionId]);
      const live = sessionId ? STORE.bySession.get(sessionId) : undefined;
      const state = live ?? proj ?? { awake: [], members: {}, threads: {}, cards: [], authorizations: {}, streams: {} };
      return {
        state,
        clis: STORE.clis.length ? STORE.clis : (live?.clis ?? []),
      };
    }

    return { STORE, useGroupState, useMemberCatalog, postAction, fetchClis, fetchState };
  }
  function createGroupCards({ React, h, tf, MEMBER_NAME, postAction, drafts }) {
    const memberName = (id, t) => id === 'user' ? t('projectYou') : id === 'all' ? t('groupAllMembers') : (MEMBER_NAME[id] ?? id);

    const APPROVAL_TITLE_KEYS = { command: 'groupApprovalCommand', file: 'groupApprovalFile', permissions: 'groupApprovalPermissions' };

    function kindLabel(kind, t) {
      const map = {
        reminder: 'groupKindReminder',
        bug_report: 'groupKindBug',
        handoff: 'groupKindHandoff',
        question: 'groupKindQuestion',
        task_delegation: 'groupKindDelegation',
        ui_card: 'groupKindUiCard',
        cli_approval: 'groupKindApproval',
      };
      return t(map[kind] ?? 'groupKindReminder');
    }

    function statusLabel(status, t) {
      const map = {
        open: 'groupStatusOpen',
        delivered: 'groupStatusDelivered',
        acknowledged: 'groupStatusAcked',
        pending_auth: 'groupStatusPendingAuth',
        approved: 'groupStatusApproved',
        rejected: 'groupStatusRejected',
        completed: 'groupStatusCompleted',
        failed: 'groupDelivery_failed',
        cancelled: 'groupStatusCancelled',
        expired: 'groupStatusExpired',
      };
      return t(map[status] ?? 'groupStatusOpen');
    }

    function deliveryLabel(state, t) {
      const map = {
        recorded: 'groupDelivery_recorded',
        queued: 'groupDelivery_queued',
        delivered: 'groupDelivery_delivered',
        accepted: 'groupDelivery_accepted',
        completed: 'groupDelivery_completed',
        failed: 'groupDelivery_failed',
      };
      return t(map[state] ?? 'groupDelivery_recorded');
    }

    // Render simplified Deep PTC blocks inside a Deep Group ui_card.
    function renderCardBlock(block, idx) {
      if (!block || typeof block !== 'object') return null;
      if (block.type === 'text') return h('p', { key: idx, className: 'dpt-cc-text' }, block.text);
      if (block.type === 'callout') return h('div', { key: idx, className: 'dpt-cc-callout', 'data-tone': block.tone }, block.text);
      if (block.type === 'rows' && Array.isArray(block.items)) {
        return h('dl', { key: idx, className: 'dpt-cc-rows' }, ...block.items.flatMap((row, i) => [
          h('dt', { key: `k${i}` }, row.label), h('dd', { key: `v${i}` }, row.value ?? ''),
        ]));
      }
      if (block.type === 'stats' && Array.isArray(block.items)) {
        return h('div', { key: idx, className: 'dpt-cc-stats' }, ...block.items.map((item, i) =>
          h('div', { key: i, className: 'dpt-cc-stat', 'data-tone': item.tone },
            h('span', { className: 'dpt-cc-stat-label' }, item.label),
            h('span', { className: 'dpt-cc-stat-value' }, item.value))));
      }
      if (block.type === 'steps' && Array.isArray(block.items)) {
        return h('ul', { key: idx, className: 'dpt-dg-items' }, ...block.items.map((item, i) =>
          h('li', { key: i, className: 'dpt-dg-item', 'data-status': item.status },
            h('span', { className: 'dpt-dg-item-sec' }, item.status === 'done' ? '✓' : item.status === 'failed' ? '×' : '•'),
            h('span', null, item.label))));
      }
      if (block.type === 'tags' && Array.isArray(block.items)) {
        return h('div', { key: idx, className: 'dpt-dg-tags' }, ...block.items.map((item, i) =>
          h('span', { key: i, className: 'dpt-dg-tag' }, typeof item === 'string' ? item : item.label)));
      }
      if (block.type === 'progress' && Array.isArray(block.items)) {
        return h('div', { key: idx, className: 'dpt-dg-progress' }, ...block.items.map((item, i) => {
          const max = item.max ?? 100;
          const pct = Math.max(0, Math.min(100, Math.round((Number(item.value) || 0) / (max || 1) * 100)));
          return h('div', { key: i, className: 'dpt-cc-meter' },
            h('div', { className: 'dpt-cc-meter-head' }, h('span', null, item.label), h('span', null, `${pct}%`)),
            h('div', { className: 'dpt-cc-track' }, h('span', { className: 'dpt-cc-fill', style: { width: `${pct}%` } })));
        }));
      }
      if (block.type === 'bars' && Array.isArray(block.items)) {
        const peak = Math.max(...block.items.map(item => Number(item.value) || 0), 1);
        return h('ul', { key: idx, className: 'dpt-cc-bars' }, ...block.items.map((item, i) =>
          h('li', { key: i },
            h('span', { className: 'dpt-cc-bar-label' }, item.label),
            h('span', { className: 'dpt-cc-bar-track' }, h('span', { className: 'dpt-cc-bar', style: { width: `${((Number(item.value) || 0) / peak) * 100}%` } })),
            h('span', { className: 'dpt-cc-bar-value' }, String(item.value)))));
      }
      if (block.type === 'table' && Array.isArray(block.columns) && Array.isArray(block.rows)) {
        return h('table', { key: idx, className: 'dpt-cc-table' },
          h('thead', null, h('tr', null, ...block.columns.map((col, i) => h('th', { key: i }, col)))),
          h('tbody', null, ...block.rows.map((row, r) => h('tr', { key: r }, ...(Array.isArray(row) ? row : []).map((cell, c) => h('td', { key: c }, String(cell ?? '')))))));
      }
      return null;
    }

    // Reusable card widget for reminder, bug_report, handoff, question, task_delegation, and ui_card.
    function GroupCardItem({ card, sessionId, compact = false, onBusyError, t }) {
      const draftKey = drafts.key(sessionId, 'group-reply', card.epoch, card.id, card.seq ?? card.createdAt);
      const busy = drafts.usePending(draftKey);
      const [replyOpen, setReplyOpen] = drafts.useField(draftKey, 'open', false);
      const [replyText, setReplyText] = drafts.useField(draftKey, 'text', '');

      async function decide(decision) {
        if (!draftKey || !drafts.begin(draftKey)) return;
        try { await postAction(sessionId, { op: 'decide', cardId: card.id, decision }); }
        catch (err) { drafts.release(draftKey); onBusyError?.(String(err?.message ?? err)); }
      }

      async function submitReply(status = 'acknowledged') {
        const text = replyText.trim();
        if (!text || !draftKey || !drafts.begin(draftKey)) return;
        try {
          await postAction(sessionId, { op: 'reply_card', cardId: card.id, expectSeq: card.seq, from: 'user', text, status });
          drafts.clear(draftKey);
        } catch (err) { onBusyError?.(String(err?.message ?? err)); }
        finally { drafts.release(draftKey); }
      }

      const approval = card.kind === 'cli_approval';
      // OpenCode's “always” choice can outlive this session. Delegation grants remain session-scoped.
      const allowSession = !approval || card.from !== 'opencode';
      const pendingAuth = (card.kind === 'task_delegation' || approval) && card.status === 'pending_auth';
      React.useEffect(() => {
        if ((card.kind === 'task_delegation' || approval) && !pendingAuth) drafts.release(draftKey);
      }, [draftKey, pendingAuth, approval, card.kind]);
      const canReply = !compact && card.kind !== 'ui_card' && !approval && !pendingAuth && !['rejected','expired','cancelled'].includes(card.status);
      const deliveryEntries = card.deliveries && typeof card.deliveries === 'object' ? Object.entries(card.deliveries) : [];

      return h('article', { className: 'dpt-dg-card', 'data-kind': card.kind, 'data-tone': card.tone, 'data-compact': compact ? '' : undefined },
        h('header', { className: 'dpt-dg-card-head' },
          card.to === 'all' && deliveryEntries.length ? h('span', { className:'dpt-team-muted' },
            t('gs_signed'), ' ', Object.keys(card.receipts ?? {}).length, '/', deliveryEntries.length) : null,
          h('span', { className: 'dpt-dg-badge', 'data-tone': card.tone }, kindLabel(card.kind, t)),
          h('span', { className: 'dpt-dg-route' }, `${memberName(card.from, t)} → ${memberName(card.to, t)}`),
          h('span', { className: 'dpt-dg-status', 'data-status': card.status }, statusLabel(card.status, t))),
        h('div', { className: 'dpt-dg-card-title' }, approval && APPROVAL_TITLE_KEYS[card.severity]
          ? `${memberName(card.from, t)} · ${t(APPROVAL_TITLE_KEYS[card.severity])}` : card.title),
        card.severity && !approval ? h('div', { className: 'dpt-dg-meta' }, `${t('groupSeverity')}: ${card.severity}`) : null,
        card.summary ? h('p', { className: 'dpt-dg-summary' }, card.summary) : null,
        card.repro ? h('div', { className: 'dpt-cc-callout', 'data-tone': 'warn' }, card.repro) : null,
        Array.isArray(card.blocks) && card.blocks.length
          ? h('div', { className: 'dpt-dg-blocks' }, ...card.blocks.map(renderCardBlock))
          : null,
        Array.isArray(card.items) && card.items.length
          ? h('ul', { className: 'dpt-dg-items' }, ...card.items.map((item, index) =>
            h('li', { key: index, className: 'dpt-dg-item' },
              h('span', { className: 'dpt-dg-item-sec' }, item.section),
              h('span', null, item.text))))
          : null,
        deliveryEntries.length
          ? h('div', { className: 'dpt-dg-deliveries' }, ...deliveryEntries.map(([target, info]) =>
            h('span', {
              key: target,
              className: 'dpt-dg-delivery',
              'data-delivery': info?.state ?? 'recorded',
              title: info?.reason || '',
            }, `${memberName(target, t)}: ${deliveryLabel(info?.state, t)}`)))
          : null,
        Array.isArray(card.replies) && card.replies.length
          ? h('ul', { className: 'dpt-dg-replies' }, ...card.replies.slice(-4).map((rep, i) =>
            h('li', { key: i }, h('strong', null, `${memberName(rep.from, t)}: `), rep.text)))
          : null,
        pendingAuth ? h('div', { className: 'dpt-dg-actions' },
          h('button', { type: 'button', className: 'dpt-btn dpt-btn-primary', disabled: busy, onClick: () => { void decide('once'); } }, t('groupApproveOnce')),
          allowSession ? h('button', { type: 'button', className: 'dpt-btn', disabled: busy, onClick: () => { void decide('session'); } },
            approval ? t('groupApproveSimilar') : tf(t, 'groupApproveSession', { from: memberName(card.from, t), to: memberName(card.to, t) })) : null,
          h('button', { type: 'button', className: 'dpt-btn dpt-btn-danger', disabled: busy, onClick: () => { void decide('reject'); } }, t('groupReject'))) : null,
        canReply && !replyOpen ? h('div', { className: 'dpt-dg-actions' },
          h('button', { type: 'button', className: 'dpt-link', onClick: () => setReplyOpen(true) }, t('groupReplyCard'))) : null,
        canReply && replyOpen ? h('div', { className: 'dpt-dg-reply-form' },
          h('input', { className: 'dpt-dg-input', disabled:busy, value: replyText, placeholder: t('groupReplyPlaceholder'),
            onChange: e => setReplyText(e.target.value),
            onKeyDown: e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void submitReply('acknowledged'); } } }),
          h('button', { type: 'button', className: 'dpt-btn dpt-btn-primary', disabled: busy || !replyText.trim(), onClick: () => { void submitReply('acknowledged'); } }, t('projectSend')),
          h('button', { type: 'button', className: 'dpt-btn', disabled: busy, onClick: () => setReplyOpen(false) }, t('projectCancel'))) : null);
    }

    return { GroupCardItem, memberName };
  }
  function createGroupHeader({ React, h, ReactDOM, tf, projectionValue, useFeatures, openTab,
    CLI_IDS, MEMBER_NAME, MEMBER_TAB_KEY, memberName, GroupCardItem, useGroupState, fetchClis, fetchState, postAction }) {
    const GroupIcon = ({ size = 14 }) => h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
      h('circle', { cx: 5, cy: 5.5, r: 2.2, stroke: 'currentColor', strokeWidth: 1.3 }),
      h('circle', { cx: 11.2, cy: 5.5, r: 2, stroke: 'currentColor', strokeWidth: 1.3 }),
      h('path', { d: 'M1.8 13c.4-2.2 1.8-3.3 3.2-3.3s2.8 1.1 3.2 3.3M8.8 12.8c.3-1.7 1.3-2.6 2.5-2.6 1.2 0 2.2.9 2.5 2.6', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' }));

    // Top header button + floating popover (mounted in conversation.session.header.actions).
    function DeepGroupHeaderButton({ sessionId, useProjection, form, t }) {
      const preset = projectionValue(useProjection, 'agentPreset');
      const taskState = projectionValue(useProjection, 'deepPtcTask');
      const cardsState = projectionValue(useProjection, 'deepPtcCards');
      const sideSession = taskState?.side === true || cardsState?.side === true;
      const features = useFeatures(form);
      const active = preset === 'evolve-ptc' && !sideSession && features.effective('deepGroup');
      const { state, clis } = useGroupState(active ? sessionId : undefined, useProjection);
      const [open, setOpen] = React.useState(false);
      const [busyMember, setBusyMember] = React.useState('');
      const [refreshing, setRefreshing] = React.useState(false);
      const [error, setError] = React.useState('');
      const btnRef = React.useRef(null);
      const popRef = React.useRef(null);
      const [anchor, setAnchor] = React.useState(null);

      React.useEffect(() => {
        if (!open) return undefined;
        void fetchClis(false).catch(() => {});
        void fetchState(sessionId).catch(() => {});
        const updatePos = () => {
          const rect = btnRef.current?.getBoundingClientRect?.();
          if (!rect) return;
          const width = Math.min(360, window.innerWidth - 24);
          const left = Math.max(12, Math.min(window.innerWidth - width - 12, rect.right - width));
          // In the advanced controls this trigger can sit at the bottom of the screen.
          const above = rect.top - 18;
          const below = window.innerHeight - rect.bottom - 18;
          const up = above > below;
          setAnchor({ position: 'fixed', boxSizing: 'border-box', left: Math.round(left), width,
            ...(up ? { bottom: Math.round(window.innerHeight - rect.top + 6) } : { top: Math.round(rect.bottom + 6) }),
            maxHeight: Math.min(560, window.innerHeight * .76, Math.max(above, below)),
          });
        };
        updatePos();
        const onDocClick = event => {
          if (btnRef.current?.contains?.(event.target) || popRef.current?.contains?.(event.target)) return;
          setOpen(false);
        };
        const onKey = event => { if (event.key === 'Escape') setOpen(false); };
        if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
        window.addEventListener('resize', updatePos);
        document.addEventListener('mousedown', onDocClick);
        document.addEventListener('keydown', onKey);
        return () => {
          window.removeEventListener('resize', updatePos);
          document.removeEventListener('mousedown', onDocClick);
          document.removeEventListener('keydown', onKey);
        };
      }, [open, sessionId]);

      if (!active) return null;

      const awake = Array.isArray(state.awake) ? state.awake : CLI_IDS.filter(id => state.members?.[id]?.awake === true);
      const waitsForUser = card => (card.kind === 'task_delegation' || card.kind === 'cli_approval') && card.status === 'pending_auth';
      const pendingCards = (state.cards ?? []).filter(waitsForUser);
      const system = state.team?.system;
      const systemCount = Number(system?.status === 'pending') +
        (system?.dispatches?.filter(d => d.stage === 'uncertain').length ?? 0);
      const pendingCount = pendingCards.length + systemCount;
      const recentCards = (state.cards ?? []).filter(card => !waitsForUser(card)).slice(-5).reverse();
      const authRules = Object.values(state.authorizations ?? {});

      async function openMemberTab(memberId) {
        const label = t(MEMBER_TAB_KEY[memberId]);
        // Wait briefly for dynamic conversation.view registration to render its tab button.
        for (let i = 0; i < 8; i++) {
          const opened = await openTab(sessionId, node => node.textContent.trim() === label);
          if (opened) return true;
          await new Promise(resolve => setTimeout(resolve, 40));
        }
        return false;
      }

      async function wakeMember(memberId) {
        setError('');
        setBusyMember(memberId);
        try {
          await postAction(sessionId, { op: 'wake', member: memberId });
          setOpen(false);
          await openMemberTab(memberId);
        } catch (err) {
          setError(String(err?.message ?? err));
        } finally {
          setBusyMember('');
        }
      }

      async function sleepMember(memberId) {
        setError('');
        setBusyMember(memberId);
        try {
          await postAction(sessionId, { op: 'sleep', member: memberId });
        } catch (err) {
          setError(String(err?.message ?? err));
        } finally {
          setBusyMember('');
        }
      }

      async function revokeAuth(rule) {
        setError('');
        try { await postAction(sessionId, { op: 'auth', from: rule.from, to: rule.to, allow: false }); }
        catch (err) { setError(String(err?.message ?? err)); }
      }

      async function refreshClis() {
        setRefreshing(true);
        setError('');
        try { await fetchClis(true); }
        catch (err) { setError(String(err?.message ?? err)); }
        finally { setRefreshing(false); }
      }

      const cliRows = CLI_IDS.map(id => {
        const detected = clis.find(row => row.id === id) ?? { id, name: MEMBER_NAME[id], available: false, appOnly: false, path: '', note: '' };
        const runtime = state.members?.[id];
        return {
          ...detected,
          awake: runtime?.awake === true,
          status: runtime?.status ?? 'sleeping',
          processRunning: runtime?.processRunning === true,
        };
      });
      const wsInfo = state.workspaceInfo;
      const localBlocked = wsInfo?.localAvailable === false;
      const localBlockText = localBlocked
        ? (wsInfo.kind === 'remote' ? tf(t, 'groupRemoteBlocked', { host: wsInfo.host || 'remote' }) : (wsInfo.reason || t('groupWorkspaceUnknown')))
        : '';
      const isPaused = state.execution?.state === 'paused' || state.execution?.state === 'unavailable';

      const popover = open ? h('div', {
        ref: popRef,
        className: 'dpt-dg-popover',
        'data-plugin': 'dsh-deep-ptc-mode',
        'data-dpt-group-dialog': sessionId,
        role: 'dialog',
        'aria-label': t('groupTitle'),
        style: anchor,
      },
      h('header', { className: 'dpt-dg-pop-head' },
        h('div', null,
          h('strong', null, t('groupTitle')),
          h('span', { className: 'dpt-dg-pop-sub' }, t('groupSubtitle'))),
        h('button', { type: 'button', className: 'dpt-link', disabled: refreshing, onClick: () => { void refreshClis(); } },
          refreshing ? t('groupRefreshing') : t('projectRefresh'))),
      error ? h('p', { className: 'dpt-side-note', role: 'alert', 'data-tone': 'error' }, error) : null,
      system && system.status !== 'none' ? h('button', { type: 'button', className:'dpt-btn', onClick: async () => {
        setOpen(false);
        await openTab(sessionId, node => node.textContent.trim() === t('teamTab'));
      } }, 'Group System · ', t(systemCount && system.status !== 'pending' ? 'gs_unresolved' : 'gs_' + system.status), ' →') : null,
      localBlocked ? h('div', { className: 'dpt-dg-banner', role: 'status', 'data-dpt-group-remote-banner': '' }, localBlockText) : null,
      isPaused ? h('div', { className: 'dpt-dg-banner', role: 'status', 'data-dpt-group-paused-banner': '' },
        state.execution?.reason ? `${t('groupPausedNotice')} (${state.execution.reason})` : t('groupPausedNotice')) : null,
      h('section', { className: 'dpt-dg-section' },
        h('div', { className: 'dpt-dg-sec-title' }, t('groupLocalClis')),
        h('ul', { className: 'dpt-dg-cli-list' }, ...cliRows.map(row =>
          h('li', { key: row.id, className: 'dpt-dg-cli-row', 'data-awake': row.awake ? '' : undefined, 'data-available': row.available ? '' : undefined },
            h('div', { className: 'dpt-dg-cli-info', title: row.path || row.note || '' },
              h('span', { className: 'dpt-agent-dot', 'data-state': row.awake ? ((row.status === 'running' || row.processRunning) ? 'running' : 'completed') : 'idle' }),
              h('div', { className: 'dpt-dg-cli-text' },
                h('span', { className: 'dpt-dg-cli-name' }, row.name),
                h('span', { className: 'dpt-dg-cli-meta' },
                  row.awake
                    ? ((row.status === 'running' || row.processRunning)
                      ? (isPaused ? t('groupProcessStillRunning') : t('agentRunning'))
                      : t('groupAwake'))
                    : row.available ? t('groupInstalled') : row.appOnly ? t(row.id === 'opencode' ? 'groupOpenCodeAppOnly' : 'groupAppOnly')
                      : row.source === 'probe-error' ? t('groupProbeFailed')
                      : row.source === 'invalid-path' ? t('groupInvalidPath') : t('groupNotFound')),
                row.available && row.path ? h('span', { className: 'dpt-dg-cli-meta', title: row.path }, `${t('groupDetectedSource')}: ${row.source || 'path'}`) : null)),
            h('div', { className: 'dpt-dg-cli-btns' },
              row.awake
                ? h(React.Fragment, null,
                  h('button', { type: 'button', className: 'dpt-btn dpt-btn-primary', onClick: () => { setOpen(false); void openMemberTab(row.id); } }, t('groupOpenChat')),
                  h('button', { type: 'button', className: 'dpt-btn', disabled: busyMember === row.id, onClick: () => { void sleepMember(row.id); } }, t('groupSleep')))
                : h('button', { type: 'button', className: 'dpt-btn', disabled: localBlocked || !row.available || busyMember === row.id, onClick: () => { void wakeMember(row.id); } },
                  busyMember === row.id ? t('groupWaking') : t('groupWake'))))))),
      pendingCards.length ? h('section', { className: 'dpt-dg-section' },
        h('div', { className: 'dpt-dg-sec-title', 'data-tone': 'warn' }, tf(t, 'groupPendingAuthTitle', { count: pendingCards.length })),
        h('div', { className: 'dpt-dg-card-stack' }, ...pendingCards.map(card =>
          h(GroupCardItem, { key: card.id, card, sessionId, compact: true, onBusyError: setError, t })))) : null,
      authRules.length ? h('section', { className: 'dpt-dg-section' },
        h('div', { className: 'dpt-dg-sec-title' }, t('groupAuthRules')),
        h('ul', { className: 'dpt-dg-auth-list' }, ...authRules.map(rule =>
          h('li', { key: `${rule.from}->${rule.to}`, className: 'dpt-dg-auth-row' },
            h('span', null, `${memberName(rule.from, t)} → ${memberName(rule.to, t)}`),
            h('button', { type: 'button', className: 'dpt-link', onClick: () => { void revokeAuth(rule); } }, t('groupRevoke')))))) : null,
      recentCards.length ? h('section', { className: 'dpt-dg-section' },
        h('div', { className: 'dpt-dg-sec-title' }, t('groupRecentCards')),
        h('div', { className: 'dpt-dg-card-stack' }, ...recentCards.map(card =>
          h(GroupCardItem, { key: card.id, card, sessionId, compact: true, onBusyError: setError, t })))) : null) : null;

      return h('div', { className: 'dpt-dg-header', 'data-dpt-group-header': sessionId },
        h('button', {
          ref: btnRef,
          type: 'button',
          className: 'dpt-dg-trigger',
          'aria-expanded': open,
          'aria-haspopup': 'dialog',
          'data-active': awake.length > 0 ? '' : undefined,
          'data-pending': pendingCount > 0 ? '' : undefined,
          title: t('groupTriggerHint'),
          onClick: () => setOpen(v => !v),
        },
        h(GroupIcon, null),
        h('span', null, t('groupTitle')),
        awake.length > 0 ? h('span', { className: 'dpt-dg-count' }, String(awake.length)) : null,
        pendingCount > 0 ? h('span', { className: 'dpt-dg-alert-dot', 'aria-label': tf(t, 'groupPendingAuthTitle', { count: pendingCount }) }, String(pendingCount)) : null),
        popover && typeof document !== 'undefined' && typeof ReactDOM?.createPortal === 'function'
          ? ReactDOM.createPortal(popover, document.body)
          : popover);
    }

    return { DeepGroupHeaderButton };
  }

  // Browser control surface. Authority and evaluation always live in the host.
  function createSystemPanel({ React, h, tf, useRunner, opId, nameOf, drafts }) {
    const builtins = [...Object.keys(groupCliNames()), 'dsh'];
    const marker = (t, key) => t('gs_' + key) || key;
    function expression(expr, t) {
      const [key, arg] = Object.entries(expr ?? {})[0] ?? [];
      const label = marker(t, key);
      if (key === 'all' || key === 'any') return label + ' (' + arg.map(x => expression(x,t)).join(' · ') + ')';
      if (key === 'due') return label + ' ' + new Date(arg).toLocaleString();
      if (key === 'accepted') return arg + ' · ' + t('teamPhase_accepted');
      return typeof arg === 'object' ? label + ' ' + Object.values(arg).join(' · ') : arg + ' · ' + label;
    }
    const badge = (t, reason) => h('span', { className:'dpt-gs-badge',
      'data-tone': ['active','ready','finished'].includes(reason) ? 'ok' :
        /quota|limit|uncertain|changed|blocked|expired|stale|asleep|unavailable|budget/u.test(reason) ? 'warn' : '' }, marker(t,reason));

    function Plan({ team, plan, entries, t, compact = false }) {
      const name = id => id === 'dsh' ? 'DSH' : nameOf(team,id);
      return h('div', { className:'dpt-gs-grid' },
        h('div', { className:'dpt-gs-meta' },
          h('strong', null, plan.title || t('gs_plan')),
          compact ? h('span',null,tf(t,'gs_ruleCount',{count:plan.rules.length})) : null,
          h('span', null, t('gs_capacity'), ' ', plan.maxStarts),
          h('span', null, t('gs_perMember'), ' ', plan.maxPerMember),
          h('span', null, t('gs_personalMax'), ' ', plan.maxResumes),
          plan.onStall ? h('span', null, t('gs_onStall')) : null),
        h('ol', { className:'dpt-gs-path' }, ...plan.rules.map(rule => {
          const item = team.items.find(i => i.id === rule.itemId);
          const policy = plan.quotaPolicy[rule.target];
          const status = entries.find(e => e.id === rule.id);
          return h('li', { key: rule.id },
            h('div', { className:'dpt-gs-step' },
              h('span', { className:'dpt-team-muted' }, rule.itemId, ' · ', item?.title),
              h('span', null, t('gs_when'), ' · ', rule.when.open === rule.itemId ? t('gs_open') : expression(rule.when,t)),
              item?.dependsOn?.length && !(item.dependsOn.length === 1 && rule.when.accepted === item.dependsOn[0])
                ? h('span', { className:'dpt-team-muted' }, t('gs_dependency'),' ',item.dependsOn.join(' + ')) : null),
            h('span', { className:'dpt-gs-arrow', 'aria-hidden':true }, '→'),
            h('div', { className:'dpt-gs-step' },
              h('strong', null, name(rule.target), ' · ', marker(t,rule.op)),
              rule.backup ? h('span',null,t('gs_fallbackReviewer'),' · ',name(rule.backup)) : null,
              h('div', { className:'dpt-team-muted dpt-gs-limits' },
                h('span',null,t('gs_each'),' ',rule.limit), h('span',null,t('gs_unknown'), ' ',policy?.whenUnknown?.[rule.id] ?? 0)),
              policy?.whenLow?.includes(rule.id) ? h('span', { 'data-tone':'warn' },t('gs_low')) : null,
              status && status.target !== rule.target ? h('span', { 'data-tone':'accent' }, t('gs_actual'),' · ',name(status.target)) : null),
            status ? badge(t,status.reason) : null);
        })));
    }

    // A single host-owned decision, rendered in the conversation and on the board.
    // Never open a second ledger wait (it would block plan.authorize itself).
    function decisionId(sessionId,team,help) {
      const plan=team.system?.plan;
      return drafts.key(sessionId,'team-decision',team.teamId,team.leaderRev,team.task?.version,
        help ? 'help' : 'plan',help?.id ?? plan?.rev,help?.at ?? plan?.at);
    }

    function DecisionButtons({ sessionId, team, help, t }) {
      const { run, error } = useRunner(sessionId);
      const key = decisionId(sessionId,team,help);
      const pending = drafts.usePending(key);
      const plan = team.system?.plan;
      const ready = team.execution?.state === 'ready' && team.task?.status === 'confirmed';
      const durable = help || team.system?.durable;
      const decide = async allow => {
        if (!key || !drafts.begin(key)) return;
        try {
          const op = help ? 'help.decide' : allow ? 'plan.authorize' : 'plan.reject';
          await run(op,{ op, opId:opId(op), leaderRev:team.leaderRev, taskVersion:team.task?.version,
            ...(help ? {id:help.id,allow} : {expectRev:plan.rev}) });
        } finally { drafts.release(key); }
      };
      return h('div',{className:'dpt-gs-decision'},
        error ? h('div',{role:'alert',className:'dpt-dg-error'},error) : null,
        !ready || !durable ? h('span',{role:'status',className:'dpt-team-muted'},t(!ready ? 'gs_paused' : 'gs_error')) : null,
        h('div',{className:'dpt-team-actions'},
          h('button',{type:'button',className:'dpt-btn dpt-btn-primary',disabled:pending || !ready || !durable,
            onClick:()=>decide(true)}, t(help ? 'teamAllowHelp' : 'gs_authorize')),
          h('button',{type:'button',className:'dpt-btn',disabled:pending,onClick:()=>decide(false)},
            t(help ? 'teamRefuseHelp' : 'gs_reject'))));
    }

    function RequestCard({ sessionId, team, help, t, choices, select }) {
      const sys=team.system, plan=sys?.plan;
      const key=decisionId(sessionId,team,help);
      const [later, setLater]=drafts.useField(key,'later',false);
      const sender=help?.from ?? plan.by;
      const who=sender === 'user' ? t('projectYou') : sender === 'dsh' ? 'DSH' : nameOf(team,sender);
      const title=help?.title || plan?.title || t('gs_plan');
      const heading=help ? t('teamHelp') : t('gs_request');
      return h('section',{className:'dpt-gs dpt-gs-card', 'data-dpt-authorization':help ? 'help':'plan',
        'aria-label':heading, 'data-collapsed':later ? '' : undefined},
        h('div',{className:'dpt-gs-head'},
          h('span',{className:'dpt-wait-dot','aria-hidden':true}),
          h('strong',{'aria-live':'polite'},who,' · ',heading),
          help ? null : h('span',{className:'dpt-gs-badge'},'v',plan.rev),
          choices.length > 1 ? h('select',{'aria-label':t('gs_pending'),value:key,onChange:e=>select(e.target.value)},
            ...choices.map((c,i)=>h('option',{key:c.key,value:c.key},(i+1)+' / '+choices.length+' · '+t(c.help?'teamHelp':'gs_plan')))) : null,
          h('button',{type:'button',className:'dpt-gs-later','aria-expanded':!later,onClick:()=>setLater(!later)},t(later?'gs_reopen':'gs_later'))),
        later ? null : h('div',{className:'dpt-gs-scroll'},
          help ? h('div',{className:'dpt-gs-grid'},h('strong',null,who,' → ',nameOf(team,help.to),' · ',title),
            h('p',null,help.body),h('p',{className:'dpt-team-muted'},t('gs_adviceOnly'))) :
            h(React.Fragment,null,h(Plan,{team,plan,entries:sys.entries,t,compact:true}),
              h('p',{className:'dpt-team-muted'},t('gs_cardScope')))),
        later ? null : h(DecisionButtons,{key,sessionId,team,help,t}));
    }

    function ApprovalTray({ sessionId, team, t }) {
      const [selected,select]=React.useState();
      if (!sessionId || !team || team.sessionId !== sessionId) return null;
      const sys=team.system, plan=sys?.plan;
      const current = binding => binding && binding.taskVersion === team.task?.version && binding.leaderRev === team.leaderRev;
      const choices=[];
      if (sys?.status === 'pending' && plan?.status === 'pending' && sys.planRev === plan.rev &&
        current(plan.scope) && plan.scope.sessionId === sessionId && plan.scope.teamId === team.teamId &&
        plan.scope.leader === team.leader && [team.leader,'user'].includes(plan.by)) {
        choices.push({key:decisionId(sessionId,team)});
      }
      for (const help of team.help ?? []) {
        if (help.status === 'pending' && current(help) && help.from === team.leader) {
          choices.push({key:decisionId(sessionId,team,help),help});
        }
      }
      const choice=choices.find(c=>c.key===selected) ?? choices[0];
      if (!choice) return null;
      return h(RequestCard,{key:choice.key,sessionId,team,t,help:choice.help,choices,select});
    }

    // Default plan from the existing board. Preview and commit are separate, and
    // commit never grants permission. A changed preview cannot be authorized here.
    function Builder({ team, send, busy, t }) {
      const [rework, setRework] = React.useState(0);
      const [unknown, setUnknown] = React.useState(1);
      const [preview, setPreview] = React.useState();
      const rules = [], loops = [], quotaPolicy = {};
      for (const item of team.items) {
        if (item.closedAt || item.taskVersion !== team.task.version || !builtins.includes(item.owner) ||
            ['accepted','accepted_merged'].includes(item.phase)) continue;
        const id = item.id;
        const reviewer = item.reviewers.find(r => builtins.includes(r) && r !== item.owner);
        if (!item.startedAt) rules.push({ id:'run-' + id, when:item.dependsOn.length
          ? { all:item.dependsOn.map(accepted => ({ accepted })) } : { open:id }, action:{ start:id, target:item.owner } });
        if (reviewer) rules.push({ id:'check-' + id, when:{ submitted:id }, action:{ review:id, target:reviewer }, limit:1 + rework });
        if (rework && reviewer) {
          const loop = 'loop-' + id;
          rules.push({ id:'fix-' + id, when:{ changesRequested:id }, action:{ revise:id, target:item.owner }, loop });
          loops.push({ id:loop, item:id, limit:rework, onExhausted:'leaderDecision' });
        }
      }
      for (const r of rules) {
        const policy = quotaPolicy[r.action.target] ??= { whenUnknown:{} };
        policy.whenUnknown[r.id] = unknown;
      }
      const select = (label, value, set) => h('label', null, t(label), ' ',
        h('select', { disabled:!!busy, value, onChange:e => { setPreview(undefined); set(Number(e.target.value)); } },
          ...[0,1,2,3].map(n => h('option', { key:n, value:n },n))));
      const plan = { rules, loops, quotaPolicy };
      return h('details', { className:'dpt-gs-build' },
        h('summary', null,t('gs_controls')), h('p', { className:'dpt-team-muted' }, t('gs_previewHint')),
        h('div', { className:'dpt-team-actions' },select('gs_limit',rework,setRework),select('gs_unknownLimit',unknown,setUnknown),
          h('button', { type:'button', disabled:!!busy || !rules.length, onClick:async () => {
            const response = await send('plan.preview', { plan });
            if (response) setPreview({ ...response.result, request:plan });
          } }, t('gs_preview'))),
        !rules.length ? h('span', { className:'dpt-team-muted' }, t('gs_fallback')) : null,
        preview ? h('div', { className:'dpt-gs-grid' }, h(Plan,{ team, t, plan:preview.plan, entries:preview.entries }),
          h('button', { type:'button', disabled:!!busy, onClick:async () => {
            const pending = await send('plan.commit', { plan:preview.request, token:preview.token });
            if (pending) setPreview(undefined);
          } },t(preview.plan.status === 'active' ? 'gs_apply' : 'gs_publish'))) : null);
    }

    function SystemPanel({ sessionId, team, t }) {
      const { busy, run, error } = useRunner(sessionId);
      const [checking, setChecking] = React.useState('');
      const sys = team.system;
      if (!sys || !sys.plan && !builtins.includes(team.leader) && !sys.dispatches?.length) return null;
      const ready = team.task?.status === 'confirmed' && team.execution?.state === 'ready';
      const name = id => nameOf(team,id);
      const send = (op, fields = {}) => run(op, { op, opId:opId(op), expectRev:sys.planRev,
        taskVersion:team.task?.version, leaderRev:team.leaderRev, ...fields });
      const btn = (key, fn, off = false, main = false) => h('button', { type:'button', key, disabled:!!busy || off,
        className:main ? 'dpt-btn dpt-btn-primary' : 'dpt-btn', onClick:fn }, t('gs_' + key));
      const pending = sys.status === 'pending';
      const asks = team.requests.filter(r => r.proposedTo && r.status === 'open');
      const uncertain = sys.dispatches.filter(d => ['uncertain','failed'].includes(d.stage));
      return h('section', { className:'dpt-gs', 'aria-label':'Group System' },
        h('div', { className:'dpt-gs-head' },
          h('strong', null, 'Group System'), badge(t,sys.status),
          sys.plan ? h('span', { className:'dpt-team-muted' }, 'v', sys.planRev, ' · ', t('gs_remaining'), ' ', sys.usage.total, '/', sys.plan.maxStarts) : null),
        sys.plan ? h(Plan, { team,plan:sys.plan,entries:sys.entries,t }) : h('span',{ className:'dpt-team-muted' }, t('gs_guide')),
        sys.load?.length ? h('details',null,h('summary',null,t('gs_policy')),
          ...sys.load.map(row => {
            const member=team.roster?.find(m=>m.id === row.member);
            return h('div',{className:'dpt-gs-meta',key:row.member},
              h('strong',null,name(row.member)),
              h('span',null,t(member?.quota ? 'teamCap_' + member.quota.level : 'teamCapUnknown')),
              h('span',null,t('gs_remaining'),' ',row.starts),
              h('span',{'data-tone':row.overBudget ? 'warn' : ''},t('gs_planned'),' ',row.maximum),
              h('span',null,t('gs_review'),' ≤ ',row.reviews),
              row.backups.length ? h('span',null,t('gs_fallbackReviewer'),' ',row.backups.join(', ')) : null,
              row.reserved.length ? h('span',null,t('gs_low'),' ',row.reserved.join(', ')) : null,
              row.overBudget ? h('span',{'data-tone':'warn'},t('gs_overBudget')) : null);
          })) : null,
        pending ? h('p',null,t(sys.durable ? 'gs_disclaimer' : 'gs_error')) : null,
        pending ? h(DecisionButtons,{key:decisionId(sessionId,team),sessionId,team,t}) :
          sys.status === 'active' ? h('div', { className:'dpt-team-actions' },btn('revoke', () => send('plan.revoke'))) : null,
        ready && builtins.includes(team.leader) && !pending ?
          h(Builder, { key:sys.planRev + ':' + team.leaderRev + ':' + team.task.version, team, send, busy, t }) : null,
        ...asks.map(r => h('article', { key:r.id, className:'dpt-team-request' },
          h('strong',null,t('gs_ask'),' · ',name(r.from),' → ',r.proposedTo.map(name).join(', ')),h('p',null,r.title), h('p',null,r.body),
          h('div', { className:'dpt-team-actions' }, ...[['allow','accept'],['hold','defer'],['reject','decline']].map(([label,decision]) =>
            btn(label, () => send('request.route', {requestId:r.id,expectRev:r.rev,decision}), decision === 'accept' && !ready))))),
        ...uncertain.map(d => h('article', { key:d.key, className:'dpt-team-waiting' },
          h('strong', null, t('gs_unresolved'),' · ',name(d.target),' · ',d.itemId), h('p', null,t('gs_blockedHint')),
          h('div', { className:'dpt-team-actions' }, ...[['notSent','not_sent'],['handled','handled']].map(([label,result]) => {
            const action = d.attemptId + result;
            return btn(label, () => setChecking(action));
          }), checking.startsWith(d.attemptId) ? btn('confirm', async () => {
            if (await send('dispatch.resolve',{key:d.key,attemptId:d.attemptId,result:checking.slice(d.attemptId.length)})) setChecking('');
          },false,true) : null))),
        ...(sys.decisions ?? []).map(d => h('div', { key:d.id, className:'dpt-team-actions' },
          badge(t,d.reason),name(d.target),' · ',d.itemId,btn('done', () => send('decision.close',{id:d.id,reason:'User reviewed'})))),
        sys.personal.length || sys.waits.length ? h('details',null,
          h('summary',null,t('gs_personal'),' · ', sys.personal.filter(r => r.current && r.active).length),
          ...sys.waits.filter(w => w.waiting).map(w => h('div', {key:w.id},name(w.id),' · ',t('gs_wait'))),
          ...sys.personal.filter(r => r.current && r.active).map(r => h('div',{key:r.id,className:'dpt-team-actions'},
            name(r.target), expression(r.when,t),' → ', r.text || r.itemId,
            r.delivered ? badge(t,'done') : r.due ? badge(t,'ready') : null,
            h('span',{className:'dpt-team-muted'},name(r.by), ' · v',r.rev,r.note ? ' · ' + r.note : ''),btn('disable', () =>
              send('personal.cancel',{id:r.id,expectRev:r.rev,reason:'User cancelled'}))))) : null,
        sys.dispatches.length ? h('details',null,h('summary',null,t('gs_log')),
          ...sys.dispatches.map(d => h('div',{ key:d.attemptId,className:'dpt-gs-meta' },
            h('time',null,new Date(d.at).toLocaleTimeString()),name(d.target),' · ',d.itemId,marker(t,d.op),
            badge(t,d.stage), h('span', {className:'dpt-team-muted'}, [d.proof.delivery,...d.proof.dependencies.map(x => x[1]),...d.sources].filter(Boolean).join(' · '))))) : null,
        error ? h('div',{role:'alert',className:'dpt-dg-error'},error) : null);
    }
    return { SystemPanel, ApprovalTray, DecisionButtons };
  }
  // Deep Group "Team progress" view: who is doing what, who is blocked by what, who waits for the
  // user, and which deliveries can be accepted. Data comes from the group snapshot (`state.team`, the
  // user's own view, pushed over the existing stream); every change goes through one server route,
  // where the browser always acts as the user. A button is disabled while its request is in flight,
  // so one click is one request.


  function createTeamView({ React, h, tf, useGroupState, MEMBER_NAME, drafts = createCardDrafts({ React }), acceptTeam }) {
    const API_TEAM = '/deep-ptc/group/team';
    const FILTERS = ['all', 'mine', 'blocked', 'review'];
    const PHASE_TONE = { blocked: 'warn', changes_requested: 'warn', delivered: 'accent', accepted: 'ok', accepted_merged: 'ok', closed: 'muted', unclaimed: 'muted' };

    async function postTeam(sessionId, body) {
      const response = await fetch(API_TEAM, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, sessionId }) });
      const data = await response.json().catch(() => ({ ok: false, error: { message: `HTTP ${response.status}` } }));
      if (data.view) acceptTeam?.(sessionId,data.view);
      if (!response.ok || data.ok === false) {
        const error = new Error(data.error?.message ?? String(data.error ?? `HTTP ${response.status}`));
        error.code = data.error?.code;
        throw error;
      }
      return data;
    }

    const opId = prefix => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

    function ago(at, t) {
      if (!at) return t('teamNever');
      const s = Math.max(0, Math.round((Date.now() - at) / 1000));
      if (s < 60) return t('teamJustNow');
      if (s < 3600) return tf(t, 'teamMinutesAgo', { n: Math.round(s / 60) });
      if (s < 86400) return tf(t, 'teamHoursAgo', { n: Math.round(s / 3600) });
      return new Date(at).toLocaleString();
    }

    const nameOf = (team, id) => team?.members?.find(m => m.id === id)?.label || MEMBER_NAME[id] || id;
    const { SystemPanel, ApprovalTray, DecisionButtons } = createSystemPanel({ React, h, tf, useRunner, opId, nameOf, drafts });

    function involvesUser(team, item) {
      // The user opens most items, so authorship alone does not make an item the user's business.
      if (item.owner === 'user' || item.reviewers?.includes('user')) return true;
      if ((item.blockers ?? []).some(b => !b.resolvedAt && b.on === 'user')) return true;
      return (team.requests ?? []).some(r => r.itemId === item.id && r.status === 'open' && (r.to?.includes('user') || r.needsUser));
    }

    function filterItems(team, filter) {
      const items = (team.items ?? []).filter(i => filter === 'all' || !i.closedAt);
      if (filter === 'mine') return items.filter(i => involvesUser(team, i));
      if (filter === 'blocked') return items.filter(i => i.blockedOn?.length || i.phase === 'blocked');
      if (filter === 'review') return items.filter(i => i.phase === 'delivered');
      return items;
    }

    // One action at a time per control: `run(key, fn)` ignores clicks while `busy === key`.
    function useRunner(sessionId) {
      const [busy, setBusy] = React.useState('');
      const [error, setError] = React.useState('');
      const lock = React.useRef(false);
      const run = async (key, body) => {
        if (lock.current) return undefined;
        lock.current = true;
        setBusy(key);
        setError('');
        try { return await postTeam(sessionId, body); } catch (e) { setError(e.message); return undefined; } finally { lock.current = false; setBusy(''); }
      };
      return { busy, error, run, setError };
    }

    function Stat({ label, value, tone }) {
      return h('div', { className: 'dpt-team-stat', 'data-tone': tone || undefined },
        h('span', { className: 'dpt-team-stat-value' }, String(value)),
        h('span', { className: 'dpt-team-stat-label' }, label));
    }

    function Capacity({ team, row, t, run, busy, now }) {
      const [amount, setAmount] = React.useState('');
      const [unit, setUnit] = React.useState(row.id === 'dsh' ? 'CNY' : 'percent');
      const q = row.quota?.until > now ? row.quota : null;
      const stop = row.quota?.restricted;
      const profile = team.ratings?.[row.id];
      const name = nameOf(team, row.id);
      const change = value => run('quota.set', { op: 'quota.set', member: row.id, value, unit });
      return h('div', { className: 'dpt-capacity' },
        h('div', null, h('b', null, name), ' · ', t(row.awake ? 'teamAwake' : 'teamAsleep'),
          h('div', { className: 'dpt-team-muted' }, profile?.score ? '★ ' + profile.score : t('teamUnrated'), ' · ', t('teamCost_' + (profile?.cost || 'unknown')))),
        h('div', null, stop ? h('span', { 'data-tone':'warn' }, t('gs_freeze'),
          row.quota.retryAt > now ? ' ' + t('gs_at') + ' ' + new Date(row.quota.retryAt).toLocaleString() : null) :
          q ? (q.unit === 'CNY' ? '¥' + q.value.toFixed(2) : q.value + '%') + ' · ' + t('teamCap_' + q.level) : t('teamCapUnknown'),
          ...(q?.windows ?? []).filter(w => w.window).map(w => h('div', {key:w.window, className:'dpt-team-muted'},
            w.window,' · ', w.value, '%', w.resetAt ? ' · ' + t('gs_at') + ' ' + new Date(w.resetAt).toLocaleString() : '')),
          q ? h('div', { className: 'dpt-team-muted' }, t('teamCapSource') + ' ' + (q.source === 'user' ? t('teamCapManual') : q.source) + ' · ' + new Date(q.at).toLocaleTimeString()) : null),
        h('form', { onSubmit: async event => {
          event.preventDefault();
          if (amount && await change(Number(amount))) setAmount('');
        } }, h('input', { type: 'number', min: 0, max: unit === 'percent' ? 100 : undefined, step: 'any', value: amount, placeholder: t('teamQuotaInput'),
          'aria-label': name + ' ' + t('teamQuotaInput'), onChange: e => setAmount(e.target.value) }),
        row.id === 'dsh' ? h('select', { value: unit, 'aria-label': 'DSH · ¥ / %', onChange: e => setUnit(e.target.value) },
          h('option', { value: 'CNY' }, '¥'), h('option', { value: 'percent' }, '%')) : '%',
        h('button', { disabled: !!busy || !amount }, t('teamQuotaUpdate')),
        q ? h('button', { type: 'button', disabled: !!busy, onClick: () => change(null) }, t('teamQuotaClear')) : null));
    }

    function Leadership({ team, member, sessionId, t }) {
      const { busy, error, run, setError } = useRunner(sessionId);
      const briefKey = drafts.key(sessionId, 'team-brief', team?.leaderRev, team?.task?.version);
      const [title, setTitle] = drafts.useField(briefKey, 'title', '');
      const [body, setBody] = drafts.useField(briefKey, 'body', '');
      const [audience, setAudience] = drafts.useField(briefKey, 'audience', '');
      const [briefItem, setBriefItem] = drafts.useField(briefKey, 'item', '');
      const [sign, setSign] = drafts.useField(briefKey, 'sign', false);
      const [now, setNow] = React.useState(Date.now);
      const cards = (team?.briefs ?? []).filter(b => b.expiresAt > now && (!member || !b.recipients || b.recipients.includes(member)));
      const expiry = Math.min(...cards.map(b => b.expiresAt), ...(team?.roster ?? []).map(m => m.quota?.until).filter(at => at > now));
      React.useEffect(() => {
        if (!Number.isFinite(expiry)) return;
        const timer = setTimeout(() => setNow(Date.now()), Math.max(1, expiry - Date.now()));
        return () => clearTimeout(timer);
      }, [expiry]);
      if (!team) return null;
      const leader = team.leader || '';
      const send = (op, fields) => run(op, { op, opId: opId(op), leaderRev: team.leaderRev ?? 0, ...fields });
      const choose = id => send('leader.set', { leader: id });
      const ready = team.task?.status === 'confirmed' && team.execution?.state === 'ready';
      const choices = [...new Set(['', 'user', leader, ...(team.roster?.filter(m => m.eligible).map(m => m.id) ?? ['dsh'])])];
      return h('section', { className: 'dpt-lead', 'aria-label': t('teamLead') },
        h('div', { className: 'dpt-lead-row' },
          member ? (leader === member ? h('strong', null, t('teamLead') + ' · ' + nameOf(team, member)) :
            h('button', { type: 'button', disabled: !!busy, title: t('teamLeadHint'), onClick: () => choose(member) }, t('teamLeadThis'))) :
            h('label', null, t('teamLead'), ' ', h('select', { value: leader, disabled: !!busy, onChange: e => choose(e.target.value) },
              ...choices.map(id => h('option', { key: id, value: id }, !id ? t('teamPeer') : id === 'user' ? t('teamSelf') : nameOf(team,id))))),
          h('span', { className: 'dpt-team-muted' }, member ? (ready ? '✓ v' + team.task.version : t('teamPlanning')) : t('teamLeadHint'))),
        !member || leader === member ? h('p', { className: 'dpt-team-muted' }, t('teamTaskGuide')) : null,
        ...(team.help ?? []).filter(h => h.status === 'pending' && !member).map(request =>
          h('article', { key: request.id, className: 'dpt-team-waiting' },
            h('strong', null, t('teamHelp'), ' · ', nameOf(team,request.from), ' → ', nameOf(team,request.to)),
            h('p', null, request.title), h('p', null, request.body),
            h(DecisionButtons,{team,sessionId,help:request,t}))),
        !member && team.roster ? h('details', { className: 'dpt-capacities' },
          h('summary', null, t('teamCapacity'), ' · ', team.roster.filter(m => m.awake).map(m => nameOf(team,m.id)).join(', ')),
          h('p', { className: 'dpt-team-muted' }, t('teamCapHint')),
          ...team.roster.map(row => h(Capacity, { key: row.id, team, row, t, run, busy, now })),
          h('button', { type: 'button', disabled: !!busy, onClick: async () => {
            const result = await run('quota.refresh', { op: 'quota.refresh', member: 'dsh' });
            if (result && !result.result?.available) setError(t('teamQuotaUnavailable'));
          } }, t('teamRefreshDS'))) : null,
        error ? h('p', { role: 'alert' }, error) : null,
        cards.length || (!member && leader === 'user' && ready) ? h('div', { className: 'dpt-lead-briefs' },
          h('strong', null, t('teamBriefs')),
          ...cards.map(b => h('article', { key: b.id },
            h('b', null, b.title), h('small', null, ' · ' + nameOf(team, b.source.id) + ' · ' + t('teamBriefExpiry') + ' ' + new Date(b.expiresAt).toLocaleString()),
            h('p', null, b.body),
            b.recipients ? h('div',{className:'dpt-team-muted'},[b.id,'v' + b.rev,b.item,
              b.purpose && t('gs_' + b.purpose), t('gs_' + b.delivery),
              b.recipients.map(id => nameOf(team,id) + (b.receipts?.[id] ? ' ✓' : '')).join(', '),
              b.receipt === 'each' ? t('gs_signed') + ' ' + Object.keys(b.receipts ?? {}).length + '/' + b.recipients.length : ''].filter(Boolean).join(' · ')) : null,
            h('button', { disabled: !!busy, onClick: () => send('brief.withdraw', { id: b.id, expectRev: b.rev }) }, t('teamWithdraw')))),
          !member && leader === 'user' && ready ? h('form', { onSubmit: async event => {
            event.preventDefault();
            if (await send('brief.publish', { title, body, taskVersion: team.task.version,
              ...(audience ? { recipients:[audience] } : {}), ...(briefItem ? {item:briefItem, delivery:'withWork'} : {}),
              receipt:sign ? 'each' : 'none' })) drafts.clear(briefKey);
          } }, h('input', { value: title, required: true, maxLength: 100, placeholder: t('teamBriefTitle'), onChange: e => setTitle(e.target.value) }),
          h('textarea', { value: body, required: true, maxLength: 2400, placeholder: t('teamBriefBody'), onChange: e => setBody(e.target.value) }),
          h('label',null,t('gs_member'),' ', h('select',{value:audience,onChange:e=>setAudience(e.target.value)},
            h('option',{value:''},t('gs_everyone')),...(team.roster ?? []).filter(r => !r.id.startsWith('x-')).map(r =>
              h('option',{key:r.id,value:r.id},nameOf(team,r.id))))),
          h('label',null,t('gs_only'),' ',h('select',{value:briefItem,onChange:e=>setBriefItem(e.target.value)},
            h('option',{value:''},t('gs_board')),...(team.items ?? []).filter(i => !i.closedAt && i.taskVersion === team.task.version)
              .map(i => h('option',{key:i.id,value:i.id},i.id + ' ' + i.title)))),
          h('label',null,h('input',{type:'checkbox',checked:sign,onChange:e=>setSign(e.target.checked)}), t('gs_needsAck')),
          h('button', { disabled: !!busy }, t('teamBriefPost'))) : null) : null);
    }

    function Delivery({ delivery, t }) {
      if (!delivery) return null;
      const git = delivery.git;
      const facts = [];
      facts.push(`v${delivery.version ?? 1}`);
      facts.push(t(`teamDelivery_${delivery.status}`) || delivery.status);
      if (git?.commit) facts.push(`@${git.commit.slice(0, 10)}`);
      if (git?.branch) facts.push(git.branch);
      if (Array.isArray(git?.files)) facts.push(tf(t, 'teamFiles', { n: git.files.length }));
      const tests = Array.isArray(delivery.tests) ? delivery.tests : [];
      return h('div', { className: 'dpt-team-delivery' },
        h('span', null, facts.join(' · ')),
        delivery.summary ? h('span', null, delivery.summary) : null,
        git?.dirtyCount > 0 ? h('span', { 'data-tone': 'warn' }, tf(t, 'teamDirty', { n: git.dirtyCount })) : null,
        git?.objects === 'missing' ? h('span', { 'data-tone': 'warn' }, t('teamObjectsMissing')) : null,
        git && git.baseOk === false ? h('span', { 'data-tone': 'warn' }, t('teamBaseMismatch')) : null,
        tests.length ? h('span', { className: 'dpt-team-muted' }, tf(t, 'teamTests', { text: tests.map(x => `${x.name} ${t(`teamTest_${x.result}`) || x.result}`).join('；') })) : null);
    }

    function GitSetup({ team, sessionId, t }) {
      const { busy, error, run } = useRunner(sessionId);
      const [repo, setRepo] = React.useState('');
      const [path, setPath] = React.useState('');
      const [member, setMember] = React.useState('codex');
      const [receipt, setReceipt] = React.useState('');
      const repos = team.repos ?? [];
      const members = team.members ?? [];
      const ids = [...new Set([...Object.keys(groupCliNames()), ...members.filter(m => m.paired && !m.revoked).map(m => m.id)])];
      const lease = members.find(m => m.id === member)?.lease;
      const send = async op => {
        setReceipt('');
        const adding = op === 'repo.add';
        const result = await run(op, { op, opId: opId('git'), ...(adding ? { path: repo.trim() } :
          { member, ...(op === 'lease.set' ? { path: path.trim() } : {}) }) });
        if (!result) return;
        if (adding) setRepo(''); else setPath('');
        setReceipt(t(adding ? 'teamRepoAdded' : op === 'lease.set' ? 'teamBound' : 'teamUnbound'));
      };
      const field = (label, value, update) => h('input', {
        className: 'dpt-team-input dpt-team-grow', 'aria-label': t(label), placeholder: t(label),
        value, disabled: !!busy, onChange: e => update(e.target.value),
      });
      const button = (op, label, off) => h('button', { type: 'button', className: 'dpt-btn',
        'data-dpt-git': op, disabled: !!busy || off, onClick: () => { void send(op); } },
        t(busy === op ? 'teamWorking' : label));
      return h('details', { className: 'dpt-team-git' },
        h('summary', null, t('teamGitSetup')),
        h('p', { className: 'dpt-team-muted' }, t('teamGitHelp')),
        repos.length > 0 ? h('ul', null, repos.map(r => h('li', { key: r.id }, r.label, ' · ', r.path ?? r.id))) : null,
        h('div', { className: 'dpt-team-actions' }, field('teamRepoPath', repo, setRepo),
          button('repo.add', 'teamRepoAdd', !repo.trim())),
        repos.length > 0 ? h(React.Fragment, null,
          h('p', { className: 'dpt-team-muted' }, t('teamLeaseHelp')),
          h('div', { className: 'dpt-team-actions' },
            h('select', { className: 'dpt-team-input', 'aria-label': t('teamGitMember'),
              disabled: !!busy, value: member, onChange: e => { setMember(e.target.value); setPath(''); setReceipt(''); } },
            ids.map(id => h('option', { key: id, value: id }, nameOf(team, id)))),
            field('teamTreePath', path, setPath), button('lease.set', 'teamBind', !path.trim() || !ids.includes(member))),
          lease ? h('div', { className: 'dpt-team-actions' },
            h('code', null, lease.path ?? lease.label, ' · ', lease.branch || lease.head?.slice(0, 10)),
            button('lease.clear', 'teamUnbind', false)) : null) : null,
        error ? h('div', { role: 'alert', className: 'dpt-dg-error' }, error) : null,
        receipt ? h('div', { role: 'status' }, receipt) : null);
    }

    function GitChecks({ item, delivery, sessionId, t }) {
      const { busy, error, run } = useRunner(sessionId);
      const [target, setTarget] = React.useState('');
      const probe = (op, label) => h('button', { type: 'button', className: 'dpt-btn', 'data-dpt-git': op,
        disabled: !!busy || !target.trim(), onClick: () => { void run(op, { op, itemId: item.id,
          expectRev: item.rev, deliveryId: delivery.id, target: target.trim(), opId: opId('verify') }); } },
      t(busy === op ? 'teamWorking' : label));
      const trial = item.trial?.deliveryId === delivery.id ? item.trial : undefined;
      const merge = item.merge?.deliveryId === delivery.id ? item.merge : undefined;
      const ref = row => [row.target, row.targetCommit?.slice(0, 10)].filter(Boolean).join(' @');
      return h('div', { className: 'dpt-team-git' },
        h('strong', null, t('teamGitChecks')),
        h('code', null, delivery.git.commit),
        h('p', { className: 'dpt-team-muted' }, t('teamGitReadOnly')),
        h('div', { className: 'dpt-team-actions' },
          h('input', { className: 'dpt-team-input dpt-team-grow', 'aria-label': t('teamTarget'),
            placeholder: t('teamTarget'), disabled: !!busy, value: target, onChange: e => setTarget(e.target.value) }),
          probe('trial.record', 'teamTrial'), probe('merge.record', 'teamCheckMerge')),
        error ? h('div', { role: 'alert', className: 'dpt-dg-error' }, error) : null,
        trial ? h('div', { role: 'status' }, ref(trial), ' · ', t('teamTrial_' + trial.outcome),
          trial.detail ? h('div', null, trial.detail) : null,
          ['conflicts','overlap','binary','renames','deletes'].map(key => trial[key]?.length
            ? h('div', { key }, t('teamPaths_' + key), ' · ', trial[key].join(', ')) : null)) : null,
        merge ? h('div', { role: 'status' }, ref(merge), ' · ', t('teamMerge_' + merge.state),
          merge.detail ? h('div', null, merge.detail) : null) : null,
        delivery.git.files?.length ? h('details', null, h('summary', null, t('teamChangedFiles')),
          h('ul', null, delivery.git.files.map((f, i) => h('li', { key: i }, f.status, ' ',
            f.from ? f.from + ' → ' : '', f.path)))) : null);
    }

    function ItemRow({ team, item, sessionId, open, onToggle, t }) {
      const { busy, error, run } = useRunner(sessionId);
      const latest = item.latest;
      const delivery = item.deliveries?.at(-1);
      const reviewKey = drafts.key(sessionId, 'team-review', item.id, delivery?.id);
      const [note, setNote] = drafts.useField(reviewKey, 'note', '');
      const outdated = team.task?.status === 'confirmed' && (item.staleInputs || !!item.taskVersion && team.task.version !== item.taskVersion);
      const canReview = delivery?.status === 'submitted' && !outdated;
      const events = (team.events ?? []).filter(e => e.itemId === item.id).slice(-20);
      const requests = (team.requests ?? []).filter(r => r.itemId === item.id);
      const review = async verdict => {
        if (await run(`review-${verdict}`, { op: 'review', itemId: item.id, expectRev: item.rev, deliveryId: delivery.id, commit: delivery.git?.commit, verdict, text: note, opId: opId('rv') })) drafts.clear(reviewKey);
      };
      const phaseLabel = outdated ? t('gs_stale') : t(`teamPhase_${item.phase}`) || item.phase;
      return h('li', { className: 'dpt-team-item', 'data-phase': item.phase, 'data-open': open ? '' : undefined },
        h('button', { type: 'button', className: 'dpt-team-item-head', 'aria-expanded': open, onClick: onToggle },
          h('span', { className: 'dpt-team-id' }, item.id),
          h('span', { className: 'dpt-team-title', title: item.title }, item.title),
          h('span', { className: 'dpt-team-phase', 'data-tone': PHASE_TONE[item.phase] || undefined }, phaseLabel)),
        h('div', { className: 'dpt-team-item-meta' },
          h('span', null, tf(t, 'teamOwner', { name: nameOf(team, item.owner) })),
          item.reviewers?.length ? h('span', null, tf(t, 'teamReviewers', { names: item.reviewers.map(r => nameOf(team, r)).join('、') })) : null,
          h('span', { className: 'dpt-team-muted' }, tf(t, 'teamUpdated', { when: ago(item.updatedAt, t) }))),
        ...(item.children ?? []).map(c => h('div', { key: c.id, className: 'dpt-team-muted' },
          nameOf(team, c.parent), ' › ', c.id, ' · ', c.title, ' · ', c.finishedAt ? '✓ ' + c.summary : '…')),
        outdated ? h('button', { disabled: !!busy, onClick: () => run('rebind', { op: 'item.update', itemId: item.id,
          expectRev: item.rev, taskVersion: team.task.version, rebind:true, opId: opId('rebind') }) }, t('teamRebind')) : null,
        latest ? h('div', { className: 'dpt-team-latest' },
          latest.done ? h('div', null, h('b', null, t('teamDone')), ' ', latest.done) : null,
          latest.next ? h('div', null, h('b', null, t('teamNext')), ' ', latest.next) : null,
          latest.needs?.length ? h('div', null, h('b', null, t('teamNeeds')), ' ', latest.needs.map(n => `${nameOf(team, n.who)}：${n.what}`).join('；')) : null,
          !latest.done && !latest.next && latest.text ? h('div', null, latest.text) : null)
          : h('div', { className: 'dpt-team-muted' }, t('teamNoProgress')),
        item.dependsOn?.length ? h('div', { className: 'dpt-team-muted' }, tf(t, 'teamDependsOn', { ids: item.dependsOn.join(', ') })) : null,
        item.blockedOn?.length ? h('div', { 'data-tone': 'warn' }, tf(t, 'teamBlockedOn', { what: (item.blockers ?? []).filter(b => !b.resolvedAt).map(b => `${nameOf(team, b.on)}：${b.what}`).join('；') })) : null,
        h(Delivery, { delivery, t }),
        item.merge?.state && item.merge.deliveryId === delivery?.id ? h('div', { className: 'dpt-team-muted' }, t(`teamMerge_${item.merge.state}`) || item.merge.state) : null,
        open ? h('div', { className: 'dpt-team-detail' },
          delivery?.git ? h(GitChecks, { key: sessionId + ':' + delivery.id, item, delivery, sessionId, t }) : null,
          canReview ? h('div', { className: 'dpt-team-actions' },
            h('input', { className: 'dpt-team-input', value: note, placeholder: t('teamReviewNote'), onChange: e => setNote(e.target.value) }),
            h('button', { type: 'button', className: 'dpt-btn dpt-btn-primary', disabled: Boolean(busy), onClick: () => { void review('pass'); } }, busy === 'review-pass' ? t('teamWorking') : t('teamAccept')),
            h('button', { type: 'button', className: 'dpt-btn', disabled: Boolean(busy) || !note.trim(), onClick: () => { void review('changes'); } }, t('teamRequestChanges'))) : null,
          requests.length ? h('ul', { className: 'dpt-team-requests' }, requests.map(r => h(RequestRow, { key: r.id, team, request: r, sessionId, t }))) : null,
          h('ol', { className: 'dpt-team-timeline' }, events.length ? events.map(e => h('li', { key: e.seq },
            h('span', { className: 'dpt-team-muted' }, `#${e.seq} ${ago(e.at, t)}`), ' ',
            h('b', null, nameOf(team, e.actor)), ' ', e.text || e.op)) : h('li', { className: 'dpt-team-muted' }, t('teamNoEvents'))),
          error ? h('div', { className: 'dpt-dg-error', role: 'alert' }, error) : null) : null);
    }

    function RequestRow({ team, request, sessionId, t }) {
      const { busy, error, run } = useRunner(sessionId);
      const replyKey = drafts.key(sessionId, 'team-request', request.id, request.version);
      const [text, setText] = drafts.useField(replyKey, 'text', '');
      const mine = request.recipients?.user && request.status === 'open' && !['done'].includes(request.recipients.user.state);
      const answer = async state => {
        if (await run(state, { op: 'respond', requestId: request.id, state, text, version: request.version, opId: opId('rs') })) drafts.clear(replyKey);
      };
      const receipts = Object.entries(request.recipients ?? {}).map(([who, r]) => `${nameOf(team, who)}：${t(`teamReceipt_${r.state}`) || r.state}`).join(' · ');
      return h('li', { className: 'dpt-team-request', 'data-mine': mine ? '' : undefined },
        h('div', null, h('b', null, `${request.id} `), `${t(`teamKind_${request.kind}`) || request.kind} · ${nameOf(team, request.from)} → `, request.to?.map(x => nameOf(team, x)).join('、'), request.version ? ` · v${request.version}` : ''),
        h('div', null, request.title),
        request.body ? h('div', { className: 'dpt-team-muted' }, request.body) : null,
        h('div', { className: 'dpt-team-muted' }, receipts),
        (request.replies ?? []).slice(-3).map((reply, i) => h('div', { key: i, className: 'dpt-team-reply' }, `${nameOf(team, reply.by)}：${reply.text || t(`teamReceipt_${reply.state}`)}`)),
        mine ? h('div', { className: 'dpt-team-actions' },
          h('input', { className: 'dpt-team-input', value: text, placeholder: t('teamReplyPlaceholder'), onChange: e => setText(e.target.value) }),
          h('button', { type: 'button', className: 'dpt-btn dpt-btn-primary', disabled: Boolean(busy), onClick: () => { void answer('done'); } }, t('teamRespondDone')),
          h('button', { type: 'button', className: 'dpt-btn', disabled: Boolean(busy), onClick: () => { void answer('acknowledged'); } }, t('teamRespondAck')),
          h('button', { type: 'button', className: 'dpt-btn', disabled: Boolean(busy) || !text.trim(), onClick: () => { void answer('changes_requested'); } }, t('teamRespondChanges'))) : null,
        error ? h('div', { className: 'dpt-dg-error', role: 'alert' }, error) : null);
    }

    function Members({ team, sessionId, t }) {
      const { busy, error, run } = useRunner(sessionId);
      const [form, setForm] = React.useState({ id: 'x-', label: '' });
      const [paired, setPaired] = React.useState(null);
      const pair = async () => {
        const res = await run('pair', { op: 'pair', id: form.id.trim(), label: form.label.trim() || form.id.trim() });
        if (res?.result) { setPaired(res.result); setForm({ id: 'x-', label: '' }); }
      };
      const shown = (team.members ?? []).filter(m => m.id !== 'user');
      return h('section', { className: 'dpt-team-members' },
        h('h3', null, t('teamMembers')),
        h('ul', null, shown.map(m => h('li', { key: m.id, 'data-online': m.online ? '' : undefined, 'data-revoked': m.revoked ? '' : undefined },
          h('span', { className: 'dpt-team-dot', 'aria-hidden': 'true' }),
          h('span', { className: 'dpt-team-member-name' }, m.label || nameOf(team, m.id)),
          h('span', { className: 'dpt-team-muted' }, m.revoked ? t('teamRevoked') : m.online ? t('teamOnline') : tf(t, 'teamOffline', { when: ago(m.lastSeenAt || m.lastOpAt, t) })),
          m.lease ? h('span', { className: 'dpt-team-muted', title: m.lease.path || '' }, `${m.lease.label} · ${m.lease.branch || 'detached'}`) : null,
          m.paired && !m.revoked ? h('button', { type: 'button', className: 'dpt-btn', disabled: Boolean(busy), onClick: () => { void run(`revoke-${m.id}`, { op: 'member.revoke', id: m.id, opId: opId('mr') }); } }, t('teamRevoke')) : null))),
        h('div', { className: 'dpt-team-actions' },
          h('input', { className: 'dpt-team-input', value: form.id, 'aria-label': t('teamPairId'), placeholder: 'x-name', onChange: e => setForm({ ...form, id: e.target.value }) }),
          h('input', { className: 'dpt-team-input', value: form.label, 'aria-label': t('teamPairLabel'), placeholder: t('teamPairLabel'), onChange: e => setForm({ ...form, label: e.target.value }) }),
          h('button', { type: 'button', className: 'dpt-btn', disabled: Boolean(busy) || !/^x-[a-z0-9][a-z0-9-]{1,30}$/u.test(form.id.trim()), onClick: () => { void pair(); } }, busy === 'pair' ? t('teamWorking') : t('teamPair'))),
        paired ? h('div', { className: 'dpt-team-paired', role: 'status' },
          tf(t, 'teamPairedHint', { id: paired.memberId }),
          h('code', null, paired.pairingFile)) : null,
        error ? h('div', { className: 'dpt-dg-error', role: 'alert' }, error) : null);
    }

    function NewItem({ team, sessionId, t }) {
      const { busy, error, run } = useRunner(sessionId);
      const owners = team.roster ? ['user', ...team.roster.filter(m => m.eligible).map(m => m.id)]
        : (team.members ?? []).filter(m => !m.revoked).map(m => m.id);
      const [title, setTitle] = React.useState('');
      const [owner, setOwner] = React.useState('dsh');
      const [reviewer, setReviewer] = React.useState('');
      const create = async () => {
        const res = await run('create', { op: 'item.create', title: title.trim(), owner, reviewers: reviewer ? [reviewer] : [], opId: opId('ic') });
        if (res) setTitle('');
      };
      return h('div', { className: 'dpt-team-actions dpt-team-new' },
        h('input', { className: 'dpt-team-input dpt-team-grow', value: title, placeholder: t('teamNewItem'), onChange: e => setTitle(e.target.value) }),
        h('select', { className: 'dpt-team-input', value: owner, 'aria-label': t('teamOwnerPick'), onChange: e => setOwner(e.target.value) }, owners.map(id => h('option', { key: id, value: id }, nameOf(team, id)))),
        h('select', { className: 'dpt-team-input', value: reviewer, 'aria-label': t('teamReviewerPick'), onChange: e => setReviewer(e.target.value) },
          h('option', { value: '' }, t('teamNoReviewer')), owners.filter(id => id !== owner).map(id => h('option', { key: id, value: id }, nameOf(team, id)))),
        h('button', { type: 'button', className: 'dpt-btn dpt-btn-primary', disabled: Boolean(busy) || !title.trim(), onClick: () => { void create(); } }, busy ? t('teamWorking') : t('teamCreate')),
        error ? h('div', { className: 'dpt-dg-error', role: 'alert' }, error) : null);
    }

    function TeamProgressView({ sessionId, useProjection, t }) {
      const { state } = useGroupState(sessionId, useProjection);
      let fallback;
      try { fallback = typeof useProjection === 'function' ? useProjection('deepPtcTeam') : undefined; } catch { fallback = undefined; }
      const candidate = state?.team ?? (fallback && typeof fallback === 'object' ? fallback : null);
      const team = candidate?.sessionId && candidate.sessionId !== sessionId ? null : candidate;
      const [filter, setFilter] = React.useState('all');
      const [open, setOpen] = React.useState(() => new Set());
      if (!team) return h('div', { className: 'dpt-team dpt-team-empty' }, t('teamLoading'));
      const items = filterItems(team, filter);
      const counts = team.counts ?? {};
      const exec = team.execution?.state;
      const version = Number.isSafeInteger(team.task?.version) && team.task.version > 0 ? `v${team.task.version}` : t('teamNoVersion');
      const userRequests = (team.requests ?? []).filter(r => r.status === 'open' && r.recipients?.user && !['done', 'acknowledged'].includes(r.recipients.user.state));
      const toggle = id => setOpen(prev => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
      return h('div', { className: 'dpt-team', 'data-dpt-team': '' },
        h(Leadership, { key: sessionId, team, sessionId, t }),
        h(SystemPanel, { key: 'system-' + sessionId, team, sessionId, t }),
        h('div', { className: 'dpt-team-stats' },
          h(Stat, { label: t('teamStatItems'), value: counts.items ?? 0 }),
          h(Stat, { label: t('teamStatVersion'), value: version }),
          h(Stat, { label: t('teamStatExec'), value: exec === 'paused' ? t('teamPaused') : exec === 'waiting' ? t('teamWaiting') : t('teamRunning'), tone: exec === 'paused' ? 'warn' : '' }),
          h(Stat, { label: t('teamStatBlockers'), value: counts.blockers ?? 0, tone: counts.blockers ? 'warn' : '' }),
          h(Stat, { label: t('teamStatUser'), value: counts.pendingUser ?? 0, tone: counts.pendingUser ? 'accent' : '' }),
          h(Stat, { label: t('teamStatReview'), value: counts.awaitingReview ?? 0, tone: counts.awaitingReview ? 'accent' : '' })),
        exec === 'paused' ? h('div', { className: 'dpt-team-note', role: 'status' }, t('teamPausedNote')) : null,
        userRequests.length ? h('section', { className: 'dpt-team-waiting' },
          h('h3', null, tf(t, 'teamWaitingYou', { count: userRequests.length })),
          h('ul', { className: 'dpt-team-requests' }, userRequests.map(r => h(RequestRow, { key: r.id, team, request: r, sessionId, t })))) : null,
        h('div', { className: 'dpt-team-filters', role: 'tablist' }, FILTERS.map(f => h('button', {
          key: f, type: 'button', role: 'tab', className: 'dpt-team-filter', 'aria-selected': filter === f, onClick: () => setFilter(f),
        }, t(`teamFilter_${f}`)))),
        h(NewItem, { key: 'new-' + sessionId, team, sessionId, t }),
        h(GitSetup, { key: 'git-' + sessionId, team, sessionId, t }),
        items.length
          ? h('ul', { className: 'dpt-team-items' }, items.map(item => h(ItemRow, { key: sessionId + ':' + item.id, team, item, sessionId, open: open.has(item.id), onToggle: () => toggle(item.id), t })))
          : h('div', { className: 'dpt-team-empty' }, t(filter === 'all' ? 'teamEmpty' : 'teamEmptyFilter')),
        h(Members, { key: 'members-' + sessionId, team, sessionId, t }),
        h('div', { className: 'dpt-team-muted dpt-team-foot' }, tf(t, 'teamFoot', { seq: team.seq ?? 0 })));
    }

    return { TeamProgressView, Leadership, ApprovalTray };
  }

  // Deep Group web UI:
  //   - DeepGroupHeaderButton: manage detected CLIs and review cross-agent cards.
  //   - GroupChatView: chat with an awakened CLI, including live replies and inline cards.

  function createGroupUi({ React, h, ReactDOM, tf, projectionValue, useFeatures, openTab, drafts = createCardDrafts({ React }) }) {
    const GROUP_COMMAND = 'deep-ptc-group';
    const cliNames = groupCliNames();
    const CLI_IDS = Object.keys(cliNames);
    const DEFAULT_PERMISSION_ID = { codex: 'auto-review', claude: 'auto', antigravity: 'auto', opencode: 'plan' };

    const MEMBER_TAB_KEY = { codex: 'groupTabCodex', claude: 'groupTabClaude', antigravity: 'groupTabAntigravity', opencode: 'groupTabOpenCode' };
    const MEMBER_NAME = { dsh: 'Evolve PTC (DSH)', ...cliNames, user: 'You', all: 'All' };

    const PERMISSION_LABEL_KEYS = {
      build: 'groupPerm_build',
      'auto-review': 'groupPerm_autoReview',
      auto: 'groupPerm_autoReview',
      'workspace-write': 'groupPerm_workspaceWrite',
      'read-only': 'groupPerm_readOnly',
      'read-only-silent': 'groupPerm_readOnlySilent',
      never: 'groupPerm_never',
      'sandbox-auto': 'groupPerm_sandboxAuto',
      'accept-edits': 'groupPerm_acceptEdits',
      acceptEdits: 'groupPerm_acceptEdits',
      plan: 'groupPerm_plan',
      dontAsk: 'groupPerm_dontAsk',
      'danger-full-access': 'groupPerm_fullAccess',
      bypassPermissions: 'groupPerm_fullAccess',
    };

    const PERMISSION_DESC_KEYS = {
      build: 'groupPermDesc_build',
      'auto-review': 'groupPermDesc_autoReview',
      auto: 'groupPermDesc_autoReview',
      'workspace-write': 'groupPermDesc_workspaceWrite',
      'read-only': 'groupPermDesc_readOnly',
      never: 'groupPermDesc_never',
      'sandbox-auto': 'groupPermDesc_sandboxAuto',
      'accept-edits': 'groupPermDesc_acceptEdits',
      acceptEdits: 'groupPermDesc_acceptEdits',
      plan: 'groupPermDesc_plan',
      dontAsk: 'groupPermDesc_dontAsk',
      'danger-full-access': 'groupPermDesc_fullAccess',
      bypassPermissions: 'groupPermDesc_fullAccess',
    };

    const { STORE, useGroupState, useMemberCatalog, postAction, fetchClis, fetchState } = createGroupStore({
      React, projectionValue, CLI_IDS,
    });
    const { GroupCardItem, memberName } = createGroupCards({
      React, h, tf, MEMBER_NAME, postAction, drafts,
    });
    const { DeepGroupHeaderButton } = createGroupHeader({
      React, h, ReactDOM, tf, projectionValue, useFeatures, openTab, CLI_IDS, MEMBER_NAME, MEMBER_TAB_KEY,
      memberName, GroupCardItem, useGroupState, fetchClis, fetchState, postAction,
    });

    const ShieldIcon = ({ size = 14 }) => h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
      h('path', { d: 'M8 1.6 2.8 3.7v4.1c0 3.3 2.2 5.8 5.2 6.7 3-0.9 5.2-3.4 5.2-6.7V3.7L8 1.6Z', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round' }),
      h('path', { d: 'm5.7 8.1 1.6 1.6 3.1-3.2', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round' }));

    const ModelSparkIcon = ({ size = 14 }) => h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
      h('path', { d: 'M8 1.8 9.6 6.4 14.2 8 9.6 9.6 8 14.2 6.4 9.6 1.8 8 6.4 6.4 8 1.8Z', stroke: 'currentColor', strokeWidth: 1.25, strokeLinejoin: 'round' }));

    const FolderMiniIcon = ({ size = 12 }) => h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
      h('path', { d: 'M2 4.3c0-.7.6-1.3 1.3-1.3h3l1.4 1.5h5c.7 0 1.3.6 1.3 1.3v5.9c0 .7-.6 1.3-1.3 1.3H3.3c-.7 0-1.3-.6-1.3-1.3V4.3Z', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round' }));

    const ChevronDownIcon = ({ size = 12 }) => h('svg', { className: 'dpt-dg-picker-chev', width: size, height: size, viewBox: '0 0 14 14', fill: 'none', 'aria-hidden': 'true' },
      h('path', { d: 'm3.3 5.2 3.7 3.7 3.7-3.7', stroke: 'currentColor', strokeWidth: 1.35, strokeLinecap: 'round', strokeLinejoin: 'round' }));

    function workspaceFolderName(workspacePath) {
      if (typeof workspacePath !== 'string' || !workspacePath.trim()) return '';
      const trimmed = workspacePath.trim().replace(/[\\/]+$/u, '');
      const parts = trimmed.split(/[\\/]/u).filter(Boolean);
      return parts.at(-1) || trimmed;
    }

    function permissionLabelOf(option, t, member) {
      if (!option) return t('groupPerm_autoReview');
      if (member === 'opencode' && option.id === 'plan') return t('groupPerm_openCodePlan');
      const key = PERMISSION_LABEL_KEYS[option.id];
      return key ? t(key) : (option.name || option.id);
    }

    function permissionDescOf(option, t, member) {
      if (!option) return '';
      if (member === 'opencode' && option.id === 'plan') return t('groupPermDesc_openCodePlan');
      const key = PERMISSION_DESC_KEYS[option.id];
      return key ? t(key) : (option.description || '');
    }

    function resolveUiSettings(member, memberState, catalog, t) {
      const models = Array.isArray(catalog?.models) ? catalog.models : [];
      const strict = member === 'opencode';
      const unavailable = strict && (!models.length || !catalog?.permissions?.length || catalog.available === false);
      const defPerm = (typeof catalog?.defaultPermission === 'string' && catalog.defaultPermission)
        ? catalog.defaultPermission
        : (DEFAULT_PERMISSION_ID[member] ?? 'auto');
      const permissions = catalog?.permissionBlocked || unavailable
        ? [{ id: '', name: t('groupPermUnavailable') }]
        : Array.isArray(catalog?.permissions) && catalog.permissions.length
        ? catalog.permissions
        : [{ id: defPerm }];

      // Never silently move a saved OpenCode session to a different provider or from Plan to Build.
      const savedModel = models.find(item => item.id === memberState.model);
      const missingModel = strict && !!memberState.model && !savedModel;
      const modelEntry = missingModel ? undefined : savedModel ?? models.find(item => item.id === catalog?.defaultModel) ?? models[0];
      const model = modelEntry?.id || memberState.model || catalog?.defaultModel || '';
      const efforts = modelEntry?.efforts ?? [];
      const effortEntry = efforts.find(item => item.id === memberState.effort)
        ?? efforts.find(item => item.id === modelEntry?.defaultEffort)
        ?? efforts.find(item => item.id === catalog?.defaultEffort)
        ?? efforts[0];
      const effort = effortEntry?.id || (modelEntry ? '' : memberState.effort || catalog?.defaultEffort || '');
      const savedPermission = permissions.find(item => item.id === memberState.permission);
      const missingPermission = strict && !!memberState.permission && !savedPermission;
      const permissionEntry = missingPermission ? { id: memberState.permission }
        : savedPermission ?? permissions.find(item => item.id === defPerm) ?? permissions[0];
      const permission = permissionEntry.id;

      return {
        unavailable, missingModel, missingPermission,
        models,
        model,
        modelEntry,
        modelLabel: modelEntry?.name || model || '',
        efforts,
        effort,
        effortEntry,
        effortLabel: effortEntry?.name || effort || '',
        permissions,
        defaultPermission: defPerm,
        permission,
        permissionEntry,
        permissionLabel: catalog?.permissionBlocked && !missingPermission ? t('groupPermUnavailable') : permissionLabelOf(permissionEntry, t, member),
      };
    }

    // Dedicated chat view for an awakened CLI.
    function GroupChatView({ member, sessionId, useProjection, t, taskDock }) {
      const { state } = useGroupState(sessionId, useProjection);
      return h(MemberConversation, { key: JSON.stringify([sessionId, member, state.contextEpoch ?? 0, state.members?.[member]?.generation]),
        state, member, sessionId, useProjection, t, taskDock });
    }

    function MemberConversation({ state, member, sessionId, useProjection, t, taskDock }) {
      const thread = [member, state.contextEpoch ?? 0, state.members?.[member]?.generation ?? 0];
      const [draft, setDraft] = drafts.useField(drafts.key(sessionId, 'group-message', ...thread), 'text', '');
      const [sending, setSending] = React.useState(false);
      const [approvedVersion, continueTask] = React.useState(null);
      const [configuring, setConfiguring] = React.useState(false);
      const [partial, setPartial] = React.useState(null);
      const [error, setError] = React.useState('');
      const composeKey = drafts.key(sessionId, 'group-compose', ...thread);
      const posting = drafts.usePending(composeKey);
      const [cardFormOpen, setCardFormOpen] = drafts.useField(composeKey, 'open', false);
      const [cardKind, setCardKind] = drafts.useField(composeKey, 'kind', 'reminder');
      const [cardTo, setCardTo] = drafts.useField(composeKey, 'to', 'dsh');
      const [cardTitle, setCardTitle] = drafts.useField(composeKey, 'title', '');
      const [cardSummary, setCardSummary] = drafts.useField(composeKey, 'summary', '');
      const [openMenu, setOpenMenu] = React.useState(''); // '' | 'perm' | 'model'
      const [menuStyle, setMenuStyle] = React.useState(undefined);
      const listRef = React.useRef(null);
      const permBtnRef = React.useRef(null);
      const modelBtnRef = React.useRef(null);
      const menuRef = React.useRef(null);

      const wsInfo = state.workspaceInfo;
      const localBlocked = wsInfo?.localAvailable === false;
      const isPaused = state.execution?.state === 'paused' || state.execution?.state === 'unavailable';
      const memberState = state.members?.[member] ?? { id: member, awake: false, status: 'sleeping' };
      const { catalog, loadingCatalog, reloadCatalog } = useMemberCatalog(sessionId, member, state.workspace, wsInfo, memberState.model);
      const pending = partial && partial.catalog === catalog && partial.model === memberState.model && partial.permission === memberState.permission
        ? partial.patch : null;
      const uiSettings = resolveUiSettings(member, pending ? { ...memberState, ...pending } : memberState, catalog, t);
      const settingsDisabled = configuring || loadingCatalog || uiSettings.unavailable || catalog?.permissionBlocked === true;
      const missing = [uiSettings.missingModel && uiSettings.model, uiSettings.missingPermission && uiSettings.permissionLabel].filter(Boolean);
      const mcp = member === 'codex' ? memberState.mcpStatus : undefined;
      const mcpLabel = { starting: 'groupMcpStarting', ready: 'groupMcpSynced', failed: 'groupMcpFailed',
        denied: 'groupMcpDenied', callFailed: 'groupMcpCallFailed' }[mcp];
      const messages = Array.isArray(state.threads?.[member]) ? state.threads[member] : [];
      const cardsById = new Map((state.cards ?? []).map(c => [c.id, c]));
      const stream = state.streams?.[member];
      const running = memberState.status === 'running' || memberState.processRunning === true || Boolean(stream) || sending;
      const steering = member === 'codex' && Boolean(stream?.id);
      const activeVersion = state.team?.task?.status === 'confirmed' && state.team?.execution?.state === 'ready' ? state.team.task.version : null;
      React.useEffect(() => { continueTask(null); }, [sessionId, member, activeVersion]);
      const canSend = !localBlocked && !sending && !isPaused && (steering || (!running && !settingsDisabled && !missing.length));
      const workspacePath = typeof state.workspace === 'string' ? state.workspace : '';
      const workspaceName = workspaceFolderName(workspacePath);

      React.useEffect(() => {
        const el = listRef.current;
        if (el) el.scrollTop = el.scrollHeight;
      }, [messages.length, stream?.text?.length]);

      React.useEffect(() => {
        if (!openMenu) return undefined;
        const updatePos = () => {
          if (typeof window === 'undefined') return;
          const btn = openMenu === 'perm' ? permBtnRef.current : modelBtnRef.current;
          const rect = btn?.getBoundingClientRect?.();
          if (!rect) return;
          const width = Math.min(window.innerWidth - 24, openMenu === 'perm' ? 320 : 340);
          const bottom = Math.max(12, Math.round(window.innerHeight - rect.top + 8));
          const rawLeft = openMenu === 'perm' ? rect.left : rect.right - width;
          const left = Math.max(12, Math.min(window.innerWidth - width - 12, Math.round(rawLeft)));
          setMenuStyle({ position: 'fixed', bottom: `${bottom}px`, left: `${left}px`, width: `${width}px` });
        };
        updatePos();
        if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
        const onDocClick = event => {
          const target = event.target;
          if (permBtnRef.current?.contains?.(target) || modelBtnRef.current?.contains?.(target) || menuRef.current?.contains?.(target)) return;
          setOpenMenu('');
        };
        const onKey = event => { if (event.key === 'Escape') setOpenMenu(''); };
        window.addEventListener('resize', updatePos);
        document.addEventListener('mousedown', onDocClick);
        document.addEventListener('keydown', onKey);
        return () => {
          window.removeEventListener('resize', updatePos);
          document.removeEventListener('mousedown', onDocClick);
          document.removeEventListener('keydown', onKey);
        };
      }, [openMenu]);

      async function applyConfig(patch, closeAfter = true) {
        if (settingsDisabled) return;
        setError('');
        // If both choices expired, collect both explicit replacements before saving either.
        const needsModel = uiSettings.missingModel && !patch.model;
        if (needsModel || (uiSettings.missingPermission && !patch.permission)) {
          setPartial({ catalog, model: memberState.model, permission: memberState.permission, patch: { ...pending, ...patch } });
          setOpenMenu(needsModel ? 'model' : 'perm');
          return;
        }
        setConfiguring(true);
        try {
          await postAction(sessionId, {
            op: 'configure',
            member,
            model: patch.model ?? uiSettings.model,
            effort: patch.effort ?? uiSettings.effort,
            permission: patch.permission ?? uiSettings.permission,
          });
          setPartial(null);
          if (closeAfter) setOpenMenu('');
        } catch (err) {
          setError(String(err?.message ?? err));
        } finally {
          setConfiguring(false);
        }
      }

      async function send() {
        const text = draft.trim();
        if (!text || !canSend) return;
        setError('');
        setSending(true);
        continueTask(null);
        setDraft('');
        try {
          await postAction(sessionId, steering ? {
            op: 'steer', member, text, streamId: stream.id,
          } : {
            op: 'send',
            member,
            text,
            ...(activeVersion && approvedVersion === activeVersion ? { taskVersion: activeVersion } : {}),
            model: uiSettings.model,
            effort: uiSettings.effort,
            permission: uiSettings.permission,
          });
        } catch (err) {
          setDraft(current => current ? draft + '\n' + current : draft);
          setError(String(err?.message ?? err));
        } finally {
          setSending(false);
        }
      }

      async function stop() {
        try { await postAction(sessionId, { op: 'interrupt', member }); }
        catch (err) { setError(String(err?.message ?? err)); }
      }

      async function clear() {
        setError('');
        try { await postAction(sessionId, { op: 'clear', member }); }
        catch (err) { setError(String(err?.message ?? err)); }
      }

      async function sleep() {
        setError('');
        try {
          await postAction(sessionId, { op: 'sleep', member });
          await openTab(sessionId, (_tab, idx) => idx === 0);
        } catch (err) { setError(String(err?.message ?? err)); }
      }

      async function submitCard(event) {
        event.preventDefault();
        if (!cardTitle.trim() || !drafts.begin(composeKey)) return;
        setError('');
        try {
          if (cardKind === 'task_delegation') {
            await postAction(sessionId, {
              op: 'delegate',
              from: member,
              to: cardTo,
              title: cardTitle.trim(),
              goals: [cardSummary.trim() || cardTitle.trim()],
              summary: cardSummary.trim(),
            });
          } else {
            await postAction(sessionId, {
              op: 'send_card',
              from: member,
              to: cardTo,
              kind: cardKind,
              title: cardTitle.trim(),
              summary: cardSummary.trim(),
            });
          }
          drafts.clear(composeKey);
        } catch (err) {
          setError(String(err?.message ?? err));
        } finally { drafts.release(composeKey); }
      }

      const peerTargets = ['dsh', ...CLI_IDS.filter(id => id !== member && state.members?.[id]?.awake), 'all'];
      const displayModelLabel = uiSettings.modelLabel || (loadingCatalog ? t('groupModelLoading') : t('groupModelFallback'));
      const portalOrInline = node => (node && typeof document !== 'undefined' && typeof ReactDOM?.createPortal === 'function')
        ? ReactDOM.createPortal(node, document.body)
        : node;

      const permMenu = openMenu === 'perm' ? h('div', {
        ref: menuRef,
        className: 'dpt-dg-menu',
        'data-plugin': 'dsh-deep-ptc-mode',
        role: 'menu',
        'aria-label': t('groupPermMenuTitle'),
        'data-dpt-group-perm-menu': member,
        style: menuStyle,
      },
      h('div', { className: 'dpt-dg-menu-head' },
        h('span', null, t('groupPermMenuTitle')),
        h('button', { type: 'button', className: 'dpt-link', disabled: loadingCatalog || configuring, onClick: () => { void reloadCatalog(); } },
          loadingCatalog ? t('groupRefreshing') : t('projectRefresh'))),
      h('div', { className: 'dpt-dg-menu-list' },
        ...uiSettings.permissions.map(opt => {
          const checked = opt.id === uiSettings.permission;
          const label = permissionLabelOf(opt, t, member);
          const desc = permissionDescOf(opt, t, member);
          return h('button', {
            key: opt.id,
            type: 'button',
            role: 'menuitemradio',
            'aria-checked': checked,
            className: 'dpt-dg-menu-opt',
            'data-danger': opt.dangerous ? '' : undefined,
            disabled: settingsDisabled,
            onClick: () => { void applyConfig({ permission: opt.id }, true); },
          },
          h('span', { className: 'dpt-dg-menu-opt-body' },
            h('span', { className: 'dpt-dg-menu-opt-title' },
              h('span', null, label),
              opt.id === uiSettings.defaultPermission ? h('span', { className: 'dpt-dg-pill' }, t('groupPermDefaultTag')) : null),
            desc ? h('span', { className: 'dpt-dg-menu-opt-desc' }, desc) : null),
          h('span', { className: 'dpt-dg-menu-check' }, checked ? '✓' : ''));
        }))) : null;

      const modelMenu = openMenu === 'model' ? h('div', {
        ref: menuRef,
        className: 'dpt-dg-menu',
        'data-plugin': 'dsh-deep-ptc-mode',
        role: 'menu',
        'aria-label': t('groupModelMenuTitle'),
        'data-dpt-group-model-menu': member,
        style: menuStyle,
      },
      h('div', { className: 'dpt-dg-menu-head' },
        h('span', null, t('groupModelMenuTitle')),
        h('button', { type: 'button', className: 'dpt-link', disabled: loadingCatalog || configuring, onClick: () => { void reloadCatalog(); } },
          loadingCatalog ? t('groupRefreshing') : t('projectRefresh'))),
      h('div', { className: 'dpt-dg-menu-sec' }, t('groupModelSection')),
      uiSettings.models.length > 0
        ? h('div', { className: 'dpt-dg-menu-list' },
          ...uiSettings.models.map(item => {
            const checked = item.id === uiSettings.model;
            const nextEffort = Array.isArray(item.efforts) && item.efforts.length > 0
              ? (item.efforts.some(e => e.id === uiSettings.effort) ? uiSettings.effort : (item.defaultEffort || item.efforts[0].id))
              : '';
            return h('button', {
              key: item.id,
              type: 'button',
              role: 'menuitemradio',
              'aria-checked': checked,
              className: 'dpt-dg-menu-opt',
              disabled: settingsDisabled,
              onClick: () => {
                const hasEfforts = Array.isArray(item.efforts) && item.efforts.length > 0;
                void applyConfig({ model: item.id, effort: nextEffort }, !hasEfforts && item.effortsKnown !== false);
              },
            },
            h('span', { className: 'dpt-dg-menu-opt-body' },
              h('span', { className: 'dpt-dg-menu-opt-title' }, item.name),
              item.description ? h('span', { className: 'dpt-dg-menu-opt-desc' }, item.description) : null),
            h('span', { className: 'dpt-dg-menu-check' }, checked ? '✓' : ''));
          }))
        : h('div', { className: 'dpt-dg-menu-note' }, loadingCatalog ? t('groupModelLoading') : (catalog?.error || t('groupModelEmpty'))),
      h('div', { className: 'dpt-dg-effort-box' },
        h('div', { className: 'dpt-dg-menu-sec' }, t('groupEffortSection')),
        uiSettings.efforts.length > 0
          ? h('div', { className: 'dpt-dg-effort-grid' },
            ...uiSettings.efforts.map(eff => {
              const checked = eff.id === uiSettings.effort;
              return h('button', {
                key: eff.id,
                type: 'button',
                role: 'menuitemradio',
                'aria-checked': checked,
                className: 'dpt-dg-effort-pill',
                title: eff.description || eff.name,
                disabled: settingsDisabled,
                onClick: () => { void applyConfig({ model: uiSettings.model, effort: eff.id }, true); },
              }, eff.name);
            }))
          : h('div', { className: 'dpt-dg-menu-note' }, t(loadingCatalog ? 'groupModelLoading' : 'groupNoEffort')))) : null;

      return h('div', { className: 'dpt-dg-chat', 'data-dpt-group-chat': member },
        h('header', { className: 'dpt-dg-chat-head' },
          h('div', { className: 'dpt-dg-chat-ident' },
            h('span', { className: 'dpt-agent-dot', 'data-state': running ? 'running' : memberState.status === 'error' ? 'failed' : 'completed' }),
            h('strong', null, MEMBER_NAME[member] ?? member),
            mcpLabel ? h('span', { className: 'dpt-dg-pill', role: 'status', 'data-dpt-mcp': mcp }, t(mcpLabel)) : null,
            workspaceName
              ? h('span', {
                className: 'dpt-dg-ws-pill',
                'data-dpt-group-workspace': workspacePath,
                title: tf(t, 'groupWorkspaceBoundHint', { path: workspacePath }),
              }, h(FolderMiniIcon, null), h('span', null, tf(t, 'groupWorkspaceBadge', { name: workspaceName })))
              : null,
            memberState.nativeSessionId
              ? h('span', { className: 'dpt-dg-session-tag', title: memberState.nativeSessionId }, `#${memberState.nativeSessionId.slice(0, 8)}`)
              : null),
          h('div', { className: 'dpt-dg-chat-tools' },
            h('button', { type: 'button', className: 'dpt-btn', onClick: () => setCardFormOpen(v => !v) }, t('groupComposeCard')),
            h('button', { type: 'button', className: 'dpt-btn', disabled: running, onClick: () => { void clear(); } }, t('groupClear')),
            h('button', { type: 'button', className: 'dpt-btn', onClick: () => { void sleep(); } }, t('groupSleep')))),

        h(Leadership, { key: member + sessionId, team: state?.team, member, sessionId, t }),
        taskDock?.({ sessionId, useProjection, t }),
        !running && (mcp === 'failed' || mcp === 'denied' || mcp === 'callFailed')
          ? h('div', { className: 'dpt-dg-banner', role: 'status' },
            t(mcp === 'failed' ? 'groupMcpReconnect' : mcp === 'denied' ? 'groupMcpDeniedHint' : 'groupMcpCallHint')) : null,
        localBlocked ? h('div', { className: 'dpt-dg-banner', role: 'status', 'data-dpt-group-remote-banner': '' },
          wsInfo.kind === 'remote' ? tf(t, 'groupRemoteBlocked', { host: wsInfo.host || 'remote' }) : (wsInfo.reason || t('groupWorkspaceUnknown'))) : null,
        isPaused ? h('div', { className: 'dpt-dg-banner', role: 'status', 'data-dpt-group-paused-banner': '' },
          [state.execution?.reason ? `${t('groupPausedNotice')} (${state.execution.reason})` : t('groupPausedNotice'),
            memberState.processRunning ? t('groupProcessStillRunning') : ''].filter(Boolean).join(' · ')) : null,

        cardFormOpen ? h('form', { className: 'dpt-dg-card-composer', onSubmit: submitCard },
          h('div', { className: 'dpt-dg-card-composer-row' },
            h('select', { className: 'dpt-sound-select', value: cardKind, onChange: e => setCardKind(e.target.value) },
              h('option', { value: 'reminder' }, t('groupKindReminder')),
              h('option', { value: 'bug_report' }, t('groupKindBug')),
              h('option', { value: 'handoff' }, t('groupKindHandoff')),
              h('option', { value: 'task_delegation' }, t('groupKindDelegation'))),
            h('select', { className: 'dpt-sound-select', value: cardTo, onChange: e => setCardTo(e.target.value) },
              ...peerTargets.filter(id => !(cardKind === 'task_delegation' && id === 'all')).map(id =>
                h('option', { key: id, value: id }, memberName(id, t))))),
          h('input', { className: 'dpt-dg-input', value: cardTitle, required: true, placeholder: t('groupCardTitlePlaceholder'), onChange: e => setCardTitle(e.target.value) }),
          h('textarea', { className: 'dpt-dg-textarea', rows: 2, value: cardSummary, placeholder: t('groupCardBodyPlaceholder'), onChange: e => setCardSummary(e.target.value) }),
          h('div', { className: 'dpt-dg-actions' },
            h('button', { type: 'submit', className: 'dpt-btn dpt-btn-primary', disabled:posting }, t('projectSend')),
            h('button', { type: 'button', className: 'dpt-btn', disabled:posting, onClick: () => drafts.clear(composeKey) }, t('projectCancel')))) : null,

        h('div', { ref: listRef, className: 'dpt-dg-messages' },
          h('div', { className: 'dpt-dg-thread' },
            messages.length === 0 && !stream
              ? h('div', { className: 'dpt-dg-empty' },
                h('strong', null, tf(t, 'groupEmptyTitle', { name: MEMBER_NAME[member] ?? member })),
                h('p', null, t('groupEmptyHint')))
              : null,
            ...messages.map(msg => {
              if (msg.role === 'card') {
                const card = cardsById.get(msg.cardId);
                if (!card) return null;
                return h('div', { key: msg.id, className: 'dpt-dg-msg-card' },
                  h(GroupCardItem, { card, sessionId, onBusyError: setError, t }));
              }
              return h('div', { key: msg.id, className: 'dpt-dg-msg', 'data-role': msg.role },
                h('div', { className: 'dpt-dg-msg-meta' },
                  h('span', null, msg.role === 'user' ? t('projectYou') : (MEMBER_NAME[member] ?? member)),
                  Array.isArray(msg.tools) && msg.tools.length
                    ? h('span', { className: 'dpt-dg-tools-used' }, msg.tools.slice(-4).join(' · '))
                    : null),
                h('div', { className: 'dpt-dg-msg-body' }, msg.text));
            }),
            stream ? h('div', { className: 'dpt-dg-msg', 'data-role': 'assistant', 'data-streaming': '' },
              h('div', { className: 'dpt-dg-msg-meta' },
                h('span', null, MEMBER_NAME[member] ?? member),
                h('span', { className: 'dpt-dg-streaming-tag' }, t('agentRunning')),
                Array.isArray(stream.tools) && stream.tools.length
                  ? h('span', { className: 'dpt-dg-tools-used' }, stream.tools.slice(-4).join(' · '))
                  : null),
              h('div', { className: 'dpt-dg-msg-body' }, stream.text || '…')) : null)),

        error || memberState.lastError
          ? h('div', { className: 'dpt-dg-error', role: 'alert' }, error || memberState.lastError)
          : null,
        !localBlocked && !loadingCatalog && (uiSettings.unavailable || missing.length)
          ? h('div', { className: 'dpt-dg-banner', role: 'status' }, uiSettings.unavailable
            ? t('mcFailed') : tf(t, 'groupSelectionMissing', { choices: missing.join(' · ') })) : null,

        h('div', { className: 'dpt-dg-composer-wrap' },
          h(ApprovalTray, { key:sessionId,sessionId,team:state.team,t }),
          activeVersion && !steering ? h('label', { className: 'dpt-lead-row' },
            h('input', { type: 'checkbox', checked: approvedVersion === activeVersion,
              onChange: e => continueTask(e.target.checked ? activeVersion : null) }),
            t('teamContinueTask') + ' v' + activeVersion) : null,
          h('div', { className: 'dpt-dg-composer' },
            h('textarea', {
              className: 'dpt-dg-composer-input',
              rows: 2,
              value: draft,
              placeholder: tf(t, 'groupInputPlaceholder', { name: MEMBER_NAME[member] ?? member }),
              onChange: e => setDraft(e.target.value),
              onKeyDown: e => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent?.isComposing && e.keyCode !== 229) {
                  e.preventDefault();
                  void send();
                }
              },
            }),
            h('div', { className: 'dpt-dg-composer-bar' },
              h('div', { className: 'dpt-dg-bar-left' },
                h('div', { className: 'dpt-dg-picker-wrap' },
                  h('button', {
                    ref: permBtnRef,
                    type: 'button',
                    className: 'dpt-dg-picker-btn',
                    'data-dpt-group-perm': member,
                    'data-danger': uiSettings.permissionEntry?.dangerous ? '' : undefined,
                    'aria-haspopup': 'menu',
                    'aria-expanded': openMenu === 'perm',
                    'aria-label': tf(t, 'groupPermTriggerAria', { perm: uiSettings.permissionLabel }),
                    title: permissionDescOf(uiSettings.permissionEntry, t, member) || uiSettings.permissionLabel,
                    onClick: () => setOpenMenu(cur => cur === 'perm' ? '' : 'perm'),
                  },
                  h(ShieldIcon, null),
                  h('span', { className: 'dpt-dg-picker-label' }, uiSettings.permissionLabel),
                  h(ChevronDownIcon, null)),
                  portalOrInline(permMenu))),
              h('div', { className: 'dpt-dg-bar-right' },
                h('div', { className: 'dpt-dg-picker-wrap' },
                  h('button', {
                    ref: modelBtnRef,
                    type: 'button',
                    className: 'dpt-dg-picker-btn',
                    'data-dpt-group-model': member,
                    'aria-haspopup': 'menu',
                    'aria-expanded': openMenu === 'model',
                    'aria-label': tf(t, 'groupModelTriggerAria', { model: uiSettings.effortLabel ? `${displayModelLabel} · ${uiSettings.effortLabel}` : displayModelLabel }),
                    title: uiSettings.effortLabel ? `${displayModelLabel} · ${uiSettings.effortLabel}` : displayModelLabel,
                    onClick: () => {
                      const next = openMenu === 'model' ? '' : 'model';
                      setOpenMenu(next);
                      if (next === 'model' && !catalog && !loadingCatalog) {
                        reloadCatalog();
                      }
                    },
                  },
                  h(ModelSparkIcon, null),
                  h('span', { className: 'dpt-dg-picker-label' }, displayModelLabel),
                  uiSettings.effortLabel ? h('span', { className: 'dpt-dg-effort-chip' }, uiSettings.effortLabel) : null,
                  h(ChevronDownIcon, null)),
                  portalOrInline(modelMenu)),
                running && h('button', { type: 'button', className: 'dpt-btn dpt-btn-danger dpt-dg-send-btn', onClick: () => { void stop(); } }, t('cardStopDefault')),
                (!running || steering) && h('button', { type: 'button', className: 'dpt-btn dpt-btn-primary dpt-dg-send-btn', disabled: !canSend || !draft.trim(), onClick: () => { void send(); } }, t(steering ? 'groupSteer' : 'projectSend')))))));
    }

    const { TeamProgressView, Leadership, ApprovalTray } = createTeamView({ React, h, tf, useGroupState, MEMBER_NAME, drafts,
      acceptTeam:(sessionId,team)=>STORE.acceptTeam(sessionId,team) });

    function GroupApprovalDock({ sessionId, useProjection, form, t }) {
      const preset=projectionValue(useProjection,'agentPreset');
      const task=projectionValue(useProjection,'deepPtcTask');
      const features=useFeatures(form);
      const active=preset==='evolve-ptc' && !task?.side && !task?.delegated && features.effective('deepGroup');
      const {state}=useGroupState(active ? sessionId : undefined,useProjection);
      return active && state.team ? h(ApprovalTray,{key:sessionId,sessionId,team:state.team,t}) : null;
    }

    return {
      TeamProgressView,
      GroupApprovalDock,
      GROUP_COMMAND,
      CLI_IDS,
      MEMBER_TAB_KEY,
      GROUP_STORE: STORE,
      DeepGroupHeaderButton,
      GroupChatView,
    };
  }
  const { GROUP_COMMAND, CLI_IDS: GROUP_CLI_IDS, MEMBER_TAB_KEY: GROUP_TAB_KEY, GROUP_STORE, DeepGroupHeaderButton, GroupChatView, TeamProgressView, GroupApprovalDock } = createGroupUi({ React, h, ReactDOM, tf, projectionValue, useFeatures, openTab: openConversationTab, drafts: cardDrafts });

  // This conversation's task card outside the chat: the composer dock (the task in force, its progress,
  // and explicit pause/resume controls), the side-panel task control banner, and the task group of the
  // 特点卡片 view (status, items, version history, and a read-only task brief from releases before 2.8.2).
  // Pause/resume calls `/deep-ptc-task-control` and trusts the `deepPtcTask` projection receipt as truth.
  function createTaskPanel({ React, h, tf, projectionValue, useFeatures, ItemGroups, commandError, waitingVersions }) {
    const TASK_CONTROL_COMMAND_NAME = 'deep-ptc-task-control';
    const stroke = { stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' };
    const svg = (size, children) => h('svg', { width: size, height: size, viewBox: '0 0 16 16', 'aria-hidden': 'true' }, ...children);
    const TaskIcon = () => svg(14, [h('rect', { key: 1, x: 3, y: 2.5, width: 10, height: 11, rx: 2, ...stroke }),
      h('path', { key: 2, d: 'm5.5 6.5 1.2 1.2 2.3-2.4M5.5 10.5h5', ...stroke })]);

    const STATUS_KEY = { pending: 'taskStatus_pending', confirmed: 'taskStatus_confirmed', 'was-confirmed': 'taskStatus_wasConfirmed',
      done: 'taskStatus_done', dropped: 'taskStatus_dropped' };

    /** The task in force: the newest version's items with their progress (liveItems() on the server). */
    function liveItems(state) {
      const version = state?.versions?.at(-1);
      if (!version) return [];
      return version.items.map(item => state.progress?.[item.id] ? { ...item, done: state.progress[item.id] } : item);
    }
    function checks(items) {
      const rows = items.filter(item => item.section === 'goal' || item.section === 'acceptance');
      return { done: rows.filter(item => item.done).length, total: rows.length };
    }

    /**
     * Derive explicit execution display state strictly from `deepPtcTask` and `deepPtcCards` projections.
     * Never infers wait or pause semantics from free text or chat messages.
     */
    function describeTaskExecution(state, cardsState, features, sleep) {
      const status = state?.status ?? 'none';
      const hasHold = Boolean(state?.hold && typeof state.hold === 'object');
      const holdReason = hasHold && typeof state.hold.reason === 'string' ? state.hold.reason.trim() : '';
      const holdSource = hasHold && typeof state.hold.source === 'string' ? state.hold.source.trim() : '';
      const waitingList = cardsState && typeof waitingVersions === 'function' ? waitingVersions(cardsState, features) : [];
      const waitingCount = waitingList.filter(version => version?.to !== 'parent').length;
      const isStopped = !hasHold && state?.paused === true;
      const isSubagent = state?.delegated === true;
      const isSide = state?.side === true || cardsState?.side === true;
      const needsReconfirm = status === 'was-confirmed';
      const inForce = status === 'confirmed' || status === 'was-confirmed';
      // A revision draft hides the previous task, but its sleep lock still needs a cancellation path.
      const canCancel = inForce || (status === 'pending' && !!state.current && !!sleep?.taskOpen);
      const rev = Number.isSafeInteger(state?.rev) ? state.rev : 0;
      const execKind = hasHold ? 'paused'
        : waitingCount > 0 ? 'waiting'
        : isStopped ? 'stopped'
        : status === 'confirmed' ? 'active'
        : 'none';
      return {
        status, rev, hasHold, holdReason, holdSource, waitingCount, isStopped, isSubagent, isSide, needsReconfirm, inForce, canCancel, execKind,
      };
    }

    function sourceText(source, t) {
      const key = { card: 'taskHoldSource_card', panel: 'taskHoldSource_panel', tui: 'taskHoldSource_tui', model: 'taskHoldSource_model' }[source];
      return key ? t(key) : '';
    }

    /**
     * Manage `/deep-ptc-task-control` invocation with synchronous duplicate-click prevention,
     * session-switch reset, and projection-receipt reconciliation (rejecting stale rev updates).
     */
    function useTaskControl({ sessionId, exec, runTaskControl, t }) {
      const [pending, setPending] = React.useState(null);
      const [error, setError] = React.useState('');
      const lockRef = React.useRef(null);
      const latestRef = React.useRef({ sessionId, rev: exec.rev, hasHold: exec.hasHold, status: exec.status });
      latestRef.current = { sessionId, rev: exec.rev, hasHold: exec.hasHold, status: exec.status };

      React.useEffect(() => {
        lockRef.current = null;
        setPending(null);
        setError('');
      }, [sessionId]);

      React.useEffect(() => {
        const req = lockRef.current;
        if (!req || req.sessionId !== sessionId) return;
        // Ignore stale projections older than the sent revision.
        if (exec.rev < req.rev) return;
        const expectedHold = req.op === 'pause';
        const terminal = exec.status === 'done' || exec.status === 'dropped' || exec.status === 'was-confirmed';
        const reflected = (exec.hasHold === expectedHold && (exec.rev > req.rev || req.settled)) || (terminal && exec.rev > req.rev);
        if (reflected) {
          lockRef.current = null;
          setPending(null);
        }
      }, [sessionId, exec.rev, exec.hasHold, exec.status]);

      const sendControl = React.useCallback(async op => {
        if (lockRef.current || !sessionId || typeof runTaskControl !== 'function') return;
        const sentRev = latestRef.current.rev;
        const req = { op, rev: sentRev, sessionId, settled: false };
        lockRef.current = req;
        setPending(req);
        setError('');
        try {
          const result = await runTaskControl({ op, sessionId, rev: sentRev, via: 'panel' });
          if (lockRef.current !== req) return;
          const message = typeof commandError === 'function' ? commandError(result, t) : (result?.ok === false ? (result.error?.message ?? 'failed') : undefined);
          if (message) {
            lockRef.current = null;
            setPending(null);
            setError(message);
            return;
          }
          req.settled = true;
          const latest = latestRef.current;
          const expectedHold = op === 'pause';
          if (op === 'request-drop' || (latest.sessionId === sessionId && latest.rev >= sentRev && (latest.hasHold === expectedHold || latest.rev > sentRev))) {
            lockRef.current = null;
            setPending(null);
          }
        } catch (err) {
          if (lockRef.current !== req) return;
          lockRef.current = null;
          setPending(null);
          setError(String(err?.message ?? err));
        }
      }, [sessionId, runTaskControl, t]);

      const isPending = Boolean(pending && pending.sessionId === sessionId);
      return { pending: isPending ? pending : null, error, sendControl };
    }

    function execBadge(exec, t) {
      if (exec.execKind === 'paused') return h('span', { className: 'dpt-taskdock-state', 'data-exec': 'paused', role: 'status' }, t('taskExecPaused'));
      if (exec.execKind === 'waiting') return h('span', { className: 'dpt-taskdock-state', 'data-exec': 'waiting', role: 'status' }, t('taskExecWaiting'));
      if (exec.execKind === 'stopped') return h('span', { className: 'dpt-taskdock-state', 'data-exec': 'stopped', role: 'status' }, t('taskExecStopped'));
      if (exec.execKind === 'active') return h('span', { className: 'dpt-taskdock-state', 'data-exec': 'active', role: 'status' }, t('taskExecActive'));
      return null;
    }

    function controlActionButton(props) {
      const { exec, pending, sendControl, canControl, t } = props;
      const control = pauseOrResume(props);
      if (!canControl || !exec.canCancel) return control;
      return h(React.Fragment, null, control, h('button', {
        type: 'button', className: 'dpt-btn', 'data-dpt-task-op': 'request-drop',
        disabled: Boolean(pending), onClick: () => { void sendControl('request-drop'); },
      }, t('taskCancelBtn')));
    }

    function pauseOrResume({ exec, pending, sendControl, canControl, t }) {
      if (!canControl || exec.isSubagent || exec.isSide) return null;
      if (exec.hasHold) {
        const blocked = exec.needsReconfirm || exec.waitingCount > 0;
        const busy = pending?.op === 'resume';
        return h('button', {
          type: 'button',
          className: 'dpt-btn dpt-btn-primary',
          'data-dpt-task-op': 'resume',
          'aria-busy': busy ? 'true' : undefined,
          disabled: Boolean(pending) || blocked,
          title: exec.needsReconfirm ? t('taskReconfirmBeforeResume') : exec.waitingCount > 0 ? t('taskWaitingHint') : undefined,
          onClick: () => { void sendControl('resume'); },
        }, busy ? t('taskResuming') : t('taskResumeBtn'));
      }
      if (exec.status === 'confirmed') {
        const busy = pending?.op === 'pause';
        return h('button', {
          type: 'button',
          className: 'dpt-btn',
          'data-dpt-task-op': 'pause',
          'aria-busy': busy ? 'true' : undefined,
          disabled: Boolean(pending),
          onClick: () => { void sendControl('pause'); },
        }, busy ? t('taskPausing') : t('taskPauseBtn'));
      }
      return null;
    }

    function reasonLine(exec, canControl, t) {
      const parts = [];
      if (exec.hasHold) {
        const generic = !exec.holdReason || exec.holdReason === 'paused by the user' || exec.holdReason === 'the user asked to wait';
        parts.push(generic ? t('taskWaitForResume') : tf(t, 'taskHoldReason', { reason: exec.holdReason }));
        if (exec.inForce) parts.push(t('taskInForce'));
        if (exec.needsReconfirm) parts.push(t('taskReconfirmBeforeResume'));
        if (exec.waitingCount > 0) parts.push(t('taskWaitingHint'));
      } else if (exec.waitingCount > 0) {
        parts.push(t('taskWaitingHint'));
      } else if (exec.isStopped) {
        parts.push(t('taskStoppedHint'));
      }
      if (exec.isSubagent && (exec.hasHold || exec.isStopped)) {
        parts.push(t('taskDelegatedReadonly'));
      } else if (!exec.isSubagent && !exec.isSide && !canControl && (exec.hasHold || exec.isStopped)) {
        parts.push(t('taskControlUnavailable'));
      }
      if (!parts.length) return null;
      const source = exec.hasHold ? sourceText(exec.holdSource, t) : '';
      return h('div', { className: 'dpt-taskdock-reason', 'data-exec': exec.execKind },
        h('span', { className: 'dpt-taskdock-reason-text' }, parts.join(' · ')),
        source ? h('span', { className: 'dpt-taskdock-reason-meta' }, source) : null);
    }

    function TaskDock({ sessionId, useProjection, runTaskControl, form, t }) {
      const preset = projectionValue(useProjection, 'agentPreset');
      const state = projectionValue(useProjection, 'deepPtcTask');
      const cardsState = projectionValue(useProjection, 'deepPtcCards');
      const sleep = projectionValue(useProjection, 'deepPtcSleep');
      const features = useFeatures(form);
      const [open, setOpen] = React.useState(false);
      const exec = describeTaskExecution(state, cardsState, features, sleep);
      const canControl = !exec.isSubagent && !exec.isSide && Boolean(sessionId) && typeof runTaskControl === 'function';
      const { pending, error, sendControl } = useTaskControl({ sessionId, exec, runTaskControl, t });

      if (preset && preset !== 'evolve-ptc') return null;
      if (exec.isSide) return null;
      const status = state?.status;
      if (!features.effective('taskSystem') || (!exec.canCancel && !exec.hasHold)) return null;
      const items = exec.inForce ? liveItems(state) : [];
      const progress = checks(items);
      const running = sleep?.phase === 'running' && !exec.hasHold && !exec.isStopped;
      const actionBtn = controlActionButton({ exec, pending, sendControl, canControl, t });
      const showWaitingAlso = exec.hasHold && exec.waitingCount > 0;
      const reason = reasonLine(exec, canControl, t);

      return h('section', {
        className: 'dpt-taskdock',
        'data-open': open ? '' : undefined,
        'data-status': status,
        'data-exec': exec.execKind,
        'aria-label': t('taskTitle'),
      },
      h('div', { className: 'dpt-taskdock-bar' },
        items.length ? h('button', { type: 'button', className: 'dpt-taskdock-head', 'aria-expanded': open, onClick: () => setOpen(!open) },
          h('span', { className: 'dpt-taskdock-lead', 'aria-hidden': 'true' }, h(TaskIcon)),
          h('span', { className: 'dpt-taskdock-label' }, state.current ? tf(t, 'taskVersion', { v: state.current }) : t('taskTitle')),
          h('span', { className: 'dpt-taskdock-text', title: state.title }, state.title),
          running ? h('span', { className: 'dpt-taskdock-progress' }, t('sleepRunning')) : null,
          status === 'was-confirmed' ? h('span', { className: 'dpt-taskdock-progress', 'data-warn': '' }, t('taskStatus_wasConfirmed')) : null,
          progress.total > 0 && h('span', { className: 'dpt-taskdock-progress', 'data-done': progress.done === progress.total ? '' : undefined },
            tf(t, 'taskChecks', progress)),
          h('span', { className: 'dpt-taskdock-chevron', 'aria-hidden': 'true' }, svg(14, [h('path', { key: 1, d: open ? 'm4 6 4 4 4-4' : 'm4 10 4-4 4 4', ...stroke })])))
          : h('div', { className: 'dpt-taskdock-head', style: {cursor:'default'} }, t('sessionExecution')),
        (exec.execKind !== 'none' && (!exec.isSubagent || exec.hasHold || exec.isStopped)) || actionBtn
          ? h('div', { className: 'dpt-taskdock-ctl' },
            execBadge(exec, t),
            showWaitingAlso ? h('span', { className: 'dpt-taskdock-state', 'data-exec': 'waiting', role: 'status' }, t('taskExecWaiting')) : null,
            actionBtn)
          : null),
      progress.total > 0 ? h('div', { className: 'dpt-task-meter', role: 'progressbar',
        'aria-label': tf(t, 'taskChecks', progress), 'aria-valuenow': progress.done, 'aria-valuemin': 0, 'aria-valuemax': progress.total },
        h('span', { style: { width: (100 * progress.done / progress.total) + '%' } })) : null,
      reason,
      error ? h('p', { className: 'dpt-taskdock-error', role: 'alert' }, error) : null,
      open && items.length ? h('div', { className: 'dpt-taskdock-body dpt-tb' }, h(ItemGroups, { items, t })) : null);
    }

    /** Compact task execution control banner rendered inside DeepPtcPanel (sidecar / sidebar tab / narrow peek). */
    function TaskControlBanner({ sessionId, useProjection, runTaskControl, form, t }) {
      const preset = projectionValue(useProjection, 'agentPreset');
      const state = projectionValue(useProjection, 'deepPtcTask');
      const cardsState = projectionValue(useProjection, 'deepPtcCards');
      const features = useFeatures(form);
      const exec = describeTaskExecution(state, cardsState, features, projectionValue(useProjection, 'deepPtcSleep'));
      const canControl = !exec.isSubagent && !exec.isSide && Boolean(sessionId) && typeof runTaskControl === 'function';
      const { pending, error, sendControl } = useTaskControl({ sessionId, exec, runTaskControl, t });

      if (preset !== 'evolve-ptc' || !features.effective('taskSystem') || exec.isSide) return null;
      if (!state || (!exec.canCancel && !exec.hasHold && !exec.isStopped)) return null;
      const actionBtn = controlActionButton({ exec, pending, sendControl, canControl, t });
      const showWaitingAlso = exec.hasHold && exec.waitingCount > 0;
      const reason = reasonLine(exec, canControl, t);

      return h('div', {
        className: 'dpt-task-ctrl-card',
        'data-dpt-task-control': sessionId || '',
        'data-exec': exec.execKind,
        'data-status': exec.status,
      },
      h('div', { className: 'dpt-task-ctrl-top' },
        h('span', { className: 'dpt-task-ctrl-title', title: state.title || '' },
          state.current ? `${tf(t, 'taskVersion', { v: state.current })}${state.title ? ' · ' + state.title : ''}` : t('sessionExecution')),
        h('div', { className: 'dpt-task-ctrl-actions' },
          execBadge(exec, t),
          showWaitingAlso ? h('span', { className: 'dpt-taskdock-state', 'data-exec': 'waiting', role: 'status' }, t('taskExecWaiting')) : null,
          actionBtn)),
      reason,
      error ? h('p', { className: 'dpt-taskdock-error', role: 'alert' }, error) : null);
    }

    function History({ state, t }) {
      const versions = state.versions ?? [];
      if (versions.length < 2 && !state.closed) return null;
      return h('details', { className: 'dpt-tb-manage' },
        h('summary', null, tf(t, 'taskHistory', { count: versions.length })),
        h('ol', { className: 'dpt-tb-msgs' }, ...versions.slice().reverse().map(version => h('li', { key: version.v, className: 'dpt-tb-msg' },
          h('div', { className: 'dpt-tb-msg-head' },
            h('span', { className: 'dpt-tb-id' }, 'v' + version.v),
            h('span', null, t('taskVia_' + (version.via ?? 'new'))),
            h('span', { className: 'dpt-tb-msg-cover' }, tf(t, 'taskItemCount', { count: version.items.length }))),
          version.note ? h('span', { className: 'dpt-tb-quote' }, version.note) : null))));
    }

    /** A task brief from 2.8.1 or earlier: shown as it was, read-only. */
    function LegacyBrief({ brief, t }) {
      const items = brief?.items ?? [];
      if (!items.length) return null;
      return h('details', { className: 'dpt-tb-manage' },
        h('summary', null, t('taskLegacyBrief')),
        h('ul', { className: 'dpt-tb-items' }, ...items.map(item => h('li', { key: item.id, className: 'dpt-tb-item', 'data-status': item.status },
          h('span', { className: 'dpt-tb-id' }, item.id), h('span', { className: 'dpt-tb-text' }, item.text)))));
    }

    /** The 特点卡片 view's first group: this conversation's task. */
    function TaskProjectSection({ useProjection, form, t }) {
      const state = projectionValue(useProjection, 'deepPtcTask');
      const cardsState = projectionValue(useProjection, 'deepPtcCards');
      const brief = projectionValue(useProjection, 'deepPtcBrief');
      const features = useFeatures(form);
      if (!state && !brief) return null;
      const exec = describeTaskExecution(state, cardsState, features);
      const items = liveItems(state);
      const draft = state?.draft?.items ?? [];
      const status = state?.status ?? 'none';
      return h('section', { className: 'dpt-pv-group', 'aria-label': t('taskTitle') },
        h('h3', { className: 'dpt-pv-group-title' }, t('taskTitle'),
          h('span', { className: 'dpt-pv-tally' }, STATUS_KEY[status] ? t(STATUS_KEY[status]) : t('taskThisConversation')),
          exec.hasHold || exec.isStopped ? execBadge(exec, t) : null),
        exec.hasHold && exec.holdReason ? h('p', { className: 'dpt-pv-warn' }, tf(t, 'taskHoldReason', { reason: exec.holdReason })) : null,
        items.length > 0 ? h('div', { className: 'dpt-cc dpt-tb', 'data-readonly': '' },
          h('header', { className: 'dpt-cc-head' }, h('div', { className: 'dpt-cc-titles' },
            h('span', { className: 'dpt-cq-kicker' }, tf(t, 'taskVersion', { v: state.current })),
            h('span', { className: 'dpt-cc-title' }, state.title))),
          h(ItemGroups, { items, t }))
          : draft.length > 0 ? h('div', { className: 'dpt-cc dpt-tb', 'data-readonly': '' },
            h('header', { className: 'dpt-cc-head' }, h('div', { className: 'dpt-cc-titles' },
              h('span', { className: 'dpt-cq-kicker' }, t('taskDraft')), h('span', { className: 'dpt-cc-title' }, state.title))),
            h(ItemGroups, { items: draft, t }))
          : h('p', { className: 'dpt-pv-empty-line' }, t('taskNone')),
        state ? h(History, { state, t }) : null,
        h(LegacyBrief, { brief, t }));
    }

    /** A task brief record of an older release in the chat: a read-only marker. */
    function LegacyBriefInline({ t }) {
      return h('p', { className: 'dpt-cc-stub', role: 'note' }, t('taskLegacyInline'));
    }

    return { TASK_CONTROL_COMMAND_NAME, TaskDock, TaskControlBanner, TaskProjectSection, LegacyBriefInline };
  }
  const { TASK_CONTROL_COMMAND_NAME, TaskDock, TaskControlBanner, TaskProjectSection, LegacyBriefInline } = createTaskPanel({ React, h, tf, projectionValue, useFeatures, ItemGroups, commandError, waitingVersions });
  function runTaskControlCommand(child, sessionId, payload) {
    const execute = child.remote?.commands?.execute;
    if (typeof execute !== 'function') return Promise.resolve({ ok: false, error: { message: 'unavailable' } });
    return execute(sessionId, `/${TASK_CONTROL_COMMAND_NAME} ` + JSON.stringify({ ...payload, sessionId, via: payload?.via ?? 'panel' }), []);
  }
  // The task brief's command (2.8.1 and earlier) leaves rows in older logs; they stay hidden.
  const BRIEF_COMMAND_NAME = 'deep-ptc-brief';

  // The execution environment for Deep PTC sessions created from now on. It writes the same host
  // settings form as the plugin settings page; a session keeps the environment it was created with.
  const ENV_SHORT = { auto: 'envAuto', wsl: 'WSL', powershell: 'PowerShell', zsh: 'Zsh', bash: 'Bash' };
  const NO_FORM = { status: 'unavailable' };
  const noSubscribe = () => () => {};
  const noSnapshot = () => NO_FORM;
  const allowedEnvironments = platform => platform === 'win32' ? ['auto', 'wsl', 'powershell', 'bash'] : ['auto', 'zsh', 'bash'];
  const effectiveEnvironment = (environment, platform) => environment !== 'auto' ? environment
    : platform === 'win32' ? 'powershell' : platform === 'darwin' ? 'zsh' : 'bash';
  const envLabel = (value, t) => value === 'auto' ? t('envAuto') : ENV_SHORT[value] ?? value;
  // The sections of the Deep PTC side panel: tool state, execution environment, background jobs, output
  // files, SSH, deep creative mode with the virtual DSH, project cards with their scope tree, and deep
  // sleep. side-panel.js arranges them.
  function createPanelSections({ React, h, tf, commandCode, stripCode, commandText, HOST, PLUGIN, SkillSwitch, commandError, useFormValue, allowedEnvironments, effectiveEnvironment, envLabel, shellLabel, useSettingsForm, projectionValue, openConversationTab }) {
    function ToolStateControls({ sessionId, useProjection, reset, t }) {
      const [busy, setBusy] = React.useState(false);
      const [message, setMessage] = React.useState(null);
      const generation = React.useRef(0);
      React.useEffect(() => { generation.current++; setBusy(false); setMessage(null); return () => { generation.current++; }; }, [sessionId]);
      let preset, state;
      try {
        if (typeof useProjection !== 'function') return null;
        preset = useProjection('agentPreset');
        state = useProjection('deepPtcTools');
      } catch { return null; }
      if (preset !== 'evolve-ptc') return null;
      // The failure list needs the tool-state projection; the reset command does not.
      const failed = state && typeof state === 'object' ? state.report?.tools ?? [] : [];
      async function reload() {
        const current = generation.current;
        setBusy(true); setMessage(null);
        try {
          const outcome = await reset();
          if (current !== generation.current) return;
          if (outcome?.ok === false) throw new Error(outcome.error?.message);
          const reply = outcome?.ok === true ? outcome.value : outcome;
          if (reply === undefined) {
            setMessage({ key: 'toolResetFailed', reason: 'toolResetUnavailable' });
            return;
          }
          const result = reply?.result ?? reply;
          if (result?.kind !== 'success') throw new Error(result?.text);
          setMessage({ key: 'toolResetDone' });
        } catch (error) {
          if (current === generation.current) {
            const detail = String(error?.message ?? error ?? '').slice(0, 220);
            setMessage({ key: 'toolResetFailed', detail });
          }
        }
        finally { if (current === generation.current) setBusy(false); }
      }
      return h('section', { className: 'dpt-side-section dpt-side-tools', 'aria-label': t('toolsSection'), 'data-compact': failed.length || message ? undefined : '' },
        h('div', { className: 'dpt-side-label' }, h('span', null, t('toolsSection')),
          h('span', { className: 'dpt-side-tail' },
            h('span', { className: 'dpt-side-hint', 'data-tone': failed.length ? 'warn' : 'ok' }, failed.length ? `${t('toolFailures')} ${failed.length}` : t('toolsOk')),
            h('button', { type: 'button', className: 'dpt-link', onClick: reload, disabled: busy, title: t('toolResetHint'), 'aria-label': t('toolReset'), 'aria-busy': busy },
              busy ? t('toolResetBusy') : t('toolResetShort')))),
        failed.length ? h('div', { className: 'dpt-tool-failures', role: 'status' },
          h('p', null, t('toolFailureHint')),
          h('ul', null, ...failed.map(row => h('li', { key: row.name }, h('code', null, row.name), ` — ${row.provider}`)))) : null,
        message ? h('p', { className: 'dpt-side-note', role: 'status', 'data-tone': message.key === 'toolResetDone' ? 'ok' : 'error' },
          [t(message.key), message.reason ? t(message.reason) : commandText(message.detail, t)].filter(Boolean).join(' ')) : null);
    }

    function EnvironmentSection({ form, t }) {
      const state = useSettingsForm(form);
      const [saving, setSaving] = React.useState(false);
      const [message, setMessage] = React.useState(null);
      const [distribution, setDistribution] = React.useState(undefined);
      const [bashPath, setBashPath] = React.useState(undefined);
      if (!form || state.status === 'unavailable') return null;
      if (state.status !== 'ready' || !state.value) return h('section', { className: 'dpt-side-section' }, h('p', { className: 'dpt-side-note' }, t('loading')));
      const value = state.value;
      const platform = value.hostPlatform;
      const environment = value.environment ?? 'auto';
      const editingBash = platform === 'win32' && (environment === 'bash' || bashPath !== undefined);
      const bashDraft = bashPath ?? value.shellExecutable ?? '';
      const effective = effectiveEnvironment(environment, platform);
      const choices = (Array.isArray(value.shellChoices) ? value.shellChoices : []).filter(item => item && typeof item.id === 'string');
      const disabled = !state.writable || saving;
      const savedDistribution = value.wslDistribution ?? '';
      const draft = distribution ?? savedDistribution;
      async function save(ops, label) {
        setSaving(true); setMessage(null);
        try {
          const ok = await form.mutate(ops, form.getSnapshot().revision);
          if (!ok) throw new Error('rejected');
          setMessage({ tone: 'ok', label });
          return true;
        } catch {
          setMessage({ tone: 'error' });
          return false;
        } finally { setSaving(false); }
      }
      function choose(next) {
        if (platform === 'win32' && next === 'bash') {
          if (environment !== 'bash') setBashPath('');
          setMessage(null);
          return;
        }
        setBashPath(undefined);
        if (next === environment) return;
        const family = effectiveEnvironment(next, platform);
        const current = choices.find(item => item.id === value.shellExecutable);
        const ops = [{ op: 'set', path: ['environment'], value: next }];
        // A shell picked for another family would not apply; fall back to the official lookup.
        if (value.shellExecutable && current?.family !== family) ops.push({ op: 'set', path: ['shellExecutable'], value: '' });
        void save(ops, next === 'auto' ? { key: 'envAuto' } : envLabel(next, t));
      }
      async function saveDistribution(event) {
        event?.preventDefault?.();
        const next = draft.trim();
        if (next === savedDistribution) { setDistribution(undefined); return; }
        if (await save([{ op: 'set', path: ['wslDistribution'], value: next }], next ? `WSL (${next})` : 'WSL')) setDistribution(undefined);
      }
      async function saveBash(event) {
        event.preventDefault();
        const next = bashDraft.trim();
        if (!next || (environment === 'bash' && next === value.shellExecutable)) return;
        if (await save([{ op: 'set', path: ['environment'], value: 'bash' },
          { op: 'set', path: ['shellExecutable'], value: next }], 'Bash')) setBashPath(undefined);
      }
      const familyChoices = choices.filter(item => item.family === effective);
      let note;
      if (message?.tone === 'error') note = t('envFailed');
      else if (message) {
        const label = message.label;
        const env = typeof label === 'string' ? label : label.key ? t(label.key) : shellLabel(label.shell, t);
        note = tf(t, 'envSaved', { env });
      } else if (!state.writable) note = t('readOnly');
      else if (environment === 'auto') note = tf(t, 'envAutoNow', { env: envLabel(effective, t) });
      return h('section', { className: 'dpt-side-section', 'aria-label': t('environment') },
        h('div', { className: 'dpt-side-label' }, h('span', null, t('environment')), h('span', { className: 'dpt-side-hint', title: t('envThisSession') }, t('envForNew'))),
        h('div', { className: 'dpt-seg', role: 'radiogroup', 'aria-label': t('environment') },
          ...allowedEnvironments(platform).map(option => h('button', { key: option, type: 'button', role: 'radio', className: 'dpt-seg-btn',
            'aria-checked': option === (editingBash ? 'bash' : environment), disabled,
            title: t(platform === 'win32' && option === 'bash' ? 'windowsBash' : option),
            onClick: () => choose(option) }, envLabel(option, t)))),
        editingBash ? h(React.Fragment, null,
          h('form', { className: 'dpt-field', onSubmit: saveBash },
            h('input', { className: 'dpt-input', value: bashDraft, disabled, placeholder: t('bashPath'), 'aria-label': t('bashPath'),
              onChange: event => { setBashPath(event.target.value); setMessage(null); } }),
            (environment !== 'bash' || bashDraft.trim() !== value.shellExecutable)
              ? h('button', { type: 'submit', className: 'dpt-btn', disabled: disabled || !bashDraft.trim() }, t('save')) : null),
          h('p', { className: 'dpt-side-note' }, t('bashPathHint'))) : null,
        !editingBash && effective === 'wsl' ? h('form', { className: 'dpt-field', onSubmit: saveDistribution },
          h('input', { className: 'dpt-input', value: draft, disabled, placeholder: t('envDefaultDistribution'), 'aria-label': t('distribution'),
            title: t('distributionHint'), onChange: event => { setDistribution(event.target.value); setMessage(null); } }),
          draft.trim() !== savedDistribution ? h('button', { type: 'submit', className: 'dpt-btn', disabled }, t('save')) : null) : null,
        !editingBash && effective !== 'wsl' && familyChoices.length > 0 ? h('div', { className: 'dpt-field' },
          h('select', { className: 'dpt-select', value: value.shellExecutable ?? '', disabled, 'aria-label': t('shell'), title: t('shellHint'),
            onChange: event => { const item = familyChoices.find(choice => choice.id === event.target.value);
              void save([{ op: 'set', path: ['shellExecutable'], value: event.target.value }], item ? { shell: item.label } : { key: 'shellAuto' }); } },
          h('option', { value: '' }, t('shellAuto')), ...familyChoices.map(item => h('option', { key: item.id, value: item.id }, shellLabel(item.label, t))))) : null,
        note ? h('p', { className: 'dpt-side-note', role: 'status', 'data-tone': message?.tone }, note) : null);
    }

    // Most jobs are commands that settle in well under a second (half of them in a real session took
    // under 0.5 s). Listing each one made the panel jump on every command, so the list holds only jobs
    // that run long enough to matter, keeps a finished row briefly in place, and leaves the counts to
    // the section header, which never changes height.
    const JOB_SHOW_AFTER = 1500;

    const JOB_LINGER = 4000;

    const JOB_ROWS = 4;

    const JOB_MEMORY = 40;

    const LIVE_JOB = new Set(['running', 'stopping']);

    const JOB_STATUS = new Map([
      ['running', 'jobRunning'], ['stopping', 'jobStopping'], ['completed', 'jobCompleted'],
      ['killed', 'jobKilled'], ['failed', 'jobFailed'], ['ended', 'jobEnded'],
    ]);

    /**
     * What one panel view knows about this session's jobs. The desktop roster drops a job the moment it
     * settles, and its timestamps come from another clock, so the view keeps its own record:
     *   jobs   the last row of every job seen (a live job that leaves the roster becomes `ended`);
     *   ended  when this view saw a live job stop running, on the view's clock;
     *   shown  the jobs that already had a row, which keep it until they leave.
     */

    function jobMemory() {
      return { jobs: new Map(), ended: new Map(), shown: new Set() };
    }

    function rememberJobs(memory, roster, now) {
      const incoming = new Set();
      for (const job of roster ?? []) {
        incoming.add(job.id);
        const before = memory.jobs.get(job.id);
        if (!LIVE_JOB.has(job.status) && before !== undefined && LIVE_JOB.has(before.status)) memory.ended.set(job.id, now);
        memory.jobs.set(job.id, job);
      }
      for (const [id, job] of memory.jobs) {
        if (incoming.has(id) || !LIVE_JOB.has(job.status)) continue;
        memory.jobs.set(id, { ...job, status: 'ended' });
        memory.ended.set(id, now);
      }
      const settled = [...memory.jobs.values()].filter(job => !LIVE_JOB.has(job.status));
      for (const job of settled.slice(0, Math.max(0, settled.length - JOB_MEMORY))) {
        memory.ended.delete(job.id); memory.jobs.delete(job.id); memory.shown.delete(job.id);
      }
      return [...memory.jobs.values()];
    }

    /** The jobs to list, in start order so rows keep their place, and the counts for the header. */

    function jobRows(memory, now) {
      const known = [...memory.jobs.values()].filter(job => JOB_STATUS.has(job.status));
      const live = known.filter(job => LIVE_JOB.has(job.status));
      const settled = known.filter(job => !LIVE_JOB.has(job.status));
      const endedAt = job => memory.ended.get(job.id) ?? job.finishedAt ?? 0;
      const lingering = job => memory.ended.has(job.id) && now - memory.ended.get(job.id) < JOB_LINGER;
      const long = job => job.status === 'stopping' || now - job.startedAt >= JOB_SHOW_AFTER;
      const shown = [...live.filter(job => memory.shown.has(job.id) || long(job)),
        ...settled.filter(job => memory.shown.has(job.id) && lingering(job))].sort((left, right) => left.startedAt - right.startedAt);
      const recent = [...settled].sort((left, right) => endedAt(right) - endedAt(left));
      // The clock runs while a job is live or a finished row is still in place.
      const ticking = live.length > 0 || settled.some(job => memory.shown.has(job.id) && lingering(job));
      return { live, settled, failed: settled.filter(job => job.status === 'failed').length, shown, recent, ticking };
    }

    function useClock(active, interval = 500) {
      const [now, setNow] = React.useState(() => Date.now());
      React.useEffect(() => {
        if (!active) return undefined;
        setNow(Date.now());
        const timer = setInterval(() => setNow(Date.now()), interval);
        return () => clearInterval(timer);
      }, [active, interval]);
      return now;
    }

    function BackgroundJobs({ jobs: roster, t }) {
      const [open, setOpen] = React.useState(false);
      const memory = React.useRef(null);
      memory.current ??= jobMemory();
      rememberJobs(memory.current, roster, Date.now());
      // A first look at the current time decides whether the clock needs to run at all.
      const now = useClock(jobRows(memory.current, Date.now()).ticking);
      const { live, settled, failed, shown, recent } = jobRows(memory.current, now);
      for (const job of shown) memory.current.shown.add(job.id);
      const row = job => {
        const label = String(job.label || job.kind || job.id).split('\n')[0];
        return h('li', { key: job.id, className: 'dpt-job', 'data-state': job.status },
          h('span', { className: 'dpt-agent-dot', 'aria-hidden': 'true' }),
          h('span', { className: 'dpt-agent-name', title: job.label || label }, label),
          h('span', { className: 'dpt-agent-duration' }, t(JOB_STATUS.get(job.status))));
      };
      const title = t('jobsTitle');
      const counts = [live.length ? tf(t, 'jobsRunningCount', { count: live.length }) : '', settled.length ? tf(t, 'jobsDoneCount', { count: settled.length }) : '']
        .filter(Boolean).join(' · ');
      const visible = shown.slice(0, JOB_ROWS);
      return h('section', { className: 'dpt-side-section dpt-side-jobs', 'aria-label': title, 'data-compact': visible.length || open ? undefined : '' },
        h('div', { className: 'dpt-side-label' }, h('span', null, title),
          h('span', { className: 'dpt-side-tail' },
            failed ? h('span', { className: 'dpt-side-hint', 'data-tone': 'warn' }, tf(t, 'jobsFailedCount', { count: failed })) : null,
            settled.length ? h('button', { type: 'button', className: 'dpt-link dpt-side-count', 'aria-expanded': open, title: t(open ? 'jobsHideRecent' : 'jobsShowRecent'),
              onClick: () => setOpen(!open) }, counts)
              : h('span', { className: 'dpt-side-hint', title: counts ? undefined : t('jobsEmpty') }, counts || t('sideNone')))),
        visible.length ? h('ul', { className: 'dpt-jobs-list' }, ...visible.map(row),
          shown.length > visible.length ? h('li', { className: 'dpt-jobs-more' }, tf(t, 'jobsMore', { count: shown.length - visible.length })) : null) : null,
        open && recent.length ? h('ul', { className: 'dpt-jobs-list dpt-jobs-recent', 'aria-label': t('jobsShowRecent') }, ...recent.slice(0, 6).map(row)) : null);
    }

    // Desktop RCs expose the jobs roster through a dedicated service. Other hosts include it in sessions.
    function LiveBackgroundJobs({ sessionId, useJobs, watchJobs, t }) {
      const jobs = useJobs(state => state.rows[sessionId]);
      React.useEffect(() => watchJobs(sessionId), [sessionId, watchJobs]);
      return h(BackgroundJobs, { jobs, t });
    }

    // Output files: newest first, at most three positions, and overflow takes one of them.
    const OUTPUT_PREVIEW_LIMIT = 3;

    const fileName = path => String(path).split(/[\\/]/u).filter(Boolean).at(-1) ?? String(path);

    function openOutputFile(sessionId, path) {
      // Use the same session-scoped resource address as the host's deliverable cards.
      const segment = value => encodeURIComponent(value).replace(/%3A/giu, ':');
      const normalized = path.replace(/\\/gu, '/').replace(/^(?:\.\/)+/u, '');
      const address = `dsh-resource://file/session/${segment(sessionId)}/${normalized.split('/').map(segment).join('/')}`;
      const sidebar = HOST.ctx?.get?.('sidebarRight');
      if (typeof sidebar?.openResourceIn === 'function') return sidebar.openResourceIn(sessionId, address);
      if (typeof sidebar?.openResource === 'function') return sidebar.openResource(address);
      throw new Error('File preview is unavailable');
    }

    function OutputsSection({ sessionId, outputs, t }) {
      const [failed, setFailed] = React.useState(false);
      React.useEffect(() => setFailed(false), [sessionId]);
      async function open(path) {
        setFailed(false);
        try { await openOutputFile(sessionId, path); } catch { setFailed(true); }
      }
      const rows = Array.isArray(outputs) ? outputs : [];
      const overflow = rows.length > OUTPUT_PREVIEW_LIMIT;
      const visible = rows.slice(0, overflow ? OUTPUT_PREVIEW_LIMIT - 1 : OUTPUT_PREVIEW_LIMIT);
      const hidden = overflow ? rows.slice(visible.length) : [];
      const row = item => h('li', { key: item.path },
        h('button', { type: 'button', className: 'dpt-file dpt-file-open', 'data-kind': item.kind, title: item.path,
          onClick: () => { void open(item.path); } },
        h('span', { className: 'dpt-file-name' }, fileName(item.path)),
        h('span', { className: 'dpt-file-meta' }, item.kind === 'presented' ? t('outputPresented') : tf(t, 'outputTurn', { turn: item.turn }))));
      const title = t('outputsTitle');
      return h('section', { className: 'dpt-side-section dpt-side-files', 'aria-label': title, 'data-compact': rows.length || failed ? undefined : '' },
        h('div', { className: 'dpt-side-label' }, h('span', null, title),
          h('span', { className: 'dpt-side-hint', title: rows.length ? undefined : t('outputsEmpty') }, rows.length ? String(rows.length) : t('sideNone'))),
        rows.length ? h('ul', { className: 'dpt-files' }, ...visible.map(row),
          hidden.length ? h('li', { className: 'dpt-files-more' },
            h('details', null, h('summary', null, tf(t, 'outputsMore', { count: hidden.length })),
              h('ul', { className: 'dpt-files' }, ...hidden.map(row)))) : null) : null,
        failed ? h('p', { className: 'dpt-side-note', role: 'status' }, t('outputOpenFailed')) : null);
    }

    // SSH: the configured host aliases and the hosts this conversation reached, most recent first.
    function SshSection({ form, ssh, t }) {
      const settings = useSettingsForm(form);
      const [copyStatus, setCopyStatus] = React.useState();
      const configured = settings.status === 'ready' && Array.isArray(settings.value?.sshHosts) ? settings.value.sshHosts : [];
      const client = settings.status === 'ready' ? settings.value?.sshClient : undefined;
      const used = Array.isArray(ssh) ? ssh : [];
      const names = new Set(used.map(row => row.host));
      const rows = [...used.map(row => ({ host: row.host, used: row, config: configured.find(item => item.alias === row.host) })),
        ...configured.filter(item => !names.has(item.alias)).map(item => ({ host: item.alias, config: item }))];
      const endpoint = config => config ? [config.user ? `${config.user}@` : '', config.hostName || '', config.port && config.port !== '22' ? `:${config.port}` : ''].join('') : '';
      async function copyHost(item, go) {
        const config = item.config;
        let text;
        if (go) {
          text = tf(t, 'sshGoDetails', { host: config?.hostName || item.host, port: config?.port || '22',
            user: config?.user || t('sshUserNeeded'), alias: item.host });
        } else {
          const value = settings.value;
          const powershell = effectiveEnvironment(value?.environment ?? 'auto', value?.hostPlatform) === 'powershell';
          const quoteEscape = powershell ? "''" : "'\\''";
          const host = "'" + item.host.replaceAll("'", quoteEscape) + "'";
          text = `ssh -o BatchMode=yes -o ConnectTimeout=10 -o ConnectionAttempts=1 -- ${host} hostname`;
        }
        try {
          await navigator.clipboard.writeText(text);
          setCopyStatus('sshCopied');
        } catch { setCopyStatus('sshCopyFailed'); }
      }
      const title = t('sshTitle');
      return h('section', { className: 'dpt-side-section dpt-side-ssh', 'aria-label': title, 'data-compact': rows.length || copyStatus ? undefined : '' },
        h('div', { className: 'dpt-side-label' }, h('span', null, title),
          h('span', { className: 'dpt-side-hint', 'data-tone': client === '' ? 'warn' : undefined, title: client === '' ? undefined : rows.length ? t('sshHint') : t('sshEmpty') },
            client === '' ? t('sshNoClient') : rows.length ? t('sshHint') : t('sshNone'))),
        rows.length ? h('ul', { className: 'dpt-files' }, ...rows.slice(0, 8).map(item => h('li', { key: item.host },
          h('div', { className: 'dpt-file dpt-host',
          'data-state': item.used ? (item.used.ok ? 'ok' : 'failed') : 'idle', title: endpoint(item.config) || item.host },
          h('span', { className: 'dpt-agent-dot', 'aria-hidden': 'true' }),
          h('span', { className: 'dpt-file-name' }, item.host),
          h('span', { className: 'dpt-file-meta' }, item.used
            ? tf(t, item.used.ok ? 'sshUsed' : 'sshFailed', { count: item.used.count, turn: item.used.turn })
            : endpoint(item.config) || t('sshConfigured'))),
          h('div', { className: 'dpt-ssh-actions' },
            h('button', { type: 'button', className: 'dpt-link', onClick: () => { void copyHost(item, false); } }, t('sshCopy')),
            h('button', { type: 'button', className: 'dpt-link', onClick: () => { void copyHost(item, true); } }, t('sshGoCopy')))))) : null,
        copyStatus ? h('p', { className: 'dpt-side-note', role: 'status' }, t(copyStatus)) : null);
    }

    // Deep creative mode in one place: the switch, and the virtual DSH with a status card the panel
    // keeps current by itself (lib/virtual-dsh.mjs). Nothing here reaches the chat or the model.
    function CreativeSection({ runCreative, runVirtual, useProjection, t }) {
      const state = projectionValue(useProjection, 'deepPtcCreative');
      const [busy, setBusy] = React.useState(false);
      const [message, setMessage] = React.useState(null);
      // A subagent conversation gets no switch; the layer also refuses the command there.
      if (state?.subagent === true || typeof runCreative !== 'function') return null;
      const on = state?.on === true;
      async function toggle(next) {
        if (busy) return;
        setBusy(true);
        setMessage(null);
        try {
          const outcome = await runCreative({ action: next ? 'on' : 'off' });
          if (outcome?.ok === false) throw new Error(outcome.error?.message);
          const reply = outcome?.ok === true ? outcome.value : outcome;
          const result = reply?.result ?? reply;
          if (result?.kind === 'error') throw new Error(result.text);
        } catch (error) { setMessage(String(error?.message ?? error).slice(0, 180)); }
        finally { setBusy(false); }
      }
      return h('section', { className: 'dpt-side-section dpt-side-creative', 'aria-label': t('creativeSwitch'), 'data-on': on ? '' : undefined },
        h('div', { className: 'dpt-side-label' }, h('span', { title: t('creativeHint') }, t('creativeSwitch')),
          h(SkillSwitch, { on, label: t('creativeSwitch'), disabled: busy, onChange: next => { void toggle(next); } })),
        message ? h('p', { className: 'dpt-side-note', role: 'alert', 'data-tone': 'error' }, message) : null,
        on && typeof runVirtual === 'function' ? h(VirtualDshCard, { runVirtual, useProjection, t }) : null);
    }

    const VIRTUAL_BUSY = ['preparing', 'installing', 'adding package', 'starting', 'restarting', 'stopping'];

    function VirtualDshCard({ runVirtual, useProjection, t }) {
      // The server pushes every change through this projection, whoever started the virtual DSH; the
      // command answer only fills in until the first push arrives.
      const pushed = projectionValue(useProjection, 'deepPtcVirtual')?.status;
      const [answered, setStatus] = React.useState({ state: 'unknown' });
      const status = pushed && pushed.state !== 'unknown' ? pushed : answered;
      const [pending, setPending] = React.useState(false);
      const wantOpen = React.useRef(false);
      const call = React.useCallback(async payload => {
        let result;
        try { result = await runVirtual(payload); } catch (error) { setStatus({ state: 'failed', error: String(error?.message ?? error) }); return; }
        const text = (result?.value?.result ?? result?.value)?.text;
        if (commandCode(text) === 'virtual') { try { setStatus(JSON.parse(stripCode(text))); return; } catch { /* below */ } }
        setStatus({ state: 'failed', error: commandError(result, t) ?? stripCode(text) });
      }, [runVirtual, t]);
      // One status call subscribes this conversation; later changes arrive as pushes.
      React.useEffect(() => { void call({ op: 'status' }); }, [call]);
      const open = React.useCallback(() => {
        if (!status.url) return;
        try { HOST.ctx?.get?.('sidebarRight')?.openTab('browser', { params: { url: status.url } }); }
        catch (error) { console.warn(`[${PLUGIN}] virtual DSH did not open:`, error); }
      }, [status.url]);
      // A start from this card opens the sidebar once the virtual DSH is ready.
      React.useEffect(() => { if (status.state === 'running' && wantOpen.current) { wantOpen.current = false; open(); } }, [status.state, open]);
      const act = async payload => { setPending(true); try { await call(payload); } finally { setPending(false); } };
      const state = status.state ?? 'unknown';
      const running = state === 'running';
      const busy = pending || VIRTUAL_BUSY.includes(state);
      return h('div', { className: 'dpt-virtual', 'data-state': state, 'aria-label': t('virtualTitle') },
        h('div', { className: 'dpt-virtual-head' },
          h('span', { className: 'dpt-virtual-dot', 'data-state': state, 'aria-hidden': 'true' }),
          h('span', { className: 'dpt-virtual-title', title: t('virtualHint') }, t('virtualTitle'))),
        state === 'failed' && status.error ? h('p', { className: 'dpt-virtual-error', role: 'alert' }, String(status.error).slice(0, 300)) : null,
        h('div', { className: 'dpt-side-buttons' },
          running ? h('button', { type: 'button', className: 'dpt-btn', 'data-primary': '', onClick: open }, t('virtualOpen'))
            : h('button', { type: 'button', className: 'dpt-btn', disabled: busy, title: t('virtualHint'), onClick: () => { wantOpen.current = true; void act({ op: 'start' }); } }, t('virtualStart')),
          running || (busy && state !== 'stopping') ? h('button', { type: 'button', className: 'dpt-btn', disabled: pending || state === 'stopping',
            onClick: () => { wantOpen.current = false; void act({ op: 'stop' }); } }, t('virtualStop')) : null));
    }

    // Project cards from the panel: open the editor (the model is not involved), or ask the model to
    // guide setup in the main conversation (first setup or further setup; it asks with question cards).
    function ProjectSection({ sessionId, useProjection, reply, runProject, form, t }) {
      const enabled = useFormValue(form, 'projectCards') !== false;
      const project = projectionValue(useProjection, 'deepPtcProject');
      const [note, setNote] = React.useState();
      if (!enabled) return null;
      const cards = Array.isArray(project?.cards) ? project.cards : [];
      const settings = cards.filter(card => card.kind === 'setting').length;
      const pending = Array.isArray(project?.proposals) ? project.proposals.length : 0;
      const status = cards.length === 0 ? t('projectPanelNone') : tf(t, 'projectPanelCount', { count: settings, records: cards.length - settings });
      const openEditor = () => {
        setNote(undefined);
        void openConversationTab(sessionId, tab => tab.textContent.trim() === t('projectTab'))
          .then(opened => { if (!opened) setNote(t('projectPanelNoTab')); });
      };
      const guide = async () => {
        setNote(undefined);
        // The server tells the model in its structured form; an older server leaves it to this text.
        const asked = typeof runProject === 'function' ? await runProject({ op: 'ask', kind: cards.length === 0 ? 'guide-first' : 'guide-more' }).catch(() => undefined) : undefined;
        const notified = commandCode((asked?.value?.result ?? asked?.value)?.text) === 'notified';
        const sent = notified || (typeof reply === 'function' ? await reply(t(cards.length === 0 ? 'projectMsgGuideFirst' : 'projectMsgGuideMore')) : false);
        if (sent === false) { setNote(t('cardReplyFailed')); return; }
        // The guidance happens in the main conversation: show it there.
        openConversationTab(sessionId, (tab, index) => index === 0);
        setNote(t('projectPanelGuideSent'));
      };
      return h('section', { className: 'dpt-side-section dpt-side-project', 'aria-label': t('projectTab') },
        h('div', { className: 'dpt-side-label' }, h('span', null, t('projectTab')),
          h('span', { className: 'dpt-side-hint', 'data-tone': pending > 0 ? 'warn' : undefined, title: status },
            pending > 0 ? tf(t, 'projectPanelPending', { count: pending }) : cards.length === 0 ? t('sideNone') : status)),
        h('div', { className: 'dpt-side-buttons' },
          h('button', { type: 'button', className: 'dpt-btn', title: t('projectPanelEditHint'), onClick: openEditor }, t('projectPanelEdit')),
          h('button', { type: 'button', className: 'dpt-btn', title: t('projectPanelGuideHint'), onClick: () => { void guide(); } },
            t(cards.length === 0 ? 'projectPanelGuideFirst' : 'projectPanelGuideMore'))),
        note ? h('p', { className: 'dpt-side-note', role: 'status' }, note) : null,
        project?.workspaceTitle ? h('p', { className: 'dpt-side-note' }, project.workspaceTitle) : null);
    }

    // One conversation's environment, subagents, jobs, outputs, SSH and tool state.
    // Deep sleep mode: the same switch and label row as Deep creative mode. Turning it on only arms the
    // mode; the model asks the batch and the user's confirmation starts the run.
    function DeepSleepSection({ sessionId, useProjection, runSleep, compact, t }) {
      const state = projectionValue(useProjection, 'deepPtcSleep');
      const [busy, setBusy] = React.useState(false);
      const [message, setMessage] = React.useState();
      const on = state?.on === true;
      const locked = on && (state.taskOpen || state.phase === 'running');
      const ready = typeof runSleep === 'function' && !locked;
      async function toggle(next) {
        if (!ready) return;
        setBusy(true);
        setMessage(undefined);
        try {
          const outcome = await runSleep({ action: next ? 'on' : 'off' });
          if (outcome?.ok === false) throw new Error(outcome.error?.message);
          const reply = outcome?.ok === true ? outcome.value : outcome;
          const result = reply?.result ?? reply;
          if (result?.kind === 'error') throw new Error(result.text);
        } catch (error) {
          setMessage(String(error?.message ?? error).slice(0, 180));
        } finally {
          setBusy(false);
        }
      }
      const hint = locked ? 'sleepLocked' : state?.taskOpen ? 'sleepRestore' : compact ? 'sleepNeedsConfirmation' : 'sleepHintOff';
      return h('section', { className: 'dpt-side-section dpt-side-sleep', 'aria-label': t('sleepSection'), 'data-on': on ? '' : undefined },
        h('div', { className: 'dpt-side-label' }, h('span', null, t('sleepSection')),
          h(SkillSwitch, { on, label: t('sleepSection'), disabled: busy || !ready, onChange: next => { void toggle(next); } })),
        h('p', { className: 'dpt-side-note', title: compact ? t('sleepHintOff') : undefined }, t(hint)),
        message ? h('p', { className: 'dpt-side-note', role: 'alert', 'data-tone': 'error' }, message) : null);
    }

    return { ToolStateControls, EnvironmentSection, BackgroundJobs, LiveBackgroundJobs, OutputsSection, SshSection, CreativeSection, ProjectSection, DeepSleepSection };
  }
  const { ToolStateControls, EnvironmentSection, BackgroundJobs, LiveBackgroundJobs, OutputsSection, SshSection, CreativeSection, ProjectSection, DeepSleepSection } = createPanelSections({ React, h, tf, commandCode, stripCode, commandText, HOST, PLUGIN, SkillSwitch, commandError, useFormValue, allowedEnvironments, effectiveEnvironment, envLabel, shellLabel, useSettingsForm, projectionValue, openConversationTab });

  function shellLabel(label, t) {
    if (label === 'PowerShell 7 Preview') return t('shellPreview');
    if (label === 'PowerShell 7 (Microsoft Store)') return t('shellStore');
    const system = /^(bash|zsh) \(system\)$/u.exec(label);
    return system ? tf(t, 'shellSystem', { name: system[1] }) : label;
  }

  // The Deep PTC preset's name, description and status (safe mode, official shell) in the DSH display
  // language wherever the host lists presets. The server publishes them language-neutral.
  function createPresetLabels({ React, h, tf }) {
    // Only slots that show one entry are localized here. The settings page lists every entry of
    // settings.section, so Deep PTC has its own page instead of a second Agent presets entry.
    const PRESET_LABEL_SLOTS = [
      ['conversation.hero.agentPreset', undefined, 'useAgentPresetSeat', 'options'],
      ['conversation.session.header.actions', 'agent-preset', 'useAgentPresets', 'options'],
    ];

    // The host publishes `Deep PTC · <status>` (presetDescription in lib/model.mjs), readable as is in
    // any language. This reads the status back so the picker can show it in the active language.
    const STATUS_PREFIX = 'Evolve PTC · ';

    const SAFE_LABEL = '安全模式 Safe mode';

    const OFFICIAL_LABEL = '官方 Shell Official shell';

    function presetStatus(description) {
      if (typeof description !== 'string' || !description.startsWith(STATUS_PREFIX)) return undefined;
      const text = description.slice(STATUS_PREFIX.length);
      if (text.startsWith(SAFE_LABEL)) return { kind: 'safe', reason: text.slice(SAFE_LABEL.length).replace(/^:\s*/u, '') };
      if (text === OFFICIAL_LABEL) return { kind: 'official' };
      const environment = /^(WSL|PowerShell|Zsh|Bash)(?: \((.+)\))?$/u.exec(text);
      return environment ? { kind: 'environment', label: environment[1], distribution: environment[2] } : undefined;
    }

    function translatedPreset(row, t) {
      if (row?.id !== 'evolve-ptc') return row;
      const status = presetStatus(row.description);
      let line;
      if (status?.kind === 'safe') line = status.reason ? tf(t, 'presetSafeReason', { reason: status.reason }) : t('presetSafeMode');
      else if (status?.kind === 'official') line = tf(t, 'presetEnvironment', { env: t('presetOfficial') });
      else if (status?.kind === 'environment') line = tf(t, 'presetEnvironment', { env: status.distribution ? `${status.label} (${status.distribution})` : status.label });
      return { ...row, name: t('presetName'), description: [t('presetDescription'), line].filter(Boolean).join(' ') };
    }

    function presetSnapshotTranslator(rowsKey, t) {
      const cache = new WeakMap();
      return snapshot => {
        if (!snapshot || typeof snapshot !== 'object') return snapshot;
        if (cache.has(snapshot)) return cache.get(snapshot);
        const rows = snapshot[rowsKey];
        const error = snapshot.error;
        const hasPreset = Array.isArray(rows) && rows.some(row => row.id === 'evolve-ptc');
        const hasPresetError = error?.preset?.id === 'evolve-ptc';
        const localized = hasPreset || hasPresetError ? {
          ...snapshot,
          ...(hasPreset ? { [rowsKey]: rows.map(row => translatedPreset(row, t)) } : {}),
          ...(hasPresetError ? { error: { ...error, preset: translatedPreset(error.preset, t) } } : {}),
        } : snapshot;
        cache.set(snapshot, localized);
        return localized;
      };
    }

    // Keep the native picker and its actions. A higher-priority slot entry supplies localized
    // display snapshots only for our row, while the host owns the actual selection and preset.
    function installPresetLabels(slots, t, useLocaleRevision) {
      if (typeof slots.entriesOfSlot !== 'function' || typeof slots.entries !== 'function' || typeof slots.subscribe !== 'function') return;
      for (const [name, id, hook, rows] of PRESET_LABEL_SLOTS) {
        slots.inject(name, () => {
          let original;
          let dispose;
          const sync = () => {
            const entry = slots.entries(name).find(item => item.options?.id === id && (item.options?.priority ?? 0) === 0
              && item.locale === 'settings.agentPreset' && !item.children && !item.store && typeof item.component === 'function');
            if (entry === original) return;
            original = entry;
            dispose?.();
            dispose = undefined;
            if (!entry) return;
            function LocalizedPresetSlot(props) {
              const revision = useLocaleRevision();
              const translate = React.useMemo(() => presetSnapshotTranslator(rows, t), [revision]);
              const useRoster = props[hook];
              const useLocalizedRoster = React.useCallback((select, equal) => useRoster(
                snapshot => select(translate(snapshot)), equal), [useRoster, translate]);
              return h(entry.component, typeof useRoster === 'function' ? { ...props, [hook]: useLocalizedRoster } : props);
            }
            try {
              dispose = slots.register({ ...entry.options, name, priority: -1, locale: entry.locale, inject: entry.inject }, LocalizedPresetSlot);
            } catch { /* Another plugin may already own the presentation slot. */ }
          };
          const unsubscribe = slots.subscribe(name, sync);
          sync();
          return () => { unsubscribe(); dispose?.(); };
        });
      }
    }

    return { installPresetLabels };
  }
  const { installPresetLabels } = createPresetLabels({ React, h, tf });

  function useSettingsForm(form) {
    const subscribe = React.useCallback(listener => form ? form.subscribe(listener) : () => {}, [form]);
    const read = React.useCallback(() => form ? form.getSnapshot() : NO_FORM, [form]);
    return React.useSyncExternalStore(form ? subscribe : noSubscribe, form ? read : noSnapshot, form ? read : noSnapshot);
  }

  function projectionValue(useProjection, key) {
    try { return typeof useProjection === 'function' ? useProjection(key) : undefined; } catch { return undefined; }
  }

  // Switch this conversation to one of its view tabs (对话 / 轨迹 / 统计 / 特点卡片) by its label.
  // The host renders the tabs as role="tab" buttons; clicking one goes through its own selection.
  // Plugin views can instead sit in the host's "more views" menu beside the tab row (a portaled
  // role="menu" of role="menuitem" buttons): open it, pick the item, and close it again on a miss.
  // Resolves whether a view was selected.
  async function openConversationTab(sessionId, matches) {
    if (typeof document === 'undefined') return false;
    const root = SESSIONS.map.get(sessionId)?.el?.closest?.('[data-slot="main.conversation"]') ?? document;
    const tabs = [...root.querySelectorAll('[data-conversation-tabs] [role="tab"]')];
    const tab = tabs.find(matches);
    if (tab) { tab.click(); return true; }
    const more = root.querySelector('[data-conversation-tabs]')?.parentElement?.querySelector?.('button[aria-haspopup="menu"]');
    if (!more) return false;
    if (more.getAttribute('aria-expanded') !== 'true') more.click();
    for (let attempt = 0; attempt < 10; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 30));
      const item = [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].find(node => matches(node, -1));
      if (item) { item.click(); return true; }
    }
    if (more.getAttribute('aria-expanded') === 'true') more.click();
    return false;
  }

  const BETTER_TAB = 'deep-ptc:panel';
  // dsh-better-sidebar's service, while that plugin is loaded.
  const BETTER = { service: undefined };
  // The right sidebar's tab type for the panel.
  const TAB_KIND = 'deep-ptc';
  const readStored = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const writeStored = (key, value) => { try { localStorage.setItem(key, value); } catch { /* kept in memory */ } };
  // The Deep PTC side panel: the subagent list and the sections (panel-sections.js) in the order the user
  // set by dragging or with the keyboard, remembered per browser. panel-host.js places it on screen.
  function createSidePanel({ React, h, tf, HOST, PLUGIN, useFeatures, ToolStateControls, EnvironmentSection, BackgroundJobs, LiveBackgroundJobs, OutputsSection, SshSection, CreativeSection, ProjectSection, DeepSleepSection, TaskControlBanner, projectionValue, readStored, writeStored }) {
    // ---------------------------------------------------------------------------------------------
    // The Deep PTC panel. Subagent rows follow the official subagent catalog and timing projections;
    // a row opens the official subagent chat in the right sidebar.
    // ---------------------------------------------------------------------------------------------
    // A safety cap only: the panel lists every subagent and the list scrolls inside its section.
    const AGENT_ROWS = 200;

    function subagentRows(sessions, rootId, now) {
      const catalogOf = id => {
        const value = sessions?.projectionsBySession?.[id]?.values?.subagentCatalog ?? sessions?.byId?.[id]?.projectionValues?.subagentCatalog;
        return Array.isArray(value) ? value : [];
      };
      const rows = [];
      const seen = new Set([rootId]);
      const visit = (parentId, depth) => {
        if (depth > 2) return;
        for (const entry of catalogOf(parentId)) {
          if (rows.length >= AGENT_ROWS) return;
          if (typeof entry?.id !== 'string' || seen.has(entry.id)) continue;
          seen.add(entry.id);
          const summary = sessions?.byId?.[entry.id];
          const timing = summary?.projectionValues?.subagentTiming;
          const external = entry.mode === 'external';
          // The parent's catalog refreshes only when the official dropdown opens; the session list carries
          // each session's live running flag.
          const running = !external && (entry.activity === 'running' || summary?.running === true);
          const completed = !external && entry.activity === 'inactive' && timing?.lastTurnCompleted === true;
          const duration = timing === undefined || external ? undefined : timing.active === undefined ? timing.settledMs
            : timing.settledMs + Math.max(0, (running ? now : timing.active.through) - timing.active.since);
          rows.push({ id: entry.id, parentId, mode: entry.mode, depth,
            label: entry.label ?? summary?.title ?? summary?.displayTitle ?? entry.id,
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
      const h = Math.floor(total / 3600), m = Math.floor(total / 60) % 60, s = total % 60;
      if (h > 0) return tf(t, 'durationHours', { h, m });
      if (total >= 60) return tf(t, 'durationMinutes', { m: Math.floor(total / 60), s });
      return tf(t, 'durationSeconds', { s });
    }

    function openSubagent(row) {
      const sidebar = HOST.ctx?.get?.('sidebarRight');
      if (typeof sidebar?.openResource === 'function') {
        const query = new URLSearchParams({ parent: row.parentId, mode: row.mode ?? 'unknown' });
        sidebar.openResource(`dsh-resource://subagentchat/session/${encodeURIComponent(row.id)}?${query}`, { kind: 'subagentchat', preferNewPane: true });
        return;
      }
      const workspace = HOST.ctx?.get?.('uiWorkspace');
      if (typeof workspace?.openSession === 'function') {
        workspace.openSession({ parentSessionId: row.parentId, childSessionId: row.id, mode: row.mode });
      }
    }

    function DeepPtcPanel({ sessionId, useSessions, useProjection, useJobs, watchJobs, reset, reply, runProject, runVirtual, runCreative, runSleep, runTaskControl, form, inline, hostSections, t }) {
      const sessions = typeof useSessions === 'function' ? useSessions(state => state) : undefined;
      const preset = projectionValue(useProjection, 'agentPreset');
      const activity = projectionValue(useProjection, 'deepPtcActivity');
      const taskState = projectionValue(useProjection, 'deepPtcTask');
      const cardsState = projectionValue(useProjection, 'deepPtcCards');
      const sideSession = taskState?.side === true || cardsState?.side === true;
      const [now, setNow] = React.useState(() => Date.now());
      const deep = preset === 'evolve-ptc';
      const rowsRef = React.useRef({ at: 0, rows: [] });
      if (deep && now - rowsRef.current.at >= 400) rowsRef.current = { at: now, rows: subagentRows(sessions, sessionId, now) };
      const rows = deep && !hostSections?.has('subagents') ? rowsRef.current.rows : [];
      const running = rows.filter(row => row.state === 'running').length;
      React.useEffect(() => {
        if (running === 0) return undefined;
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
      }, [running > 0]);
      const stateText = row => row.state === 'running' ? t('agentRunning') : row.state === 'completed' ? t('agentCompleted') : row.state === 'external' ? t('agentExternal') : t('agentIdle');
      // The feature tree (features.js): a section shows only while its feature takes effect.
      const features = useFeatures(form);
      const disabled = label => hostSections && deep && !sideSession ? h('section', { className: 'dpt-side-section', 'aria-label': t(label) },
        h('div', { className: 'dpt-side-label' }, t(label), h('span', { className: 'dpt-side-hint' }, t('panelFeatureOff')))) : null;
      return h('div', { className: 'dpt-panel', 'data-inline': inline ? '' : undefined, 'aria-label': t('sideTitle') },
        h('div', { className: 'dpt-side-body' },
          !deep ? h('section', { className: 'dpt-side-section' }, h('p', { className: 'dpt-side-note' }, t('sideOtherMode'))) : null,
          // The native chat already has the dock. Keep its controls in the standalone panel too.
          deep && !hostSections && !sideSession && TaskControlBanner ? h(TaskControlBanner, { sessionId, useProjection, runTaskControl, form, t }) : null,
          h(SortableSections, { t, sections: [
          { key: 'environment', label: t('environment'), node: form ? h(EnvironmentSection, { form, t }) : null },
          { key: 'sleep', label: t('sleepSection'), node: deep && !sideSession && features.effective('deepSleep') && typeof runSleep === 'function'
            ? h(DeepSleepSection, { sessionId, useProjection, runSleep, compact: !!hostSections, t }) : disabled('sleepSection') },
          { key: 'creative', label: t('creativeSwitch'), node: deep && features.effective('creativeMode') ? h(CreativeSection, {
            runCreative, runVirtual: features.effective('virtualDsh') ? runVirtual : undefined, useProjection, t }) : disabled('creativeSwitch') },
          { key: 'project', label: t('projectTab'), node: deep && features.effective('projectCards') ? h(ProjectSection, { sessionId, useProjection, reply, runProject, form, t }) : disabled('projectTab') },
          // Always present in Deep PTC, one line while empty: a first subagent fills the section instead
          // of inserting it and pushing the sections below down.
          { key: 'agents', label: t('agentsTitle'), node: deep ? h('section', { className: 'dpt-side-section dpt-side-agents', 'aria-label': t('agentsTitle'), 'data-compact': rows.length ? undefined : '' },
            h('div', { className: 'dpt-side-label' }, h('span', null, t('agentsTitle')),
              h('span', { className: 'dpt-side-hint' }, rows.length === 0 ? t('sideNone')
                : [running ? tf(t, 'jobsRunningCount', { count: running }) : '', tf(t, 'agentsCount', { count: rows.length })].filter(Boolean).join(' · '))),
            rows.length ? h('ol', { className: 'dpt-agents-list' }, ...rows.map(row =>
              h('li', { key: row.id }, h('button', { type: 'button', className: 'dpt-agent', 'data-state': row.state,
                'aria-label': `${row.label} · ${stateText(row)}`, style: { '--dpt-depth': row.depth },
                disabled: row.state === 'external', title: t('agentOpen'), onClick: () => openSubagent(row) },
                h('span', { className: 'dpt-agent-dot', 'aria-hidden': 'true' }),
                h('span', { className: 'dpt-agent-name', title: row.label }, row.label),
                row.duration !== undefined ? h('span', { className: 'dpt-agent-duration' }, formatDuration(row.duration, t)) : null)))) : null) : null },
          { key: 'jobs', label: t('jobsTitle'), node: deep ? (typeof useJobs === 'function' && typeof watchJobs === 'function'
            ? h(LiveBackgroundJobs, { key: `jobs:${sessionId}`, sessionId, useJobs, watchJobs, t })
            : h(BackgroundJobs, { key: `jobs:${sessionId}`, jobs: sessions?.jobsBySession?.[sessionId], t })) : null },
          { key: 'outputs', label: t('outputsTitle'), node: deep ? h(OutputsSection, { sessionId, outputs: activity?.outputs, t }) : null },
          { key: 'ssh', label: t('sshTitle'), node: h(SshSection, { form, ssh: deep ? activity?.ssh : undefined, t }) },
          { key: 'tools', label: t('toolsSection'), node: deep && typeof reset === 'function' ? h(ToolStateControls, { sessionId, useProjection, reset, t }) : null },
          ].filter(section => {
            if (!hostSections) return true;
            const owners = { agents: ['subagents'], jobs: ['background-jobs'], outputs: ['outputs', 'output-files', 'artifacts'], ssh: ['ssh'] };
            return !owners[section.key]?.some(id => hostSections.has(id));
          }) })));
    }

    // The order of the side panel's sections, chosen by dragging their handles; kept per browser.
    const SECTION_ORDER_KEY = `${PLUGIN}:panel-order`;

    const SECTION_KEYS = ['environment', 'sleep', 'creative', 'project', 'agents', 'jobs', 'outputs', 'ssh', 'tools'];

    function normalizeOrder(value) {
      const known = Array.isArray(value) ? value.filter((key, index) => SECTION_KEYS.includes(key) && value.indexOf(key) === index) : [];
      return [...known, ...SECTION_KEYS.filter(key => !known.includes(key))];
    }

    const SECTION_ORDER = {
      value: undefined, subs: new Set(),
      get() {
        if (this.value === undefined) {
          try {
            const saved = JSON.parse(readStored(SECTION_ORDER_KEY) ?? '[]');
            this.value = normalizeOrder(saved);
            if (Array.isArray(saved) && saved.some(key => !SECTION_KEYS.includes(key))) {
              writeStored(SECTION_ORDER_KEY, JSON.stringify(this.value));
            }
          } catch { this.value = [...SECTION_KEYS]; }
        }
        return this.value;
      },
      set(next) { this.value = normalizeOrder(next); writeStored(SECTION_ORDER_KEY, JSON.stringify(this.value)); for (const listener of this.subs) listener(); },
      subscribe(listener) { this.subs.add(listener); return () => this.subs.delete(listener); },
    };

    // Move one section before another (or to the end), keeping hidden sections where they were.
    function moveSection(order, key, before) {
      const rest = order.filter(item => item !== key);
      const index = before === undefined ? rest.length : rest.indexOf(before);
      const at = index < 0 ? rest.length : index;
      return [...rest.slice(0, at), key, ...rest.slice(at)];
    }

    const GripIcon = () => h('svg', { width: 10, height: 14, viewBox: '0 0 10 14', 'aria-hidden': 'true' },
      ...[2, 7, 12].flatMap(y => [h('circle', { key: `a${y}`, cx: 3, cy: y, r: 1.1, fill: 'currentColor' }), h('circle', { key: `b${y}`, cx: 7, cy: y, r: 1.1, fill: 'currentColor' })]));

    function SortableSections({ sections, t }) {
      const order = React.useSyncExternalStore(listener => SECTION_ORDER.subscribe(listener), () => SECTION_ORDER.get(), () => SECTION_ORDER.get());
      const [dragging, setDragging] = React.useState();
      const [drop, setDrop] = React.useState();
      const visible = sections.filter(section => section.node).sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
      const after = key => visible[visible.findIndex(section => section.key === key) + 1]?.key;
      const shift = (key, step) => {
        const index = visible.findIndex(section => section.key === key);
        if (visible[index + step] === undefined) return;
        // Up: before the previous section. Down: before the section after the next one (or last).
        SECTION_ORDER.set(moveSection(order, key, step < 0 ? visible[index - 1].key : visible[index + 2]?.key));
      };
      // Pointer dragging: the handle captures the pointer, the section under it becomes the drop
      // target, and its upper or lower half decides whether the dragged one lands before or after it.
      const locate = event => {
        const found = typeof document !== 'undefined' ? document.elementFromPoint?.(event.clientX, event.clientY)?.closest?.('.dpt-sortable') : undefined;
        const key = found?.getAttribute?.('data-key');
        if (!key) return undefined;
        const box = found.getBoundingClientRect?.();
        const lower = box ? event.clientY > box.top + box.height / 2 : false;
        return { key, side: lower ? 'after' : 'before' };
      };
      const finish = () => { setDragging(undefined); setDrop(undefined); };
      return h(React.Fragment, null, ...visible.map((section, index) => h('div', { key: section.key, className: 'dpt-sortable', 'data-key': section.key,
        'data-dragging': dragging === section.key ? '' : undefined,
        'data-drop': drop?.key === section.key && dragging !== section.key ? drop.side : undefined },
        h('button', { type: 'button', className: 'dpt-grip', 'aria-label': tf(t, 'panelMove', { name: section.label }), title: t('panelMoveHint'),
          onPointerDown: event => {
            if (event.button !== undefined && event.button !== 0) return;
            event.preventDefault?.();
            try { event.currentTarget?.setPointerCapture?.(event.pointerId); } catch { /* the drag still follows the pointer */ }
            setDragging(section.key);
          },
          onPointerMove: event => {
            if (dragging !== section.key) return;
            const next = locate(event);
            if (next?.key !== drop?.key || next?.side !== drop?.side) setDrop(next);
          },
          onPointerUp: event => {
            if (dragging !== section.key) return;
            const target = locate(event) ?? drop;
            if (target && target.key !== section.key) {
              SECTION_ORDER.set(moveSection(order, section.key, target.side === 'after' ? after(target.key) : target.key));
            }
            finish();
          },
          onPointerCancel: finish,
          onKeyDown: event => {
            if (event.key === 'ArrowUp' && index > 0) { event.preventDefault(); shift(section.key, -1); }
            else if (event.key === 'ArrowDown' && index < visible.length - 1) { event.preventDefault(); shift(section.key, 1); }
          } }, h(GripIcon)),
        section.node)));
    }

    return { subagentRows, DeepPtcPanel, openSubagent };
  }
  const { subagentRows, DeepPtcPanel, openSubagent } = createSidePanel({ React, h, tf, HOST, PLUGIN, useFeatures, ToolStateControls, EnvironmentSection, BackgroundJobs, LiveBackgroundJobs, OutputsSection, SshSection, CreativeSection, ProjectSection, DeepSleepSection, TaskControlBanner, projectionValue, readStored, writeStored });
  // The host owns both the main model selector and the transcript. This section only
  // manages permissions, work items and links to official child conversations.
  function createModelConsole({
    React,
    h,
    tf,
    ReactDOM,
    HOST,
    projectionValue,
    useFeatures,
    openSubagent,
    openConversationTab,
    commandError,
    DeepGroupHeaderButton,
    GROUP_STORE,
  }) {
    const legacy = new Set();
    const sections = new Map();
    const same = (a, b) => a?.provider === b?.provider && a?.model === b?.model;
    const title = route => (route ? route.provider.replace(/^deep-group-/u, '') + ' · ' + route.model : '—');
    const running = row => ['running', 'starting', 'stopping'].includes(row.run);

    function useVisible(props) {
      const preset = projectionValue(props.useProjection, 'agentPreset');
      const task = projectionValue(props.useProjection, 'deepPtcTask');
      const cards = projectionValue(props.useProjection, 'deepPtcCards');
      const features = useFeatures(props.form);
      return preset === 'evolve-ptc' && features.effective('deepGroup') && !task?.delegated && !task?.side && !cards?.side;
    }

    function ModelHeader(props) {
      const { sessionId, t } = props;
      const visible = useVisible(props);
      const [open, setOpen] = React.useState(false);
      const ref = React.useRef(null);
      const [style, setStyle] = React.useState({});
      React.useEffect(() => setOpen(false), [sessionId]);
      React.useEffect(() => {
        if (!open || typeof document === 'undefined') return;
        const close = e => {
          if (
            e.key === 'Escape' ||
            (e.type === 'pointerdown' &&
              !ref.current?.contains(e.target) &&
              !e.target.closest?.('[data-dpt-model-dialog]') &&
              // The nested team menu is a portal on the document body.
              e.target.closest?.('[data-dpt-group-dialog]')?.dataset.dptGroupDialog !== sessionId)
          )
            setOpen(false);
        };
        document.addEventListener('keydown', close);
        document.addEventListener('pointerdown', close);
        return () => {
          document.removeEventListener('keydown', close);
          document.removeEventListener('pointerdown', close);
        };
      }, [open]);
      if (!visible) return null;
      const activate = () => {
        const section = sections.get(sessionId);
        if (section?.node?.getClientRects?.().length) {
          section.show();
          section.node.scrollIntoView?.({ block: 'start' });
          section.node.focus?.({ preventScroll: true });
          return;
        }
        const r = ref.current?.getBoundingClientRect?.();
        if (r)
          setStyle({
            boxSizing: 'border-box',
            maxWidth: 'calc(100vw - 16px)',
            top: Math.min(r.bottom + 6, window.innerHeight * 0.3),
            right: Math.max(8, Math.min(window.innerWidth - 366, window.innerWidth - r.right)),
          });
        setOpen(!open);
      };
      const popup = open
        ? h(
            'div',
            {
              className: 'dpt-dg-popover dpt-mc-dialog',
              role: 'dialog',
              'aria-label': t('groupTitle'),
              'data-plugin': 'dsh-deep-ptc-mode',
              'data-dpt-model-dialog': sessionId,
              style,
            },
            h(
              'div',
              { className: 'dpt-mc-line' },
              h('strong', null, t('groupTitle')),
              h('button', { type: 'button', className: 'dpt-link', onClick: () => setOpen(false) }, t('mcClose'))
            ),
            h(ConsoleBody, { ...props, key: sessionId })
          )
        : null;
      return h(
        'div',
        { className: 'dpt-dg-header', 'data-dpt-group-header': sessionId },
        h(
          'button',
          {
            ref,
            type: 'button',
            className: 'dpt-dg-trigger',
            'aria-expanded': open,
            onClick: activate,
            title: t('mcOpen'),
          },
          h(
            'svg',
            {
              width: 15,
              height: 15,
              viewBox: '0 0 16 16',
              fill: 'none',
              stroke: 'currentColor',
              strokeWidth: 1.3,
              'aria-hidden': true,
            },
            h('circle', { cx: 8, cy: 3, r: 2 }),
            h('path', { d: 'M8 5v3H3v3m5-3h5v3' }),
            h('circle', { cx: 3, cy: 13, r: 2 }),
            h('circle', { cx: 13, cy: 13, r: 2 })
          ),
          t('groupTitle')
        ),
        popup && ReactDOM?.createPortal && typeof document !== 'undefined'
          ? ReactDOM.createPortal(popup, document.body)
          : popup
      );
    }

    function ModelPanel(props) {
      const visible = useVisible(props);
      const { sessionId, t } = props;
      const ref = React.useRef(null);
      const [open, setOpen] = React.useState(false);
      const model = projectionValue(props.useProjection, 'deepPtcModel');
      const team = projectionValue(props.useProjection, 'deepPtcTeam');
      const count =
        team?.items?.filter(i => i.native?.parent === sessionId && !i.closedAt && i.phase !== 'accepted').length ?? 0;
      React.useEffect(() => {
        if (!visible) return;
        const entry = { node: ref.current, show: () => setOpen(true) };
        sections.set(sessionId, entry);
        return () => {
          if (sections.get(sessionId) === entry) sections.delete(sessionId);
        };
      }, [visible, sessionId]);
      if (!visible) return null;
      return h(
        'section',
        { ref, className: 'dpt-mc', tabIndex: -1, 'data-dpt-models': sessionId },
        h(
          'button',
          { className: 'dpt-mc-switch', type: 'button', 'aria-expanded': open, onClick: () => setOpen(v => !v) },
          h('span', null, (open ? '▾ ' : '▸ ') + t('mcDelegation')),
          h(
            'span',
            null,
            count
              ? tf(t, 'mcPending', { count })
              : model?.policy?.mode === 'selected'
                ? tf(t, 'mcCount', { count: model.policy.routes.length })
                : t(model?.policy?.mode === 'off' ? 'mcOff' : 'mcChoose')
          )
        ),
        open ? h(ConsoleBody, { ...props, key: sessionId }) : null
      );
    }

    function WorkRow({ row, sessionId, t, save, busy }) {
      const [note, setNote] = React.useState('');
      const [confirm, setConfirm] = React.useState(false);
      const cmd = (op, extra = {}) => save({ op, itemId: row.itemId, expectRev: row.rev, ...extra });
      const button = (key, fn, disabled) =>
        h('button', { type: 'button', className: 'dpt-btn', disabled: busy || disabled, onClick: fn }, t(key));
      const verdict = v => cmd('work-review', { deliveryId: row.delivery.id, verdict: v, text: note.trim() });
      const status = row.stale
        ? 'outdated'
        : running(row) || ['unknown', 'stopped'].includes(row.run)
          ? row.run
          : row.phase;
      return h(
        'article',
        { className: 'dpt-mc-work', 'data-phase': status },
        h(
          'div',
          { className: 'dpt-mc-line' },
          h('strong', null, row.itemId + ' · ' + row.title),
          h('span', { className: 'dpt-mc-state' }, t('mc_' + status))
        ),
        h('div', { className: 'dpt-mc-muted' }, title(row.route)),
        row.waitingFor?.length ? h('p', null, t('mcDepends') + ' ' + row.waitingFor.join(', ')) : null,
        row.latest
          ? h('p', null, [row.latest.done || row.latest.text, row.latest.next].filter(Boolean).join(' → '))
          : null,
        ...row.blockers.map(b => h('p', { key: b.id, role: 'status' }, b.id + ' · ' + b.what)),
        row.note ? h('p', { role: 'status' }, row.note) : null,
        h(
          'details',
          null,
          h('summary', null, t('mcChecks')),
          h('ul', null, ...row.acceptance.map((line, i) => h('li', { key: i }, line))),
          row.delivery
            ? h(
                'div',
                null,
                h('b', null, row.delivery.id),
                h('p', null, row.delivery.summary),
                h('ul', null, ...(row.delivery.evidence ?? []).map((line, i) => h('li', { key: i }, line)))
              )
            : null,
          row.review ? h('p', null, row.review.text) : null
        ),
        row.delivery?.status === 'submitted' && row.run === 'settled' && !row.stale
          ? h(
              'div',
              null,
              h('textarea', {
                value: note,
                placeholder: t('mcReview'),
                'aria-label': t('mcReview'),
                onChange: e => setNote(e.target.value),
              }),
              h(
                'div',
                { className: 'dpt-mc-buttons' },
                button('mcAccept', () => verdict('pass'), !note.trim()),
                button('mcChanges', () => verdict('changes'), !note.trim())
              )
            )
          : null,
        h(
          'div',
          { className: 'dpt-mc-buttons' },
          row.childId
            ? button('mcView', () => openSubagent({ id: row.childId, parentId: sessionId, mode: 'continuable' }))
            : null,
          running(row) || row.run === 'unknown'
            ? button(row.run === 'unknown' ? 'mcCheckStop' : 'mcStop', () => cmd('work-stop'))
            : null,
          !running(row) && !['accepted', 'cancelled'].includes(row.phase)
            ? button(confirm ? 'mcCancelConfirm' : 'mcCancel', () => (confirm ? cmd('work-cancel') : setConfirm(true)))
            : null
        )
      );
    }

    function ConsoleBody(props) {
      const { t, sessionId, useProjection } = props;
      const projection = projectionValue(useProjection, 'deepPtcModel');
      const selection = projectionValue(useProjection, 'modelSelection');
      const team = projectionValue(useProjection, 'deepPtcTeam');
      const task = projectionValue(useProjection, 'deepPtcTask');
      const group = projectionValue(useProjection, 'deepPtcGroup');
      const [data, setData] = React.useState();
      const [error, setError] = React.useState('');
      const [busy, setBusy] = React.useState(false);
      const [filter, setFilter] = React.useState('');
      const [legacyOn, setLegacy] = React.useState(legacy.has(sessionId));
      const [finish, setFinish] = React.useState(false);
      const [reset, setReset] = React.useState(false);
      const latest = React.useRef(0);
      const reload = async (refresh = false) => {
        const id = ++latest.current;
        try {
          const res = await fetch(
            '/deep-ptc/group/models?sessionId=' + encodeURIComponent(sessionId) + (refresh ? '&refresh=1' : ''),
            { cache: 'no-store' }
          );
          const result = await res.json();
          if (!result.ok) throw new Error(result.error || t('mcFailed'));
          if (id === latest.current) setData(result.data);
          if (refresh) await HOST.ctx?.get?.('modelDirectories')?.refreshCatalog?.();
        } catch (e) {
          if (id === latest.current) setError(e.message);
        }
      };
      React.useEffect(() => {
        void reload();
        return () => {
          latest.current++;
        };
      }, [sessionId, projection?.policy?.rev]);
      // Team events can arrive many times during a single call. Refresh only the work
      // list without querying every model provider, and ignore late responses.
      React.useEffect(() => {
        if (!data || typeof fetch !== 'function') return;
        let active = true;
        const id = latest.current;
        fetch('/deep-ptc/group/models?only=work&sessionId=' + encodeURIComponent(sessionId), { cache: 'no-store' })
          .then(response => response.json())
          .then(result => {
            if (active && id === latest.current && result.ok) setData(old => ({ ...old, items: result.data.items }));
          })
          .catch(() => {});
        return () => {
          active = false;
        };
      }, [sessionId, team?.seq, task?.rev]);
      const save = async input => {
        if (busy) return;
        setBusy(true);
        setError('');
        try {
          if (!HOST.runModels) throw new Error(t('mcFailed'));
          const result = await HOST.runModels(sessionId, input);
          const message = commandError(result, t);
          if (message) throw new Error(message);
          await reload();
        } catch (e) {
          setError(e.message);
          await reload();
        } finally {
          setBusy(false);
        }
      };
      const button = (label, fn, disabled = false) =>
        h('button', { type: 'button', className: 'dpt-link', disabled: busy || disabled, onClick: fn }, t(label));
      const refresh = () => {
        setError('');
        void reload(true);
      };
      if (!data)
        return h(
          'div',
          { className: 'dpt-mc', role: 'status' },
          error || t('groupModelLoading'),
          error ? button('projectRefresh', refresh) : null
        );
      const p = data.policy;
      const all = data.groups.flatMap(g => g.entries);
      const picked = p.mode === 'selected' ? all.filter(m => m.enabled && m.checked) : [];
      const change = fields => void save({
        op: 'model-policy', ...p, routes: picked.map(({ provider, model }) => ({ provider, model })),
        ...fields, finishCurrent: finish,
      });
      const pick = m => {
        const routes = m.checked ? picked.filter(item => !same(item, m)) : [...picked, m];
        change({ mode: 'selected', routes: routes.map(({ provider, model }) => ({ provider, model })) });
      };
      const chips = (field, entries) =>
        h(
          'div',
          { className: 'dpt-mc-options' },
          ...entries.map(([value, key]) =>
            h(
              'button',
              {
                key: value,
                type: 'button',
                'aria-pressed': p[field] === value,
                disabled: busy,
                onClick: () =>
                  change({ [field]: value, ...(field === 'mode' ? { routes: value === 'selected' ? picked : [] } : {}) }),
              },
              t(key)
            )
          )
        );
      const history = Object.entries(group?.threads ?? {}).filter(([, list]) => Array.isArray(list) && list.length);
      const active = data.items.filter(row => !['accepted', 'cancelled'].includes(row.phase));
      const available = all.filter(row => row.enabled);
      const main = selection?.next || data.main;
      const primary = all.find(m => same(m, main));
      const primaryName = data.groups.find(g => g.id === main?.provider)?.name?.replace(/ · Deep PTC$/u, '');
      const unknown = data.uncertain || projection?.channels?.some(row => row.phase === 'unknown');
      const past = data.items.filter(row => ['accepted', 'cancelled'].includes(row.phase));
      const hasLegacy = history.length || group?.awake?.length || team?.leader;
      return h(
        'div',
        { className: 'dpt-mc', 'data-dpt-model-console': sessionId, 'aria-busy': busy },
        h(
          'div',
          { className: 'dpt-mc-line' },
          h('span', { className: 'dpt-mc-muted' }, t('mcMain')),
          button('projectRefresh', refresh)
        ),
        h('strong', { title: title(main) }, primary ? primary.name + ' · ' + primaryName : title(main)),
        h('div', { className: 'dpt-mc-muted' }, t(main?.provider?.startsWith('deep-group-') ? 'mcBackground' : 'mcSwitchHint')),
        ...(projection?.channels ?? [])
          .filter(c => c.phase === 'running')
          .map(row =>
            h('p', { key: title(row), role: 'status' }, title(row) + ' · ' + (row.tools.at(-1) || t('mc_running')))
          ),
        error ? h('p', { role: 'alert' }, error) : null,
        h(
          'div',
          { className: 'dpt-mc-line' },
          h('strong', null, t('mcAllowed')),
          h('span', null, tf(t, 'mcCount', { count: picked.length }))
        ),
        h(
          'div',
          { className: 'dpt-mc-options' },
          p.mode !== 'inherit' ? button('mcInherit', () => change({ mode: 'inherit', routes: [] })) : null,
          button('mcOff', () => change({ mode: 'off', routes: [] }), p.mode === 'off')
        ),
        chips('permission', [
          ['consult', 'mcConsult'],
          ['execute', 'mcExecute'],
        ]),
        h(
          'p',
          { className: 'dpt-mc-muted' },
          t(p.mode === 'off' ? 'mcDisabled' : p.mode === 'inherit' ? 'mcDefaultHint' : 'mcOnly')
        ),
        p.expired ? h('p', { role: 'alert' }, t('mcExpired')) : null,
        !available.length ? h('p', { role: 'status' }, t('mcGlobal')) : null,
        h('input', {
          type: 'search',
          value: filter,
          placeholder: t('mcSearch'),
          'aria-label': t('mcSearch'),
          onChange: e => setFilter(e.target.value),
        }),
        h(
          'div',
          { className: 'dpt-mc-models' },
          ...data.groups.map(g => {
            const rows = g.entries.filter(row =>
              (g.name + ' ' + row.model + ' ' + row.name).toLowerCase().includes(filter.trim().toLowerCase())
            );
            if (!rows.length) return null;
            return h(
              'div',
              { key: g.id },
              h('div', { className: 'dpt-mc-label' }, g.name),
              ...rows.map(m => {
                const reason = !m.enabled
                  ? t('mcGlobalShort')
                  : p.permission === 'consult' && !m.consult
                    ? t('mcNoConsult')
                    : '';
                return h(
                  'label',
                  { key: m.model, title: reason || title(m) },
                  h('input', {
                    type: 'checkbox',
                    checked: m.checked,
                    disabled: busy || (!!reason && !m.checked),
                    onChange: () => pick(m),
                  }),
                  h('span', null, h('span', null, m.name), m.name !== m.model ? h('small', null, ' · ' + m.model) : null,
                    reason ? h('small', { style: { display: 'block' } }, reason) : null)
                );
              })
            );
          })
        ),
        h(
          'label',
          { className: 'dpt-mc-line' },
          t('mcLimit'),
          h(
            'select',
            {
              value: Math.min(p.concurrency, data.hostLimit),
              disabled: busy,
              onChange: e => change({ concurrency: Number(e.target.value) }),
            },
            ...Array.from({ length: Math.min(32, data.hostLimit) }, (_, i) =>
              h('option', { value: i + 1, key: i }, i + 1)
            )
          )
        ),
        active.some(running)
          ? h(
              'label',
              null,
              h('input', { type: 'checkbox', checked: finish, onChange: e => setFinish(e.target.checked) }),
              t('mcFinish')
            )
          : null,
        active.length
          ? h(
              'div',
              { className: 'dpt-mc-line' },
              h('strong', null, t('mcWork')),
              button('mcStopAll', () => change({ mode: 'off', routes: [] }))
            )
          : null,
        ...active.map(row => h(WorkRow, { key: row.itemId, row, sessionId, t, save, busy })),
        past.length
          ? h(
              'details',
              null,
              h('summary', null, tf(t, 'mcPast', { count: past.length })),
              ...past.map(row => h(WorkRow, { key: row.itemId, row, sessionId, t, save, busy }))
            )
          : null,
        h(
          'div',
          { className: 'dpt-mc-buttons' },
          button('teamTab', () => openConversationTab(sessionId, node => node.textContent.trim() === t('teamTab')))
        ),
        h(
          'details',
          { open: unknown || undefined },
          h('summary', null, t('mcMore')),
          ...data.errors.map((row, i) => h('p', { key: i }, row.name + ' · ' + (row.reason || t('mcFailed')))),
          h('p', { className: 'dpt-mc-muted' }, t('mcScope')),
          unknown ? h('p', { role: 'alert' }, t('mcUnknown')) : null,
          button(reset ? 'mcConfirmReset' : 'mcReset', () => {
            if (reset) {
              setReset(false);
              void save({ op: 'model-reset' });
            } else setReset(true);
          }),
          ...history.map(([member, rows]) =>
            h(
              'details',
              { key: member },
              h('summary', null, member + ' · ' + t('mcHistory')),
              ...rows.map((row, i) =>
                h('p', { key: row.id || i }, h('b', null, row.from || row.role), ' ', row.text || row.title)
              )
            )
          ),
          hasLegacy
            ? button(legacyOn ? 'mcLegacyOff' : 'mcLegacyOn', () => {
                if (legacyOn) legacy.delete(sessionId);
                else legacy.add(sessionId);
                GROUP_STORE.emitAwake();
                setLegacy(!legacyOn);
              })
            : null,
          legacyOn ? h(DeepGroupHeaderButton, props) : null
        )
      );
    }
    return { ModelPanel, ModelHeader, legacy };
  }
  const { ModelPanel, ModelHeader, legacy } = createModelConsole({ React,h,tf,ReactDOM,HOST,projectionValue,useFeatures,openSubagent,openConversationTab,commandError,DeepGroupHeaderButton,GROUP_STORE });
  // Where the Deep PTC panel appears: its preferences (width, collapsed, capsule placement, location),
  // the capsule in the composer dock or toolbar, the panel docked beside the conversation or floating,
  // the right sidebar tab, and the resize handle. side-panel.js draws what is inside.
  function createPanelHost({ React, h, ReactDOM, HOST, PLUGIN, Boundary, SESSIONS, appearancePlugin, envLabel, useSettingsForm, projectionValue, BETTER_TAB, BETTER, TAB_KIND, readStored, writeStored, subagentRows, DeepPtcPanel }) {
    const PANEL_WIDTH = 280;

    const PANEL_MIN_WIDTH = 240;

    const PANEL_MAX_WIDTH = 640;

    const PANEL_MIN_ROOM = 820;

    // A docked panel never squeezes the conversation below this width.
    const CHAT_MIN_WIDTH = 540;

    const PANEL_COLLAPSED_KEY = `${PLUGIN}:side-panel-collapsed`;

    const PANEL_WIDTH_KEY = `${PLUGIN}:side-panel-width`;

    const CAPSULE_KEY = `${PLUGIN}:capsule-placement`;

    const PLACEMENTS = ['auto', 'dock', 'toolbar', 'hidden'];

    // Where the panel itself opens: beside the conversation, or as a right-sidebar page (the host's own
    // sidebar, or dsh-better-sidebar's when that plugin is installed).
    const LOCATION_KEY = `${PLUGIN}:panel-location`;

    const LOCATIONS = ['beside', 'sidebar'];

    const readPanelWidth = () => {
      const value = Number(readStored(PANEL_WIDTH_KEY));
      return Number.isFinite(value) && value > 0 ? Math.round(value) : PANEL_WIDTH;
    };

    const readPlacement = () => { const value = readStored(CAPSULE_KEY); return PLACEMENTS.includes(value) ? value : 'auto'; };

    const readLocation = () => { const value = readStored(LOCATION_KEY); return LOCATIONS.includes(value) ? value : 'beside'; };

    // Viewer preferences (collapsed, width, capsule placement) and each conversation's open state, shared
    // by the panel host in the composer dock, the capsule wherever it sits, and the right-sidebar tab.
    const PANEL = {
      collapsed: readStored(PANEL_COLLAPSED_KEY) === '1',
      width: readPanelWidth(),
      placement: readPlacement(),
      location: readLocation(),
      // Each mounted conversation's panel props (a ref), so a sidebar page can draw the same panel.
      native: new Map(), hosts: new Map(),
      peek: new Map(), wide: new Map(), version: 0, subs: new Set(),
      subscribe(listener) { this.subs.add(listener); return () => this.subs.delete(listener); },
      emit() { this.version++; for (const listener of [...this.subs]) { try { listener(); } catch (error) { console.warn(`[${PLUGIN}]`, error); } } },
      isOpen(id) { return (this.wide.get(id) === true && !this.collapsed) || this.peek.get(id) === true; },
      // A layout change (docked, floating, covered) closes a floating peek, as before.
      setWide(id, wide) {
        if (this.wide.get(id) === wide) return;
        if (wide === undefined) this.wide.delete(id); else this.wide.set(id, wide);
        this.peek.delete(id);
        this.emit();
      },
      setCollapsed(value) { this.collapsed = value; writeStored(PANEL_COLLAPSED_KEY, value ? '1' : '0'); },
      toggle(id) {
        if (this.wide.get(id)) this.setCollapsed(!this.collapsed);
        else this.peek.set(id, this.peek.get(id) !== true);
        this.emit();
      },
      open(id) {
        if (id === undefined) return;
        if (this.wide.get(id)) this.setCollapsed(false); else this.peek.set(id, true);
        this.emit();
      },
      setWidth(width, persist) {
        const next = Math.round(width);
        if (Number.isFinite(next) && next > 0 && next !== this.width) { this.width = next; this.emit(); }
        if (persist) writeStored(PANEL_WIDTH_KEY, String(this.width));
      },
      setPlacement(value) {
        if (!PLACEMENTS.includes(value) || value === this.placement) return;
        this.placement = value;
        writeStored(CAPSULE_KEY, value);
        this.emit();
      },
      setLocation(value) {
        if (!LOCATIONS.includes(value) || value === this.location) return;
        this.location = value;
        writeStored(LOCATION_KEY, value);
        this.emit();
      },
      // The capsule: in the sidebar location it opens the sidebar page; beside the conversation (or when
      // no sidebar can open) it shows or hides the panel there.
      activate(id) {
        if (this.location === 'sidebar' && openInSidebar(id)) return;
        const section = this.native.get(id);
        if (section) {
          section.current?.scrollIntoView?.({ block: 'nearest' });
          section.current?.focus?.({ preventScroll: true });
          return;
        }
        this.toggle(id);
      },
      // Another window changed a preference.
      sync(event) {
        if (event.key !== null && ![PANEL_COLLAPSED_KEY, PANEL_WIDTH_KEY, CAPSULE_KEY, LOCATION_KEY].includes(event.key)) return;
        this.collapsed = readStored(PANEL_COLLAPSED_KEY) === '1';
        this.width = readPanelWidth();
        this.placement = readPlacement();
        this.location = readLocation();
        this.emit();
      },
    };

    // Open the Deep PTC page in the right sidebar: dsh-better-sidebar's page when it is loaded, the
    // host's own tab otherwise. False when neither can open, so the caller falls back to the panel.
    function openInSidebar(sessionId) {
      try {
        if (typeof BETTER.service?.openTab === 'function') {
          BETTER.service.openTab({ type: BETTER_TAB }, sessionId === undefined ? undefined : { sessionId });
          return true;
        }
        const sidebar = HOST.ctx?.get?.('sidebarRight');
        if (typeof sidebar?.openTab === 'function') { sidebar.openTab(TAB_KIND, { revealIfOpened: true }); return true; }
      } catch (error) { console.warn(`[${PLUGIN}] sidebar page did not open:`, error); }
      return false;
    }

    const getPanelVersion = () => PANEL.version;

    const subscribePanel = listener => PANEL.subscribe(listener);

    function usePanel() {
      React.useSyncExternalStore(subscribePanel, getPanelVersion, getPanelVersion);
      return PANEL;
    }

    // dsh-claude-style folds the composer into one row, which leaves no room for a row of our own below it.
    const compactComposer = () => typeof document !== 'undefined'
      && (document.body?.hasAttribute?.('data-dsh-claude-style') === true || appearancePlugin() === 'dsh-claude-style');

    function subscribeCompact(listener) {
      if (typeof MutationObserver !== 'function' || typeof document === 'undefined' || !document.body) return () => {};
      const observer = new MutationObserver(listener);
      try {
        observer.observe(document.body, { attributes: true, attributeFilter: ['data-dsh-claude-style'] });
        if (document.head) observer.observe(document.head, { childList: true });
      } catch { /* detection stays as first read */ }
      return () => observer.disconnect();
    }

    const useCompactComposer = () => React.useSyncExternalStore(subscribeCompact, compactComposer, compactComposer);

    const resolvePlacement = compact => PANEL.placement === 'auto' ? (compact ? 'toolbar' : 'dock') : PANEL.placement;

    // Floating widgets pinned to the window's bottom-right corner (the dsh-whale-widget whale) cover the
    // bottom of the panel; the panel body reserves that height so its last controls scroll clear of it.
    const CORNER_FLOATERS = '.dshwv-root .dshwv-img';

    function cornerInset(box) {
      if (typeof document === 'undefined') return 0;
      let inset = 0;
      for (const node of document.querySelectorAll?.(CORNER_FLOATERS) ?? []) {
        const rect = node.getBoundingClientRect?.();
        if (!rect || rect.width <= 0 || rect.height <= 0) continue;
        const overlaps = rect.left < box.right && rect.right > box.left && rect.top < box.bottom && rect.bottom > box.top;
        if (overlaps) inset = Math.max(inset, box.bottom - rect.top);
      }
      // Never more than half the panel: the panel stays usable under a widget scaled up very large.
      return Math.round(Math.min(inset, (box.bottom - box.top) / 2));
    }

    // Measure the conversation itself, so the panel follows native sidebar resizing and is hidden
    // when that conversation is covered by a fullscreen sidebar.
    function useSidePanelLayout(sessionId, marker) {
      const [layout, setLayout] = React.useState();
      React.useEffect(() => {
        if (typeof document === 'undefined' || typeof ReactDOM?.createPortal !== 'function') return undefined;
        let frame;
        let previous;
        const watched = new Set();
        const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : undefined;
        function measure() {
          frame = undefined;
          const region = marker.current?.closest?.('[data-conversation-region="chat"]')
            ?? [...document.querySelectorAll('[data-conversation-region="chat"]')]
              .find(node => node.getAttribute('data-conversation-session') === sessionId);
          const rect = region?.getBoundingClientRect();
          const room = region?.parentElement?.getBoundingClientRect() ?? rect;
          const fullscreen = [...document.querySelectorAll('[data-sidebar-right-panel="fullscreen"][data-sidebar-right-open]')]
            .some(node => node.getClientRects().length > 0);
          if (!rect || rect.width <= 0 || rect.height <= 0 || fullscreen || region.closest('[hidden],[aria-hidden="true"]')) {
            if (previous !== undefined) { previous = undefined; setLayout(undefined); }
            return;
          }
          const targets = [region, region.parentElement].filter(Boolean);
          for (const node of watched) {
            if (!targets.includes(node)) { resize?.unobserve(node); watched.delete(node); }
          }
          for (const node of targets) {
            if (node && !watched.has(node)) { resize?.observe(node); watched.add(node); }
          }
          const wide = room.width >= PANEL_MIN_ROOM;
          const composer = region.querySelector('[data-composer-seat]')?.getBoundingClientRect();
          const fit = Math.max(0, room.width - 24);
          const maxWidth = Math.min(fit, Math.max(PANEL_MIN_WIDTH, Math.min(PANEL_MAX_WIDTH, wide ? room.width - CHAT_MIN_WIDTH : fit)));
          const minWidth = Math.min(PANEL_MIN_WIDTH, maxWidth);
          const next = { region, wide, minWidth, maxWidth, top: Math.round(rect.top), right: Math.round(window.innerWidth - room.right),
            height: Math.round(wide ? rect.height : Math.max(0, Math.min(rect.height, (composer?.top ?? rect.bottom) - rect.top - 8))),
            width: Math.min(maxWidth, Math.max(minWidth, PANEL.width)) };
          const right = window.innerWidth - next.right;
          next.inset = cornerInset({ left: right - next.width, right, top: next.top, bottom: next.top + next.height });
          const same = previous?.region === region
            && ['wide', 'top', 'right', 'height', 'width', 'minWidth', 'maxWidth', 'inset'].every(key => previous[key] === next[key]);
          if (!same) { previous = next; setLayout(next); }
        }
        function schedule() {
          if (frame === undefined) frame = requestAnimationFrame(measure);
        }
        const changes = typeof MutationObserver === 'function' ? new MutationObserver(records => {
          if (!previous?.region?.isConnected || records.some(record => record.type === 'attributes'
            && (record.target.contains(previous?.region) || record.target.matches?.('[data-sidebar-right-panel],.dshwv-root')))) schedule();
        }) : undefined;
        changes?.observe(document.body, { subtree: true, childList: true, attributes: true,
          attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'data-sidebar-right-panel', 'data-sidebar-right-open'] });
        window.addEventListener('resize', schedule);
        // A new preferred width (dragging the edge, another window) is measured like a resize.
        const unsubscribe = PANEL.subscribe(() => { if (previous?.width !== Math.min(previous?.maxWidth ?? Infinity, Math.max(previous?.minWidth ?? 0, PANEL.width))) schedule(); });
        measure();
        return () => {
          unsubscribe();
          resize?.disconnect(); changes?.disconnect();
          window.removeEventListener('resize', schedule);
          if (frame !== undefined) cancelAnimationFrame(frame);
        };
      }, [sessionId, marker]);
      return layout;
    }

    // The capsule's one-line summary: environment, subagents, tool notices.
    function useCapsuleSummary({ sessionId, useSessions, useProjection, form, t }) {
      const sessions = typeof useSessions === 'function' ? useSessions(state => state) : undefined;
      const tools = projectionValue(useProjection, 'deepPtcTools');
      const settings = useSettingsForm(form);
      // The session store changes constantly while the agent streams; a summary a fraction of a second
      // old is indistinguishable on screen and saves a full catalog walk on every update.
      const rowsCache = React.useRef({ at: 0, rows: [] });
      const now = Date.now();
      if (now - rowsCache.current.at >= 400) rowsCache.current = { at: now, rows: subagentRows(sessions, sessionId, now) };
      const rows = rowsCache.current.rows;
      const running = rows.some(row => row.state === 'running');
      const failures = tools && typeof tools === 'object' ? (tools.report?.tools ?? []).length : 0;
      const environment = settings.status === 'ready' && settings.value ? envLabel(settings.value.environment ?? 'auto', t) : undefined;
      const label = [environment, rows.length ? `${t('agentsTitle')} ${rows.length}` : null, failures ? `${t('toolFailures')} ${failures}` : null]
        .filter(Boolean).join(' · ') || t('sideTitle');
      return { label, running };
    }

    // The capsule toggles this conversation's side panel, below the composer or in its toolbar.
    function CapsuleButton(props) {
      const { sessionId, compact, t } = props;
      usePanel();
      const { label, running } = useCapsuleSummary(props);
      return h('button', { type: 'button', className: 'dpt-capsule', 'data-compact': compact ? '' : undefined,
        'data-state': running ? 'running' : 'idle', 'aria-expanded': PANEL.location === 'sidebar' ? undefined : props.open ?? PANEL.isOpen(sessionId),
        title: compact ? `${t('capsuleOpen')} · ${label}` : t('capsuleOpen'), onClick: () => PANEL.activate(sessionId) },
        h('span', { className: 'dpt-agent-dot', 'aria-hidden': 'true' }), h('span', null, label));
    }

    // The panel's left edge. Dragging sets the preferred width (kept per viewer); arrow keys step it,
    // Home and End jump to the bounds, a double click restores the default.
    function ResizeHandle({ layout, t }) {
      const [active, setActive] = React.useState(false);
      const stop = React.useRef();
      React.useEffect(() => () => stop.current?.(), []);
      const clamp = value => Math.min(layout.maxWidth, Math.max(layout.minWidth, value));
      function onPointerDown(event) {
        if (event.button !== undefined && event.button !== 0) return;
        event.preventDefault();
        const target = event.currentTarget;
        const startX = event.clientX;
        const startWidth = layout.width;
        const move = next => PANEL.setWidth(clamp(startWidth + startX - next.clientX), false);
        const end = () => {
          target.removeEventListener?.('pointermove', move);
          target.removeEventListener?.('pointerup', end);
          target.removeEventListener?.('pointercancel', end);
          document.body?.removeAttribute?.('data-dpt-resizing');
          stop.current = undefined;
          setActive(false);
          PANEL.setWidth(PANEL.width, true);
        };
        try { target.setPointerCapture?.(event.pointerId); } catch { /* the move events still reach the handle */ }
        target.addEventListener?.('pointermove', move);
        target.addEventListener?.('pointerup', end);
        target.addEventListener?.('pointercancel', end);
        document.body?.setAttribute?.('data-dpt-resizing', '');
        stop.current = end;
        setActive(true);
      }
      function onKeyDown(event) {
        const step = event.shiftKey ? 64 : 16;
        const next = event.key === 'ArrowLeft' ? layout.width + step : event.key === 'ArrowRight' ? layout.width - step
          : event.key === 'Home' ? layout.minWidth : event.key === 'End' ? layout.maxWidth : undefined;
        if (next === undefined) return;
        event.preventDefault();
        PANEL.setWidth(clamp(next), true);
      }
      return h('div', { className: 'dpt-resize', role: 'separator', 'aria-orientation': 'vertical', tabIndex: 0,
        'aria-label': t('panelResize'), title: t('panelResize'), 'data-active': active ? '' : undefined,
        'aria-valuenow': layout.width, 'aria-valuemin': layout.minWidth, 'aria-valuemax': layout.maxWidth,
        onPointerDown, onKeyDown, onDoubleClick: () => PANEL.setWidth(clamp(PANEL_WIDTH), true) });
    }

    // Follow the actual panel roster. An empty official activity still owns its section.
    function useHostSections() {
      const slots = HOST.ctx?.slots;
      const activities = HOST.ctx?.get?.('sessionPanelActivities')?.registeredActivities;
      const name = 'conversation.session.panel.section';
      // RC returns a fresh array of winning registrations on every read. React
      // needs a stable snapshot until the set of section ids actually changes.
      const ids = React.useSyncExternalStore(fn => {
        const offSlots = slots.subscribe?.(name, fn);
        const offActivities = activities?.subscribe?.(fn);
        return () => { offSlots?.(); offActivities?.(); };
      }, () => JSON.stringify([
        ...(slots.entriesOfSlot?.(name) ?? []).map(row => row.options.id),
        ...(activities?.getSnapshot() ?? []).map(row => row.id),
      ]));
      return React.useMemo(() => new Set(JSON.parse(ids)), [ids]);
    }

    function SessionPanelSection(props) {
      const { sessionId, useProjection } = props;
      const deep = projectionValue(useProjection, 'agentPreset') === 'evolve-ptc';
      const hostSections = useHostSections();
      const ref = React.useRef(null);
      React.useEffect(() => {
        if (!deep) return;
        PANEL.native.set(sessionId, ref);
        PANEL.emit();
        return () => {
          if (PANEL.native.get(sessionId) === ref) { PANEL.native.delete(sessionId); PANEL.emit(); }
        };
      }, [deep, sessionId]);
      return deep ? h('div', { className: 'dpt-native-panel', ref, tabIndex: -1 },
        h(DeepPtcPanel, { ...props, key: sessionId, hostSections })) : null;
    }

    // Keep the composer capsule and the standalone fallback when no native panel is mounted.
    function PanelHost(props) {
      const { sessionId, useSessions, t } = props;
      const marker = React.useRef(null);
      const layout = useSidePanelLayout(sessionId, marker);
      usePanel();
      const placement = resolvePlacement(useCompactComposer());
      const wide = layout ? layout.wide : undefined;
      React.useEffect(() => PANEL.setWide(sessionId, wide), [sessionId, wide]);
      React.useEffect(() => () => PANEL.setWide(sessionId, undefined), [sessionId]);
      const latest = React.useRef(props);
      latest.current = props;
      React.useEffect(() => {
        PANEL.hosts.set(sessionId, latest);
        PANEL.emit();
        return () => { if (PANEL.hosts.get(sessionId) === latest) { PANEL.hosts.delete(sessionId); PANEL.emit(); } };
      }, [sessionId]);
      // In the sidebar location the panel never docks here; a peek remains the fallback when no sidebar opens.
      const native = PANEL.native.has(sessionId);
      const docked = !native && PANEL.location !== 'sidebar' && !!layout?.wide && !PANEL.collapsed;
      const open = !native && (docked || PANEL.peek.get(sessionId) === true);
      React.useEffect(() => {
        const region = layout?.region;
        if (!region) return undefined;
        region.toggleAttribute('data-dpt-panel-open', docked);
        region.style.setProperty('--dpt-panel-width', `${layout.width}px`);
        return () => { region.removeAttribute('data-dpt-panel-open'); region.style.removeProperty('--dpt-panel-width'); };
      }, [layout?.region, layout?.width, docked]);
      const sessions = typeof useSessions === 'function' ? useSessions(state => state) : undefined;
      const runningRef = React.useRef({ at: 0, rows: [] });
      const runningNow = Date.now();
      if (runningNow - runningRef.current.at >= 400) runningRef.current = { at: runningNow, rows: subagentRows(sessions, sessionId, runningNow) };
      const running = runningRef.current.rows.some(row => row.state === 'running');
      React.useEffect(() => {
        SESSIONS.setWorking(sessionId, running);
        return () => SESSIONS.setWorking(sessionId, false);
      }, [sessionId, running]);
      React.useEffect(() => {
        const seat = marker.current?.closest?.('[data-composer-seat]');
        return seat ? alignToDevicePixels(seat) : undefined;
      }, []);
      const panel = open && layout ? ReactDOM.createPortal(h('aside', { className: 'dpt-sidecar',
        'data-plugin': PLUGIN,
        'data-floating': docked ? undefined : '', 'aria-label': t('sideTitle'),
        style: { top: layout.top, right: layout.right, height: layout.height, width: layout.width,
          '--dpt-inset-bottom': layout.inset ? `${layout.inset}px` : undefined } },
        h(ResizeHandle, { layout, t }),
        h('header', { className: 'dpt-sidecar-head' }, h('h3', null, t('sideTitle')),
          h('button', { type: 'button', className: 'dpt-icon-btn', onClick: () => PANEL.toggle(sessionId), 'aria-label': t('panelClose') }, '×')),
        h(DeepPtcPanel, props)), document.body) : null;
      return h(React.Fragment, null,
        h('div', { ref: marker, className: 'dpt-capsule-row', 'data-placement': placement },
          placement === 'dock' ? h(CapsuleButton, { ...props, open: native || open }) : null,
          panel),
        open && !layout && typeof ReactDOM?.createPortal !== 'function' ? h(DeepPtcPanel, { ...props, inline: true }) : null);
    }

    // At 125 % scaling the sticky composer can come to rest on half a device pixel, and its text then
    // flickers between two rows while scrolling (#45). The composer's height decides where it rests, so it
    // is padded to whole device pixels. Nothing is padded at whole-number scaling.
    function alignToDevicePixels(seat) {
      if (typeof ResizeObserver !== 'function') return undefined;
      let pad = 0;
      const align = () => {
        const ratio = globalThis.devicePixelRatio || 1;
        const height = seat.getBoundingClientRect().height - pad;
        const device = height * ratio;
        const missing = Math.ceil(device - 0.01) - device;
        const next = Number.isInteger(ratio) || missing < 0.02 ? 0 : missing / ratio;
        if (Math.abs(next - pad) < 0.01) return;
        pad = next;
        seat.style.paddingBottom = pad ? `${pad}px` : '';
      };
      const observer = new ResizeObserver(align);
      observer.observe(seat, { box: 'border-box' });
      globalThis.addEventListener?.('resize', align);
      align();
      return () => { observer.disconnect(); globalThis.removeEventListener?.('resize', align); seat.style.paddingBottom = ''; };
    }

    function DockHost(props) {
      // Registered for every session; only Deep PTC sessions draw the capsule.
      if (projectionValue(props.useProjection, 'agentPreset') !== 'evolve-ptc') return null;
      return h(Boundary, null, h(PanelHost, props));
    }

    // The compact capsule in the composer toolbar, beside the host's own controls (conversation.input.right).
    function ToolbarHost(props) {
      usePanel();
      const placement = resolvePlacement(useCompactComposer());
      if (projectionValue(props.useProjection, 'agentPreset') !== 'evolve-ptc' || placement !== 'toolbar') return null;
      return h(Boundary, null, h(CapsuleButton, { ...props, compact: true }));
    }

    // The whole panel as a sidebar page. It reuses the props of the conversation's own panel host (its
    // live hooks), and without one (another mode, or not mounted) shows what applies to new sessions.
    function SidebarPanel({ sessionId, form, t, ...rest }) {
      usePanel();
      const id = sessionId ?? SESSIONS.current()?.id;
      const host = id === undefined ? undefined : PANEL.hosts.get(id)?.current;
      return h('div', { className: 'dpt-sidebar-panel' },
        h(DeepPtcPanel, { ...rest, ...host, sessionId: id, form: host?.form ?? form, t }));
    }

    const PLACEMENT_NOTES = { dock: 'panelMoved', toolbar: 'panelMovedToolbar', hidden: 'panelMovedHidden' };

    function TabHost(props) {
      const { sessionId, t } = props;
      usePanel();
      if (PANEL.location === 'sidebar') return h(SidebarPanel, props);
      const placement = resolvePlacement(useCompactComposer());
      const id = sessionId ?? SESSIONS.current()?.id;
      return h('div', { className: 'dpt-side-section' },
        h('p', { className: 'dpt-side-note' }, t(PLACEMENT_NOTES[placement])),
        h('button', { type: 'button', className: 'dpt-btn dpt-btn-block', disabled: id === undefined, onClick: () => PANEL.open(id) }, t('panelOpen')));
    }

    function TabTitle({ t }) {
      return h('span', { className: 'dpt-tab-title' }, t('sideTitle'));
    }

    return { PLACEMENTS, LOCATIONS, PANEL, usePanel, useCompactComposer, resolvePlacement, DockHost, ToolbarHost, SessionPanelSection, SidebarPanel, TabHost, TabTitle };
  }
  const { PLACEMENTS, LOCATIONS, PANEL, usePanel, useCompactComposer, resolvePlacement, DockHost, ToolbarHost, SessionPanelSection, SidebarPanel, TabHost, TabTitle } = createPanelHost({ React, h, ReactDOM, HOST, PLUGIN, Boundary, SESSIONS, appearancePlugin, envLabel, useSettingsForm, projectionValue, BETTER_TAB, BETTER, TAB_KIND, readStored, writeStored, subagentRows, DeepPtcPanel });


  // Settings → Deep PTC: the plugin manager card and four modules (basic, skills,
  // cards, Deep Group) with their sections: environment card, notices, appearance, capsule and panel placement,
  // diagnostics, the skill list and the card switches.
  function createSettingsPage({ React, h, tf, appearancePlugin, getEffects, getEffectsChoice, subscribeEffects, toggleEffects, diagnostics, SkillSwitch, skillSummary, SoundSettings, useFormValue, useFeatures, allowedEnvironments, shellLabel, PLACEMENTS, LOCATIONS, BETTER, PANEL, usePanel, useCompactComposer, resolvePlacement }) {
    function Card({ view, form, t }) {
      const subscribe = React.useCallback(listener => form.subscribe(listener), [form]);
      const read = React.useCallback(() => form.getSnapshot(), [form]);
      const state = React.useSyncExternalStore(subscribe, read, read);
      const [environment, setEnvironment] = React.useState('auto');
      const [distribution, setDistribution] = React.useState('');
      const [shellExecutable, setShellExecutable] = React.useState('');
      const [saving, setSaving] = React.useState(false);
      const [message, setMessage] = React.useState('');
      const [failed, setFailed] = React.useState(false);
      const draftRevision = React.useRef();
      const dirty = React.useRef(false);
      React.useEffect(() => {
        if (!state.value || dirty.current) return;
        setEnvironment(state.value.environment);
        setDistribution(state.value.wslDistribution ?? '');
        setShellExecutable(state.value.shellExecutable ?? '');
        draftRevision.current = state.revision;
      }, [state.value, state.revision]);
      if (view === 'summary') return t('summary');
      if (state.status !== 'ready') return h('p', null, t('loading'));
      const platform = state.value.hostPlatform;
      const allowed = allowedEnvironments(platform);
      const windowsBash = platform === 'win32' && environment === 'bash';
      const stale = dirty.current && draftRevision.current !== state.revision;
      const disabled = !state.writable || saving || stale;
      const changed = () => {
        if (!dirty.current) draftRevision.current = state.revision;
        dirty.current = true;
        setMessage('');
      };
      async function save(event) {
        event.preventDefault();
        if (disabled || !dirty.current) return;
        setSaving(true); setMessage(''); setFailed(false);
        try {
          const ok = await form.mutate([
            { op: 'set', path: ['environment'], value: environment },
            { op: 'set', path: ['wslDistribution'], value: distribution.trim() },
            { op: 'set', path: ['shellExecutable'], value: windowsBash ? shellExecutable.trim() : shellExecutable },
          ], draftRevision.current);
          if (!ok) throw new Error('Configuration was rejected');
          dirty.current = false;
          const latest = form.getSnapshot();
          draftRevision.current = latest.revision;
          setEnvironment(latest.value?.environment ?? environment);
          setDistribution(latest.value?.wslDistribution ?? distribution.trim());
          setShellExecutable(latest.value?.shellExecutable ?? shellExecutable);
          setMessage('saved');
        } catch {
          setFailed(true); setMessage('failed');
        } finally { setSaving(false); }
      }
      const effective = environment === 'auto'
        ? (state.value.hostPlatform === 'win32' ? 'powershell' : state.value.hostPlatform === 'darwin' ? 'zsh' : 'bash')
        : environment;
      const choices = (Array.isArray(state.value.shellChoices) ? state.value.shellChoices : [])
        .filter(item => item && item.family === effective && typeof item.id === 'string');
      const showShell = effective !== 'wsl' && choices.length > 0;
      const control = { width: '100%', padding: '8px 10px', borderRadius: '6px',
        color: 'inherit', background: 'var(--dsw-alias-bg-base)', border: '1px solid var(--dsw-alias-border-l1)' };
      return h('form', { onSubmit: save, style: { display: 'grid', gap: '12px', maxWidth: '600px' } },
        h('label', { htmlFor: 'deep-ptc-environment' }, t('environment')),
        h('select', { id: 'deep-ptc-environment', value: environment, disabled, style: control,
          onChange: event => {
            changed();
            const next = event.target.value;
            if (platform === 'win32' && (environment === 'bash' || next === 'bash')) setShellExecutable('');
            setEnvironment(next);
          } },
        ...['auto', 'wsl', 'powershell', 'zsh', 'bash'].map(value =>
          h('option', { key: value, value, disabled: !allowed.includes(value) }, t(platform === 'win32' && value === 'bash' ? 'windowsBash' : value)))),
        environment === 'wsl' ? h(React.Fragment, null,
          h('label', { htmlFor: 'deep-ptc-distribution' }, t('distribution')),
          h('input', { id: 'deep-ptc-distribution', value: distribution, disabled, style: control,
            onChange: event => { changed(); setDistribution(event.target.value); } }),
          h('p', null, t('distributionHint')), h('p', null, t('wslHint'))) : null,
        windowsBash ? h(React.Fragment, null,
          h('label', { htmlFor: 'deep-ptc-shell' }, t('bashPath')),
          h('input', { id: 'deep-ptc-shell', value: shellExecutable, disabled, style: control, required: true,
            onChange: event => { changed(); setShellExecutable(event.target.value); } }),
          h('p', null, t('bashPathHint'))) : showShell ? h(React.Fragment, null,
          h('label', { htmlFor: 'deep-ptc-shell' }, t('shell')),
          h('select', { id: 'deep-ptc-shell', value: shellExecutable, disabled, style: control,
            onChange: event => { changed(); setShellExecutable(event.target.value); } },
          h('option', { value: '' }, t('shellAuto')),
          ...choices.map(item => h('option', { key: item.id, value: item.id }, shellLabel(item.label, t)))),
          h('p', null, t('shellHint'))) : null,
        h('p', null, t('sessions')),
        !state.writable ? h('p', { role: 'status' }, t('readOnly')) : null,
        message ? h('p', { role: failed ? 'alert' : 'status' }, t(message)) : null,
        stale && !saving ? h('div', { role: 'alert' }, t('changed'), ' ',
          h('button', { type: 'button', className: 'dpt-btn', onClick: () => {
            dirty.current = false;
            draftRevision.current = state.revision;
            setEnvironment(state.value.environment ?? 'auto');
          setDistribution(state.value.wslDistribution ?? '');
          setShellExecutable(state.value.shellExecutable ?? '');
            setMessage(''); setFailed(false);
          } }, t('reloadLatest'))) : null,
        h('button', { type: 'submit', disabled: disabled || (windowsBash && !shellExecutable.trim()),
          style: { justifySelf: 'start', padding: '7px 16px' } }, t(saving ? 'saving' : 'save')),
      );
    }

    function VisualEffectsSection({ t }) {
      const enabled = React.useSyncExternalStore(subscribeEffects, getEffects, getEffects);
      const choice = React.useSyncExternalStore(subscribeEffects, getEffectsChoice, getEffectsChoice);
      const appearance = choice === undefined ? appearancePlugin() : undefined;
      const label = t('visualEffects');
      return h('section', { className: 'dpt-side-section dpt-side-effects', 'aria-label': label },
        h('div', { className: 'dpt-side-label' }, h('span', null, label),
          h(SkillSwitch, { on: enabled, label, onChange: toggleEffects })),
        h('p', { className: 'dpt-side-note' }, appearance ? tf(t, 'visualEffectsAuto', { name: appearance }) : t('visualEffectsHint')));
    }

    // One switch row shared by the basic and cards modules. It owns its write and its error line, so a
    // rejected save never hides the rest of the panel.
    function ToggleRow({ form, t, setting, labelKey, hintKey, on: shown, locked = false, defaultOn = true }) {
      const snapshot = React.useSyncExternalStore(
        React.useCallback(fn => form?.subscribe?.(fn) ?? (() => {}), [form]),
        React.useCallback(() => form?.getSnapshot?.(), [form]));
      const stored = snapshot?.value?.[setting];
      const pending = React.useRef(false);
      const [busy, setBusy] = React.useState(false);
      const on = shown ?? stored ?? defaultOn;
      const [failed, setFailed] = React.useState(false);
      const writable = snapshot?.writable !== false && typeof form?.mutate === 'function';
      async function set(value) {
        if (!writable || locked || pending.current) return; pending.current = true; setBusy(true);
        setFailed(false);
        try {
          const ok = await form.mutate([{ op: 'set', path: [setting], value }], snapshot.revision);
          if (!ok || ok.ok === false) setFailed(true);
        } catch { setFailed(true); } finally { pending.current = false; setBusy(false); }
      }
      return h('div', { className: 'dpt-side-section', 'data-evolve-key': setting },
        h('div', { className: 'dpt-side-label' }, h('span', null, t(labelKey)),
          h(SkillSwitch, { on, label: t(labelKey), disabled: !writable || locked || busy, onChange: value => { void set(value); } })),
        h('p', { className: 'dpt-side-note' }, t(hintKey)),
        failed ? h('p', { className: 'dpt-side-note', role: 'alert' }, t('failed')) : null);
    }

    // The popup choice only exists on the desktop host, which is also where notifyHost is native.
    function NotifyPopupRow({ form, t }) {
      const native = useFormValue(form, 'notifyHost') === 'native';
      const popup = useFormValue(form, 'notifyPopup') ?? 'always';
      const [failed, setFailed] = React.useState(false);
      const writable = form?.getSnapshot?.()?.writable !== false && form !== undefined;
      if (!native) return null;
      async function set(value) {
        if (!writable) return;
        setFailed(false);
        try {
          const ok = await form.mutate([{ op: 'set', path: ['notifyPopup'], value }], form.getSnapshot().revision);
          if (!ok) setFailed(true);
        } catch { setFailed(true); }
      }
      return h('div', { className: 'dpt-side-section' },
        h('div', { className: 'dpt-side-label' }, h('span', null, t('noticePopup'))),
        h('div', { className: 'dpt-seg', role: 'radiogroup', 'aria-label': t('noticePopup') }, ...['always', 'away', 'off'].map(value =>
          h('button', { key: value, type: 'button', role: 'radio', className: 'dpt-seg-btn', 'aria-checked': popup === value, disabled: !writable,
            onClick: () => { void set(value); } }, t('noticePopup_' + value)))),
        h('p', { className: 'dpt-side-note' }, t('noticePopupHint')),
        failed ? h('p', { className: 'dpt-side-note', role: 'alert' }, t('failed')) : null);
    }

    // The feature tree (features.js). A feature whose parent is off is greyed and has no effect, but keeps
    // the user's own choice, which returns when the parent is turned back on.
    const FEATURE_LABELS = {
      conversationCards: ['cardsSwitch', 'cardsSwitchHint'], questionCards: ['questionSwitch', 'questionSwitchHint'],
      taskSystem: ['taskSwitch', 'taskSwitchHint'], deepSleep: ['sleepSwitch', 'sleepSwitchHint'],
      projectProposals: ['proposalSwitch', 'proposalSwitchHint'], mobileCards: ['mobileSwitch', 'mobileSwitchHint'],
      noticeAnswers: ['noticeAnswerSwitch', 'noticeAnswerSwitchHint'], projectCards: ['projectSwitch', 'projectSwitchHint'],
      creativeMode: ['creativeModeSwitch', 'creativeModeSwitchHint'], virtualDsh: ['virtualSwitch', 'virtualSwitchHint'],
      deepGroup: ['deepGroupSwitch', 'deepGroupSwitchHint'],
      sounds: ['soundsSwitch', 'soundsSwitchHint'], notifySound: ['noticeSound', 'noticeSoundHint'], notifyDone: ['noticeDone', 'noticeDoneHint'],
    };
    function FeatureRow({ form, t, name, depth = 0 }) {
      const features = useFeatures(form);
      const [labelKey, hintKey] = FEATURE_LABELS[name];
      const blocked = features.blockedBy(name);
      return h('div', { className: 'dpt-feature', 'data-evolve-key': name, 'data-depth': depth || undefined, 'data-blocked': blocked ? '' : undefined },
        h(ToggleRow, { form, t, setting: name, labelKey, hintKey, on: features.own(name), locked: blocked !== undefined }),
        blocked ? h('p', { className: 'dpt-side-note dpt-feature-blocked' }, tf(t, 'featureBlocked', { parent: t(FEATURE_LABELS[blocked][0]) })) : null);
    }
    const rows = (form, t, list) => list.map(([name, depth]) => h(FeatureRow, { key: name, form, t, name, depth }));

    function CardsSettingsSection({ form, t }) {
      return h(React.Fragment, null, ...rows(form, t, [['conversationCards', 0], ['questionCards', 1], ['taskSystem', 2], ['deepSleep', 3],
        ['projectProposals', 1], ['mobileCards', 1], ['noticeAnswers', 1], ['projectCards', 0]]));
    }

    const PLACEMENT_LABELS = { auto: 'placementAuto', dock: 'placementDock', toolbar: 'placementToolbar', hidden: 'placementHidden' };

    function CapsulePlacementSection({ t }) {
      usePanel();
      const compact = useCompactComposer();
      const label = t('capsulePlacement');
      const note = PANEL.placement === 'auto'
        ? `${tf(t, 'placementAutoNow', { place: t(PLACEMENT_LABELS[resolvePlacement(compact)]) })}${t('placementHint')}`
        : t('placementHint');
      return h('section', { className: 'dpt-side-section', 'aria-label': label },
        h('div', { className: 'dpt-side-label' }, h('span', null, label)),
        h('div', { className: 'dpt-seg', role: 'radiogroup', 'aria-label': label },
          ...PLACEMENTS.map(option => h('button', { key: option, type: 'button', role: 'radio', className: 'dpt-seg-btn',
            'aria-checked': option === PANEL.placement, onClick: () => PANEL.setPlacement(option) }, t(PLACEMENT_LABELS[option])))),
        h('p', { className: 'dpt-side-note' }, note));
    }

    const LOCATION_LABELS = { beside: 'locationBeside', sidebar: 'locationSidebar' };

    function PanelLocationSection({ t }) {
      usePanel();
      const label = t('panelLocation');
      return h('section', { className: 'dpt-side-section', 'aria-label': label },
        h('div', { className: 'dpt-side-label' }, h('span', null, label)),
        h('div', { className: 'dpt-seg', role: 'radiogroup', 'aria-label': label },
          ...LOCATIONS.map(option => h('button', { key: option, type: 'button', role: 'radio', className: 'dpt-seg-btn',
            'aria-checked': option === PANEL.location, onClick: () => PANEL.setLocation(option) }, t(LOCATION_LABELS[option])))),
        h('p', { className: 'dpt-side-note' }, `${t('locationHint')}${BETTER.service ? t('locationBetter') : ''}`));
    }

    function DiagnosticsSection({ t }) {
      const [text, setText] = React.useState('');
      const [copied, setCopied] = React.useState(false);
      async function copy() {
        const value = diagnostics();
        setText(value);
        try { await navigator.clipboard.writeText(value); setCopied(true); } catch { setCopied(false); }
      }
      return h('section', { 'data-evolve-key': 'diagnostics', 'aria-label': t('diagTitle') },
        h('h3', null, t('diagTitle')),
        h('div', { className: 'dpt-settings-row' }, h('p', { className: 'dpt-side-note' }, t('diagHint')),
          h('button', { type: 'button', className: 'dpt-btn', onClick: () => { void copy(); } }, copied ? t('diagCopied') : t('diagCopy'))),
        text ? h('pre', { className: 'dpt-diag' }, text) : null);
    }

    // The Deep PTC settings page: the environment form, the effects switch and diagnostics.
    // Skill manager: every skill the plugin and DSH can load, with one "model visible" switch each.
    // The list comes from the plugin's own route, so it also works before any conversation exists.
    const SKILLS_API = '/deep-ptc/skills';

    function skillSourceLabel(source, t) {
      const value = String(source ?? '');
      if (value === 'plugin') return t('skillSourcePlugin');
      if (value === 'bundled') return t('skillSourceBundled');
      if (value.startsWith('project')) return t('skillSourceProject');
      if (value.startsWith('user')) return t('skillSourceUser');
      return t('skillSourceOther');
    }

    function SkillsSettingsSection({ form, t }) {
      const features = useFeatures(form);
      const [rows, setRows] = React.useState(null);
      const [origin, setOrigin] = React.useState('builtin');
      const [failed, setFailed] = React.useState(false);
      const [busy, setBusy] = React.useState('');
      const [query, setQuery] = React.useState('');
      const [generation, refresh] = React.useState(0);
      React.useEffect(() => {
        let live = true;
        setFailed(false);
        if (typeof fetch !== 'function') { setFailed(true); setRows([]); return undefined; }
        fetch(SKILLS_API + '/list').then(response => {
          if (!response.ok) throw new Error('list failed');
          return response.json();
        }).then(value => {
          if (!live) return;
          setRows(Array.isArray(value?.skills) ? value.skills : []);
          setOrigin(typeof value?.origin === 'string' ? value.origin : 'builtin');
        }).catch(() => { if (live) { setFailed(true); setRows([]); } });
        return () => { live = false; };
      }, [generation]);
      const writable = form?.getSnapshot?.()?.writable !== false && form !== undefined;
      async function toggle(row) {
        if (!writable || row.locked || busy) return;
        setBusy(row.name);
        setFailed(false);
        try {
          const response = await fetch(SKILLS_API + '/set', { method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ name: row.name, hidden: row.hidden !== true }) });
          if (!response.ok) throw new Error('save failed');
          setRows(current => (current ?? []).map(candidate => candidate.name === row.name
            ? { ...candidate, hidden: !row.hidden } : candidate));
        } catch { setFailed(true); }
        finally { setBusy(''); }
      }
      if (rows === null) return h('p', { className: 'dpt-side-note' }, failed ? t('skillsFailed') : t('skillsLoading'));
      const needle = query.trim().toLowerCase();
      const shown = rows.map(row => row.feature ? { ...row, locked: true, hidden: !features.effective(row.feature) } : row)
        .filter(row => needle === '' || row.name.toLowerCase().includes(needle)
        || String(row.description ?? '').toLowerCase().includes(needle)
        || skillSummary(row, t).toLowerCase().includes(needle));
      return h(React.Fragment, null,
        h('p', { className: 'dpt-side-note' }, t('skillsHint'), origin === 'builtin' ? ' ' + t('skillsOriginBuiltin') : ''),
        h('div', { className: 'dpt-settings-row' },
          h('span', { role: 'status', className: 'dpt-side-note' }, t('skillsSection') + ' · ' + shown.length + ' / ' + rows.length),
          h('button', { type: 'button', className: 'dpt-btn', disabled: !!busy,
            onClick: () => { setRows(null); refresh(n => n + 1); } }, t('skillsRefresh'))),
        rows.length > 0 ? h('input', { className: 'dpt-skill-filter', type: 'search', 'aria-label': t('skillsFilter'), value: query, placeholder: t('skillsFilter'),
          onChange: event => setQuery(event.target.value) }) : null,
        shown.length === 0 && !failed ? h('p', { className: 'dpt-side-note' }, rows.length === 0 ? t('skillsEmpty') : t('skillsNoMatch')) : null,
        shown.length === 0 ? null : h('ul', { className: 'dpt-skill-list' }, ...shown.map(row => h('li', { key: row.name, className: 'dpt-skill-row' },
          h('div', { className: 'dpt-skill-main' },
            h('div', { className: 'dpt-skill-name' }, h('code', null, row.name),
              h('span', { className: 'dpt-skill-source' }, skillSourceLabel(row.source, t)),
              row.locked && FEATURE_LABELS[row.feature] ? h('span', { className: 'dpt-skill-required' },
                tf(t, row.hidden ? 'featureSkillOff' : 'featureSkillRequired', { feature: t(FEATURE_LABELS[row.feature][0]) })) : null,
              row.modelInvocable === false ? h('span', { className: 'dpt-skill-source' }, t('skillsUserOnly')) : null),
            row.description ? h('p', { className: 'dpt-skill-desc' }, skillSummary(row, t)) : null),
          h(SkillSwitch, { on: row.hidden !== true, label: row.name, disabled: !writable || row.locked || !!busy, onChange: () => { void toggle(row); } })))),
        failed ? h('p', { className: 'dpt-side-note', role: 'alert' }, t('skillsFailed')) : null,
        h('p', { className: 'dpt-side-note' }, t('skillsHiddenNote')));
    }

    // The settings page in three modules. Only the active panel is visible; the others stay mounted so
    // an unsaved environment draft and the skill filter survive a switch.
    const SETTINGS_TABS = ['basic', 'skills', 'cards', 'group', 'evolve'];

    const SETTINGS_TAB_LABEL = { basic: 'settingsTabBasic', skills: 'settingsTabSkills', cards: 'settingsTabCards', group: 'settingsTabGroup', evolve: 'settingsTabEvolve' };

    function SettingsTabs({ tab, onChange, t }) {
      const refs = React.useRef([]);
      const move = (event, index) => {
        const last = SETTINGS_TABS.length - 1;
        const next = event.key === 'ArrowRight' ? (index === last ? 0 : index + 1)
          : event.key === 'ArrowLeft' ? (index === 0 ? last : index - 1)
          : event.key === 'Home' ? 0 : event.key === 'End' ? last : -1;
        if (next < 0) return;
        event.preventDefault();
        onChange(SETTINGS_TABS[next]);
        refs.current[next]?.focus?.();
      };
      return h('div', { className: 'dpt-seg dpt-settings-tabs', role: 'tablist', 'aria-label': t('settingsTabs') },
        ...SETTINGS_TABS.map((id, index) => h('button', {
          key: id, ref: node => { refs.current[index] = node; }, type: 'button', role: 'tab', className: 'dpt-seg-btn',
          id: 'evolve-ptc-settings-tab-' + id, 'aria-selected': tab === id,
          'aria-controls': 'evolve-ptc-settings-panel-' + id, tabIndex: tab === id ? 0 : -1,
          onClick: () => onChange(id), onKeyDown: event => move(event, index),
        }, t(SETTINGS_TAB_LABEL[id]))));
    }

    function SettingsPanel({ id, tab, children }) {
      return h('div', { className: 'dpt-settings-panel', role: 'tabpanel',
        id: 'evolve-ptc-settings-panel-' + id, 'aria-labelledby': 'evolve-ptc-settings-tab-' + id,
        hidden: tab !== id }, children);
    }

    // Deep Group custom CLI paths: the persisted, highest-priority override for arbitrary install locations.
    // Owns its own draft and save so a rejected write never hides the rest of the settings page.
    const cliNames = groupCliNames();
    const cliPaths = (stored = {}) => Object.fromEntries(Object.keys(cliNames).map(id => [id, stored[id] ?? '']));
    function GroupCliPathsSection({ form, t }) {
      const subscribe = React.useCallback(listener => form.subscribe(listener), [form]);
      const read = React.useCallback(() => form.getSnapshot(), [form]);
      const state = React.useSyncExternalStore(subscribe, read, read);
      const [draft, setDraft] = React.useState(cliPaths);
      const [saving, setSaving] = React.useState(false);
      const [message, setMessage] = React.useState('');
      const [failed, setFailed] = React.useState(false);
      const dirty = React.useRef(false);
      const revision = React.useRef();
      React.useEffect(() => {
        if (!state.value || dirty.current) return;
        setDraft(cliPaths(state.value.groupCliPaths ?? {}));
        revision.current = state.revision;
      }, [state.value, state.revision]);
      if (state.status !== 'ready') return null;
      const stale = dirty.current && revision.current !== state.revision;
      const disabled = !state.writable || saving || stale;
      const control = { width: '100%', padding: '8px 10px', borderRadius: '6px', color: 'inherit',
        background: 'var(--dsw-alias-bg-base)', border: '1px solid var(--dsw-alias-border-l1)' };
      async function save(event) {
        event.preventDefault();
        if (disabled || !dirty.current) return;
        setSaving(true); setMessage(''); setFailed(false);
        try {
          const value = Object.fromEntries(Object.entries(draft).map(([id, path]) => [id, path.trim()]));
          const ok = await form.mutate([{ op: 'set', path: ['groupCliPaths'], value }], revision.current);
          if (!ok) throw new Error('Configuration was rejected');
          dirty.current = false;
          revision.current = form.getSnapshot().revision;
          setMessage('saved');
        } catch {
          setFailed(true); setMessage('failed');
        } finally { setSaving(false); }
      }
      const field = (id, label) => h(React.Fragment, { key: id },
        h('label', { htmlFor: 'dpt-group-path-' + id }, label),
        h('input', { id: 'dpt-group-path-' + id, value: draft[id], disabled, style: control, placeholder: t('groupCliPathPlaceholder'),
          onChange: event => { dirty.current = true; setMessage(''); setDraft(current => ({ ...current, [id]: event.target.value })); } }));
      return h('section', { 'data-evolve-key': 'groupCliPaths', 'aria-label': t('groupCliPathsTitle') },
        h('h3', null, t('groupCliPathsTitle')),
        h('p', { className: 'dpt-side-note' }, t('groupCliPathsHint')),
        h('form', { onSubmit: save, style: { display: 'grid', gap: '8px', maxWidth: '600px' } },
          ...Object.entries(cliNames).map(([id, label]) => field(id, label)),
          !state.writable ? h('p', { role: 'status' }, t('readOnly')) : null,
          message ? h('p', { role: failed ? 'alert' : 'status' }, t(message === 'saved' ? 'groupCliPathsSaved' : 'groupCliPathsFailed')) : null,
          stale && !saving ? h('div', { role: 'alert' }, t('changed'), ' ',
          h('button', { type: 'button', className: 'dpt-btn', onClick: () => {
            dirty.current = false;
            revision.current = state.revision;
            setDraft(cliPaths(state.value.groupCliPaths ?? {}));
            setMessage(''); setFailed(false);
          } }, t('reloadLatest'))) : null,
        h('button', { type: 'submit', disabled, style: { justifySelf: 'start', padding: '7px 16px' } }, t(saving ? 'saving' : 'groupCliPathsSave'))));
    }

    function Ratings({ form, t }) {
      const subscribe = React.useCallback(fn => form.subscribe(fn), [form]);
      const read = React.useCallback(() => form.getSnapshot(), [form]);
      const state = React.useSyncExternalStore(subscribe, read, read);
      const [draft, edit] = React.useState(null);
      const [extra, setExtra] = React.useState('');
      const [busy, setBusy] = React.useState(false);
      const [message, report] = React.useState('');
      if (state.status !== 'ready') return null;
      const value = draft?.rows ?? state.value.groupRatings ?? [];
      const members = { dsh: 'DSH', ...cliNames };
      const external = value.map(r => r.member).filter(id => /^x-[a-z0-9][a-z0-9-]{1,30}$/.test(id));
      const stale = !!draft && draft.revision !== state.revision;
      const locked = busy || !state.writable || stale;
      const change = rows => { report(''); edit({ rows, revision: draft?.revision ?? state.revision }); };
      const update = (member, patch) => change([...value.filter(r => r.member !== member),
        { member, score: 0, cost: 'unknown', skills: [], note: '', ...value.find(r => r.member === member), ...patch }]);
      const rating = (label, n, set, optional) => h('select', { 'aria-label': label, value: n || 0, disabled: locked,
        onChange: e => set(Number(e.target.value)) }, optional ? h('option', { value: 0 }, t('teamUnrated')) : null,
        ...[1,2,3,4,5].map(i => h('option', { key: i, value: i }, i + ' / 5')));
      async function save() {
        if (!draft || locked) return;
        setBusy(true);
        try {
          for (const row of value) {
            const names = row.skills.map(s => s.name.trim());
            if (names.some(n => !n) || new Set(names).size !== names.length) { report('teamInvalidSkill'); return; }
          }
          const ok = await form.mutate([{ op: 'set', path: ['groupRatings'], value }], draft.revision);
          if (!ok) throw new Error();
          edit(null); report('teamSaved');
        } catch { report('teamSaveFailed'); } finally { setBusy(false); }
      }
      return h('section', { className: 'dpt-ratings', 'data-evolve-key': 'groupRatings' },
        h('h3', null, t('teamRatings')), h('p', { className: 'dpt-side-note' }, t('teamRatingsHint')),
        ...[...Object.keys(members), ...external].map(member => {
          const row = value.find(r => r.member === member) ?? { skills: [] };
          const skills = row.skills ?? [];
          const name = members[member] ?? member;
          const setSkill = (index, next) => update(member, { skills: skills.map((s, i) => i === index ? { ...s, ...next } : s) });
          return h('fieldset', { key: member, disabled: locked },
            h('legend', null, name),
            h('div', null, rating(name + ' ' + t('teamScore'), row.score, score => update(member, { score }), true),
              h('select', { value: row.cost ?? 'unknown', 'aria-label': name + ' ' + t('teamCost'),
                onChange: e => update(member, { cost: e.target.value }) },
                ...['unknown','low','medium','high'].map(k => h('option', { key: k, value: k }, t('teamCost_' + k)))),
              h('input', { value: row.note ?? '', maxLength: 240, placeholder: t('teamNote'), 'aria-label': name + ' ' + t('teamNote'),
                onChange: e => update(member, { note: e.target.value }) })),
            ...skills.map((s, i) => h('div', { key: i },
              h('input', { value: s.name, maxLength: 32, 'aria-label': t('teamDomain'), placeholder: t('teamDomain'),
                onChange: e => setSkill(i, { name: e.target.value }) }),
              rating(name + ' ' + s.name, s.score, score => setSkill(i, { score }), false),
              h('button', { type: 'button', 'aria-label': t('teamRemove'), onClick: () => update(member, { skills: skills.filter((_, j) => i !== j) }) }, '×'))),
            h('button', { type: 'button', disabled: skills.length >= 10, onClick: () => update(member, { skills: [...skills, { name: '', score: 3 }] }) }, t('teamAddSkill')),
            external.includes(member) ? h('button', { type: 'button', onClick: () => change(value.filter(r => r.member !== member)) }, t('teamRemove')) : null);
        }),
        h('div', null, h('input', { value: extra, placeholder: t('teamExternalId'), 'aria-label': t('teamExternalId'), disabled: locked, onChange: e => setExtra(e.target.value) }),
          h('button', { type: 'button', disabled: locked || value.length >= 80 || !/^x-[a-z0-9][a-z0-9-]{1,30}$/.test(extra) || external.includes(extra),
            onClick: () => { update(extra, {}); setExtra(''); } }, t('teamAddExternal'))),
        h('div', null, h('button', { type: 'button', disabled: locked || !draft, onClick: save }, t('teamSaveRatings')),
          stale && !busy ? h('span', { role: 'alert' }, t('changed')) : null,
          draft ? h('button', { type: 'button', disabled: busy, onClick: () => { edit(null); report(''); } },
            t(stale ? 'reloadLatest' : 'teamReload')) : null,
          message ? h('span', { role: 'status' }, t(message)) : null));
    }

    function BasicSettings({ form, t }) {
      return h(React.Fragment, null,
        h('section', { 'data-evolve-key': 'environment', 'aria-label': t('environment') },
          form ? h(Card, { form, t }) : h('p', { className: 'dpt-side-note' }, t('readOnly'))),
        h('section', { 'aria-label': t('modesSection') }, h('h3', null, t('modesSection')),
          ...rows(form, t, [['creativeMode', 0], ['virtualDsh', 1], ['deepGroup', 0]])),
        h('section', { 'data-evolve-key': 'notifyVolume', 'aria-label': t('soundSection') }, h('h3', null, t('soundSection')),
          ...rows(form, t, [['sounds', 0], ['notifySound', 1], ['notifyDone', 1]]),
          h(NotifyPopupRow, { form, t }),
          h(SoundSettings, { form, t })),
        h('section', { 'data-evolve-key': 'appearance', 'aria-label': t('appearance') }, h('h3', null, t('appearance')),
          h(VisualEffectsSection, { t }), h(PanelLocationSection, { t }), h(CapsulePlacementSection, { t })),
        h(DiagnosticsSection, { t }));
    }

    function SettingsFinder({ t, developerKeys, onChoose }) {
      const [query, setQuery] = React.useState('');
      const needle = query.trim().toLowerCase();
      const cards = ['conversationCards', 'questionCards', 'taskSystem', 'deepSleep', 'projectProposals',
        'mobileCards', 'noticeAnswers', 'projectCards'];
      const index = needle ? [
        ['basic', 'environment', t('environment'), 'WSL Bash PowerShell Zsh shellExecutable wslDistribution ' + t('shell')],
        ...Object.entries(FEATURE_LABELS).map(([key, [label]]) =>
          [cards.includes(key) ? 'cards' : 'basic', key, t(label)]),
        ['basic', 'notifyVolume', t('soundVolume'), t('noticePopup') + ' notifyPopup notifyCardSound notifyDoneSound'],
        ['basic', 'appearance', t('appearance'), t('visualEffects') + ' ' + t('capsulePlacement') + ' ' + t('panelLocation')],
        ['basic', 'diagnostics', t('diagTitle')],
        ['skills', 'autoKeepSkills', t('autoKeepSkills'), t('skillsFilter')],
        ['group', 'nativeText', t('nativeText')],
        ['group', 'groupRatings', t('teamRatings'), Object.values(cliNames).join(' ') + ' ' + t('teamCost')],
        ['group', 'groupCliPaths', t('groupCliPathsTitle'), Object.values(cliNames).join(' ')],
        ...developerKeys.map(([key, label, group]) => ['evolve', key, label, group]),
      ] : [];
      const matches = index.filter(item =>
        [...item, t(SETTINGS_TAB_LABEL[item[0]])].join(' ').toLowerCase().includes(needle));
      function choose([tab, key]) {
        setQuery('');
        onChoose(tab, key);
      }
      return h('div', { className: 'ev-lookup' },
        h('input', { type: 'search', value: query, placeholder: t('settingsFind'), 'aria-label': t('settingsFind'),
          onChange: event => setQuery(event.target.value),
          onKeyDown: event => {
            if (event.nativeEvent?.isComposing) return;
            if (event.key === 'Escape' && query) { event.stopPropagation(); setQuery(''); }
            if (event.key === 'Enter' && matches.length) { event.preventDefault(); choose(matches[0]); }
          } }),
        needle === '' ? null : !matches.length ? h('p', { role: 'status' }, t('settingsEmpty'))
          : h('div', { className: 'ev-results' }, ...matches.map(item =>
            h('button', { type: 'button', key: item[1], onClick: () => choose(item) },
              h('span', null, t(SETTINGS_TAB_LABEL[item[0]]) + ' · ' + item[2]), h('code', null, item[1])))));
    }

    function SettingsPage({ form, t, developer, developerKeys }) {
      const [tab, setTab] = React.useState('basic');
      const container = React.useRef(null);
      const [target, setTarget] = React.useState(null);
      React.useEffect(() => {
        if (!target) return;
        const area = container.current?.querySelector('[data-evolve-key="' + target.key + '"]');
        if (area) {
          const details = area.closest?.('details');
          if (details) details.open = true;
          const field = area.querySelector('input:enabled,select:enabled,button:enabled') ?? area;
          if (field === area) area.tabIndex = -1;
          field.focus({ preventScroll: true });
          area.scrollIntoView?.({ block: 'center' });
        }
        setTarget(null);
      }, [target]);
      return h('div', { ref: container, className: 'dpt-settings ev-settings' },
        h(SettingsFinder, { t, developerKeys, onChoose(id, key) { setTab(id); setTarget({ key }); } }),
        h(SettingsTabs, { tab, onChange: setTab, t }),
        h(SettingsPanel, { id: 'basic', tab }, h(BasicSettings, { form, t })),
        h(SettingsPanel, { id: 'skills', tab },
          h(ToggleRow, { form, t, setting: 'autoKeepSkills', defaultOn: false, labelKey: 'autoKeepSkills', hintKey: 'autoKeepSkillsHint' }),
          h(SkillsSettingsSection, { form, t })),
        h(SettingsPanel, { id: 'cards', tab }, h(CardsSettingsSection, { form, t })),
        h(SettingsPanel, { id: 'group', tab }, form ? h(React.Fragment, null,
          h(ToggleRow, { form, t, setting: 'nativeText', defaultOn: false, labelKey: 'nativeText', hintKey: 'nativeTextHint' }),
          h(Ratings, { form, t }),
          h(GroupCliPathsSection, { form, t })) : h('p', null, t('readOnly'))),
        h(SettingsPanel, { id: 'evolve', tab }, developer));
    }

    const SettingsIcon = ({ size = 16 }) => h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
      h('path', { d: 'M2.5 4.5h6M2.5 8h11M2.5 11.5h8', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
      h('circle', { cx: 11.5, cy: 4.5, r: 1.6, stroke: 'currentColor', strokeWidth: 1.3 }));

    return { Card, SettingsPage, SettingsIcon };
  }
  const { Card, SettingsPage, SettingsIcon } = createSettingsPage({ React, h, tf, appearancePlugin, getEffects, getEffectsChoice, subscribeEffects, toggleEffects, diagnostics, SkillSwitch, skillSummary, SoundSettings, useFormValue, useFeatures, allowedEnvironments, shellLabel, PLACEMENTS, LOCATIONS, BETTER, PANEL, usePanel, useCompactComposer, resolvePlacement });

  // When this conversation's model starts the virtual DSH, the user gets to see it: it opens in the right
  // sidebar once, when it runs, if the conversation is on screen.
  const OPENED_KEY = `${PLUGIN}:virtual-opened`;
  function openVirtual(status, sessionId, element) {
    const open = status?.open;
    if (status?.state !== 'running' || !status.url || open?.session !== sessionId || Date.now() - open.at > 15 * 60_000) return;
    if (!(element?.parentElement?.getClientRects?.().length > 0)) return;
    try {
      if (globalThis.sessionStorage?.getItem(OPENED_KEY) === String(open.at)) return;
      globalThis.sessionStorage?.setItem(OPENED_KEY, String(open.at));
      HOST.ctx?.get?.('sidebarRight')?.openTab('browser', { params: { url: status.url } });
    } catch (error) { console.warn(`[${PLUGIN}] virtual DSH did not open:`, error); }
  }

  function SessionBridge(props) {
    const { sessionId } = props;
    const marker = React.useRef(null);
    const preset = projectionValue(props.useProjection, 'agentPreset');
    // A stalled projection must not disable the delivery deadline.
    useCardPresence(!preset || preset === 'evolve-ptc' ? sessionId : undefined);
    const statuses = typeof props.useSessionStatus === 'function' ? props.useSessionStatus(state => state) : undefined;
    const busy = statuses?.get?.(sessionId)?.running === true;
    React.useEffect(() => { SESSIONS.set(sessionId, { id: sessionId, preset, busy, el: marker.current }); }, [sessionId, preset, busy]);
    React.useEffect(() => () => SESSIONS.del(sessionId), [sessionId]);
    React.useEffect(() => SESSIONS.watch(marker.current?.parentElement), []);
    const virtual = projectionValue(props.useProjection, 'deepPtcVirtual')?.status;
    React.useEffect(() => { openVirtual(virtual, sessionId, marker.current); }, [virtual, sessionId]);
    return h('span', { ref: marker, hidden: true, 'aria-hidden': 'true', 'data-dpt-bridge': sessionId });
  }

  // Per-conversation props for the panel and its composer capsule.
  function sessionTools(child) {
    return sessionId => {
      const jobs = child.get?.('jobs');
      const props = {
        reply: text => sendReply(child, sessionId, text),
        runProject: payload => runProjectCommand(child, sessionId, payload),
        runVirtual: payload => runVirtualCommand(child, sessionId, payload),
        reset: () => {
          const execute = child.remote?.commands?.execute;
          if (typeof execute !== 'function') return Promise.resolve({ ok: true, value: undefined });
          return execute(sessionId, '/deep-ptc-reset-tools', []);
        },
        runSleep: payload => {
          const execute = child.remote?.commands?.execute;
          if (typeof execute !== 'function') return Promise.resolve({ ok: false, error: { message: 'unavailable' } });
          return execute(sessionId, '/deep-ptc-sleep ' + JSON.stringify(payload), []);
        },
        runCreative: payload => {
          const execute = child.remote?.commands?.execute;
          if (typeof execute !== 'function') return Promise.resolve({ ok: false, error: { message: 'unavailable' } });
          return execute(sessionId, '/deep-ptc-creative ' + JSON.stringify(payload), []);
        },
        runTaskControl: payload => runTaskControlCommand(child, sessionId, payload),
      };
      if (jobs?.state && typeof jobs.watchRows === 'function') {
        props.hooks = { jobs: jobs.state };
        props.watchJobs = id => jobs.watchRows(id);
      }
      return props;
    };
  }

  function apply(ctx, configForms) {
    HOST.ctx = ctx;
    const t = ctx.locale.bind('deep-ptc');
    const subscribeLocale = listener => ctx.locale.subscribe?.(listener) ?? noSubscribe();
    const readLocale = () => ctx.locale.getSnapshot?.()?.revision ?? 0;
    const useLocaleRevision = () => React.useSyncExternalStore(subscribeLocale, readLocale, readLocale);
    function LocalizedSlot({ component, ...props }) {
      useLocaleRevision();
      return h(component, { ...props, t: props.t ?? t });
    }
    // A slot the plugin can do without: when the host cannot register it, the host's default stays.
    const optional = (slots, spec, render) => {
      try { slots.inject(spec.name, () => slots.register(spec, render)); } catch { /* the host's default stays */ }
    };
    // A command row kept out of the chat: a failed command still shows its error in place.
    const quietCommand = key => props => h(LocalizedSlot, { ...props, component: ({ node, t: tt }) => node?.outcome?.kind === 'error'
      ? h('div', { className: 'dpt-command-error', role: 'status' }, commandText(node.outcome.text, tt))
      : h('span', { hidden: true, 'data-dpt-hidden-command': key }) });
    ctx.effect(() => ctx.locale.register('deep-ptc', dictionaries));
    installPresetLabels(ctx.slots, t, useLocaleRevision);
    try {
      ctx.inject?.(['remote', 'remote.session'], child => {
        REMOTE_SESSION.current = child;
        child.effect(() => () => { if (REMOTE_SESSION.current === child) REMOTE_SESSION.current = undefined; }, `${PLUGIN}: session messages`);
      });
    } catch { /* reply buttons report that the message could not be sent */ }
    try {
      ctx.inject?.(['remote'], child => installNotices(child, {
        setting: key => formValue(configForms.get(NS), key), deep: id => SESSIONS.map.get(id)?.preset === 'evolve-ptc' }));
    } catch { /* cards keep working without sounds */ }
    try {
      ctx.inject?.(['sessions', 'uiSession'], child => installWaiting(child));
    } catch { /* the session list keeps its running spinner */ }
    try {
      ctx.inject?.(['uiWorkspace'], child => installOpenBridge(child, {
        setting: key => formValue(configForms.get(NS), key), workspace: () => child.uiWorkspace ?? HOST.ctx?.get?.('uiWorkspace') }));
    } catch { /* a host without workspace navigation keeps the notice as a focus-only action */ }
    ctx.effect(() => injectCss(), `${PLUGIN}: style`);
    ctx.effect(() => watchActiveSession(), `${PLUGIN}: active session`);
    ctx.effect(() => {
      if (typeof window?.addEventListener !== 'function') return () => {};
      const sync = event => PANEL.sync(event);
      window.addEventListener('storage', sync);
      return () => window.removeEventListener('storage', sync);
    }, `${PLUGIN}: panel preferences`);
    const form = configForms.get(NS);
    const connect = () => joinedSettings.attach({ Page: SettingsPage, form: configForms.get(NS), t });
    ctx.effect(() => typeof configForms.whileServed === 'function'
      ? configForms.whileServed([NS], connect) : connect());
    // Without these renderers the host shows its generic command rows.
    optional(ctx.slots, { name: 'conversation.chat.commandview', key: SKILL_COMMAND_NAME, locale: 'deep-ptc' },
      props => h(LocalizedSlot, { ...props, component: SkillCommandRow }));
    optional(ctx.slots, { name: 'conversation.chat.commandview', key: CARD_COMMAND_NAME, locale: 'deep-ptc' },
      props => h(LocalizedSlot, { ...props, component: CardCommandRow }));
    try {
      ctx.inject?.(['uiConversation', 'remote', 'remote.commands'], child => {
        const prefix = 'plugin:dsh-deep-ptc-mode/';
        function inline(kind, match, component, inject, dataOf = () => ({})) {
          // One kind registers on its own: a failure here used to take every later card kind with it,
          // silently, because the whole batch shared one try/catch.
          try {
            child.uiConversation.events.register({
              kind, target: 'chat', match,
              start: (_context, match) => match, update: context => context.state,
              buildViewNode(context) {
                const first = context.start ?? context.matches[0];
                if (!first) return null;
                return { key: context.key, kind, id: context.id, target: 'chat', anchorSeq: first.event.seq,
                  location: first.location, visibility: 'visible', groupTree: 'turn', data: { anchor: context.id, ...dataOf(first.event, context.matches) } };
              },
            });
            child.slots.inject('conversation.chat.node', () => child.slots.register({
              name: 'conversation.chat.node', key: kind, locale: 'deep-ptc', inject,
            }, props => h(LocalizedSlot, { ...props, anchor: props.node.data.anchor, component, form })));
          } catch (error) {
            console.warn('[deep-ptc] the ' + kind + ' card did not register', error);
          }
        }
        const start = id => ({ id: String(id), role: 'start' });
        inline('deep-ptc-cards', { [prefix + 'cards']: event => {
          const r = event.data;
          if (r?.op === 'phase' && r.next) return start(r.next.rev);
          return r?.op === 'show' ? start(r.group ?? r.rev) : r?.v === 1 ? start(event.seq) : null;
        } }, ConversationCards, sessionId => ({
          sessionId, run: (id, action, extra) => runCardCommand(child, sessionId, { id, action, ...extra }),
        }));
        const assignment = event => {
          const message = event.data?.message ?? event.data;
          if (message?.source?.kind !== 'agent-message' || !Array.isArray(message.content)) return;
          const block = message.content.find(row => row.type === 'text' && row.text?.startsWith('[Deep PTC task assignment]\n'));
          if (!block) return;
          const [, title, ...lines] = block.text.split('\n');
          const items = lines.filter(line => line.startsWith('- ')).map(line => line.slice(2));
          if (title && items.length) return { title, items };
        };
        inline('deep-ptc-assignment', { 'user/message': event => assignment(event) ? start(event.seq) : null },
          AssignmentCard, undefined, assignment);
        // A task brief from 2.8.1 or earlier: a read-only marker where it was; the task view shows its items.
        inline('deep-ptc-task-brief', { [prefix + 'brief']: event => event.data?.rev ? start(event.data.anchor ?? event.data.rev) : null },
          LegacyBriefInline, undefined);
        inline('deep-ptc-project-proposals', {
          [prefix + 'project']: event => event.data?.inlineNew !== false && event.data?.proposals?.length ? start(event.seq) : null,
          [prefix + 'project-proposal']: event => start(event.data?.anchor ?? event.seq),
        }, ProjectInline, sessionId => ({ sessionId, run: payload => runProjectCommand(child, sessionId, payload), reply: text => sendReply(child, sessionId, text) }));
        child.slots.inject('conversation.input.dock', () => child.slots.register({
          name: 'conversation.input.dock', id: 'deep-ptc-group-approval', order: 3, locale: 'deep-ptc',
          inject: sessionId => ({ sessionId }),
        }, props => h(Boundary,null,h(LocalizedSlot,{ ...props,form,component:GroupApprovalDock }))));
        // Cards that wait for the user, answerable here even when the chat did not draw them (#69).
        child.slots.inject('conversation.input.dock', () => child.slots.register({
          name: 'conversation.input.dock', id: 'deep-ptc-waiting', order: 4, locale: 'deep-ptc',
          inject: sessionId => ({ sessionId, run: (id, action, extra) => runCardCommand(child, sessionId, { id, action, ...extra }, 'dock') }),
        }, props => h(LocalizedSlot, { ...props, form, component: WaitingDock })));
        // The confirmed task sits in the composer dock beside the host's plan (todo order 0).
        child.slots.inject('conversation.input.dock', () => child.slots.register({
          name: 'conversation.input.dock', id: 'deep-ptc-task', order: 5, locale: 'deep-ptc',
          inject: sessionId => ({ sessionId, runTaskControl: payload => runTaskControlCommand(child, sessionId, payload) }),
        }, props => h(LocalizedSlot, { ...props, form, component: TaskDock })));
        // A compaction asks which loaded skills stay; the question sits in the dock while the turn waits.
        child.slots.inject('conversation.input.dock', () => child.slots.register({
          name: 'conversation.input.dock', id: 'deep-ptc-skills', order: 7, locale: 'deep-ptc',
          inject: sessionId => ({ sessionId, setSkill: (name, enabled) => runSkillCommand(child, sessionId, { action: 'set', name, enabled }),
            setAll: enabled => runSkillCommand(child, sessionId, { action: 'all', enabled }),
            decide: id => runSkillCommand(child, sessionId, { action: 'decide', id }) }),
        }, props => h(LocalizedSlot, { ...props, component: SkillDock })));
        // In a subagent's conversation: what the user writes here also reaches the parent.
        child.slots.inject('conversation.input.dock', () => child.slots.register({
          name: 'conversation.input.dock', id: 'deep-ptc-direct', order: 6, locale: 'deep-ptc',
        }, props => h(LocalizedSlot, { ...props, component: DirectNote })));
        child.slots.inject('conversation.session.header.actions', () => child.slots.register({
          name: 'conversation.session.header.actions', id: 'deep-ptc-project-sync',
          inject: sessionId => ({ sessionId, refresh: () => runProjectCommand(child, sessionId, { op: 'refresh' }) }),
        }, props => h(ProjectSync, { ...props, form })));
      });
    } catch { /* the conversation keeps working without the card */ }
    // The Virtual DSH card asks for its status through a command: keep those rows out of the chat.
    optional(ctx.slots, { name: 'conversation.chat.commandview', key: 'deep-ptc-virtual-dsh', locale: 'deep-ptc' },
      () => h('span', { hidden: true, 'data-dpt-hidden-command': 'deep-ptc-virtual-dsh' }));
    optional(ctx.slots, { name: 'conversation.chat.commandview', key: BRIEF_COMMAND_NAME, locale: 'deep-ptc' }, quietCommand(BRIEF_COMMAND_NAME));
    optional(ctx.slots, { name: 'conversation.chat.commandview', key: PROJECT_COMMAND_NAME, locale: 'deep-ptc' }, quietCommand(PROJECT_COMMAND_NAME));
    optional(ctx.slots, { name: 'conversation.chat.commandview', key: TASK_CONTROL_COMMAND_NAME, locale: 'deep-ptc' }, quietCommand(TASK_CONTROL_COMMAND_NAME));
    for (const key of ['deep-ptc-creative', 'deep-ptc-sleep']) {
      optional(ctx.slots, { name: 'conversation.chat.commandview', key, locale: 'deep-ptc' }, quietCommand(key));
    }
    optional(ctx.slots, { name: 'conversation.chat.commandview', key: GROUP_COMMAND, locale: 'deep-ptc' }, quietCommand(GROUP_COMMAND));
    // The header focuses the model console, with the same content in a compact overlay.
    optional(ctx.slots, { name: 'conversation.session.header.actions', id: 'deep-ptc-group', order: 30, locale: 'deep-ptc' },
      props => h(Boundary, null, h(LocalizedSlot, { ...props, form, component: ModelHeader })));
    try {
      // Only an explicit legacy session opt-in can mount one of the old chat tabs.
      ctx.inject?.(['remote', 'remote.commands'], child => {
        child.effect(() => {
          const tabDisposers = new Map();
          const syncGroupTabs = () => {
            const current = SESSIONS.current();
            const deepOn = current?.preset === 'evolve-ptc' && formValue(form, 'deepGroup') !== false;
            const awake = deepOn && legacy.has(current.id) ? GROUP_STORE.awakeOf(current.id) : [];
            GROUP_CLI_IDS.forEach((member, idx) => {
              const wanted = awake.includes(member);
              const existing = tabDisposers.get(member);
              if (wanted && existing === undefined) {
                const dispose = child.slots.inject('conversation.view', () => child.slots.register({
                  name: 'conversation.view',
                  id: `deep-ptc-group-${member}`,
                  order: 52 + idx,
                  locale: 'deep-ptc',
                  label: () => t(GROUP_TAB_KEY[member]),
                }, props => h(Boundary, null, h(LocalizedSlot, { ...props, member, component: GroupChatView,
                  taskDock: options => h('div', { className: 'dpt-group-decisions' }, h(WaitingDock, { ...options, form,
                    run: (id, action, extra) => runCardCommand(child, options.sessionId, { id, action, ...extra }, 'dock') })) }))));
                tabDisposers.set(member, dispose);
              } else if (!wanted && existing !== undefined) {
                tabDisposers.delete(member);
                existing?.();
              }
            });
          };
          // Team progress is there whenever Deep Group is on, with or without an awake CLI.
          let teamTab;
          const syncTeamTab = () => {
            const current = SESSIONS.current();
            const wanted = current?.preset === 'evolve-ptc' && formValue(form, 'deepGroup') !== false;
            if (wanted && teamTab === undefined) {
              teamTab = child.slots.inject('conversation.view', () => child.slots.register({
                name: 'conversation.view', id: 'deep-ptc-team', order: 51, locale: 'deep-ptc', label: () => t('teamTab'),
              }, props => h(Boundary, null, h(LocalizedSlot, { ...props, component: TeamProgressView }))));
            } else if (!wanted && teamTab !== undefined) { const stop = teamTab; teamTab = undefined; stop?.(); }
          };
          const syncAll = () => { syncGroupTabs(); syncTeamTab(); };
          syncAll();
          SESSIONS.subs.add(syncAll);
          GROUP_STORE.awakeSubs.add(syncGroupTabs);
          const unsubscribe = form?.subscribe?.(syncAll);
          return () => {
            SESSIONS.subs.delete(syncAll);
            teamTab?.();
            teamTab = undefined;
            GROUP_STORE.awakeSubs.delete(syncGroupTabs);
            unsubscribe?.();
            for (const dispose of tabDisposers.values()) dispose?.();
            tabDisposers.clear();
          };
        }, `${PLUGIN}: Deep Group chat tabs`);
      });
    } catch { /* conversations keep their other views */ }
    try {
      // The 特点卡片 view joins 对话 / 轨迹 / 统计 only while a Deep PTC conversation is on screen and
      // project cards are on; other conversations still read the cards in their prompt.
      ctx.inject?.(['remote', 'remote.commands'], child => {
        child.effect(() => {
          let dispose;
          const sync = () => {
            const wanted = SESSIONS.current()?.preset === 'evolve-ptc' && formValue(form, 'projectCards') !== false;
            if (wanted && dispose === undefined) {
              dispose = child.slots.inject('conversation.view', () => child.slots.register({
                name: 'conversation.view', id: 'deep-ptc-project', order: 50, locale: 'deep-ptc', label: () => t('projectTab'),
                inject: sessionId => ({ sessionId, run: payload => runProjectCommand(child, sessionId, payload), reply: text => sendReply(child, sessionId, text) }),
              }, props => h(LocalizedSlot, { ...props, component: ProjectView })));
            } else if (!wanted && dispose !== undefined) { const stop = dispose; dispose = undefined; stop?.(); }
          };
          sync();
          SESSIONS.subs.add(sync);
          const unsubscribe = form?.subscribe?.(sync);
          return () => { SESSIONS.subs.delete(sync); unsubscribe?.(); dispose?.(); dispose = undefined; };
        }, `${PLUGIN}: project cards view`);
      });
    } catch { /* conversations keep their other views */ }
    // Each conversation header reports which session is on screen and whether it works.
    optional(ctx.slots, { name: 'conversation.session.header.actions', id: 'deep-ptc-session', order: 31 },
      props => h(Boundary, null, h(SessionBridge, props)));
    ctx.inject?.(['sidebarRight'], child => {
      const mounted = child.sidebarRight?.mounted;
      const slots = child.slots;
      if (!mounted || !slots?.entries || !slots.subscribe) return;
      optional(slots, { name: 'conversation.session.panel.section', id: 'deep-ptc-cast', order: 4,
        locale: 'deep-ptc', label: () => t('castTitle') },
        props => h(Boundary, null, h(LocalizedSlot, { ...props, mounted, slots, component: CastPanel })));
    });
    try {
      ctx.inject?.(['remote', 'remote.commands'], child => {
        // RC's Session panel supplies its own session hooks, including in the narrow overlay.
        child.effect(() => {
          const run = (id, input) => child.remote.commands.execute(id, '/deep-ptc-group ' + JSON.stringify({ ...input, sessionId:id }), []);
          HOST.runModels = run;
          return () => { if (HOST.runModels === run) delete HOST.runModels; };
        });
        optional(child.slots, { name:'conversation.session.panel.section', id:'deep-ptc-models', order:3,
          locale:'deep-ptc', label:()=>t('groupTitle') },
          props => h(Boundary,null,h(LocalizedSlot,{ ...props, form, component:ModelPanel })));
        optional(child.slots, { name: 'conversation.session.panel.section', id: 'deep-ptc', order: 5,
          locale: 'deep-ptc', label: () => t('sideTitle'), inject: sessionTools(child) },
          props => h(Boundary, null, h(LocalizedSlot, { ...props, form, component: SessionPanelSection })));
        // The capsule renders in the composer's own dock, in the page flow.
        optional(child.slots, { name: 'conversation.composer.dock', id: 'deep-ptc-side', order: 89, locale: 'deep-ptc', inject: sessionTools(child) },
          props => h(LocalizedSlot, { ...props, form, component: DockHost }));
        // The compact capsule joins the host's tool row, so a one-row composer keeps one row.
        optional(child.slots, { name: 'conversation.input.right', id: 'deep-ptc-capsule', order: 80, locale: 'deep-ptc' },
          props => h(LocalizedSlot, { ...props, form, component: ToolbarHost }));
      });
    } catch { /* the composer stays usable when this slot cannot register */ }
    try {
      // The tab holds a button that opens the panel. It is listed on the sidebar's new-tab guide only
      // while the capsule is hidden, as the way back to the panel; saved tabs open in any placement.
      ctx.inject?.(['remote', 'remote.commands', 'sidebarRightTabs'], child => {
        child.effect(() => {
          let hidden;
          let dispose;
          const register = () => {
            const next = !BETTER.service && (PANEL.placement === 'hidden' || PANEL.location === 'sidebar');
            if (next === hidden) return;
            hidden = next;
            dispose?.();
            dispose = child.sidebarRightTabs.register({
              id: PLUGIN, kind: TAB_KIND, title: () => t('sideTitle'),
              guide: hidden ? [{ id: TAB_KIND, order: 60, title: () => t('sideTitle'), description: () => t('sideGuide') }] : [],
            });
          };
          register();
          const unsubscribe = PANEL.subscribe(register);
          return () => { unsubscribe(); dispose?.(); };
        }, `${PLUGIN}: sidebar tab type`);
        child.slots.inject('sidebar.right.pane.tab', () => child.slots.register({
          name: 'sidebar.right.pane.tab', key: PLUGIN, locale: 'deep-ptc', inject: sessionTools(child),
        }, props => h(LocalizedSlot, { ...props, form, component: TabHost })));
        child.slots.inject('sidebar.right.pane.tab.title', () => child.slots.register({
          name: 'sidebar.right.pane.tab.title', key: PLUGIN,
        }, props => h(LocalizedSlot, { ...props, component: TabTitle })));
      });
    } catch { /* without a right sidebar the capsule opens the panel in place */ }
    try {
      // With dsh-better-sidebar the panel is one of its pages (right sidebar or bottom workbench).
      ctx.inject?.(['betterSidebar'], child => {
        child.effect(() => {
          const service = child.betterSidebar ?? child.get?.('betterSidebar');
          if (typeof service?.registerTab !== 'function') return () => {};
          const dispose = service.registerTab({
            id: BETTER_TAB, title: () => t('sideTitle'), description: () => t('sideGuide'), order: 60, single: true,
            component: ({ scope }) => h(Boundary, null, h(LocalizedSlot, { component: SidebarPanel, sessionId: scope?.sessionId, form })),
          });
          BETTER.service = service;
          PANEL.emit();
          return () => {
            if (BETTER.service === service) { BETTER.service = undefined; PANEL.emit(); }
            dispose?.();
          };
        }, `${PLUGIN}: better sidebar tab type`);
      });
    } catch { /* the host's own sidebar tab stays */ }
  }
  return { apply, inject };
} }).factory(require);
      return tools.apply(child, forms);
    }
    if (typeof formsOf(ctx)?.get !== "function" && typeof ctx.inject === "function") ctx.inject(["slots", "locale", "configForms"], start);
    else start(ctx);
  }
}) });
