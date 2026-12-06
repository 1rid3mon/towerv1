// Exact shipped offline entry point. Never modifies production data.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),host='https://appassets.androidplatform.net';
const engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
(async()=>{
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  for(const [width,height,language] of [[390,780,'tr'],[568,320,'en'],[844,390,'de'],[1180,820,'es']]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,locale:language});
   try{
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
     const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname);
     if(u.protocol==='blob:'||u.protocol==='data:')return r.continue();
     if(u.origin!==host||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
     return r.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
    });
    await page.addInitScript(lang=>localStorage.setItem('towerDefenseLanguage',lang),language);
    await page.goto(host+'/index.html');
    await page.waitForFunction(()=>typeof game!=='undefined'&&window.MetaRuntime);
    const fixture=await page.evaluate(()=>{
     game.wave=2;game.highestWave=50;game.stats.totalKills=121;game.stats.bossKills=3;
     const key=Object.keys(game.companions)[0];game.companions[key]={unlocked:true,level:3};
     const result=EndlessOperations.transactMeta('qa:achievements','private archive fixture',draft=>{
      draft.archive.equipment.weapon_0={level:2,copies:0,seen:true,stock:{2:1}};draft.streak.totalDays=10;
      draft.offline.cleared=3;return {ok:true};
     });
     window._syncShadow?.();
     saveGame(true);
     return {success:result.ok,title:game.settings.commanderTitle||null};
    });
    assert.ok(fixture.success);
    const button=page.locator('#mode-main-menu [onclick*="openAchievementsModal"]');
    const more=page.locator('#mode-menu-more');
    if(!await button.isVisible())await more.locator('summary').tap();
    assert.equal(await button.isVisible(),true);
    await button.tap();
    const modal=page.locator('#achievements-modal');
    await modal.waitFor({state:'visible'});
    assert.equal(await modal.locator('.achievement-group').count(),6);
    const total=await modal.locator('#achievement-progress').textContent();
    const allBadge=modal.locator('[data-achievement-category=all] small');
    assert.equal(await allBadge.textContent(),total.match(/^(\d+) \/ (\d+)/).slice(1).join('/'));
    assert.equal(await modal.locator('[data-achievement-id]').count(),37);
    const layout=await modal.evaluate(m=>{
     const frame=m.firstElementChild,r=frame.getBoundingClientRect(),nav=m.querySelector('#achievement-categories');
     return {fits:r.width<=innerWidth&&r.height<=innerHeight&&frame.scrollWidth<=frame.clientWidth+1,
      navOnScreen:nav.getBoundingClientRect().bottom<=r.bottom,buttons:[...nav.children].map(b=>b.getBoundingClientRect().height)};
    });
    assert.ok(layout.fits&&layout.navOnScreen&&layout.buttons.every(h=>h>=44),JSON.stringify(layout));
    for(const id of ['wave50','kills100','sector1','archive-first','gear-level2','companion-three-stars','theme-four','supply-ten']){
     assert.equal(await modal.locator('[data-achievement-id="'+id+'"]').getAttribute('data-earned'),'true',id);
    }
    const list=modal.locator('#achievements-list');
    assert.equal(await list.locator('[data-achievement-id="sector5"] progress').evaluate(e=>e.value),3);
    assert.equal(await list.locator('[data-achievement-id="boss100"] progress').evaluate(e=>e.value),3);
    assert.equal(await list.locator('[data-achievement-id="archive-fifteen"] progress').evaluate(e=>e.value),1);
    const arsenal=modal.locator('[data-achievement-category=arsenal]');
    await arsenal.tap();
    assert.equal(await arsenal.getAttribute('aria-pressed'),'true');
    assert.equal(await arsenal.evaluate(e=>document.activeElement===e),true);
    assert.equal(await allBadge.textContent(),total.match(/^(\d+) \/ (\d+)/).slice(1).join('/'));
    assert.equal(await modal.locator('.achievement-group').count(),1);
    assert.equal(await list.locator('[data-achievement-id="wave50"]').count(),0);
    const verifyLabel={tr:'Arşiv',en:'Archive',de:'Archiv',es:'Archivo'}[language];
    assert.equal(await list.locator('.achievement-group h4').textContent(),verifyLabel);
    if(process.env.ACHIEVEMENT_EVIDENCE&&language==='tr'){
     const folder=process.env.ACHIEVEMENT_EVIDENCE;fs.mkdirSync(folder,{recursive:true});
     await page.screenshot({path:path.join(folder,engine+'-achievements.png')});
    }
    await modal.locator('.achievement-profile summary').tap();
    assert.equal(await modal.locator('#commander-title-select option:checked').getAttribute('value'),fixture.title||'rookie');
    await page.keyboard.press('Escape');
    await modal.waitFor({state:'hidden'});
    assert.equal(await button.evaluate(el=>el===document.activeElement),true);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,height,language,'37 badges, 6 groups, true stored counters, focus and layout');
   }finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
