(function(){
 'use strict';
 const m=document.querySelector('main'),cv=m.querySelector('canvas'),ctx=cv.getContext('2d'),g=window.RelayPilotCore;
 const q=s=>m.querySelector(s),W=cv.width,H=cv.height, tm=window.matchMedia('(prefers-reduced-motion: reduce)');
 const files={scene:'field/blind-relay-arena',idle:'pilot/sentinel-idle',charge:'pilot/sentinel-charge',fire:'pilot/sentinel-fire',guard:'pilot/sentinel-guard',cutter:'pilot/cutter',cutterStrike:'pilot/cutter-strike',bulwark:'pilot/bulwark',bulwarkOpen:'pilot/bulwark-open',relay:'field/relay-sentinel'};
 const imgs={};let state=null,raf=0,prior=null,budget=0,input=null;
 function load(path){return new Promise((ok,bad)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=bad;i.src='assets/dungeon/'+path+'.webp';});}
 const art=Promise.all(Object.entries(files).map(async([k,v])=>{imgs[k]=await load(v);}));
 function updateText(s,v){const n=q(s);if(n.textContent!==String(v))n.textContent=v;}
 function ground(x,y,w){ctx.save();ctx.translate(x,y);ctx.scale(1,.30);const g=ctx.createRadialGradient(0,0,0,0,0,w*.51);g.addColorStop(0,'#100b07c9');g.addColorStop(1,'#100b0700');ctx.fillStyle=g;ctx.fillRect(-w*.52,-w*.52,w*1.04,w*1.04);ctx.restore();}
 function sprite(img,x,y,w,v=1){if(!img)return;const h=w*img.naturalHeight/img.naturalWidth;ctx.globalAlpha=v;ground(x,y,w);ctx.drawImage(img,x-w*.5,y-h*.87,w,h);ctx.globalAlpha=1;}
 function mob(e){return [870-e.range*550,e.lane===0?300+e.range*48:410-e.range*26];}
 function sparks(px,py,life,seed,count,color){
  if(tm.matches)count=Math.min(4,count);
  ctx.save();ctx.strokeStyle=color;ctx.lineWidth=2.1;ctx.globalAlpha=Math.max(0,1-life*2.4);
  for(let j=0;j<count;j++){
   const a=j*2.39996+seed,dx=Math.cos(a),dy=Math.sin(a)*.67,r=6+(42+j*3)*life;
   ctx.beginPath();ctx.moveTo(px+dx*r,py+dy*r);ctx.lineTo(px+dx*(r+5+j),py+dy*(r+5+j));ctx.stroke();
  }ctx.restore();
 }
 function course(a,b,pr,arc=0){return [a[0]+(b[0]-a[0])*pr,a[1]+(b[1]-a[1])*pr-Math.sin(pr*Math.PI)*arc];}
 function traces(s,a,b,e){
  const age=s.time-e.time,large=e.type==='lance',hit=e.type==='weak-hit';
  const p=Math.min(1,age/(large?.14:.19)),tail=Math.max(0,p-(large?.57:.25)),h=hit?14:large?12:20;
  const q=course(a,b,p,h),r=course(a,b,tail,h);
  ctx.save();ctx.lineCap='round';ctx.globalAlpha=Math.max(.12,1-age*2.1);
  ctx.strokeStyle=large?'#784739':'#527879';ctx.lineWidth=large?19:7;
  const beam=()=>{ctx.beginPath();ctx.moveTo(...r);ctx.quadraticCurveTo((r[0]+q[0])/2,(r[1]+q[1])/2-4,...q);ctx.stroke();};
  beam();ctx.strokeStyle=large?'#e9ad69':'#b5dfc6';ctx.lineWidth=large?9:3.2;beam();
  ctx.strokeStyle=large?'#fff0c2':'#f7ffe1';ctx.lineWidth=large?3.8:1.2;beam();ctx.restore();
  if(age>.10)sparks(b[0],b[1],age-.10,e.time,large?20:hit?11:6,large?'#ffe2a4':'#c1dacc');
 }

 function draw(){
  ctx.drawImage(imgs.scene,0,0,W,H);
  const s=state;
  if(!s)return;
  const t=s.time,b=s.boss,x=206,y=389,phase=s.phase,ev=s.events;
  const recent=type=>ev.findLast(e=>e.type===type&&t-e.time<.27);
  const tell=b?.state==='tell'?b.current?.id:null;
  if(tell&&phase==='boss'){
   ctx.save();ctx.globalAlpha=.73;ctx.strokeStyle='#ffc887';ctx.fillStyle='#a2523280';ctx.lineWidth=4;ctx.setLineDash([12,8]);ctx.beginPath();
   if(tell==='sweep')ctx.rect(54,310,690,103);
   else if(tell==='rupture')ctx.ellipse(x,y,122,65,0,0,Math.PI*2);
   else{ctx.ellipse(x,y,142,85,0,0,Math.PI*2);ctx.ellipse(x,y,94,49,0,0,Math.PI*2);}
   ctx.fill();ctx.stroke();ctx.restore();
  }
  if(b||phase==='intro'){
   const a=phase==='intro'?Math.max(.09,Math.min(1,(t-s.introAt)/1.3)):phase==='collapse'&&!tm.matches?Math.max(.22,1-(t-s.killAt)*.32):1;
   sprite(imgs.relay,752,380,354,a);
  }
  for(const e of s.targets){const [ex,ey]=mob(e);const pose=e.kind==='cutter'?(e.range>=.94&&e.next-t>1?'cutterStrike':'cutter'):(e.shield?'bulwark':'bulwarkOpen');sprite(imgs[pose],ex,ey,e.kind==='cutter'?160:205);
   if(e.shield){ctx.strokeStyle='#d7ccad';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(ex-18,ey-30,37,48,-.32,2.0,4.5);ctx.stroke();}
  }
  const evt=recent('lance')||recent('bolt')||recent('weak-hit')||recent('ricochet');
  const pose=s.guardUntil>t?'guard':evt&&t-evt.time<.15?'fire':
   (s.phase==='waves'||s.phase==='boss')&&s.nextShot>t&&s.nextShot-t<.14?'charge':'idle';
  sprite(imgs[pose],x,y,258);
  const deflect=recent('deflect'),shatter=recent('shatter');
  if(deflect)sparks(x+42,y-68,t-deflect.time,deflect.time,16,'#e8ca9a');
  if(shatter){const e=s.targets.find(o=>o.id===shatter.target);if(e){const [ex,ey]=mob(e);sparks(ex-16,ey-32,t-shatter.time,shatter.time,18,'#f3c797');}}
  if(evt){
   const target=s.targets.find(e=>e.id===evt.target),p=target?mob(target):evt.target==='relay'?[752,380]:null;
   if(p)traces(s,[x+73,y-92],[p[0]-20,p[1]-62],evt);

  }
 }
 const cues={sweep:'Tarama geliyor · Siper al',rupture:'Zemin çatlıyor · Siper al',surge:'Çift darbe · Siper al'};
 function hud(){
  const s=state,b=s.boss,f=s.phase;
  q('.enemy').hidden=!b;
  if(b)q('.enemy progress').value=Math.max(0,b.hp);
  q('.integrity progress').value=s.hp;updateText('[data-hp]',s.hp+'%');
  const tell=b?.state==='tell',breakNow=(b?.state==='open'&&s.charge>0)||s.targets.some(e=>e.shield&&e.range>=.42);
  const guardNow=(tell&&b.until-s.time<=.54&&s.guardUntil<b.until)||s.targets.some(e=>e.range>.925&&e.next<=s.time+.22);
  const active=['waves','boss'].includes(f);
  const actGuard=active&&guardNow&&s.guardReady<=s.time,actBreak=active&&breakNow&&s.breakReady<=s.time;
  const cue=f==='intro'?'Röle uyanıyor':f==='collapse'?'Çekirdek sönüyor':actGuard?'Şimdi siper al':tell?cues[b.current.id].replace(' · Siper al',' · Hazırlan'):b?.state==='open'?(s.charge?'Savunma açık · Kırıcı':'Savunma açık'):actBreak?'Zırhlı hedef · Kırıcı':'';
  updateText('.call',cue);
  q('[data-skill=guard]').dataset.ready=actGuard?'now':'';
  q('[data-skill=break]').dataset.ready=actBreak?'now':'';
  for(const key of ['guard','break'])q('[data-skill='+key+']').disabled=!['waves','boss'].includes(f)||(key==='guard'?s.guardReady:s.breakReady)>s.time;
  if(f==='won'||f==='lost'){m.dataset.state=f;updateText('[data-title]',f==='won'?'Kör Röle sustu':'Hat düştü');updateText('[data-copy]',f==='won'?'Saha provası tamamlandı. Bu sürüm ödül vermez.':'Siper ve Kırıcı zamanlamasını değiştir.');updateText('[data-start]','Tekrar dene');q('[data-start]').focus();}
 }
 function frame(t){
  if(m.dataset.state!=='fight')return;
  if(document.hidden){prior=null;budget=0;}else{
   if(prior!==null)budget+=Math.min(100,Math.max(0,t-prior));prior=t;
   while(budget>=20){budget-=20;g.step(state,input);input=null;}
   draw();hud();
  }
  if(m.dataset.state==='fight')raf=requestAnimationFrame(frame);
 }
 q('[data-start]').addEventListener('click',async()=>{
  try{await art;}catch{updateText('[data-copy]','Savaş varlıkları yüklenemedi.');return;}
  cancelAnimationFrame(raf);state=g.create();m.dataset.state='fight';input=null;prior=null;budget=0;
  q('[data-skill=guard]').focus();draw();hud();raf=requestAnimationFrame(frame);
 });
 for(const k of ['guard','break'])q('[data-skill='+k+']').addEventListener('click',()=>{if(m.dataset.state==='fight')input=k;});
 document.addEventListener('keydown',e=>{if(m.dataset.state==='fight'&&!e.repeat&&['KeyS','KeyK'].includes(e.code)){e.preventDefault();input=e.code==='KeyS'?'guard':'break';}});
 document.addEventListener('visibilitychange',()=>{prior=null;budget=0;input=null;});
})();
