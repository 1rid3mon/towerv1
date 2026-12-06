const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createDirector}=require('../fx-director.js');
const {createSoundMixer,makeMaterial,playFoley,stopBattleFoley}=require('../command-sounds.js');

function fixture(){
 const log=new Map();
 const notes=[],buffers=[],stopped=[];
 const doc={hidden:false,addEventListener:(name,fn)=>log.set(name,fn)};
 let count=0, time=0,battle=true;
 class Audio {
  constructor(){count++;this.currentTime=1;this.state='running';this.sampleRate=48000;this.destination={};}
  createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
  createBuffer(c,n){const samples=new Float32Array(n);return {n,getChannelData:()=>samples};}
  createBufferSource(){
   return {connect(){},disconnect(){},start(){buffers.push(this.buffer.n);},stop(){stopped.push(this.buffer.n);}};
  }
  createOscillator(){
   return {frequency:{},connect(){},disconnect(){},start(at){notes.push({f:this.frequency.value,at,type:this.type});},stop(){}};
  }
 }
 const mixer=createSoundMixer({host:{document:doc,AudioContext:Audio},now:()=>time,battleAllowed:()=>battle});
 return {doc,log,mixer,notes,buffers,stopped,Audio,advance:ms=>time+=ms,battle:value=>battle=value,contextCount:()=>count};
}
test('opt-in navigation and gameplay sounds require a gesture, with separate toggles',()=>{
 const {doc,log,mixer,notes,buffers,stopped,advance,battle,contextCount}=fixture();
 mixer.setEnabled(true);
 assert.equal(mixer.play('tap'),false);
 assert.equal(mixer.play('crate'),false);
 assert.equal(contextCount(),0);
 log.get('pointerdown')();
 assert.equal(mixer.play('tap'),true);
 advance(170);
 battle(false);
 assert.equal(mixer.play('crate'),false);
 assert.equal(mixer.play('tap'),true);
 battle(true);
 mixer.setEnabled(false);
 assert.equal(mixer.play('tap'),false);
 advance(410);
 assert.equal(mixer.play('crate',{rare:true}),true);
 assert.deepEqual(buffers,[1633,1633,25920],'two mechanical taps and a crate buffer; no sine-wave chirp');
 assert.deepEqual(stopped,[1633,1633],'muting navigation also stops its in-progress foley');
 assert.deepEqual(notes,[]);
 doc.hidden=true;
 advance(900);
 assert.equal(mixer.play('crate'),false);
 assert.equal(contextCount(),1);
 stopBattleFoley();
});
test('high-density coin attempts emit at most three short clicks in the first second',()=>{
 const {log,mixer,notes,buffers,advance}=fixture();
 log.get('keydown')();
 for(let i=0;i<100;i++){mixer.play('collect');advance(10);}
 assert.equal(notes.length,0);
 assert.deepEqual(buffers,[2784,2784,2784]);
 stopBattleFoley();
});
test('crate sound has its own reveal even immediately after a coin or tap',()=>{
 const {log,mixer,notes,buffers,advance}=fixture();
 log.get('pointerdown')();mixer.setEnabled(true);
 assert.equal(mixer.play('collect'),true);
 advance(5);assert.equal(mixer.play('crate'),true);
 advance(30);assert.equal(mixer.play('tap'),false);
 assert.deepEqual(notes,[]);
 assert.deepEqual(buffers,[2784,19824]);
 stopBattleFoley();
});
test('one arrival frame credits every drop, but draws one ripple and one sound',()=>{
 let now=0;
 const fx=createDirector({clock:()=>now});
 let value=0,arcs=0;
 const original=globalThis.TowerCommandSounds;
 const played=[];
 globalThis.TowerCommandSounds={play:name=>{played.push(name);}};
 try{
  fx.on('collected',drop=>value+=drop.value);
  fx.emit('enemyKill',{x:5,y:5,gold:3,crystals:2});
  fx.emit('enemyKill',{x:5,y:5,gold:4,crystals:0});
  fx.pickAt(5,5);fx.updateVisuals(.01,{x:5,y:5});
  fx.beginFrame();fx.drawHalos({save(){},restore(){},beginPath(){},stroke(){},arc(){arcs++;}});
  assert.equal(value,9);assert.equal(arcs,1);assert.deepEqual(played,['crystal']);
  now=25;fx.emit('enemyKill',{x:5,y:5,gold:1});
  fx.pickAt(5,5);fx.updateVisuals(.01,{x:5,y:5});
  assert.equal(value,10);assert.deepEqual(played,['crystal']);
  assert.equal(fx.dropCount,0);
 }finally{globalThis.TowerCommandSounds=original;}
});

