'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../data/relics.js');
const M=require('../meta-model.js');
const now=Date.UTC(2026,11,6,8);
const setup=()=>M.sanitizeMeta({archive:{equipment:{weapon_0:{level:3,copies:6,seen:true}},equippedWeapon:'weapon_0'},offline:{cleared:4},currencies:{parca:180}},now);
function process(s,name,fn){
 const r=M.transaction(s,name,'relic',fn,now);
 assert.equal(r.ok,true,JSON.stringify(r));
 return r.state;
}
test('adding permanent collection is backward-compatible and does not replace equipment or its stock',()=>{
 const s=setup();assert.deepEqual(s.permanentRelics,{version:1,owned:{},active:null});
 assert.deepEqual(s.archive.equipment.weapon_0.stock,{1:6,3:1});
 assert.equal(s.archive.equippedWeapon,'weapon_0');
 assert.equal(s.currencies.parca,180);
});
test('acquisition consumes no currency and requires the actual completed sector',()=>{
 let s=setup();s.offline.cleared=0;s.progress.bosses=100;
 assert.equal(M.transaction(s,'blocked','relic',d=>R.unlock(d,'rele-disi'),now).ok,false);
 s.offline.cleared=1;const before=s.currencies;
 assert.equal(R.quote(s,'yirtik-diyafram').canUnlock,false);
 s=process(s,'pair',d=>R.unlock(d,'rele-disi'));
 assert.deepEqual(s.currencies,before);
 assert.equal(s.permanentRelics.active,null);
 assert.equal(M.transaction(s,'repeat','relic',d=>R.unlock(d,'rele-disi'),now).ok,false);
});
test('upgrade is one atomic part debit, rejects stale costs and levels, and reopens like-for-like',()=>{
 let s=process(setup(),'discover',d=>R.unlock(d,'rele-disi'));
 s=process(s,'upgrade',d=>R.upgrade(d,'rele-disi',{level:1,cost:18}));
 assert.equal(s.currencies.parca,162);
 assert.equal(s.permanentRelics.owned['rele-disi'],2);
 assert.deepEqual(M.sanitizeMeta(JSON.parse(JSON.stringify(s)),now).permanentRelics,s.permanentRelics);
 assert.equal(M.transaction(s,'new-id','relic',d=>R.upgrade(d,'rele-disi',{level:1,cost:18}),now).ok,false);
 assert.equal(M.transaction(s,'wrong','relic',d=>R.upgrade(d,'rele-disi',{level:2,cost:1}),now).ok,false);
 s.currencies.parca=0;
 assert.equal(M.transaction(s,'no-parts','relic',d=>R.upgrade(d,'rele-disi',{level:2,cost:36}),now).ok,false);
 s.permanentRelics.owned['rele-disi']=R.maxLevel;s.currencies.parca=1000;
 assert.equal(M.transaction(s,'already-max','relic',d=>R.upgrade(d,'rele-disi',{level:5,cost:0}),now).ok,false);
});
test('four distinct effects with nonstacking single slot and capped values',()=>{
 let s=setup();
 for(const x of R.entries)s=process(s,'discover:'+x.id,d=>R.unlock(d,x.id));
 for(const x of R.entries){
  s=process(s,'equip:'+x.id,d=>R.equip(d,x.id));
  for(const other of R.entries)assert.equal(R.bonus(s,other.effect),other===x?R.quote(s,x.id).value:0);
  assert.ok(R.bonus(s,x.effect)<=.30);
 }
 s=process(s,'unequip',d=>R.equip(d,null));
 assert.equal(R.bonus(s,'companion'),0);
});
test('echo selects at most one ordinary living near neighbor and not its origin',()=>{
 const source={x:0,y:0,hp:40};
 const dead={x:1,y:1,hp:0},far={x:120,y:0,hp:2},boss={x:4,y:6,type:'boss',hp:19},hit={x:34,y:9,hp:9};
 assert.equal(R.echoTarget([dead,source,far,boss,hit],source),hit);
 assert.equal(R.echoTarget([dead,source,far,boss],source),null);
});
test('future collection schemas and invalid draft changes are rejected and temporary effects are never migrated',()=>{
 const s=setup();s.permanentRelics={version:2,owned:{'future':1},active:'future'};
 assert.equal(M.transaction(s,'try','relic',()=>({ok:true}),now).ok,false);
 assert.deepEqual(R.sanitize({version:1,owned:{siper:5,mercek:1},active:'siper'}),R.sanitize(null));
 const r=M.transaction(setup(),'invalid','relic',d=>{
  d.permanentRelics={version:1,active:'tampered',owned:{tampered:1}};return {ok:true};
 },now);
 assert.equal(r.ok,false);
});
