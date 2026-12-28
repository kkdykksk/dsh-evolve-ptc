// Where the skill manager keeps the user's choices: $DSH_HOME/storages/deep-ptc-skills/skills.json.
//
// Two facts live in one small file: which skill names are hidden from the model, and the newest
// complete skill list Deep PTC saw. The settings page reads the file through the plugin's own route;
// the manager reads it at every step, so a toggle applies without restarting anything.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dshHome } from '../project/project-store.mjs';
import { updateFile } from '../core/file-updates.mjs';
import { atomicWrite } from '../core/files.mjs';
import { managedSkill, hiddenSkills } from './feature-skills.mjs';

export const SKILLS_DIRNAME = 'deep-ptc-skills';
export const SKILLS_FILE = 'skills.json';
export const MAX_HIDDEN = 2000;
export const MAX_KNOWN = 500;
const NAME = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;

const text = (value, max) => typeof value === 'string' ? value.replace(/[\u0000-\u001f]/gu, ' ').trim().slice(0, max) : '';

/** A valid skill name, or '' when the value is not one. */
export function skillName(value) {
  const name = text(value, 128);
  return NAME.test(name) ? name : '';
}

function normalizeKnown(rows) {
  const known = [];
  const seen = new Set();
  for (const row of Array.isArray(rows) ? rows : []) {
    const name = skillName(row?.name);
    if (name === '' || seen.has(name)) continue;
    seen.add(name);
    known.push({
      name, description: text(row?.description, 500),
      source: text(row?.source, 40) || 'unknown', provider: text(row?.provider, 120),
      // The executor treats a missing policy as not model-invocable; the settings row must agree.
      modelInvocable: row?.modelInvocable === true,
    });
    if (known.length >= MAX_KNOWN) break;
  }
  return known;
}

/** Validate one stored value, dropping anything unusable. */
export function normalizeSkillStore(value) {
  const hidden = [];
  const seen = new Set();
  for (const row of Array.isArray(value?.hidden) ? value.hidden : []) {
    const name = skillName(row);
    if (name === '' || seen.has(name)) continue;
    seen.add(name);
    hidden.push(name);
    if (hidden.length >= MAX_HIDDEN) break;
  }
  return { v: 1, hidden, known: normalizeKnown(value?.known), updatedAt: Number.isSafeInteger(value?.updatedAt) ? value.updatedAt : 0 };
}


export function createSkillStore({ directory = join(dshHome(), 'storages', SKILLS_DIRNAME) } = {}) {
  const file = join(directory, SKILLS_FILE);

  // Always read the file: the settings page writes it through the plugin's route while the manager
  // runs in another module instance, so an in-memory copy would go stale after a toggle.
  function read() {
    let raw;
    try { raw = readFileSync(file, 'utf8'); }
    catch (error) {
      if (error.code === 'ENOENT') return normalizeSkillStore();
      throw error;
    }
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)
      || ('hidden' in value && !Array.isArray(value.hidden)) || ('known' in value && !Array.isArray(value.known))) {
      throw new Error('Invalid skills.json. Original preferences preserved.');
    }
    return normalizeSkillStore(value);
  }

  function write(value, options) {
    const next = normalizeSkillStore({ ...value, updatedAt: Date.now() });
    atomicWrite(file, JSON.stringify(next, null, 2) + '\n', options);
    return next;
  }

  const store = {
    read,
    hidden() { return hiddenSkills(read().hidden); },
    known() { return read().known; },
    setHidden(name, hidden, options) {
      const value = skillName(name);
      if (value === '') throw new Error('invalid skill name');
      const policy = managedSkill(value);
      if (policy) throw new Error('Skill managed by ' + policy.feature);
      const current = read();
      const names = new Set(current.hidden);
      if (hidden === true) names.add(value); else names.delete(value);
      return write({ ...current, hidden: [...names] }, options);
    },
    remember(rows, options) {
      const known = normalizeKnown(rows);
      const current = read();
      if (JSON.stringify(current.known) === JSON.stringify(known)) return current;
      return write({ ...current, known }, options);
    },
    setHiddenAsync: (name, hidden) => updateFile(file, options => store.setHidden(name, hidden, options)),
    rememberAsync: rows => updateFile(file, options => store.remember(rows, options)),
  };
  return store;
}
