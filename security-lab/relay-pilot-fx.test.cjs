'use strict';
const { test }=require('node:test'), assert=require('node:assert/strict');
const game=require('../dungeon-relay-pilot-core.js'),fx=require('../relay-pilot-fx.js');
const viewport={x:207,y:390};
function trace(){
 const data=[];
 const operations=['save','restore','beginPath','lineTo','moveTo','closePath','setLineDash','ellipse','rect','quadraticCurveTo','fill','stroke'];
 const ctx=Object.fromEntries(operations.map(x=>[x,(...args)=>data.push([x,...args])]));
 return {ctx,data};
}
const input=s=>{
 if(s.guardReady<=s.time&&(s.boss?.state==='tell'&&s.boss.until-s.time<.52&&s.guardUntil<s.boss.until||
 s.phase==='waves'&&s.targets.some(e=>e.range>.925&&e.next<=s.time+.23)))return 'guard';
 if(s.breakReady<=s.time&&(s.boss?.state==='open'&&s.charge>0||
 s.targets.some(e=>e.kind==='bulwark'&&e.shield&&e.range>.44)))return 'break';
};
test('actual combat emits three visible attack families, and the second pulse is a separate warning and release',()=>{
 const s=game.create(),telegraphs=new Set(),impacts=new Set();
 let secondaryTell=false,secondaryImpact=false;
 for(let frame=0;frame<4600&&!['won','lost'].includes(s.phase);frame++){
  game.step(s,input(s));
  if(s.phase==='boss'&&s.boss?.current&&['tell','pulse'].includes(s.boss.state)){
   const {ctx,data}=trace();
   assert.equal(fx.drawTelegraph(ctx,s,viewport),true);
   assert.ok(data.some(x=>x[0]==='stroke'));
   telegraphs.add(s.boss.current.id);
   if(s.boss.state==='pulse')secondaryTell=true;
  }
  const release=s.events.findLast(e=>e.type==='release'&&e.time===s.time);
  if(release){
   const {ctx,data}=trace(),before=JSON.stringify(s);
   assert.ok(fx.drawAction(ctx,s,{...viewport,position:()=>[800,320]})>0);
   assert.ok(data.some(x=>x[0]==='stroke'));
   assert.equal(JSON.stringify(s),before,'drawing does not mutate combat state');
   impacts.add(release.kind);if(release.pulse===2)secondaryImpact=true;
  }
 }
 assert.equal(s.phase,'won');
 assert.deepEqual([...telegraphs].sort(),['rupture','surge','sweep']);
 assert.deepEqual([...impacts].sort(),['rupture','surge','sweep']);
 assert.ok(secondaryTell&&secondaryImpact);
});
test('release budget caps at two, reduced motion retains signal without particle spam',()=>{
 const s={time:1.3,targets:[],events:Array.from({length:64},(_,i)=>({type:'release',time:1+i/1500,kind:'rupture'}))};
 const normal=trace(),reduced=trace();
 assert.equal(fx.drawAction(normal.ctx,s,viewport),2);
 assert.equal(fx.drawAction(reduced.ctx,s,{...viewport,reduced:true}),2);
 assert.ok(normal.data.length<160&&reduced.data.length<normal.data.length&&reduced.data.some(x=>x[0]==='stroke'));
 assert.equal(fx.drawAction(reduced.ctx,{...s,time:2},viewport),0);
});
test('only actual recent results draw a contact or warning',()=>{
 const {ctx,data}=trace(),s={time:1,phase:'boss',targets:[{id:1}],boss:{state:'open',current:{id:'surge'}},events:[]};
 assert.equal(fx.drawTelegraph(ctx,s,viewport),false);
 assert.equal(fx.drawAction(ctx,s,viewport),0);
 assert.equal(data.length,0);
 s.events.push({type:'shatter',target:1,time:.9});
 assert.equal(fx.drawAction(ctx,s,{...viewport,position:()=>[700,370]}),1);
 s.events.push({type:'deflect',time:.95});
 const last=trace();
 assert.equal(fx.drawAction(last.ctx,s,{...viewport,position:()=>[700,370]}),1);
 assert.ok(last.data.some(x=>x[0]==='ellipse'));
});
