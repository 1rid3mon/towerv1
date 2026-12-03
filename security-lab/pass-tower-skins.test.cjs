'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const ids=['pass_relay_copper','pass_tower_ash','pass_tower_frost','pass_horizon_signal'];
function harness(reduced=false) {
 const root={matchMedia:()=>({matches:reduced})};root.window=root;
 const sandbox=vm.createContext(root);
 vm.runInContext(read('lost-signal-towers.js'),sandbox);
 const render=read('render.js');
 const start=render.indexOf('function drawCustomTowerSkin('),end=render.indexOf('function drawCustomCompanionSkin(');
 vm.runInContext(render.slice(start,end),sandbox);
 return root;
}
function record() {
 let depth=0;
 const calls=[],style=[];
 const c=new Proxy({},{
  get(_target,key) {
   return (...args)=>{
    if(key==='save')depth++;
    if(key==='restore')assert.ok(--depth>=0);
    calls.push([String(key),...args]);
   };
  },
  set(_target,key,value){style.push([String(key),value]);return true;}
 });
 return {c,calls,style,done:()=>assert.equal(depth,0,'canvas state must be restored after draw')};
}
test('pass skins are catalog cosmetics that are not included in initial ownership',()=>{
 const source=read('data.js');
 const at=source.indexOf('const SKIN_DATABASE = {'),end=source.indexOf('\n};',at)+3;
 const skins=vm.runInNewContext(source.slice(at,end)+'\nSKIN_DATABASE');
 for(const [index,id] of ids.entries()) {
  const entry=skins[id];
  assert.equal(entry.id,id);
  assert.equal(entry.passOnly,true);
  assert.equal(entry.passTier,[30,30,60,100][index]);
  assert.equal(entry.passTrack,id===ids[0]?'free':'premium');
  assert.match(entry.projColor,/^#[\da-f]{6}$/i);
  assert.match(entry.critColor,/^#[\da-f]{6}$/i);
  const fields=['id','name','rarity','emoji','desc','passOnly','passTier','passTrack','projColor','critColor'];
  if(index>0){
   fields.push('localizedNames');
   assert.deepEqual(Object.keys(entry.localizedNames).sort(),['de','en','es','tr']);
   assert.equal(entry.localizedNames.tr,entry.name);
  }
  assert.deepEqual(Object.keys(entry).sort(),fields.sort());
 }
 assert.match(source,/ownedSkins:\s*\['default_cyber'\]/);
});
test('all four skins paint distinct outer shell geometry, an aiming barrel and a centre',()=>{
 const root=harness(),out=[];
 for(const id of ids) {
  const chassis=record();
  assert.equal(root.TowerLostSignalTowers.draw(chassis.c,id,0),true);
  chassis.done();
  const draw=record();
  root.drawCustomTowerSkin(draw.c,id,.7,0,2,2000);
  draw.done();
  assert.ok(draw.calls.some(call=>call[0]==='rotate'&&call[1]===.7),'skins still rotate to aim');
  assert.ok(draw.calls.filter(call=>call[0]==='closePath').length>=6,'substantial shell, protective plates and inner core');
  assert.equal(root.TowerLostSignalTowers.getState().visualOnly,true);
  out.push(chassis.calls.filter(([key])=>key==='lineTo'||key==='moveTo'));
 }
 assert.equal(new Set(out.map(x=>JSON.stringify(x))).size,ids.length,'different outline and functional geometry, not a palette swap');
});
test('reduced motion removes the time component of the new skins without removing their geometry',()=>{
 const root=harness(true);
 for(const id of ids) {
  const a=record(),b=record();
  root.drawCustomTowerSkin(a.c,id,0,0,1,0);
  root.drawCustomTowerSkin(b.c,id,0,0,1,4000);
  a.done();b.done();
  assert.deepEqual(a.calls,b.calls);
  assert.deepEqual(a.style,b.style);
 }
});

test('in-game reduced motion independently freezes the new tower decorations',()=>{
 const root=harness(false);
 root.Fx={settings:()=>({reduced:true})};
 for(const id of ids) {
  const a=record(),b=record();
  root.drawCustomTowerSkin(a.c,id,0,0,1,0);
  root.drawCustomTowerSkin(b.c,id,0,0,1,4000);
  assert.deepEqual(a.calls,b.calls);
  assert.deepEqual(a.style,b.style);
 }
});
