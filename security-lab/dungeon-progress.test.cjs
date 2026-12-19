'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),D=require('../data/dungeon-progress.js');
const core=require('../dungeon-relay-pilot-core.js');
const m=n=>({currencies:{parca:n}}), proof=(depth=1,timeMs=52000,phase='won')=>({
 phase,stage:'blind-relay',depth,timeMs,foesDown:core.spec(depth)?.count,bossDown:true,
});
test('First clears unlock in order, award exact materials and require actual wins',()=>{
 const s=m(0);a.equal(D.quote(s,2).unlocked,false);
 a.equal(D.settle(s,proof(2),1000).ok,false);
 a.equal(D.settle(s,proof(1,32000,'lost'),1000).ok,false);a.deepEqual(s,m(0));
 for(const [depth,parts] of [[1,22],[2,34]]){
  const r=D.settle(s,proof(depth),1000);a.deepEqual(r,{ok:true,reward:parts,next:depth===1?2:null});}
 a.equal(s.currencies.parca,56);a.equal(s.dungeonProgress.through,2);
});
test('Replay never pays again; faster personal best survives reload',()=>{
 let s=m(2);a.equal(D.settle(s,proof(),100).reward,22);
 s=JSON.parse(JSON.stringify(s));a.equal(D.settle(s,proof(),100).unchanged,true);
 a.equal(D.settle(s,proof(1,49000),100).reward,0);
 a.equal(D.quote(s,1).bestMs,49000);a.equal(s.currencies.parca,24);
});
test('A full wallet, unsafe result or future schema leaves documents untouched',()=>{
 const s=m(90);
 for(const [p,cap] of [[proof(),100],[proof(1,-1),200],[proof(4),200],[proof(),-1],[{...proof(),stage:'other'},200]]){
  a.equal(D.settle(s,p,cap).ok,false);a.deepEqual(s,m(90));}
 const future={...m(0),dungeonProgress:{version:2,raw:true}};
 a.equal(D.settle(future,proof(),100).ok,false);a.deepEqual(future.dungeonProgress,{version:2,raw:true});
});
test('Malformed later data cannot unlock ahead of a missing lower completion',()=>{
 const s={...m(20),dungeonProgress:{version:1,cleared:{2:{paid:true,bestMs:1000}}}};
 a.equal(D.quote(s,2).unlocked,false);a.equal(D.quote(s,1).partsAvailable,22);
});
test('Real account transaction keeps legacy fields, records one ledger delta, and rejects future saves',()=>{
 const M=require('../meta-model.js');
 const before=M.sanitizeMeta({currencies:{parca:7},notice:{dismissedDay:6}},0);
 a.equal(Object.hasOwn(before,'dungeonProgress'),false);
 const id='dungeon:blind-relay:1:preview';
 const write=M.transaction(before,id,'dungeon-first-clear',m=>D.settle(m,proof(),100),0);
 a.equal(write.ok,true);
 a.equal(write.state.currencies.parca,29);
 a.equal(write.state.ledger.at(-1).delta.parca,22);
 a.equal(write.state.notice.dismissedDay,6);
 a.deepEqual(M.sanitizeMeta(JSON.parse(JSON.stringify(write.state)),0),write.state);
 a.equal(M.transaction(write.state,id,'dungeon-first-clear',m=>D.settle(m,proof(),100),0).ok,false);
 let touched=false;
 const future={...before,dungeonProgress:{version:2,unreadable:[22]}};
 a.equal(M.transaction(future,'future','dungeon-first-clear',()=>{touched=true;return {ok:true};},0).ok,false);
 a.equal(touched,false);a.deepEqual(future.dungeonProgress,{version:2,unreadable:[22]});
});

test('Reward eligibility uses one shared combat contract and never advertises the unbuilt third depth',()=>{
 const s=m(0);
 for(const invalid of [
  {...proof(),timeMs:1},{...proof(),timeMs:core.spec(1).minMs-1},
  {...proof(),timeMs:core.spec(1).maxMs},{...proof(),foesDown:core.spec(1).count-1},
  {...proof(),depth:undefined},{...proof(),bossDown:false},{...proof(),bossDown:'true'}, {...proof(),stage:'practice'},
 ]){a.equal(D.settle(s,invalid,1000).ok,false);a.deepEqual(s,m(0));}
 a.equal(D.settle(s,proof(1,core.spec(1).minMs),1000).next,2);
 a.equal(D.settle(s,proof(2,core.spec(2).maxMs-1),1000).next,null);
 a.equal(core.spec(3),null);a.equal(D.quote(s,3),null);
 const saved=JSON.stringify(s);
 a.equal(D.settle(s,{...proof(3),foesDown:15},1000).ok,false);
 a.equal(JSON.stringify(s),saved);
});

