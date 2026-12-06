'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),evidence=process.argv[3];
const httpOrigin=process.env.QA_HTTP_ORIGIN;
if(httpOrigin)assert.match(httpOrigin,/^http:\/\/127\.0\.0\.1:[0-9]{1,5}$/);
const origin=httpOrigin||'https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const wk=process.env.BROWSER_ENGINE==='webkit';
 const extraJourney=process.env.FIRST_WAVE_JOURNEY==='1';
 if(evidence)fs.mkdirSync(evidence,{recursive:true});
 const browser=await (wk?webkit:chromium).launch({headless:true,executablePath:wk?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[568,320],[320,640],[390,780],[1180,820]]){
   const journey=extraJourney&&(!process.env.FIRST_WAVE_WIDTH||Number(process.env.FIRST_WAVE_WIDTH)===width);
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR',reducedMotion:width===320?'reduce':'no-preference'});
   try{
    const page=await context.newPage(),errors=[],bad=[],checks=[];
    page.on('pageerror',e=>errors.push(e.message));
    if(httpOrigin){
     page.on('response',r=>{
      if(!r.url().startsWith(origin+'/')||r.status()>=400)bad.push(r.status()+':'+r.url());
     });
     await page.route('**/*',r=>{
      if(r.request().url().startsWith(origin+'/'))return r.continue();
      bad.push(r.request().url());
      return r.abort();
     });
    }else{
     await page.route('**/*',r=>{const u=new URL(r.request().url()),p=path.resolve(root,'.'+u.pathname);return u.origin===origin&&p.startsWith(root+path.sep)&&fs.existsSync(p)&&fs.statSync(p).isFile()?r.fulfill({path:p,contentType:types[path.extname(p)]||'application/octet-stream'}):r.abort();});
    }
    const startMs=Date.now();
    await page.goto(origin+'/index.html');
    const enter=page.locator('#mode-main-menu button[onclick*=endless]');
    await enter.waitFor();
    assert.equal(await enter.isEnabled(),true);
    checks.push('1 menu and entry');
    await enter.tap();
    await page.waitForFunction(()=>MetaRuntime.getState().currencies.kristal===150);
    assert.equal(await page.locator('dialog[open]').count(),0,'no welcome pop-up');
    assert.equal(await page.evaluate(()=>isPaused),false);
    checks.push('2 natural wave one and starter balance without blocking dialog');
    const portrait=height>width, archive=page.locator(portrait?'#inventory-open-archive':'#meta-command-rail [data-view=archive]');
    async function openInventory(){await page.locator('#mobilePanelToggleBtn').tap();await page.locator('#tab-btn-items').tap();}
    const firstPurchase=await page.evaluate(()=>{
      const info=getBulkUpgradeInfo('damage');
      return {gold:game.gold,level:game.upgrades.damage,cost:info.totalCost,affordable:info.canAfford,wave:game.wave};
    });
    assert.ok(firstPurchase.affordable && firstPurchase.level===1 && firstPurchase.wave===1,'fresh values, no seeded currency');
    if(portrait) {
     await page.locator('#mobilePanelToggleBtn').tap();
     await page.locator('#tab-btn-attack').tap();
    }
    const upgrade=page.locator(portrait?'#upg-btn-damage':'#meta-command-shelf [data-upgrade="damage"]');
    await upgrade.tap();
    await page.locator('#battle-upgrade-receipt').waitFor({state:'visible'});
    const afterUpgrade=await page.evaluate(()=>({gold:game.gold,level:game.upgrades.damage,wave:game.wave}));
    assert.equal(afterUpgrade.level,firstPurchase.level+1);
    assert.equal(afterUpgrade.wave,1);
    assert.equal(afterUpgrade.gold,firstPurchase.gold-firstPurchase.cost);
    checks.push('3 first upgrade and exact debit');
    if(evidence)await page.screenshot({path:path.join(evidence,'first-upgrade-'+width+'x'+height+'.png'),animations:'disabled'});
    if(portrait)await page.locator('#tab-btn-items').tap();
    const hint=archive.locator('[data-first-crate]');
    await hint.waitFor();assert.match(await hint.textContent(),/Sandık|sandığını/);
    assert.ok(await hint.evaluate(e=>{const r=e.getBoundingClientRect(),b=e.closest('button').getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1&&r.top>=b.top-1&&r.bottom<=b.bottom+1;}));
    await archive.tap();
    checks.push('4 first crate prompt fits its touch target');
    const panel=page.locator('#meta-center[open]');
    const open=panel.getByRole('button',{name:'Sandık aç · 100',exact:true});
    await open.locator('.archive-crate-open-icon img').waitFor();
    await page.waitForFunction(()=>document.querySelector('.archive-crate-open-icon img')?.naturalWidth>0);
    assert.match(await open.locator('img').getAttribute('src'),/delivery-archive-closed/);
    if(evidence)await page.screenshot({path:path.join(evidence,'closed-'+width+'x'+height+'.png'),animations:'disabled'});
    await open.tap();
    const result=page.locator('#meta-overlay[open]');
    const button=result.locator('.meta-apply-loot');
    await button.waitFor();
    await page.waitForFunction(()=>document.querySelector('.meta-crate-emblem img')?.naturalWidth>0);
    assert.match(await result.locator('.meta-crate-emblem img').getAttribute('src'),/delivery-archive-open/);
    const resultTime=Date.now()-startMs;
    assert.match(await result.locator('.meta-tier-tag').textContent(),/[1-8]\/8/);
    if(evidence)await page.screenshot({path:path.join(evidence,'crate-'+width+'x'+height+'.png'),animations:'disabled'});
    if(process.env.DISPATCH_LAYOUT==='1'){
     const layout=await result.evaluate(dialog=>{
      const crate=dialog.querySelector('.meta-crate'),content=dialog.querySelector('.meta-overlay-content');
      const footer=dialog.querySelector('.meta-overlay-footer'),art=crate.querySelector('.meta-result .meta-painted-item');
      return {overflow:content.scrollWidth-content.clientWidth,verticalOverflow:content.scrollHeight-content.clientHeight,
       dialogHeight:dialog.getBoundingClientRect().height,artWidth:art.getBoundingClientRect().width,
       header:getComputedStyle(dialog.querySelector('.meta-header')).backgroundColor,
       controls:[...footer.querySelectorAll('button:not([hidden])')].map(b=>[b.offsetWidth,b.offsetHeight,b.getBoundingClientRect().bottom]),
       primary:footer.querySelectorAll('button.meta-primary').length,rev:getComputedStyle(crate.querySelector('.meta-result')).animationName};
     });
     assert.ok(layout.overflow<=1&&layout.verticalOverflow<=1,JSON.stringify(layout));
     assert.equal(layout.primary,1);
     assert.equal(layout.header,'rgb(212, 169, 113)');
     if(height>width)assert.ok(layout.dialogHeight<height-50,'short portrait receipt stays centered');
     assert.ok(layout.artWidth>=48);
     assert.ok(layout.controls.every(([w,h,bottom])=>w>=44&&h>=44&&bottom<height),JSON.stringify(layout));
     if(width===320)assert.equal(layout.rev,'none');
    }
    assert.match(await result.locator('.meta-crate-next').textContent(),/Tak düğmesi/);
    const bought=await page.evaluate(()=>MetaRuntime.getState());assert.equal(bought.currencies.kristal,50);
    assert.equal(bought.archive.equippedWeapon,null);
    checks.push('5 real crate art and single crystal debit');
    await button.tap();await result.waitFor({state:'hidden'});
    const fitted=await page.evaluate(()=>MetaRuntime.getState().archive.equippedWeapon);
    assert.ok(fitted,'explicit tap fits the revealed item');
    checks.push('6 explicit equip, not automatic');
    await panel.locator('.meta-close').tap();await panel.waitFor({state:'hidden'});
    if(portrait)await openInventory();
    await hint.waitFor({state:'hidden'});
    let finalCrystals=50;
    if(journey){
     // Let the real simulation finish wave one, not a shortcut to wave two.
     // Pausing after the natural clear keeps the receipt and exact balances stable.
     const speed=page.locator(portrait?'#btn-speed':'#meta-command-bar > button').first();
     if(await speed.isVisible()){await speed.tap();await speed.tap();}
     await page.waitForFunction(()=>game.wave===2 && game.stats.totalKills>=14,null,{timeout:85000});
     const win=await page.evaluate(()=>{
      if(!isPaused)togglePause();
      const m=MetaRuntime.getState();
      return {wave:game.wave,kills:game.stats.totalKills,gold:game.gold,
       credited:m.progress.waves,crystals:m.currencies.kristal,
       prizeText:document.getElementById('battle-moment')?.dataset.kind,
       visibleReward:document.querySelector('#battle-moment .battle-reward[data-material=signal]')?.textContent};
     });
     assert.deepEqual([win.wave,win.credited,win.crystals],[2,1,53]);
     assert.ok(win.kills>=14&&win.gold>afterUpgrade.gold);
     assert.equal(win.prizeText,'clear','real wave clear is announced');
     assert.equal(win.visibleReward,'+3 SİNYAL KRİSTALİ','visual receipt explains exactly the credited first reward');
     const receipt=page.locator('#battle-moment.is-visible .battle-reward[data-material=signal]');
     const bounds=await receipt.boundingBox();
     assert.ok(bounds&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=height,
        'first signal reward stays in view on narrow phones');
     finalCrystals=win.crystals;
     if(evidence)await page.screenshot({path:path.join(evidence,'first-clear-'+width+'x'+height+'.png'),animations:'disabled'});
     checks.push('7 natural clear, exact one-time reward and receipt');
    }
    await page.reload();
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    if(portrait)await openInventory();
    await archive.waitFor();assert.equal(await hint.isVisible(),false,'first crate hint stays gone after reload');
    assert.equal(await page.evaluate(()=>MetaRuntime.getState().currencies.kristal),finalCrystals,'no extra day payout');
    assert.equal(await page.evaluate(()=>MetaRuntime.getState().archive.equippedWeapon),fitted,'same gear persists after reload');
    assert.equal(await page.evaluate(()=>game.upgrades.damage),afterUpgrade.level,'first upgraded level persists after reload');
    if(journey)assert.equal(await page.evaluate(()=>game.wave),2,'first clear survives reload');
    assert.deepEqual(errors,[]);
    assert.deepEqual(bad,[]);
    checks.push('8 reload preserves level, equipment, reward and hides the starter prompt');
    if(journey){assert.equal(checks.length,8);console.log('8/8 journey',wk?'WebKit':'Chromium',width,height,checks.join(' | '));}
    console.log('PASS fresh guest upgrade and crate/equip/reload',wk?'WebKit':'Chromium',width,height,'automated navigation to reveal (ms):',resultTime);
   }finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
