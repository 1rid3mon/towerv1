const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]||'.'), folder=process.env.STATION_PAPER_SHOTS;
assert.ok(fs.existsSync(path.join(root,'qa/offline.js')),'Pass a staged QA web build');
const chrome=process.env.BROWSER_ENGINE!=='webkit';
const origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
if(folder)fs.mkdirSync(folder,{recursive:true});
(async()=>{
 const browser=await(chrome?chromium:webkit).launch({headless:true,executablePath:chrome?process.env.CHROMIUM_PATH:undefined});
 try{
  for(const [width,height] of [[568,320],[390,780],[1180,820]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
   const log=[];
   page.on('pageerror',e=>log.push(e.message));
   page.setDefaultTimeout(5500);
   await page.route('**/*',async r=>{
    const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
    if(u.origin!==origin||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
    await r.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'});
   });
   const p=s=>page.locator(s),shot=async n=>{if(folder)await page.screenshot({path:path.join(folder,width+'-'+n+'.png')});};
   await page.goto(origin+'/index.html');
   const opener=p('#mode-main-menu button[onclick*="openSettingsModal"]');
   await opener.tap();
   const shell=p('#settings-modal .signal-settings-shell');
   await shell.waitFor({state:'visible'});
   const finish=await shell.evaluate(e=>({body:getComputedStyle(e).backgroundColor,title:getComputedStyle(e.querySelector('h2')).color,header:getComputedStyle(e.querySelector('header')).backgroundImage}));
   assert.equal(finish.body,'rgb(58, 44, 35)','matte walnut station casing');
   assert.equal(finish.title,'rgb(51, 34, 23)','dark ink on the sand header');
   assert.match(finish.header,/rgb\(237, 207, 156\)/,'warm sand plate, not a cyan glow');
   assert.equal(await shell.evaluate(e=>{const r=e.getBoundingClientRect();return r.right<=innerWidth+1&&r.left>=0&&r.height<=innerHeight+1;}),true);
   const fx=shell.locator('[role=switch]').first(), on=await fx.getAttribute('aria-checked');
   await fx.tap();assert.notEqual(await fx.getAttribute('aria-checked'),on);await fx.tap();
   assert.equal(await fx.getAttribute('aria-checked'),on);
   const section=shell.locator('details').nth(1);
   await section.locator('summary').tap();
   assert.ok(await section.evaluate(e=>e.open));
   await shell.locator('details').first().locator('summary').tap();
   assert.ok(await shell.locator('details').first().evaluate(e=>e.open));
   assert.match(await shell.locator('#settings-afk-mode small').textContent(),/İkmal/);
   await shot('settings');await page.keyboard.press('Escape');await shell.waitFor({state:'hidden'});
   await page.waitForFunction(e=>e===document.activeElement,await opener.elementHandle());
   const menu=p("#mode-main-menu button[onclick=\"enterGameMode('endless')\"]");await menu.tap();
   await page.waitForFunction(()=>typeof buildCompanionsUI==='function');
   await page.evaluate(()=>{
    if(!isPaused)togglePause();
    switchTab('companions');
    if(!isDrawerOpen)toggleUpgradeDrawer();
   });
   const list=p('#companions-list');await list.waitFor({state:'visible'});
   const laser=list.locator('[data-companion=laserDrone]');assert.ok(await laser.locator('button').isDisabled());
   assert.match(await laser.innerText(),/30\s*%/);
   assert.ok(await list.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   await shot('companions');
   await page.evaluate(()=>{switchTab('items');switchInventorySubTab('skins');});
   const cards=p('#skins-inventory-list');
   const locked=cards.locator('article[data-cosmetic-state=locked]').first();
   await locked.waitFor({state:'visible'});await shot('tower');
   const before=await page.evaluate(()=>[game.activeSkin,game.crystals,game.gold,MetaRuntime.getState().currencies]);
   {
    assert.equal(await locked.locator('details').evaluate(e=>e.open),false);
    assert.equal(await locked.locator('details p').isVisible(),false);
    await locked.locator('summary').tap();
    await locked.locator('details p').waitFor({state:'visible'});
    assert.equal(await page.locator('#cyber-inspect-popup.active').count(),0,'inline notes never raise the old floating inspector');
    assert.match(await locked.locator('details p').innerText(),/\S{8}/);
    await shot('tower-open');
    await locked.locator('summary').tap();
    assert.ok(await locked.locator('details p').isHidden());
   }
   assert.deepEqual(await page.evaluate(()=>[game.activeSkin,game.crystals,game.gold,MetaRuntime.getState().currencies]),before);
   assert.ok(await cards.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   assert.match(await cards.locator('.cosmetic-shelf-label').first().innerText(),/Kuşanılan/);
   assert.equal(await cards.locator('.cosmetic-inventory-card').first().getAttribute('data-cosmetic-state'),'active');
   await page.evaluate(()=>{
    game.ownedCompanionSkins=[...new Set([...game.ownedCompanionSkins,'origami_crane'])];
    switchInventorySubTab('compskins');
   });
   const companionLooks=p('#compskins-inventory-list'),skin=companionLooks.locator('#compskin-card-origami_crane');
   assert.equal(await companionLooks.locator('.cosmetic-inventory-card').first().getAttribute('data-cosmetic-state'),'active');
   assert.equal(await skin.getAttribute('data-cosmetic-state'),'owned');
   assert.match(await companionLooks.locator('.cosmetic-power-note').innerText(),/savaş gücünü değiştirmez/);
   const combat=await page.evaluate(()=>[getTowerDamage(),getTowerRange(),getTowerMaxHp(),game.crystals]);
   await skin.tap();
   assert.equal(await companionLooks.locator('.cosmetic-inventory-card').first().getAttribute('id'),'compskin-card-origami_crane');
   assert.equal(await skin.getAttribute('aria-pressed'),'true');
   assert.deepEqual(await page.evaluate(()=>[getTowerDamage(),getTowerRange(),getTowerMaxHp(),game.crystals]),combat);
   const unavailable=companionLooks.locator('#compskin-card-pass_companion_ash');
   assert.equal(await unavailable.evaluate(e=>e.tagName),'ARTICLE');
   assert.ok(await unavailable.locator('.cosmetic-lock-source').isVisible());
   assert.ok(await companionLooks.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   if(folder)await page.waitForFunction(()=>getComputedStyle(document.getElementById('toast-msg')).opacity==='0');
   await shot('companion-skin');
   assert.deepEqual(log,[]);
   console.log(chrome?'Chromium':'WebKit',width,height,'PASS station paper and controls');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
