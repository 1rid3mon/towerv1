'use strict';
const {chromium,webkit}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.'),origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
(async()=>{
 const web=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (web?webkit:chromium).launch({headless:true,executablePath:web?undefined:process.env.CHROMIUM_PATH});
 try {
  for (const [width,height] of [[320,640],[390,780],[480,800],[844,390],[1180,820]]) {
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
   const errors=[]; page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(4500);
   await page.route('**/*',r=>{
    const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname);
    return url.origin===origin&&file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()
     ?r.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'}):r.abort();
   });
   await page.goto(origin+'/index.html');
   await page.locator("#mode-main-menu button[onclick=\"enterGameMode('endless')\"]").tap();
   if(width>600){
    await page.locator('#meta-command-bar').waitFor();
    assert.equal(await page.locator('#battle-legacy-header').isVisible(),false);
   } else {
    const controls=await page.locator('#battle-legacy-header button:visible').evaluateAll(buttons=>buttons.map(b=>{
     const {x,y,right,width,height}=b.getBoundingClientRect();
     return {x,y,right,width,height,id:b.id,name:b.getAttribute('aria-label')||b.textContent.trim()};
    }));
    const row=controls.filter(b=>b.id!=='').concat(controls.filter(b=>b.name==='Atölye'));
    assert.equal(row.length,6);
    assert.ok(row.every(b=>b.width>=44&&b.height>=44&&b.x>=0&&b.right<=width),JSON.stringify(row));
    assert.equal(new Set(row.map(b=>b.y)).size,1);
    const hp=await page.locator('#hud-hp-card').boundingBox(),wave=await page.locator('#hud-wave-card').boundingBox();
    assert.ok(Math.abs(hp.y-wave.y)<1&&hp.x+hp.width<=wave.x&&wave.x+wave.width<=width,JSON.stringify({hp,wave}));
    assert.ok(wave.height<160,JSON.stringify(wave));
    assert.equal(await page.locator('#ui-hp-text').innerText(),'100 / 100');
    assert.match(await page.locator('#ui-wave-badge').innerText(),/SEKTÖR/);
    assert.equal(await page.locator('#battle-sfx-toggle').isVisible(),false);
    await page.locator('#battle-first-upgrade').waitFor();
    const optics=await page.locator('#hud-bottom-controls button').evaluateAll(buttons=>buttons.map(b=>{
     const r=b.getBoundingClientRect(), drawer=document.getElementById('mobilePanelToggleBtn').getBoundingClientRect();
     const guide=document.getElementById('battle-first-upgrade').getBoundingClientRect();
     const separateGuide=r.left>=guide.right||r.right<=guide.left||r.bottom<=guide.top||r.top>=guide.bottom;
     return {touchable:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
      separated:r.bottom<=drawer.top&&separateGuide,width:r.width,height:r.height,label:b.querySelector('span').getClientRects().length>0};
    }));
    assert.ok(optics.length===2&&optics.every(b=>b.touchable&&b.separated&&b.width>=44&&b.height>=44&&b.label),JSON.stringify(optics));
    for(const [id,key] of [['#btn-toggle-range','showRange'],['#btn-toggle-dmgtxt','showDamageText']]){
     const previous=await page.evaluate(k=>game.settings[k],key);
     await page.locator(id).tap();
     assert.equal(await page.evaluate(k=>game.settings[k],key),!previous);
     await page.locator(id).tap();
    }
    if(width===390){
     const receipt=page.locator('#meta-radio');
     await receipt.waitFor({state:'visible'});
     assert.match(await receipt.locator('strong').innerText(),/Günlük ikmal/);
     assert.equal(await receipt.locator('p').isVisible(),false);
     const old=await page.evaluate(()=>[game.crystals,MetaRuntime.getState().streak.day]);
     if(process.env.PORTRAIT_SCREENSHOT) await page.screenshot({path:process.env.PORTRAIT_SCREENSHOT});
     await receipt.locator('button').tap();
     await page.locator('#meta-center[open]').waitFor();
     await receipt.waitFor({state:'hidden'});
     await page.locator('#meta-center .meta-close').tap();
     assert.equal(await receipt.isVisible(),false);
     assert.deepEqual(await page.evaluate(()=>[game.crystals,MetaRuntime.getState().streak.day]),old);
     if(process.env.PORTRAIT_AFTER) await page.screenshot({path:process.env.PORTRAIT_AFTER});
     await page.locator('#btn-portrait-settings').tap();
     const effects=page.locator('#settings-modal [role="switch"]').first();
     const previous=await effects.getAttribute('aria-checked');
     await effects.tap();
     assert.notEqual(await effects.getAttribute('aria-checked'),previous);
     await page.keyboard.press('Escape');
     await page.locator('#settings-modal').waitFor({state:'hidden'});
    }
    await page.locator('#battle-theme-button').tap();
    await page.locator('#theme-modal').waitFor({state:'visible'});
    await page.keyboard.press('Escape');
    await page.locator('#theme-modal').waitFor({state:'hidden'});
    await page.locator('#btn-pause').tap();
    assert.equal(await page.locator('#btn-pause').getAttribute('aria-pressed'),'true');
    await page.locator('#btn-pause').tap();
    assert.equal(await page.locator('#btn-pause').getAttribute('aria-pressed'),'false');
    await page.locator('#btn-speed').tap();
    assert.notEqual(await page.locator('#ui-speed').innerText(),'1x');
    await page.locator('#operations-open').tap();
    await page.locator('#meta-center[open]').waitFor({state:'visible'});
   }
   assert.deepEqual(errors,[]);
   console.log('PASS portrait combat / gesture controls / landscape isolation',web?'WebKit':'Chromium',width,height);
   await page.close();
  }
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
