'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),D=require('../dungeon-trial');
function play(id,active){
 const s=D.start(id),reached=new Set(),inputs=[];
 for(let t=0;t<6000&&s.phase==='fight';t++){
  D.step(s,.02);reached.add(s.room);
  if(s.room===2)a.ok(s.foes.every(e=>e.boss),'no adds on the final encounter');
  if(active&&s.foes.filter(e=>e.r<.49).length>=(s.room===2?1:2)&&D.pulse(s))inputs.push(s.now);
 }
 return {s,reached,inputs};
}
test('two run-only relics expose mechanically distinct buffs from a clean start',()=>{
 a.equal(D.start('fake'),null);
 const shield=D.start('siper'),lens=D.start('mercek');
 a.equal(shield.shield,18);a.equal(lens.shield,0);a.ok(lens.range>shield.range);a.equal(shield.room,0);
});
test('actual three-room fight loses without input and wins with timed pulse for both relics',()=>{
 for(const id of D.relicIds){
  const win=play(id,true),lose=play(id,false);
  a.deepEqual([...win.reached],[0,1,2]);a.equal(win.s.phase,'won');a.equal(lose.s.phase,'lost');
  a.ok(win.inputs.length>=2);for(let i=1;i<win.inputs.length;i++)a.ok(win.inputs[i]-win.inputs[i-1]>=6);
  a.ok(win.s.hp>0);a.ok(lose.s.hp===0);
  a.ok(['boss','enemy'].includes(lose.s.lastHit)); a.equal(D.start(id).lastHit,null);
 }
});
test('no empty-field pulse, no free cooldown resets, fresh runs do not leak state',()=>{
 const one=D.start('siper'),other=D.start('siper');
 a.equal(D.pulse(one),false);
 for(let i=0;i<180&&!one.foes.some(e=>e.r<=.74);i++)D.step(one,.02);
 a.equal(D.pulse(one),true);a.equal(D.pulse(one),false);
 a.equal(other.pulseDelay,0);a.equal(other.foes.length,0);a.equal(other.roomTime,0);
 one.phase='won';D.step(one,1);a.equal(D.pulse(one),false);
});
test('live feedback follows the fight, not a timer on its own',()=>{
 const s=D.start('mercek');
 a.deepEqual(D.fightStatus(s),{kind:'idle'});
 s.foes=[{r:.4,hp:30},{r:.41,hp:30},{r:.8,hp:30}];
 a.deepEqual(D.fightStatus(s),{kind:'ready'});
 a.ok(D.pulse(s));a.deepEqual(D.fightStatus(s),{kind:'pulse',count:2});
 a.equal(s.foes[2].hp,30);
 s.foes=[];s.room=1;s.clearTime=.3;
 a.equal(D.fightStatus(s).kind,'bossNext');
 s.clearTime=0;s.room=2;s.foes=[{boss:true,r:.17,hp:50,charge:.35}];
 a.deepEqual(D.fightStatus(s),{kind:'charge',ready:false});
 s.pulseDelay=0;
 a.deepEqual(D.fightStatus(s),{kind:'charge',ready:true});
});
test('idle results match across simulated 30, 60, 120 Hz and mixed pacing',()=>{
 function drive(id,frames){
  const s=D.start(id),c=D.makeFightClock(s);
  let t=0,i=0;c.advance(t);
  for(;t<65000&&s.phase==='fight';i++){t+=frames[i%frames.length];c.advance(t);}
  return {phase:s.phase,hp:s.hp,shield:s.shield,kills:s.kills,room:s.room,now:s.now};
 }
 for(const id of D.relicIds){
  const base=drive(id,[20]);
  a.equal(base.phase,'lost');
  for(const seq of [[1000/30],[1000/60],[1000/120],[5,18,11,54,26,12]])a.deepEqual(drive(id,seq),base);
 }
});
test('hidden time and long stalls never dump combat time into one frame',()=>{
 const s=D.start('mercek'),c=D.makeFightClock(s);
 a.equal(c.advance(0),0);a.equal(c.advance(20),1);
 a.equal(c.advance(1200,false),0);
 a.equal(c.advance(5200),0);a.equal(c.advance(5220),1);
 a.equal(c.advance(15220),5);
 a.ok(Math.abs(s.now-.14)<1e-8);
 c.reset();a.equal(c.advance(93299),0);
});
test('same timed pulse inputs produce the same winning result across frame rates',()=>{
 const s0=D.start('mercek'),taps=[];
 for(let tick=1;tick<=2000&&s0.phase==='fight';tick++){
  D.step(s0,.02);
  if(s0.foes.filter(e=>e.r<.49).length>=(s0.room===2?1:2)&&D.pulse(s0))taps.push(tick*20);
 }
 a.equal(s0.phase,'won');a.ok(taps.length>=2);
 for(const hz of [30,60,120]){
  const s=D.start('mercek'),clock=D.makeFightClock(s);
  let t=0,i=0,display=1;clock.advance(t);
  while(t<50000&&s.phase==='fight'){
   const nextFrame=display*1000/hz,nextTap=taps[i]??Infinity;
   t=Math.min(nextFrame,nextTap);clock.advance(t);
   if(t===nextFrame)display++;
   if(t===nextTap){a.ok(D.pulse(s));i++;}
  }
  a.equal(i,taps.length);a.deepEqual(s,s0);
 }
});
