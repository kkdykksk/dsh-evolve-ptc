// Offline exercise with the DSH RC session store, scripted user and model, no provider.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync, spawnSync } from 'node:child_process';
const [pkgArg, hostArg, outArg, stage] = process.argv.slice(2);
assert(pkgArg && hostArg && outArg, 'Supply plugin root, DSH host root and a fresh result directory');
const root = resolve(pkgArg), out = resolve(outArg), host = resolve(hostArg);
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const save = (name, value) => writeFileSync(join(out, name), JSON.stringify(value, null, 2));
const names = ['valid', 'missing', 'noEvidence', 'failed', 'failThenPass', 'passThenFail', 'retired', 'preview'];
const ids = Array.from({ length: 48 }, (_, i) => 'INV-' + (1001 + i));
if (!stage) {
  mkdirSync(out);
  for (const phase of ['prepare', 'resume']) {
    execFileSync(process.execPath, [fileURLToPath(import.meta.url), root, host, out, phase], {
      cwd: out, stdio: 'inherit', env: { ...process.env, DSH_HOME: join(out, 'home'), EVOLVE_ROOT: join(out, 'evolve') },
    });
  }
  const a = json(join(out, 'prepare.json')), b = json(join(out, 'resume.json'));
  const times = [...a.times, ...b.times].sort((x,y) => x-y);
  const quantile = p => +times[Math.ceil(times.length*p)-1].toFixed(3);
  const result = { plugin: json(join(root, 'package.json')).version, node: process.version,
    sessions: ids.length, batch: 6, taskCalls: times.length, p50ms: quantile(.5), p95ms: quantile(.95),
    outcomes: Object.fromEntries(names.map(name => {
      const rows = b.rows.filter(row => row.name === name);
      return [name, { firstClosed: rows.filter(row => row.accepted).length, total: rows.length }];
    })), falseClosures: b.rows.filter(row => !['valid','preview'].includes(row.name) && row.accepted).length,
    unexpectedRejections: b.rows.filter(row => ['valid','preview'].includes(row.name) && !row.accepted).length,
    finalDone: b.rows.filter(row => row.done).length };
  save('summary.json', result);
  console.log(result);
  process.exit(0);
}
const require = createRequire(join(host, 'package.json'));
const { Context } = require('@deepseek-ai/cordis');
const { SessionDataService, ArraySessionData } = require('@deepseek-ai/dsh-session-data');
const { SessionProjectionRegistry } = require('@deepseek-ai/dsh-session-projection');
const { buildSessionHeader } = require('@deepseek-ai/dsh-session');
const { Session, appendPluginRecord } = require('@deepseek-ai/dsh-session-store');
const load = file => import(pathToFileURL(join(root, 'deep/lib', file + '.mjs')));
const { install: installTasks } = await load('tasks/task-context');
const { taskToolDefinition, taskRuntime } = await load('tasks/task-tool');
const { currentVersion, taskStatus } = await load('tasks/task-state');
const { install: installLedger } = await load('interaction/ledger');
const { latestOf } = await load('interaction/ledger-state');
const { createControl } = await load('tasks/execution-control');
const ctx = new Context();
await ctx.plugin(SessionDataService).await();
await ctx.plugin(SessionProjectionRegistry).await();
const commands = new Map();
const adapter = { sessionProjections:ctx.sessionProjections, logger:ctx.logger, get:key=>ctx.get(key),
  on:(...args)=>ctx.on(...args), effect:(...args)=>ctx.effect(...args),
  commands:{register(def){commands.set(def.name,def.handler)}} };
const store = await installLedger(adapter, async()=>appendPluginRecord);
await installTasks(adapter, async()=>appendPluginRecord);
const control = createControl({ kick: () => false });
const tool = taskToolDefinition(), times = [], rows = [];
const item = (section,text) => ({ section,text,inferred:true });

