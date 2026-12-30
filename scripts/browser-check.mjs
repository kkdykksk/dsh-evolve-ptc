// Exercise the generated desktop module in actual Chrome with an in-memory
// DSH profile. No credentials, host binaries or network services are required.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, dirname, join } from 'node:path';
import { readAdjustInput, readConfirmInput } from '../deep/lib/tasks/task-bodies.mjs';
import { DEFAULTS } from '../lib/config.mjs';
import manifest from '../package.json' with { type: 'json' };

const require = createRequire(resolve(process.env.PREVIEW_TOOLS ?? '.', 'package.json'));
const { chromium } = require('playwright-core');
const out = resolve('dist/settings-preview');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', headless: true,
});
const colors = {
  light: ['#ffffff', '#182034', '#47556d', '#5f6c80', '#dce2ea', '#f5f7fa', '#285ace'],
  dark: ['#191b20', '#f0f2fa', '#c5cbda', '#a9b3c7', '#394050', '#121418', '#83acff'],
};

// Feed the real waiting dock ledger entries validated by the task-body readers.
// No production render hooks or DSH profile are needed.
async function exerciseTaskCards(page, lang, width, theme) {
  const zh = lang === 'zh';
  const [steps, outputs] = zh ? ['执行步骤', '交付物'] : ['Execution steps', 'Deliverables'];
  const title = zh ? '诊断 CSV 导入失败' : 'Diagnose CSV import failures';
  const task = [
    ['G1', 'goal', title],
    ['C1', 'constraint', zh ? '保留原始文件' : 'Keep the source file unchanged'],
    ['S1', 'step', zh ? '检查列名和编码' : 'Inspect column names and encoding'],
    ['S2', 'step', zh ? '复现失败并定位行号' : 'Reproduce the error and locate the row'],
    ['D1', 'deliverable', zh ? '一份 Markdown 诊断报告，附失败行号和修复建议' : 'A Markdown report with row numbers and suggested fixes'],
    ['A1', 'acceptance', zh ? '列出失败行和原因' : 'List the failing rows and explain why'],
  ].map(([id, section, text]) => ({ id, section, text, ...(section === 'goal' ? { quote: title } : { inferred: true }) }));
  const open = async (mode, body) => {
    assert(!body.issues, JSON.stringify(body.issues));
    const version = { ...body.card, phase: 'open', rev: 1, turn: 1, anchor: 1, posted: 2, id: mode };
    await page.evaluate(version => window.preview.showCard(version), version);
    await page.locator('.dpt-wait-row').click();
    await page.locator('.dpt-wait-card [data-family=task]').waitFor();
  };
  const capture = async name => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, name + ' overflow');
    await page.evaluate(() => window.scrollTo(0, 0));
    const dock = page.locator('.dpt-wait-card');
    const card = dock.locator('.dpt-cc');
    await card.evaluate(async el => {
      await Promise.all(el.getAnimations().map(animation => animation.finished));
      await document.fonts.ready;
    });
    const styles = await card.evaluate(el => {
      // The card itself uses a gradient. Measure the actual preview row and
      // the inverse primary button, resolving CSS color-mix() through Chrome.
      const ctx = document.createElement('canvas').getContext('2d');
      const luminance = color => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, alpha] = ctx.getImageData(0, 0, 1, 1).data;
        if (alpha !== 255) throw new Error('Expected opaque task UI color: ' + color);
        return [r, g, b].reduce((sum, channel, i) => {
          const c = channel / 255;
          return sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
        }, 0);
      };
      const measure = (text, background) => {
        const ink = luminance(getComputedStyle(text).color);
        const surface = luminance(getComputedStyle(background).backgroundColor);
        return { lightText: ink > surface, contrast: (Math.max(ink, surface) + 0.05) / (Math.min(ink, surface) + 0.05) };
      };
      const row = el.querySelector('[data-section=step] .dpt-tb-item, .dpt-tk-row');
      const button = el.querySelector('button[data-primary]');
      return { opacity: getComputedStyle(el).opacity, row: measure(row.querySelector('.dpt-tb-text, .dpt-tk-after'), row),
        button: measure(button, button) };
    });
    assert.equal(styles.opacity, '1');
    for (const [key, lightText] of [['row', theme === 'dark'], ['button', theme === 'light']]) {
      assert.equal(styles[key].lightText, lightText, name + ' ' + key + ' theme');
      assert(styles[key].contrast >= 4.5, name + ' ' + key + ' contrast ' + styles[key].contrast);
    }
    const shot = suffix => page.screenshot({ fullPage: true, animations: 'disabled',
      path: join(out, [lang, theme, width, 'task', name + suffix].join('-') + '.png') });
    await dock.evaluate(el => { el.scrollTop = 0; });
    await shot('');
    // Keep the host's scroll limit and capture the actions separately on short panels.
    if (await dock.evaluate(el => el.scrollHeight > el.clientHeight)) {
      await dock.evaluate(el => { el.scrollTop = el.scrollHeight; });
      await shot('-actions');
    }
  };
  const submit = async () => {
    await page.locator('.dpt-wait-card button[data-primary]').click();
    await page.waitForFunction(() => window.preview.last?.action === 'answer');
    return page.evaluate(() => window.preview.last.answers);
  };
  for (const mode of ['new', 'keep']) {
    await open(mode, readConfirmInput({ title, items: task, draft: 1, mode }));
    for (const [section, label] of [['step', steps], ['deliverable', outputs]]) {
      const group = page.locator('.dpt-tb-group[data-section=' + section + ']');
      assert.equal(await group.locator('.dpt-tb-group-label').textContent(), label);
      assert.equal(await group.locator('.dpt-tb-preview').textContent(), zh ? '预览' : 'Preview');
      assert.deepEqual(await group.locator('.dpt-tb-text').allTextContents(), task.filter(item => item.section === section).map(item => item.text));
    }
    assert.deepEqual(await page.locator('.dpt-tb-group ol .dpt-tb-id').allTextContents(), ['S1', 'S2']);
    if (mode === 'new') await capture('confirm');
    assert.deepEqual(await submit(), { decision: 'confirm' });
  }
  await open('adjust', readAdjustInput({ title, base: 1, reason: zh ? '补查分隔符，另附示例' : 'Check delimiters and attach a sample',
    rows: [
      { op: 'edit', id: 'S1', before: task[2].text, after: zh ? '检查列名、编码和分隔符' : 'Inspect headers, encoding and delimiters' },
      { op: 'remove', id: 'D1', before: task[4].text },
      { op: 'add', section: 'deliverable', after: zh ? '可复现问题的 CSV 示例' : 'A CSV sample that reproduces the error' },
    ] }));
  const picks = page.locator('.dpt-tk-pick');
  assert.equal(await picks.count(), 3);
  for (const [index, label] of [steps, outputs, outputs].entries()) assert((await picks.nth(index).innerText()).includes(label));
  assert.equal(await page.locator('.dpt-tk-before').first().textContent(), task[2].text);
  assert.match(await page.locator('.dpt-tk-after').first().textContent(), /分隔符|delimiters/);
  await picks.nth(1).getByRole('checkbox').uncheck();
  await capture('adjust');
  assert.deepEqual(await submit(), { decision: 'apply', skip: ['r2'] });
  await open('legacy', readConfirmInput({ title, items: [task[0], task[5]], draft: 1 }));
  assert.equal(await page.locator('.dpt-tb-preview').count(), 0);
  assert.deepEqual(await submit(), { decision: 'confirm' });
  console.log('Verified task preview, step order, keep, partial adjustment and legacy card in Chrome', lang, width, theme);
}

