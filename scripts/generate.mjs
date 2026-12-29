// The repository root is directly installable. Regenerate only from the pinned
// upstream snapshot and reviewed adapters. CI compares every output byte.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import { adaptTaskPreview } from './task-preview.mjs';
import { adaptServer } from './unified-server.mjs';
import { profileAdapter } from './profile-adapter.mjs';
import { transformGuard } from './unified-guard.mjs';
import { buildUnifiedClient } from './unified-client.mjs';
import lock from '../vendor/deep-ptc.lock.json' with { type: 'json' };

const root = fileURLToPath(new URL('../', import.meta.url));
const pinned = join(root, 'vendor/deep-ptc');
const check = process.argv.includes('--check');
const files = new Set();
function output(path, contents) {
  const dest = join(root, path);
  files.add(path);
  if (check) {
    if (!existsSync(dest) || !readFileSync(dest).equals(Buffer.from(contents))) {
      throw new Error('Generated output drift in ' + path + '. Run npm run generate.');
    }
  } else {
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, contents);
  }
}
for (const file of Object.keys(lock.files)) {
  if (file === 'lib/client.js' || !(file.startsWith('lib/') || file.startsWith('skills/') || file === 'LICENSE')) continue;
  const content = readFileSync(join(pinned, file));
  const next = /\.(?:json|mjs)$/.test(file)
    ? transformGuard(file, profileAdapter(file, adaptServer(file, content.toString('utf8')))) : content;
  const taskSource = file === 'lib/skill/bundled-skills/task-cards.md' ? content.toString('utf8') : next;
  output('deep/' + file, adaptTaskPreview(file, taskSource));
}
output('deep/lib/tasks/task-sections.mjs', readFileSync(join(root, 'src/task-sections.mjs'), 'utf8').replaceAll('\r\n', '\n'));
const client = adaptTaskPreview('lib/client.js', buildUnifiedClient(
  readFileSync(join(root, 'src/evolve-client.js'), 'utf8').replaceAll('\r\n', '\n'),
  readFileSync(join(pinned, 'lib/client.js'), 'utf8'),
));
new Script(client);
output('lib/client.js', client);
for (const entry of readdirSync(join(root, 'deep'), { recursive: true, withFileTypes: true })) {
  if (entry.isDirectory()) continue;
  const path = join(entry.parentPath, entry.name).slice(root.length).replaceAll('\\', '/');
  if (!entry.isFile() || !files.has(path)) throw new Error('Unexpected generated file ' + path);
}
console.log(check ? 'Verified' : 'Wrote', files.size, 'generated files. One client and one Evolve engine.');
