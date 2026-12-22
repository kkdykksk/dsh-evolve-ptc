/** 工作区特点卡片：PROJECT-CARDS.md，人和任何工具都能直接读的项目文件。 */
import { readFileSync, renameSync, writeFileSync, existsSync } from 'node:fs';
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

export function parseProjectCards(text) {
  const doc = blankProjectDoc();
  if (typeof text !== 'string') return doc;
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    const heading = raw.match(/^##\s+(.+?)\s*$/);
    if (heading) {
      const title = heading[1].trim();
      current = KIND_ORDER.find(kind => CARD_KINDS[kind].title === title) ?? null;
      continue;
    }
    if (!current) continue;
    const item = raw.match(/^-\s+\*\*([A-Z]+\d+)\*\*\s+(.*)$/);
    if (item) doc.items[current].push({ id: item[1], text: item[2].trim() });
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
  const file = projectFilePath(cwd);
  try {
    if (!existsSync(file)) return blankProjectDoc();
    return parseProjectCards(readFileSync(file, 'utf8'));
  } catch {
    return blankProjectDoc();
  }
}

export function writeProjectCards(cwd, doc) {
  const file = projectFilePath(cwd);
  const temp = file + '.evolve-ptc.tmp';
  writeFileSync(temp, serializeProjectCards(doc), 'utf8');
  renameSync(temp, file);
  return file;
}

function nextId(doc, kind) {
  const prefix = CARD_KINDS[kind].prefix;
  let max = 0;
  const seen = new Set();
  for (const item of doc.items[kind]) {
    seen.add(item.id);
    const match = String(item.id).match(new RegExp('^' + prefix + '(\\d+)$'));
    if (match) max = Math.max(max, Number(match[1]));
  }
  let value = max;
  let id = '';
  do {
    value += 1;
    id = prefix + value;
  } while (seen.has(id));
  return id;
}

export function addProjectCardItem(cwd, kind, text) {
  const meta = CARD_KINDS[kind];
  if (!meta) throw new Error('未知特点卡片分类 ' + JSON.stringify(kind) + '；可用：rule / feature / task');
  const clean = String(text ?? '').trim();
  if (clean === '') throw new Error('特点卡片条目的 text 不能为空');
  const doc = readProjectCards(cwd);
  const item = { id: nextId(doc, kind), text: clean };
  doc.items[kind].push(item);
  const file = writeProjectCards(cwd, doc);
  return { item, file };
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
    if (!existsSync(projectFilePath(cwd))) return '';
    return readFileSync(projectFilePath(cwd), 'utf8');
  } catch {
    return '';
  }
}
