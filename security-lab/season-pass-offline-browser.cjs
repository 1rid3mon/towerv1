/* Pass and wardrobe on exact Android assets. Use only disposable, offline guest profiles. */
const {chromium,webkit}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {verifySeasonPass}=require('./season-pass-browser-assertions.cjs');
const root=path.resolve(process.argv[2]||'.'),origin='https://appassets.androidplatform.net';
const release=Date.UTC(2026,11,3),firstEnd=release+200*864e5,second=firstEnd+14*864e5;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
(async()=>{
 const web=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (web?webkit:chromium).launch({headless:true,executablePath:web?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[568,320],[390,780],[1180,820]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true});
   let simulateRelease=false;
   await page.clock.setFixedTime(new Date(release+3600e3));
   await page.route('**/*',r=>{
    const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname);
    if(url.origin===origin&&url.pathname==='/data/meta-config.js'&&simulateRelease){
     return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(file,'utf8').replace('releaseAt:null,secondReleaseAt:null','releaseAt:'+release+',secondReleaseAt:'+second)});
    }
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
   await page.locator('#mode-menu-season-pass').tap();
   const season = page.locator('#meta-center[open]');
   const next=season.locator('[data-pass-next-reward]');
   assert.equal(await next.getAttribute('data-pass-next-reward'),'1');
   assert.match(await next.textContent(),/Sıradaki ücretsiz ödül.*8 parça/);
   assert.ok(await next.evaluate(node=>node.getBoundingClientRect().bottom<=node.closest('.meta-body').getBoundingClientRect().bottom),'next real reward is visible without scrolling');
   const painted = season.locator('[data-track="free"] :is([data-reward-kind="parts"],[data-reward-kind="crystals"])').locator('img');
   await painted.first().evaluate(img=>img.decode());
   for(const kind of ['parts','crystals']){
    const first = season.locator('[data-track="free"] [data-reward-kind="'+kind+'"]').first();
    const art = await first.locator('img').evaluate(async img=>{
     await img.decode();
     const box=img.getBoundingClientRect(),card=img.closest('article').getBoundingClientRect();
     return {name:img.getAttribute('src').split('/').at(-1),pixels:img.naturalWidth,width:box.width,height:box.height,inside:box.left>=card.left&&box.right<=card.right&&box.top>=card.top&&box.bottom<=card.bottom};
    });
    assert.equal(art.name,'season-'+(kind==='parts'?'parts':'crystal')+'-matte.webp');
    assert.equal(art.pixels,144);
    assert.ok(art.inside&&art.width>=28&&art.height>=28,JSON.stringify(art));
    assert.match(await first.getAttribute('aria-label'),kind==='parts'?/parça/i:/kristal/i);
   }
   if(process.env.SEASON_SCREEN_DIR){
    await page.evaluate(()=>document.fonts.ready);
    await season.screenshot({path:path.join(process.env.SEASON_SCREEN_DIR,(web?'webkit':'chromium')+'-'+width+'x'+height+'.png'),animations:'disabled'});
   }
   await season.locator('.meta-close').tap();
   console.log('PASS painted Season parts and crystals',web?'WebKit':'Chromium',width,height);
   const readProgress=()=>page.evaluate(()=>{
    const m=MetaRuntime.getState();
    return {xp:m.season.xp,tier:m.season.claimed,parts:m.currencies.parca,premium:m.season.premiumClaimed};
   });
   const finishWave=()=>page.evaluate(()=>{
    isPaused=true;enemies.length=0;
    game.waveKills=game.waveTargetKills;
    completeWave();
   });
   await page.evaluate(()=>enterGameMode('endless'));
   const beforeAuto=await readProgress();
   await finishWave();
   assert.deepEqual(await readProgress(),{...beforeAuto,xp:10});
   await finishWave();
   const credited={...beforeAuto,xp:20,tier:1,parts:beforeAuto.parts+8};
   assert.deepEqual(await readProgress(),credited,'wave grants the threshold reward without opening Pass');
   assert.equal(await page.evaluate(()=>MetaRuntime.action('seasonClaim').ok),false,'manual click cannot replay auto payout');
   await page.evaluate(()=>returnToMainMenu());
   await page.reload();
   await page.waitForFunction(()=>window.MetaRuntime&&window.MetaUI);
   assert.deepEqual(await readProgress(),credited,'automatic reward and watermark survive reload');
   await page.locator('#mode-menu-season-pass').tap();
   assert.match(await season.locator('[data-pass-auto]').textContent(),/ödüller otomatik eklenir/i);
   assert.equal(await season.locator('[data-track="free"] [data-tier="1"]').getAttribute('data-status'),'claimed');
   assert.equal(await next.getAttribute('data-pass-next-reward'),'2');
   assert.match(await next.textContent(),/Kademe 2/);
   const status=season.locator('[data-pass-auto]');
   assert.equal(await status.evaluate(n=>n.getBoundingClientRect().bottom<n.closest('.meta-body').getBoundingClientRect().bottom),true,'auto indicator visible on first screen');
   if(process.env.SEASON_SCREEN_DIR){
    await season.locator('[data-track="free"] .meta-track').evaluate(n=>new Promise(ok=>requestAnimationFrame(()=>{n.scrollLeft=0;ok();})));
    await season.screenshot({path:path.join(process.env.SEASON_SCREEN_DIR,(web?'webkit':'chromium')+'-automatic-'+width+'x'+height+'.png'),animations:'disabled'});
   }
   await season.locator('.meta-close').tap();
   console.log('PASS automatic Season payout from two completed waves and reload',web?'WebKit':'Chromium',width,height);
   await verifySeasonPass(page);
   await page.locator('#mode-menu-season-pass').tap();
   const pass=page.locator('#meta-center[open]');
   for(const tier of [30,60,100]){
    await pass.locator('[data-pass-jump="'+tier+'"]').tap();
    const expected=await page.evaluate(t=>MetaConfig.season.cosmetics.filter(c=>c.tier===t&&c.track==='premium').map(c=>c.id),tier);
    const before=await page.evaluate(()=>[getTowerDamage(12),getTowerRange(),getTowerMaxHp(),game.crystals]);
    await pass.locator('[data-equip-pass-set="'+tier+'"]').tap();
    assert.equal(await pass.locator('[data-equip-pass-set="'+tier+'"]').getAttribute('aria-pressed'),'true');
    assert.equal(await pass.locator('[data-equip-pass-set][aria-pressed=true]').count(),1);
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
   assert.equal(await page.evaluate(()=>MetaRuntime.getState().passStock.crate),8);
   await page.locator('#meta-overlay[open]').getByRole('button',{name:'Arşivde incele',exact:true}).tap();
   await pass.locator('.meta-archive-intro').waitFor();
   await pass.locator('.meta-close').tap();
   await page.waitForFunction(()=>!history.state?.metaUI&&!document.querySelector('#meta-center').open);
   await page.locator('#mode-menu-season-pass').tap();
   assert.equal(await page.evaluate(()=>MetaRuntime.action('seasonGold').ok),false,'menu does not burn boosts');
   await pass.locator('[data-pass-boost]').tap();
   await page.waitForFunction(()=>document.getElementById('mode-main-menu').classList.contains('menu-hidden')&&MetaRuntime.passGold()===2);
   assert.equal(await page.evaluate(()=>MetaRuntime.getState().passStock.boost),5);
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
     const label=b.lastElementChild,rail=b.parentElement.getBoundingClientRect(),k=b.getBoundingClientRect();
     const fits=node=>{const r=node.getBoundingClientRect();return r.width>0&&r.left>=rail.left&&r.right<=rail.right&&node.scrollWidth<=node.clientWidth+1;};
     const hint=b.querySelector('[data-first-crate]:not([hidden])');
     return {label:label.textContent,ok:k.height>=44&&k.width>=44&&fits(label)&&(!hint||fits(hint)),width:k.width,height:k.height};
    }));
    assert.ok(fit.length>=7&&fit.every(f=>f.ok),'rail touch areas and labels all fit: '+JSON.stringify(fit));
   }
   const old=await page.evaluate(()=>({cosmetics:MetaRuntime.ownedPassSkins(),wave:game.wave,highest:game.highestWave,gold:game.gold}));
   simulateRelease=true;
   await page.clock.setFixedTime(new Date(firstEnd-6*864e5));
   await page.reload();
   await page.waitForFunction(()=>window.MetaRuntime&&MetaRuntime.getState().season.period===1);
   await page.locator('#mode-menu-season-pass').tap();
   assert.match(await pass.locator('[data-pass-calendar]').textContent(),/Son günler.*6 gün kaldı/);
   await page.clock.setFixedTime(new Date(firstEnd));
   await page.reload();
   await page.waitForFunction(()=>window.MetaRuntime&&MetaRuntime.getState().season.closed);
   await page.locator('#mode-menu-season-pass').tap();
   assert.match(await pass.locator('[data-pass-calendar]').textContent(),/Yeni sezon henüz başlamadı/);
   assert.equal(await pass.locator('.meta-season-row').count(),0);
   assert.equal(await page.evaluate(()=>MetaRuntime.getState().season.premiumUnlocked),false);
   await page.clock.setFixedTime(new Date(second));
   await page.reload();
   await page.waitForFunction(()=>window.MetaConfig&&window.MetaRuntime&&MetaRuntime.getState().season.period===2);
   await page.locator('#mode-menu-season-pass').tap();
   assert.equal(await pass.locator('.meta-season-copy strong').textContent(),'Sezon 2');
   assert.match(await pass.locator('[data-pass-calendar]').textContent(),/90 gün kaldı/);
   assert.equal(await pass.locator('[data-track="free"] [data-reward="true"]').count(),30);
   assert.match(await pass.locator('[data-track="free"] .meta-pass-track-heading').innerText(),/30 \/ 100/);
   for(const tier of [37,62,92])assert.equal(await pass.locator('[data-track="free"] [data-tier="'+tier+'"]').getAttribute('data-reward'),'false');
   for(const [tier,label] of [[51,/60 Kristal/i],[65,/2 kullanım.*2× Altın/i],[100,/2 × Ekipman sandığı/]]){
    assert.match(await pass.locator('[data-track="free"] [data-tier="'+tier+'"]').getAttribute('aria-label'),label);
   }
   if(process.env.SEASON_SCREEN_DIR){
    await pass.locator('[data-track="free"] .meta-track').evaluate(n=>new Promise(ok=>requestAnimationFrame(()=>{n.scrollLeft=0;ok();})));
    await pass.screenshot({path:path.join(process.env.SEASON_SCREEN_DIR,(web?'webkit':'chromium')+'-season2-'+width+'x'+height+'.png'),animations:'disabled'});
   }
   assert.equal(await pass.locator('[data-track="premium"] [data-status="passLock"]').count(),100);
   assert.equal(await pass.locator('[data-pass-cosmetic="pass_theme_ash"]').count(),0);
   assert.equal(await pass.locator('[data-pass-cosmetic="pass_theme_salt"]').count(),1);
   for(const [tier,set] of [[30,'salt'],[60,'gully'],[100,'zenith']]){
    const card=pass.locator('[data-track=premium] [data-pass-set="'+set+'"]');
    assert.equal(await card.getAttribute('data-tier'),String(tier));
    assert.equal(await card.getAttribute('data-status'),'passLock');
    assert.equal(await card.locator('[data-pass-cosmetic]').count(),3,'theme, tower and companion preview');
    assert.equal(await card.locator('[data-equip-pass-set]').count(),0,'unearned cosmetics cannot be equipped');
    const rect=card.locator('canvas');
    assert.equal(await rect.evaluate(c=>c.getContext('2d').getImageData(20,25,1,1).data[3]),255);
   }
   const rolled=await page.evaluate(()=>({cosmetics:MetaRuntime.ownedPassSkins(),wave:game.wave,highest:game.highestWave,gold:game.gold,season:MetaRuntime.getState().season}));
   assert.deepEqual(rolled.cosmetics,old.cosmetics);
   assert.equal(rolled.wave,old.wave);assert.equal(rolled.highest,old.highest);assert.equal(rolled.gold,old.gold);
   assert.equal(rolled.season.xp,0);assert.equal(rolled.season.premiumUnlocked,false);
   assert.deepEqual(await page.evaluate(()=>[activeOwnedTheme(),activeOwnedTowerSkin(),activeOwnedCompanionSkin()]),['pass_theme_horizon','pass_horizon_signal','pass_companion_horizon']);
   console.log('PASS 33 legacy / 30 next Free / 100 Premium / no purchase / claim once / equip / reload',web?'WebKit':'Chromium',width,height);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