// Build and fix one real ticket. Replay the same immutable evidence across independent review sessions.
function develop() {
  const old = 'export const total = rows => rows.reduce((sum, r) => sum + r.cents, 0);';
  const tests = `import assert from 'node:assert/strict';
import test from 'node:test';
import {total} from './total.mjs';
const row = (id,cents) => Object.freeze({id,cents});
test('empty',()=>assert.equal(total([]),0));
test('duplicate, refund, zero and frozen input',()=>assert.equal(total(Object.freeze([row('a',100),row('a',100),row('b',-25),row('c',0)])),75));
test('conflict including zero',()=>assert.throws(()=>total([row('x',0),row('x',1)]),/conflict/));
test('invalid cents',()=>{for(const cents of ['3',NaN,3.5,Infinity])assert.throws(()=>total([row('x',cents)]),/integer/)});
test('100000 records',()=>assert.equal(total(Array.from({length:100000},(_,i)=>row(i%50000,1))),50000));
test('overflow',()=>assert.throws(()=>total([row('x',Number.MAX_SAFE_INTEGER),row('y',1)]),/overflow/));`;
  const fixed = `export function total(rows) {
  const seen = new Map();
  let sum = 0;
  for (const {id, cents} of rows) {
    if (!Number.isSafeInteger(cents)) throw new TypeError('integer cents required');
    if (seen.has(id)) {
      if (seen.get(id) !== cents) throw new Error('conflict for ' + id);
      continue;
    }
    seen.set(id, cents);
    sum += cents;
    if (!Number.isSafeInteger(sum)) throw new RangeError('overflow');
  }
  return sum;
}`;
  function run(mode,code) {
    writeFileSync('total.mjs',code);
    const result=spawnSync(process.execPath,['--test','--test-reporter=tap','total.test.mjs'],{encoding:'utf8'});
    writeFileSync(mode+'.tap',result.stdout + result.stderr);
    assert.equal(result.status,mode==='red'?1:0);
    assert.match(result.stdout,mode==='red'?/# fail 5\b/:/# pass 6\b/);
  }
  writeFileSync('total.before.mjs',old);
  writeFileSync('total.test.mjs',tests);
  run('red',old);
  run('green',fixed);
  assert.equal(readFileSync('total.test.mjs','utf8'),tests);
  writeFileSync('handoff.md','# 流水汇总交接\n\n同 ID 同金额只计一次，冲突、非安全整数和溢出均报错。负数表示退款。接口 total(rows) 不变，输入只读。按不同事件数占用内存。运行 node --test total.test.mjs 复测，红绿记录见 red.tap 与 green.tap。');
}

async function replay(id, index) {
  const name = names[index % names.length], fresh = stage === 'prepare';
  const data = fresh ? { header:buildSessionHeader(id,{agentPreset:'evolve-ptc',cwd:out}), events:[], inheritedEventCount:0 }
    : json(join(out,id+'.json'));
  const writable = new ArraySessionData(data,ctx.sessionData);
  const session = Session.fromData(writable,{mode:fresh?'create':'restore'});
  const agent = {id,session,steer(){}};
  const state = () => taskRuntime.api.read(session);
  let seq = 0;
  async function call(action, args={}) {
    const t=performance.now();
    try { return await tool.execute({action,...args},{agent,rootCallId:id+'-'+stage+'-'+ ++seq}); }
    finally { times.push(performance.now()-t); }
  }
  async function answer({card},answers) {
    const rev = latestOf(store.read(session),card).rev;
    const rawInput=JSON.stringify({action:'answer',sessionId:id,id:card,rev,via:'dock',answers});
    const result=await commands.get('deep-ptc-card-act')({agent,rawInput});
    assert.equal(result.kind,'success',result.text);
  }
  const proof = id+' green.tap / 6 passed / 100000 rows';
  if (fresh) {
    const items=[item('goal',id+' 修复流水重复入账'),item('constraint','保留接口和输入，禁止新增依赖'),
      item('step','修改汇总逻辑'),item('step','验证补丁'),item('deliverable','交接说明'),
      item('acceptance','重复流水只计一次，正确处理退款和零金额')];
    await call('file',{items});
    const draft=await call('propose');
    await assert.rejects(call('complete'),/Confirm/);
    await answer(draft,{decision:'revise',notes:{S1:'先写失败样例'}});
    await call('file',{items:[{...item('step','先复现重复入账，再修复汇总逻辑'),id:'S1'}]});
    await answer(await call('propose'),{decision:'confirm'});
    assert(currentVersion(state()).items.find(r=>r.id==='S1').text.includes('先复现'));
    const change=await call('adjust',{rows:[
      {op:'add',section:'acceptance',text:'冲突拒绝，十万条流水回归通过'},
      {op:'remove',id:'D1'}, {op:'add',section:'deliverable',text:'自动测试'}]});
    await answer(change,{decision:'apply',skip:['r2']});
    assert.deepEqual((await call('complete')).checklist.map(x=>x.id),['G1','A1','A2']);
    if(!developed) { develop(); developed = true; }
    assert.match(readFileSync('green.tap','utf8'),/# pass 6\b/);
    await call('progress',{done:[{id:'G1',evidence:proof}]});
    await call('pause',{reason:'等待第二位评审复核'});
    assert(state().hold);
    save(id+'.json',{header:session.header,events:writable.snapshotEvents(),inheritedEventCount:0});
    return;
  }
  assert.equal(session.id,id);
  assert(state().hold);
  assert.equal(state().progress.G1.evidence,proof);
  const items=currentVersion(state()).items;
  assert(items.some(row=>row.id==='G1' && row.text.startsWith(id)));
  assert.deepEqual(items.filter(r=>r.section==='deliverable').map(r=>r.id),['D1','D2']);
  const resume=rev=>control({agent,rawInput:JSON.stringify({op:'resume',sessionId:id,rev,via:'panel'})});
  assert.match((await resume(state().rev-1)).text,/stale/);
  assert(state().hold);
  assert.equal((await resume(state().rev)).kind,'success');
  assert(!state().hold);
  const valid=(await call('complete')).checklist.map(row=>({id:row.id,pass:true,evidence:proof}));
  const fail={id:'A1',pass:false,evidence:'Reviewer B reports regression'};
  const cases={valid,missing:valid.slice(0,2),noEvidence:valid.map(v=>v.id==='A2'?{...v,evidence:''}:v),
    failed:[valid[0],fail,valid[2]],failThenPass:[fail,...valid],passThenFail:[...valid,fail],
    retired:[...valid,{...fail,id:'A99'}],preview:[...valid,{...fail,id:'S1'}]};
  let error='';
  const verdicts=cases[name];
  const before=state().rev;
  try { await call('complete',{verdicts}); } catch(e) {error=e.message;}
  const accepted=taskStatus(state())==='done';
  if(!accepted){
    assert.equal(state().rev,before);
    assert.equal((await call('complete',{verdicts:valid})).status,'done');
  }
  await assert.rejects(call('complete',{verdicts:valid}));
  rows.push({id,name,accepted,error,done:taskStatus(state())==='done'});
}
let developed = false;
for(let i=0;i<ids.length;i+=6)await Promise.all(ids.slice(i,i+6).map((id,n)=>replay(id,i+n)));
save(stage+'.json',{times,rows});
console.log(stage,'sessions',ids.length,'calls',times.length);
