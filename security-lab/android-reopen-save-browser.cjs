/* Disposable staged guest only: no external requests or production accounts. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp',
 '.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
(async()=>{
 assert.ok(fs.existsSync(path.join(root,'qa/offline.js')),'use staged offline files');
 const b=await({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  for(const [width,height] of [[568,320],[1180,820]]){
   const ctx=await b.newContext({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
   const bad=[],errors=[];
   const addPage=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));return p;};
   try{
    await ctx.route('**/*',r=>{
     const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
     if(u.origin!==origin||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){
      bad.push(u.origin===origin?u.pathname:u.origin);return r.abort();
     }
     return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
    });
    const first=await addPage();
    await first.goto(origin+'/index.html',{waitUntil:'load'});
    await first.locator('#mode-endless-button').tap();
    for(let i=0;i<4;i++){
     await first.waitForFunction(()=>document.querySelector('#meta-center[open]')||window.MetaRuntime?.pending().length===0);
     const close=first.locator('#meta-center[open] .meta-close');
     if(!await close.isVisible())break;
     await close.tap();
    }
    // Seed progress in this isolated fixture, then use the real shop UI.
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
    await first.close();
    // Model a process that was killed before pagehide could release its lock.
    const fresh=await addPage();
    await fresh.addInitScript(owner=>{
     if(window.top===window)localStorage.setItem('towerDefense_activeTab',JSON.stringify({id:owner,time:Date.now()}));
    },purchased.oldOwner);
    await fresh.goto(origin+'/index.html',{waitUntil:'load'});
    const reopened=await fresh.evaluate(()=>({wave:game.wave,gold:game.gold,damage:game.upgrades.damage,
     owner:readActiveTab()?.id,session:TAB_ID,isDuplicateTab}));
    assert.deepEqual([reopened.wave,reopened.gold,reopened.damage],[purchased.wave,purchased.gold,purchased.damage]);
    assert.equal(reopened.isDuplicateTab,false);assert.equal(reopened.owner,reopened.session);
    assert.notEqual(reopened.owner,purchased.oldOwner);
    assert.equal(await fresh.locator('#mode-main-menu').isVisible(),true);
    assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
    console.log('PASS',engine,width+'x'+height,'new page restores offline purchase and retires stale WebView owner');
   }finally{await ctx.close();}
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
