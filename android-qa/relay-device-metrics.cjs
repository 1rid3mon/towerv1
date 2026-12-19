(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else api.mount(root.document);
})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 const limitMs=20000,maxSamples=12000;
 function create(){
  let previous=null,elapsed=0,history=[],over100=0;
  function frame(t,active){
   if(!active||!Number.isFinite(t)){previous=null;return null;}
   if(previous===null){previous=t;return null;}
   const delta=t-previous;previous=t;
   if(delta<=0||history.length>=maxSamples)return null;
   elapsed+=delta;history.push(delta);if(delta>=100)over100++;
   return elapsed>=limitMs?report():null;
  }
  function report(){
   if(!history.length)return null;
   const ordered=history.slice().sort((a,b)=>a-b);
   const rank=Math.max(0,Math.ceil(ordered.length*.95)-1);
   return {fps:history.length*1000/elapsed,p95:ordered[rank],over100,count:history.length,elapsed};
  }
  return {frame,report};
 }
 function mount(doc){
  const arena=doc.querySelector('#relay-pilot'), cover=doc.querySelector('#relay-pilot .cover > div');
  if(!arena||!cover)return;
  const toggle=doc.createElement('button'),note=doc.createElement('p');
  const withdrawal=arena.querySelector('.relay-exit-confirm');
  toggle.type='button';toggle.dataset.qaMetrics='';toggle.setAttribute('aria-pressed','false');
  toggle.textContent='Kare ölçümünü aç · 20 sn';note.hidden=true;note.dataset.qaMetricsResult='';note.setAttribute('role','status');
  cover.append(toggle,note);
  let armed=false,meter=null,result=null,wasFighting=false;
  const format=(value,digits)=>new Intl.NumberFormat('tr-TR',{maximumFractionDigits:digits}).format(value);
  function showResult(value){
   note.hidden=false;
   if(!value||value.elapsed<1500){
    note.textContent='Ölçüm için savaşta biraz daha kal.';return;
   }
   const prefix=value.elapsed<limitMs?'Kısa örnek':'20 sn ölçüm';
   note.textContent=prefix+' · '+format(value.fps,1)+' kare/sn · P95 '+format(value.p95,1)+' ms · '+value.over100+' uzun kare';
  }
  toggle.addEventListener('click',()=>{
   armed=!armed;toggle.setAttribute('aria-pressed',String(armed));result=null;meter=null;
   toggle.textContent=armed?'Kare ölçümü hazır · Sahaya in':'Kare ölçümünü aç · 20 sn';
   note.hidden=!armed;note.textContent=armed?'Sonuç savaş bitince gösterilir.':'';
  });
  function tick(t){
   const fight=arena.dataset.state==='fight';
   if(armed&&fight&&!wasFighting){meter=create();result=null;note.hidden=true;}
   if(armed&&fight&&meter&&!result){
    result=meter.frame(t,!doc.hidden&&!withdrawal?.open);
   }
   if(armed&&!fight&&wasFighting&&meter)showResult(result||meter.report());
   wasFighting=fight;
   requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
 }
 return {create,mount};
});
