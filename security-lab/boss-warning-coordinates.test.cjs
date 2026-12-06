'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../render.js'),'utf8');
const start=source.indexOf('// v1.1.0: subtle aim telegraph');
const end=source.indexOf("if (e.type === 'boss') drawBossPresenceMark(",start);
assert.ok(start>=0&&end>start);
const engine=fs.readFileSync(require.resolve('../engine.js'),'utf8');
const cue=engine.slice(engine.indexOf('function titanThreatCue('),engine.indexOf('// Titan trades a normal attack beat'));
assert.ok(cue.startsWith('function titanThreatCue'));
const draw=new vm.Script(cue+'\n'+source.slice(start,end));

function trace(subType,dx,dy) {
 const e={x:200,y:320,radius:14,type:'boss',subType,attackCooldown:.15,dashCooldown:.2,stopDistOverride:38};
 const tower={x:e.x+dx,y:e.y+dy},moves=[],lines=[],arcs=[];
 const ctx={
  save(){},restore(){},beginPath(){},stroke(){},setLineDash(){},
  moveTo(x,y){moves.push([x+e.x,y+e.y]);},
  lineTo(x,y){lines.push([x+e.x,y+e.y]);},
  arc(x,y){arcs.push([x+e.x,y+e.y]);}
 };
 draw.runInNewContext({e,tower,ctx,tx:tower.x,ty:tower.y,duelReduced:false});
 return {moves,lines,arcs};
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
 assert.deepEqual(trace('speed_boss',0,85),{moves:[[200,320]],lines:[[200,405]],arcs:[[200,320]]});
 assert.deepEqual(trace('tank_boss',30,10).arcs,[[230,330]]);
 assert.deepEqual(trace('tank_boss',40,10).arcs,[]);
});