test('dense textures retain a 10-voice ceiling and make room for a boss cue',()=>{
 const {Audio,buffers,stopped}=fixture(),ctx=new Audio();
 try{
  for(let i=0;i<10;i++)assert.ok(playFoley(ctx,ctx.destination,'shot',true));
  assert.equal(playFoley(ctx,ctx.destination,'shot',true),false);
  assert.ok(playFoley(ctx,ctx.destination,'boss',true));
  assert.equal(stopped.length,1,'boss evicts exactly one low-priority shot');
  assert.equal(buffers.length,11,'10 initial plus the boss replacing a shot');
 }finally{stopBattleFoley();}
});
test('deterministic dry sound leaves headroom and prioritizes the boss over automatic shot noise',()=>{
 const measure=key=>{
  const pcm=makeMaterial(key,48000);
  const peak=pcm.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
  const rms=Math.sqrt(pcm.reduce((p,x)=>p+x*x,0)/pcm.length);
  return {peak:20*Math.log10(peak),rms:20*Math.log10(rms)};
 };
 const shot=measure('shot'),boss=measure('boss'),crate=measure('crate');
 assert.ok(shot.peak<-20&&boss.peak<-10&&crate.peak<-12);
 assert.ok(boss.rms-shot.rms>=7,'boss has at least 7 dB dry energy separation over shot');
 assert.ok(measure('ui').peak<-26,'button tap does not compete with combat');
});
test('boss payout uses a small cluster and keeps credited currency exact',()=>{
 const fx=createDirector();
 const value={gold:100,crystal:7};
 fx.emit('enemyKill',{x:120,y:120,boss:true,gold:value.gold,crystals:value.crystal});
 assert.ok(fx.dropCount>0&&fx.dropCount<=6,'no fountain of particles');
 assert.equal(fx.displayValue('gold',value.gold),0);
 for(let i=0;i<30;i++)fx.updateVisuals(.1,{x:2,y:2});
 assert.equal(fx.dropCount,0);
 assert.equal(fx.displayValue('gold',value.gold),value.gold);
 assert.equal(fx.displayValue('crystal',value.crystal),value.crystal);
});

test('radio has independent opt-in, rate limit, gesture and immediate mute',()=>{
 const {doc,log,mixer,notes,buffers,stopped,advance,battle,contextCount}=fixture();
 battle(false);
 mixer.setRadioEnabled(true);
 assert.equal(mixer.playRadio('boss'),false);
 assert.equal(contextCount(),0);
 log.get('pointerdown')();
 assert.equal(mixer.playRadio('boss'),true);
 assert.equal(mixer.playRadio('boss'),false);
 assert.equal(mixer.play('tap'),false);
 assert.equal(mixer.play('crate'),false);
 mixer.setEnabled(true);
 assert.equal(mixer.play('warning'),true);
 mixer.setRadioEnabled(false);
 assert.equal(stopped.length,1,'only the active radio buffer stopped');
 advance(660);
 assert.equal(mixer.playRadio('boss'),false);
 assert.equal(mixer.play('tap'),true);
 mixer.setRadioEnabled(true);
 doc.hidden=true;log.get('visibilitychange')();
 assert.equal(stopped.length,buffers.length);
 assert.equal(mixer.playRadio('boss'),false);
 assert.equal(contextCount(),1);
 assert.deepEqual(notes,[]);
});
test('console and radio cues are short quiet material buffers, not pitched sequences',()=>{
 for(const key of ['consoleWarning','consoleConfirm','radioTap','radioDiscover','radioBoss','radioClear']){
  const pcm=makeMaterial(key,48000);
  assert.ok(pcm.length>2400&&pcm.length<=12000,key);
  const peak=pcm.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
  assert.ok(peak>.015&&peak<.10,key+' '+peak);
 }
});

