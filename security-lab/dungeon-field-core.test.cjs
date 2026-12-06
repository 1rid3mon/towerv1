'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),g=require('../dungeon-field-core.js');
function scenario(depth,manual){
 const s=g.start(depth),modes=new Set();
 for(let i=0;i<4500&&s.phase==='fight';i++){
  const t=s.tell;let x=0,y=0;if(t)modes.add(t.shape);
  if(manual&&t){if(t.shape==='row')y=t.y<g.H/2?1:-1;else x=t.x<g.W/2?1:-1;}
  g.step(s,{x,y,pulse:manual&&s.targets.some(e=>e.kind!=='boss'&&Math.hypot(s.x-e.x,s.y-e.y)<120)});
  if(s.room===2)assert.ok(s.targets.every(t=>t.kind==='boss'));
 }
 return {s,modes};
}
for(const d of [1,2,3])test('Not a static victory; player dodges through all three rooms at tier '+d,()=>{
 const idle=scenario(d,false).s,run=scenario(d,true);
 assert.equal(idle.phase,'lost');assert.match(idle.lastHit,/^relay-/);
 assert.equal(run.s.phase,'won');assert.equal(run.s.cleared,3);assert.ok(run.s.hp>=70);
 assert.equal(run.modes.has('disc'),true); assert.equal(run.modes.has('row'),true);
 const terminal=JSON.stringify(run.s);g.step(run.s,{x:1,pulse:true});assert.equal(JSON.stringify(run.s),terminal);
});
test('Bad research input cannot make motion coordinates invalid',()=>{
 const s=g.start(1);g.step(s,{x:Infinity,y:-Infinity});assert.equal(s.x,440);assert.equal(s.y,300);
});
test('Frame rates are equivalent, hidden time drops, capped catchup and stop are respected',()=>{
 const outcomes=[30,60,120].map(hz=>{
  const state=g.start(1),clock=g.clock();
  for(let frame=0;frame<=hz*12;frame++)clock.advance(1000*frame/hz,true,()=>g.step(state));
  return JSON.stringify(state);
 });
 assert.equal(new Set(outcomes).size,1);
 const c=g.clock();let n=0;const tick=()=>{n++;};
 c.advance(0,true,tick);c.advance(100000,true,tick);assert.equal(n,5);
 c.advance(200000,false,tick);c.advance(300000,true,tick);assert.equal(n,5);
 c.advance(300100,true,()=>{n++;return false;});assert.equal(n,6);
});
test('Pulse affects nearby targets, not distant ones; no free repeat or locked-boss hit',()=>{
 const s=g.start(1);
 const near={x:s.x+80,y:s.y,hp:35,kind:'crawler'},far={x:s.x-200,y:s.y,hp:35,kind:'crawler'},boss={x:s.x,y:s.y+90,hp:80,kind:'boss'};
 s.targets=[far,boss];assert.equal(g.pulse(s),false);assert.equal(s.pulse,0);
 s.targets.push(near);assert.equal(g.pulse(s),true);assert.ok(near.x>s.x+120);
 assert.equal(near.hp,12);assert.equal(far.hp,35);assert.equal(boss.hp,80);assert.equal(g.pulse(s),false);
});
