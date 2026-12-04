/* LOST SIGNAL sound cues and original material foley. No network, autoplay or gameplay RNG. */
(function(root,factory){
 'use strict';
 const audio=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=audio;
 else root.TowerCommandSounds=audio;
})(typeof window!=='undefined'?window:globalThis,function(root){
 'use strict';
 // [frequency, start, duration, gain, waveform]. Taps/rewards sit well under combat.
 const cues={
  tap:{gap:130,foley:'ui'},
  collect:{gap:360,battle:true,foley:'collect'},
  crystal:{gap:420,battle:true,foley:'crystal'},
  confirm:{gap:170,priority:1,notes:[[392,0,.07,.014,'sine'],[588,.065,.10,.015,'triangle']]},
  warning:{gap:520,priority:2,notes:[[300,0,.11,.018,'triangle'],[214,.08,.14,.016,'triangle']]},
  boss:{gap:780,battle:true,priority:3,notes:[[132,0,.17,.023,'triangle'],[99,.105,.24,.022,'sine']]},
  discover:{gap:600,priority:2,notes:[[440,0,.07,.012,'sine'],[587,.051,.11,.015,'triangle'],[784,.12,.15,.012,'sine']]},
  crate:{gap:560,battle:true,priority:3,foley:'crate'}
 };

 // [layer, onset, duration, gain, materialHz, decay or sweep]. Layered hand-tuned
 // spring/clack, grit and chassis modes, rather than pitched sequences. Heavy
 // cues intentionally keep midrange content for small phone loudspeakers.
 const foley={
  shot:[['grit',0,.023,.103,1380],['metal',.002,.044,.065,462,65],['body',0,.035,.051,133,.62]],
  impact:[['body',0,.066,.102,181,.58],['grit',.002,.031,.09,710],['metal',.008,.032,.021,330,78]],
  critical:[['body',0,.11,.123,159,.56],['grit',0,.067,.19,1140],['metal',.003,.103,.105,503,45],['grit',.035,.024,.055,1930]],
  towerHit:[['body',0,.16,.156,148,.51],['grit',0,.112,.129,490],['metal',.016,.14,.076,283,30]],
  wave:[['grit',0,.033,.049,1220],['metal',.006,.09,.053,393,44],['metal',.075,.109,.034,471,48]],
  criticalWave:[['body',0,.27,.115,170,.69],['grit',.015,.18,.097,460],['metal',.17,.112,.085,290,22]],
  clear:[['metal',0,.14,.075,356,25],['grit',.003,.073,.039,970],['body',.082,.14,.038,216,.88]],
  reward:[['metal',0,.143,.095,367,24],['grit',.003,.053,.042,1580],['metal',.105,.145,.054,456,29]],
  boss:[['body',0,.44,.22,121,.46],['grit',.017,.28,.139,360],['metal',.04,.31,.089,241,12],['grit',.22,.16,.081,810]],
  bossKill:[['body',0,.30,.207,148,.39],['grit',0,.213,.167,746],['grit',.102,.142,.089,1200],['metal',.155,.22,.07,352,16]],
  upgrade:[['grit',0,.032,.069,1180],['metal',.007,.078,.079,382,47],['metal',.075,.126,.072,545,39]],
  ui:[['grit',0,.021,.03,1140],['metal',.001,.033,.023,318,72]],
  collect:[['metal',0,.058,.044,741,64],['grit',0,.019,.023,1490]],
  crystal:[['metal',0,.118,.059,673,38],['grit',.002,.028,.044,1890]],
  crate:[['grit',0,.038,.181,1050],['metal',.001,.078,.111,297,53],['grit',.069,.16,.121,830],['body',.10,.20,.128,136,.63],['metal',.183,.23,.118,469,23]],
  crateRare:[['grit',0,.038,.181,1050],['metal',.001,.078,.111,297,53],['grit',.069,.16,.121,830],['body',.10,.20,.128,136,.63],['metal',.183,.23,.118,469,23],['metal',.24,.30,.061,594,18]]
 };
 const weight={impact:0,shot:0,collect:0,crystal:0,ui:0,wave:1,clear:1,reward:1,upgrade:1,
  towerHit:2,critical:2,criticalWave:2,boss:3,bossKill:3,lootbox:3,crate:3,crateRare:3};
 const materials=new WeakMap(), foleyVoices=new Set();
 function makeMaterial(key,sampleRate){
  if(!Object.hasOwn(foley,key)&&key!=='lootbox')return null;
  const recipe=foley[key==='lootbox'?'crate':key];
  if(!recipe)return null;
  const out=new Float32Array(Math.ceil(sampleRate*Math.max(...recipe.map(([,at,d])=>at+d))));
  let rng=0x17ad6c47;
  for(const c of key)rng=(Math.imul(rng,31)+c.charCodeAt(0))>>>0;
  const tau=2*Math.PI;
  for(const [type,offset,d,volume,hz,shape] of recipe){
   const start=Math.round(offset*sampleRate);
   const length=Math.min(out.length-start,Math.round(d*sampleRate));
   const low=1-Math.exp(-tau*hz/sampleRate);
   const mid=1-Math.exp(-tau*(hz*.23)/sampleRate);
   let phase=0,slow=0,fast=0;
   for(let i=0;i<length;i++){
    const t=i/sampleRate;
    const edge=Math.min(1,i/(.0018*sampleRate),(length-1-i)/(.013*sampleRate));
    let raw;
    if(type==='grit'){
     rng=(Math.imul(rng,1664525)+1013904223)>>>0;
     const noise=rng/2147483648-1;
     fast+=low*(noise-fast);slow+=mid*(noise-slow);
     raw=2.3*(fast-slow)*Math.exp(-3.8*t/d)*(1+.22*Math.sin(tau*39*t));
    }else if(type==='body'){
     phase+=tau*hz*(shape+(1-shape)*Math.exp(-5*t/d))/sampleRate;
     raw=(.74*Math.sin(phase)+.20*Math.sin(phase*2)+.06*Math.sin(phase*3))*Math.exp(-4*t/d);
    }else{
     phase+=tau*hz/sampleRate;
     raw=(.5*Math.sin(phase)+.31*Math.sin(phase*1.419)*Math.exp(-14*t)+.19*Math.sin(phase*2.316)*Math.exp(-23*t))*Math.exp(-shape*t);
    }
    out[start+i]+=raw*edge*volume;
   }
  }
  return out;
 }
 function evict(voice){
  foleyVoices.delete(voice);
  try{voice.source.stop();}catch{}
  try{voice.source.disconnect();}catch{}
 }
 function stopBattleFoley(){for(const voice of foleyVoices)if(voice.battle)evict(voice);}
 function playFoley(ctx,destination,key,battle=false,variation){
  if(!ctx||ctx.state!=='running'||!Object.hasOwn(weight,key))return false;
  try{
   const priority=weight[key];
   if(foleyVoices.size>=10){
    const low=[...foleyVoices].find(v=>v.priority<priority);
    if(!low)return false;
    evict(low);
   }
   let bank=materials.get(ctx);
   if(!bank){bank=new Map();materials.set(ctx,bank);}
   let buffer=bank.get(key);
   if(!buffer){
    const data=makeMaterial(key,ctx.sampleRate);
    buffer=ctx.createBuffer(1,data.length,ctx.sampleRate);
    buffer.getChannelData(0).set(data);
    bank.set(key,buffer);
   }
   const source=ctx.createBufferSource();
   source.buffer=buffer;
   // Rate changes add small mechanical variation without touching the game RNG.
   if(source.playbackRate&&(key==='shot'||key==='impact'||key==='collect')){
    source.playbackRate.value=[1,.973,1.018,.989][(variation??Math.floor(ctx.currentTime*997))%4];
   }
   source.connect(destination);
   const voice={source,battle,priority,ctx};
   source.onended=()=>{foleyVoices.delete(voice);try{source.disconnect();}catch{}};
   source.start();
   foleyVoices.add(voice);
   return true;
  }catch{return false;}
 }

 const browserBattlePreference=()=>typeof battleSfxEnabled==='undefined'||battleSfxEnabled;
 function createSoundMixer({host=root,now=()=>Date.now(),battleAllowed=browserBattlePreference}={}){
  let enabled=false,unlocked=false,ctx=null,resumePending=false,lastCollect=-Infinity,collectStep=-1;
  let lastQuiet=-Infinity,quietUntil=-Infinity;
  const recent=Object.create(null),active=new Set();
  function resumeContext(){
   if(!ctx||ctx.state!=='suspended'||resumePending)return;
   resumePending=true;
   try{Promise.resolve(ctx.resume()).catch(()=>{}).finally(()=>{resumePending=false;});}
   catch{resumePending=false;}
  }
  const unlock=()=>{
   unlocked=true;
   const Audio=host.AudioContext||host.webkitAudioContext;
   if(Audio&&(enabled||battleAllowed())){
    // Open from the actual gesture, not from the delayed crate reveal.
    try{ctx=ctx||new Audio();resumeContext();}catch{}
   }
  };
  host.document?.addEventListener('pointerdown',unlock,{once:true,passive:true});
  host.document?.addEventListener('keydown',unlock,{once:true});
  host.document?.addEventListener('visibilitychange',()=>{
   if(host.document.hidden&&ctx?.state==='running')ctx.suspend?.()?.catch?.(()=>{});
  });
  function stopIf(predicate){
   for(const voice of active)if(predicate(voice)){
    try{voice.osc.stop();voice.osc.disconnect();voice.gain.disconnect();}catch{}
    active.delete(voice);
   }
  }
  function setEnabled(value){
   enabled=Boolean(value);
   if(!enabled){
    stopIf(voice=>!voice.battle);
    for(const voice of foleyVoices)if(voice.ctx===ctx&&!voice.battle)evict(voice);
   }
   return enabled;
  }
  function nextCollectStep(time){
   collectStep=time-lastCollect>=600?0:Math.min(7,collectStep+1);
   lastCollect=time;
   return collectStep;
  }
  function play(name,options={}){
   const cue=Object.prototype.hasOwnProperty.call(cues,name)?cues[name]:null;
   if(!cue||!unlocked||host.document?.hidden) return false;
   if(cue.battle?!battleAllowed():!enabled)return false;
   const stamp=now(),priority=cue.priority||0;
   if(stamp-(recent[name]??-Infinity)<cue.gap||(!priority&&(stamp<quietUntil||stamp-lastQuiet<300)))return false;
   const Audio=host.AudioContext||host.webkitAudioContext;
   if(!Audio)return false;
   try{
    ctx=ctx||new Audio();
    if(ctx.state==='suspended'){
     resumeContext();
     return false; // Do not enqueue on a stopped audio clock.
    }
    if(priority>=2){
     quietUntil=Math.max(quietUntil,stamp+(name==='crate'?410:300));
     stopIf(voice=>voice.priority===0);
    }else if(priority)quietUntil=Math.max(quietUntil,stamp+180);
    else if(name==='collect'||name==='crystal')lastQuiet=stamp;
    if(cue.foley){
     const ok=playFoley(ctx,ctx.destination,name==='crate'&&options?.rare===true?'crateRare':cue.foley,cue.battle===true,name==='collect'?nextCollectStep(stamp):undefined);
     if(ok)recent[name]=stamp;
     return ok;
    }
    const notes=cue.notes;
    const start=ctx.currentTime+.01;
    for(const [freq,offset,dur,volume,wave] of notes){
     if(active.size>=18)break;
     const osc=ctx.createOscillator(),gain=ctx.createGain(),at=start+offset;
     const voice={osc,gain,priority,battle:cue.battle===true};
     osc.type=wave;
     osc.frequency.value=freq;
     gain.gain.setValueAtTime(.0001,at);
     gain.gain.exponentialRampToValueAtTime(volume,at+Math.min(.013,dur*.25));
     gain.gain.exponentialRampToValueAtTime(.0001,at+dur);
     osc.connect(gain);gain.connect(ctx.destination);
     active.add(voice);
     osc.onended=()=>{active.delete(voice);try{osc.disconnect();gain.disconnect();}catch{}};
     osc.start(at);osc.stop(at+dur+.015);
    }
    recent[name]=stamp;
    return true;
   }catch{return false;}
  }
  return Object.freeze({play,setEnabled,isEnabled:()=>enabled,nextCollectStep});
 }
 const mixer=createSoundMixer();
 return Object.freeze({...mixer,createSoundMixer,makeMaterial,playFoley,stopBattleFoley});
});
