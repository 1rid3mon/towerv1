// Staged offline game: five painted field roles; independent legacy/owned fallback.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const wk=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (wk?webkit:chromium).launch({headless:true,executablePath:wk?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const unavailable of [false,true]){
   const errors=[];
   const p=await browser.newPage({viewport:{width:568,height:320},deviceScaleFactor:2,hasTouch:true,reducedMotion:'reduce'});
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>{
    const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
    if(unavailable&&u.pathname.endsWith('/companions/field-roles.webp'))return r.fulfill({status:404,body:'missing'});
    return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()
     ?r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'}):r.abort();
   });
   await p.goto(origin+'/index.html',{waitUntil:'load'});
   await p.locator('#mode-main-menu button[onclick*=endless]').tap();
   if(!unavailable)await p.waitForFunction(()=>TowerCompanionSkinsV17.roleArtReady());
   const result=await p.evaluate(()=>{
    isPaused=true;
    const ids=['laserDrone','frostOrb','missileBot','repairDrone','plasmaSatellite'];
    for(let i=0;i<ids.length;i++)Object.assign(game.companions[ids[i]],{
     x:tower.x-72+i*36,y:tower.y-38-(i%2)*10,angle:i%2?Math.PI:.14,unlocked:true,level:i+1
    });
    window._syncShadow();
    const before=JSON.stringify(game.companions);
    const proto=CanvasRenderingContext2D.prototype, oldDraw=proto.drawImage;
    const calls=[];
    proto.drawImage=function(...a){
     if(this===ctx&&a[0]?.src?.includes('/companions/field-roles.webp'))calls.push(a[1]);
     return oldDraw.apply(this,a);
    };
    let defaultCalls,ghostCalls,deniedCosmeticCalls;
    try{
     game.activeCompanionSkin='default_tech';renderGame();defaultCalls=calls.splice(0);
     game.ownedCompanionSkins.push('ghost_wisp');
     game.activeCompanionSkin='ghost_wisp';renderGame();ghostCalls=calls.length;
     game.ownedCompanionSkins.pop();renderGame();deniedCosmeticCalls=calls.splice(0);
     game.activeCompanionSkin='default_tech';renderGame();
    }finally{proto.drawImage=oldDraw;}
    // Failed image decode must leave the original Echo field renderer available.
    const temp=document.createElement('canvas');
    const safe=TowerUnifiedCharactersV17.drawCompanion(temp.getContext('2d'),'default_tech','repairDrone',3,1,0);
    const unknown=TowerCompanionSkinsV17.drawDefaultRole(temp.getContext('2d'),'not-a-role',3,1,0);
    return {defaultCalls,ghostCalls,deniedCosmeticCalls,safe,unknown,beforeUnchanged:before===JSON.stringify(game.companions)};
   });
   const expected=unavailable?[]:[0,128,256,384,512];
   assert.deepEqual(result,{defaultCalls:expected,ghostCalls:0,deniedCosmeticCalls:expected,safe:true,unknown:false,beforeUnchanged:true});
   assert.deepEqual(errors,[]);
   if(process.env.EVIDENCE&&!unavailable)await p.screenshot({path:process.env.EVIDENCE});
   await p.evaluate(()=>{switchTab('companions');if(!isDrawerOpen)toggleUpgradeDrawer();});
   const badges=p.locator('.companion-console-art '+(unavailable?'svg':'canvas'));
   assert.equal(await badges.count(),5);
   if(process.env.EVIDENCE&&!unavailable){
    await p.locator('#companions-list article').first().locator('header').evaluate(h=>h.scrollIntoView({block:'start'}));
    await p.screenshot({path:process.env.EVIDENCE.replace('.png','-console.png')});
   }
   console.log('PASS painted companion field roles, owned skin and clean fallback:',wk?'WebKit':'Chromium',unavailable?'missing atlas':'all five sprites');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
