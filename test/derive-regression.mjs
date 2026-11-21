/**
 * 派生层回归：官方 PTC 的增 / 删 / 改（含模块移除与改名）不得破坏组合，
 * 且「保留工具面 + 只覆写行 config」必须成立。全是纯函数，不启动 DSH。
 *
 * 直接运行：node test/derive-regression.mjs
 * 被 scripts/check.mjs import 时导出 deriveRegressionResult。
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { composeDefinition, validateDefinition, parsePatchDocument, RUNTIME_ROW_ID } from '../lib/derive.mjs';
import { normalizeConfig } from '../lib/config.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const require = createRequire(import.meta.url);
const yaml = require('js-yaml');
const official = parsePatchDocument(yaml, readFileSync(join(root, 'test', 'fixtures', 'ptc.patch.yml'), 'utf8'), 'ptc');

// 最严格的桩：宿主模块一律解析不到，任何「凭空新增模块行」都会被 validateDefinition 抓住。
const env = () => ({
  ctx: { get: () => undefined },
  resolver: { resolve: () => null },
  note: () => {},
  cordisRows: null,
});
const config = normalizeConfig({});
const cloneOfficial = rows => JSON.parse(JSON.stringify({ ...official, plugins: rows }));

const cases = [];
const check = (name, fn) => cases.push({ name, fn });

const composed = composeDefinition(official, config, env());

check('预设 id/order 不变', () => composed.id === 'evolve-ptc' && composed.order === 7);
check('strictSurface：行数 = 官方行数 + 1 个 runtime 行', () => composed.plugins.length === official.plugins.length + 1);
check('官方行 id 全部原样继承', () => {
  const ids = new Set(composed.plugins.map(row => row.id));
  return official.plugins.every(row => ids.has(row.id));
});
check('官方工具名一个都没被改掉', () => {
  const names = new Map(composed.plugins.map(row => [row.id, row.name]));
  return official.plugins.every(row => names.get(row.id) === row.name);
});
check('persona prefix 是新的工作契约', () => {
  const prefix = String(composed.plugins.find(row => String(row.name ?? '').includes('dsh-persona'))?.config?.prefix ?? '');
  return prefix.includes('DeepSeek') && prefix.includes('Token 预算无限') && prefix.includes('5–20 分钟') && prefix.includes('>20 分钟');
});
check('shell 行打开 promoteOnTimeout / enableRunInBackground', () => {
  const rows = composed.plugins.filter(row => /dsh-tool-(?:bash|pwsh)$/.test(String(row.name ?? '')));
  return rows.length === 2 && rows.every(row => row.config?.promoteOnTimeout === true && row.config?.enableRunInBackground === true);
});
check('jobs 行等待上限夹到 foregroundSeconds', () => {
  const row = composed.plugins.find(item => item.id === 'tool-jobs');
  return row?.config?.waitTimeoutMs === 30000 && row?.config?.maxWaitTimeoutMs === 30000;
});
check('ask-user 行切到限时模式', () => {
  const row = composed.plugins.find(item => item.id === 'tool-ask-user');
  return row?.config?.mode === 'timed' && row?.config?.timeout === 30;
});
check('runtime 行存在且带等待配置', () => {
  const row = composed.plugins.find(item => item.id === RUNTIME_ROW_ID);
  return row?.name === 'dsh-evolve-ptc/runtime' && row?.config?.foregroundSeconds === 30 && row?.config?.contractFallback === false;
});
check('基础组合通过合法性校验', () => validateDefinition(composed, env()).length === 0);

check('上游把 persona 行改名：仍覆写 prefix', () => {
  const rows = official.plugins.map(row => (
    row.id === 'persona' ? { ...row, id: 'identity', name: '@deepseek-ai/dsh-persona-v2' } : { ...row }
  ));
  const out = composeDefinition(cloneOfficial(rows), config, env());
  const prefix = String(out.plugins.find(row => row.id === 'identity')?.config?.prefix ?? '');
  return prefix.includes('Token 预算无限') && validateDefinition(out, env()).length === 0;
});

check('上游移除 persona 行：契约由 runtime 兜底，不新增失效模块行', () => {
  const rows = official.plugins.filter(row => row.id !== 'persona');
  const out = composeDefinition(cloneOfficial(rows), config, env());
  const runtime = out.plugins.find(row => row.id === RUNTIME_ROW_ID);
  return runtime?.config?.contractFallback === true
    && !out.plugins.some(row => row.id === 'persona')
    && validateDefinition(out, env()).length === 0;
});

check('上游移除 shell/jobs/ask-user 行：不抛错、不造失效行', () => {
  const removed = new Set(['tool-bash', 'tool-pwsh', 'tool-jobs', 'tool-ask-user']);
  const rows = official.plugins.filter(row => !removed.has(row.id));
  const out = composeDefinition(cloneOfficial(rows), config, env());
  return out.plugins.length === rows.length + 1 && validateDefinition(out, env()).length === 0;
});

check('上游新增一行：原样继承', () => {
  const extra = { id: 'tool-new-upstream', name: '@deepseek-ai/dsh-tool-new', config: { flag: 1 } };
  const out = composeDefinition(cloneOfficial([...official.plugins, extra]), config, env());
  const inherited = out.plugins.find(row => row.id === 'tool-new-upstream');
  return inherited?.name === extra.name && inherited?.config?.flag === 1;
});

check('上游把 tool-jobs 改名：仍能附着等待上限', () => {
  const rows = official.plugins.map(row => (row.id === 'tool-jobs' ? { ...row, id: 'background-jobs' } : { ...row }));
  const out = composeDefinition(cloneOfficial(rows), config, env());
  const row = out.plugins.find(item => item.id === 'background-jobs');
  return row?.config?.waitTimeoutMs === 30000;
});

check('重复的官方行 id 会被合法性校验抓到', () => {
  const broken = { ...composed, plugins: [...composed.plugins, { id: 'tool-jobs', name: 'x' }] };
  return validateDefinition(broken, env()).some(message => message.includes('id 重复'));
});

check('strictSurface=false 但宿主没有 dsh-tool-cordis：工具面与 strict 完全一致', () => {
  const loose = composeDefinition(official, normalizeConfig({ strictSurface: false }), env());
  return loose.plugins.length === composed.plugins.length;
});
check('strictSurface=true 时即使宿主装了 dsh-tool-cordis 也不追加行', () => {
  const resolved = env();
  resolved.resolver = { resolve: () => 'node_modules/@deepseek-ai/dsh-tool-cordis/package.json' };
  return composeDefinition(official, config, resolved).plugins.length === composed.plugins.length;
});
check('官方移除 tool-skill 且宿主未装该模块：不凭空补行', () => {
  const rows = official.plugins.filter(row => row.id !== 'tool-skill' && row.id !== 'present');
  const loose = composeDefinition(cloneOfficial(rows), normalizeConfig({ strictSurface: false }), env());
  return !loose.plugins.some(row => row.id === 'tool-skill');
});
check('官方移除 tool-skill 但宿主装了该模块：补回等价行', () => {
  const rows = official.plugins.filter(row => row.id !== 'tool-skill' && row.id !== 'present');
  const resolved = env();
  resolved.resolver = { resolve: spec => (String(spec).includes('tool-skill') ? 'node_modules/@deepseek-ai/dsh-tool-skill/package.json' : null) };
  const loose = composeDefinition(cloneOfficial(rows), normalizeConfig({ strictSurface: false }), resolved);
  const row = loose.plugins.find(item => item.id === 'tool-skill');
  return Boolean(row) && String(row.name ?? '').includes('dsh-tool-skill');
});
check('strictSurface=false 且宿主装了 dsh-tool-cordis：只多出这一行', () => {
  const resolved = env();
  resolved.resolver = { resolve: () => 'node_modules/@deepseek-ai/dsh-tool-cordis/package.json' };
  const loose = composeDefinition(official, normalizeConfig({ strictSurface: false }), resolved);
  const added = loose.plugins.filter(row => !composed.plugins.some(base => base.id === row.id));
  return added.length === 1 && added[0].id === 'tool-cordis' && String(added[0].name).includes('dsh-tool-cordis');
});

// BUG-13：能力匹配不能因为 id/name 里出现 shell-tool 字样就覆写上游无关行。
check('BUG-13: acme/shell-tool-queue 不被当 shell 能力覆写', () => {
  const extra = { id: 'acme-shell-queue', name: 'acme/shell-tool-queue', config: { flag: 1 } };
  const out = composeDefinition(cloneOfficial([...official.plugins, extra]), config, env());
  const row = out.plugins.find(item => item.id === 'acme-shell-queue');
  return row?.config?.flag === 1 && row.config.promoteOnTimeout === undefined && row.config.enableRunInBackground === undefined;
});
check('BUG-13: 官方 shell 行仍被正确覆写', () => {
  const out = composeDefinition(official, config, env());
  const rows = out.plugins.filter(row => /^@deepseek-ai\/dsh-tool-(?:bash|pwsh)$/u.test(String(row.name ?? '')));
  return rows.length === 2 && rows.every(row => row.config?.promoteOnTimeout === true);
});
check('BUG-13: 官方把 shell 行改 id 仍能按包名命中', () => {
  const rows = official.plugins.map(row => (row.id === 'tool-pwsh' ? { ...row, id: 'shell-primary' } : { ...row }));
  const out = composeDefinition(cloneOfficial(rows), config, env());
  return out.plugins.find(item => item.id === 'shell-primary')?.config?.promoteOnTimeout === true;
});

export const deriveRegressionResult = (() => {
  const failures = [];
  let pass = 0;
  for (const item of cases) {
    try {
      if (item.fn() === true) pass += 1;
      else failures.push({ name: item.name, error: '断言为 false' });
    } catch (error) {
      failures.push({ name: item.name, error: error instanceof Error ? error.message : String(error) });
    }
  }
  return { pass, fail: failures.length, failures, total: cases.length };
})();

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').pop())) {
  const r = deriveRegressionResult;
  for (const f of r.failures) console.log(`  ✘ ${f.name}: ${f.error}`);
  console.log(`派生回归：${r.pass}/${r.total} 通过，${r.fail} 失败`);
  process.exit(r.fail === 0 ? 0 : 1);
}
