'use strict';
// Deterministic economy acceptance: real combat, reward model, account
// transaction, and station actions; the account/sector source is in-memory.
const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const C=require('../data/meta-config.js'),M=require('../meta-model.js'),D=require('../data/dungeon-progress.js');
const R=require('../data/relics.js'),G=require('../dungeon-relay-pilot-core.js');
const now=Date.UTC(2026,11,6,8);
const relic=R.entries[0].id;
const cap=C.limits.maxCurrency;
const asJson=value=>JSON.parse(JSON.stringify(value));

function battle(depth,gear=null,response=.30,active=true){
 const s=G.create(gear,depth),due={};
 for(let frame=0;frame<Math.ceil(G.spec(depth).maxMs/1000/G.tick)+1;frame++){
  if(['lost','won'].includes(s.phase))return {
   hp:s.hp,terminal:{phase:s.phase,stage:'blind-relay',depth,timeMs:Math.round(s.time*1000),
    foesDown:s.foesDown,bossDown:s.killAt!==null}
  };
  if(active)for(const [key,hint] of Object.entries(G.prompts(s)))if(hint&&due[key]===undefined)due[key]=s.time+response;
  const key=['guard','break'].find(k=>due[k]!==undefined&&s.time>=due[k]);
  if(key)delete due[key];
  G.step(s,key);
 }
 throw Error('expected a terminal combat state');
}

function account(seed={}){
 let meta=M.sanitizeMeta(seed,now),revision=0,cleared=seed.offline?.cleared||0;
 const store={
  read:()=>({meta,revision,cleared}),
  transactMeta:(id,reason,work)=>{
   const result=M.transaction(meta,id,reason,work,now);
   if(result.ok){meta=result.state;revision++;}
   return result;
  },
 };
 const window={MetaConfig:C,MetaModel:M,RelicCatalog:R,EndlessOperations:store,addEventListener(){}};
 const document={getElementById:()=>null,body:{dataset:{gameMode:'endless'}},addEventListener(){},dispatchEvent(){}};
 class Clock extends Date{static now(){return now;}}
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../meta-runtime.js'),'utf8'),{
  window,document,Date:Clock,localStorage:{getItem:()=>null},Event:class {},
  currentUser:{uid:'relay-economy-fixture',isCloud:false},
 });
 const runtime=window.MetaRuntime;
 const preserve=result=>asJson(result);
 return {
  state:()=>asJson(meta),prepare:()=>runtime.prepare(),action:(name,args)=>preserve(runtime.action(name,args)),
  quote:id=>preserve(runtime.relicQuote(id)),
  wave:(wave,sector,boss)=>{cleared=sector;return preserve(runtime.wave(wave,boss));},
  settle:(id,run)=>store.transactMeta(id,'dungeon-first-clear',draft=>{
   const result=D.settle(draft,run.terminal,cap);
   return result.unchanged?{ok:false,recorded:true}:result;
  }),
  reload:()=>{meta=M.sanitizeMeta(asJson(meta),now);},
 };
}

function unrelated(s){
 return asJson({
  kredi:s.currencies.kredi,kristal:s.currencies.kristal,archive:s.archive,
  offline:s.offline,progress:s.progress,season:s.season,passStock:s.passStock,
  passSkins:s.passSkins,permanentRelics:s.permanentRelics,
 });
}

test('station progression funds two upgrades but no extra sector, currency, season or equipment',()=>{
 const p=account();
 p.prepare();
 assert.equal(p.action('relicUnlock',{id:relic}).ok,false,'dungeon rewards cannot bypass the first-sector gate');
 const early=battle(1);
 assert.equal(early.terminal.phase,'won');
 const beforeEarly=p.state();
 assert.equal(p.settle('relay-first',early).result.reward,22);
 assert.deepEqual(unrelated(p.state()),unrelated(beforeEarly));
 assert.equal(p.action('relicUnlock',{id:relic}).ok,false);

 // Call the real runtime's existing wave reward path with the sector newly
 // unlocked by its external Endless Operations source, not by Relay settlement.
 const beforeWave=p.state();
 assert.equal(p.wave(10,1,true).ok,true);
 const afterWave=p.state();
 assert.equal(afterWave.offline.cleared,1);
 assert.equal(afterWave.progress.waves,beforeWave.progress.waves+1);
 assert.equal(afterWave.progress.bosses,beforeWave.progress.bosses+1);
 assert.equal(BigInt(afterWave.currencies.kredi)-BigInt(beforeWave.currencies.kredi),BigInt(C.waveRewards.kredi));
 assert.equal(p.action('relicUnlock',{id:relic}).ok,true);
 assert.equal(p.action('relicEquip',{id:relic}).ok,true);

 let q=p.quote(relic),parts=p.state().currencies.parca;
 assert.equal(q.cost,18);
 assert.equal(p.action('relicUpgrade',{id:relic,quote:q}).ok,true);
 assert.equal(p.state().currencies.parca,parts-18);
 assert.equal(p.action('relicUpgrade',{id:relic,quote:q}).ok,false,'stale quote cannot spend twice');

 const lost=battle(2,null,.30,false), beforeLoss=p.state();
 assert.equal(lost.terminal.phase,'lost');
 assert.equal(p.settle('relay-depth-loss',lost).ok,false);
 assert.deepEqual(p.state(),beforeLoss);
 const buried=battle(2,{aura:'bossImpact',relic:Math.ceil(p.quote(relic).level/2)});
 assert.equal(buried.terminal.phase,'won');
 const beforeDepth=p.state();
 assert.equal(p.settle('relay-depth-win',buried).result.reward,34);
 assert.deepEqual(unrelated(p.state()),unrelated(beforeDepth));
 assert.equal(p.state().dungeonProgress.through,2);
 q=p.quote(relic);parts=p.state().currencies.parca;
 assert.equal(q.cost,36);
 assert.equal(p.action('relicUpgrade',{id:relic,quote:q}).ok,true);
 assert.equal(p.state().currencies.parca,parts-36);
 assert.equal(p.quote(relic).level,3);
 assert.equal(p.quote(relic).canUpgrade,false);
 assert.deepEqual(p.state().ledger.filter(e=>e.reason==='dungeon-first-clear').map(e=>e.delta),
  [{kredi:'0',kristal:0,parca:22},{kredi:'0',kristal:0,parca:34}]);
});

