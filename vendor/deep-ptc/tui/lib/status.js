// The prompt-line status field: the task's acceptance progress and how many decisions wait.
//
// The status line is display-only; the keys live on the panels and the /ptc-* commands.

export function installStatus(ctx, config, runtime) {
  let status;
  try { status = ctx.get('tuiStatus', false); } catch { status = undefined; }
  if (status === undefined || typeof status.set !== 'function') return () => {};
  let dispose;
  let last = '';
  const update = () => {
    const view = runtime.view;
    const task = view?.task;
    const shown = task?.available && task.status !== 'none';
    const execTag = task?.hold ? ' · 已暂停' : task?.stopped ? ' · 已停止' : '';
    const text = !shown && !view?.waiting ? '' : 'PTC' + (shown ? ' ' + task.label + (task.checks.total ? ' ' + task.checks.done + '/' + task.checks.total : '') + execTag : '')
      + (view.waiting ? ' · 待处理 ' + view.waiting : '');
    if (text === last) return;
    last = text;
    try { dispose?.(); } catch { /* older key */ }
    dispose = text === '' ? undefined : status.set('deep-ptc', text);
  };
  const off = runtime.subscribe(update);
  update();
  return () => { off(); try { dispose?.(); } catch { /* already gone */ } };
}
