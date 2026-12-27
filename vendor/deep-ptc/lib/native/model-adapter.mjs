import { importHost } from '../core/host.mjs';
import { modelJournal } from './model-state.mjs';
import { auxiliaryText } from './auxiliary.mjs';
import { installCollaboration } from './collaboration.mjs';
import { createNativeTurns } from './model-turn.mjs';
import { NATIVE_CHANNELS, channelOf, nativeDirectory, nativeLabel, providerOf, sameRoute } from './model-directory.mjs';

// Native tool notifications are status only. No tool-call chunk is ever re-executed by the DSH loop.
export async function* nativeChunks(request, send) {
  let wake,
    finished = false,
    failure,
    final = '',
    accumulated = '';
  const queue = [];
  const notify = () => {
    wake?.();
    wake = undefined;
  };
  const pending = Promise.resolve()
    .then(() =>
      send(request, {
        text(delta) {
          if (typeof delta === 'string' && delta) {
            queue.push(delta);
            notify();
          }
        },
        tool() {},
      })
    )
    .then(
      result => {
        final = String(result ?? '');
      },
      error => {
        failure = error;
      }
    )
    .finally(() => {
      finished = true;
      notify();
    });
  let opened = false;
  while (!finished || queue.length) {
    if (!queue.length) {
      await new Promise(resolve => {
        wake = resolve;
      });
      continue;
    }
    const text = queue.splice(0).join('');
    if (!opened) {
      opened = true;
      yield { type: 'block-start', index: 0, blockType: 'text' };
    }
    accumulated += text;
    yield { type: 'text-delta', index: 0, text };
  }
  await pending;
  if (failure) throw failure;
  if (!opened && !final.trim()) throw new Error('CLI 未返回文本。请检查原生任务状态。 / Empty native reply.');
  if (!opened) yield { type: 'block-start', index: 0, blockType: 'text' };
  const tail = final.startsWith(accumulated)
    ? final.slice(accumulated.length)
    : !final || accumulated.trimEnd().endsWith(final.trim())
      ? ''
      : '\n\n' + final;
  if (tail) yield { type: 'text-delta', index: 0, text: tail };
  yield { type: 'block-end', index: 0, block: { type: 'text', text: accumulated + tail } };
  yield { type: 'finish', reason: { kind: 'stop' } };
}

export async function installNativeModels(ctx, { api, team, append, options, llmModule }) {
  const host = llmModule ?? (await importHost('@deepseek-ai/dsh-llm'));
  const journal = await modelJournal(ctx, append);
  const directory = nativeDirectory({ manager: api.manager, enabled: api.enabled, probeOptions: options.probeOptions });
  const turns = createNativeTurns({
    ctx,
    directory,
    journal,
    api,
    team,
    runnerFactory: options.runnerFactory,
    connect: options.connect,
    bridgeFactory: options.bridgeFactory,
  });
  const admitted = new WeakMap();
  let auxiliary = new AbortController();
  // The host can project attachments/tool headers into a different object before dispatch.
  // Observe only our own loop requests, retain the original read-only envelope for one call.
  ctx.on(
    'llm/stream',
    (raw, next) => {
      if (channelOf(raw.provider) && !raw.purpose && raw.signal && raw.sessionId && host.isAgentLoopRequest?.(raw)) {
        admitted.set(raw.signal, raw);
      }
      return next();
    },
    { global: true }
  );
  class CliAdapter extends host.LlmAdapter {
    providerInfo(provider) {
      return { id: provider, name: nativeLabel(channelOf(provider)) };
    }
    providerRetryPolicy() {
      return host.resolveRetryPolicy({ mode: 'normal', maxRetries: 0 }, 'Deep Group');
    }
    listModels(provider) {
      return directory.list(provider);
    }
    resolveModel(provider, model, signal) {
      return directory.resolve(provider, model, signal);
    }
    async *stream(request) {
      if (request.purpose) {
        yield* nativeChunks(request, input =>
          auxiliaryText(input, {
            api,
            directory,
            enabled: options.nativeText,
            signal: auxiliary.signal,
            spawn: options.auxSpawn,
          })
        );
        return;
      }
      const raw = admitted.get(request.signal);
      if (!raw || raw.sessionId !== request.sessionId || !sameRoute(raw, request))
        throw new Error('Native execution requires an official conversation step.');
      admitted.delete(request.signal);
      yield* nativeChunks(raw, turns.send);
    }
  }
  const handoff = ctx.llm.registerAdapter(NATIVE_CHANNELS.map(providerOf), new CliAdapter());
  const runtime = {
    directory,
    turns,
    journal,
    refresh() {
      directory.reset();
      api.manager.invalidateClis();
    },
  };
  api.native = runtime;
  if (team) {
    api.collaboration = installCollaboration(ctx, api, team, journal);
    team.waitingForChild = session => api.collaboration?.busy(session) || api.collaboration?.awaitingReview(session);
    api.manager.setModelPolicy?.(session => api.collaboration.policy.read(session));
  }
  ctx.on('session/disposed', session => turns.stop(session.id));
  ctx.on(
    'session/event',
    (session, event) => {
      if (
        ['workspace-root/change', 'sandbox/mode', 'environment/change', 'plugin:dsh-deep-ptc-mode/task'].includes(
          event.type
        ) &&
        event.data?.op !== 'close'
      )
        turns.recheck(session);
    },
    { global: true }
  );
  ctx.effect(() => {
    const dispose = options.watch?.(() => {
      if (!api.enabled()) turns.dispose();
      if (!api.enabled() || !options.nativeText?.()) {
        auxiliary.abort();
        auxiliary = new AbortController();
      }
      for (const row of api.collaboration?.live.values() ?? []) api.collaboration.recheck(row.parent);
      directory.reset();
      handoff.replace(api.enabled() ? NATIVE_CHANNELS.map(providerOf) : []);
    });
    return () => {
      dispose?.();
      if (api.native === runtime) delete api.native;
      delete api.collaboration;
      if (team) delete team.waitingForChild;
      api.manager.setModelPolicy?.(undefined);
      auxiliary.abort();
      turns.dispose();
      directory.dispose();
      handoff();
    };
  }, 'Deep Group · native model routes');
  if (!api.enabled()) handoff.replace([]);
  return runtime;
}
