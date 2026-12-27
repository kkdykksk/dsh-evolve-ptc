// One atomic document per DSH workspace. The old path-indexed file is a read-only migration source.
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { parseDoc, serializeDoc } from './project-cards.mjs';
import { atomicWrite } from '../core/files.mjs';
import { lockDocument } from './workspace-lock.mjs';
import { checkMarkdown, digest, importPreview, mergedSource, scanLegacy } from './workspace-import.mjs';

export const HISTORY_DEPTH = 10;
const MAX_SUGGESTIONS = 12;
const MAX_PROPOSALS = 200;
const failConflict = () => {
  throw Object.assign(new Error('Workspace project cards changed. Refresh and review.'), {
    code: 'PROJECT_CARDS_CONFLICT',
  });
};
const empty = key => ({ format: 2, key, generation: 0, revision: 0, history: {}, proposals: [], seq: 0 });
const nextId = book => 'P' + ++book.seq + '-' + digest(book.key).slice(0, 16);

export function dshHome(env = process.env) {
  return typeof env.DSH_HOME === 'string' && env.DSH_HOME !== '' ? env.DSH_HOME : join(homedir(), '.dsh');
}

function remember(book, card) {
  if (!card) return;
  const list = Object.hasOwn(book.history, card.id) ? book.history[card.id] : [];
  book.history[card.id] = [
    {
      rev: card.rev,
      title: card.title,
      ...(card.category ? { category: card.category } : {}),
      items: card.items,
      updated: card.updated,
    },
    ...list.filter(row => row.rev !== card.rev),
  ].slice(0, HISTORY_DEPTH);
}

function adopt(book, candidate) {
  const { source, book: old } = candidate;
  if (source) {
    book.source = source;
    book.revision++;
  }
  if (old) {
    book.history = old.history ?? {};
    book.seq = Number.isSafeInteger(old.seq) ? old.seq : 0;
    if (old.setup) book.setup = old.setup;
    book.receipts = old.receipts ?? [];
    book.proposals = (old.proposals ?? []).map(row => ({
      ...row,
      originalId: row.originalId ?? row.id,
      id: nextId(book),
      ...(row.card && !row.baseCardVersion ? { needsReview: true } : {}),
    }));
  }
  book.migrated = candidate.token;
}

