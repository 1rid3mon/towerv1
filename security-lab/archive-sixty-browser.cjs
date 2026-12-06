// Exact offline assets: touch list, draw, fit and reload.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
async function main(){
 const wk=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (wk?webkit:chromium).launch({headless:true,executablePath:wk?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[568,320],[390,780],[1180,820]]){
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR'});
   try{
    const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
     const u=new URL(r.request().url()),p=path.resolve(root,'.'+u.pathname);
     return u.origin===origin&&p.startsWith(root+path.sep)&&fs.existsSync(p)&&fs.statSync(p).isFile()?
       r.fulfill({path:p,contentType:types[path.extname(p)]||'application/octet-stream'}):r.abort();
    });
    await page.goto(origin+'/index.html');await page.waitForFunction(()=>window.MetaRuntime&&window.MetaUI);
    await page.evaluate(()=>{
     MetaRuntime.prepare();
     const fixture=EndlessOperations.transactMeta('qa:foundry-old','disposable catalog fixture',m=>{
      m.currencies.kristal=1000;m.archive.equipment.weapon_1={level:3,copies:4,seen:true,stock:{1:4,3:1}};
      m.archive.equippedWeapon='weapon_1';return {ok:true};
     });if(!fixture.ok)throw Error(fixture.message);
     MetaUI.open('archive');
    });
    const panel=page.locator('#meta-center[open]'),cards=panel.locator('.meta-item[data-item-id^=weapon_]');
    const filter=key=>panel.locator('[data-archive-filter="'+key+'"]');
    const compact=panel.locator('[data-archive-compact-filter]');
    const compactOn=await compact.isVisible();
    await (compactOn?compact:filter('all')).waitFor();assert.equal(await cards.count(),60);
    const choose=key=>compactOn?compact.selectOption(key):filter(key).tap();
    if(compactOn){
     const layout=await panel.evaluate(p=>{
      const s=p.querySelector('.meta-collection').getBoundingClientRect(),card=p.querySelector('.meta-item').getBoundingClientRect();
      const ctl=[...p.querySelectorAll('.meta-gear-control-row select,.archive-earn-help')];
      return {visible:card.top>=s.top&&card.bottom<=s.bottom, controls:ctl.map(x=>x.getBoundingClientRect().height)};
     });
     assert.ok(layout.visible&&layout.controls.every(h=>h>=44),JSON.stringify(layout));
     await panel.locator('.archive-earn-help').tap();
     await page.locator('#meta-overlay[open]').waitFor();await page.keyboard.press('Escape');
     await page.locator('#meta-overlay').waitFor({state:'hidden'});
    }
    assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'filters fit without horizontal overflow');
    await choose('range');
    const ranged=await page.evaluate(()=>MetaConfig.equipment.filter(x=>x.attachment?.stat==='range').length);
    assert.equal(await cards.count(),ranged);
    assert.equal(compactOn?await compact.inputValue():await filter('range').getAttribute('aria-pressed'),compactOn?'range':'true');
    await choose('owned');assert.deepEqual(await cards.evaluateAll(rows=>rows.map(e=>e.dataset.itemId)),['weapon_1']);
    await page.locator('[data-archive-tier]').selectOption('0');
    // A draw must remain reachable from a filtered list and reveal its exact new card.
    await page.evaluate(()=>{
     const pool=MetaConfig.equipment.filter(x=>x.rarity===7);
     const pick=(pool.findIndex(x=>x.id==='weapon_59')+.5)/pool.length;
     const savedRandom=Math.random;let i=0;
     Math.random=()=>i++%2?pick:.999;
     try{document.querySelector('#meta-center .meta-footer .meta-primary').click();}
     finally{Math.random=savedRandom;}
    });
    const results=page.locator('#meta-overlay[open]');
    const newCard=results.locator('.meta-result[data-item-id=weapon_59]');
    await newCard.waitFor();
    assert.match(await newCard.textContent(),/Ufuk Rölesi/);
    assert.match(await newCard.locator('.meta-tier-tag').textContent(),/8\/8Kayıp Sinyal/);
    const expected=await page.evaluate(()=>MetaRuntime.compareWeapon('weapon_59'));
    assert.equal(expected.nextAttachment.stat,'speed');
    assert.equal(expected.currentAttachment.stat,'range');
    await results.getByRole('button',{name:'Arşivde incele'}).tap();
    await page.waitForFunction(()=>!document.querySelector('#meta-overlay').open);
    assert.equal(await page.locator('[data-archive-tier]').inputValue(),'all');
    assert.match(await panel.locator('.meta-gear-compare-base').textContent(),/Toz Atıcı/);
    assert.equal(await filter('all').getAttribute('aria-pressed'),'true');
    assert.equal(await panel.locator('[data-item-id=weapon_59]').getAttribute('aria-pressed'),'true');
    await panel.locator('.meta-detail-actions').getByRole('button',{name:'Tak',exact:true}).tap();
    assert.equal(await page.evaluate(()=>MetaRuntime.getState().archive.equippedWeapon),'weapon_59');
    assert.equal(await page.evaluate(()=>getTowerDamage()),expected.nextDamage);
    assert.equal(await page.evaluate(()=>getTowerFireRate()),expected.attachmentStats.find(x=>x.stat==='speed').after);
    await page.reload();await page.waitForFunction(()=>window.MetaRuntime?.getState()?.archive.equippedWeapon==='weapon_59');
    const p=await page.evaluate(()=>{const m=MetaRuntime.getState().archive;return [m.equippedWeapon,m.equipment.weapon_1.level,m.equipment.weapon_1.copies,m.equipment.weapon_59.level];});
    assert.deepEqual(p,['weapon_59',3,4,1]);assert.deepEqual(errors,[]);
    console.log('PASS archive 60, filters, real draw, fit and reload',wk?'WebKit':'Chromium',width,height);
   }finally{await ctx.close();}
  }
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
