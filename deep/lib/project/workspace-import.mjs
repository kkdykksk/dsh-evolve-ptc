// One-time, local-only import. A preview never writes a legacy file and never becomes a prompt.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, normalize, resolve } from 'node:path';
import { MAX_CARDS, MAX_ITEMS, blankDoc, parseDoc, serializeDoc, writeCard } from './project-cards.mjs';

export const digest = text => createHash('sha256').update(text).digest('hex');
const fold = path => (process.platform === 'win32' ? normalize(path).toLowerCase() : normalize(path));
const LIMIT = 16 * 1024 * 1024;

export function checkMarkdown(source) {
  if (
    typeof source !== 'string' ||
    Buffer.byteLength(source) > LIMIT ||
    !/^\uFEFF?<!-- deep-ptc:project-cards v1(?: next=[^ ]*)? -->/u.test(source)
  ) {
    throw new Error('请选择 Deep PTC 导出的项目卡 Markdown 文件（最大 16 MiB）。 / Invalid project export.');
  }
  const { doc, warnings } = parseDoc(source);
  if (
    warnings.length ||
    doc.cards.length > MAX_CARDS ||
    Object.values(doc.next).some(n => !Number.isSafeInteger(n)) ||
    doc.cards.some(c => !c.title || !Number.isSafeInteger(c.rev) || c.items.length > MAX_ITEMS)
  ) {
    throw new Error('项目卡格式有冲突，请核对文件。 / Invalid project cards. ' + warnings.slice(0, 3).join(' '));
  }
  return doc;
}

export function scanLegacy(owner, sidecar, claimed) {
  const files = owner.legacy?.() ?? [];
  if (!files.length) return [];
  const saved = sidecar && existsSync(sidecar) ? JSON.parse(readFileSync(sidecar, 'utf8')) : {};
  const keys = new Map(Object.keys(saved).map(path => [fold(path), path]));
  return files.flatMap(({ path, shared, main }) => {
    const key = fold(path);
    const book = keys.has(key) ? saved[keys.get(key)] : undefined;
    let source;
    try {
      const stat = lstatSync(path);
      // Never implicitly follow a link or a moved resource into another project.
      if (
        !stat.isFile() ||
        stat.isSymbolicLink() ||
        stat.size > LIMIT ||
        fold(realpathSync.native(dirname(path))) !== fold(resolve(dirname(path)))
      ) {
        return [{ path, issue: '旧文件不是常规本地文件或过大，请手动导入。' }];
      }
      source = readFileSync(path, 'utf8');
      checkMarkdown(source);
    } catch (error) {
      if (error.code !== 'ENOENT') return [{ path, issue: '旧项目卡无法安全读取，请检查文件并手动导入。' }];
    }
    if (!source && !book) return [];
    const token = digest(JSON.stringify([key, source, book]));
    return [{ path, source, book, token, claim: digest(key), automatic: main && !shared && !claimed(digest(key)) }];
  });
}

// Merge into a copy. Preserve current ids. Allocate ids for imported items and remap Q references.
export function mergedSource(current, source) {
  const incoming = checkMarkdown(source);
  if (!current) return source;
  let doc = structuredClone(current.doc);
  for (const card of incoming.cards) {
    const record = card.kind !== 'setting';
    const target = record ? doc.cards.find(c => c.kind === card.kind) : undefined;
    const same = (a, b) => a.text === b.text && a.status === b.status;
    if (
      !record &&
      doc.cards.some(
        c =>
          c.kind === card.kind &&
          c.title === card.title &&
          c.category === card.category &&
          c.items.length === card.items.length &&
          c.items.every((item, i) => same(item, card.items[i]))
      )
    )
      continue;
    const added = card.items.filter(row => !target?.items.some(item => same(item, row)));
    if (target && !added.length) continue;
    const result = writeCard(doc, {
      id: target?.id,
      kind: card.kind,
      title: target?.title ?? card.title,
      category: card.category,
      items: [...(target?.items ?? []), ...added.map(({ id, by, ...item }) => item)],
    });
    if (result.error) throw new Error(result.error);
    if (card.kind === 'requirements') {
      const map = new Map(card.items.map(item => [item.id, result.card.items.find(r => same(r, item))?.id]));
      for (const [i, item] of added.entries())
        if (item.by && map.has(item.by)) result.card.items[(target?.items.length ?? 0) + i].by = map.get(item.by);
    }
    doc = result.doc;
  }
  return serializeDoc(doc, current);
}

export function importPreview(current, source) {
  const doc = checkMarkdown(source);
  const before = current?.doc ?? blankDoc();
  const changes = doc.cards.map(card => {
    const previous = before.cards.find(row => row.id === card.id);
    return {
      id: card.id,
      title: card.title,
      kind: card.kind,
      items: card.items.map(row => row.text),
      before: previous?.items.map(row => row.text) ?? [],
    };
  });
  return {
    token: digest(source),
    changes,
    removed: before.cards.filter(c => !doc.cards.some(row => row.id === c.id)).map(c => c.title),
  };
}
