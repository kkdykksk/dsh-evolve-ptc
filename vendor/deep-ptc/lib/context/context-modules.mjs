// Deep PTC's prompt modules in the conversation: appended changes, rearranged at compaction.
//
// Two channels carry everything Deep PTC adds to a model request:
//   guidance  the RC host appends changed sections and handles retirement and compaction.
//   state     the runtime parts of lib/context-parts.mjs (the latest task card, project cards, mode state,
//             reminders); one current record, then a state change note per change.
// Neither channel rewrites an earlier message: a rewrite would cost the provider's prefix cache
// from that point to the end. Compaction already starts a new cache series, so the request right
// after it is the one moment rewriting is free. Then every earlier copy and note in the retained
// tail gives way to a short marker, older skill catalogs too, and one current version is appended:
// each module appears once, in its latest version. The skill retention decision runs in the same window.
import { randomUUID } from 'node:crypto';
import { isDeepPtcSession } from '../core/session-preset.mjs';
import { isSubagentSession } from '../interaction/subagent-interaction.mjs';
import { changeNote, changesBetween, escapeClose } from './context-diff.mjs';
import { liveParts, partTitle, setManaged } from './context-parts.mjs';
import { CATALOG_KIND, catalogSource, catalogText, readCatalogSource } from '../skill/skill-catalog.mjs';

export const STATE_KIND = 'deep-ptc-state';
export const GUIDANCE_KIND = 'deep-ptc-guidance';
export const SUPERSEDED_KIND = 'deep-ptc-superseded';
// Records of the unreleased 2.7.4 and 2.7.5 drafts: folded away at the next compaction like any old copy.
const DRAFT_KINDS = new Set(['deep-ptc-module', 'deep-ptc-module-history']);

const STATE_INTRO = 'Deep PTC state — current version. It replaces every earlier copy, including any in a conversation summary. Later "Deep PTC state changes" notes amend it.';
const STATE_CHANGES = 'Deep PTC state changes. They amend the latest Deep PTC state; parts not named here are unchanged.';
const SUPERSEDED = '[Deep PTC: an earlier copy of this conversation’s prompt modules stood here. The current version follows later.]';
// Kept for live imports from older modules. DSH owns its summary prompt.
export const COMPACTION_NOTE = '';

const message = (text, source) => ({ role: 'user', id: randomUUID(), content: [{ type: 'text', text }], source });
const replaceAt = (seq, data) => ['user/message', data, { surfaceOp: { op: 'replace', startSeq: seq, endSeq: seq }, sourceEventSeqs: [seq] }];
const appendRow = data => ['user/message', data, { surfaceOp: 'append' }];
const singleText = data => data?.content?.length === 1 && data.content[0].type === 'text' ? data.content[0].text : undefined;
const original = (session, event) => session.deriveEventMessage(event) === event.data;
const isOurs = name => typeof name === 'string' && name.startsWith('deep-ptc:');
const superseded = () => message(SUPERSEDED, { kind: SUPERSEDED_KIND });

function stateRecord(parts) {
  const body = parts.map(part => `### ${part.title}\n${part.text}`).join('\n\n');
  return message(`<system-reminder>\n${STATE_INTRO}\n\n${escapeClose(body)}\n</system-reminder>`,
    { kind: STATE_KIND, form: 'full', parts: Object.fromEntries(parts.map(part => [part.name, part.text])) });
}

// A runtime-context snapshot of the host, written before the parts left it. Only known framing whose
// rendered body matches the structured sections exactly is edited; foreign projections stay.
function strippedSnapshot(event) {
  const { data } = event;
  const sections = data.source?.sections;
  if (data.source?.form !== 'snapshot' || !Array.isArray(sections) || !sections.some(s => isOurs(s.name))) return;
  const input = singleText(data);
  const intro = input?.match(/^<system-reminder>\nThe following information describes your current session[^\n]*\n\n/u)?.[0];
  const frame = rows => intro + escapeClose(rows.map(s => s.text).join('\n\n')) + '\n</system-reminder>';
  if (!intro || input !== frame(sections)) return;
  const rest = sections.filter(s => !isOurs(s.name));
  if (!rest.length) return superseded();
  return { ...data, id: randomUUID(), content: [{ type: 'text', text: frame(rest) }], source: { ...data.source, sections: rest } };
}

/**
 * Bring one session's modules up to date.
 * @param values - `{ parts: [{ name, title, text }] }`.
 * @param options - `{ rebase }`: true in the request right after a compaction.
 * @returns the number of session events appended.
 */
