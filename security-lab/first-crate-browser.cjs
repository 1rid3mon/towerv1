'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),evidence=process.argv[3],origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const wk=process.env.BROWSER_ENGINE==='webkit';
 if(evidence)fs.mkdirSync(evidence,{recursive:true});
 const browser=await (wk?webkit:chromium).launch({headless:true,executablePath:wk?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[568,320],[320,640],[390,780],[1180,820]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR',reducedMotion:width===320?'reduce':'no-preference'});
   try{
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{const u=new URL(r.request().url()),p=path.resolve(root,'.'+u.pathname);return u.origin===origin&&p.startsWith(root+path.sep)&&fs.existsSync(p)&&fs.statSync(p).isFile()?r.fulfill({path:p,contentType:types[path.extname(p)]||'application/octet-stream'}):r.abort();});
    const startMs=Date.now();
    await page.goto(origin+'/index.html');await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    await page.waitForFunction(()=>MetaRuntime.getState().currencies.kristal===150);
    assert.equal(await page.locator('dialog[open]').count(),0,'no welcome pop-up');
    assert.equal(await page.evaluate(()=>isPaused),false);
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
    if(evidence)await page.screenshot({path:path.join(evidence,'first-upgrade-'+width+'x'+height+'.png'),animations:'disabled'});
    if(portrait)await page.locator('#tab-btn-items').tap();
    const hint=archive.locator('[data-first-crate]');
    await hint.waitFor();assert.match(await hint.textContent(),/Sandık|sandığını/);
    assert.ok(await hint.evaluate(e=>{const r=e.getBoundingClientRect(),b=e.closest('button').getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1&&r.top>=b.top-1&&r.bottom<=b.bottom+1;}));
    await archive.tap();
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
    await button.tap();await result.waitFor({state:'hidden'});
    const fitted=await page.evaluate(()=>MetaRuntime.getState().archive.equippedWeapon);
    assert.ok(fitted,'explicit tap fits the revealed item');
    await panel.locator('.meta-close').tap();await panel.waitFor({state:'hidden'});
    if(portrait)await openInventory();
    await hint.waitFor({state:'hidden'});
    await page.reload();
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    if(portrait)await openInventory();
    await archive.waitFor();assert.equal(await hint.isVisible(),false,'first crate hint stays gone after reload');
    assert.equal(await page.evaluate(()=>MetaRuntime.getState().currencies.kristal),50,'no extra day payout');
    assert.equal(await page.evaluate(()=>MetaRuntime.getState().archive.equippedWeapon),fitted,'same gear persists after reload');
    assert.equal(await page.evaluate(()=>game.upgrades.damage),afterUpgrade.level,'first upgraded level persists after reload');
    assert.deepEqual(errors,[]);
    console.log('PASS fresh guest upgrade and crate/equip/reload',wk?'WebKit':'Chromium',width,height,'automated navigation to reveal (ms):',resultTime);
   }finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
