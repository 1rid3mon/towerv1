'use strict';
// Playwright integration against the staged offline app, isolated guest accounts only.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]), origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try {
  for(const [width,height] of [[568,320],[390,780]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,locale:'tr-TR'});
   try{
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
     const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname);
     if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
     return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
    });
    await page.goto(origin+'/index.html');
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    const fire=await page.evaluate(()=>{MetaUI.open('archive');return getTowerFireRate();});
    const panel=page.locator('#meta-center[open]');
    await panel.waitFor();
    // Same exact summon action the player uses; fixed random fixture selects the extended weapon.
    await page.evaluate(()=>{
     const random=Math.random;let call=0;
     const pool=MetaConfig.equipment.filter(item=>item.rarity===2);
     const pick=(pool.findIndex(item=>item.id==='weapon_5')+.5)/pool.length;
     Math.random=()=>++call%2?.70:pick;
     try{document.querySelector('#meta-center .meta-footer .meta-primary').click();}
     finally{Math.random=random;}
    });
    const overlay=page.locator('#meta-overlay[open]');
    await overlay.locator('[data-item-id=weapon_5]').waitFor();
    assert.equal(await page.evaluate(()=>getTowerFireRate()),fire,'a new crate does not silently change fitted gear');
    await overlay.getByRole('button',{name:'Arşivde incele',exact:true}).tap();
    await panel.locator('.meta-detail-actions').getByRole('button',{name:'Tak',exact:true}).tap();
    const after=await page.evaluate(()=>({rate:getTowerFireRate(),id:MetaRuntime.getState().archive.equippedWeapon}));
    assert.equal(after.id,'weapon_5');
    assert.ok(Math.abs(after.rate/fire-1.052)<1e-8);
    await panel.locator('.meta-close').tap();
    await page.evaluate(()=>{
     MetaRuntime.route('camp');
     EndlessOperations.transactMeta('qa:afk-split','disposable AFK fixture',d=>{
      d.offline.cleared=2;d.offline.pending=0;d.offline.carryMs=0;return {ok:true};
     });
    });
    const split=await page.evaluate(()=>{
     const original=Date.now,hidden=Object.getOwnPropertyDescriptor(document,'hidden'),edge=original(),minute=60000;
     const step=(t,off)=>{
      Date.now=()=>edge+t*minute;
      Object.defineProperty(document,'hidden',{configurable:true,value:off});
      document.dispatchEvent(new Event('visibilitychange'));
      return MetaRuntime.getState().offline;
     };
     try {
      step(0,true);const first=step(32,false);
      step(72,true);const second=step(100,false);
      return {first,second};
     }finally{
      Date.now=original;
      if(hidden)Object.defineProperty(document,'hidden',hidden);else delete document.hidden;
     }
    });
    assert.equal(split.first.pending,0);
    assert.equal(split.first.carryMs,32*60000);
    assert.equal(split.second.pending,2);
    assert.equal(split.second.carryMs,0);
    await panel.locator('[data-afk-claim]').tap();
    assert.equal(await page.evaluate(()=>MetaRuntime.getState().offline.pending),0);
    assert.deepEqual(errors,[]);
    console.log('PASS earned equipment and split AFK',width,height);
   } finally {await page.close();}
  }
 } finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