export function syncModules(session, { parts = [] } = {}, { rebase = false } = {}) {
  const batch = [], catalogs = [];
  let state;
  for (const seq of session.surface.nodes) {
    const event = session.eventAt(seq);
    if (event?.type !== 'user/message' || !original(session, event)) continue;
    const src = event.data.source;
    if (rebase) {
      if (src?.kind === STATE_KIND || src?.kind === GUIDANCE_KIND || DRAFT_KINDS.has(src?.kind)) batch.push(replaceAt(seq, superseded()));
      else if (src?.kind === 'runtime-context') {
        const next = strippedSnapshot(event);
        if (next) batch.push(replaceAt(seq, next));
      } else if (src?.kind === CATALOG_KIND && readCatalogSource(src)) catalogs.push({ seq, src });
      continue;
    }
    if (src?.kind === STATE_KIND && src.form === 'full') state = { seq, parts: src.parts ?? {} };
    else if (src?.kind === 'runtime-context' && src.form === 'snapshot' && Array.isArray(src.sections)) {
      // The first request of a conversation sends the parts in the host's snapshot, before the
      // system prompt holds node zero. That copy is the base the next changes amend.
      const ours = src.sections.filter(section => isOurs(section?.name) && typeof section.text === 'string');
      if (ours.length) state = { seq, parts: Object.fromEntries(ours.map(section => [section.name, section.text])) };
    }
    else if (src?.kind === STATE_KIND && src.form === 'delta' && state && src.base === state.seq) state = { ...state, parts: src.parts ?? {} };
  }
  if (catalogs.length) {
    // One complete catalog stays where the newest one was; the older ones give way.
    const latest = catalogs.pop();
    for (const { seq } of catalogs) batch.push(replaceAt(seq, superseded()));
    if (latest.src.update || latest.src.form === 'changes') {
      const { entries, incomplete } = readCatalogSource(latest.src);
      batch.push(replaceAt(latest.seq, message(catalogText(entries, { incomplete }), catalogSource(entries, { incomplete }))));
    }
  }

  const now = Object.fromEntries(parts.map(part => [part.name, part.text]));
  if (!state) {
    if (parts.length) batch.push(appendRow(stateRecord(parts)));
  } else {
    const changes = changesBetween(state.parts, now, [...new Set([...parts.map(part => part.name), ...Object.keys(state.parts)])]);
    if (changes.length) {
      const note = changeNote(STATE_CHANGES, changes, partTitle);
      const full = stateRecord(parts);
      // A change note longer than the whole state is replaced by a fresh copy, still appended.
      batch.push(appendRow(parts.length && note.length >= singleText(full).length ? full
        : message(note, { kind: STATE_KIND, form: 'delta', base: state.seq, parts: now })));
    }
  }

  if (batch.length) session.append(batch);
  return batch.length;
}

/** A session whose modules are managed here: the main Deep PTC conversation on a capable host. */
export function managedSession(ctx, session) {
  return !!session && typeof session === 'object' && 'currentBatchPublication' in session &&
    isDeepPtcSession(ctx, session) && !isSubagentSession(session);
}

export function installContextModules(ctx) {
  const pending = new WeakSet();
  const steps = new Set();
  const warn = (what, error) => ctx.logger?.warn?.('Deep PTC: %s (%s)', what, error?.message ?? error);

  ctx.on('session/event', (session, event) => {
    if (event?.type === 'compaction/end' && event.data?.error === undefined) pending.add(session);
  });

  ctx.on('agent/request', async ({ agent, signal }, next) => {
    const config = await next();
    const session = agent?.session;
    if (signal?.aborted || !session) return config;
    setManaged(session, false);
    if (!managedSession(ctx, session) || !supportsModules(session)) return config;
    try {
      const rebase = pending.has(session);
      if (rebase) {
        for (const step of steps) {
          try { await step({ agent, session, signal }); } catch (error) { if (signal?.aborted) throw error; warn('a compaction step failed', error); }
        }
      }
      if (signal?.aborted) return config;
      syncModules(session, { parts: liveParts({ agent }, (name, error) => warn('runtime part ' + name + ' failed', error)) }, { rebase });
      pending.delete(session);
      setManaged(session, true);
    } catch (error) {
      if (signal?.aborted) return config;
      warn('using the inline runtime context', error);
    }
    return config;
  });

  return {
    /** Run `step({ agent, session, signal })` in the request right after each compaction. */
    onRebase(step) {
      steps.add(step);
      return () => { steps.delete(step); };
    },
    /** Whether a compaction happened since this session's modules were last brought up to date. */
    rebasing: session => pending.has(session),
  };
}

function supportsModules(session) {
  // Let the system prompt claim node zero before the first record is appended.
  return typeof session.deriveEventMessage === 'function' && session.surface?.nodes?.length > 0 &&
    session.eventAt(session.surface.nodes[0])?.type === 'system/message';
}