async function exercise(lang, width, theme) {
  const page = await browser.newPage({ viewport: { width, height: 880 }, colorScheme: theme });
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on('pageerror', error => { console.error(error); errors.push(error.message); });
  const [surface, label, secondary, tertiary, border, background, accent] = colors[theme];
  const css = [
    ':root {color-scheme:' + theme + ';--dsw-alias-bg-base:' + surface + ';--dsw-alias-label-primary:' + label +
    ';--dsw-alias-label-secondary:' + secondary + ';--dsw-alias-label-tertiary:' + tertiary +
    ';--dsw-alias-border-l1:' + border + ';--dsw-alias-border-l2:' + border + ';--dpt-brand:' + accent + '}',
    'body{margin:0;background:' + background + ';color:' + label + ';font:14px/1.55 system-ui,"Noto Sans CJK SC",sans-serif}',
    'main{box-sizing:border-box;margin:0 auto;background:' + surface + ';max-width:824px;padding:clamp(12px,3.5vw,32px)}',
    'main>header{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:22px}',
    'header strong{font-size:18px}small{font-size:11px;color:' + tertiary + '}',
    'input,select,button{font:inherit}button:enabled{cursor:pointer}p,h3{margin:0}',
  ].join('\n');
  const header = lang === 'zh' ? '进化 PTC' : 'Evolve PTC';
  const caption = lang === 'zh' ? '界面预览 · 模拟宿主' : 'Preview · Simulated host';
  const skills = [
    { name: 'project-setup', description: 'Workspace instructions and project conventions', source: 'project' },
    { name: 'review', description: 'Review changes and identify missing regression tests', source: 'user' },
    { name: 'docs', description: 'Document and verify a public API', source: 'bundled', hidden: true },
    { name: 'plugin-guide', source: 'plugin', locked: true, feature: 'creativeMode', modelInvocable: false },
  ];
  let skillLists = 0;
  let firstRunRequests = 0;
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/evolve-ptc/first-run') {
      firstRunRequests++;
      return route.fulfill({ json: { ok: true, show: firstRunRequests === 1, version: manifest.version, concurrency: 4 } });
    }
    if (path === '/') return route.fulfill({ contentType: 'text/html; charset=utf-8',
      body: '<!doctype html><html lang="' + lang + '"><meta charset="utf-8"><style>' + css +
        '</style><body data-ds-dark-theme="' + (theme === 'dark') + '"><main><header><strong>' + header +
        '</strong><small>' + manifest.version + ' · ' + caption +
        '</small></header><div id="mount"></div></main></body></html>' });
    if (path === '/deep-ptc/skills/list') {
      skillLists++;
      return route.fulfill({ json: { ok: true, origin: 'project', skills } });
    }
    if (path === '/deep-ptc/skills/set') {
      const data = route.request().postDataJSON();
      Object.assign(skills.find(item => item.name === data.name), { hidden: data.hidden });
    }
    return route.fulfill({ json: { ok: true, sounds: [], version: manifest.version,
      integration: { mode: 'unified', features: { questionCards: true, taskSystem: true },
        published: { questions: 'ask_user', tasks: 'task', checklist: true, skills: true, workflow: true } },
      upstream: { version: '3.7.0', target: '3.7.0', provider: 'bundled', registered: true },
      registered: true, generation: 1, node: process.version, environment: { platform: 'win32', effective: 'powershell' } } });
  });
  await page.goto('https://preview.invalid/');
  for (const id of ['react', 'react-dom']) {
    await page.addScriptTag({ path: join(dirname(require.resolve(id)), 'umd', id + '.production.min.js') });
  }
  await page.evaluate(() => { window.__ModuleLoader__ = { load(module) { window.plugin = module; } }; });
  await page.addScriptTag({ path: resolve('lib/client.js') });
  await page.evaluate(({ defaults, lang }) => {
    const slots = new Map(), locales = new Map(), subscribers = new Set(), cleanup = [];
    const locale = { revision: 1, lang };
    let state = { status: 'ready', writable: true, revision: 1, value: {
      ...defaults, disabledShellTools: [], toolOverrides: [], toolPreferences: [], hostPlatform: 'win32',
      shellChoices: [{ family: 'powershell', id: 'pwsh', label: 'PowerShell 7' }],
      groupCliPaths: {}, groupRatings: [],
    } };
    const write = (data, writable = state.writable) => {
      state = { ...state, revision: state.revision + 1, value: { ...state.value, ...data }, writable };
      for (const fn of [...subscribers]) fn();
    };
    const form = {
      getSnapshot: () => state,
      subscribe(fn) { subscribers.add(fn); return () => subscribers.delete(fn); },
      async mutate(ops, revision) {
        if (revision !== state.revision || !state.writable) throw new Error('stale or read-only');
        write(Object.fromEntries(ops.map(op => [op.path[0], op.value])));
        return true;
      },
    };
    const ctx = {
      effect(fn) { const off = fn(); if (typeof off === 'function') cleanup.push(off); },
      get(key) { return this[key]; },
      inject(keys, fn) {
        if (keys.join() === 'uiConversation,remote,remote.commands') fn(this);
      },
      uiConversation: { events: { register() {} } },
      remote: { commands: { async execute(_, line) {
        window.preview.last = JSON.parse(line.slice(line.indexOf(' ') + 1));
        return { ok: true, value: { result: { kind: 'success' } } };
      } } },
      locale: { register(ns, value) { locales.set(ns, value); return () => locales.delete(ns); },
        bind: ns => key => locales.get(ns)?.[lang]?.[key] ?? key,
        subscribe: () => () => {}, getSnapshot: () => locale },
      slots: { inject: (_, fn) => fn(), register(spec, component) {
        if (spec.id === 'deep-ptc-waiting') slots.set(spec.id, { spec, component });
        slots.set(spec.name, component); return () => slots.delete(spec.name);
      } },
      configForms: { get: ns => ns === 'evolve-ptc-settings' ? form : undefined, whileServed: (_, fn) => fn() },
      logger: console,
    };
    window.plugin.factory(id => {
      if (id === 'react') return window.React;
      throw new Error('Unavailable optional service ' + id);
    }).apply(ctx);
    const root = window.ReactDOM.createRoot(document.querySelector('#mount'));
    root.render(window.React.createElement(slots.get('settings.section')));
    window.preview = { write, form, showCard(version) {
      const slot = slots.get('deep-ptc-waiting');
      const state = { v: 2, seq: 1, turn: 1, versions: [version] };
      this.last = null;
      window.ReactDOM.flushSync(() => root.render(window.React.createElement(slot.component, { key: version.id, ...slot.spec.inject(version.id),
        useProjection: key => key === 'deepPtcCards' ? state : undefined })));
    }, dispose() {
      root.unmount();
      for (const off of cleanup.reverse()) off();
      return subscribers.size;
    } };
  }, { defaults: DEFAULTS, lang });

  const notice = page.locator('#ev-first-run');
  await notice.waitFor();
  assert.equal(await notice.locator('article span').count(), 6);
  assert.equal(await notice.locator('article span').first().textContent(), lang === 'zh' ? '4 个子代理' : '4 agents');
  assert(await notice.evaluate(node => node.scrollWidth <= node.clientWidth && node.scrollTop === 0));
  await page.screenshot({ path: join(out, 'first-run-' + lang + '-' + width + '.png') });
  if (width === 360) await page.keyboard.press('Escape');
  else await notice.getByRole('button').click();
  await notice.waitFor({ state: 'detached' });
  assert.equal(firstRunRequests, 1);
  const tabs = page.getByRole('tab');
  const area = key => page.locator('[data-evolve-key="' + key + '"]');
  const pane = page.getByRole('tabpanel');
  const find = page.locator('.ev-lookup input');
  await find.waitFor();
  assert.equal(await tabs.count(), 5);
  await page.evaluate(() => document.fonts.ready);
  const names = ['basic', 'skills', 'cards', 'group', 'developer'];
  for (const [i, name] of names.entries()) {
    await tabs.nth(i).click();
    if (i === 4) {
      await area('published').waitFor();
      const tools = await area('published').innerText();
      assert.match(tools, /ask_user/);
      assert.match(tools, /evolve_task/);
    }
    if (i === 1) await page.locator('.dpt-skill-row').first().waitFor();
    assert.equal(await pane.count(), 1);
    assert.equal(await pane.getAttribute('id'), await tabs.nth(i).getAttribute('aria-controls'));
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(out, [lang, theme, width, name].join('-') + '.png'), fullPage: true });
    const overflow = await page.evaluate(() => [...document.querySelectorAll('main *')].filter(el => {
      const { left, right } = el.getBoundingClientRect();
      return left < -1 || right > innerWidth + 1;
    }).map(el => el.nodeName + '.' + el.className).slice(0, 6));
    assert.deepEqual(overflow, [], [lang, width, name, 'viewport overflow', ...overflow].join(' '));
  }
  await tabs.last().press('Home');
  await tabs.first().press('ArrowLeft');
  assert.equal(await tabs.last().getAttribute('aria-selected'), 'true');
  await find.fill('hardBlockAfter');
  await find.press('Enter');
  await area('hardBlockAfter').locator('input').waitFor();
  assert(await area('hardBlockAfter').evaluate(el => el.contains(document.activeElement)));
  await area('hardBlockAfter').locator('input').fill('4');
  await pane.locator('button[type=submit]').click();
  assert.equal(await page.evaluate(() => window.preview.form.getSnapshot().value.hardBlockAfter), 4);
  await tabs.nth(1).click();
  await page.locator('.dpt-skill-filter').fill('review');
  assert.equal(await page.locator('.dpt-skill-row').count(), 1);
  await page.locator('.dpt-skill-row [role=switch]').click();
  await page.locator('.dpt-skill-row [aria-checked=false]').waitFor();
  assert.equal(skills[1].hidden, true);
  await pane.getByText(lang === 'zh' ? '刷新列表' : 'Refresh list', { exact: true }).click();
  await page.locator('.dpt-skill-row [aria-checked=false]').waitFor();
  assert.equal(skillLists, 2);
  await tabs.nth(2).click();
  const cards = area('conversationCards').getByRole('switch');
  await cards.click();
  assert(await area('taskSystem').getByRole('switch').isDisabled());
  await cards.click();
  assert(await area('taskSystem').getByRole('switch').isEnabled());
  for (const [tab, key, field, initial, current] of [
    [0, 'environment', '#deep-ptc-environment', 'powershell', 'auto'],
    [3, 'groupCliPaths', '#dpt-group-path-codex', 'draft', 'remote'],
  ]) {
    await tabs.nth(tab).click();
    if (!tab) await page.selectOption(field, initial);
    else await page.fill(field, initial);
    await page.evaluate(() => window.preview.write({ groupCliPaths: { codex: 'remote' } }));
    const alert = area(key).getByRole('alert');
    await alert.waitFor();
    assert(await area(key).locator('button[type=submit]').isDisabled());
    assert.equal(await page.inputValue(field), initial);
    await alert.getByRole('button').click();
    assert.equal(await page.inputValue(field), current);
  }
  // A conflict reload must preserve every provider in the current directory.
  const openCode = page.locator('#dpt-group-path-opencode');
  await openCode.fill('C:/Apps/OpenCode');
  await area('groupCliPaths').locator('button[type=submit]').click();
  const paths = await page.evaluate(() => window.preview.form.getSnapshot().value.groupCliPaths);
  assert.equal(paths.opencode, 'C:/Apps/OpenCode');
  assert.equal(paths.codex, 'remote');
  await openCode.fill('draft');
  await page.evaluate(() => window.preview.write({}));
  await area('groupCliPaths').getByRole('alert').getByRole('button').click();
  assert.equal(await openCode.inputValue(), 'C:/Apps/OpenCode');
  const ratings = area('groupRatings');
  const score = ratings.locator('fieldset select').first();
  await score.selectOption('5');
  await page.evaluate(() => window.preview.write({ groupRatings: [{ member: 'dsh', score: 3, skills: [] }] }));
  await ratings.getByRole('alert').waitFor();
  assert.equal(await score.inputValue(), '5');
  assert(await score.isDisabled());
  await ratings.getByRole('button', { name: lang === 'zh' ? '放弃草稿并重新载入' : 'Discard draft and reload' }).click();
  assert.equal(await score.inputValue(), '3');
  await page.evaluate(() => window.preview.write({}, false));
  await tabs.nth(1).click();
  assert(await page.locator('.dpt-skill-row [role=switch]').isDisabled());
  await page.evaluate(() => window.preview.write({ conversationCards: true, taskSystem: true }, true));
  await exerciseTaskCards(page, lang, width, theme);
  assert.equal(await page.evaluate(() => window.preview.dispose()), 0);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('Verified 5 settings pages, keyboard, focus, editing, skill refresh, hierarchy, conflicts, read-only and cleanup', lang, width, theme);
}
try {
  for (const lang of ['zh', 'en']) {
    await exercise(lang, 1024, 'light');
    await exercise(lang, 360, 'dark');
  }
} finally {
  await browser.close();
}
