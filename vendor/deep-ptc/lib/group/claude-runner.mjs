import { spawn as nodeSpawn } from 'node:child_process';
import { buildCliSystemPrompt } from './group-bridge.mjs';
import { claudeRunnerFlags } from './cli-options.mjs';
import { spawnSpecFor, terminateChild } from './cli-process.mjs';
import { BRIDGE_CLI_PATH, cliEnv, composeTurnInput, writeTempMcpConfig } from './runner-context.mjs';

import { messageText } from './message-text.mjs';

function extractClaudeTools(message) {
  const content = message?.content;
  if (!Array.isArray(content)) return [];
  return content.filter(b => b?.type === 'tool_use' && b.name).map(b => String(b.name));
}

export function createClaudeRunner({ cli, cwd, sessionId, bridge, initialSessionId = '', initialSettings = {}, pathDirs = [], spawn = nodeSpawn, onQuota, strictResume = false, systemPrompt = buildCliSystemPrompt('claude', BRIDGE_CLI_PATH) }) {
  const mcp = writeTempMcpConfig('claude', bridge, sessionId);
  let nativeSessionId = initialSessionId || '';
  let currentSettings = { ...initialSettings };
  let activeChild;
  let interrupted = false;

  return {
    id: 'claude',
    get cwd() { return cwd; },
    get nativeSessionId() { return nativeSessionId; },
    configure(settings = {}) {
      currentSettings = { ...currentSettings, ...settings };
    },
    async send(text, { deltaText = '', onDelta, onTool, onSessionId, settings } = {}) {
      if (settings) currentSettings = { ...currentSettings, ...settings };
      interrupted = false;
      const args = [
        '--print',
        '--verbose',
        '--output-format', 'stream-json',
        '--mcp-config', mcp.file,
        ...strictResume ? ['--strict-mcp-config','--restricted','--disable-slash-commands',
          '--tools',currentSettings.permission==='plan'?'Read,Glob,Grep':'Read,Glob,Grep,Edit,Write',
          '--allowedTools','mcp__deep_group__deep_group_team','--include-partial-messages'] : [],
        ...claudeRunnerFlags(currentSettings),
      ];
      if (nativeSessionId) {
        args.push('--resume', nativeSessionId);
      } else {
        args.push('--append-system-prompt', systemPrompt);
      }
      const prompt = composeTurnInput(text, { deltaText, includeSystem: false });
      const env = cliEnv(bridge, sessionId, 'claude', pathDirs);
      const spec = spawnSpecFor(cli, args, { cwd, env });

      return new Promise((resolve, reject) => {
        const child = spawn(spec.command, spec.args, spec.options);
        activeChild = child;
        let buf = '';
        let stderr = '';
        let streamed = '';
        let partial = '';
        let failed = false;
        let finalResult = '';
        const tools = [];

        const handleEvent = line => {
          let ev;
          try { ev = JSON.parse(line); } catch { return; }
          if (ev.type === 'rate_limit_event') onQuota?.(ev.rate_limit_info);
          if (typeof ev.session_id === 'string' && ev.session_id) {
            nativeSessionId = ev.session_id;
            onSessionId?.(nativeSessionId);
          }
          if (ev.type === 'assistant' && ev.message) {
            for (const name of extractClaudeTools(ev.message)) {
              tools.push(name);
              onTool?.(name);
            }
            const chunk = messageText(ev.message);
            if (chunk) {
              const delta = partial && chunk.startsWith(partial) ? chunk.slice(partial.length) :
                chunk.startsWith(streamed) ? chunk.slice(streamed.length) : chunk;
              partial = '';
              streamed += delta;
              if (delta) onDelta?.(delta, streamed);
            }
          } else if (ev.type === 'stream_event' && ev.event?.type === 'content_block_delta' && typeof ev.event?.delta?.text === 'string') {
            const delta = ev.event.delta.text;
            partial += delta;
            streamed += delta;
            onDelta?.(delta, streamed);
          } else if (ev.type === 'result') {
            if (typeof ev.result === 'string' && ev.result) finalResult = ev.result;
            if (ev.is_error) {
              failed = true;
              stderr = ev.result || stderr || 'Claude Code returned an error.';
            }
          }
        };

        child.stdout?.setEncoding?.('utf8');
        child.stdout?.on('data', chunk => {
          buf += String(chunk);
          let nl;
          while ((nl = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (line) handleEvent(line);
          }
        });
        child.stderr?.setEncoding?.('utf8');
        child.stderr?.on('data', chunk => { stderr = (stderr + String(chunk)).slice(-2000); });
        child.on('error', error => {
          if (activeChild === child) activeChild = undefined;
          reject(error);
        });
        child.on('exit', code => {
          if (activeChild === child) activeChild = undefined;
          if (buf.trim()) handleEvent(buf.trim());
          const answer = (finalResult || streamed).trim();
          if (interrupted) {
            resolve({ text: answer, nativeSessionId, interrupted: true, tools });
            return;
          }
          if (failed || code !== 0) {
            reject(new Error(stderr.trim() || `Claude Code exited with code ${code}`));
            return;
          }
          resolve({ text: answer, nativeSessionId, interrupted: false, tools });
        });

        try {
          child.stdin?.write(prompt);
          child.stdin?.end();
        } catch (error) {
          reject(error);
        }
      });
    },
    interrupt() {
      interrupted = true;
      terminateChild(activeChild);
    },
    stop() {
      interrupted = true;
      terminateChild(activeChild);
      activeChild = undefined;
      mcp.cleanup();
    },
  };
}
