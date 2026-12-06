/* Staged offline game, real touch/frames, controlled visibility/BFCache events.
   Headless emulation, not mobile hardware. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),out=process.argv[3],origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const name=process.env.BROWSER_ENGINE||'chromium';
const snap=()=>({wave:game.wave,gold:game.gold,crystals:game.crystals,hp:tower.hp,left:projectiles[0]?.life,
 freeze:tower.freezeTimer,fire:tower.fireCooldown,dts:window.qaBackground.dts.length,
 draw:window.qaBackground.draw,paused:isPaused});
(async()=>{
 assert.ok(fs.existsSync(path.join(root,'qa/offline.js')),'staged game required');
 const b=await(name==='webkit'?webkit:chromium).launch({headless:true,executablePath:name==='webkit'?undefined:process.env.CHROMIUM_PATH});
 try {
  for(const [width,height] of [[568,320],[390,780]]){
   if(process.env.BACKGROUND_VIEWPORT&&process.env.BACKGROUND_VIEWPORT!==width+'x'+height)continue;
   const context=await b.newContext({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'tr-TR'});
   const p=await context.newPage();
   p.setDefaultTimeout(8000);
   try{
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.context().route('**/*',r=>{
     const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname);
     if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
     return r.fulfill({path:file,contentType:types[path.extname(file)]||'application/octet-stream'});
    });
    await p.goto(origin+'/index.html');
    await p.locator('#mode-endless-button').tap();
    await p.waitForFunction(()=>engineFramesReady&&!isPaused);
    const trigger=p.locator(width>height?'#command-settings-button':'#btn-portrait-settings');
    const settings=p.locator('#settings-modal');
    await trigger.tap();await settings.waitFor();
    assert.equal(await p.evaluate(()=>isPaused),true,'opening settings pauses battle');
    const toggle=settings.getByRole('switch').first(),was=await toggle.getAttribute('aria-checked');
    await toggle.tap();
    assert.equal(await toggle.getAttribute('aria-checked'),String(was!=='true'));
    const button=settings.locator('header button');
    const bounds=await button.boundingBox();
    assert.ok(bounds&&bounds.width>=44&&bounds.height>=44&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=height,JSON.stringify(bounds));
    if(out){
     fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,`settings-${name}-${width}x${height}.png`)});
    }
    await button.tap();await settings.waitFor({state:'hidden'});
    await p.waitForFunction(()=>!isPaused&&!history.state?.signalSettings);
    assert.equal(await trigger.evaluate(el=>el===document.activeElement),true);
    await p.evaluate(()=>{
     const state=window.qaBackground={hidden:false,dts:[],draw:0};
     const previousUpdate=updateGame,previousRender=renderGame;
     updateGame=function(dt){state.dts.push(dt);return previousUpdate(dt);};
     renderGame=function(...args){state.draw++;return previousRender(...args);};
     Object.defineProperty(document,'hidden',{configurable:true,get:()=>state.hidden});
     game.wave=game.highestWave=4; game.waveKills=0; resetSectorBoss(); _syncShadow();
     tower.freezeTimer=4;tower.fireCooldown=9;spawnTimer=999;
     enemies=[];projectiles=[{x:tower.x+25,y:tower.y+25,vx:0,vy:0,life:3,radius:2,color:'#fff',damage:1}];
     state.hidden=true;document.dispatchEvent(new Event('visibilitychange'));
    });
    const hidden=await p.evaluate(snap);
    await p.evaluate(()=>new Promise(resolve=>setTimeout(resolve,450)));
    assert.deepEqual(await p.evaluate(snap),hidden,'visibility change pauses simulation and painting without spending');
    const parked=await p.evaluate(()=>{
     window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
     return {noFrames:combatFrameRequest===null,unclaimed:!readActiveTab()};
    });
    assert.deepEqual(parked,{noFrames:true,unclaimed:true});
    const handoff=await p.evaluate(()=>{
     // Deliberate long scheduler hiatus: native timestamps may pause in a headless page.
     const oldTime=lastFrameTime=performance.now()-60000;
     window.qaBackground.hidden=false;document.dispatchEvent(new Event('visibilitychange'));
     window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
     return {locked:readActiveTab()?.id===TAB_ID,saveTimer:gameSaveTimer!==null,heartbeat:tabHeartbeat!==null,
      scheduled:combatFrameRequest!==null,oldTime,clock:lastFrameTime,now:performance.now(),
      paused:isPaused,dupe:isDuplicateTab,first:window.qaBackground.dts.length};
    });
    const {oldTime,clock,now,...status}=handoff;
    assert.deepEqual(status,{locked:true,saveTimer:true,heartbeat:true,scheduled:true,paused:false,dupe:false,first:hidden.dts},
      'a cached return must reclaim its own lock and restart bookkeeping before the next frame');
    assert.ok(clock-oldTime>59000 && Math.abs(now-clock)<25,'resume clock is not rebased: '+JSON.stringify({oldTime,clock,now}));
    await p.waitForFunction(start=>window.qaBackground.dts.length>=start+3,handoff.first);
    const resumed=await p.evaluate(snap);
    assert.equal(resumed.wave,hidden.wave);assert.equal(resumed.gold,hidden.gold);
    assert.equal(resumed.crystals,hidden.crystals);assert.equal(resumed.hp,hidden.hp);
    assert.ok(resumed.left<hidden.left&&resumed.left>hidden.left-.55&&resumed.freeze<hidden.freeze);
    assert.equal(await p.locator('#duplicate-tab-warning').count(),0);
    await p.evaluate(()=>{
     // Repeated lifecycle notifications must not restart bookkeeping or classify an active page as stale.
     window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
     saveGame(true);
     window.qaBackground.hidden=true;document.dispatchEvent(new Event('visibilitychange'));
     window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
    });
    const other=await p.context().newPage();
    let newest;
    try {
     await other.goto(origin+'/index.html');
     await other.waitForFunction(()=>engineFramesReady&&readActiveTab()?.id===TAB_ID);
     if(width>height){
      newest=await other.evaluate(()=>{
       game.gold+=19;_syncShadow();saveGame(true);
       return localStorage.getItem(getEndlessStorageKey());
      });
      await other.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
      await other.close();
      assert.equal(await p.evaluate(()=>readActiveTab()),null,'another tab already closed after saving');
     }
     await p.evaluate(()=>{
      window.qaBackground.hidden=false;document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
     });
     const warning=p.locator('#duplicate-tab-warning');
     await warning.waitFor();
     assert.match(await warning.innerText(),width>height?/Oyun kaydı değişti/:/Oyun başka bir sekmede açık/);
     assert.equal(await p.evaluate(()=>combatFrameRequest===null&&gameSaveTimer===null&&tabHeartbeat===null),true);
     if(newest){
      assert.equal(await p.evaluate(()=>localStorage.getItem(getEndlessStorageKey())),newest,'stale tab must preserve newer signed bytes');
      assert.equal(await p.evaluate(()=>readActiveTab()),null,'stale tab must not reclaim after the other tab closes');
     }else assert.equal(await other.evaluate(()=>readActiveTab()?.id===TAB_ID),true,'returned tab must not take a live lock');
    }finally{if(!other.isClosed())await other.close();}
    assert.deepEqual(errors,[]);
    console.log('PASS',name,width+'x'+height,'real Settings tap/toggle/close, suspended timers, cached-page return and lock');
   }finally{await context.close()}
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
