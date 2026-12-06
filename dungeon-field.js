/* Fullscreen, standalone scouting combat. No rewards or account writes in this preview. */
(function(){
 'use strict';
 const g=window.DungeonFieldCore;
 const dirs={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]};
 const locale={
  tr:{title:'Kör Röle',rooms:['Bakım Koridoru','Kum Haznesi','Kör Röle'],hull:'Gövde',boss:'Röle',aim:'Güvenli zemine dokun; Nöbetçi kendisi ateş eder.',column:'Tarama sütunu: yana kaç',row:'Basınç hattı: yukarı ya da aşağı kaç',disc:'Darbe alanından çık',clear:'Geçit açılıyor',pulse:'İtki',restart:'Tekrar dene',out:'Rotaya dön',win:'Kör Röle sustu',lose:'Nöbetçi devre dışı',noreward:'Saha provası. Kayıt ve cüzdan değişmedi.',hits:{'relay-impact':'Rölenin darbe alanında kaldın.','relay-sweep':'Rölenin tarama çizgisinde kaldın.','sand-pressure':'Basınç hattından çıkamadın.',contact:'Bir düşman Nöbetçi’ye ulaştı.'}},
  en:{title:'Blind Relay',rooms:['Service Hall','Sand Reservoir','Blind Relay'],hull:'Hull',boss:'Relay',aim:'Tap safe ground. The Scout fires automatically.',column:'Sweep column: move sideways',row:'Pressure line: move up or down',disc:'Leave the strike zone',clear:'Passage opening',pulse:'Pulse',restart:'Retry',out:'Back to route',win:'Blind Relay silenced',lose:'Scout disabled',noreward:'Field practice. Your save and wallet are unchanged.',hits:{'relay-impact':'You stayed in the relay strike zone.','relay-sweep':'The relay sweep hit you.','sand-pressure':'The pressure line hit you.',contact:'An enemy reached the Scout.'}},
  de:{title:'Blindrelais',rooms:['Wartungsgang','Sandbecken','Blindrelais'],hull:'Rumpf',boss:'Relais',aim:'Tippe auf sicheren Boden. Der Späher feuert automatisch.',column:'Suchstrahl: zur Seite ausweichen',row:'Drucklinie: nach oben oder unten',disc:'Verlasse die Einschlagzone',clear:'Durchgang öffnet sich',pulse:'Impuls',restart:'Erneut spielen',out:'Zurück zur Route',win:'Blindrelais ausgeschaltet',lose:'Späher ausgefallen',noreward:'Übung. Spielstand und Guthaben bleiben unverändert.',hits:{'relay-impact':'Du warst in der Einschlagzone.','relay-sweep':'Der Suchstrahl hat dich getroffen.','sand-pressure':'Die Drucklinie hat dich getroffen.',contact:'Ein Gegner hat den Späher erreicht.'}},
  es:{title:'Relé ciego',rooms:['Pasillo técnico','Depósito de arena','Relé ciego'],hull:'Casco',boss:'Relé',aim:'Toca suelo seguro. El explorador dispara automáticamente.',column:'Barrido: desplázate a un lado',row:'Línea de presión: sube o baja',disc:'Sal de la zona de impacto',clear:'Abriendo el paso',pulse:'Pulso',restart:'Reintentar',out:'Volver a la ruta',win:'Relé ciego silenciado',lose:'Explorador inactivo',noreward:'Práctica. Tus recursos y tu partida no cambian.',hits:{'relay-impact':'Te quedaste en la zona de impacto.','relay-sweep':'El barrido del relé te alcanzó.','sand-pressure':'La línea de presión te alcanzó.',contact:'Un enemigo alcanzó al explorador.'}}
 };
 const paths=['field/maintenance-hall','field/sand-reservoir','field/blind-relay-arena','sand-scout','rust-walker','sage-skimmer','field/relay-sentinel'];
 let dialog,canvas,ctx,loop=0,run=null,lastFrame=g.clock(),onReturn=null,copy=locale.tr,target=null,touch=null,requestedPulse=false,flash=null,warm=null,serial=0;
 const keys=new Set();
 const $=s=>dialog.querySelector(s);
 function text(el,value){if(el.textContent!==String(value))el.textContent=value;}
 function moveFrom(e){
  const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;
  target={x:Math.max(34,Math.min(g.W-34,(e.clientX-b.x)*g.W/b.width)),y:Math.max(68,Math.min(g.H-34,(e.clientY-b.y)*g.H/b.height))};
 }
 function input(){
  let x=0,y=0;
  for(const code of keys){const d=dirs[code];x+=d[0];y+=d[1];}
  if(!x&&!y&&target){const dx=target.x-run.x,dy=target.y-run.y;
   if(Math.hypot(dx,dy)<=4)target=null;else{const d=Math.hypot(dx,dy);x=dx/d;y=dy/d;}
  }
  const pulse=requestedPulse;requestedPulse=false;
  return {x,y,pulse};
 }
 function loadArt(){
  return warm??=Promise.all(paths.map(path=>new Promise((ok,fail)=>{
   const img=new Image();img.onload=()=>ok(img);img.onerror=fail;img.src='assets/dungeon/'+path+'.webp';
  }))).catch(e=>{warm=null;throw e;});
 }
 function sprite(img,x,y,w){
  const h=w*img.naturalHeight/img.naturalWidth;
  ctx.save();ctx.fillStyle='#140d08a8';ctx.beginPath();ctx.ellipse(x,y+7,w*.25,7,0,0,Math.PI*2);ctx.fill();ctx.drawImage(img,x-w/2,y-h*.75,w,h);ctx.restore();
 }
 function draw(art){
  ctx.drawImage(art[run.room],0,0,g.W,g.H);
  const t=run.tell;
  if(t){
   ctx.save();ctx.fillStyle='#b7673e64';ctx.strokeStyle='#f8daa1';ctx.lineWidth=3;ctx.setLineDash([11,7]);
   ctx.beginPath();
   if(t.shape==='disc')ctx.arc(t.x,t.y,t.size,0,Math.PI*2);
   else if(t.shape==='row')ctx.rect(0,t.y-t.size,g.W,t.size*2);
   else ctx.rect(t.x-t.size,0,t.size*2,g.H);
   ctx.fill();ctx.stroke();
   ctx.restore();
  }
  if(target){
   ctx.save();ctx.strokeStyle='#f2e2b0ad';ctx.lineWidth=2;ctx.beginPath();ctx.arc(target.x,target.y,8,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  if(flash&&flash.until>run.time){
   ctx.save();ctx.strokeStyle='#f4bf73';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(run.x,run.y-9);ctx.lineTo(flash.x,flash.y-9);ctx.stroke();ctx.restore();
  }
  for(const e of run.targets){
   const boss=e.kind==='boss',paintX=boss&&flash?.x===e.x&&flash.until>run.time?e.x-2:e.x;
   sprite(art[boss?6:e.kind==='runner'?5:4],paintX,e.y,boss?202:e.kind==='runner'?59:65);
  }
  sprite(art[3],run.x,run.y,87);
  if(t){
   ctx.save();ctx.fillStyle='#18150ee8';ctx.fillRect(t.x-22,t.y-38,44,24);
   ctx.fillStyle='#ffe8bc';ctx.font='700 17px sans-serif';ctx.textAlign='center';ctx.fillText(t.remaining.toFixed(1),t.x,t.y-19);ctx.restore();
  }
 }
 function hud(){
  const boss=run.targets.find(e=>e.kind==='boss');
  if(dialog.dataset.room!==String(run.room))dialog.dataset.room=String(run.room);
  text($('[data-v=room]'),(run.room+1)+'/3 · '+copy.rooms[run.room]);
  text($('[data-v=hp]'),copy.hull+' '+Math.ceil(run.hp)+'%');$('[data-v=hullbar]').value=run.hp;
  const info=$('[data-v=boss]');info.hidden=!boss;if(boss)text(info,copy.boss+' '+Math.ceil(boss.hp/boss.maxHp*100)+'%');
  const signal=run.tell?.shape||(run.gap!==null?'clear':'aim');
  if(dialog.dataset.signal!==signal)dialog.dataset.signal=signal;
  text($('[data-v=warning]'),copy[signal]);
  const cooldown=Math.ceil(run.pulse);
  const p=$('[data-f=pulse]');p.disabled=cooldown>0;text(p,copy.pulse+(cooldown?' '+cooldown+' s':''));
 }
 function start(art){
  run=g.start(1);target=null;touch=null;requestedPulse=false;flash=null;keys.clear();lastFrame.reset();
  dialog.dataset.phase='fight';canvas.tabIndex=0;$('[data-f=pulse]').disabled=false;canvas.focus({preventScroll:true});draw(art);hud();
  function frame(t){
   if(!dialog.open||run?.phase!=='fight')return;
   lastFrame.advance(t,!document.hidden,()=>{
    g.step(run,input());if(run.fx)flash={...run.fx,until:run.time+.075};
    return run.phase==='fight';
   });
   draw(art);hud();
   if(run.phase==='fight'){loop=requestAnimationFrame(frame);return;}
   canvas.tabIndex=-1;$('[data-f=pulse]').disabled=true;dialog.dataset.phase=run.phase;text($('[data-v=result]'),run.phase==='won'?copy.win:copy.lose);
   text($('[data-v=reason]'),run.phase==='lost'?copy.hits[run.lastHit]||'':'3 / 3');
   $('[data-f=retry]').focus({preventScroll:true});
  }
  loop=requestAnimationFrame(frame);
 }
 function back(){if(!dialog?.open)return false;dialog.close();return true;}
 function mount(){
  if(dialog)return;
  dialog=document.createElement('dialog');dialog.id='dungeon-field';dialog.setAttribute('aria-labelledby','df-title');
  dialog.innerHTML='<div class="df-head"><div><small id="df-title"></small><strong data-v="room"></strong></div><span class="df-boss" data-v="boss" hidden></span><div class="df-health"><span data-v="hp"></span><progress data-v="hullbar" max="100" value="100"></progress></div><button type="button" data-f="exit">×</button></div><div class="df-stage"><canvas width="880" height="480" tabindex="0"></canvas></div><div class="df-foot"><span data-v="warning" role="status"></span><button type="button" data-f="pulse"></button></div><div class="df-result"><h2 data-v="result"></h2><p data-v="reason"></p><p data-v="policy"></p><div><button type="button" data-f="retry"></button><button type="button" data-f="return"></button></div></div>';
  document.body.append(dialog);canvas=$('canvas');ctx=canvas.getContext('2d',{alpha:false});
  canvas.addEventListener('pointerdown',e=>{if(touch!==null)return;touch=e.pointerId;canvas.setPointerCapture(touch);moveFrom(e);});
  canvas.addEventListener('pointermove',e=>{if(touch===e.pointerId)moveFrom(e);});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(touch===e.pointerId)touch=null;});
  dialog.addEventListener('keydown',e=>{
   if(run?.phase!=='fight')return;
   if(dirs[e.code]){keys.add(e.code);target=null;e.preventDefault();}
   if(e.code==='Space'&&e.target===canvas){requestedPulse=true;e.preventDefault();}
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  const pause=()=>{keys.clear();requestedPulse=false;touch=null;target=null;lastFrame.reset();};
  window.addEventListener('blur',pause);document.addEventListener('visibilitychange',pause);
  dialog.addEventListener('click',e=>{
   switch(e.target.closest('button')?.dataset.f){
    case 'exit':case 'return':back();break;
    case 'pulse':requestedPulse=true;break;
    case 'retry':if(run?.phase!=='fight')warm?.then(art=>{if(dialog.open&&run?.phase!=='fight')start(art);});break;
   }
  });
  dialog.addEventListener('close',()=>{
   cancelAnimationFrame(loop);serial++;run=null;pause();const cb=onReturn;onReturn=null;cb?.();
  });
 }
 function open(cb){
  mount();if(dialog.open)return false;
  const n=++serial;onReturn=cb;
  copy=locale[document.documentElement.lang.split('-')[0]]||locale.en;
  text($('#df-title'),copy.title);text($('[data-f=retry]'),copy.restart);text($('[data-f=return]'),copy.out);text($('[data-v=policy]'),copy.noreward);
  $('[data-f=exit]').setAttribute('aria-label',copy.out);canvas.setAttribute('aria-label',copy.aim);
  dialog.dataset.phase='loading';dialog.showModal();
  loadArt().then(art=>{if(dialog.open&&n===serial)start(art);}).catch(()=>{if(dialog.open&&n===serial){dialog.dataset.phase='error';text($('[data-v=result]'),copy.title);text($('[data-v=reason]'),'—');}});
  return true;
 }
 window.DungeonField=Object.freeze({open,back});
})();
