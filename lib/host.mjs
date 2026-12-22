/**
 * 从该插件（安装在 profile 的 node_modules 里）动态加载宿主官方模块，
 * 并给官方插件换一个「适配后的上下文」再启动（与上游 deep-ptc-mode 同构）。
 */
import { pathToFileURL } from 'node:url';
import { createResolver } from './resolve.mjs';
import { adaptContext, registering } from './adapt.mjs';

export async function importHost(ctx, specifier) {
  let entry = null;
  try {
    entry = createResolver(ctx).resolve(specifier);
  } catch {
    entry = null;
  }
  if (entry) return import(pathToFileURL(entry).href);
  return import(specifier);
}

export function pluginOf(namespace) {
  if (namespace && typeof namespace.apply === 'function') return namespace;
  if (namespace && typeof namespace.default === 'function') return namespace.default;
  if (namespace && namespace.default && typeof namespace.default.apply === 'function') return namespace.default;
  return namespace?.default ?? namespace;
}

async function started(ctx, plugin, options) {
  const fiber = ctx.plugin(plugin, options);
  try {
    if (fiber && typeof fiber.await === 'function') await fiber.await();
    else await fiber;
    return fiber;
  } catch (error) {
    try { await fiber?.dispose?.(); } catch {}
    throw error;
  }
}

/**
 * 启动官方插件 upstream，并把它的 apply 接到适配后的上下文上。
 * adapted 保留官方 inject/name/Config；失败时回退为官方原样启动（至少工具可用）。
 */
export async function applyOfficial(ctx, upstream, options, adapt, overrides) {
  const plugin = pluginOf(await importHost(ctx, upstream));
  const merged = overrides === undefined ? options : { ...(options && typeof options === 'object' ? options : {}), ...overrides };
  const tagged = child => adapt(adaptContext(child, {
    tools: tools => registering(tools, definition => ({ ...definition })),
  }));
  let adapted;
  if (typeof plugin === 'function') {
    adapted = /^\s*class\b/u.test(Function.prototype.toString.call(plugin))
      ? class AdaptedOfficial extends plugin {
          constructor(child, ...args) {
            super(tagged(child), ...args);
          }
        }
      : { ...plugin, apply: (child, config) => plugin(tagged(child), config) };
  } else if (plugin && typeof plugin.apply === 'function') {
    adapted = { ...plugin, name: plugin.name ?? upstream, apply: (child, config) => plugin.apply(tagged(child), config) };
  }
  if (adapted === undefined) {
    ctx.logger?.warn?.(('执行环境包装：' + upstream + ' 插件形状未知，按官方原样启动'));
    return started(ctx, plugin, options);
  }
  try {
    return await started(ctx, adapted, merged);
  } catch (error) {
    ctx.logger?.warn?.(('执行环境包装：' + upstream + ' 包装模式失败（' + (error?.message ?? String(error)) + '），回退官方原样启动'));
    return started(ctx, plugin, options);
  }
}
