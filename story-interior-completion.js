/* Mission completion bridge. Shared by all top-down story episodes. */
(()=>{'use strict';
let awaiting=false;
const button=()=>document.getElementById('done')||document.getElementById('complete');
function status(text){let el=document.getElementById('mission-save-status');
if(!el){el=document.createElement('p');el.id='mission-save-status';el.setAttribute('role','status');document.getElementById('panel')?.appendChild(el)}
el.textContent=text;
}
function submit(payload){
 const btn=button();
 if(!btn||awaiting)return;
 awaiting=true;btn.disabled=true;btn.textContent='KAYDEDİLİYOR…';status('İlerlemen kaydediliyor.');
 try{window.parent.postMessage(payload,location.origin)}
 catch(error){console.error('Story completion message failed',error);retry();return}
 setTimeout(()=>{if(!awaiting)return;retry()},2500);
}
function retry(){
 awaiting=false;const btn=button();
 if(btn){btn.disabled=false;btn.textContent='KAYDI TEKRAR DENE'}
 status('Onay alınamadı. Tekrar deneyebilir veya kayıt olmadan çıkabilirsin.');
 const panel=document.getElementById('panel');
 if(panel&&!document.getElementById('story-finish-exit')){
  const exit=document.createElement('button');exit.id='story-finish-exit';exit.textContent='KAYDETMEDEN ÇIK';
  exit.onclick=()=>window.parent.postMessage({type:'lost-signal-interior-close'},location.origin);panel.appendChild(exit);
 }
}
window.addEventListener('message',event=>{
 if(event.origin!==location.origin||event.source!==window.parent||!event.data)return;
 const type=event.data.type;
 if(type==='lost-signal-interior-save-failed'){retry();return}
 if(type==='lost-signal-interior-save-confirmed'){
  awaiting=false;const btn=button();if(btn){btn.disabled=true;btn.textContent='KAYDEDİLDİ ✓'}
  const args = new URLSearchParams(location.search);
  const start = Number(args.get('episode') || 0);
  const stage = Number(args.get('mission') || 1);
  status(start && stage < start + 2
    ? 'Ara kayıt doğrulandı. Sıradaki aşamaya geçebilirsin.'
    : 'Kayıt doğrulandı. Görev panosuna dönülüyor.');
 }
});
// In touch WebKit an iframe can receive a genuine pointer tap without the
// synthesized click. Keep the normal click/keyboard path and bridge only a
// stationary primary touch on the visible completion button. A drag, a second
// finger, a replaced button or a cancelled gesture must not save a mission.
let touchPress=null;
const fromTarget=event=>event.target instanceof Element?event.target.closest('#done, #complete'):null;
document.addEventListener('pointerdown',event=>{
 if(event.pointerType!=='touch')return;
 if(!event.isPrimary){touchPress=null;return;}
 const btn=fromTarget(event);
 touchPress=btn&&btn===button()&&!btn.disabled
  ?{id:event.pointerId,btn,x:event.clientX,y:event.clientY}:null;
},true);
document.addEventListener('pointermove',event=>{
 const press=touchPress;
 if(press?.id===event.pointerId&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>12)touchPress=null;
},true);
document.addEventListener('pointercancel',event=>{
 if(touchPress?.id===event.pointerId)touchPress=null;
},true);
document.addEventListener('pointerup',event=>{
 const press=touchPress;
 if(event.pointerType!=='touch'||!press||press.id!==event.pointerId)return;
 touchPress=null;
 if(fromTarget(event)!==press.btn||press.btn!==button()||press.btn.disabled||
    Math.hypot(event.clientX-press.x,event.clientY-press.y)>12)return;
 const hit=document.elementFromPoint(event.clientX,event.clientY);
 if(!hit||!press.btn.contains(hit))return;
 press.btn.click();
},true);
// Older/embedded WebKit touchscreen routes may dispatch Touch Events rather
// than Pointer Events. Require the same checked button and a real stationary
// single-touch gesture. The disabled/awaiting latch deduplicates both routes.
let directTouch=null;
document.addEventListener('touchstart',event=>{
 const changed=event.changedTouches;
 if(event.touches.length!==1||changed.length!==1){directTouch=null;return;}
 const point=changed[0],btn=fromTarget(event);
 directTouch=btn&&btn===button()&&!btn.disabled
  ?{id:point.identifier,btn,x:point.clientX,y:point.clientY}:null;
},true);
document.addEventListener('touchmove',event=>{
 const press=directTouch;
 if(!press)return;
 if(event.touches.length!==1){directTouch=null;return;}
 const point=Array.from(event.touches).find(t=>t.identifier===press.id);
 if(!point||Math.hypot(point.clientX-press.x,point.clientY-press.y)>12)directTouch=null;
},true);
document.addEventListener('touchcancel',()=>{directTouch=null;},true);
document.addEventListener('touchend',event=>{
 const press=directTouch;
 directTouch=null;
 if(!press||event.touches.length||event.changedTouches.length!==1)return;
 const point=event.changedTouches[0];
 if(point.identifier!==press.id||fromTarget(event)!==press.btn||press.btn!==button()||
    press.btn.disabled||Math.hypot(point.clientX-press.x,point.clientY-press.y)>12)return;
 const hit=document.elementFromPoint(point.clientX,point.clientY);
 if(hit&&press.btn.contains(hit))press.btn.click();
},true);
window.StoryInteriorCompletion={submit};
})();