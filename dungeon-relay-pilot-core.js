/* An isolated idle defense slice. Pure 20 ms combat; reports events, never grants rewards. */
(function(root,make){
 const api=make();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.RelayPilotCore=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const tick=.02, length=4400;
 const normal=Object.freeze({
  cutter:Object.freeze({hp:36,speed:.175,interval:1.35,damage:9}),
  bulwark:Object.freeze({hp:72,speed:.071,interval:2.60,damage:16})
 });
 // Read the first lone Cutter, then a covered pair and a visible crossing threat.
 // The second half, squad size and reward contract stay fixed.
 const waves=[
  [.82,'cutter',0],[3.0,'bulwark',1,'escort-a'],[3.54,'cutter',1,'escort-a'],[6.9,'cutter',0],
  [10.2,'bulwark',0],[11.2,'cutter',1],[14.1,'cutter',1],[16.1,'bulwark',1],[17.6,'cutter',0]
 ];
 // The same field at higher pressure: shielded pairs cover opposing lanes,
 // then the double-pulse attack leads before the core shifts into overdrive.
 const buried=[
  [1.4,'bulwark',0],[2.05,'cutter',1],[5.2,'cutter',0],[6.1,'bulwark',1],
  [8.1,'cutter',1],[9.6,'cutter',0],[11.1,'bulwark',0,'escort-b'],[12.2,'cutter',0,'escort-b'],
  [14.3,'bulwark',1],[16.7,'cutter',0],[18.2,'cutter',1]
 ];
 const modes=Object.freeze({
  1:Object.freeze({depth:1,count:waves.length,guardCue:.72,bossHp:615,minMs:36000,maxMs:88000}),
  2:Object.freeze({depth:2,count:buried.length,guardCue:.54,bossHp:662,minMs:36000,maxMs:88000})
 });
 const screenPulse=Object.freeze({range:.29,windup:.82,damage:6});
 const cutterRush=Object.freeze({windup:.24,run:.48,multiplier:2.65});
 const spec=depth=>Number.isInteger(depth)&&Object.hasOwn(modes,depth)?modes[depth]:null;
 const tracks=[
  Object.freeze({id:'sweep',prepare:1.32,recover:1.45,damage:25}),
  Object.freeze({id:'rupture',prepare:1.82,recover:2.18,damage:32}),
  Object.freeze({id:'surge',prepare:1.45,recover:1.68,damage:35})
 ];
 const level=(v,cap)=>Number.isFinite(v)?Math.min(cap,Math.max(0,Math.floor(v))):0;
 function tune(o){
  const aura=o?.aura, valid=['bossImpact','echoBounce','impactGuard','companion'].includes(aura);
  return Object.freeze({weapon:level(o?.weapon,2),aura:valid?aura:null,relic:valid?level(o?.relic,3):0});
 }
 function gearPower(s,aura){return s.gear.aura===aura?s.gear.relic:0;}
 function track(s,lane){
  const goal=lane===0?-1:lane===1?1:0;
  if(goal!==s.goal){s.goal=goal;log(s,'reposition',{lane});}
 }
 function create(loadout,depth=1){
  const mode=spec(depth)||modes[1];
  return {phase:'waves',mode,time:0,frames:0,s:0,id:0,hp:100,targets:[],foesDown:0,nextShot:.3,aim:null,
   guardUntil:0,guardReady:0,breakReady:0,charge:0,boss:null,introAt:0,endingAt:0,killAt:null,
   enemyLastHit:null,support:null,events:[],gear:tune(loadout),stance:0,goal:0};
 }
 function log(s,type,data={}){if(s.events.length>=64)s.events.shift();s.events.push({type,time:s.time,...data});}
 function link(s,target){
  s.support={target,at:s.time+.16};
  log(s,'support-aim',{target});
 }
 function supportBeat(s){
  const turn=s.support;
  if(!turn||s.time+.00001<turn.at)return;
  s.support=null;
  const target=turn.target==='relay'?(s.boss?.state==='open'?s.boss:null):s.targets.find(e=>e.id===turn.target&&!e.shield);
  if(!target||target.hp<=0)return;
  const power=gearPower(s,'companion');
  const damage=(turn.target==='relay'?12:8)+power;
  target.hp-=damage;log(s,'support-pulse',{target:turn.target,damage,enchanted:power>0,bonus:power});
 }
 // Earliest live emitter, regardless of spawn/array order. A shield whose
 // caster died or whose pulse was cancelled must never retain a warning.
 function screenThreat(s){
  if(s?.phase!=='waves')return null;
  let nearest=null;
  for(const e of s.targets){
   if(e.hp<=0||!e.shield||!(e.pulseAt>s.time))continue;
   if(!nearest||e.pulseAt<nearest.pulseAt||(e.pulseAt===nearest.pulseAt&&e.id<nearest.id))nearest=e;
  }
  return nearest;
 }
 // The same visible shield is selected for the readout and for the action.
 // Pulse first, then the actual protector, then the nearest exposed target.
 function breakTarget(s){
  if(s?.phase!=='waves')return null;
  let chosen=null,best=-Infinity;
  for(const e of s.targets){
   if(e.kind!=='bulwark'||!e.shield||e.hp<=0||e.range<.17||e.range>.88)continue;
   const pulse=e.pulseAt>s.time;
   // On the depicted escort, wait to show a Break cue until its follower
   // is actually in the arena; a standalone pulser is interruptible earlier.
   const staging=e.formation&&s.targets.some(other=>other.kind==='cutter'&&other.hp>0&&
    other.formation===e.formation&&other.lane===e.lane&&other.range<.17);
   if((!pulse||staging)&&e.range<.42)continue;
   const protects=!!e.formation&&s.targets.some(other=>other.hp>0&&other.range>=.17&&covering(s,other)===e);
   const score=pulse?3-(e.pulseAt-s.time):protects?2+e.range*.1:1+e.range;
   if(score>best){best=score;chosen=e;}
  }
  return chosen;
 }
 // Presentation derives the two contact times from the true state. A raised
 // brace that expires between the two pulses cannot be shown as full cover.
 function bossWarning(s){
  const b=s?.boss;
  if(s?.phase!=='boss'||!b?.current||!(b.state==='tell'||b.state==='pulse'))return null;
  const second=b.state==='pulse',double=b.current.id==='surge';
  const first=b.until,last=double&&!second?first+.32:first;
  const coversFirst=s.guardUntil+.00001>=first,coversAll=s.guardUntil+.00001>=last;
  const now=s.guardReady<=s.time&&!coversFirst&&first-s.time<=s.mode.guardCue;
  return {kind:b.current.id,beat:second?2:1,beats:double?2:1,first,last,coversFirst,coversAll,now,locked:!coversFirst&&s.guardReady>first};
 }
 // Input hints, not automated actions. First-time players get .18 s more
 // warning; this stays inside one legal guard even for the second surge hit.
 function prompts(s){
  const b=s.boss,t=s.time,warning=bossWarning(s),active=s.phase==='waves'||s.phase==='boss';
  if(!active)return {guard:false,break:false};
  return {
   guard:s.guardReady<=t&&(warning?.now||
    s.targets.some(e=>(e.hp>0&&e.shield&&e.pulseAt>t&&e.pulseAt-t<=.64&&s.guardUntil<e.pulseAt)||
     (e.range>.925&&e.next<=t+.22))),
   break:s.breakReady<=t&&((b?.state==='open'&&s.charge>0)||
    !!breakTarget(s))
  };
 }
 function action(s,key){
  if(!s||!['waves','boss'].includes(s.phase))return false;
  if(key==='guard'&&s.time>=s.guardReady){
   s.guardReady=s.time+5.6;s.guardUntil=s.time+1.14;log(s,'guard');return true;
  }
  if(key==='break'&&s.time>=s.breakReady){
   const b=s.boss;
   if(b&&b.state==='open'&&s.charge>0){s.charge--;b.hp-=44;s.breakReady=s.time+5.4;log(s,'lance',{target:'relay',damage:44,stance:s.stance});link(s,'relay');return true;}
   const t=breakTarget(s);
   if(t){
    for(const e of s.targets){
     if(e.hp<=0||e.rushStart||e.range<.17||covering(s,e)!==t)continue;
     e.rushStart=s.time+cutterRush.windup;e.rushUntil=e.rushStart+cutterRush.run;
     log(s,'cutter-brace',{id:e.id,lane:e.lane,until:e.rushStart});
    }
    if(t.pulseAt>s.time){log(s,'screen-cancel',{id:t.id});t.pulseAt=0;}
    t.shield=false;t.stunUntil=s.time+2.3;s.breakReady=s.time+5.4;log(s,'shatter',{target:t.id});link(s,t.id);return true;
   }
  }
  return false;
 }
 function hurt(s,damage,source,braceable=true,recharge=true,guardCap=4){
  const saved=braceable&&s.time<=s.guardUntil;
  if(saved){const prior=s.charge;if(recharge)s.charge=Math.min(2,s.charge+1);log(s,'deflect',{source,chargeGained:s.charge-prior});}
  const shield=gearPower(s,'impactGuard');
  const dealt=saved?Math.max(1,Math.min(guardCap,damage)-shield):damage;
  const relief=Math.min(guardCap,damage)-dealt;
  if(saved&&relief>0)log(s,'guard-relief',{source,damage:relief});
  s.hp=Math.max(0,s.hp-dealt);s.enemyLastHit=source;log(s,'hurt',{dealt,source});
  if(!s.hp){s.phase='lost';log(s,'lost',{source});}
 }
 function minion(s,q){
  const [,kind,lane,formation]=q,b=normal[kind];
  const e={kind,lane,id:++s.id,hp:b.hp,range:0,shield:kind==='bulwark',next:0,stunUntil:0,formation};
  s.targets.push(e);log(s,'spawn',{id:e.id,kind,lane});
 }
 function bossBeat(s){
  const b=s.boss;
  if(b.hp<=0&&!s.killAt){
   s.killAt=s.time;s.endingAt=s.time+2.3;s.phase='collapse';log(s,'collapse');return;
  }
  const rage=b.hp<=b.max*.38;
  if(rage&&!b.rage){b.rage=true;log(s,'phase-two');}
  if(s.time<b.until)return;
  if(b.state==='closed'){
   const spec=tracks[s.mode.depth===2?(b.rage?[2,0,1][b.index%3]:[2,1,0][b.index%3]):b.rage?(b.index%2?1:2):b.index%2];b.current=spec;b.state='tell';
   b.until=s.time+spec.prepare;log(s,'tell',{kind:spec.id,until:b.until});
  }else if(b.state==='tell'||b.state==='pulse'){
   const spec=b.current,double=spec.id==='surge',second=b.state==='pulse';
   log(s,'release',{kind:spec.id,pulse:second?2:1});
   hurt(s,double?(second?15:20):spec.damage,spec.id,true,!second);if(s.phase==='lost')return;
   if(double&&!second){b.state='pulse';b.until=s.time+.32;return;}
   b.state='open';b.until=s.time+spec.recover;log(s,'open',{kind:spec.id,until:b.until});
  }else{
   b.index++;b.state='closed';b.until=s.time+(b.rage?2.18:2.75);log(s,'seal');
  }
 }
 function screenLead(s,unit){
  if(unit.kind!=='cutter'||!unit.formation)return null;
  return s.targets.find(e=>e.formation===unit.formation&&e.kind==='bulwark'&&e.lane===unit.lane&&
    e.shield&&e.hp>0&&e.range>=unit.range)||null;
 }
 function covering(s,unit){
  const lead=screenLead(s,unit);
  return lead&&lead.range-unit.range<=.28?lead:null;
 }
 function autofire(s){
  if(s.time<s.nextShot)return;
  if(s.phase==='waves'){
   const t=s.targets.filter(e=>e.range>=.17).sort((a,b)=>(a.shield-b.shield)||b.range-a.range)[0];
   if(t){
    s.nextShot=s.time+.56;s.aim=t.id;track(s,t.lane);
    const cover=covering(s,t), struck=cover||t;
    const n=struck.shield?3:13+s.gear.weapon;struck.hp-=n;
    log(s,struck.shield?'ricochet':'bolt',{target:struck.id,damage:n,stance:s.stance,enhanced:!struck.shield&&s.gear.weapon>0,weaponBonus:struck.shield?0:s.gear.weapon,...(cover?{covered:t.id}:{})});
    const echo=gearPower(s,'echoBounce');
    if(echo&&!struck.shield){
     const other=s.targets.find(e=>e!==t&&e.hp>0&&!e.shield&&!covering(s,e)&&Math.abs(t.range-e.range)<.18);
     if(other){other.hp-=echo;log(s,'relic-echo',{from:t.id,target:other.id,damage:echo});}
    }
   }
  }else if(s.phase==='boss'){
   const b=s.boss,open=b.state==='open';
   const relic=gearPower(s,'bossImpact');s.nextShot=s.time+.49;s.aim='relay';
   const n=open?25+s.gear.weapon+relic:5;b.hp-=n;
   log(s,open?'weak-hit':'ricochet',{target:'relay',damage:n,stance:s.stance,enhanced:open&&(relic+s.gear.weapon)>0,weaponBonus:open?s.gear.weapon:0,relicBonus:open?relic:0});
  }
 }
 function step(s,input){
  if(!s||['won','lost'].includes(s.phase))return false;
  s.frames++;s.time=Number((s.frames*tick).toFixed(4));
  if(s.frames>=length){s.phase='lost';s.enemyLastHit='timeout';log(s,'lost',{source:'timeout'});return false;}
  if(input)action(s,input);
  if(s.phase==='waves'||s.phase==='boss')supportBeat(s);
  if(s.phase==='waves'){
   const lead=s.mode.depth===2?buried:waves;
   while(s.s<lead.length&&lead[s.s][0]<=s.time)minion(s,lead[s.s++]);
   autofire(s);
   for(const e of s.targets){
    if(e.hp<=0){s.foesDown++;log(s,'wreck',{id:e.id,kind:e.kind,lane:e.lane,range:e.range,shield:e.shield,formation:e.formation,side:e.side});continue;}
    const n=normal[e.kind];
    if(e.stunUntil>s.time)continue;
    const pace=screenLead(s,e);
    const limit=pace?Math.max(e.range,pace.range-.14):1;
    const coiled=e.rushStart>s.time,lunging=!coiled&&e.rushUntil>s.time;
    if(lunging&&!e.rushLogged){e.rushLogged=true;log(s,'cutter-lunge',{id:e.id,lane:e.lane,range:e.range});}
    if(e.rushStart){
     // Within-lane sidestep clears the exposed carrier without changing lane identity.
     const off=coiled?Math.min(1,1-(e.rushStart-s.time)/cutterRush.windup):
      lunging?1:Math.max(0,1-(s.time-e.rushUntil)/.34);
     e.side=(e.lane===0?-1:1)*Math.round(47*off);
    }
    const speed=coiled?0:lunging?n.speed*cutterRush.multiplier:n.speed;
    e.range=Math.min(limit,e.range+speed*tick);
    if(e.kind==='bulwark'&&e.formation&&e.shield&&!e.pulseUsed&&e.range>=screenPulse.range){
     e.pulseUsed=true;e.pulseAt=s.time+screenPulse.windup;
     log(s,'screen-tell',{id:e.id,until:e.pulseAt,lane:e.lane});
    }
    if(e.shield&&e.pulseAt>0&&s.time>=e.pulseAt){
     e.pulseAt=0;log(s,'screen-impact',{id:e.id,lane:e.lane,range:e.range});
     // Only district boss and direct melee supply stored counter-charge.
     hurt(s,screenPulse.damage,'bulwark-pulse',true,false,2);
     if(s.phase==='lost')return false;
    }
    if(e.range>=.96&&s.time>=e.next){e.next=s.time+n.interval;log(s,'enemy-strike',{id:e.id,kind:e.kind,lane:e.lane,range:e.range,side:e.side});hurt(s,n.damage,e.kind);if(s.phase==='lost')return false;}
   }
   s.targets=s.targets.filter(e=>e.hp>0);
   if(s.s===lead.length&&!s.targets.length){s.phase='intro';s.introAt=s.time;track(s,null);log(s,'intro');}
  }else if(s.phase==='intro'&&s.time>=s.introAt+2.6){
   s.boss={hp:s.mode.bossHp,max:s.mode.bossHp,rage:false,index:0,state:'closed',until:s.time+2.5,current:null};
   s.phase='boss';log(s,'boss');
  }else if(s.phase==='boss'){autofire(s);bossBeat(s);}
  else if(s.phase==='collapse'&&s.time>=s.endingAt){s.phase='won';log(s,'won');}
  const delta=s.goal-s.stance;s.stance+=Math.sign(delta)*Math.min(Math.abs(delta),.16);
  return !['won','lost'].includes(s.phase);
 }
 return Object.freeze({create,step,action,prompts,covering,breakTarget,screenThreat,bossWarning,tick,spec,threatCount:waves.length});
});
