/* Kör Röle: combat cues aligned to core events. No simulation or scene timing changes. */
(function(root,factory){
 const fx=factory();
 if(typeof module==='object'&&module.exports)module.exports=fx;
 else root.RelayPilotFx=fx;
})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 const TAU=Math.PI*2, MAX_RELEASES=2, HUES={
  sweep:['#352b25','#c39664','#e7c99a'],
  rupture:['#513631','#ac755a','#e9b58a'],
  surge:['#344842','#8eb3a6','#d8e0c3']
 };
 const clamp=(n)=>Math.max(0,Math.min(1,n));
 const valid=(id)=>Object.hasOwn(HUES,id);
 const ellipse=(c,x,y,w,h,rot=0,a=0,b=TAU)=>{c.beginPath();c.ellipse(x,y,w,h,rot,a,b);};
 function polygon(c,points){
  c.beginPath();c.moveTo(...points[0]);
  for(let n=1;n<points.length;n++)c.lineTo(...points[n]);
  c.closePath();
 }
 function segment(c,x,y,X,Y){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();}
 function drawTelegraph(c,s,{x,y,reduced=false}){
  const b=s.boss, id=b?.current?.id;
  if(s.phase!=='boss'||!valid(id)||!['tell','pulse'].includes(b.state))return false;
  const pulse=b.state==='pulse', hues=HUES[id];
  const event=s.events.findLast(e=>e.type==='tell'&&e.kind===id);
  const start=pulse?(s.events.findLast(e=>e.type==='release'&&e.kind===id&&e.pulse===1)?.time??s.time):(event?.time??s.time);
  const p=clamp((s.time-start)/Math.max(.01,b.until-start));
  c.save();
  c.strokeStyle=hues[2];c.fillStyle=hues[0];c.lineWidth=3;
  // Fixed footprint (also under reduced motion): progress changes only the
  // meter inside it. Dashed edge distinguishes a forecast from a hit.
  c.globalAlpha=.53;c.setLineDash([10,9]);
  if(id==='sweep'){
   c.beginPath();c.rect(54,310,690,103);c.fill();c.stroke();
   c.setLineDash([]);c.globalAlpha=.89;c.strokeStyle=hues[1];c.lineWidth=5;
   segment(c,744-p*690,412,744,412);
   if(!reduced){
    c.globalAlpha=.63;c.lineWidth=2;
    for(let n=0;n<4;n++){
     const tick=154+n*176;c.beginPath();c.moveTo(tick+12,344);c.lineTo(tick,361);c.lineTo(tick+12,376);c.stroke();
    }
   }
  } else {
   const surge=id==='surge', w=surge?142:122, h=surge?85:65;
   ellipse(c,x,y,w,h);c.fill();c.stroke();
   c.setLineDash([]);c.globalAlpha=.92;c.strokeStyle=hues[2];c.lineWidth=5;
   ellipse(c,x,y,w-5,h-4,0,-Math.PI*.5,-Math.PI*.5+TAU*p);c.stroke();
   if(surge){
    c.globalAlpha=pulse?.72:.41;c.lineWidth=3;
    ellipse(c,x,y,94,49);c.stroke();
    if(pulse&&!reduced){ellipse(c,x,y,82,38,0,-Math.PI*.5,-Math.PI*.5+TAU*p);c.stroke();}
   }
  }
  c.restore();return true;
 }
 function dust(c,x,y,age,color,n,seed){
  c.fillStyle=color;
  for(let j=0;j<n;j++){
   const a=seed+j*2.39996,r=10+j*4+age*(131+j*7);
   const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.46;
   polygon(c,[[px-3,py+2],[px+1,py-3-j%3],[px+4+j%3,py],[px+2,py+2]]);
   c.fill();
  }
 }
 function sweep(c,p,alpha,reduced){
  // The hit is already resolved on this frame. Wake recedes from the near
  // edge toward the relay, instead of suggesting a late projectile arrival.
  const q=reduced?0:p,head=58+q*680;
  c.fillStyle='#9e6344';c.globalAlpha=alpha*.39;
  polygon(c,[[head,316],[744,312],[744,412],[head+32,410]]);c.fill();
  c.globalAlpha=alpha*.88;c.strokeStyle='#efd3a0';c.lineWidth=5;
  c.beginPath();c.moveTo(head,318);c.quadraticCurveTo(head+25,353,head+32,408);c.stroke();
  if(!reduced){
   c.globalAlpha=alpha*.58;c.strokeStyle='#bd895e';c.lineWidth=2;
   for(let i=0;i<5;i++){
    const x=head+i*(744-head)/5;
    segment(c,x+9,335,x+22,392);
   }
  }
 }
 function groundHit(c,id,x,y,p,alpha,reduced,pulse){
  const q=reduced?.23:p,surge=id==='surge';
  if(surge){
   const spread=34+q*112;
   c.strokeStyle=pulse===2?'#ebdfb4':'#acd2bf';c.globalAlpha=alpha*.82;c.lineWidth=pulse===2?7:5;
   ellipse(c,x,y,spread,spread*.52);c.stroke();
   if(pulse===2){
    c.lineWidth=2;c.globalAlpha=alpha*.52;ellipse(c,x,y,spread*.72,spread*.36);c.stroke();
   }
  } else {
   c.fillStyle='#76523d';c.globalAlpha=alpha*.4;
   ellipse(c,x,y,38+q*81,13+q*50);c.fill();
   c.strokeStyle='#e1a97b';c.globalAlpha=alpha*.88;c.lineWidth=3;
   for(let j=0;j<(reduced?3:6);j++){
    const a=j*TAU/(reduced?3:6)+.27,l=21+q*(67+j*5);
    const dx=Math.cos(a),dy=Math.sin(a)*.48;
    c.beginPath();c.moveTo(x+dx*6,y+dy*6);
    c.lineTo(x+dx*l*.58+dy*8,y+dy*l*.58-dx*8);
    c.lineTo(x+dx*l,y+dy*l);c.stroke();
   }
   if(!reduced){c.globalAlpha=alpha*.39;dust(c,x,y,p,'#ddbc8f',6,2.57);}
  }
 }
 function contact(c,id,x,y,p,reduced){
  c.globalAlpha=(1-p)*.88;
  if(id==='deflect'){
   c.strokeStyle='#c6d7bc';c.lineWidth=5;
   ellipse(c,x,y,31,42,-.32,-1.15,1.18);c.stroke();
   if(!reduced){c.globalAlpha=(1-p)*.54;dust(c,x+25,y,p,'#dfd9a7',5,1.95);}
   return;
  }
  const hue=id==='shatter'?'#e7c095':'#ddbd85';
  if(reduced){c.strokeStyle=hue;c.lineWidth=3;segment(c,x-11,y-9,x+11,y+9);}
  else dust(c,x,y,p,hue,id==='shatter'?7:5,1.1);
 }
 function drawAction(c,s,{x,y,reduced=false,position}){
  const events=s.events;
  let count=0;
  for(let i=events.length-1;i>=0&&count<MAX_RELEASES;i--){
   const e=events[i],age=s.time-e.time;
   if(age>=.54)break;
   if(e.type!=='release'||!valid(e.kind)||age<0)continue;
   count++;
   const p=clamp(age/.54), alpha=(1-p)*(reduced?.63:.89);
   c.save();
   if(e.kind==='sweep')sweep(c,p,alpha,reduced);
   else groundHit(c,e.kind,x,y,p,alpha,reduced,e.pulse);
   c.restore();
  }
  // Only one contact effect per frame; choose most recent actual result.
  const e=events.findLast(e=>['deflect','shatter','lance'].includes(e.type)&&s.time-e.time>=0&&s.time-e.time<.3);
  if(!e)return count;
  const target=e.type==='shatter'&&s.targets.find(o=>o.id===e.target);
  const where=e.type==='deflect'?[x+53,y-70]:e.type==='lance'?[748,258]:target&&typeof position==='function'?position(target):null;
  if(!where)return count;
  c.save();
  contact(c,e.type,where[0]-(target?17:0),where[1]-(target?37:0),(s.time-e.time)/.3,reduced);
  c.restore();
  return count+1;
 }
 return Object.freeze({drawTelegraph,drawAction});
});
