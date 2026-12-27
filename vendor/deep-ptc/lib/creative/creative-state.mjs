import { isSide, SIDE_READ_ONLY } from '../core/rc-host.mjs';
// Per-conversation deep creative mode.
//
// The creative row lives in every Deep PTC preset so turning the mode on or off never rebuilds the
// preset tree. This layer owns the conversation flag; the tool catalog hides the row's tools and the
// tool policy refuses them until the conversation opts in.

import { isSubagentSession } from '../interaction/subagent-interaction.mjs';
import { isDeepPtcSession } from '../core/session-preset.mjs';
import { NO_SESSION, WRONG_MODE } from '../cards/model-view.mjs';
import { sessionRecords, registerProjection } from '../core/layer.mjs';

export const CREATIVE_KEY = 'deepPtcCreative';
export const CREATIVE_EVENT = 'plugin:dsh-deep-ptc-mode/creative';
export const CREATIVE_COMMAND = 'deep-ptc-creative';
const ROOT = Symbol.for('dsh-deep-ptc-mode/creative');
const CREATIVE_TOOL = /^cordis_/u;
const ATTEMPTS = 4;
const BACKOFF_MS = 120;

/** The tool row the creative preset adds; it is the only row Deep PTC does not already carry. */
export function isCreativeTool(name) {
  return typeof name === 'string' && CREATIVE_TOOL.test(name);
}

export function blankCreative(subagent = false) {
  return { v: 1, on: false, subagent: subagent === true };
}

export function parseCreative(value) {
  if (!value || value.v !== 1 || typeof value.on !== 'boolean') throw new Error('Invalid Deep PTC creative state');
  return { v: 1, on: value.on, subagent: value.subagent === true };
}

export function foldCreative(state, event) {
  if (event.type !== CREATIVE_EVENT || event.ignorable !== true) return state;
  try {
    const next = parseCreative(event.data);
    // The flag belongs to the conversation and only an explicit on/off event changes it; the
    // subagent marker is set by init and stays put.
    return { ...state, on: next.on };
  } catch { return state; }
}

/** Whether the conversation opted in. A missing layer means off, never an error. */
export function creativeOn(session) {
  const handle = globalThis[ROOT];
  return handle?.read?.(session)?.on === true;
}

/** Whether this conversation is a subagent conversation, where the switch is not offered. */
export function creativeSubagent(session) {
  const handle = globalThis[ROOT];
  return handle?.read?.(session)?.subagent === true;
}

export function creativeReady() {
  return globalThis[ROOT] !== undefined;
}

/**
 * Install the profile-level projection and command. installRoot(ctx, records, options) is the test
 * seam: records appends the event, options tunes the registration retry.
 */
export async function installRoot(ctx, records = sessionRecords, options = {}) {
  const append = await records();
  const projection = await registerWithRetry(ctx, options);
  const handle = { projection, read: session => projection.stateOf(session) ?? blankCreative() };
  globalThis[ROOT] = handle;
  ctx.effect(() => () => {
    projection.dispose();
    if (globalThis[ROOT] === handle) delete globalThis[ROOT];
  });
  ctx.commands.register({ name: CREATIVE_COMMAND, recordInput: false,
    description: '深度创造模式的开关 / Toggle deep creative mode in this conversation',
    handler: request => runCommand(ctx, request, projection, append) });
  return handle;
}

function registerWithRetry(ctx, options) {
  return registerProjection(ctx, {
    key: CREATIVE_KEY, stateVersion: 2,
    stateSchema: { parse: parseCreative },
    init: header => blankCreative(isSubagentSession({ header })),
    apply: foldCreative,
    wire: { viewSchema: { parse: parseCreative }, view: state => state, summary: false },
  }, {
    attempts: Number.isSafeInteger(options.attempts) && options.attempts > 0 ? options.attempts : ATTEMPTS,
    backoffMs: Number.isSafeInteger(options.backoffMs) && options.backoffMs >= 0 ? options.backoffMs : BACKOFF_MS,
    dispose: false,
  });
}

function runCommand(ctx, request, projection, append) {
  const session = request?.agent?.session;
  if (!session) return { kind: 'error', text: NO_SESSION };
  if (isSide(session)) return { kind: 'error', text: SIDE_READ_ONLY };
  if (isSubagentSession(session)) return { kind: 'error', text: 'Deep creative mode is not available in a subagent conversation.' };
  if (!isDeepPtcSession(ctx, session)) return { kind: 'error', text: WRONG_MODE };
  let body;
  try { body = JSON.parse(String(request?.rawInput ?? '')); } catch { return { kind: 'error', text: 'Invalid request. / 无效的请求。' }; }
  const action = body?.action;
  if (action !== 'on' && action !== 'off' && action !== 'status') return { kind: 'error', text: 'action: on, off or status' };
  const current = projection.stateOf(session) ?? blankCreative();
  if (action !== 'status') {
    const next = { ...current, on: action === 'on' };
    try { void Promise.resolve(append(session, CREATIVE_EVENT, next)).catch(() => {}); }
    catch { return { kind: 'error', text: 'Could not save the setting. / 无法保存设置。' }; }
  }
  return { kind: 'success', text: 'Deep creative mode is '
    + (action === 'status' ? (current.on ? 'on' : 'off') : action) + ' in this conversation.' };
}
