const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createDirector}=require('../fx-director.js');
const {createSoundMixer,stopBattleFoley}=require('../command-sounds.js');

function fixture(){
 const log=new Map();
 const notes=[],buffers=[];
 const doc={hidden:false,addEventListener:(name,fn)=>log.set(name,fn)};
 let count=0, time=0,battle=true;
 class Audio {
  constructor(){count++;this.currentTime=1;this.state='running';this.sampleRate=48000;this.destination={};}
  createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
  createBuffer(c,n){const samples=new Float32Array(n);return {n,getChannelData:()=>samples};}
  createBufferSource(){
   return {connect(){},disconnect(){},start(){buffers.push(this.buffer.n);},stop(){}};
  }
  createOscillator(){
   return {frequency:{},connect(){},disconnect(){},start(at){notes.push({f:this.frequency.value,at,type:this.type});},stop(){}};
  }
 }
 const mixer=createSoundMixer({host:{document:doc,AudioContext:Audio},now:()=>time,battleAllowed:()=>battle});
 return {doc,log,mixer,notes,buffers,advance:ms=>time+=ms,battle:value=>battle=value,contextCount:()=>count};
}
test('opt-in navigation and gameplay sounds require a gesture, with separate toggles',()=>{
 const {doc,log,mixer,notes,buffers,advance,battle,contextCount}=fixture();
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
 assert.deepEqual(buffers,[25920],'rare crate uses one layered stereo-safe buffer');
 assert.deepEqual(notes.map(x=>x.f),[460,460]);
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
