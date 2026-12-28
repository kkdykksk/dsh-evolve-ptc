// DSH picks the auxiliary route. Never borrow a live CLI thread or an MCP grant,
// retry an unknown outcome or fall back to a normal execution-capable CLI.
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn as nodeSpawn } from 'node:child_process';
import { cliEnvironment, spawnSpecFor, terminateChild } from '../group/cli-process.mjs';
import { createCodexRunner } from '../group/codex-runner.mjs';
import { channelOf } from './model-directory.mjs';

const textJobs = new Set(['session-title', 'translation', 'timeline-report']);

function textInput(request) {
  if (request.tools?.length || !Array.isArray(request.messages) || !request.messages.length)
    throw new Error('Expected a text-only job.');
  return request.messages
    .map(message => {
      if (
        !['user', 'assistant', 'system', 'developer'].includes(message.role) ||
        !Array.isArray(message.content) ||
        !message.content.every(b => b.type === 'text' && typeof b.text === 'string')
      )
        throw new Error('Unsupported auxiliary input.');
      return message.content.map(b => b.text).join('\n');
    })
    .join('\n\n');
}

async function claudeText({ cli, catalog, model, effort }, cwd, pathDirs, request, input, signal, spawn) {
  if (!catalog.isolatedText || /\.(cmd|bat)$/iu.test(cli.path)) throw new Error('Claude tool-free mode unavailable.');
  const args = [
    '--print',
    '--safe-mode',
    '--restricted',
    '--no-session-persistence',
    '--disable-slash-commands',
    '--strict-mcp-config',
    '--tools',
    '',
    '--output-format',
    'json',
    '--model',
    model,
    ...(effort ? ['--effort', effort] : []),
    '--system-prompt',
    request.system || 'Text only.',
  ];
  const env = cliEnvironment(process.env, pathDirs);
  for (const key of Object.keys(env)) if (key.startsWith('DEEP_GROUP_')) delete env[key];
  const spec = spawnSpecFor(cli, args, { cwd, env });
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const proc = spawn(spec.command, spec.args, spec.options);
    const abort = () => {
      terminateChild(proc);
      reject(new Error('Auxiliary call aborted.'));
    };
    signal.addEventListener('abort', abort, { once: true });
    let output = '';
    proc.stdout.setEncoding('utf8');
    proc.stdout.on('data', data => {
      output += data;
    });
    proc.stderr?.resume?.();
    proc.on('error', reject);
    proc.stdin.on('error', reject);
    proc.on('close', code => {
      signal.removeEventListener('abort', abort);
      if (signal.aborted || code !== 0) return reject(new Error('Claude auxiliary request failed.'));
      try {
        const result = JSON.parse(output);
        if (result.is_error || typeof result.result !== 'string') throw new Error('Invalid auxiliary response.');
        resolve(result.result);
      } catch (error) {
        reject(error);
      }
    });
    proc.stdin.end(input);
  });
}

export async function auxiliaryText(request, { api, enabled, directory, spawn = nodeSpawn, signal: lifetime }) {
  const member = channelOf(request.provider);
  if (!api.enabled() || !enabled?.() || !textJobs.has(request.purpose) || !['codex', 'claude'].includes(member)) {
    throw new Error(
      '此后台用途未授权或不支持隔离。请在 DSH 中选择独立模型。 / Unsupported CLI auxiliary purpose: ' + request.purpose
    );
  }
  const input = textInput(request);
  const signal = AbortSignal.any([request.signal, lifetime, AbortSignal.timeout(120000)].filter(Boolean));
  signal.throwIfAborted();
  const cwd = mkdtempSync(join(tmpdir(), 'dpt-text-'));
  let runner;
  try {
    const route = await directory.exact(request, signal, cwd);
    signal.throwIfAborted();
    if (!api.enabled() || !enabled()) throw new Error('Auxiliary permission changed.');
    const pathDirs = api.manager.getPathDirs();
    if (member === 'claude') return await claudeText(route, cwd, pathDirs, request, input, signal, spawn);
    runner = createCodexRunner({
      cli: route.cli,
      cwd,
      pathDirs,
      isolatedText: true,
      spawn,
      systemPrompt: request.system || 'Text only.',
    });
    const abort = () => runner.stop();
    signal.addEventListener('abort', abort, { once: true });
    try {
      const result = await runner.send(input, {
        signal,
        mcpScope: 'isolated',
        settings: { permission: 'read-only-silent', model: route.model, effort: route.effort },
      });
      if (result.interrupted || result.tools.length) throw new Error('Unexpected action in an isolated text job.');
      return result.text;
    } finally {
      signal.removeEventListener('abort', abort);
    }
  } finally {
    runner?.stop();
    rmSync(cwd, { recursive: true, force: true, maxRetries: 4 });
  }
}