test('wallet threshold is exact: no partial reward or unlock; spending opens one real retry',()=>{
 const run=battle(1);
 let p=account({currencies:{parca:cap-21},offline:{cleared:1}});
 const full=p.state();
 const refused=p.settle('blocked-win',run);
 assert.deepEqual(refused,{ok:false,reason:'wallet-full'});
 assert.deepEqual(p.state(),full);
 assert.equal(D.quote(p.state(),2).unlocked,false);
 assert.equal(p.action('relicUnlock',{id:relic}).ok,true);
 assert.equal(p.action('relicUpgrade',{id:relic,quote:p.quote(relic)}).ok,true);
 assert.equal(p.settle('retry-after-spend',run).result.reward,22);
 assert.equal(p.state().currencies.parca,cap-17);
 assert.equal(D.quote(p.state(),2).unlocked,true);
 const same=p.state();
 assert.equal(p.settle('identical-replay-different-receipt',run).recorded,true);
 assert.deepEqual(p.state(),same,'different receipt IDs must not reset the payment latch');

 p=account({currencies:{parca:cap-22}});
 assert.equal(p.settle('exactly-at-cap',run).ok,true);
 assert.equal(p.state().currencies.parca,cap);
});

test('veteran and archived tier 3: a faster best can commit once without repaying or touching archived data',()=>{
 const depth3={bestMs:72000,paid:true};
 const p=account({currencies:{parca:137,kristal:311,kredi:'7000000000000'},
  offline:{cleared:62,pending:75},progress:{waves:620,bosses:124},
  dungeonProgress:{version:1,through:3,cleared:{
   1:{bestMs:38000,paid:true},2:{bestMs:83000,paid:true},3:depth3,
  }},
  permanentRelics:{version:1,owned:{[relic]:5},active:relic},
 });
 const before=p.state(), run=battle(2,{weapon:2,aura:'bossImpact',relic:3},.28);
 assert.equal(run.terminal.phase,'won');assert.ok(run.terminal.timeMs<83000);
 assert.equal(D.quote(before,3),null);
 assert.equal(p.settle('veteran-faster',run).result.reward,0);
 const after=p.state();
 assert.equal(after.currencies.parca,137);
 assert.equal(after.dungeonProgress.cleared[2].bestMs,run.terminal.timeMs);
 assert.deepEqual(after.dungeonProgress.cleared[3],depth3);
 assert.equal(after.dungeonProgress.through,3);
 assert.deepEqual(unrelated(after),unrelated(before));
 assert.equal(after.ledger.at(-1).delta.parca,0);
 p.reload();
 assert.deepEqual(p.state(),after);
 assert.equal(p.settle('veteran-equal',run).recorded,true);
 assert.deepEqual(p.state(),after);
});

test('56 first-clear parts remain bounded compared with the existing full-hour AFK curve',()=>{
 const start=cleared=>M.sanitizeMeta({offline:{activeAt:now,cleared}},now);
 const absence=2*C.offline.hourMs, early=start(1),late=start(62);
 assert.equal(M.accrueOffline(early,now+absence,1).pending,2);
 assert.equal(M.accrueOffline(late,now+absence,62).pending,60);
 assert.equal(M.claimOffline(late).reward,60);
 assert.equal(M.claimOffline(late).ok,false);
 const f=account({offline:{activeAt:now,cleared:62,pending:6}});
 assert.equal(f.settle('late-first',battle(1)).result.reward,22);
 assert.equal(f.settle('late-buried',battle(2)).result.reward,34);
 assert.equal(f.state().offline.pending,6);
 assert.equal(f.state().offline.cleared,62);
 for(let i=0;i<16;i++){
  const run=battle(1+i%2,i%3?null:{weapon:2,aura:'impactGuard',relic:3},.14+i*.014);
  const replay=f.settle('late-replay-'+i,run);
  assert.ok(replay.ok?replay.result.reward===0:replay.recorded===true);
 }
 assert.equal(f.state().currencies.parca,56);
 assert.equal(D.quote(f.state(),3),null);
});
