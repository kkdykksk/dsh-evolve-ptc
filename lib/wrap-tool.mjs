/**
 * 预设行插件：用适配后的上下文启动官方 shell 工具。
 * - 保留官方工具定义、执行与 jobs 逻辑；jobs.wait 可被用户插话提前唤醒；
 * - zsh 方言下把 bash 工具名改为 zsh，并对方言文案做替换。
 */
import { adaptContext, registering } from './adapt.mjs';
import { applyOfficial } from './host.mjs';
import { finishPromoted, steerableJobs, steerableTool, steeringWatch } from './reachable.mjs';

export const name = 'evolve-ptc-wrap-tool';
export const inject = [];

function dialectText(text, dialect) {
  if (typeof text !== 'string' || dialect !== 'zsh') return text;
  return text.replace(/\bbash\b/gu, 'zsh').replace(/\bBash\b/gu, 'Zsh');
}

export async function apply(ctx, config) {
  const upstream = String(config?.upstream ?? '').trim();
  if (!upstream) throw new Error('evolve-ptc-wrap-tool 需要 upstream（官方工具模块名）');
  const dialect = config?.dialect === 'zsh' ? 'zsh' : '';
  const watch = steeringWatch(ctx);
  try {
    ctx.effect?.(() => () => watch.dispose?.(), 'evolve-ptc steering watch');
  } catch {
    // 没有 effect 服务时保持监听直到预设卸载。
  }
  const options = config?.options && typeof config.options === 'object' ? config.options : {};
  // Cordis 把 apply 的返回值当作 effect 回收：这里不能把官方插件的 fiber 返回出去。
  await applyOfficial(ctx, upstream, options, child => adaptContext(child, {
    tools: tools => registering(tools, definition => steerableTool({
      ...definition,
      ...(dialect === 'zsh' ? {
        name: definition.name === 'bash' ? 'zsh' : definition.name,
        description: dialectText(definition.description, 'zsh'),
        parameters: definition.parameters && typeof definition.parameters === 'object' && Object.hasOwn(definition.parameters, 'description')
          ? { ...definition.parameters, description: dialectText(definition.parameters.description, 'zsh') }
          : definition.parameters,
      } : {}),
    }, finishPromoted)),
    systemPrompt: prompt => (dialect === 'zsh' ? new Proxy(prompt, {
      get(target, key) {
        if (key === 'section' && typeof target.section === 'function') {
          return section => {
            if (!section || typeof section !== 'object') return target.section(section);
            const next = { ...section };
            if (next.name === 'tool:bash') next.name = 'tool:zsh';
            if (typeof next.text === 'function') {
              const text = next.text;
              next.text = (...args) => dialectText(text(...args), 'zsh');
            } else {
              next.text = dialectText(next.text, 'zsh');
            }
            return target.section(next);
          };
        }
        const value = Reflect.get(target, key, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    }) : prompt),
    jobs: jobs => steerableJobs(jobs, watch),
  }));
}
