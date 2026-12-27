// A command from a button just pressed by the user is itself the running card.
// Preserve the step wait and every other policy, including any second card.
import { AsyncLocalStorage } from 'node:async_hooks';
import { waitingCards, waitingElsewhere } from './ledger.mjs';

const button = new AsyncLocalStorage();

export async function runButton(agent, commandId, version, command, run) {
  const call = { agent, commandId, id:version.id, rev:version.rev, command, active:true };
  try { return await button.run(call, run); }
  finally { call.active = false; }
}

export function ownsOnlyRunningCard(exec, session, runtime) {
  const current = button.getStore();
  if (!current?.active || !current.commandId || current.agent !== exec.agent || current.agent.session !== session ||
      current.commandId !== exec.callId || !['pwsh','zsh','bash'].includes(exec.name) ||
      current.command !== exec.arguments?.command) return false;
  const pending = waitingCards(session,runtime);
  if (pending.length !== 1 || pending[0].phase !== 'stopping' || pending[0].id !== current.id ||
      pending[0].rev !== current.rev || waitingElsewhere(session,runtime).length) return false;
  current.active = false;
  return true;
}
