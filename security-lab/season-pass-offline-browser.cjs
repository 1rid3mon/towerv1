/* Pass and wardrobe on exact Android assets. Use only disposable, offline guest profiles. */
const {chromium,webkit}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {verifySeasonPass}=require('./season-pass-browser-assertions.cjs');
const root=path.resolve(process.argv[2]||'.'),origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
(async()=>{
 const web=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (web?webkit:chromium).launch({headless:true,executablePath:web?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[568,320],[390,780]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true});
   await page.route('**/*',r=>{
    const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname);
    return url.origin===origin&&file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()
     ?r.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'}):r.abort();
   });
   await page.goto(origin+'/index.html');
   await page.waitForFunction(()=>window.MetaRuntime&&window.MetaUI);
   assert.deepEqual(await page.evaluate(()=>MetaConfig.season.cosmetics.map(c=>c.kind==='theme'?canSelectTheme(c.id):c.kind==='tower'?hasTowerSkin(c.id):hasCompanionSkin(c.id))),Array(10).fill(false));
   assert.equal(await page.evaluate(()=>equipPassSet(30)),false);
   await page.evaluate(()=>{game.settings.activeTheme='pass_theme_ash';game.activeCompanionSkin='pass_companion_ash';});
   assert.deepEqual(await page.evaluate(()=>[activeOwnedTheme(),activeOwnedCompanionSkin()]),['cyber','default_tech']);
   await page.evaluate(()=>{game.settings.activeTheme='cyber';game.activeCompanionSkin='default_tech';});
   await verifySeasonPass(page);
   await page.locator('#mode-menu-season-pass').tap();
   const pass=page.locator('#meta-center[open]');
   for(const tier of [30,60,100]){
    await pass.locator('[data-pass-jump="'+tier+'"]').tap();
    const expected=await page.evaluate(t=>MetaConfig.season.cosmetics.filter(c=>c.tier===t&&c.track==='premium').map(c=>c.id),tier);
    const before=await page.evaluate(()=>[getTowerDamage(12),getTowerRange(),getTowerMaxHp(),game.crystals]);
    await pass.locator('[data-equip-pass-set="'+tier+'"]').tap();
    const state=await page.evaluate(()=>[activeOwnedTheme(),activeOwnedTowerSkin(),activeOwnedCompanionSkin(),[getTowerDamage(12),getTowerRange(),getTowerMaxHp(),game.crystals],boxTowerSkinIds(),boxCompanionSkinIds()]);
    assert.deepEqual(state.slice(0,3),expected,'one touch equips the earned theme, tower and companion');
    assert.deepEqual(state[3],before,'set changes no gameplay stat or balance');
    assert.equal(state[4].includes(expected[1]),false);
    assert.equal(state[5].includes(expected[2]),false);
   }
   const wallet=await page.evaluate(()=>MetaRuntime.getState().currencies.kristal);
   await pass.locator('[data-pass-crate]').tap();
   await page.locator('#meta-overlay[open] .meta-result').waitFor();
   assert.equal(await page.locator('#meta-overlay[open] .meta-result').count(),1);
   assert.equal(await page.evaluate(()=>MetaRuntime.getState().currencies.kristal),wallet);
   assert.equal(await page.evaluate(()=>MetaRuntime.getState().passStock.crate),7);
   await page.locator('#meta-overlay[open]').getByRole('button',{name:'Arşivde incele',exact:true}).tap();
   await pass.locator('.meta-archive-intro').waitFor();
   await pass.locator('.meta-close').tap();
   await page.waitForFunction(()=>!history.state?.metaUI&&!document.querySelector('#meta-center').open);
   await page.locator('#mode-menu-season-pass').tap();
   assert.equal(await page.evaluate(()=>MetaRuntime.action('seasonGold').ok),false,'menu does not burn boosts');
   await pass.locator('[data-pass-boost]').tap();
   await page.waitForFunction(()=>document.getElementById('mode-main-menu').classList.contains('menu-hidden')&&MetaRuntime.passGold()===2);
   assert.equal(await page.evaluate(()=>MetaRuntime.getState().passStock.boost),4);
   assert.equal(await page.evaluate(()=>MetaRuntime.action('seasonGold').ok),false);
   assert.equal(await page.evaluate(()=>MetaRuntime.passGold()),2);
   const payout=await page.evaluate(()=>{
    if(!isPaused)togglePause();
    enemies.length=0;spawnEnemy(false);
    const enemy=enemies[0],gold=game.gold,base=Math.max(1,Math.round(enemy.gold));
    killEnemy(enemy);
    return [game.gold-gold,base*2];
   });
   assert.equal(payout[0],payout[1],'active reward doubles real Endless enemy bounty');
   await page.reload();
   await page.waitForFunction(()=>window.MetaRuntime&&window.MetaRuntime.ownedPassSkins().length===10);
   await page.evaluate(()=>enterGameMode('endless'));
   assert.equal(await page.evaluate(()=>MetaRuntime.passGold()),2,'boost timer persists across reload');
   assert.deepEqual(await page.evaluate(()=>[activeOwnedTheme(),activeOwnedTowerSkin(),activeOwnedCompanionSkin()]),['pass_theme_horizon','pass_horizon_signal','pass_companion_horizon'],'entitlements and selected set survive reload');
   if(width>height){
    await page.locator('#meta-command-rail').waitFor({state:'visible'});
    const fit=await page.evaluate(()=>[...document.querySelectorAll('#meta-command-rail > button:is([data-view],#command-theme-button)')].filter(b=>b.getClientRects().length).map(b=>{
     const label=b.lastElementChild,rail=b.parentElement.getBoundingClientRect(),r=label.getBoundingClientRect(),k=b.getBoundingClientRect();
     return {label:label.textContent,ok:k.height>=44&&k.width>=44&&r.left>=rail.left&&r.right<=rail.right&&label.scrollWidth<=label.clientWidth+1,width:k.width,height:k.height};
    }));
    assert.ok(fit.length>=7&&fit.every(f=>f.ok),'rail touch areas and labels all fit: '+JSON.stringify(fit));
   }
   console.log('PASS 30 free / 100 Premium / no purchase / claim once / equip / reload',web?'WebKit':'Chromium',width,height);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
