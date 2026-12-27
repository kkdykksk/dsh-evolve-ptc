/** 工作区特点卡片：PROJECT-CARDS.md，人和任何工具都能直接读的项目文件。 */
import { statSync } from 'node:fs';
import { readText, replaceText, withFileLock } from './task-storage.mjs';
import { join } from 'node:path';

export const PROJECT_FILE = 'PROJECT-CARDS.md';
export const PROJECT_HEADER = '<!-- evolve-ptc:project-cards v1 -->';
export const CARD_KINDS = {
  rule: { prefix: 'R', title: '项目规则' },
  feature: { prefix: 'F', title: '已实现功能' },
  task: { prefix: 'T', title: '已完成任务' },
};
const KIND_ORDER = ['rule', 'feature', 'task'];

export function projectFilePath(cwd) {
  return join(cwd, PROJECT_FILE);
}

export function blankProjectDoc() {
  return { items: { rule: [], feature: [], task: [] } };
}

export function parseProjectCards(text, slots = {}) {
  const doc = blankProjectDoc();
  if (typeof text !== 'string') return doc;
  let current = null;
  for (const [i, raw] of text.split(/\r?\n/).entries()) {
    const heading = raw.match(/^##\s+(.+?)\s*$/);
    if (heading) {
      const title = heading[1].trim();
      current = KIND_ORDER.find(kind => CARD_KINDS[kind].title === title) ?? null;
      if (current) slots[current] = i + 1;
      continue;
    }
    if (!current) continue;
    const item = raw.match(/^-\s+\*\*([A-Z]+\d+)\*\*\s+(.*)$/);
    if (item) {
      doc.items[current].push({ id: item[1], text: item[2].trim() });
      slots[current] = i + 1;
    }
  }
  return doc;
}

export function serializeProjectCards(doc) {
  const lines = [PROJECT_HEADER, '', '# 工作区特点卡片', ''];
  for (const kind of KIND_ORDER) {
    const meta = CARD_KINDS[kind];
    const items = Array.isArray(doc?.items?.[kind]) ? doc.items[kind] : [];
    lines.push('## ' + meta.title, '');
    if (items.length === 0) lines.push('- （暂无）');
    for (const item of items) lines.push('- **' + item.id + '** ' + item.text);
    lines.push('');
  }
  return lines.join('\n');
}

export function readProjectCards(cwd) {
  return parseProjectCards(readText(projectFilePath(cwd)));
}

function nextId(doc, kind) {
  const prefix = CARD_KINDS[kind].prefix;
  let max = 0;
  for (const { id } of doc.items[kind]) {
    if (!id.startsWith(prefix)) continue;
    const value = Number(id.slice(1));
    if (Number.isSafeInteger(value)) max = Math.max(max, value);
  }
  if (max === Number.MAX_SAFE_INTEGER) throw new Error('Project card id exhausted');
  return prefix + (max + 1);
}

// Patch just the managed list. Retain user prose, custom sections and line endings.
function insertItem(source, kind, item, index) {
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  const line = '- **' + item.id + '** ' + item.text;
  if (index === undefined) {
    return source + eol + '## ' + CARD_KINDS[kind].title + eol + eol + line + eol;
  }
  const lines = source.split('\n');
  if (lines[index - 1]?.startsWith('## ')) {
    while (index < lines.length - 1 && !lines[index].trim()) index++;
  }
  const placeholder = lines[index]?.trim() === '- （暂无）';
  lines.splice(index, placeholder ? 1 : 0, line + (eol === '\r\n' ? '\r' : ''));
  return lines.join('\n');
}

export function addProjectCardItems(cwd, entries) {
  const file = projectFilePath(cwd);
  return withFileLock(file, () => {
    const original = readText(file);
    if (original !== null && original.split(/\r?\n/, 1)[0].replace(/^\uFEFF/, '') !== PROJECT_HEADER) {
      throw new Error('Refusing to overwrite unmanaged ' + PROJECT_FILE);
    }
    let source = original ?? serializeProjectCards(blankProjectDoc());
    const items = entries.map(({ kind, text, id }) => {
      if (!KIND_ORDER.includes(kind)) throw new Error('未知特点卡片分类 ' + JSON.stringify(kind) + '；可用：rule / feature / task');
      const clean = String(text ?? '').trim().replace(/[\r\n]+/g, ' ');
      if (!clean) throw new Error('特点卡片条目的 text 不能为空');
      const slots = {};
      const doc = parseProjectCards(source, slots);
      const existing = doc.items[kind].find(item => item.text === clean);
      if (existing) return existing;
      const item = { id: id ?? nextId(doc, kind), text: clean };
      if (!/^[A-Z]+\d+$/.test(item.id) || doc.items[kind].some(entry => entry.id === item.id)) {
        throw new Error('Invalid or duplicate project card id: ' + item.id);
      }
      source = insertItem(source, kind, item, slots[kind]);
      return item;
    });
    if (source !== original) {
      if (readText(file) !== original) throw new Error('Project cards changed while editing, retry');
      replaceText(file, source, original === null ? 0o666 : statSync(file).mode & 0o777);
    }
    return { items, file };
  });
}

export function writeProjectCards(cwd, doc) {
  const entries = KIND_ORDER.flatMap(kind => (doc?.items?.[kind] ?? []).map(({ id, text }) => ({ id, kind, text })));
  return addProjectCardItems(cwd, entries).file;
}

export function addProjectCardItem(cwd, kind, text) {
  const { items, file } = addProjectCardItems(cwd, [{ kind, text }]);
  return { item: items[0], file };
}

export function renderProjectCards(docOrCwd) {
  const doc = typeof docOrCwd === 'string' ? readProjectCards(docOrCwd) : docOrCwd;
  const lines = ['工作区特点卡片（' + PROJECT_FILE + '）'];
  for (const kind of KIND_ORDER) {
    const meta = CARD_KINDS[kind];
    const items = doc?.items?.[kind] ?? [];
    lines.push(meta.title + '：' + (items.length === 0 ? '（暂无）' : ''));
    for (const item of items) lines.push('  - ' + item.id + ' ' + item.text);
  }
  return lines.join('\n');
}

export function projectCardsText(cwd) {
  try {
    return readText(projectFilePath(cwd)) ?? '';
  } catch {
    return '';
  }
}
