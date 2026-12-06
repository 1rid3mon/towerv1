'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),g=require('../dungeon-relay-pilot-core');
function play(policy='active',gear,depth=1){
 const s=g.create(gear,depth),timeline={};
 while(!['won','lost'].includes(s.phase)){
  let input;
  if(['active','guard-only'].includes(policy)&&s.guardReady<=s.time){
   if(s.boss?.state==='tell'&&s.boss.until-s.time<.52&&s.guardUntil<s.boss.until)input='guard';
   else if(s.phase==='waves'&&s.targets.some(e=>e.range>.925&&e.next<=s.time+.23))input='guard';
  }
  if(!input&&['active','break-only'].includes(policy)&&s.breakReady<=s.time&&((s.boss?.state==='open'&&s.charge>0)||s.targets.some(e=>e.kind==='bulwark'&&e.shield&&e.range>.44)))input='break';
  g.step(s,input);
  for(const event of s.events.filter(e=>e.time===s.time)) (timeline[event.type]??=[]).push(event);
 }
 return {s,timeline};
}
test('Normal units, individual boss introduction, two phases, and defeat precede actual defeat screen',()=>{
 const {s,timeline:t}=play();
 a.equal(s.phase,'won');a.ok(s.time>=45&&s.time<=90,s.time);
 a.equal(s.foesDown,9);a.equal(new Set(t.spawn.map(x=>x.kind)).size,2);
 a.ok(t.shatter.length>0);a.ok(t.intro[0].time>t.wreck.at(-1).time-.021);
 a.ok(t['phase-two']?.length===1);
 a.deepEqual([...new Set(t.tell.map(r=>r.kind))].sort(),['rupture','surge','sweep']);
 a.ok(t.collapse[0].time<t.won[0].time);
 a.ok(t.lance.length>0);a.ok(t.deflect.length>0);
});
test('Every visible attack impact has a matching prior tell and subsequent core exposure',()=>{
 const {timeline:t}=play();
 a.deepEqual([...new Set(t.release.map(r=>r.kind))].sort(),['rupture','surge','sweep']);
 for(const hit of t.release){
  const followUp=hit.kind==='surge'&&hit.pulse===2?.32:0;
  const tell=t.tell.find(r=>r.kind===hit.kind&&Math.abs(r.until+followUp-hit.time)<.041);
  a.ok(tell&&tell.time<hit.time-.5);
  const wait=hit.kind==='surge'&&hit.pulse===1?.32:0;
  a.ok(t.open.some(r=>r.kind===hit.kind&&Math.abs(r.time-hit.time-wait)<.041));

 }
});
test('Phase two has two real, guardable hits but grants charge only once',()=>{
 const s=g.create();s.phase='boss';s.nextShot=999;s.boss={hp:100,max:500,state:'closed',index:0,until:0};
 g.step(s);a.equal(s.boss.current.id,'surge');
 while(s.time<s.boss.until-.33)g.step(s);
 g.step(s,'guard');
 while(s.boss.state==='tell')g.step(s);
 a.equal(s.hp,96);a.equal(s.charge,1);a.equal(s.boss.state,'pulse');
 while(s.boss.state==='pulse')g.step(s);
 a.equal(s.hp,92);a.equal(s.charge,1);a.equal(s.boss.state,'open');
 a.deepEqual(s.events.filter(e=>e.type==='deflect').map(e=>e.chargeGained),[1,0]);
});
test('No input, only guarding, and only breaking are all losing policies',()=>{
 for(const policy of ['idle','guard-only','break-only'])a.equal(play(policy).s.phase,'lost',policy);
});
test('Skill timing is bounded, no uncharged lance can damage a closed boss',()=>{
 const s=g.create();a.equal(g.action(s,'break'),false);a.equal(g.action(s,'guard'),true);a.equal(g.action(s,'guard'),false);
 s.phase='boss';s.boss={state:'closed',hp:500};s.charge=2;
 a.equal(g.action(s,'break'),false);a.equal(s.boss.hp,500);a.equal(s.charge,2);
 s.boss.state='open';a.equal(g.action(s,'break'),true);a.equal(s.boss.hp,456);a.equal(s.charge,1);
});
test('Mekik fires only after a legal unarmored follow-up; split boss hit stays at 56',()=>{
 const s=g.create();s.phase='boss';s.nextShot=999;s.boss={state:'open',hp:500,max:500,until:99};s.charge=0;
 a.equal(g.action(s,'break'),false);a.equal(s.support,null);
 s.charge=1;a.equal(g.action(s,'break'),true);a.equal(s.boss.hp,456);
 for(let i=0;i<7;i++)g.step(s);
 a.equal(s.boss.hp,456);
 g.step(s);a.equal(s.boss.hp,444);
 a.equal(s.events.filter(e=>e.type==='support-pulse').length,1);
 for(let i=0;i<60;i++)g.step(s,'break');
 a.equal(s.boss.hp,444);a.equal(s.events.filter(e=>e.type==='support-pulse').length,1);
});
test('Terminal is immutable and grants no account or inventory state',()=>{
 const {s}=play(),before=JSON.stringify(s);
 a.equal(g.step(s,'guard'),false);a.equal(g.action(s,'break'),false);
 a.equal(JSON.stringify(s),before);a.equal(s.rewards,undefined);a.equal(s.wallet,undefined);
});