export function createProjectStore({ sidecar = join(dshHome(), 'storages', 'deep-ptc-project-cards.json') } = {}) {
  const folder = join(dirname(sidecar), 'deep-ptc-workspaces');
  const owners = new Map(),
    cache = new Map();
  const claimPath = hash => join(folder, 'legacy-' + hash + '.json');
  const file = key => {
    if (typeof key !== 'string' || !key.startsWith('workspace:') || !key.slice(10))
      throw new Error('No workspace identity.');
    return join(folder, digest(key) + '.json');
  };
  const signature = path => {
    const s = statSync(path, { bigint: true, throwIfNoEntry: false });
    return s && [s.ino, s.size, s.mtimeNs, s.ctimeNs].join(':');
  };
  function load(key, fresh = false) {
    const path = file(key);
    const stamp = signature(path);
    if (!stamp) return;
    const hit = cache.get(key);
    if (!fresh && hit?.stamp === stamp) return hit;
    const book = JSON.parse(readFileSync(path, 'utf8'));
    if (book.format !== 2 || book.key !== key || !Array.isArray(book.proposals) || !book.history)
      throw new Error('Project store is invalid.');
    const source = book.source;
    const value =
      source === undefined
        ? undefined
        : {
            path: key,
            source,
            ...parseDoc(source, { trackLayout: true }),
            version: digest(JSON.stringify([key, book.revision, source])),
          };
    const item = { book, value, stamp };
    cache.set(key, item);
    return item;
  }
  function bookOf(key) {
    const book = load(key)?.book;
    if (!book) throw new Error('Workspace storage unavailable. / 工作区存储尚未就绪。');
    return book;
  }
  function read(key, { fresh = false } = {}) {
    return key ? load(key, fresh)?.value : undefined;
  }
  function change(key, apply, { init = false, migration = false } = {}) {
    mkdirSync(folder, { recursive: true });
    const path = file(key);
    let release;
    try {
      release = lockDocument(path);
      const current = load(key, true);
      if (init && current) return;
      if (!init && !current) failConflict();
      const book = current ? structuredClone(current.book) : empty(key);
      if (book.pending && !migration) throw new Error('请先确认项目卡迁移。 / Resolve the workspace import first.');
      const result = apply(book, current?.value);
      book.generation++;
      atomicWrite(path, JSON.stringify(book));
      cache.delete(key);
      return result;
    } catch (error) {
      if (error.code === 'EEXIST') failConflict();
      throw error;
    } finally {
      release?.();
    }
  }

  // A claim prevents a later, newly created workspace with the same path from silently inheriting a deleted one's data.
  function candidates(key) {
    const owner = owners.get(key);
    if (!owner) throw new Error('Unknown workspace.');
    return scanLegacy(owner, sidecar, hash => existsSync(claimPath(hash)));
  }
  function claim(candidate, key) {
    if (!candidate.claim) return;
    const path = claimPath(candidate.claim);
    if (!existsSync(path)) atomicWrite(path, JSON.stringify({ key, token: candidate.token }));
  }
  function bind(owner) {
    if (!owner?.id) return;
    const key = 'workspace:' + owner.id;
    owners.set(key, owner);
    if (!load(key))
      change(
        key,
        book => {
          const found = candidates(key);
          if (found.length === 1 && found[0].automatic) {
            adopt(book, found[0]);
            claim(found[0], key);
          } else if (found.length) book.pending = true;
        },
        { init: true }
      );
    return key;
  }

  function info(key) {
    const book = bookOf(key);
    return {
      workspaceId: key.slice(10),
      workspaceTitle: owners.get(key)?.title ?? key.slice(10),
      migrated: !!book.migrated,
      backup: !!book.backup,
      ...(book.pending
        ? {
            migration: {
              generation: book.generation,
              candidates: candidates(key).map(row => ({
                path: row.path,
                token: row.token,
                issue: row.issue,
                proposals: row.book?.proposals?.length ?? 0,
                setup: row.book?.setup?.status,
                cards: row.source
                  ? parseDoc(row.source).doc.cards.map(c => ({ title: c.title, items: c.items.map(i => i.text) }))
                  : [],
              })),
            },
          }
        : {}),
    };
  }
  function migrate(key, generation, tokens) {
    return change(
      key,
      book => {
        if (
          !book.pending ||
          book.generation !== generation ||
          !Array.isArray(tokens) ||
          new Set(tokens).size !== tokens.length
        )
          failConflict();
        const available = candidates(key);
        const selected = tokens.map(token => available.find(row => token && row.token === token));
        if (selected.some(row => !row)) failConflict();
        const [first, ...rest] = selected;
        if (first) adopt(book, first);
        for (const next of rest) {
          if (next.source) {
            const prev = book.source && { source: book.source, ...parseDoc(book.source, { trackLayout: true }) };
            book.source = mergedSource(prev, next.source);
            book.revision++;
          }
          // A merge can re-number cards. Keep the proposals visible but require a fresh review.
          for (const row of next.book?.proposals ?? [])
            book.proposals.push({ ...row, id: nextId(book), needsReview: true });
          if (next.book?.setup?.status === 'deferred' || !book.setup) book.setup = next.book?.setup;
          if (next.book)
            (book.archives ??= []).push({
              token: next.token,
              history: next.book.history,
              receipts: next.book.receipts,
            });
        }
        for (const row of selected) claim(row, key);
        delete book.pending;
      },
      { migration: true }
    );
  }
  function updateDoc(book, current, doc, expectedVersion, previous) {
    if (expectedVersion !== (current?.version ?? null)) failConflict();
    book.source = serializeDoc(doc, current);
    book.revision++;
    remember(book, previous);
  }
  async function saveCard(key, doc, expectedVersion, previous) {
    change(key, (book, current) => updateDoc(book, current, doc, expectedVersion, previous));
  }
  function importCards(key, source, expectedVersion, mode, token) {
    checkMarkdown(source);
    if (token !== digest(source) || !['replace', 'merge'].includes(mode)) failConflict();
    change(key, (book, current) => {
      if ((current?.version ?? null) !== expectedVersion) failConflict();
      if (current) book.backup = { source: current.source, history: book.history };
      book.source = mode === 'merge' ? mergedSource(current, source) : source;
      if (mode === 'replace') book.history = {};
      book.revision++;
      book.proposals.forEach(p => {
        p.needsReview = true;
      });
    });
  }
  function restore(key, expectedVersion) {
    change(key, (book, current) => {
      if (!book.backup || !current || current.version !== expectedVersion) failConflict();
      const previous = book.backup;
      book.backup = { source: current.source, history: book.history };
      book.source = previous.source;
      book.history = previous.history;
      book.revision++;
      book.proposals.forEach(p => {
        p.needsReview = true;
      });
    });
  }

  function propose(key, proposal) {
    return change(key, book => {
      const row = { ...proposal, id: nextId(book), at: new Date().toISOString() };
      const kept = book.proposals.filter(
        item => !proposal.card || item.card !== proposal.card || item.session !== proposal.session
      );
      if (kept.length >= MAX_PROPOSALS) throw new Error('Review existing project proposals before adding another.');
      book.proposals = [...kept, row];
      return row;
    });
  }
  function revise(key, id, fields) {
    change(key, book => {
      const proposal = book.proposals.find(item => item.id === id);
      if (!proposal) failConflict();
      Object.assign(proposal, fields, { id: nextId(book), needsReview: false });
    });
  }
  function settle(key, id, receipt, edit) {
    return change(key, (book, current) => {
      const row = book.proposals.find(item => item.id === id);
      if (!row) failConflict();
      if (edit) {
        if (row.needsReview) failConflict();
        updateDoc(book, current, edit.doc, edit.version, edit.previous);
      }
      if (receipt) (book.receipts ??= []).push(receipt);
      book.proposals = book.proposals.filter(item => item.id !== id);
      return row;
    });
  }
  return {
    bind,
    info,
    migrate,
    read,
    saveCard,
    importCards,
    restore,
    preview: (key, source) => importPreview(read(key), source),
    propose,
    revise,
    settle,
    history: (key, id) => bookOf(key).history[id] ?? [],
    historyAll: key => bookOf(key).history,
    proposals: key => bookOf(key).proposals,
    setup: key => bookOf(key).setup ?? null,
    setSetup: (key, status, owner, summary = '') =>
      change(key, book => {
        book.setup = { status, owner, summary: summary.slice(0, 1200) };
      }),
    receipts: (key, session) => (bookOf(key).receipts ?? []).filter(row => row.session === session),
    acknowledge: (key, receipt) =>
      change(key, book => {
        book.receipts = (book.receipts ?? []).filter(row => row.id !== receipt.id);
      }),
    suggestions: key => bookOf(key).suggestions ?? [],
    setSuggestion: (key, row) =>
      change(key, book => {
        book.suggestions = [
          ...(book.suggestions ?? []).filter(item => item.id !== row.id),
          { ...row, at: new Date().toISOString() },
        ].slice(-MAX_SUGGESTIONS);
        return row;
      }),
    clearSuggestion: (key, id) =>
      change(key, book => {
        book.suggestions = (book.suggestions ?? []).filter(item => item.id !== id);
      }),
  };
}
