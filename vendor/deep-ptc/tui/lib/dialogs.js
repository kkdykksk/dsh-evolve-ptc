// The terminal cards. The web client draws them inline; the TUI draws the same decisions with the
// host's managed dialogs (select / confirm / input), one at a time, oldest waiting card first, and
// answers through the one card command (deep-ptc-card-act) with via=tui, exactly like the web card.
// Every kind the ledger holds is covered: display cards with buttons, question cards, the task cards
// (ask, confirm, adjust) and the deep sleep confirmation. A card waits however long the user takes.
//
// The dialog service is optional: an older TUI without tuiDialogs keeps the panels read-only.

const MAX_TITLE = 110;
const oneLine = text => String(text ?? '').replace(/\s+/gu, ' ').trim();
const cut = (text, max = MAX_TITLE) => {
  const flat = oneLine(text);
  return flat.length > max ? flat.slice(0, max - 1) + '…' : flat;
};

/**
 * @param ctx - the TUI plugin context.
 * @param config - resolved TUI config (dialogs can be turned off).
 * @param runtime - the shared terminal runtime.
 */
export function createDialogs(ctx, config, runtime) {
  let service;
  try { service = ctx.get('tuiDialogs', false); } catch { service = undefined; }
  const available = () => config.dialogs !== false && service !== undefined && typeof service.select === 'function';
  const dismissed = new Map();
  let running = false;

  const dismissedSet = () => {
    const id = runtime.active;
    let set = dismissed.get(id);
    if (set === undefined) { set = new Set(); dismissed.set(id, set); }
    return set;
  };
  const isDismissed = signature => dismissedSet().has(signature);
  const dismiss = signature => dismissedSet().add(signature);

  async function proposal(force = false) {
    const view = runtime.view;
    const pending = view?.project?.pending;
    if (!pending) return false;
    const signature = 'proposal|' + pending.id + '|' + (pending.stale ? 'stale' : '');
    if (!force && isDismissed(signature)) return false;
    if (force) dismissedSet().delete(signature);
    runtime.receipt('proposal:' + pending.id);
    const options = [];
    if (pending.stale) options.push({ id: 'merge', label: '按最新内容重新合并' });
    else {
      options.push({ id: 'yes', label: '批准' });
      for (const option of pending.options) options.push({ id: 'v:' + String(option.value), label: cut(option.label) + (option.hint ? ' · ' + cut(option.hint, 60) : '') });
    }
    options.push({ id: 'reject', label: '不采用' });
    let answer;
    try {
      answer = await service.select({ title: pending.question ? cut(pending.question) : '批准提案「' + cut(pending.title, 60) + '」吗？', options });
    } catch (error) { runtime.toast('Deep PTC：提案卡打开失败（' + (error?.message ?? error) + '）'); return false; }
    if (answer === undefined) { dismiss(signature); return false; }
    if (answer === 'merge') await runtime.action('deep-ptc-project', { op: 'rebase', proposal: pending.id, serverNotice: true });
    else if (answer === 'reject') await runtime.action('deep-ptc-project', { op: 'reject', proposal: pending.id, serverNotice: true });
    else if (answer === 'yes') await runtime.action('deep-ptc-project', { op: 'approve', proposal: pending.id, serverNotice: true });
    else if (typeof answer === 'string' && answer.startsWith('v:')) await runtime.action('deep-ptc-project', { op: 'approve', proposal: pending.id, choice: answer.slice(2), serverNotice: true });
    return true;
  }

  // One answer in the ledger's format (lib/cards/card-questions.mjs readAnswers): an option value, a
  // list of them, text, or { custom } for "其他".
  async function questionAnswer(question) {
    const options = Array.isArray(question.options) ? question.options : [];
    const type = question.type === 'multi' ? 'multi' : question.type === 'text' || options.length === 0 ? 'text' : 'single';
    if (type === 'text') {
      let value;
      try { value = await service.input({ title: cut(question.prompt), placeholder: question.placeholder || '输入你的回答' }); }
      catch { value = undefined; }
      return value === undefined ? { cancelled: true } : { value };
    }
    if (type === 'multi') {
      const selected = [];
      for (const option of options) {
        let picked;
        try { picked = await service.confirm({ title: cut(question.prompt), message: '选中「' + cut(option.label, 60) + '」？', confirmLabel: '选中', cancelLabel: '跳过' }); }
        catch { picked = false; }
        if (picked) selected.push(option.value);
      }
      return { value: selected };
    }
    const recommended = Array.isArray(question.recommended) ? question.recommended[0] : question.recommended;
    const choiceOptions = options.map(option => ({ id: 'v:' + String(option.value),
      label: cut(option.label) + (option.value === recommended ? '（推荐）' : '') + (option.hint ? ' · ' + cut(option.hint, 60) : '') }));
    choiceOptions.push({ id: 'other', label: '其他（输入你的回答）' });
    let picked;
    try { picked = await service.select({ title: cut(question.prompt), options: choiceOptions }); }
    catch { picked = undefined; }
    if (picked === undefined) return { cancelled: true };
    if (picked === 'other') {
      let custom;
      try { custom = await service.input({ title: cut(question.prompt), placeholder: '输入你的回答' }); }
      catch { custom = undefined; }
      return custom === undefined || custom.trim() === '' ? { cancelled: true } : { value: { custom: custom.trim() } };
    }
    return { value: String(picked).slice(2) };
  }

  async function select(title, options) {
    try { return await service.select({ title: cut(title), options }); } catch { return undefined; }
  }

  async function note(title, placeholder) {
    let value;
    try { value = await service.input({ title: cut(title), placeholder }); } catch { value = undefined; }
    return value === undefined ? undefined : value.trim();
  }

  // Like the web client (2.7.9): the card's conversation and the surface, so an answer is recorded with
  // where it came from and never lands in another conversation.
  const answeredHere = () => (runtime.active ? { sessionId: runtime.active, via: 'tui' } : { via: 'tui' });

  const answer = (version, answers) => runtime.action('deep-ptc-card-act', { id: version.id, rev: version.rev, ...answeredHere(), action: 'answer', answers });

  async function questions(version) {
    const answers = {};
    for (const question of version.questions) {
      const result = await questionAnswer(question);
      if (result.cancelled) return false;
      answers[question.id] = result.value;
    }
    await answer(version, answers);
    return true;
  }

  // The task confirmation card: the items as they will be recorded, then confirm or revise.
  async function confirmCard(version) {
    if (version.requiresHostShutdown) {
      const text = await note('警告：我不能关闭或重启当前 DSH 宿主，请修改任务', '例如，仅准备更新，由我手动重启');
      if (!text) return false;
      await answer(version, { decision: 'revise', note: text });
      return true;
    }
    const lines = version.items.slice(0, 6).map(item => item.id + ' ' + cut(item.text, 50)).join(' / ');
    const title = (version.mode === 'keep' ? '沿用当前任务卡「' : '确认任务卡「') + cut(version.title, 40) + '」？' + (lines ? ' ' + lines : '');
    const picked = await select(title, [{ id: 'confirm', label: version.mode === 'keep' ? '沿用，继续工作' : '确认' }, { id: 'revise', label: '修改（写下要改的地方）' }]);
    if (picked === undefined) return false;
    if (picked === 'confirm') { await answer(version, { decision: 'confirm' }); return true; }
    const text = await note('要改哪里？', '写下要修改的地方，模型会重新整理任务卡');
    if (!text) return false;
    await answer(version, { decision: 'revise', note: text });
    return true;
  }

  // The adjustment card: rows old beside new. Choosing rows one by one opens the full-screen scene.
  async function adjustCard(version) {
    const summary = version.rows.slice(0, 4).map(row => (row.id ?? '新增') + (row.op === 'drop' ? ' 放弃任务' : row.after ? ' → ' + cut(row.after, 40) : ' 删除')).join(' / ');
    const options = [{ id: 'apply', label: '全部应用' }];
    if (version.rows.length > 1) options.push({ id: 'rows', label: '逐条选择' });
    options.push({ id: 'reject', label: '不采用（任务卡不变）' });
    const picked = await select((version.blocked ? '有条目无法完成：' : '调整任务卡：') + cut(version.reason || version.title, 50) + (summary ? ' · ' + summary : ''), options);
    if (picked === undefined) return false;
    if (picked === 'rows') {
      if (runtime.openScene('deep-ptc-change')) return true;
      runtime.toast('Deep PTC：逐条选择的场景不可用，请在面板上全部应用或不采用');
      return false;
    }
    if (picked === 'apply') { await answer(version, { decision: 'apply' }); return true; }
    const text = await note('不采用的原因（可留空）', '可留空');
    if (text === undefined) return false;
    await answer(version, { decision: 'reject', ...text ? { note: text } : {} });
    return true;
  }

  async function sleepCard(version) {
    const rows = version.rows.slice(0, 4).map(row => row.label + '：' + cut(row.value, 40)).join(' / ');
    const picked = await select('开始深度睡眠？最多 ' + (version.rounds ?? 256) + ' 轮' + (rows ? ' · ' + rows : ''), [
      { id: 'start', label: '开始' + (version.quota !== undefined ? '（虚拟 DSH ' + version.quota + ' 次）' : '') }, { id: 'revise', label: '先修改（写下要改的地方）' }]);
    if (picked === undefined) return false;
    if (picked === 'start') { await answer(version, { decision: 'start' }); return true; }
    const text = await note('要改哪里？', '写下要修改的地方');
    if (text === undefined) return false;
    await answer(version, { decision: 'revise', ...text ? { note: text } : {} });
    return true;
  }

  async function buttons(version) {
    const values = {};
    for (const choice of version.choices) {
      if (choice.options.length === 0) continue;
      const value = await select(choice.label || '选择一个', choice.options.map(option => ({ id: String(option.value), label: cut(option.label, 60) })));
      if (value === undefined) return false;
      values[choice.name] = value;
    }
    for (const field of version.fields) {
      let value;
      try { value = await service.input({ title: cut(field.label), initial: String(field.value ?? '') }); }
      catch { value = undefined; }
      if (value === undefined) return false;
      values[field.name] = value;
    }
    let key;
    if (version.actions.length === 1) key = version.actions[0].id;
    else if (version.actions.length > 1) {
      key = await select('选择操作', version.actions.map(action => ({ id: String(action.id), label: cut(action.label, 60) })));
      if (key === undefined) return false;
    }
    if (key === undefined) { runtime.toast('Deep PTC：这张卡在终端里没有可执行的操作'); return false; }
    await runtime.action('deep-ptc-card-act', { id: version.id, rev: version.rev, ...answeredHere(), action: 'act', key, values });
    return true;
  }

  const BY_KIND = { question: questions, 'task-ask': questions, 'task-confirm': confirmCard, 'task-adjust': adjustCard, 'sleep-confirm': sleepCard, card: buttons };

  async function card(force = false) {
    const version = runtime.view?.cards?.latest;
    if (!version) return false;
    const signature = 'card|' + version.id + '|' + version.rev;
    if (!force && isDismissed(signature)) return false;
    if (force) dismissedSet().delete(signature);
    runtime.receipt('card:' + version.id + ':' + version.rev);
    const handle = BY_KIND[version.kind] ?? buttons;
    const done = await handle(version);
    if (!done) dismiss(signature);
    return done;
  }

  // The newest waiting adjustment card, opened row by row in the full-screen scene.
  async function change() {
    const version = runtime.view?.cards?.waiting?.find(card => card.kind === 'task-adjust' && !card.toParent);
    if (!version) { runtime.toast('Deep PTC：没有等待处理的调整卡'); return false; }
    if (runtime.openScene('deep-ptc-change')) return true;
    runtime.toast('Deep PTC：调整卡场景不可用');
    return false;
  }

  async function pump() {
    if (running || !available() || runtime.active === '') return;
    running = true;
    try {
      if (runtime.sceneOpen === true) return;
      if (await proposal()) return;
      if (await card()) return;
    } catch (error) {
      runtime.toast('Deep PTC：卡片处理失败（' + (error?.message ?? error) + '）');
    } finally {
      running = false;
    }
  }

  const api = {
    pump,
    proposal: () => { dismissedSet().clear(); void proposal(true); },
    card: () => { dismissedSet().clear(); void card(true); },
    change: () => { void change(); },
    dismissChange: () => { const version = runtime.view?.cards?.waiting?.find(card => card.kind === 'task-adjust'); if (version) dismiss('card|' + version.id + '|' + version.rev); },
    dispose() {},
  };
  return api;
}