test('Ordinary strikes name a live attacker and wrecks retain board position for the aftermath',()=>{
 const {timeline:t}=play('idle');
 a.ok(t['enemy-strike']?.length>0);
 for(const strike of t['enemy-strike']){
  const called=t.spawn.find(s=>s.id===strike.id);
  a.ok(called&&called.time<strike.time&&called.kind===strike.kind&&called.lane===strike.lane);
  a.ok(strike.range>=.96&&strike.range<=1);
  a.ok(t.hurt.some(h=>h.time===strike.time&&h.source===strike.kind));
 }
 const won=play().timeline;a.equal(won.wreck.length,9);
 for(const drop of won.wreck)a.ok(drop.range>=0&&drop.range<=1&&won.spawn.some(e=>e.id===drop.id));
});

test('Nöbetçi follows both lanes but returns to the central firing position for Röle',()=>{
 const {timeline:t,s}=play();
 a.ok(t.reposition.some(e=>e.lane===0));a.ok(t.reposition.some(e=>e.lane===1));
 a.ok(t.reposition.some(e=>e.lane===null));a.equal(s.stance,0);
});
test('Permanent gear is bounded, no damage ceiling bypass on closed boss, all four relic profiles remain winnable',()=>{
 for(const aura of ['bossImpact','echoBounce','impactGuard','companion']){
  const gear={weapon:99,aura,relic:99},trial=play('active',gear),{s,timeline:t}=trial;
  a.deepEqual(s.gear,{weapon:2,aura,relic:3});a.equal(s.phase,'won');
  a.ok(s.time>=36&&s.time<88);
  a.ok(t.ricochet.filter(o=>o.target==='relay').every(o=>o.damage===5&&!o.weaponBonus&&!o.relicBonus));
  a.ok(t.bolt.every(o=>o.weaponBonus===2&&o.damage===15));
  if(aura==='bossImpact')a.ok(t['weak-hit'].some(o=>o.damage===30&&o.enhanced&&o.weaponBonus===2&&o.relicBonus===3));
  if(aura==='impactGuard')a.ok(t['guard-relief'].every(o=>o.damage>=1&&o.damage<=3));
  if(aura==='companion')a.ok(t['support-pulse'].some(o=>o.damage===15&&o.enchanted&&o.bonus===3));
 }
 const s=g.create({aura:'invalid',weapon:-1,relic:50});
 a.deepEqual(s.gear,{weapon:0,aura:null,relic:0});
});

test('Gömülü kat is the same field with a new shield pattern and early double pulse',()=>{
 const first=play(),second=play('active',null,2),s=second.s;
 a.equal(s.phase,'won');a.equal(s.foesDown,11);
 a.equal(s.mode,g.spec(2));a.equal(g.spec(3),null);
 a.equal(second.timeline.spawn[0].kind,'bulwark');
 a.equal(second.timeline.tell[0].kind,'surge');
 a.notEqual(second.timeline.tell[0].kind,first.timeline.tell[0].kind);
 a.equal(second.timeline.release.find(e=>e.kind==='surge'&&e.pulse===2).pulse,2);
 a.ok(s.time>=45&&s.time<88);
 a.ok(s.hp>0&&s.hp<first.s.hp);
 for(const policy of ['idle','guard-only','break-only'])a.equal(play(policy,null,2).s.phase,'lost');
});

