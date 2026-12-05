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
