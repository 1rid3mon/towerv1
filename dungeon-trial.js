/* Isolated short-run tower defense preview. No Endless/Story loot or save writes. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.DungeonTrial=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const rooms=Object.freeze([
  Object.freeze({name:'Bakım Koridoru',quota:8,interval:.66,hp:27,gap:1.6,speed:.235,hit:10}),
  Object.freeze({name:'Kum Haznesi',quota:10,interval:.42,hp:36,gap:1.7,speed:.32,hit:13}),
  Object.freeze({name:'Kör Röle',quota:1,interval:.5,hp:345,gap:0,speed:.19,hit:27})
 ]);
 const relicIds=Object.freeze(['siper','mercek']);
 const start=id=>{
  if(!relicIds.includes(id))return null;
  return {id,room:0,roomTime:0,remaining:rooms[0].quota,next:.35,clearTime:0,
   hp:100,shield:id==='siper'?18:0,range:id==='mercek'?.68:.54,
   attackDelay:.24,pulseDelay:0,shootTime:0,pulseTime:0,targetAngle:0,foes:[],kills:0,lastPulse:null,lastHit:null,phase:'fight',now:0};
 };
 function pulse(s){
  if(s?.phase!=='fight'||s.pulseDelay>0||!s.foes.some(e=>e.r<=.74))return false;
  s.pulseDelay=6;s.pulseTime=.34;
  let count=0;
  for(const e of s.foes){if(e.r>.74)continue;e.hp-=24;e.r=Math.min(.9,e.r+.105);count++;}
  s.lastPulse={count,at:s.now};
  return true;
 }
 function fightStatus(s){
  if(!s||s.phase!=='fight')return {kind:'idle'};
  const boss=s.foes.find(e=>e.boss&&e.hp>0);
  const ready=s.pulseDelay<=0&&s.foes.some(e=>e.r<=.74&&e.hp>0);
  if(boss&&boss.r<=.17&&boss.charge!=null&&boss.charge<.9)return {kind:'charge',ready};
  if(s.clearTime>0)return {kind:s.room===rooms.length-2?'bossNext':'clear'};
  if(s.lastPulse&&s.now-s.lastPulse.at<1.25)return {kind:'pulse',count:s.lastPulse.count};
  if(ready&&s.foes.filter(e=>e.hp>0&&e.r<.5).length>=(boss?1:2))return {kind:'ready'};
  return {kind:'idle'};
 }
 function damageHull(s,e){
  const absorbed=Math.min(s.shield,e.hit);
  s.shield-=absorbed;
  s.hp=Math.max(0,s.hp-(e.hit-absorbed));
  s.lastHit=e.boss?'boss':'enemy';
 }
 function step(s,time){
  if(!s||s.phase!=='fight'||!Number.isFinite(time)||time<=0)return;
  const dt=Math.min(.06,time),r=rooms[s.room];
  s.now+=dt;s.roomTime+=dt;s.next-=dt;s.attackDelay-=dt;s.pulseDelay=Math.max(0,s.pulseDelay-dt);
  s.shootTime=Math.max(0,s.shootTime-dt);s.pulseTime=Math.max(0,s.pulseTime-dt);
  if(s.next<=0&&s.remaining>0){
   const slot=r.quota-s.remaining; s.remaining--;s.next=r.interval;
   const boss=s.room===rooms.length-1;
   const angle=boss?-1.57:slot*2.39996+s.room*.85;
   const flank=!boss&&slot%4===3;
   s.foes.push({angle,r:1.03,hp:r.hp,maxHp:r.hp,hit:r.hit,speed:r.speed*(flank?1.18:1),boss,flank});
  }
  if(s.attackDelay<=0){
   const target=s.foes.reduce((best,e)=>e.hp>0&&e.r<=s.range&&(!best||e.r<best.r)?e:best,null);
   if(target){s.attackDelay=.28;s.shootTime=.105;s.targetAngle=target.angle;target.hp-=15;}
  }
  for(let i=s.foes.length-1;i>=0;i--){
   const e=s.foes[i];
   if(e.hp<=0){s.kills++;s.foes.splice(i,1);continue;}
   e.r-=e.speed*dt;
   if(e.r>.17)continue;
   if(!e.boss){
    damageHull(s,e);s.foes.splice(i,1);
   }else{
    e.r=.17;
    e.charge=(e.charge??1.7)-dt;
    if(e.charge<=0){damageHull(s,e);e.charge=1.9;}
   }
  }
  if(s.hp<=0){s.phase='lost';s.foes=[];return;}
  if(s.remaining===0&&!s.foes.length){
   if(s.room===rooms.length-1){s.phase='won';return;}
   s.clearTime+=dt;
   if(s.clearTime>=r.gap){s.room++;s.roomTime=0;s.clearTime=0;s.next=.3;s.remaining=rooms[s.room].quota;}
  }
 }
 // Combat advances in 20 ms ticks. Rendering and display refresh do not
 // change how often attacks land; time hidden or stalled is not replayed.
 function makeFightClock(s){
  const tickMs=20,maxCatchUpMs=100;let last=null,carry=0;
  return {
   reset(){last=null;carry=0;},
   advance(timestamp,visible=true){
    if(!visible||!Number.isFinite(timestamp)){this.reset();return 0;}
    if(last===null||timestamp<last){last=timestamp;carry=0;return 0;}
    carry+=Math.min(maxCatchUpMs,timestamp-last);last=timestamp;
    let ticks=0;
    while(carry+1e-7>=tickMs&&s.phase==='fight'){
     carry=Math.max(0,carry-tickMs);step(s,tickMs/1000);ticks++;
    }
    return ticks;
   }
  };
 }
 const tr=()=>!/^en|^de|^es/.test(document.documentElement.lang);
 let dialog=null,live=null,frame=0,opener=null,pausedHere=false,returnTo=null,chosen='siper',fightClock=null;
 const $=s=>dialog.querySelector(s);
 // Load on first dungeon entry, not on the main menu. Ship with the offline assets.
 const sprite=src=>{const image=new Image();image.src=src;return image;};
 let bossSprite=null,petSprite=null,walkerSprite=null,skimmerSprite=null;
 const paintedSize=(image,w)=>w*image.naturalHeight/image.naturalWidth;
 const loc=(a,b)=>tr()?a:b;
 const translatedRooms=['Service Hall','Sand Chamber','Blind Relay'];
 function setText(node,text){if(node.textContent!==text)node.textContent=text;}
 let arenaGrid=null;
 function drawGrid(c,w,h){
  // Keep crossings at the original opacity by drawing the axes separately.
  if(arenaGrid?.width!==w||arenaGrid?.height!==h){
   const vertical=new Path2D(),horizontal=new Path2D();
   for(let k=0;k<w;k+=23){vertical.moveTo(k,0);vertical.lineTo(k,h);}
   for(let k=0;k<h;k+=23){horizontal.moveTo(0,k);horizontal.lineTo(w,k);}
   arenaGrid={width:w,height:h,vertical,horizontal};
  }
  c.lineWidth=1;c.strokeStyle='#7b675222';
  c.stroke(arenaGrid.vertical);c.stroke(arenaGrid.horizontal);
 }
 function draw(s){
  const canvas=$('canvas'),rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;
  if(w<10||h<10)return;
  const ratio=Math.min(2,window.devicePixelRatio||1);const W=Math.round(w*ratio),H=Math.round(h*ratio);
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
  const c=canvas.getContext('2d');c.setTransform(ratio,0,0,ratio,0,0);
  c.fillStyle='#272730';c.fillRect(0,0,w,h);
  const x=w/2,y=h/2,scale=Math.min(w,h)*.45,rad=k=>scale*k;
  drawGrid(c,w,h);
  c.beginPath();c.arc(x,y,rad(s.range),0,Math.PI*2);c.strokeStyle='#c7a67570';c.setLineDash([4,6]);c.stroke();c.setLineDash([]);
  const point=(a,r)=>[x+Math.cos(a)*scale*r,y+Math.sin(a)*scale*r];
  if(s.pulseTime>0&&!matchMedia('(prefers-reduced-motion: reduce)').matches){c.beginPath();c.arc(x,y,rad(.76*(1-s.pulseTime/.42)),0,Math.PI*2);c.strokeStyle='#e5c18d';c.lineWidth=2;c.stroke();}
  if(s.shootTime>0){const toward=point(s.targetAngle,s.range);c.strokeStyle='#e9ab67bc';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(...toward);c.stroke();}
  if(petSprite?.naturalWidth){
   const w=38,h=paintedSize(petSprite,w);
   const kick=s.shootTime>0?2*(s.shootTime/.105):0;
   c.drawImage(petSprite,x-w/2-Math.cos(s.targetAngle)*kick,y-h/2-Math.sin(s.targetAngle)*kick,w,h);
  }else{
   // A plain position indicator if art has not arrived; never draw the old tower.
   c.beginPath();c.arc(x,y,8,0,Math.PI*2);c.fillStyle='#96b8b0';c.fill();
   c.strokeStyle='#252824';c.lineWidth=2;c.stroke();
  }
  for(const e of s.foes){
   const art=e.boss?bossSprite:e.flank?skimmerSprite:walkerSprite;
   const painted=Boolean(art?.naturalWidth);
   // Paint-only spacing keeps the two silhouettes apart at melee distance.
   // The combat model still reads the unmodified radius and timing.
   const padding=painted&&e.boss?Math.max(0,38-e.r*scale)/scale:0;
   const [ex,ey]=point(e.angle,e.r+padding);const size=e.boss?17:e.flank?8:9;
   if(e.boss&&e.charge!=null&&e.charge<.9){c.strokeStyle='#e89474';c.lineWidth=2.5;c.beginPath();c.arc(x,y,23+(1-e.charge)*9,0,Math.PI*2);c.stroke();}
   let barTop=ey-size-7;
   if(painted){
    // The skimmer is shallow; give its painted silhouette room at phone scale.
    const w=e.boss?37:e.flank?33:23,h=paintedSize(art,w);
    c.drawImage(art,ex-w/2,ey-h/2,w,h);
    barTop=Math.min(barTop,ey-h/2-5);
   }
   else{
    c.save();c.translate(ex,ey);c.rotate(e.angle);
    c.lineWidth=1.9;c.strokeStyle='#201c21';c.fillStyle=e.boss?'#b0735a':e.flank?'#79937c':'#9b8295';
    c.beginPath();c.moveTo(-size,-size*.55);c.lineTo(-size*.23,-size);c.lineTo(size,-size*.65);c.lineTo(size,size*.6);c.lineTo(-size*.25,size);c.lineTo(-size,size*.53);c.closePath();c.fill();c.stroke();
    c.fillStyle='#e0c192';c.fillRect(-size/2,-2,size/2,4);c.restore();
   }
   if(e.boss||e.hp<e.maxHp){c.fillStyle='#342621';c.fillRect(ex-size,barTop,size*2,3);c.fillStyle=e.boss?'#e3896e':'#d3a776';c.fillRect(ex-size,barTop,size*2*e.hp/e.maxHp,3);}
  }
 }
 function paint(){
  if(!live)return;
  setText($('[data-mode=room]'),(live.room+1)+'/3 · '+loc(rooms[live.room].name,translatedRooms[live.room]));
  setText($('[data-mode=hull]'),loc('Gövde ','Hull ')+live.hp+(live.shield?' + '+live.shield:''));
  const hullbar=$('[data-mode=hullbar]');
  if(hullbar.value!==live.hp)hullbar.value=live.hp;
  const btn=$('[data-action=pulse]'),n=Math.ceil(live.pulseDelay);
  setText(btn,loc('İtki dalgası','Push pulse')+(n>0?' · '+n+'s':''));
  const inRange=live.foes.filter(e=>e.r<=.74),disabled=n>0||live.phase!=='fight'||!inRange.length;
  if(btn.disabled!==disabled)btn.disabled=disabled;
  const hint=$('[data-copy=help]');
  const status=fightStatus(live),relic=$('[data-mode=relic]');
  const equipped=live.id==='siper'
   ?loc('Siper: ','Shield: ')+(live.shield||loc('tükendi','spent'))
   :loc('Mercek: +%26 menzil','Lens: +26% range');
  setText(relic,equipped);
  const txt=({
   charge:status.ready?loc('Boss vuracak. İtki hazır!','Boss about to strike. Pulse is ready!'):loc('Boss vurmak üzere!','Boss about to strike!'),
   bossNext:loc('Oda tamam. Sırada: Kör Röle.','Room cleared. Next: Blind Relay.'),
   clear:loc('Oda tamam. Diğer hat açılıyor.','Room cleared. The next line is opening.'),
   pulse:loc(status.count+' düşman geri itildi.',status.count+(status.count===1?' enemy pushed back.':' enemies pushed back.')),
   ready:loc('Şimdi itki kullan.','Use the pulse now.'),
   idle:loc('Nöbetçi ateş eder. İtkiyi sen kullan.','Scout fires. The pulse is yours.')
  })[status.kind];
  if(hint.dataset.signal!==status.kind)hint.dataset.signal=status.kind;
  setText(hint,txt);
  const ready=String(!disabled&&inRange.filter(e=>e.r<.50).length>=(live.room===2?1:2));
  if(btn.dataset.ready!==ready)btn.dataset.ready=ready;
  draw(live);
 }
 function loop(t){
  if(!live||!dialog.open||live.phase!=='fight')return;
  fightClock.advance(t,!document.hidden);
  paint();
  if(live.phase==='fight')frame=requestAnimationFrame(loop);
  else show(live.phase);
 }
 function show(phase){
  dialog.dataset.phase=phase;
  const select=$('[data-mode=setup]'),battle=$('[data-mode=battle]'),result=$('[data-mode=result]');
  select.hidden=phase!=='ready';battle.hidden=phase!=='fight';result.hidden=phase!=='won'&&phase!=='lost';
  if(phase==='won'||phase==='lost'){
   $('[data-mode=result-title]').textContent=phase==='won'?loc('Kör Röle sustu','Blind Relay secured'):loc('Nöbetçi saf dışı','Scout disabled');
   $('[data-mode=result-copy]').textContent=phase==='won'?loc('Bu deneme ana kayda veya kasana ödül yazmaz.','This trial does not edit your save or grant currency.'):loc('Aynı kalıntıyla yeniden başla ya da kalıntını değiştir. Ana ilerlemen korunur.','Retry with the same relic or choose another. Your main progress is unchanged.');
   const won=phase==='won',room=live.room+1;
   $('[data-mode=recap]').textContent=won
    ?loc('3 / 3 oda tamamlandı.','3 / 3 rooms cleared.')
    :loc('Oda '+room+' / 3 · '+(live.lastHit==='boss'?'Kör Röle vurdu.':'Savunma hattı aşıldı.'),'Room '+room+' / 3 · '+(live.lastHit==='boss'?'Blind Relay struck.':'The defense line was breached.'));
   $('[data-action=retry]').hidden=won;
   $(won?'[data-action=again]':'[data-action=retry]').focus();

  }
 }
 function choose(id){
  if(!relicIds.includes(id))return;
  chosen=id;
  for(const b of dialog.querySelectorAll('[data-relic]'))b.setAttribute('aria-pressed',String(b.dataset.relic===id));
 }
 function begin(){
  cancelAnimationFrame(frame);live=start(chosen);fightClock=makeFightClock(live);show('fight');paint();
  frame=requestAnimationFrame(loop);$('canvas').focus({preventScroll:true});
 }
 function mount(){
  if(dialog)return;
  dialog=document.createElement('dialog');dialog.id='dungeon-trial';dialog.setAttribute('aria-labelledby','dungeon-trial-title');
  dialog.innerHTML='<header><div><small>Lost Signal</small><h2 id="dungeon-trial-title"></h2></div><button type="button" data-action="close" aria-label="Close">×</button></header><section data-mode="setup"><p data-copy="desc"></p><div class="dungeon-relics" role="group" aria-label="Relics"><button type="button" data-relic="siper"><img src="assets/dungeon/cracked-shield.webp" width="42" height="42" alt=""><span><b></b><small></small></span></button><button type="button" data-relic="mercek"><img src="assets/dungeon/watch-lens.webp" width="42" height="42" alt=""><span><b></b><small></small></span></button></div><button type="button" data-action="start"></button></section><section data-mode="battle" hidden><div class="dungeon-readout"><strong data-mode="room"></strong><span data-mode="hull"></span><progress data-mode="hullbar" max="100" value="100"></progress><small data-mode="relic"></small></div><canvas tabindex="0" aria-label="Dungeon arena"></canvas><div class="dungeon-controls"><span data-copy="help" role="status" aria-atomic="true"></span><button type="button" data-action="pulse"></button></div></section><section data-mode="result" hidden><h3 data-mode="result-title"></h3><p data-mode="recap"></p><p data-mode="result-copy"></p><div class="dungeon-result-actions"><button type="button" data-action="retry" hidden></button><button type="button" data-action="again"></button></div></section>';
  document.body.appendChild(dialog);
  document.addEventListener('visibilitychange',()=>fightClock?.reset());
  dialog.addEventListener('click',e=>{
   if(e.target===dialog){dialog.close();return;}
   const b=e.target.closest('button');
   if(!b)return;
   if(b.dataset.relic){choose(b.dataset.relic);return;}
   if(b.dataset.action==='close'){dialog.close();return;}
   if(b.dataset.action==='start'&&dialog.dataset.phase==='ready')begin();
   if(b.dataset.action==='retry'&&dialog.dataset.phase==='lost')begin();
   if(b.dataset.action==='again'&&['won','lost'].includes(dialog.dataset.phase)){live=null;show('ready');$('[data-action=start]').focus();}
   if(b.dataset.action==='pulse'&&pulse(live))paint();
  });
  dialog.addEventListener('close',()=>{
   cancelAnimationFrame(frame);frame=0;fightClock=null;live=null;arenaGrid=null;
   if(pausedHere&&typeof isPaused!=='undefined'&&isPaused&&document.getElementById('mode-main-menu')?.classList.contains('menu-hidden'))togglePause();
   pausedHere=false;const restore=returnTo;returnTo=null;
   if(restore)restore();else if(opener?.isConnected)opener.focus({preventScroll:true});
   opener=null;
  });
 }
 function open(button,onReturn){
  if(typeof document==='undefined')return false;
  mount();if(dialog.open)return false;
  bossSprite??=sprite('assets/dungeon/blind-relay.webp');
  petSprite??=sprite('assets/dungeon/sand-scout.webp');
  walkerSprite??=sprite('assets/dungeon/rust-walker.webp');
  skimmerSprite??=sprite('assets/dungeon/sage-skimmer.webp');
  opener=button||document.activeElement;returnTo=typeof onReturn==='function'?onReturn:null;
  pausedHere=typeof isPaused!=='undefined'&&!isPaused&&document.getElementById('mode-main-menu')?.classList.contains('menu-hidden');
  if(pausedHere)togglePause();
  $('#dungeon-trial-title').textContent=loc('Kör Röle Zindanı','Blind Relay Dungeon');
  $('[data-action=close]').setAttribute('aria-label',loc('Zindandan çık','Leave dungeon'));
  $('[data-copy=desc]').textContent=loc('Kum Nöbetçisi ateş eder, sen itkiyi zamanla. Kalıntın yalnızca bu denemede geçerli.','The Sand Scout fires. Time the pulse yourself. Your relic lasts for this trial only.');
  $('[data-copy=help]').textContent=loc('Nöbetçi ateş eder. Düşman yaklaşınca itkiyi kullan.','The scout fires. Push back nearby enemies.');
  $('.dungeon-relics').setAttribute('aria-label',loc('Kalıntı seçimi','Relic choice'));
  $('[data-relic=siper] b').textContent=loc('Çatlak Siper','Cracked Shield');
  $('[data-relic=siper] small').textContent=loc('İlk 18 hasarı karşılar','Absorbs the first 18 damage');
  $('[data-relic=mercek] b').textContent=loc('Nöbetçi Merceği','Watch Lens');
  $('[data-relic=mercek] small').textContent=loc('Atış menzilini yaklaşık %26 artırır','About 26% more range');
  $('[data-action=start]').textContent=loc('Zindana gir','Enter dungeon');
  $('[data-action=again]').textContent=loc('Kalıntıyı seç','Choose relic');
  $('[data-action=retry]').textContent=loc('Tekrar dene','Retry');
  choose(chosen);show('ready');dialog.showModal();$('[data-action=start]').focus();return true;
 }
 return Object.freeze({rooms,relicIds,start,step,pulse,fightStatus,makeFightClock,open});
});
