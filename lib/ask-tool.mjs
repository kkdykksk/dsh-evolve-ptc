import { steeringPending, steeringWatch } from './reachable.mjs';
import { importHost } from './host.mjs';

export const ASK_TOOL = 'ask_user_question';
const PENDING_NOTICE = 'No answer batch arrived before the timeout. This is pending, not a skipped answer. Continue useful independent work. The user can still answer; their reply will be a user message identified as answer_to_pending_question with this callId and the original questions. Do not treat this as permission.';

/** Validate a question batch and attach stable option/question ids to the raw args. */
export function normalizeAskQuestions(questions) {
  if (!Array.isArray(questions) || questions.length === 0) throw new Error('ask_user_question 需要至少一个问题');
  const seen = new Set();
  return questions.map((raw, index) => {
    if (!raw || typeof raw !== 'object') throw new Error('question 必须是对象');
    const id = String(raw.id ?? '').trim() || 'q' + (index + 1);
    if (seen.has(id)) throw new Error('问题 id 重复：' + id);
    seen.add(id);
    const question = String(raw.question ?? '').trim();
    if (!question) throw new Error('问题 ' + id + ' 缺少 question');
    const optionSeen = new Set();
    const options = Array.isArray(raw.options) ? raw.options.map((option, oi) => {
      if (!option || typeof option !== 'object') throw new Error('问题 ' + id + ' 的 option 必须是对象');
      const label = String(option.label ?? '').trim();
      if (!label) throw new Error('问题 ' + id + ' 的选项缺少 label');
      let optionId = String(option.id ?? '').trim() || 'opt' + (oi + 1);
      if (optionSeen.has(optionId)) optionId = optionId + '_' + (oi + 1);
      optionSeen.add(optionId);
      return { ...option, id: optionId, label, ...(option.description === undefined ? {} : { description: String(option.description) }) };
    }) : [];
    const header = raw.header === undefined ? undefined : String(raw.header);
    return { ...raw, id, question, ...(header === undefined ? {} : { header }), ...(options.length ? { options } : {}), ...(raw.multi_select === true ? { multi_select: true } : {}) };
  });
}

/** Service-facing copy: userQuestions' strict option schema only accepts label/description. */
export function toServiceQuestions(questions) {
  return questions.map((q) => ({
    id: q.id,
    question: q.question,
    ...(q.header === undefined ? {} : { header: q.header }),
    ...(q.options ? { options: q.options.map((o) => ({ label: o.label, ...(o.description === undefined ? {} : { description: o.description }) })) } : {}),
    ...(q.multi_select === true ? { multiSelect: true } : {}),
  }));
}

/** Map the selected option labels back to the ids and questions from the raw args. */
export function mapAnswerAnswers(questions, result) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  return (result?.answers ?? []).map((answer) => {
    const question = byId.get(answer.id);
    const selectedLabels = Array.isArray(answer.selected) ? answer.selected : [];
    const selected = selectedLabels.map((label) => {
      const option = question?.options?.find((o) => o.label === label);
      return { id: option?.id ?? null, label };
    });
    return {
      question_id: answer.id,
      question: question?.question ?? '',
      ...(question?.header === undefined ? {} : { header: question.header }),
      selected,
      ...(answer.custom === undefined ? {} : { custom: answer.custom }),
    };
  });
}

function validTimeout(value, capSeconds) {
  if (value === undefined) return 0;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(Math.floor(n), capSeconds);
}

function pendingResult(callId, message) {
  return { pending: true, callId: String(callId ?? ''), message: message || PENDING_NOTICE };
}

/** Same shape as the official answer batch plus stable ids and the exact labels the user saw. */
function answerResult(questions, result) {
  const answers = (result?.answers ?? []).map((answer) => {
    const question = questions.find((q) => q.id === answer.id);
    const labels = Array.isArray(answer.selected) ? answer.selected : [];
    return {
      id: answer.id,
      selected: labels,
      ...(answer.custom === undefined ? {} : { custom: answer.custom }),
      answer_ids: labels.map((label) => question?.options?.find((o) => o.label === label)?.id ?? null),
      question: question?.question ?? '',
      selected_options: labels.map((label) => {
        const option = question?.options?.find((o) => o.label === label);
        return { id: option?.id ?? null, label };
      }),
    };
  });
  return { answers, mapped: mapAnswerAnswers(questions, result) };
}

