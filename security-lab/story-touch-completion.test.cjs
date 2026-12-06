'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'..','story-interior-completion.js'),'utf8');
function fixture(){
 const listeners=new Map(),windowListeners=new Map(),messages=[],timers=[];
 let target,hit,done;
 class ElementMock{
  constructor(id){this.id=id;this.disabled=false;this.clickCount=0;}
  closest(){return this===done?this:null;}
  contains(other){return other===this;}
  click(){this.clickCount++;if(!this.disabled)this.onclick?.();}
  setAttribute(){}
  appendChild(){}
 }
 done=target=hit=new ElementMock('done');
 const doc={addEventListener:(key,fn)=>listeners.set(key,fn),getElementById:id=>id==='done'?done:null,
  elementFromPoint:()=>hit,createElement:()=>new ElementMock('status')};
 const parent={postMessage:(...a)=>messages.push(a)};
 const window={parent,addEventListener:(key,fn)=>windowListeners.set(key,fn)};
 vm.runInNewContext(code,{window,document:doc,Element:ElementMock,location:{origin:'https://story.test',search:''},
  setTimeout:f=>timers.push(f),URLSearchParams,console});
 done.onclick=()=>window.StoryInteriorCompletion.submit({mission:24,type:'lost-signal-interior-mission-complete'});
 return {done,messages,event:(kind,extra={})=>listeners.get(kind)?.({pointerType:'touch',isPrimary:true,pointerId:11,clientX:42,clientY:80,target,...extra}),
  hide(){hit=new ElementMock('overlap');}, replace(){done=new ElementMock('done');}};
}
test('a checked stationary touch can submit when no synthesized click follows',()=>{
 const f=fixture();f.event('pointerdown');f.event('pointerup');
 assert.equal(f.messages.length,1);assert.equal(f.messages[0][0].mission,24);assert.equal(f.done.disabled,true);
 f.done.click();assert.equal(f.messages.length,1);
});
test('drag, cancelled touch, obscured or replaced button do not finish a mission',()=>{
 const f=fixture();f.event('pointerdown');f.event('pointerup',{clientX:60});assert.equal(f.messages.length,0);
 f.event('pointerdown');f.event('pointermove',{clientX:65});f.event('pointerup');assert.equal(f.messages.length,0);
 f.event('pointerdown');f.event('pointercancel');f.event('pointerup');assert.equal(f.messages.length,0);
 f.event('pointerdown');f.hide();f.event('pointerup');assert.equal(f.messages.length,0);
 const g=fixture();g.event('pointerdown');g.replace();g.event('pointerup');assert.equal(g.messages.length,0);
});
test('a second touch cancels the first; click and keyboard activation still work',()=>{
 const f=fixture();f.event('pointerdown');f.event('pointerdown',{pointerId:12,isPrimary:false});f.event('pointerup');assert.equal(f.messages.length,0);
 f.done.click();assert.equal(f.messages.length,1);
});
