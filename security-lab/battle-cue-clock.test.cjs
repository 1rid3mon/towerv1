'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const ui=fs.readFileSync(require.resolve('../ui.js'),'utf8').split('function toggleBattleSfx()')[0];

test('battle sounds respect a zero clock and do not pile up while suspended',async()=>{
 let oscillator=0,noise=0,resume=0,release;
 const level=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
 const node=()=>({connect(){},disconnect(){},start(){},stop(){}});
 const audio={state:'running',currentTime:0,
  createOscillator(){oscillator++;return {...node(),frequency:level()};},
  createBufferSource(){noise++;return node();},
  createGain(){return {...node(),gain:level()};},
  createBiquadFilter(){return {...node(),frequency:level(),Q:level()};},
  resume(){resume++;return new Promise(resolve=>{release=resolve;});}};
 const sandbox=vm.createContext({audio,document:{addEventListener(){}},localStorage:{getItem(){return null;}}});
 vm.runInContext(ui+'\nbattleAudioContext=audio;battleAudioUnlocked=true;battleMasterGain={};battleNoiseBuffer={};',sandbox);
 const fire=(kind,times)=>{for(let i=0;i<times;i++) sandbox.playBattleCue(kind);};
 fire('shot',100);
 assert.deepEqual([oscillator,noise,resume],[2,1,0]);
 audio.currentTime=.02;fire('shot',10);assert.equal(oscillator,2);
 audio.state='suspended';fire('shot',100);fire('bossKill',100);
 assert.deepEqual([oscillator,noise,resume],[2,1,1]);
 audio.state='running';release();await new Promise(setImmediate);
 audio.currentTime=.08;fire('shot',1);
 assert.deepEqual([oscillator,noise,resume],[4,2,1]);
});
