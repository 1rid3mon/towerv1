'use strict';
const fs=require('node:fs'),p=require('node:path'),a=require('node:assert/strict'),{chromium,webkit}=require('playwright');
const stage=p.resolve(process.argv[2]),engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium',out=process.env.RELAY_STILLS,record=process.env.RELAY_RECORD;
const known={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp'},base='https://relay.example.test';
async function run(b,width,height,policy){
 const page=await b.newPage({viewport:{width,height},hasTouch:true});
 if(policy==='portrait')await page.emulateMedia({reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',x=>errors.push(x.message));
 try{
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),f=p.resolve(stage,'.'+u.pathname);
    if(!f.startsWith(stage+p.sep)||!fs.existsSync(f)||u.origin!==base)return r.abort();
    return r.fulfill({path:f,contentType:known[p.extname(f)]||'application/octet-stream'});
  });
  await page.addInitScript(()=>{
   const native=CanvasRenderingContext2D.prototype.drawImage,clip=CanvasRenderingContext2D.prototype.clip;
   window.relayEntryMasks=0;
   CanvasRenderingContext2D.prototype.clip=function(...args){window.relayEntryMasks++;return clip.apply(this,args);};
   window.relayPainted=new Set();
   CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    const url=image.currentSrc||'';
    if(url.includes('/assets/dungeon/pilot/')){window.relayLastPaint=url.split('/').at(-1);relayPainted.add(window.relayLastPaint);if(window.relayLastPaint.startsWith('relay-'))window.relayBossPaint=window.relayLastPaint;if(window.relayLastPaint.startsWith('sentinel-'))window.relaySentinelPaint=window.relayLastPaint;}
    return native.call(this,image,...args);
   };
  });
  if(!record)await page.addInitScript(()=>{
   let id=0;const map=new Map();
   requestAnimationFrame=fn=>{map.set(++id,fn);return id;};cancelAnimationFrame=i=>map.delete(i);
   window.advance=t=>{const keys=[...map];map.clear();keys.forEach(([,fn])=>fn(t));};
  });
  await page.goto(base+'/relay-pilot.html');
  a.match(await page.locator('.brief').innerText(),/şarjı kazan[\s\S]+çekirdeği açılınca/);
  if(out&&policy==='play'&&width===568)await page.screenshot({path:p.join(out,engine+'-568-brief.png')});
  let stream;const captured=[];
  if(record){
   fs.mkdirSync(record,{recursive:true});
   stream=await page.context().newCDPSession(page);
   stream.on('Page.screencastFrame',r=>{
    void stream.send('Page.screencastFrameAck',{sessionId:r.sessionId});
    const file='frame-'+String(captured.length).padStart(5,'0')+'.jpg';
    fs.writeFileSync(p.join(record,file),Buffer.from(r.data,'base64'));captured.push([file,r.metadata.timestamp]);
   });
   await stream.send('Page.startScreencast',{format:'jpeg',quality:84,maxWidth:width,maxHeight:height,everyNthFrame:1});
  }
  await page.locator('[data-start]').tap();
  const main=page.locator('main');await page.locator('main[data-state=fight]').waitFor();
  const bounds=await page.locator('canvas').boundingBox();
  a.ok(Math.abs(bounds.width-width)<1&&Math.abs(bounds.height-height)<1);
  const takeBox=async sel=>{const box=await page.locator(sel).boundingBox();a.ok(box&&box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=height,sel+' target outside viewport');return box;};
  const aBox=await takeBox('[data-audio]'),gBox=await takeBox('[data-skill=guard]'),bBox=await takeBox('[data-skill=break]');
  a.ok(aBox.x+aBox.width<=gBox.x&&gBox.x+gBox.width<=bBox.x,'controls overlap');
  a.equal(await page.locator('[data-threat]').textContent(),'0/9');
  if(policy==='portrait'){
   await page.evaluate(()=>{advance(0);for(let i=100;i<=8500;i+=100)advance(i);});
   a.match(await page.locator('[data-threat]').textContent(),/^[1-8]\/9$/);
   a.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(out)await page.screenshot({path:p.join(out,engine+'-'+width+'-portrait.png')});
   a.deepEqual(errors,[]);console.log(engine,width,height,policy,'PASS');return;
  }
  if(!record){
   const sound=page.locator('[data-audio]');
   await sound.tap();a.equal(await sound.getAttribute('aria-pressed'),'false');
   await sound.tap();a.equal(await sound.getAttribute('aria-pressed'),'true');
  }
  const saved=await page.evaluate(()=>Object.entries(localStorage));let seenW=false,seenB=false,seenOpen=false,seenWreck=false,seenHeavy=false,seenIncoming=false,seenOpening=false,seenStrike=false,seenBreakdown=false,seenCharge=false,seenFormation=false,seenPulse=false,seenRush=false,seenStagger=false,ticks=[];
  const clock=Date.now();
  for(let t=0;t<=90000;t=record?Date.now()-clock:t+100){
   if(record)await new Promise(r=>setTimeout(r,64));
   const info=await page.evaluate(i=>{
    if(i!==null)advance(i);
    const m=document.querySelector('main'),get=k=>m.querySelector('[data-skill='+k+']').dataset.ready==='now';
    return [m.dataset.state,get('guard'),get('break'),!m.querySelector('.enemy').hidden,m.querySelector('.call').textContent,m.querySelector('.enemy').dataset.exposed==='yes',relayPainted.has('bulwark-open-down.webp'),window.relaySentinelPaint==='sentinel-heavy.webp',m.querySelector('.signal').dataset.window,parseFloat(m.querySelector('.signal').style.getPropertyValue('--window')),m.querySelector('[data-threat]').textContent,m.querySelector('.approach').hidden,window.relayBossPaint,relayPainted.has('bulwark-pulse.webp'),relayPainted.has('cutter-lunge.webp')];
   },record?null:t);
   if(/Kalkan arkayı koruyor|Kesici kalkanın arkasında/.test(info[4])&&!seenFormation){
    seenFormation=true;
    if(out&&policy==='play')await page.screenshot({path:p.join(out,engine+'-'+width+'-escort.png')});
   }
   if(!seenStagger&&info[12]==='relay-stagger.webp'){
    seenStagger=true;
    if(out&&policy==='play')await page.screenshot({path:p.join(out,engine+'-'+width+'-core-stagger.png')});
   }
   if(!seenRush&&info[14]){
    seenRush=true;
    if(out&&policy==='play')await page.screenshot({path:p.join(out,engine+'-'+width+'-cutter-lunge.png')});
   }
   if(!seenPulse&&info[13]){
    seenPulse=true;
    if(out&&policy==='play')await page.screenshot({path:p.join(out,engine+'-'+width+'-screen-pulse.png')});
   }
   if(out&&policy==='play'&&info[4]==='Kalkan baskısı · Şimdi siper'&&!fs.existsSync(p.join(out,engine+'-'+width+'-screen-tell.png')))
    await page.screenshot({path:p.join(out,engine+'-'+width+'-screen-tell.png')});
   if(info[4].includes('Şarj +1')&&!seenCharge){
    seenCharge=true;
    if(out&&policy==='play')await page.screenshot({path:p.join(out,engine+'-'+width+'-charge-cue.png')});
   }
   if(info[8]==='incoming'&&info[9]>0){seenIncoming=true;ticks.push(info[9]);}
   if(info[8]==='opening'&&info[9]>0)seenOpening=true;
   if(info[3])a.equal(info[11],true,'regular threat meter remains in boss fight');
   if(out&&policy==='play'){
    if(t===2100)await page.screenshot({path:p.join(out,engine+'-'+width+'-entry-rim.png')});
    if(t===7400)await page.screenshot({path:p.join(out,engine+'-'+width+'-cross-lanes.png')});
    if(t===8500&&!seenW){a.match(info[10],/^[1-8]\/9$/);seenW=true;await page.screenshot({path:p.join(out,engine+'-'+width+'-waves.png')});}
    if(info[3]&&info[1]&&!seenB){seenB=true;await page.screenshot({path:p.join(out,engine+'-'+width+'-boss.png')});}
   }
   if(out&&policy==='play'&&info[5]&&!seenOpen){seenOpen=true;await page.screenshot({path:p.join(out,engine+'-'+width+'-open.png')});}
   if(out&&policy==='play'&&info[6]&&!seenWreck){seenWreck=true;await page.screenshot({path:p.join(out,engine+'-'+width+'-wreck.png')});}
   if(out&&policy==='play'&&info[7]&&!seenHeavy){seenHeavy=true;await page.screenshot({path:p.join(out,engine+'-'+width+'-heavy.png')});}
   if(out&&policy==='play'&&info[12]==='relay-sweep-strike.webp'&&!seenStrike){seenStrike=true;await page.screenshot({path:p.join(out,engine+'-'+width+'-strike.png')});}
   if(out&&policy==='play'&&['relay-rupture-strike.webp','relay-surge-counterstroke.webp'].includes(info[12])){
    const proof=p.join(out,engine+'-'+width+'-'+info[12].replace('.webp','.png'));
    if(!fs.existsSync(proof))await page.screenshot({path:proof});
   }
   if(out&&policy==='play'&&info[12]==='relay-breakdown.webp'&&!seenBreakdown){seenBreakdown=true;await page.screenshot({path:p.join(out,engine+'-'+width+'-breakdown.png')});}
   if(info[0]!=='fight'){a.equal(info[0],policy==='play'?'won':'lost');if(out&&policy==='play')a.equal(seenW&&seenB&&seenOpen&&seenWreck&&seenHeavy&&seenStrike&&seenBreakdown,true);break;}
   // Cover the live pressure attack in this route; the core tests separately
   // exercise the newly legal active interruption before that attack lands.
   if(policy==='play'&&(info[1]||(info[2]&&seenPulse)))await page.locator('[data-skill='+(info[1]?'guard':'break')+']').tap();
   if(t>=89900)throw Error('never finished');
  }
  if(stream){
   await new Promise(r=>setTimeout(r,1000));await stream.send('Page.stopScreencast');
   a.ok(captured.length>150);
   const list=captured.map(([f,t],i)=>"file '"+f+"'\nduration "+(i+1<captured.length?Math.max(.012,captured[i+1][1]-t):1).toFixed(3)+'\n').join('');
   fs.writeFileSync(p.join(record,'frames.ffconcat'),list+"file '"+captured.at(-1)[0]+"'\n");
  }
  if(policy==='play'){
   a.ok(seenCharge,'successful guard never explained earned charge');
   a.ok(seenFormation,'real pair formation never appeared');
   a.ok(seenPulse,'screen pressure attack never rendered');
   a.ok(seenRush,'formation escape never showed a real sprint pose');
   a.ok(seenStagger,'the actual charged hit never staggered the exposed Relay shell');
   a.ok(await page.evaluate(()=>window.relayEntryMasks>8),'shared arena edge never masked the incoming enemies');
   a.ok(seenIncoming&&seenOpening&&ticks.some((v,i)=>i>0&&v<ticks[i-1]),'real attack and vulnerability windows must update');
   const drawn=await page.evaluate(()=>[...relayPainted]);
   a.equal(await page.evaluate(()=>window.relayBossPaint),'relay-breakdown.webp');
   for(const f of ['cutter-walk-a','cutter-walk-b','cutter-down','cutter-brace','cutter-lunge','bulwark-walk-a','bulwark-walk-b','bulwark-brace','bulwark-pulse','bulwark-open-down','sentinel-step-a','sentinel-step-b','sentinel-heavy','sentinel-precision','relay-sweep-strike','relay-rupture-strike','relay-surge-brace','relay-surge-counterstroke','relay-collapse','relay-breakdown','relay-stagger','mekik-aim','mekik-vent'])
    a.ok(drawn.includes(f+'.webp'),'never rendered '+f);
  }
  a.deepEqual(await page.evaluate(()=>Object.entries(localStorage)),saved);a.deepEqual(errors,[]);
  console.log(engine,width,height,policy,'PASS');
 }finally{await page.close();}
}
(async()=>{
 if(out)fs.mkdirSync(out,{recursive:true});const b=await({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{await run(b,568,320,'play');if(!record){await run(b,844,390,'play');await run(b,568,320,'idle');await run(b,390,660,'portrait');}}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
