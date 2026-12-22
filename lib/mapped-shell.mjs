/** WSL / Zsh / 原生 Bash 执行器映射：继承官方 bash-sandbox 执行器，只替换 argv。 */
import { assertExecutionPolicy, shellArgv } from './environment.mjs';

export function extensible(Base) {
  return typeof Base === 'function' && typeof Base.decorateResult === 'function' && typeof Base.prototype?.executeArgv === 'function';
}

function argvOf(environment, spec, distribution, executable) {
  return shellArgv(environment, spec ?? {}, distribution, process.platform, executable);
}

export function mappedExecutor(Base, environment, distribution = '', executable = '') {
  return class MappedShellExecutor extends Base {
    async execute(spec) {
      assertExecutionPolicy(environment, spec?.sandboxPolicy);
      if (!spec?.sandboxPolicy || spec.sandboxPolicy.mode !== 'danger-full-access') return super.execute(spec);
      const handle = await super.executeArgv(spec, argvOf(environment, spec, distribution, executable));
      return Base.decorateResult(handle, result => ({ ...result, sandbox: { mode: spec.sandboxPolicy.mode, denied: false } }));
    }

    confine(command, policy, signal) {
      assertExecutionPolicy(environment, policy);
      return this.ctx.sandbox.confine(
        argvOf(environment, { command, workdir: policy?.workspaceRoot ?? '' }, distribution, executable),
        policy,
        signal,
      );
    }
  };
}
