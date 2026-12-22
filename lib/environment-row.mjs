/** 预设行插件：把当前执行环境写进系统提示，让模型知道命令跑在哪里。 */
import { environmentText, resolveEnvironment } from './environment.mjs';

export const name = 'evolve-ptc-environment';
export const inject = ['systemPrompt'];

export function apply(ctx, config) {
  const text = environmentText(
    config?.environment ?? 'auto',
    config?.wslDistribution ?? '',
    process.platform,
    config?.shellExecutable ?? '',
  );
  try {
    ctx.systemPrompt.section({
      name: 'evolve-ptc:execution-environment',
      order: 10190,
      text: () => text,
    });
  } catch {
    // 没有 systemPrompt 时仅通过预设行说明。
  }
}

export { resolveEnvironment };
