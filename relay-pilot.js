(function(){
 'use strict';
 const m=document.querySelector('main'),cv=m.querySelector('canvas'),ctx=cv.getContext('2d'),g=window.RelayPilotCore;
 const q=s=>m.querySelector(s),W=cv.width,H=cv.height, tm=window.matchMedia('(prefers-reduced-motion: reduce)');
 const files={scene:'field/blind-relay-arena',idle:'pilot/sentinel-idle',charge:'pilot/sentinel-charge',fire:'pilot/sentinel-fire',guard:'pilot/sentinel-guard',track:'pilot/sentinel-track',stepA:'pilot/sentinel-step-a',stepB:'pilot/sentinel-step-b',heavy:'pilot/sentinel-heavy',precision:'pilot/sentinel-precision',hit:'pilot/sentinel-hit',down:'pilot/sentinel-down',clear:'pilot/sentinel-clear',mekik:'pilot/mekik-idle',mekikAim:'pilot/mekik-aim',mekikManeuver:'pilot/mekik-maneuver',mekikVent:'pilot/mekik-vent',cutter:'pilot/cutter',cutterStrike:'pilot/cutter-strike',cutterBrace:'pilot/cutter-brace',cutterLunge:'pilot/cutter-lunge',bulwark:'pilot/bulwark',bulwarkBrace:'pilot/bulwark-brace',bulwarkPulse:'pilot/bulwark-pulse',bulwarkOpen:'pilot/bulwark-open',cutterWalkA:'pilot/cutter-walk-a',cutterWalkB:'pilot/cutter-walk-b',cutterHit:'pilot/cutter-hit',cutterDown:'pilot/cutter-down',bulwarkWalkA:'pilot/bulwark-walk-a',bulwarkWalkB:'pilot/bulwark-walk-b',bulwarkHit:'pilot/bulwark-hit',bulwarkDown:'pilot/bulwark-down',bulwarkOpenWalkA:'pilot/bulwark-open-walk-a',bulwarkOpenWalkB:'pilot/bulwark-open-walk-b',bulwarkOpenHit:'pilot/bulwark-open-hit',bulwarkOpenDown:'pilot/bulwark-open-down',relay:'pilot/relay-closed',relayCharge:'pilot/relay-charge',relaySweep:'pilot/relay-sweep-strike',relayRupture:'pilot/relay-rupture-strike',relaySurge:'pilot/relay-surge-brace',relayCounterstroke:'pilot/relay-surge-counterstroke',relayBreakdown:'pilot/relay-breakdown',relayOpen:'pilot/relay-open',relayStagger:'pilot/relay-stagger',relayCollapse:'pilot/relay-collapse'};
 let bridge=null, claim=null;
 try{if(parent!==window)bridge=parent.RelayRewardPreview?.connect(window)||null;}catch{}
 const imgs={};let state=null,raf=0,prior=null,budget=0,depth=1;
 const input=window.RelayPilotInput.create(), exitConfirm=q('.relay-exit-confirm');
 const clearTiming=()=>{prior=null;budget=0;input.clear();};
 function askWithdrawal(){
  if(exitConfirm.open){exitConfirm.close();return true;}
  if(m.dataset.state!=='fight'){bridge?.close();return true;}
  clearTiming();exitConfirm.showModal();return true;
 }
 window.RelayPilotBack=askWithdrawal;
 // Standalone offline QA exit should return to the phone without leaving an
 // unconfirmed fight. No local account or reward bridge is created.
 let allowNativeBack=false;
 if(!bridge){
  window.qaBack=()=>{
   if(allowNativeBack||m.dataset.state!=='fight')return false;
   return askWithdrawal();
  };
  q('[data-stay]').addEventListener('click',()=>exitConfirm.close());
  q('[data-confirm-exit]').addEventListener('click',()=>{
   exitConfirm.close();clearTiming();cancelAnimationFrame(raf);m.dataset.state='ready';
   allowNativeBack=true;q('[data-start]').focus({preventScroll:true});
  });
 }
 let audio=null, mix=null, muted=false, lastCue=null;
 function enableSound(){
  try{const A=window.AudioContext||window.webkitAudioContext;if(!audio&&A){audio=new A();mix=audio.createGain();mix.gain.value=muted?0:.68;mix.connect(audio.destination);}if(audio?.state==='suspended')audio.resume().catch(()=>{});}catch{}
 }
 const featuredSounds=new Set(['release','collapse','intro','won','lost','support-pulse']);
 const sounds={bolt:'shot',ricochet:'impact','weak-hit':'critical',lance:'critical','support-pulse':'mekikPulse',shatter:'critical',deflect:'upgrade',intro:'boss',tell:'consoleWarning',release:'criticalWave',collapse:'bossKill',won:'clear',lost:'towerHit','enemy-strike':'towerHit',wreck:'impact','relic-echo':'crystal','guard-relief':'crystal','screen-tell':'consoleWarning','screen-impact':'criticalWave','cutter-lunge':'impact'};
 function soundEvents(s){
  const i=s.events.indexOf(lastCue), fresh=s.events.slice(i+1);
  lastCue=s.events.at(-1)||null;if(!mix||muted||audio.state!=='running')return;
  const foreground=fresh.some(o=>featuredSounds.has(o.type));
  for(const e of fresh){if(s.time-e.time>.16||!sounds[e.type]||(e.type==='bolt'&&foreground))continue;
   try{window.TowerCommandSounds.playFoley(audio,mix,sounds[e.type],true);}catch{}
  }
 }
 function load(path){return new Promise((ok,bad)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=bad;i.src='assets/dungeon/'+path+'.webp';});}
 const art=Promise.all(Object.entries(files).map(async([k,v])=>{imgs[k]=await load(v);}));
 function updateText(s,v){const n=q(s);if(n.textContent!==String(v))n.textContent=v;}
 // One grounded shadow stamp reused at every scale; no per-actor gradient allocation.
 const shadow=document.createElement('canvas');shadow.width=shadow.height=64;
 const pen=shadow.getContext('2d'),fade=pen.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'#100b07c9');fade.addColorStop(1,'#100b0700');pen.fillStyle=fade;pen.fillRect(0,0,64,64);
 function ground(x,y,w){ctx.drawImage(shadow,x-w*.52,y-w*.156,w*1.04,w*.312);}
 function sprite(img,x,y,w,v=1){if(!img)return;const h=w*img.naturalHeight/img.naturalWidth;ctx.globalAlpha=v;ground(x,y,w);ctx.drawImage(img,x-w*.5,y-h*.87,w,h);ctx.globalAlpha=1;}
 // Match the existing painted service rim. The approach joins the normal
 // battle path before units may be shot; the core's time and range stay intact.
 const entryEnd=.16;
 function mob(e){
  const reveal=Math.max(0,1-e.range/entryEnd);
  return [870-e.range*550+112*reveal*reveal,
   (e.lane===0?300+e.range*48-33*reveal:410-e.range*26+20*reveal)-(e.formation&&e.kind==='cutter'?24:0)+(e.side||0)];
 }
 function entryMask(){
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(856,0);ctx.lineTo(856,201);
  ctx.lineTo(878,219);ctx.lineTo(875,246);ctx.lineTo(892,269);
  ctx.lineTo(899,314);ctx.lineTo(887,364);ctx.lineTo(862,432);ctx.lineTo(826,510);
  ctx.lineTo(805,H);ctx.lineTo(0,H);ctx.closePath();ctx.clip();
 }
 // Two low-contrast prints use the same cached stamp as the contact
 // shadows. Key to distance: idle/stunned legs do not throw new dust.
 function floorSigns(e,x,y){
  if(tm.matches||e.range>=.91||e.range<.012)return;
  const heavy=e.kind==='bulwark',stride=heavy?.047:.037;
  for(let n=0;n<2;n++){
   const step=Math.floor(e.range/stride)-n, r=step*stride;
   if(step<0)continue;
   const age=(e.range-r)/stride;
   const [px,py]=mob({...e,range:r});
   ctx.globalAlpha=(heavy?.23:.16)*Math.max(0,1-age/2.05);
   ground(px+(heavy?22:19),py+((step+e.id)%2?9:-2),heavy?39:26);
  }
  ctx.globalAlpha=1;
  const beat=(e.range/stride)%1;
  if(heavy&&e.range>=entryEnd&&beat<.21){
   ctx.fillStyle='#b9a477';ctx.globalAlpha=.15*(1-beat/.21);ctx.beginPath();
   ctx.ellipse(x+21+beat*56,y+7,9+beat*28,2+beat*7,-.11,0,Math.PI*2);ctx.fill();
   ctx.globalAlpha=1;
  }
 }
 function sparks(px,py,life,seed,count,color){
  if(tm.matches)count=Math.min(4,count);
  ctx.save();ctx.strokeStyle=color;ctx.lineWidth=2.1;ctx.globalAlpha=Math.max(0,1-life*2.4);
  for(let j=0;j<count;j++){
   const a=j*2.39996+seed,dx=Math.cos(a),dy=Math.sin(a)*.67,r=6+(42+j*3)*life;
   ctx.beginPath();ctx.moveTo(px+dx*r,py+dy*r);ctx.lineTo(px+dx*(r+5+j),py+dy*(r+5+j));ctx.stroke();
  }ctx.restore();
 }
 function course(a,b,pr,arc=0){return [a[0]+(b[0]-a[0])*pr,a[1]+(b[1]-a[1])*pr-Math.sin(pr*Math.PI)*arc];}
 // Combat is hitscan in the core: the impact, HP change and contact sound
 // share a tick. The readable trail retracts afterwards instead of arriving late.
 function traces(s,a,b,e){
  const age=s.time-e.time,large=e.type==='lance',hit=e.type==='weak-hit',panel=e.type==='ricochet',boost=e.enhanced,quiet=tm.matches;
  const h=large?9:hit?14:6, tail=Math.min(.95,age/(large?.25:.18));
  const r=course(a,b,tail,h), mid=course(r,b,.5,h*.48);
  const fall=Math.max(0,1-age/(large?.28:.21));
  if(fall){
   ctx.save();ctx.lineCap='round';ctx.globalAlpha=fall*(quiet?.60:.87);
   const pass=(color,width)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...r);ctx.quadraticCurveTo(...mid,...b);ctx.stroke();};
   pass(large?'#704a36':hit?'#78688c':'#444f49',large?17:hit?8:5);
   pass(large?'#d79b59':hit?'#b5a6c1':boost?'#96bfa7':'#acc4ae',large?8:hit?4:2.7);
   if(!quiet)pass(large?'#ffedb0':'#e7eee0',large?2.7:1.2);
   ctx.globalAlpha=fall*.82;
   const tint=large?'#ffdb96':hit?'#dac9df':panel?'#ceab7d':'#e7ddbb';
   ctx.fillStyle=tint;
   const flare=large?14:hit?9:6;
   ctx.beginPath();ctx.ellipse(b[0],b[1],flare*(1+age),flare*.36,-.32,0,Math.PI*2);ctx.fill();
   if(!quiet&&age<.075){ctx.beginPath();ctx.ellipse(a[0]+9,a[1],large?15:7,large?5:3,-.09,0,Math.PI*2);ctx.fill();}
   ctx.restore();
   sparks(b[0],b[1],age,e.time,large?14:hit?9:panel?5:4,tint);
  }
 }
 function releaseFor(s){
  return s.events.findLast(e=>e.type==='release'&&s.time-e.time<=.22);
 }

 function walkPose(e,t,ev){
  const armored=e.kind==='bulwark',prefix=armored?(e.shield?'bulwark':'bulwarkOpen'):'cutter';
  const struck=ev.findLast(v=>v.type==='enemy-strike'&&v.id===e.id);
  const took=ev.findLast(v=>v.target===e.id&&(v.type==='bolt'||v.type==='shatter'||v.type==='support-pulse'));
  if(e.kind==='cutter'&&e.rushStart>t)return 'cutterBrace';
  if(e.kind==='cutter'&&e.rushUntil>t)return 'cutterLunge';
  if(took&&t-took.time<.12&&!e.shield)return prefix+'Hit';
  if(armored&&e.shield&&ev.some(v=>v.type==='screen-impact'&&v.id===e.id&&t-v.time<.27))return 'bulwarkPulse';
  if(armored&&e.shield&&e.pulseAt>t)return 'bulwarkBrace';
  if(e.range>=.94){
   const attacking=(struck&&t-struck.time<.28)||(e.next>t&&e.next-t<.22);
   if(attacking&&!tm.matches)return armored?prefix+'WalkB':'cutterStrike';
   return prefix;
  }
  if(armored&&!e.shield&&e.stunUntil>t)return 'bulwarkOpen';
  if(tm.matches)return prefix;
  // Advance frames with distance rather than wall clock so stopped legs do not treadmill.
  const i=(Math.floor(e.range*(armored?44:36))+e.id)%4;
  return i===1?prefix+'WalkA':i===3?prefix+'WalkB':prefix;
 }
 function wreck(e,age){
  const [ex,ey]=mob(e),armored=e.kind==='bulwark',col=armored?'#d6b285':'#ccdad0';
  const lifetime=armored?1.5:.86;
  const fadeAt=tm.matches?.22:lifetime*.67, alpha=age<fadeAt?1:Math.max(0,1-(age-fadeAt)/(lifetime-fadeAt));
  const family=armored&&!e.shield?'bulwarkOpen':e.kind;
  const art=imgs[family+(age<.09&&!tm.matches?'Hit':'Down')];
  if(art)sprite(art,ex,ey,armored?205:160,alpha);
  if(age<.40)sparks(ex,ey-34,age,e.id,armored?13:8,col);
 }
 // Role markers live on the floor and don't cover the painted silhouettes.
 // A brace joins only the pair that actually shares a shield.
 function roleSigns(s){
  if(s.phase!=='waves')return;
  const target=s.breakReady<=s.time?g.breakTarget(s):null;
  for(const unit of s.targets){
   if(unit.hp<=0||unit.range<.17)continue;
   const [x,y]=mob(unit),lead=g.covering(s,unit);
   ctx.save();ctx.translate(x,y+13);ctx.lineWidth=3;ctx.lineJoin='round';
   if(lead){
    const [lx,ly]=mob(lead);
    ctx.setLineDash([5,7]);ctx.strokeStyle='rgba(201,166,110,.75)';ctx.beginPath();
    ctx.moveTo(10,3);ctx.quadraticCurveTo((lx-x)*.55,Math.max(6,ly-y+11),lx-x,ly-y+3);ctx.stroke();
    ctx.setLineDash([]);
   }
   if(unit.shield){
    ctx.fillStyle=unit===target?'#866c41':'#39362a';ctx.strokeStyle=unit===target?'#f1d39a':'#c1a46e';
    ctx.beginPath();ctx.moveTo(-14,-7);ctx.lineTo(14,-7);ctx.lineTo(12,2);ctx.lineTo(0,8);ctx.lineTo(-12,2);ctx.closePath();ctx.fill();ctx.stroke();
   }else if(unit.kind==='cutter'){
    ctx.strokeStyle=unit.rushUntil>s.time?'#f5c291':'#97b9ae';ctx.beginPath();
    for(const n of [-8,3]){ctx.moveTo(n+4,-7);ctx.lineTo(n-2,0);ctx.lineTo(n+4,7);}
    ctx.stroke();
   }
   ctx.restore();
  }
 }
 function bossTell(s,x,y){
  const warning=g.bossWarning(s);
  if(!warning)return;
  const {kind,beat,beats,coversAll,coversFirst}=warning;
  const span=beat===2?.32:s.boss.current.prepare;
  const progress=Math.max(0,Math.min(1,1-(warning.first-s.time)/span));
  const brass='#e2b086',stone='#be9a75',jade='#b7cdbf';
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  if(kind==='sweep'){
   // The attack travels along the service lane; the teeth point toward the player.
   ctx.fillStyle='#ae593232';ctx.fillRect(56,311,682,101);
   ctx.strokeStyle=brass;ctx.lineWidth=3;ctx.setLineDash([16,10]);ctx.strokeRect(57,312,682,100);ctx.setLineDash([]);
   ctx.globalAlpha=.87;ctx.beginPath();
   for(let i=0;i<5;i++){
    const k=121+i*121;
    ctx.moveTo(k+14,353);ctx.lineTo(k,362);ctx.lineTo(k+14,371);
   }
   ctx.stroke();ctx.globalAlpha=1;
   ctx.fillStyle=brass;ctx.fillRect(739-progress*675,310,Math.min(675,progress*675),4);
  }else if(kind==='rupture'){
   // Ground fracture, not a second arbitrary orange area ring.
   ctx.fillStyle='#b5733a32';ctx.strokeStyle=stone;
   ctx.lineWidth=3;ctx.setLineDash([6,9]);ctx.beginPath();ctx.ellipse(x,y,122,65,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([]);
   ctx.lineWidth=2+progress*2;ctx.strokeStyle=brass;ctx.beginPath();
   ctx.moveTo(x-122,y+11);ctx.lineTo(x-68,y-1);ctx.lineTo(x-50,y+17);ctx.lineTo(x-5,y-4);
   ctx.lineTo(x+24,y+9);ctx.lineTo(x+55,y-22);ctx.lineTo(x+112,y-28);
   ctx.moveTo(x-50,y+17);ctx.lineTo(x-24,y+39);
   ctx.moveTo(x+24,y+9);ctx.lineTo(x+52,y+32);ctx.stroke();
  }else if(beats===2){
   // One ring loses its emphasis after the first real pulse; the remaining
   // outer ring identifies the second contact in both motion settings.
   const rings=beat===2?[[142,85,false]]:[[94,49,false],[142,85,true]];
   ctx.fillStyle='#90b5a02a';ctx.strokeStyle=jade;
   for(const [w,h,reserve] of rings){
    ctx.lineWidth=reserve?2:3+progress*2;ctx.setLineDash(reserve?[7,10]:[]);
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);if(!reserve)ctx.fill();ctx.stroke();
   }
   ctx.setLineDash([]);
   for(let i=0;i<2;i++){
    const px=x-9+i*18;ctx.fillStyle=i===0&&beat===2?'#46534b':jade;
    ctx.beginPath();ctx.arc(px,y+64,5,0,Math.PI*2);ctx.fill();
   }
  }
  if(coversFirst){
   ctx.fillStyle=coversAll?'#bed6c7':'#e2b086';
   ctx.fillRect(x-26,y+76,coversAll?52:26,4);
  }
  ctx.restore();
 }
 function draw(){
  ctx.drawImage(imgs.scene,0,0,W,H);
  const s=state;
  if(!s)return;
  const t=s.time,b=s.boss,x=206+s.stance*8,y=389+s.stance*32,phase=s.phase,ev=s.events;
  const recent=type=>ev.findLast(e=>e.type===type&&t-e.time<.27);
  const tell=['tell','pulse'].includes(b?.state)?b.current?.id:null,releaseNow=releaseFor(s);
  const pulse=ev.findLast(e=>e.type==='support-pulse'&&t-e.time<.48);
  const heavyContact=ev.findLast(e=>(e.type==='lance'||e.type==='support-pulse')&&e.target==='relay'&&t-e.time<.16);
  if(tell&&phase==='boss')bossTell(s,x,y);
  roleSigns(s);
  if(b||phase==='intro'){
   const wrecked=phase==='collapse'||phase==='won';
   const deathAge=t-(s.killAt??t);
   const a=phase==='intro'?Math.max(.20,Math.min(1,(t-s.introAt)/1.15)):1;
   const pose=wrecked?(phase==='won'||deathAge>=.68||tm.matches?'relayBreakdown':'relayCollapse'):
    phase==='boss'&&releaseNow?(releaseNow.kind==='sweep'?'relaySweep':releaseNow.kind==='rupture'?'relayRupture':
     releaseNow.pulse===2?'relayCounterstroke':'relaySurge'):
    tell?'relayCharge':b?.state==='open'?(heavyContact?'relayStagger':'relayOpen'):'relay';
   sprite(imgs[pose],752,380,354,a);
   if(pose==='relayStagger'&&heavyContact.type==='lance')sparks(751,252,t-heavyContact.time,3,10,'#ecbd83');
   if(phase==='collapse'&&deathAge<.77){
    if(deathAge<.32)sparks(723,232,deathAge,3.5,15,'#f1c38a');
    if(deathAge>=.32)sparks(798,318,deathAge-.32,5,9,'#b2beab');
   }
  }
  for(const e of ev){
   const age=t-e.time;
   if(e.type==='wreck'&&age<(e.kind==='bulwark'?1.5:.86))wreck(e,age);
  }
  const enemies=s.targets.map(e=>({e,xy:mob(e)})).sort((a,b)=>a.xy[1]-b.xy[1]);
  for(const {e,xy:[ex,ey]} of enemies){
   const crossing=e.range<entryEnd;
   if(crossing){ctx.save();entryMask();}
   floorSigns(e,ex,ey);
   if(e.rushUntil>t&&e.rushStart<=t&&!tm.matches){
    ctx.save();ctx.fillStyle='#c6b58c';const p=(t-e.rushStart)/.48;
    for(let n=0;n<3;n++){
     ctx.globalAlpha=Math.max(0,(1-p)*(.33-.07*n));ctx.beginPath();
     ctx.ellipse(ex+45+17*n+p*30,ey+3+n*3,12+n*2+p*17,2+n,p*.1,0,Math.PI*2);ctx.fill();
    }ctx.restore();
   }
   sprite(imgs[walkPose(e,t,ev)],ex,ey,e.kind==='cutter'?160:205);
   if(crossing)ctx.restore();
   const strike=ev.findLast(v=>v.type==='enemy-strike'&&v.id===e.id&&t-v.time<.25);
   if(strike&&e.kind==='bulwark')sparks(ex-64,ey-3,t-strike.time,e.id,8,'#ddbd89');
   if(e.shield){
    const ping=ev.findLast(v=>v.type==='ricochet'&&v.target===e.id&&t-v.time<.22);
    if(ping){
     ctx.save();ctx.globalAlpha=Math.max(0,1-(t-ping.time)/.22);
     ctx.strokeStyle='#e2c49a';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(ex-18,ey-30,37,48,-.32,2.0,4.5);ctx.stroke();ctx.restore();
    }
   }
  }
  // A quiet, sand-colored projected pressure path. Drawn from actual attack
  // state, so a destroyed/opened shield cannot keep warning or fire it.
  const screen=g.screenThreat(s);
  const screenHit=ev.findLast(e=>e.type==='screen-impact'&&t-e.time<.34);
  if(screen||screenHit){
   const [sx,sy]=mob(screen||screenHit),from=[sx-62,sy-23],to=[x+34,y-45];
   ctx.save();
   if(screen){
    const left=screen.pulseAt-t;
    ctx.globalAlpha=.44;ctx.fillStyle='#ba9d6f';ctx.beginPath();
    ctx.moveTo(from[0],from[1]);ctx.lineTo(to[0],to[1]-13);ctx.lineTo(to[0],to[1]+9);ctx.closePath();ctx.fill();
    ctx.globalAlpha=.89;ctx.strokeStyle='#eed2a0';ctx.setLineDash([7,8]);ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(...from);ctx.lineTo(...to);ctx.stroke();
    ctx.setLineDash([]);ctx.lineWidth=5;ctx.beginPath();ctx.arc(from[0]+4,from[1]-12,8,0,(1-Math.max(0,left/.82))*Math.PI*2);ctx.stroke();
   }else {
    const age=t-screenHit.time,shift=tm.matches?1:Math.max(0,1-age/.22);
    const [fx,fy]=course(to,from,shift);
    ctx.globalAlpha=Math.max(0,1-age/.34);ctx.strokeStyle='#d7bb88';ctx.lineWidth=5;
    ctx.beginPath();ctx.ellipse(fx,fy,12+age*24,23+age*22,.23,1.1,4.6);ctx.stroke();
    sparks(to[0],to[1],age,3,7,'#e8d2a1');
   }
   ctx.restore();
  }
  const evt=recent('lance')||recent('bolt')||recent('weak-hit')||recent('ricochet');
  const impact=recent('hurt');
  const moving=!tm.matches&&Math.abs(s.goal-s.stance)>.05;
  const pose=phase==='lost'?'down':phase==='won'||phase==='collapse'&&t-s.killAt>=1.1?'clear':
   impact&&impact.dealt>4?'hit':evt?.type==='lance'&&t-evt.time<.25?'heavy':
   s.guardUntil>t?'guard':moving?(s.goal>s.stance?'stepB':'stepA'):
   evt&&t-evt.time<.18?(evt.type==='weak-hit'?'precision':'fire'):
   (phase==='waves'||phase==='boss')&&s.nextShot>t&&s.nextShot-t<.14?'charge':
   (s.targets.length||phase==='boss')?'track':'idle';
  sprite(imgs[pose],x,y,258);
  const lock=s.support, quiet=tm.matches, glide=quiet?0:Math.sin(t*2.5)*3;
  const age=pulse?t-pulse.time:0;
  const advance=lock?Math.max(0,1-(lock.at-t)/.16):pulse?Math.max(0,1-age/.36):0;
  const rise=phase==='boss'?13:8;
  const mx=x+112+(quiet?0:advance*31),my=y-190+glide-(quiet?0:advance*rise);
  const drone=lock?'mekikAim':pulse?'mekikVent':tell?'mekikManeuver':'mekik';
  if(phase!=='lost'){
   ctx.save();ctx.globalAlpha=.34;ground(mx,my+92,55);ctx.restore();
   const image=imgs[drone];ctx.drawImage(image,mx-61,my-60,122,122);
  }
  if(pulse){
   const e=s.targets.find(e=>e.id===pulse.target)||ev.findLast(e=>e.type==='wreck'&&e.id===pulse.target);
   const hit=e?mob(e):null,dst=hit?[hit[0]-16,hit[1]-57]:pulse.target==='relay'?[750,256]:null;
   if(dst){
    const color=pulse.enchanted?'#dfcf9b':'#b9dccc';
    if(age<.25){
     // Impact is already resolved; draw a retracting ion ribbon, not a projectile with a fake late hit.
     const from=[mx+31,my+4],tail=course(from,dst,quiet?.52:Math.min(.96,age/.26),31);
     const mid=course(tail,dst,.52,23);
     ctx.save();ctx.globalAlpha=(quiet?.55:.81)*(1-age/.25);ctx.lineCap='round';
     for(const [shade,w] of [['#526657',9],[color,5],['#e7f1dc',1.5]]){
      ctx.strokeStyle=shade;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...tail);ctx.quadraticCurveTo(...mid,...dst);ctx.stroke();
     }
     ctx.restore();
    }
    if(age<.32){
     ctx.save();ctx.globalAlpha=.8*(1-age/.32);ctx.strokeStyle=color;ctx.lineWidth=3;
     ctx.beginPath();ctx.ellipse(dst[0],dst[1],7+age*54,4+age*28,-.3,0,Math.PI*2);ctx.stroke();ctx.restore();
     sparks(...dst,age,2,7,color);
    }
   }
  }
  const ward=recent('guard-relief');
  if(ward)sparks(x+53,y-79,t-ward.time,ward.time,9,'#bad7cd');
  const echo=recent('relic-echo');
  if(echo){
   const body=id=>s.targets.find(o=>o.id===id)||ev.findLast(o=>o.type==='wreck'&&o.id===id);
   const from=body(echo.from),to=body(echo.target);
   if(from&&to){
    const [sx,sy]=mob(from),[tx,ty]=mob(to),age=t-echo.time;
    ctx.save();ctx.globalAlpha=Math.max(0,1-age*3);ctx.strokeStyle='#cfbfdc';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(sx,sy-36);ctx.quadraticCurveTo((sx+tx)/2,Math.min(sy,ty)-67,tx,ty-37);ctx.stroke();ctx.restore();
   }
  }
  window.RelayPilotFx?.drawAction(ctx,s,{x,y,reduced:tm.matches,position:mob});
  if(evt){
   const target=s.targets.find(e=>e.id===evt.target)||ev.findLast(e=>e.type==='wreck'&&e.id===evt.target);
   const hit=target?mob(target):null,p=hit?[hit[0]-20,hit[1]-55]:evt.target==='relay'?(evt.type==='ricochet'?[703,307]:[750,256]):null;
   const at=evt.stance??s.stance;
   if(p)traces(s,[279+at*8,297+at*32],p,evt);

  }
 }
 const relicCue={
  bossImpact:['rele-disi','çekirdek hasarı'],echoBounce:['yorunge-prizmasi','seken hasar'],
  impactGuard:['yirtik-diyafram','hasar önlendi'],companion:['yorunge-pusulasi','Mekik hasarı']
 };
 const kitCue=q('[data-kit-cue]');
 let kit=null,gearEvent=null,gearQueue=[],gearUntil=0,seenGear=new Set();
 function gearFeedback(s,active){
  const start=s.events.indexOf(gearEvent)+1;
  gearEvent=s.events.at(-1)||null;
  for(let i=start;active&&i<s.events.length;i++){
   const e=s.events[i],aura=s.gear.aura,config=relicCue[aura];
   if(s.time-e.time>.25)continue;
   const bonus=config?({bossImpact:e.relicBonus,echoBounce:e.type==='relic-echo'&&e.damage,
    impactGuard:e.type==='guard-relief'&&e.damage,companion:e.type==='support-pulse'&&e.bonus})[aura]:0;
   if(e.weaponBonus&&kit?.weaponLabel&&!seenGear.has('weapon')){
    seenGear.add('weapon');gearQueue.push([kit.weaponLabel,kit.weaponIcon,'+'+e.weaponBonus+' atış hasarı']);
   }
   if(bonus&&kit?.relicLabel&&!seenGear.has(aura)){
    seenGear.add(aura);gearQueue.push([kit.relicLabel,'assets/station/relics/'+config[0]+'.webp',(aura==='impactGuard'?bonus:'+'+bonus)+' '+config[1]]);
   }
  }
  if(!active){kitCue.hidden=true;return;}
  if(s.time<gearUntil)return;
  const next=gearQueue.shift();
  kitCue.hidden=!next;
  if(next){
   const [title,icon,detail]=next;gearUntil=s.time+1.55;
   kitCue.querySelector('img').src=icon;
   updateText('[data-kit-cue] b',title);updateText('[data-kit-cue] small',detail);
  }
 }
 const cues={sweep:'Tarama',rupture:'Zemin çatlağı',surge:'Çift darbe'};
 const progress={threat:q('.approach progress'),enemy:q('.enemy progress'),hp:q('.integrity progress')};
 progress.threat.max=g.threatCount;
 let meterStep=-1;
 function gauge(n,v){if(n.value!==v)n.value=v;}
 function statusWindow(b,t){
  const kind=b?.state, signal=q('.signal');
  const mode=kind==='tell'||kind==='pulse'?'incoming':kind==='open'?'opening':'';
  if(signal.dataset.window!==mode){signal.dataset.window=mode;meterStep=-1;}
  if(!mode)return;
  const span=kind==='tell'?b.current.prepare:kind==='pulse'?.32:b.current.recover;
  const fill=Math.max(0,Math.min(100,Math.ceil((b.until-t)*100/span)));
  if(meterStep!==fill){meterStep=fill;signal.style.setProperty('--window',fill+'%');}
 }
 function hud(){
  const s=state,b=s.boss,f=s.phase;
  q('.approach').hidden=f!=='waves';
  gauge(progress.threat,s.foesDown);updateText('[data-threat]',s.foesDown+'/'+s.mode.count);
  q('.enemy').hidden=!b;
  if(b){if(progress.enemy.max!==b.max)progress.enemy.max=b.max;gauge(progress.enemy,Math.max(0,b.hp));}
  q('.enemy').dataset.exposed=b?.state==='open'?'yes':'';
  q('[data-boss-phase]').hidden=!b?.rage;
  q('[data-charge]').hidden=s.charge===0;updateText('[data-charge]',s.charge);
  const chosen=f==='waves'?g.breakTarget(s):null;
  const breakHint=f==='waves'?(chosen?'Hedef kalkanı açar; şarj gerekmez.':'Siperli yaklaşınca kalkanını açar; şarj gerekmez.'):
   'Röle çekirdeği açıkken karşılık şarjı kullanır: '+s.charge+' / 2.';
  gauge(progress.hp,s.hp);updateText('[data-hp]',s.hp+'%');
  q('.integrity').dataset.low=s.hp<=29?'yes':'';
  const warning=g.bossWarning(s),active=f==='waves'||f==='boss';
  gearFeedback(s,active);
  const prompt=g.prompts(s),actGuard=prompt.guard,actBreak=prompt.break;
  const readEvent=(kind,span)=>s.events.findLast(e=>e.type===kind&&s.time-e.time<span);
  const absorb=readEvent('deflect',.92),broke=readEvent('shatter',.75);
  const target=chosen;
  const screened=f==='waves'&&s.targets.some(r=>r.range>=.17&&g.covering(s,r));
  const targetsProtector=target&&s.targets.some(r=>r.range>=.17&&g.covering(s,r)===target);
  const raised=s.guardUntil>s.time,screen=g.screenThreat(s);
  let cue='';
  if(f==='intro')cue='Röle uyanıyor';
  else if(f==='collapse')cue='Çekirdek sönüyor';
  else if(warning?.beat===2)cue=warning.coversAll?'İkinci darbeye siper açık':warning.now?'İkinci darbe · Şimdi siper':warning.locked?'İkinci darbe · Siper doluyor':'İkinci darbe geliyor';
  else if(warning)cue=cues[warning.kind]+(warning.now?' · Şimdi siper':warning.coversAll?' · Siper açık':
   warning.coversFirst?' · Siper yalnız ilk darbeye':warning.locked?' · Siper doluyor':' · Hazırlan');
  else if(b?.state==='open'){
   cue=actBreak?(absorb?.chargeGained?'Şarj +1 · Kırıcı!':'Çekirdek açık · Kırıcı'):
    s.charge?'Çekirdek açık · Kırıcı doluyor':'Çekirdek açık · Nöbetçi ateşte';
  }else if(screen)cue=actGuard?'Kalkan baskısı · Şimdi siper':
   targetsProtector&&actBreak?'Kalkan arkayı koruyor · Kırıcı':s.guardUntil>=screen.pulseAt?'Kalkan baskısı · Siper açık':'Kalkan baskısı · Hazırlan';
  else if(actGuard)cue='Şimdi siper al';
  else if(actBreak)cue=targetsProtector?'Kalkan arkayı koruyor · Kırıcı':'Siperli hedef · Kırıcı';
  else if(s.targets.some(e=>e.rushStart>s.time))cue='Kesici atılmaya hazırlanıyor';
  else if(s.targets.some(e=>e.rushUntil>s.time))cue='Kesici öne atıldı';
  else if(readEvent('support-pulse',.74))cue='Mekik açıklığı vurdu';
  else if(broke)cue='Kalkan düştü';
  else if(absorb?.chargeGained)cue='Siper tuttu · Şarj +1';
  else if(absorb)cue='Siper tuttu';
  else if(raised&&active)cue='Siper açık';
  else if(screened)cue='Kesici kalkanın arkasında';
  updateText('.call',cue);
  statusWindow(f==='boss'?b:null,s.time);
  q('[data-skill=guard]').dataset.ready=actGuard?'now':'';
  q('[data-skill=break]').dataset.ready=actBreak?'now':'';
  for(const key of ['guard','break']){
   const btn=q('[data-skill='+key+']'),left=Math.max(0,(key==='guard'?s.guardReady:s.breakReady)-s.time);
   btn.disabled=!active||left>0;
   const stateLabel=!active?'Henüz kullanılamıyor':left>0?Math.ceil(left)+' saniye bekleme':'Hazır';
   const hint=(key==='guard'?'Siper, S tuşu. ':('Kırıcı, K tuşu. '+breakHint+' '))+stateLabel;
   if(btn.getAttribute('aria-description')!==hint)btn.setAttribute('aria-description',hint);
   const meter=Math.floor(100-100*Math.min(1,left/(key==='guard'?5.6:5.4)));
   if(btn.dataset.meter!==String(meter)){btn.dataset.meter=meter;btn.style.setProperty('--ready-fill',meter+'%');}
  }
  if(f==='won'||f==='lost'){
   m.dataset.state=f;updateText('.call','');updateText('[data-title]',f==='won'?'Kör Röle sustu':'Hat düştü');
   updateText('[data-kicker]',f==='won'?'SAHA TEMİZ':'GERİ ÇEKİLME');
   updateText('[data-copy]',f==='won'?'Saha provası tamamlandı. Bu sürüm ödül vermez.':({'sweep':'Son darbe taramaydı. “Şimdi siper” yazınca bas.',rupture:'Son darbe zemin çatlağıydı. Sayaç bitmeden Siper al.',surge:'Son darbe çift vuruştu. Siper’i ilk darbeye yakın aç.',cutter:'Kesici yaklaştı. Siper için son yaklaşmayı bekle.',bulwark:'Siperli yaklaşınca Kırıcı ile kalkanını sök.','bulwark-pulse':'Son darbe kalkan baskısıydı. Uyarı gelince Siper al.',timeout:'Hat süre içinde temizlenmedi. Açık çekirdekte dolu Kırıcı’yı kullan.'}[s.enemyLastHit]||'Nöbetçi hattı tutamadı.'));
   if(f==='won'&&bridge)showPayout();
   const report=q('[data-field-report]'),hpLeft=b?Math.max(0,Math.ceil(b.hp/b.max*100)):0;
   report.hidden=f!=='lost';
   if(f==='lost'){
    updateText('[data-report-label]',b?'Röle gövdesi':'Hat temizliği');
    updateText('[data-report-value]',b?'%'+hpLeft+' kaldı':s.foesDown+' / '+s.mode.count);
    const meter=q('[data-report-progress]');meter.max=b?100:s.mode.count;meter.value=b?hpLeft:s.foesDown;meter.setAttribute('aria-label',b?'Kalan Röle gövdesi':'Yenilen düşman sayısı');
   }
   q('[data-battle-time]').hidden=false;
   updateText('[data-battle-time]',(s.time.toFixed(1).replace('.',','))+' sn · '+(depth===1?'Saha keşfi':'Gömülü kat'));
   updateText('[data-start]',f==='won'?'Tekrar oyna':'Rövanş');q('[data-next]').hidden?q('[data-start]').focus():q('[data-next]').focus();
  }
 }
 function readKit(){
  if(!bridge)return null;
  try{return bridge.loadout();}catch{return null;}
 }
 function showKit(){
  const kit=readKit(),labels=[kit?.weaponLabel,kit?.relicLabel].filter(Boolean);
  q('[data-kit]').hidden=!labels.length;updateText('[data-kit]',labels.join(' · '));
  return kit;
 }
 function showPayout(){
  let receipt=null;try{receipt=claim?.();}catch{}
  const reward=receipt?.ok?receipt.reward:0;
  q('[data-trophy]').hidden=!(reward>0);
  if(reward>0)updateText('[data-drop]',reward+' Parça');
  updateText('[data-copy]',receipt?.ok?(reward>0?'Parçalar depoya eklendi.':'Bu sahanın ilk zafer ödülü daha önce alındı.'):(receipt?.notice||'Ödül kaydedilemedi.'));
  q('[data-retry]').hidden=receipt?.ok===true||!claim;
  offerNext(receipt?.ok?bridge.choice(depth+1):null,reward>0);
 }
 function offerNext(next,earned=false){
  const selectable=next?.unlocked===true;
  q('[data-next]').hidden=!selectable;
  q('[data-unlock]').hidden=!selectable;
  if(selectable){
   updateText('[data-next]',next.title+' →');
   updateText('[data-unlock]',(earned?'Açıldı: ':'Açık: ')+next.title+' · Kalkan baskını ve çift darbe');
  }
 }
 if(bridge){
  q('[data-depart]').hidden=false;
  q('[data-depart]').addEventListener('click',askWithdrawal);
  q('[data-stay]').addEventListener('click',()=>exitConfirm.close());
  q('[data-confirm-exit]').addEventListener('click',()=>{exitConfirm.close();bridge.close();});
  exitConfirm.addEventListener('close',()=>{clearTiming();q('[data-depart]').focus({preventScroll:true});});
  updateText('.fine','Yerel hesap önizlemesi · Derecesiz');showKit();offerNext(bridge.choice(2));
  q('[data-retry]').addEventListener('click',()=>{if(state?.phase==='won')showPayout();});
 }
 function frame(t){
  if(m.dataset.state!=='fight')return;
  if(document.hidden||exitConfirm.open){clearTiming();}else{
   if(prior!==null)budget+=Math.min(100,Math.max(0,t-prior));prior=t;
   while(budget>=20){budget-=20;g.step(state,input.next());}
   draw();soundEvents(state);hud();
  }
  if(m.dataset.state==='fight')raf=requestAnimationFrame(frame);
 }
 async function start(runDepth){
  enableSound();
  try{await art;}catch{updateText('[data-copy]','Savaş varlıkları yüklenemedi.');return;}
  if(m.dataset.state==='fight')return;
  if(runDepth!==1&&!bridge?.choice(runDepth)?.unlocked)return;
  depth=runDepth;allowNativeBack=false;
  cancelAnimationFrame(raf);kit=showKit();gearEvent=null;gearQueue=[];gearUntil=0;seenGear=new Set();
  state=g.create(kit,depth);lastCue=null;m.dataset.state='fight';
  progress.threat.max=state.mode.count;
  updateText('.location small',depth===1?'KARANTİNA · 07':'GÖMÜLÜ KAT · 07');
  q('[data-next]').hidden=true;q('[data-unlock]').hidden=true;
  const run=state;claim=bridge?.begin(()=>({
   phase:run.phase,foesDown:run.foesDown,bossDown:run.killAt!==null&&run.boss?.hp<=0,timeMs:Math.round(run.time*1000)
  }),depth)||null;
  q('[data-trophy]').hidden=true;q('[data-retry]').hidden=true;q('[data-battle-time]').hidden=true;q('[data-field-report]').hidden=true;updateText('[data-battle-time]','');clearTiming();
  q('[data-skill=guard]').focus();draw();hud();raf=requestAnimationFrame(frame);
 }
 q('[data-start]').addEventListener('click',()=>start(depth));
 q('[data-next]').addEventListener('click',()=>start(depth+1));
 function queueAction(key){
  if(m.dataset.state!=='fight'||exitConfirm.open||q('[data-skill='+key+']').disabled)return false;
  return input.push(key);
 }
 for(const k of ['guard','break'])q('[data-skill='+k+']').addEventListener('click',()=>queueAction(k));
 document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.repeat||e.altKey||e.ctrlKey||e.metaKey||!['KeyS','KeyK'].includes(e.code))return;
  if(queueAction(e.code==='KeyS'?'guard':'break'))e.preventDefault();
 });
 q('[data-audio]').addEventListener('click',()=>{muted=!muted;enableSound();if(mix)mix.gain.value=muted?0:.68;q('[data-audio]').setAttribute('aria-pressed',String(!muted));updateText('[data-audio]',muted?'Ses kapalı':'Ses açık');});
 document.addEventListener('visibilitychange',()=>{clearTiming();if(document.hidden)audio?.suspend().catch(()=>{});else if(audio&&!muted)enableSound();});
})();
