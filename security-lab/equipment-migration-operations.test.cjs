'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../meta-model.js');
const KEY='towerEndlessOperationsV1:guest',BACKUP=KEY+':before-equipment-stock-v1';
const code=fs.readFileSync(require.resolve('../endless-operations.js'),'utf8');
function legacy(){
 const raw=M.sanitizeMeta({archive:{equipment:{weapon_0:{level:3,copies:12,seen:true}},equippedWeapon:'weapon_0'},currencies:{parca:17,kristal:150}});
 delete raw.archive.stockVersion;
 for(const gear of Object.values(raw.archive.equipment))delete gear.stock;
 return JSON.stringify({meta:raw,_sig:'fixture',_sigVersion:2,revision:12,parts:17});
}
function setup(source,failWhen=()=>false){
 const data=new Map([[KEY,source]]),writes=[];
 const c=vm.createContext({
  window:{MetaModel:M,_verifySaveSignature:s=>s._sig==='fixture',_generateSaveSignature:()=>'fixture'},
  document:{readyState:'loading',body:{dataset:{}},addEventListener(){}},
  localStorage:{getItem:k=>data.get(k)??null,setItem(k,v){if(failWhen(k))throw new Error('simulated storage quota');data.set(k,String(v));writes.push(k);}}
 });
 vm.runInContext(code,c);
 return {data,writes,ops:c.window.EndlessOperations};
}
test('existing signed old Operations save is copied before first versioned stock write',()=>{
 const src=legacy(),{data,ops,writes}=setup(src),current=ops.read();
 assert.deepEqual(writes,[BACKUP,KEY]);
 assert.equal(data.get(BACKUP),src);
 assert.deepEqual(current.meta.archive.equipment.weapon_0.stock,{1:12,3:1});
 assert.equal(current.meta.archive.equippedWeapon,'weapon_0');
 assert.equal(current.meta.archive.equipment.weapon_0.level,3);
 assert.equal(current.meta.currencies.parca,17);
});
test('backup quota keeps the old record untouched and locks the ledger without hiding stock',()=>{
 const src=legacy(),{data,ops,writes}=setup(src,key=>key===BACKUP);
 const current=ops.read();
 assert.deepEqual(writes,[]);assert.equal(data.get(KEY),src);
 assert.deepEqual(current.meta.archive.equipment.weapon_0.stock,{1:12,3:1});
 let called=false;
 assert.equal(ops.transactMeta('test:fuse','fixture',d=>{called=true;return {ok:true};}).ok,false);
 assert.equal(called,false);assert.equal(data.get(KEY),src);
});
test('a rejected storage write rolls live Fuse state and receipt back safely before retry',()=>{
 const src=legacy();let fail=false;
 const {data,ops}=setup(src,key=>fail&&key===KEY);
 const current=ops.read(),prior=JSON.stringify(current),persisted=data.get(KEY);
 const q=M.equipmentFuseQuotes(current.meta,'weapon_0')[0];
 const act=()=>ops.transactMeta('test:fuse','fixture',d=>M.fuseEquipment(d,'weapon_0',1,q));
 fail=true;assert.equal(act().ok,false);
 assert.equal(data.get(KEY),persisted);assert.equal(JSON.stringify(ops.read()),prior);
 fail=false;assert.equal(act().ok,true);
 assert.deepEqual(ops.read().meta.archive.equipment.weapon_0.stock,{1:2,2:1,3:1});
 assert.equal(ops.read().meta.archive.equippedWeapon,'weapon_0');
 assert.equal(act().ok,false);
});

test('a future stock schema cannot be overwritten by this build',()=>{
 const future=JSON.parse(legacy());future.meta.archive.stockVersion=2;
 const src=JSON.stringify(future),{data,ops,writes}=setup(src);
 ops.read();
 assert.deepEqual(writes,[]);
 assert.equal(data.get(KEY),src);
 assert.equal(ops.transactMeta('test:future','fixture',()=>({ok:true})).ok,false);
});