test('the recorded foley pack has bounded finite peaks and clean ends at device sample rates',()=>{
 const cues=['shot','impact','enemyDown','armorImpact','guardImpact','critical','towerHit','wave','criticalWave','clear','reward','boss','bossKill','upgrade','ui',
  'collect','crystal','titanLoad','titanImpact','consoleConfirm','consoleWarning','radioTap','radioDiscover','radioBoss','radioClear','crate','crateRare'];
 for(const rate of [44100,48000]){
  const starts=new Set();
  for(const name of cues){
   const pcm=makeMaterial(name,rate);
   assert.ok(pcm.length<=Math.ceil(.54*rate),name);
   let peak=0,rms=0;
   for(const x of pcm){peak=Math.max(peak,Math.abs(x));rms+=x*x;}
   assert.ok(peak>=.035&&peak<=.25&&rms>0,name);
   assert.equal(Math.abs(pcm[0]),0,name);
   assert.equal(Math.abs(pcm.at(-1)),0,name);
   if(name!=='crateRare')starts.add(pcm.slice(0,2048).map(v=>Math.round(v*32767)).join(','));
  }
  assert.equal(starts.size,cues.length-1,'unrelated cues use distinct onsets');
  const shape=key=>{
   const start=makeMaterial(key,rate).slice(0,1200);
   const max=Math.max(...start.map(Math.abs));
   return start.map(x=>Math.round(x*1000/max));
  };
  assert.deepEqual(shape('crate'),shape('crateRare'),'rare and regular crates share the same physical first latch');
 }
});

test('forge cue is short recorded foley with isolated opt-in and debounce',()=>{
 const {log,mixer,buffers,notes,advance,battle}=fixture();
 assert.equal(mixer.play('forge'),false);
 log.get('pointerdown')();battle(false);
 assert.equal(mixer.play('forge'),false,'console opt-in is independent of gameplay audio');
 mixer.setEnabled(true);
 assert.equal(mixer.play('forge'),true);
 assert.equal(mixer.play('forge'),false,'same result cannot stack a second cue');
 assert.deepEqual(buffers,[13920]);
 assert.deepEqual(notes,[],'no oscillator layer');
 const sample=makeMaterial('forge',48000);
 assert.equal(sample[0],0);assert.equal(sample.at(-1),0);
 assert.ok(Math.max(...sample.map(Math.abs))<.10);
 advance(400);mixer.setEnabled(false);assert.equal(mixer.play('forge'),false);
});


test('Mekik follow-up is its own finite recorded material, not the loot chime',()=>{
 const cue=makeMaterial('mekikPulse',48000), crystal=makeMaterial('crystal',48000);
 assert.ok(cue&&cue.length>crystal.length);
 assert.ok(cue.every(n=>Number.isFinite(n)&&Math.abs(n)<.11));
 assert.ok(cue.some(n=>Math.abs(n)>.09));assert.equal(cue[0],0);assert.equal(cue.at(-1),0);
});

test('important combat cues briefly duck even active textures without muting the console',()=>{
 const {Audio,stopped}=fixture(),ctx=new Audio(),steps=[];
 ctx.createGain=()=>({
  gain:{value:1,cancelScheduledValues(t){steps.push(['cancel',t]);},
   setValueAtTime(v,t){steps.push(['set',v,t]);},
   linearRampToValueAtTime(v,t){steps.push(['ramp',v,t]);}},
  connect(){},disconnect(){}
 });
 try{
  assert.equal(playFoley(ctx,ctx.destination,'shot',true),true);
  assert.equal(playFoley(ctx,ctx.destination,'consoleConfirm',false),true);
  assert.deepEqual(steps,[]);
  assert.equal(playFoley(ctx,ctx.destination,'boss',true),true);
  const rounded=steps.map(event=>event.map(value=>typeof value==='number'?Math.round(value*100)/100:value));
  assert.deepEqual(rounded,[['cancel',1],['set',1,1],['ramp',.24,1.02],['set',.24,1.14],['ramp',1,1.21]]);
  assert.equal(stopped.length,0,'subdued textures fade instead of cutting');
 }finally{stopBattleFoley();}
});
