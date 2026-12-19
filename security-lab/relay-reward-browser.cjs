'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path'),{chromium,webkit}=require('playwright');
const stage=p.resolve(process.argv[2]),out=process.env.RELAY_REWARD_STILLS,record=process.env.RELAY_REWARD_RECORD,engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const base='https://relay-preview.local',k='towerEndlessOperationsV1:relay-qa';
const kinds={'.html':'text/html','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
async function run(b,scenario){
 const relics={
  gear:['rele-disi','Röle Dişi',/^\+2 çekirdek hasarı$/],
  'gear-echo':['yorunge-prizmasi','Yörünge Prizması',/^\+2 seken hasar$/],
  'gear-guard':['yirtik-diyafram','Yırtık Diyafram',/^[12] hasar önlendi$/],
  'gear-mekik':['yorunge-pusulasi','Yörünge Pusulası',/^\+2 Mekik hasarı$/]
 };
 const gear=relics[scenario],witness=new Map();
 const viewport=process.env.RELAY_REWARD_WIDE==='1'?{width:844,height:390}:{width:568,height:320};
 const page=await b.newPage({viewport,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()),f=p.resolve(stage,'.'+u.pathname);
   if(!f.startsWith(stage+p.sep)||u.origin!==base||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
   return r.fulfill({path:f,contentType:kinds[p.extname(f)]||'application/octet-stream'});
  });
  if(!record)await page.addInitScript(()=>{
   if(window===parent)return;
   let id=0;const map=new Map();
   requestAnimationFrame=fn=>{map.set(++id,fn);return id;};cancelAnimationFrame=i=>map.delete(i);
   window.advance=t=>{const keys=[...map];map.clear();keys.forEach(([,fn])=>fn(t));};
  });
  if(record)await page.addInitScript(()=>{
   if(window===parent)return;
   const native=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(dest,...params){
    const out=native.call(this,dest,...params);
    if(!window.__relayCapture&&this instanceof GainNode&&dest===this.context.destination&&window.MediaRecorder){
     const bus=this.context.createMediaStreamDestination();
     native.call(this,bus);
     const recorder=new MediaRecorder(bus.stream,{mimeType:'audio/webm;codecs=opus'});
     const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
     window.__relayCapture={recorder,chunks,clock:Date.now()};
     recorder.start();
    }
    return out;
   };
  });
  const boot=async()=>{
   await page.goto(base+'/index.html?relay-preview=1');
   await page.waitForFunction(()=>!!window.RelayRewardPreview&&!!window.EndlessOperations);
   await page.evaluate(()=>{
    document.documentElement.lang='tr';
    currentUser={uid:'relay-qa',username:'Relay QA',isCloud:false};
   });
  };
  const launch=async(choose='start')=>{
   await page.locator('#mode-menu-dungeon').press('Enter');
   await page.locator('[data-act=inspect]').tap();
   a.match(await page.locator('#dungeon-route [data-preview-note]').innerText(),/bulut kaydını etkilemez/);
   a.equal(await page.locator('[data-act=pilot]').evaluate(el=>el===document.activeElement),true);
   await page.locator('[data-act=pilot]').tap();
   const shell=page.frameLocator('iframe[title="Kör Röle · Savaş"]');
   await shell.locator('[data-depart]').waitFor();
   if(gear){
    const expected=await page.evaluate(()=>MetaConfig.equipment[0].name);
    a.ok((await shell.locator('[data-kit]').innerText()).includes(expected));
    a.ok((await shell.locator('[data-kit]').innerText()).includes(gear[1]));
    if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:p.join(out,engine+'-gear.png')});}
   }
   if(scenario==='depth'&&choose==='start')a.equal(await shell.locator('[data-next]').isVisible(),false);
   await shell.locator('[data-'+choose+']').tap();
   await shell.locator('[data-state=fight]').waitFor();
   return shell;
  };
  const get=()=>page.evaluate(key=>localStorage.getItem(key),k);
  const play=async(shell,policy='play')=>{
   const start=Date.now();
   const live=shell.locator('main');
   for(let t=0;t<90000;t=record?Date.now()-start:t+100){
    if(record)await new Promise(resolve=>setTimeout(resolve,55));
    const info=await live.evaluate((m,i)=>{
     if(i!==null)advance(i);
     const now=k=>m.querySelector('[data-skill='+k+']').dataset.ready==='now';
     return [m.dataset.state,now('guard'),now('break'),!m.querySelector('.enemy').hidden];
    },record?null:t);
    if(info[0]!=='fight')return info[0];
   if(gear||scenario==='win'&&!record){
    const cue=await live.evaluate(m=>{
     const n=m.querySelector('[data-kit-cue]');
     if(n.hidden)return null;
     const r=n.getBoundingClientRect(),bar=m.querySelector('.signal').getBoundingClientRect(),im=n.querySelector('img');
     return [n.querySelector('b').textContent,n.querySelector('small').textContent,im.naturalWidth,
      r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<bar.top];
    });
    if(cue){
     a.ok(gear,'unequipped run showed a bonus');
     if(cue[2]){
      a.ok(cue[3],'gear cue must fit above the threat line');
      if(out&&!witness.has(cue[0])){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:p.join(out,engine+'-'+scenario+'-cue-'+witness.size+'.png')});}
      witness.set(cue[0],cue[1]);
     }
    }
   }
    if((policy==='play'||policy==='no-boss-input'&&!info[3])&&(info[1]||info[2]))await shell.locator('[data-skill='+(info[1]?'guard':'break')+']').tap();
   }
   throw Error('no terminal');
  };
  await boot();
  // Initialize the exact native signed local account envelope before measurements.
  await page.evaluate(()=>EndlessOperations.read());
  if(gear)a.equal(await page.evaluate(relic=>EndlessOperations.transactMeta('relay-qa-gear','fixture',m=>{
   const id=MetaConfig.equipment[0].id;
   m.archive.equipment[id]={level:3,copies:0,seen:true,stock:{3:1}};m.archive.equippedWeapon=id;
   m.offline.cleared=4;m.permanentRelics.owned[relic]=3;m.permanentRelics.active=relic;
   return {ok:true};
  }).ok,gear[0]),true);
  if(scenario==='full')a.equal(await page.evaluate(()=>EndlessOperations.transactMeta('relay-qa-full','fixture',m=>{m.currencies.parca=MetaConfig.limits.maxCurrency;return {ok:true};}).ok),true);
  if(scenario==='future'){
   await page.evaluate(key=>{const doc=JSON.parse(localStorage.getItem(key));doc.meta.dungeonProgress={version:2,raw:{keep:'future'}};doc._sig=_generateSaveSignature(doc);localStorage.setItem(key,JSON.stringify(doc));},k);
   a.equal(JSON.parse(await get()).meta.dungeonProgress.version,2);
   await boot(); // force the production loader to evaluate the stored future payload
   a.equal(JSON.parse(await get()).meta.dungeonProgress?.version,2,'unknown saved schema was erased on boot');
  }
  let stream,frames=[];
  if(record){
   fs.mkdirSync(record,{recursive:true});
   stream=await page.context().newCDPSession(page);
   stream.on('Page.screencastFrame',r=>{
    void stream.send('Page.screencastFrameAck',{sessionId:r.sessionId});
    const name='frame-'+String(frames.length).padStart(5,'0')+'.jpg';
    fs.writeFileSync(p.join(record,name),Buffer.from(r.data,'base64'));frames.push([name,r.metadata.timestamp]);
   });
   await stream.send('Page.startScreencast',{format:'jpeg',quality:86,maxWidth:568,maxHeight:320,everyNthFrame:1});
  }
  const before=await get(),shell=await launch();
  if(scenario==='exit'){
   const leave=shell.locator('[data-depart]'),confirm=shell.locator('.relay-exit-confirm'),live=shell.locator('main');
   await leave.tap();await confirm.waitFor({state:'visible'});
   const snap=()=>live.evaluate(m=>[m.querySelector('[data-hp]').textContent,m.querySelector('[data-threat]').textContent]);
   const frozen=await snap();
   await live.evaluate(()=>{for(let i=0;i<=10000;i+=100)advance(i);});
   a.deepEqual(await snap(),frozen,'confirmation must pause live combat');
   await shell.locator('[data-stay]').tap();await confirm.waitFor({state:'hidden'});
   a.equal(await live.getAttribute('data-state'),'fight');
   // The parent handles native Android Back; it must use the same confirmation.
   a.equal(await page.evaluate(()=>RelayRewardPreview.back()),true);
   await confirm.waitFor({state:'visible'});
   a.equal(await page.evaluate(()=>RelayRewardPreview.back()),true);
   await confirm.waitFor({state:'hidden'});
   a.equal(await live.getAttribute('data-state'),'fight');
   await leave.tap();await shell.locator('[data-confirm-exit]').tap();
   await page.locator('iframe[title="Kör Röle · Savaş"]').waitFor({state:'detached'});
   const returned=page.locator('#dungeon-route[open][data-view=brief] [data-act=pilot]');
   await returned.waitFor({state:'visible'});
   a.equal(await returned.evaluate(el=>el===document.activeElement),true,'focus must return to the action that launched the fight');
   a.equal(await get(),before);a.deepEqual(errors,[]);return;
  }
  if(scenario==='switch')await page.evaluate(()=>{currentUser={uid:'relay-qa',username:'New login',isCloud:false};});
  if(scenario==='quota')await page.evaluate(key=>{const write=Storage.prototype.setItem;window.restoreRelayStore=()=>{Storage.prototype.setItem=write;};Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('QA','QuotaExceededError');return write.call(this,k,v);};},k);
  const end=await play(shell,scenario==='lose'?'idle':scenario==='boss-lose'?'no-boss-input':'play');
  if(gear){
   a.equal(witness.size,2);
   a.match(witness.get(gear[1]),gear[2]);
   const weapon=await page.evaluate(()=>MetaConfig.equipment[0].name);
   a.match(witness.get(weapon),/^\+[12] atış hasarı$/);
  }
  if(scenario==='lose'||scenario==='boss-lose'){
   a.equal(end,'lost');a.equal(await get(),before);
   a.equal(await shell.locator('[data-trophy]').isVisible(),false);
   a.match(await shell.locator('[data-field-report]').innerText(),scenario==='boss-lose'?/Röle gövdesi[\s\S]+%[1-9]\d{0,2} kaldı/:/Hat temizliği[\s\S]+[0-8] \/ 9/);
   a.match(await shell.locator('[data-copy]').innerText(),/Son darbe|Kesici|Siperli/);
   const value=await shell.locator('[data-report-progress]').evaluate(el=>el.value);
   const fact=await shell.locator('[data-report-value]').innerText();
   a.equal(value,Number(fact.match(/\d+/)[0]),'the bar must match the visible loss fact');
   a.equal(await shell.locator('[data-start]').innerText(),'Rövanş');
   a.ok(await shell.locator('[data-start]').evaluate(el=>document.activeElement===el));
   if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:p.join(out,engine+'-'+scenario+'.png'),animations:'disabled'});}
   await shell.locator('[data-start]').tap();
   a.equal(await shell.locator('[data-threat]').innerText(),'0/9');
   a.equal(await shell.locator('[data-field-report]').isVisible(),false);
   a.equal(await get(),before);
  }
  else if(scenario==='switch'||scenario==='full'||scenario==='future'){
   a.equal(end,'won');a.equal(await shell.locator('[data-trophy]').isVisible(),false);
   a.match(await shell.locator('[data-copy]').innerText(),/yazılmadı|deposu dolu|doğrulanamadı/,scenario+' '+JSON.stringify({before:JSON.parse(before)?.meta?.dungeonProgress,after:JSON.parse(await get())?.meta?.dungeonProgress}));
   a.equal(await get(),before);
  }else{
   a.equal(end,'won');
   if(scenario==='quota'){
    a.match(await shell.locator('[data-copy]').innerText(),/kaydedilemedi/);a.equal(await get(),before);
    await page.evaluate(()=>restoreRelayStore());await shell.locator('[data-retry]').tap();
   }
   await shell.locator('[data-trophy]').waitFor({state:'visible'});
   a.match(await shell.locator('[data-trophy]').innerText(),/22 Parça/,await shell.locator('[data-copy]').innerText());
   a.match(await shell.locator('[data-trophy]').innerText(),/İLK ZAFER ÖDÜLÜ/);
   a.equal(await shell.locator('[data-field-report]').isVisible(),false);
   for(const key of ['start','next']){
    const box=await shell.locator('[data-'+key+']').boundingBox();
    a.ok(box&&box.width>=44&&box.height>=44&&box.x>=0&&box.y>=0&&box.y+box.height<=viewport.height,'debrief action needs to be on screen: '+key);
   }
   if(scenario!=='quota')a.ok(await shell.locator('[data-next]').evaluate(el=>document.activeElement===el));
   const after=JSON.parse(await get()),old=JSON.parse(before);
   a.equal(after.meta.currencies.parca,old.meta.currencies.parca+22);
   a.equal(after.meta.dungeonProgress.cleared[1].paid,true);a.equal(after.meta.dungeonProgress.through,1);
   a.equal(await page.evaluate(key=>_verifySaveSignature(JSON.parse(localStorage.getItem(key))),k),true);
   a.deepEqual(after.meta.archive,old.meta.archive);a.deepEqual(after.meta.permanentRelics,old.meta.permanentRelics);
   if(out&&scenario==='win'){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:p.join(out,engine+'-win.png'),animations:'disabled'});}
   if(stream){
    await new Promise(r=>setTimeout(r,1800));await stream.send('Page.stopScreencast');
    a.ok(frames.length>150);
    const audio=await shell.locator('main').evaluate(async()=>{
     const capture=window.__relayCapture;
     if(!capture)return null;
     await new Promise(resolve=>{capture.recorder.onstop=resolve;capture.recorder.stop();});
     const encoded=await new Promise(resolve=>{
      const file=new FileReader();file.onload=()=>resolve(file.result.split(',')[1]);
      file.readAsDataURL(new Blob(capture.chunks,{type:'audio/webm'}));
     });
     return {encoded,clock:capture.clock};
    });
    if(audio?.encoded){
     fs.writeFileSync(p.join(record,'audio.webm'),Buffer.from(audio.encoded,'base64'));
     fs.writeFileSync(p.join(record,'audio-offset.json'),JSON.stringify({offset:Math.max(0,audio.clock/1000-frames[0][1])}));
    }
    const list=frames.map(([f,t],i)=>"file '"+f+"'\nduration "+(i+1<frames.length?Math.max(.012,frames[i+1][1]-t):1).toFixed(3)+'\n').join('');
    fs.writeFileSync(p.join(record,'frames.ffconcat'),list+"file '"+frames.at(-1)[0]+"'\n");
   }
   if(scenario==='depth'){
    a.match(await shell.locator('[data-unlock]').innerText(),/Açıldı: Gömülü kat/);
    if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:p.join(out,engine+'-unlocked.png'),animations:'disabled'});}
    await shell.locator('[data-next]').tap();
    a.equal(await shell.locator('[data-threat]').innerText(),'0/11');
    a.equal(await play(shell),'won');
    await shell.locator('[data-trophy]').waitFor({state:'visible'});
    a.match(await shell.locator('[data-trophy]').innerText(),/34 Parça/,await shell.locator('[data-copy]').innerText()+' '+JSON.stringify(JSON.parse(await get()).meta.dungeonProgress));
    a.equal(await shell.locator('[data-next]').isVisible(),false);
    const second=JSON.parse(await get());
    a.equal(second.meta.currencies.parca,old.meta.currencies.parca+56);
    a.equal(second.meta.dungeonProgress.through,2);
    a.deepEqual(second.meta.dungeonProgress.cleared[1],after.meta.dungeonProgress.cleared[1]);
    a.deepEqual(second.meta.archive,old.meta.archive);a.deepEqual(second.meta.permanentRelics,old.meta.permanentRelics);
    a.equal(await page.evaluate(key=>_verifySaveSignature(JSON.parse(localStorage.getItem(key))),k),true);
    if(out)await page.screenshot({path:p.join(out,engine+'-depth-2.png'),animations:'disabled'});
    await boot();await page.evaluate(()=>EndlessOperations.read());
    const resume=await launch('next');a.equal(await play(resume),'won');
    a.notEqual(await resume.locator('[data-trophy]').getAttribute('hidden'),null);
    a.equal(JSON.parse(await get()).meta.currencies.parca,second.meta.currencies.parca);
   }
   if(scenario==='win'&&!record){
    await boot();await page.evaluate(()=>EndlessOperations.read());
    a.equal(JSON.parse(await get()).meta.currencies.parca,after.meta.currencies.parca);
    const shell2=await launch();a.equal(await play(shell2),'won');
    a.match(await shell2.locator('[data-copy]').innerText(),/önce alındı/);
    a.equal(JSON.parse(await get()).meta.currencies.parca,after.meta.currencies.parca);
   }
  }
  a.deepEqual(errors,[]);
 }finally{await page.close();}
}
(async()=>{
 const b=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  const cases=(record?'win':(process.env.RELAY_REWARD_CASES||'win,lose,exit,switch,quota,full,future,gear')).split(',');
  for(const c of cases){await run(b,c);console.log(engine,c,'PASS');}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