test('The first Relay warning gives more response time but does not automatically guard',()=>{
 function prompted(depth,delay){
  const s=g.create(null,depth);
  let dueGuard=null,dueBreak=null;
  while(!['won','lost'].includes(s.phase)){
   const cue=g.prompts(s);
   if(cue.guard&&dueGuard===null)dueGuard=s.time+delay;
   if(cue.break&&dueBreak===null)dueBreak=s.time+delay;
   let key=null;
   if(dueGuard!==null&&dueGuard<=s.time){key='guard';dueGuard=null;}
   else if(dueBreak!==null&&dueBreak<=s.time){key='break';dueBreak=null;}
   g.step(s,key);
  }
  return s;
 }
 a.equal(g.spec(1).guardCue,.72);a.equal(g.spec(2).guardCue,.54);
 a.ok(g.spec(1).guardCue+.32<1.14);
 a.equal(prompted(1,.60).phase,'won');
 a.equal(prompted(2,.50).phase,'won');
 a.equal(play('idle').s.phase,'lost');
});

test('Only the designated cutter is screened, and opening its shield lets it surge ahead',()=>{
 const s=g.create(), by=(id,kind,lane,range,formation)=>({id,kind,lane,range,formation,shield:kind==='bulwark',hp:100,next:0,stunUntil:0});
 const lead=by(1,'bulwark',1,.47,'paired'),follower=by(2,'cutter',1,.32,'paired');
 const other=by(3,'cutter',0,.32,'paired'),unlinked=by(4,'cutter',1,.32);
 s.targets=[lead,follower,other,unlinked];s.nextShot=0;
 a.equal(g.covering(s,follower),lead);
 a.equal(g.covering(s,other),null);a.equal(g.covering(s,unlinked),null);
 g.step(s);
 a.ok(s.events.some(e=>e.type==='ricochet'&&e.target===1&&e.covered===2));
 a.equal(follower.hp,100);a.equal(lead.hp,97);
 a.equal(g.action(s,'break'),true);a.equal(g.covering(s,follower),null);
 const prior=follower.range,tell=s.events.find(e=>e.type==='cutter-brace');
 a.equal(tell.id,follower.id);a.ok(!other.rushStart&&!unlinked.rushStart);
 s.nextShot=999;
 while(s.time+.03<tell.until)g.step(s);
 a.equal(follower.range,prior,'brace must plant feet');
 const start=s.time;
 while(s.time<start+.40)g.step(s);
 a.ok(follower.range-prior>.135,'formation release must move faster than a normal Cutter');
 a.equal(follower.lane,1);a.equal(follower.side,47);
 a.ok(s.events.some(e=>e.type==='cutter-lunge'&&e.id===follower.id));
 a.equal(s.hp,100,'movement is not an invisible damage proc');
});


test('The first watch reads the lone Cutter and then adds real cross-lane pressure without more mobs',()=>{
 const s=g.create(),peak={count:0,lanes:0};
 let firstHit=null, firstThreat=null;
 while(s.time<8){
  g.step(s);
  const event=s.events.at(-1);
  if(firstThreat===null&&s.targets.length)firstThreat=s.time;
  if(firstHit===null&&event?.type==='bolt')firstHit=event.time;
  if(s.targets.some(e=>e.formation&&g.covering(s,e))){
   peak.count=Math.max(peak.count,s.targets.length);
   peak.lanes=Math.max(peak.lanes,new Set(s.targets.map(e=>e.lane)).size);
  }
 }
 a.ok(firstThreat<1&&firstHit<2);
 a.deepEqual(peak,{count:3,lanes:2});
 a.equal(g.spec(1).count,9);a.equal(g.spec(2).count,11);
});

test('The screen unit warns before a real pulse; guard reduces it, break interrupts it',()=>{
 const trial=mode=>{
  const s=g.create();s.s=1;s.nextShot=999;
  s.targets=[{kind:'bulwark',id:71,hp:72,lane:1,range:.30,shield:true,formation:'test',next:0,stunUntil:0}];
  g.step(s);
  const tell=s.events.find(e=>e.type==='screen-tell');
  a.ok(tell&&tell.until-tell.time>=.8);
  a.equal(g.prompts(s).guard,false);
  while(s.time<tell.until-.4)g.step(s);
  a.equal(g.prompts(s).guard,true);
  if(mode)g.step(s,mode);
  while(s.time<tell.until+.2)g.step(s);
  a.equal(s.events.filter(e=>e.type==='screen-tell').length,1);
  a.equal(s.charge,0);
  return s;
 };
 const hit=trial();
 a.equal(hit.hp,94);
 a.equal(hit.events.filter(e=>e.type==='screen-impact').length,1);
 a.equal(trial('guard').hp,98);
 const cancelled=trial('break');
 a.equal(cancelled.hp,100);
 a.ok(cancelled.events.some(e=>e.type==='screen-cancel'));
 a.ok(!cancelled.events.some(e=>e.type==='screen-impact'));
});
