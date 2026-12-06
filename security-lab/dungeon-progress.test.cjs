'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),D=require('../data/dungeon-progress.js');
const m=n=>({currencies:{parca:n}}), proof=(depth=1,timeMs=35000,phase='won')=>({phase,stage:'blind-relay',depth,timeMs});
test('First clears unlock in order, award exact materials and require actual wins',()=>{
 const s=m(0);a.equal(D.quote(s,2).unlocked,false);
 a.equal(D.settle(s,proof(2),1000).ok,false);
 a.equal(D.settle(s,proof(1,32000,'lost'),1000).ok,false);a.deepEqual(s,m(0));
 for(const [depth,parts] of [[1,22],[2,34],[3,48]]){
  const r=D.settle(s,proof(depth),1000);a.deepEqual(r,{ok:true,reward:parts,next:depth<3?depth+1:null});}
 a.equal(s.currencies.parca,104);a.equal(s.dungeonProgress.through,3);
});
test('Replay never pays again; faster personal best survives reload',()=>{
 let s=m(2);a.equal(D.settle(s,proof(),100).reward,22);
 s=JSON.parse(JSON.stringify(s));a.equal(D.settle(s,proof(),100).unchanged,true);
 a.equal(D.settle(s,proof(1,29000),100).reward,0);
 a.equal(D.quote(s,1).bestMs,29000);a.equal(s.currencies.parca,24);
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
