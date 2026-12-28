import { spawn as nodeSpawn } from 'node:child_process';
import { buildCliSystemPrompt } from './group-bridge.mjs';
import { antigravityRunnerFlags } from './cli-options.mjs';
import { messageText } from './message-text.mjs';
import { spawnSpecFor, terminateChild } from './cli-process.mjs';
import { BRIDGE_CLI_PATH, cliEnv, composeTurnInput, writeTempMcpConfig } from './runner-context.mjs';

export function createAntigravityRunner({ cli, cwd, sessionId, bridge, initialSessionId = '', initialSettings = {}, pathDirs = [], spawn = nodeSpawn }) {
  const systemPrompt = buildCliSystemPrompt('antigravity', BRIDGE_CLI_PATH);
  const mcp = writeTempMcpConfig('antigravity', bridge, sessionId);
  let nativeSessionId = initialSessionId || '';
  let systemSent = Boolean(initialSessionId);
  let currentSettings = { ...initialSettings };
  let activeChild;
  let interrupted = false;

  return {
    id: 'antigravity',
    get cwd() { return cwd; },
    get nativeSessionId() { return nativeSessionId; },
    configure(settings = {}) {
      currentSettings = { ...currentSettings, ...settings };
    },
    async send(text, { deltaText = '', onDelta, onTool, onSessionId, settings } = {}) {
      if (settings) currentSettings = { ...currentSettings, ...settings };
      interrupted = false;
      const prompt = composeTurnInput(text, { systemPrompt, deltaText, includeSystem: !systemSent });
      systemSent = true;
      // agy 1.5+: --print takes the prompt as its value (attach it so it cannot swallow a following flag),
      // and --output-format is a separate flag. agy has no --mcp-config/--settings mcpServers; it loads MCP
      // from ~/.gemini/config/mcp_config.json or <workspace>/.agents/mcp_config.json. To stay side-effect-free
      // we rely on the documented bridge-CLI fallback (DEEP_GROUP_* env is set) and run headless with the
      // user's selected permission mode (defaulting to --mode auto).
      const args = ['--output-format', 'stream-json', ...antigravityRunnerFlags(currentSettings)];
      if (nativeSessionId) args.push('--resume', nativeSessionId);
      args.push(`--print=${prompt}`);
      const env = cliEnv(bridge, sessionId, 'antigravity', pathDirs, { DEEP_GROUP_MCP_CONFIG: mcp.file });
      const spec = spawnSpecFor(cli, args, { cwd, env });

      return new Promise((resolve, reject) => {
        const child = spawn(spec.command, spec.args, spec.options);
        activeChild = child;
        let buf = '';
        let stderr = '';
        let streamed = '';
        let failed = false;
        let finalResult = '';
        const tools = [];

        const handleLine = line => {
          if (!line) return;
          if (line.startsWith('{')) {
            try {
              const ev = JSON.parse(line);
              if (ev.is_error === true || ev.type === 'error' || ev.result?.is_error === true) failed = true;
              const step = ev.step_update ?? ev.stepUpdate;
              const sid = ev.conversation_id ?? ev.conversationId ?? ev.session_id ?? ev.sessionId
                ?? step?.conversation_id ?? ev.result?.conversation_id ?? ev.init?.conversation_id;
              if (typeof sid === 'string' && sid) {
                nativeSessionId = sid;
                onSessionId?.(nativeSessionId);
              }
              const toolName = (ev.type === 'tool_use' && ev.name) ? ev.name
                : (step && /tool/u.test(String(step.step_type ?? '')) && (step.tool_name ?? step.name ?? step.tool)) ? (step.tool_name ?? step.name ?? step.tool) : '';
              if (toolName) {
                tools.push(String(toolName));
                onTool?.(String(toolName));
              }
              // agy streams agent text as step_update.text_delta; older/claude-style events use delta/text/message.
              const delta = typeof step?.text_delta === 'string' ? step.text_delta
                : typeof ev.delta === 'string' ? ev.delta
                : typeof ev.text === 'string' ? ev.text
                : ev.message ? messageText(ev.message) : '';
              if (delta) {
                streamed += delta;
                onDelta?.(delta, streamed);
              }
              const result = typeof ev.result === 'string' ? ev.result
                : typeof ev.result?.response === 'string' ? ev.result.response : '';
              if (result) finalResult = result;
              return;
            } catch { /* fall through to plain text */ }
          }
          streamed = streamed ? `${streamed}\n${line}` : line;
          onDelta?.(line + '\n', streamed);
        };

        child.stdout?.setEncoding?.('utf8');
        child.stdout?.on('data', chunk => {
          buf += String(chunk);
          let nl;
          while ((nl = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, nl).trimEnd();
            buf = buf.slice(nl + 1);
            handleLine(line);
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
          if (buf.trim()) handleLine(buf.trim());
          const answer = (finalResult || streamed).trim();
          if (interrupted) {
            resolve({ text: answer, nativeSessionId, interrupted: true, tools });
            return;
          }
          if (failed || code !== 0) {
            reject(new Error(stderr.trim() || `Antigravity CLI exited with code ${code}`));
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
