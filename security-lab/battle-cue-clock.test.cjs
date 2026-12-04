'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const {playFoley,stopBattleFoley,makeMaterial}=require('../command-sounds.js');
const ui=fs.readFileSync(require.resolve('../ui.js'),'utf8').split('function toggleBattleSfx()')[0];

test('battle textures respect clock zero, have a global voice ceiling and do not queue suspended cues',async()=>{
 let started=0,stopped=0,buffers=0,resume=0,release;
 const seen=[];
 const node=()=>({connect(){},disconnect(){},start(){started++;seen.push(this);},stop(){stopped++;}});
 const audio={state:'running',sampleRate:48000,currentTime:0,
  createBufferSource(){return {...node(),playbackRate:{value:1}};},
  createBuffer(ch,n){buffers++;const data=new Float32Array(n);return {length:n,getChannelData:()=>data};},
  resume(){resume++;return new Promise(resolve=>{release=resolve;});}};
 const sandbox=vm.createContext({audio,window:{TowerCommandSounds:{playFoley}},document:{addEventListener(){}},
  localStorage:{getItem(){return null;}}});
 vm.runInContext(ui+'\nbattleAudioContext=audio;battleAudioUnlocked=true;battleMasterGain={};',sandbox);
 const fire=(kind,times)=>{for(let i=0;i<times;i++)sandbox.playBattleCue(kind);};
 try{
  fire('shot',100);assert.deepEqual([started,buffers,resume],[1,1,0]);
  audio.currentTime=.02;fire('shot',10);assert.equal(started,1);
  audio.state='suspended';fire('shot',100);fire('bossKill',100);
  assert.deepEqual([started,buffers,resume],[1,1,1]);
  audio.state='running';release();await new Promise(setImmediate);
  assert.equal(started,1,'resuming does not replay suspended cues');
  audio.currentTime=.12;fire('shot',1);
  assert.equal(started,1,'closely spaced shots remain throttled');
  audio.currentTime=.20;fire('shot',1);
  assert.deepEqual([started,buffers,resume],[2,1,1],'repeated shots reuse the same baked material');
  for(let i=0;i<20;i++){audio.currentTime+=.20;fire('shot',1);}
  assert.equal(started,10,'ten live foley voices maximum');
  fire('boss',100);assert.deepEqual([started,stopped],[11,1],'boss takes a slot from a short cue');
  audio.currentTime+=.50;sandbox.document.hidden=true;fire('bossKill',1);
  assert.equal(started,11,'does not add sounds in a background tab');
  stopBattleFoley();assert.equal(stopped,11,'mute stops live textures across contexts');
 }finally{for(const source of seen)source.onended?.();}
});

test('industrial foley has distinct short events without clipping or nonfinite samples',()=>{
 const rate=48000,keys=['shot','impact','critical','criticalWave','towerHit','boss','bossKill','crate','crateRare','collect'];
 const pcm=keys.map(k=>makeMaterial(k,rate));
 const lengths=pcm.map(b=>b.length);
 assert.ok(lengths[0]<lengths[1]&&lengths[1]<lengths[2]&&lengths[2]<lengths[3]);
 assert.ok(lengths[7]<lengths[8]&&Math.max(...lengths)<rate*.6);
 for(const buffer of pcm){
  assert.equal(buffer[0],0);assert.equal(buffer.at(-1),0);
  assert.ok(buffer.every(Number.isFinite));
  assert.ok(Math.max(...buffer)>.017&&Math.max(...buffer)<.5);
 }
 assert.deepEqual(makeMaterial('shot',rate),pcm[0],'variation does not depend on simulation RNG');
});
