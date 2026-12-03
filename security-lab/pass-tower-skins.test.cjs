'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const ids=['pass_relay_copper','pass_horizon_signal'];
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
 for(const id of ids) {
  const entry=skins[id];
  assert.equal(entry.id,id);
  assert.equal(entry.passOnly,true);
  assert.equal(entry.passTier,id===ids[0]?30:100);
  assert.equal(entry.passTrack,id===ids[0]?'free':'premium');
  assert.match(entry.projColor,/^#[\da-f]{6}$/i);
  assert.match(entry.critColor,/^#[\da-f]{6}$/i);
  assert.deepEqual(Object.keys(entry).sort(),['id','name','rarity','emoji','desc','passOnly','passTier','passTrack','projColor','critColor'].sort());
 }
 assert.match(source,/ownedSkins:\s*\['default_cyber'\]/);
});
test('both skins paint distinct outer shell geometry, an aiming barrel and a centre',()=>{
 const root=harness(),out=[];
 for(const id of ids) {
  const chassis=record();
  assert.equal(root.TowerLostSignalTowers.draw(chassis.c,id,0),true);
  chassis.done();
  const draw=record();
  root.drawCustomTowerSkin(draw.c,id,.7,0,2,2000);
  draw.done();
  assert.ok(draw.calls.some(call=>call[0]==='rotate'&&call[1]===.7),'both skins still rotate to aim');
  assert.ok(draw.calls.filter(call=>call[0]==='closePath').length>=6,'substantial shell, protective plates and inner core');
  assert.equal(root.TowerLostSignalTowers.getState().visualOnly,true);
  out.push(chassis.calls.filter(([key])=>key==='lineTo'||key==='moveTo'));
 }
 assert.notDeepEqual(out[0],out[1],'different outline and functional geometry, not a palette swap');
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
