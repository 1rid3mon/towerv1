/* LOST SIGNAL procedural UI cues: no assets, network, autoplay or gameplay RNG. */
(function(root,factory){
 'use strict';
 const audio=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=audio;
 else root.TowerCommandSounds=audio;
})(typeof window!=='undefined'?window:globalThis,function(root){
 'use strict';
 // [frequency, start, duration, gain, waveform]. Taps/rewards sit well under combat.
 const cues={
  tap:{gap:130,notes:[[460,0,.032,.006,'sine']]},
  collect:{gap:360,battle:true,notes:[[740,0,.061,.010,'sine']]},
  crystal:{gap:420,battle:true,notes:[[661,0,.07,.012,'sine'],[990,.04,.09,.011,'triangle']]},
  confirm:{gap:170,priority:1,notes:[[392,0,.07,.014,'sine'],[588,.065,.10,.015,'triangle']]},
  warning:{gap:520,priority:2,notes:[[300,0,.11,.018,'triangle'],[214,.08,.14,.016,'triangle']]},
  boss:{gap:780,battle:true,priority:3,notes:[[132,0,.17,.023,'triangle'],[99,.105,.24,.022,'sine']]},
  discover:{gap:600,priority:2,notes:[[440,0,.07,.012,'sine'],[587,.051,.11,.015,'triangle'],[784,.12,.15,.012,'sine']]},
  crate:{gap:560,battle:true,priority:3,notes:[[164,0,.047,.015,'triangle'],[440,.055,.085,.019,'sine'],[622,.121,.11,.020,'triangle'],[831,.189,.15,.015,'sine']]}
 };
 const rareNote=[1109,.245,.18,.010,'sine'];
 const browserBattlePreference=()=>typeof battleSfxEnabled==='undefined'||battleSfxEnabled;
 function createSoundMixer({host=root,now=()=>Date.now(),battleAllowed=browserBattlePreference}={}){
  let enabled=false,unlocked=false,ctx=null,lastCollect=-Infinity,collectStep=-1;
  let lastQuiet=-Infinity,quietUntil=-Infinity;
  const recent=Object.create(null),active=new Set();
  const unlock=()=>{unlocked=true;};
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
   if(!enabled)stopIf(voice=>!voice.battle);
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
    if(ctx.state==='suspended')ctx.resume()?.catch?.(()=>{});
    if(priority>=2){
     quietUntil=Math.max(quietUntil,stamp+(name==='crate'?410:300));
     stopIf(voice=>voice.priority===0);
    }else if(priority)quietUntil=Math.max(quietUntil,stamp+180);
    else if(name==='collect'||name==='crystal')lastQuiet=stamp;
    const step=name==='collect'?Math.min(3,nextCollectStep(stamp)):0;
    const notes=name==='crate'&&options?.rare===true?[...cue.notes,rareNote]:cue.notes;
    const start=ctx.currentTime+.01;
    for(const [freq,offset,dur,volume,wave] of notes){
     if(active.size>=18)break;
     const osc=ctx.createOscillator(),gain=ctx.createGain(),at=start+offset;
     const voice={osc,gain,priority,battle:cue.battle===true};
     osc.type=wave;
     osc.frequency.value=freq*2**(step/12);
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
 return Object.freeze({...mixer,createSoundMixer});
});
