/* Disposable staged guest only: no external requests or production accounts. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp',
 '.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const trace=(...args)=>{if(process.env.OFFLINE_REOPEN_TRACE==='1') console.log(engine,...args);};
(async()=>{
 assert.ok(fs.existsSync(path.join(root,'qa/offline.js')),'use staged offline files');
 for(const [width,height] of [[568,320],[1180,820]]){
   const profile=fs.mkdtempSync(path.join(os.tmpdir(),'tower-offline-reopen-'));
   const bad=[],errors=[];
   let ctx=null,browser=null;
   const storage=path.join(profile,'guest.json');
   const open=async(reopening=false)=>{
    const opts={viewport:{width,height},hasTouch:true,reducedMotion:'reduce'};
    if(engine==='webkit') {
     ctx=await webkit.launchPersistentContext(profile,{headless:true,...opts});
    } else {
     // The cloud's standalone Chromium binary does not implement persistent
     // profiles reliably. Carry its saved origin data, not runtime JS, into
     // a fresh process; WebKit independently checks disk-profile persistence.
     browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
     ctx=await browser.newContext(reopening?{...opts,storageState:storage}:opts);
    }
    // Mount the exact staged files the way the native WebView asset loader
    // does. They remain local whether the simulated browser link is up or down.
    await ctx.route('**/*',r=>{
     const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
     if(u.origin!==origin||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){
      bad.push(u.origin===origin?u.pathname:u.origin);return r.abort();
     }
     return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
    });
    const page=ctx.pages()[0]||await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    return page;
   };
   try{
    const first=await open();
    await first.goto(origin+'/index.html',{waitUntil:'load'});
    trace(width,'initial page mounted');
    await first.locator('#mode-endless-button').tap();
    for(let i=0;i<4;i++){
     await first.waitForFunction(()=>document.querySelector('#meta-center[open]')||window.MetaRuntime?.pending().length===0);
     const close=first.locator('#meta-center[open] .meta-close');
     if(!await close.isVisible())break;
     await close.tap();
    }
    await first.evaluate(()=>addEventListener('offline',()=>{
     window.__qaSawOffline=!navigator.onLine;
    },{once:true}));
    await ctx.setOffline(true);
    await first.waitForFunction(()=>window.__qaSawOffline===true);
    trace(width,'offline');
    // Seed progress in this isolated fixture, then use the real shop UI offline.
    const initialDamage=await first.evaluate(()=>{
     if(!isPaused)togglePause();
     game.wave=game.highestWave=3;game.gold=190;
     _syncShadow();updateHUD();MetaCommand.refresh(true);
     return game.upgrades.damage;
    });
    await first.locator('#meta-command-shelf [data-upgrade="damage"]').tap();
    const purchased=await first.evaluate(()=>{
     qaSave();
     const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
     return {wave:saved.wave,gold:saved.gold,damage:saved.upgrades.damage,
      check:window._verifySaveSignature(saved),oldOwner:TAB_ID};
    });
    assert.equal(purchased.wave,3);assert.ok(purchased.gold<190);assert.equal(purchased.damage,initialDamage+1);
    assert.equal(purchased.check,true);
    if(browser)await ctx.storageState({path:storage});
    await ctx.close();ctx=null;
    if(browser){await browser.close();browser=null;}
    trace(width,'browser closed');
    const fresh=await open(true);
    // WebKit offline emulation blocks even intercepted document navigation.
    // Mount the bundled document through the test route, then toggle the link.
    // Model an old lock that survived a process kill without pagehide cleanup.
    await fresh.addInitScript(owner=>{
     if(window.top===window)localStorage.setItem('towerDefense_activeTab',JSON.stringify({id:owner,time:Date.now()}));
    },purchased.oldOwner);
    await fresh.goto(origin+'/index.html',{waitUntil:'load'});
    trace(width,'profile remounted');
    const reopened=await fresh.evaluate(()=>({wave:game.wave,gold:game.gold,damage:game.upgrades.damage,
     owner:readActiveTab()?.id,session:TAB_ID,isDuplicateTab}));
    assert.deepEqual([reopened.wave,reopened.gold,reopened.damage],[purchased.wave,purchased.gold,purchased.damage]);
    assert.equal(reopened.isDuplicateTab,false);assert.equal(reopened.owner,reopened.session);
    assert.notEqual(reopened.owner,purchased.oldOwner);
    assert.equal(await fresh.locator('#mode-main-menu').isVisible(),true);
    await fresh.evaluate(()=>addEventListener('offline',()=>{
     window.__qaSawOffline=!navigator.onLine;
    },{once:true}));
    await ctx.setOffline(true);
    await fresh.waitForFunction(()=>window.__qaSawOffline===true);
    trace(width,'fresh view offline');
    await fresh.evaluate(()=>addEventListener('online',()=>{
     window.__qaSawOnline=navigator.onLine;
    },{once:true}));
    await ctx.setOffline(false);
    await fresh.waitForFunction(()=>window.__qaSawOnline===true);
    assert.deepEqual(await fresh.evaluate(()=>[game.wave,game.gold,game.upgrades.damage]),
     [purchased.wave,purchased.gold,purchased.damage],'reconnection does not change local progress');
    assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
    console.log('PASS',engine,width+'x'+height,'offline purchase, fresh browser process, stale owner and reconnect');
   }finally{
    if(ctx)await ctx.close();
    if(browser)await browser.close();
    fs.rmSync(profile,{recursive:true,force:true});
   }
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
