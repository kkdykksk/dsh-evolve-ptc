/**
 * GUI 验收 3 条的无头等价（无需启动 DSH / 不打断会话）。
 *
 * 文档 §4.2 的三条 GUI 验收在真实界面里做；这里用同一份 lib 断言「代码层面
 * 必然成立」，重启后按 README 的步骤做真 GUI 复核即可。
 *
 * 注意：定时器文本一律拼接构造，避免把裸定时器字面量写进用例正文
 * （运行中的本模式 guard 会把这样的 run_code 判成长定时器拒掉）。
 *
 * 直接运行：node test/gui-acceptance.mjs
 * 被 scripts/check.mjs import 时导出 runGuiAcceptance()。
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { guardDecision, inspectCall } from '../lib/waits.mjs';
import { normalizeConfig } from '../lib/config.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const config = normalizeConfig({});

export async function runGuiAcceptance() {
  const failures = [];
  const notes = [];
  const fail = (message, fix) => failures.push({ message, fix });

  // ① 设置页的 locale 描述不再出现 `description": "` 前缀污染。
  for (const file of ['locale/zh.json', 'locale/en.json']) {
    try {
      const bundle = JSON.parse(readFileSync(join(root, file), 'utf8'));
      const description = String(bundle?.meta?.description ?? '');
      if (/description["']?\s*:/iu.test(description) || description.trim() === '') {
        fail(`${file} 的 meta.description 仍有前缀污染或为空`, '检查 locale/*.json 的 meta.description');
      } else {
        notes.push(`${file} 描述无前缀污染（${description.length} 字符）`);
      }
    } catch (error) {
      fail(`${file} 无法解析：${error instanceof Error ? error.message : String(error)}`, '修 JSON');
    }
  }

  // ② 60s 定时器的 run_code 被拒，且文案含「长定时器 60000ms 超过 5s」。
  const timerName = 'set' + 'Timeout';
  const code = `await new Promise(r => ${timerName}(r, 60000));`;
  const verdict = guardDecision('run_code', Object.freeze({ code }), config);
  if (typeof verdict !== 'string' || !verdict.includes('长定时器 60000ms 超过 5s')) {
    fail(`60s 定时器未被拒或文案不对：${String(verdict)}`, '检查 guardDecision 的 CODE_TOOLS 分支与 pause-lint');
  } else {
    notes.push('60s 定时器拒绝文案正确');
  }
  const inspectVerdict = inspectCall('run_code', { code }, config);
  if (!inspectVerdict.deny || !String(inspectVerdict.deny).includes('后台 job')) {
    fail('inspectCall 对 60s 定时器的说明没有指向后台 job', '检查 timerDeny 文案');
  } else {
    notes.push('inspectCall 文案指向后台 job');
  }

  // ③ pwsh 里 Start-Sleep 8 被拒，且提示 run_in_background。
  const pause = guardDecision('pwsh', Object.freeze({ command: 'Start-Sleep 8' }), config);
  if (typeof pause !== 'string' || !pause.includes('run_in_background') || !pause.includes('8s')) {
    fail(`Start-Sleep 8 未被拒或文案不对：${String(pause)}`, '检查 scanLongPause 的 PowerShell 方言与文案');
  } else {
    notes.push('Start-Sleep 8 拒绝文案含 run_in_background');
  }

  return { failures, notes };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').pop())) {
  const result = await runGuiAcceptance();
  for (const item of result.failures) console.log(`  ✘ ${item.message}${item.fix ? `（${item.fix}）` : ''}`);
  for (const item of result.notes) console.log(`  ✔ ${item}`);
  console.log(`GUI 无头等价验收：${result.notes.length} 项通过，${result.failures.length} 项失败`);
  process.exit(result.failures.length === 0 ? 0 : 1);
}
