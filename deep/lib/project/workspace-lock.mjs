import { randomUUID } from 'node:crypto';
import { mkdirSync, readdirSync, rmdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// All writers use one short, synchronous transaction. A dead process must not leave
// every future edit blocked. Never unlink a replacement writer's marker or a live lock.
export function lockDocument(file) {
  const directory = file + '.lock';
  const marker = join(directory, process.pid + '-' + randomUUID());
  try {
    mkdirSync(directory);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const entries = readdirSync(directory);
    if (!entries.length) {
      if (Date.now() - statSync(directory).mtimeMs < 60000) throw error;
    } else {
      const match = entries.length === 1 && /^([1-9]\d*)-[0-9a-f-]{36}$/u.exec(entries[0]);
      if (!match) throw error;
      let gone = false;
      try {
        process.kill(Number(match[1]), 0);
      } catch (probe) {
        gone = probe.code === 'ESRCH';
      }
      if (!gone) throw error;
      unlinkSync(join(directory, entries[0]));
    }
    rmdirSync(directory);
    mkdirSync(directory);
  }
  try {
    writeFileSync(marker, '', { flag: 'wx' });
  } catch (error) {
    rmdirSync(directory);
    throw error;
  }
  return () => {
    unlinkSync(marker);
    rmdirSync(directory);
  };
}