export function registerAskTool(ctx, config, options = {}) {
  return importHost(ctx, '@deepseek-ai/dsh-tools').then(({ defineTool }) => {
    if (!defineTool) throw new Error('@deepseek-ai/dsh-tools 缺少 defineTool');
    const timeoutCap = Number(config?.askTimeoutSeconds) > 0 ? Math.floor(Number(config.askTimeoutSeconds)) : 30;
    const watch = options.watch ?? steeringWatch(ctx);
    const tool = defineTool({
      name: ASK_TOOL,
      description: 'Ask the user one or more questions. Every question and option has a stable id. In timed mode the answer arrives as an answer batch (with ids, selected labels and the option labels the user saw), or the call returns pending so you can continue. The user can still answer a pending question; the reply appears as a user message identified as answer_to_pending_question.',
      parameters: {
        questions: {
          type: 'array',
          required: true,
          description: 'Questions to ask. Each item needs id and question; optional header, options [{id,label,description}], multi_select.',
          items: {
            type: 'object',
            additionalProperties: true,
            properties: {
              id: { type: 'string', description: 'Stable question id (auto-generated when omitted).', required: true },
              question: { type: 'string', description: 'Question text.', required: true },
              header: { type: 'string', description: 'Short question title.' },
              options: { type: 'array', description: 'Answer options.', items: { type: 'object', additionalProperties: true, properties: { id: { type: 'string', description: 'Stable option id inside this question.' }, label: { type: 'string', required: true, description: 'Option text shown to the user.' }, description: { type: 'string', description: 'Optional option description.' } } } },
              multi_select: { type: 'boolean', description: 'Allow selecting several options.' },
            },
          },
        },
        timeout: { type: 'integer', description: 'Seconds to wait before returning pending. Omitted uses the configured limit; 0 means the configured limit. -1 waits without a timeout.' },
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
      },
      async execute(args, exec) {
        const questions = normalizeAskQuestions(args?.questions);
        const rawTimeout = args?.timeout === undefined ? timeoutCap : Number(args.timeout);
        const timeout = rawTimeout === -1 ? -1 : Math.min(validTimeout(args?.timeout ?? timeoutCap, timeoutCap), timeoutCap) || timeoutCap;
        const userQuestions = ctx.userQuestions;
        if (!userQuestions) throw new Error('userQuestions 服务不可用，无法提问');
        const callId = String(exec?.callId ?? '');
        const request = { questions: toServiceQuestions(questions), agent: exec?.agent };
        if (timeout === -1) {
          // 无限期提问沿用官方语义：随 exec.signal 取消，不提前返回 pending。
          if (exec?.signal) request.signal = exec.signal;
        } else {
          // 限时提问使用独立 signal，exec 被取消后返回 pending，问题本身仍保持可回答。
          const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
          if (controller) request.signal = controller.signal;
        }
        let steered = { promise: new Promise(() => {}), dispose() {} };
        let call;
        if (timeout === -1) {
          if (typeof userQuestions.ask !== 'function') throw new Error('userQuestions 不支持无限期提问');
          call = Promise.resolve(userQuestions.ask({ ...request, wait: { callId } }));
        } else {
          if (typeof userQuestions.askTimed !== 'function') throw new Error('userQuestions 不支持限时提问');
          call = Promise.resolve(userQuestions.askTimed(request, callId, timeout * 1000));
          if (exec?.agent) {
            const agent = exec.agent;
            const closeWait = (attempts = 5) => {
              try {
                const wait = userQuestions.waits?.get?.(agent)?.get?.(callId);
                if (wait?.close && wait.timeout) wait.close(wait.timeout);
                else if (attempts > 0) setTimeout(() => closeWait(attempts - 1), 20);
              } catch {
                // 服务内部结构变化时回退为按限时自然超时。
              }
            };
            if (steeringPending(agent)) closeWait();
            else {
              steered = watch.next(agent);
              steered.promise.then(() => closeWait(), () => {});
            }
          }
        }
        // The host tool-execution deadline may abort exec.signal (foreground timeout or
        // user steering). Return the pending branch promptly, but never abort the
        // userQuestions wait itself: a pending card must remain answerable later.
        let onAbort = null;
        const aborted = new Promise(resolve => {
          if (timeout === -1 || !exec?.signal) return;
          if (exec.signal.aborted) return resolve({ __evolveAborted: true });
          onAbort = () => resolve({ __evolveAborted: true });
          exec.signal.addEventListener?.('abort', onAbort, { once: true });
        });
        call.catch(() => {});
        try {
          const result = timeout === -1 ? await call : await Promise.race([call, aborted]);
          if (result?.__evolveAborted) return pendingResult(callId, PENDING_NOTICE);
          if (result?.pending === true) return pendingResult(result.callId ?? callId, result.message || PENDING_NOTICE);
          return answerResult(questions, result);
        } finally {
          steered.dispose?.();
          if (onAbort) exec.signal.removeEventListener?.('abort', onAbort);
        }
      },
    });
    const dispose = ctx.tools.register(tool);
    return () => { try { dispose?.(); } catch {} try { watch.dispose?.(); } catch {} };
  });
}

export const name = 'evolve-ptc-ask-tool';
export const inject = ['tools', 'userQuestions'];
export async function apply(ctx, config = {}) {
  const disposer = await registerAskTool(ctx, config);
  ctx.effect?.(() => disposer, 'evolve-ptc ask tool');
}
export default { name, inject, apply };