test('Existing v1 paid records and older bests stay intact across sanitization',()=>{
 const M=require('../meta-model.js');
 const progress={version:1,through:3,cleared:{
  1:{bestMs:35000,paid:true},2:{bestMs:55000,paid:true},3:{bestMs:67000,paid:true}
 }};
 const s=M.sanitizeMeta({...m(108),dungeonProgress:progress},0);
 a.deepEqual(s.dungeonProgress,progress);
 a.equal(D.quote(s,1).bestMs,35000);
 a.equal(D.quote(s,2).partsAvailable,0);
 a.equal(D.quote(s,3),null);
 a.equal(D.settle(s,proof(2,51000),1000).reward,0);
 a.deepEqual(s.dungeonProgress.cleared[3],progress.cleared[3]);
 a.equal(s.currencies.parca,108);
});

test('Repeat wins across different depths and gear profiles add zero after the budgeted first clears',()=>{
 const profiles=[null,{weapon:2,aura:'bossImpact',relic:3},{weapon:2,aura:'impactGuard',relic:3}];
 function play(depth,gear,delay){
  const state=core.create(gear,depth);let due={};
  while(!['won','lost'].includes(state.phase)){
   const cues=core.prompts(state);
   for(const key of ['guard','break'])if(cues[key]&&due[key]===undefined)due[key]=state.time+delay;
   const input=['guard','break'].find(k=>due[k]!==undefined&&state.time>=due[k]);
   if(input)delete due[input];
   core.step(state,input);
  }
  return {s:state,terminal:{
   phase:state.phase,stage:'blind-relay',depth,timeMs:Math.round(state.time*1000),
   foesDown:state.foesDown,bossDown:state.killAt!==null,
  }};
 }
 const s=m(0);
 const baseline=[play(1,null,.30),play(2,null,.30)];
 a.ok(baseline.every(x=>x.s.phase==='won'&&x.s.hp>0));
 a.ok(baseline[1].s.hp<baseline[0].s.hp,'deeper variant exerts more pressure');
 a.ok(core.spec(2).count>core.spec(1).count);
 a.equal(D.settle(s,baseline[0].terminal,56).reward,22);
 a.equal(D.settle(s,baseline[1].terminal,56).reward,34);
 for(const depth of [1,2])for(const gear of profiles)for(const delay of [.14,.28,.40]){
  const attempt=play(depth,gear,delay);
  a.equal(attempt.s.phase,'won',JSON.stringify({depth,gear,delay,hp:attempt.s.hp,phase:attempt.s.phase}));
  a.equal(D.settle(s,attempt.terminal,56).reward,0);
 }
 a.equal(s.currencies.parca,56);a.equal(s.dungeonProgress.through,2);
});

test('First two payouts fit actual Relay Tine upgrade curve without funding a max-out',()=>{
 const R=require('../data/relics.js'),M=require('../meta-model.js');
 const first=R.entries[0],cap=1000;
 const s=M.sanitizeMeta({offline:{cleared:1},currencies:{parca:0}},0);
 a.equal(R.unlock(s,first.id).ok,true);
 const gearBefore=JSON.stringify(s.archive);
 a.equal(D.settle(s,proof(),cap).reward,22);
 let up=R.quote(s,first.id);a.equal(up.cost,18);
 a.equal(R.upgrade(s,first.id,up).ok,true);
 a.equal(s.currencies.parca,4);
 a.equal(D.settle(s,proof(2),cap).reward,34);
 up=R.quote(s,first.id);a.equal(up.cost,36);
 a.equal(R.upgrade(s,first.id,up).ok,true);
 a.equal(s.currencies.parca,2);
 a.equal(R.quote(s,first.id).canUpgrade,false);
 a.equal(R.quote(s,first.id).level,3);
 a.equal(JSON.stringify(s.archive),gearBefore);
});
