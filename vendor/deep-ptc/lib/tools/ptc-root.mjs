// Mount the official PTC registry and retain its public binding view for this root's lifetime.
// The same program definition can be wrapped by the execution-host registry (origin chain).
import { importHost } from '../core/host.mjs';
import { rememberRoot } from './bindings.mjs';
import { rememberSdk } from './sdk-view.mjs';
import { delegatedRegistry } from '../interaction/subagent-sandbox.mjs';

export const name = 'deep-ptc-program-registry';
export const inject = ['tools', 'systemPrompt', 'ptcRuntime'];

export async function apply(ctx, config) {
  const { PtcToolRegistry } = await importHost('@deepseek-ai/dsh-tool-registry-ptc');
  const Registry = delegatedRegistry(PtcToolRegistry);
  const root = new Registry(ctx, { name: 'run_code', config, host: 'bound' });
  ctx.effect(() => rememberRoot(root), 'Deep PTC: program bindings');
  ctx.effect(() => rememberSdk(root), 'Deep PTC: program SDK');
  root.mountRoot();
}
