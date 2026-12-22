/** 预设行插件：把官方 bash-sandbox 执行器替换成映射到 WSL/Zsh/原生 Bash 的实现。 */
import { importHost, pluginOf } from './host.mjs';
function renderError(error) {
  return error?.message ?? String(error);
}
import { extensible, mappedExecutor } from './mapped-shell.mjs';

export const name = 'evolve-ptc-executor';
export const inject = [];

export async function apply(ctx, config) {
  const base = String(config?.base ?? '').trim();
  if (!base) throw new Error('evolve-ptc-executor 需要 base（官方执行器模块名）');
  let Base;
  try {
    Base = pluginOf(await importHost(ctx, base));
  } catch (error) {
    throw new Error(`加载官方执行器 ${base} 失败：${renderError(error)}`);
  }
  if (!extensible(Base)) {
    throw new Error(`${base} 不再暴露执行器 API（需要 class + static decorateResult + executeArgv）；已拒绝安装不兼容的映射执行器`);
  }
  // Cordis 把 apply 的返回值当作 effect 回收：fiber 不是合法 effect，不能返回。
  const fiber = ctx.plugin(mappedExecutor(Base, config.environment, config.wslDistribution ?? '', config.shellExecutable ?? ''), config.options ?? {});
  if (fiber && typeof fiber.then === 'function') await fiber;
}
