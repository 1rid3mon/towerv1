'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../render.js'),'utf8');
const start=source.indexOf('// In a duel the arena and HUD read the same live attack clock.');
const end=source.indexOf("if (e.type === 'boss') drawBossPresenceMark(",start);
assert.ok(start>=0&&end>start);
const engine=fs.readFileSync(require.resolve('../engine.js'),'utf8');
const cue=engine.slice(engine.indexOf('function titanThreatCue('),engine.indexOf('// Titan trades a normal attack beat'));
assert.ok(cue.startsWith('function titanThreatCue'));
const director=fs.readFileSync(require.resolve('../combat-director-v12.js'),'utf8');
const draw=new vm.Script(director+'\n'+cue+'\nconst liveThreat=soloBossHud ? endlessBossThreatCue(e) : "";\n'+source.slice(start,end));

function trace(subType,dx,dy,{soloBossHud=true,isDefeated=false,...state}={}) {
 const e={x:200,y:320,radius:14,type:'boss',subType,hp:100,attackCooldown:.15,dashCooldown:.2,
  duelDashWindup:.2,duelAttackInRange:true,stopDistOverride:38,...state};
 const tower={x:e.x+dx,y:e.y+dy},moves=[],lines=[],arcs=[],dashes=[];
 const ctx={
  save(){},restore(){},beginPath(){},stroke(){},setLineDash(value){if(value.length)dashes.push(Array.from(value));},
  moveTo(x,y){moves.push([x+e.x,y+e.y]);},
  lineTo(x,y){lines.push([x+e.x,y+e.y]);},
  arc(x,y){arcs.push([x+e.x,y+e.y]);}
 };
 draw.runInNewContext({window:{},soloBossHud,isDefeated,e,tower,ctx,tx:tower.x,ty:tower.y,duelReduced:false});
 return {moves,lines,arcs,dashes};
}
test('boss artillery fan starts at the painted boss and points at the tower',()=>{
 for(const boss of ['ranged_boss','leviathan']){
  const {moves,lines}=trace(boss,120,0);
  assert.deepEqual(moves,[[200,320],[200,320],[200,320]]);
  assert.deepEqual(lines[1],[320,320]);
  assert.ok(lines[0][1]<320&&lines[2][1]>320);
 }
});
test('speed and tank telegraphs use enemy and tower origins respectively',()=>{
 assert.deepEqual(trace('speed_boss',0,85),{moves:[[200,320]],lines:[[200,405]],arcs:[[200,320]],dashes:[[7,5]]});
 assert.deepEqual(trace('tank_boss',30,10).arcs,[[230,330]]);
 assert.deepEqual(trace('tank_boss',40,10).arcs,[]);
});
test('canvas preview follows exact attack phases and never paints a stale tell',()=>{
 const frost=trace('frost_boss',120,0,{v12Combat:{phase:3}});
 assert.equal(frost.lines.length,5);
 assert.deepEqual(frost.lines[2],[320,320]);
 assert.ok(frost.lines[0][1]<frost.lines[1][1]&&frost.lines[3][1]<frost.lines[4][1]);
 assert.deepEqual(frost.dashes,[[3,4]]);
 const charge=trace('ranged_boss',120,0,{attackCooldown:0,v12Combat:{phase:2,artilleryWindup:.5}});
 assert.equal(charge.lines.length,5);
 assert.deepEqual(charge.lines[2],[320,320]);
 assert.equal(trace('leviathan',120,0,{duelAttackInRange:false}).lines.length,0);
 assert.equal(trace('speed_boss',0,85,{duelDashWindup:0}).lines.length,0);
 assert.equal(trace('tank_boss',30,10,{isDefeated:true}).arcs.length,0);
 assert.equal(trace('speed_boss',0,85,{soloBossHud:false,duelDashWindup:0}).lines.length,1);
});
