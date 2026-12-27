import { closeSync, lstatSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

// Read failures must never turn an existing file into a blank document on the next write.
export function readText(file) {
  const info = lstatSync(file, { throwIfNoEntry: false });
  if (!info) return null;
  if (!info.isFile()) throw new Error('Expected a regular file: ' + file);
  return readFileSync(file, 'utf8');
}

// Serialize the entire read / revision check / write across local plugin processes.
export function withFileLock(file, operation) {
  const lock = file + '.evolve-ptc.lock';
  let fd;
  try {
    fd = openSync(lock, 'wx', 0o600);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    throw Object.assign(new Error('File busy, retry: ' + file), { code: 'FILE_BUSY', statusCode: 409 });
  }
  try {
    return operation();
  } finally {
    try { closeSync(fd); } finally { unlinkSync(lock); }
  }
}

export function withTaskLock(file, operation) {
  mkdirSync(dirname(file), { recursive: true });
  return withFileLock(file, operation);
}

export function replaceText(file, text, mode = 0o600) {
  const temp = file + '.' + randomUUID() + '.tmp';
  const fd = openSync(temp, 'wx', mode);
  try {
    try { writeFileSync(fd, text, 'utf8'); } finally { closeSync(fd); }
    renameSync(temp, file);
  } catch (error) {
    try { unlinkSync(temp); } catch {}
    throw error;
  }
}
