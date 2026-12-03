// Actual offline boss victory quietly updates HUD; no repeated equipment payout.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]), origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const engine=process.env.BROWSER_ENGINE||'chromium';
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try {
  for (const [width,height] of [[568,320],[390,780],[1180,820]]) {
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR',reducedMotion: width===390 ? 'reduce' : 'no-preference'});
   try {
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
     const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname);
     if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
     return route.fulfill({path:file,contentType:types[path.extname(file)]||'application/octet-stream'});
    });
    await page.goto(origin+'/index.html');
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    await page.evaluate(()=>{localStorage.setItem('towerDefenseLanguage','tr');});
    await page.reload({waitUntil:'load'});
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    const first=await page.evaluate(()=>{
      // Keep the real spawn/death/credit path; initialize a disposable wave checkpoint.
      const win = () => {
        game.wave=10;game.highestWave=Math.max(10,game.highestWave);game.holdWave=false;
        game.waveTargetKills=endlessWaveKillQuota(game.wave);
        game.waveKills=0;enemies=[];projectiles=[];resetSectorBoss();_syncShadow();
        window.Fx.clearVisuals();floatingTexts=[];
        ensureSectorBoss();isPaused=false;tower.hp=tower.maxHp;
        const before={gold:game.gold,crystals:game.crystals,signal:MetaRuntime.getState().currencies.kristal,owned:{...EndlessOperations.read().owned}};
        const boss=enemies.find(e=>e.type==='boss');
        dealDamageToEnemy(boss,boss.maxHp*5);
        const root=document.querySelector('#battle-moment');
        showBattleMoment('wave',{wave:11});
        return {paused:isPaused,wave:game.wave,noCurrencyScatter:Fx.dropCount===0 && !floatingTexts.some(t=>/🪙|💎/.test(t.text)),
          visible:root.classList.contains('is-visible'),
          route:root.querySelector('.battle-sector-route')!==null,
          earned:[game.gold-before.gold,game.crystals-before.crystals,MetaRuntime.getState().currencies.kristal-before.signal],
          clear:EndlessOperations.read().cleared,before:before.owned,after:{...EndlessOperations.read().owned}};
      };
      window.sectorRouteWinFixture = win;
      return win();
    });
    await page.waitForFunction(()=>!document.getElementById('battle-moment').classList.contains('is-visible') &&
      Number(getComputedStyle(document.getElementById('battle-moment')).opacity)<.05);
    const label=page.locator(width>height?'#signal-sector-label':'#ui-sector-name');
    await label.filter({hasText:'Kırık Röle'}).waitFor();
    if(process.env.SECTOR_ROUTE_EVIDENCE){
      fs.mkdirSync(process.env.SECTOR_ROUTE_EVIDENCE,{recursive:true});
      await page.screenshot({path:path.join(process.env.SECTOR_ROUTE_EVIDENCE,engine+'-'+width+'x'+height+'.png')});
    }
    const repeat=await page.evaluate(()=>window.sectorRouteWinFixture());
    assert.equal(first.wave,11);
    assert.equal(first.visible,false);
    assert.equal(first.route,false);
    assert.equal(first.paused,false);
    assert.equal(first.noCurrencyScatter,true);
    assert.equal(first.clear,1);
    assert.equal(Object.keys(first.after).length,Object.keys(first.before).length+1);
    assert.ok(first.earned.every(value=>value>0),'all three earned currencies still credit');
    assert.equal(repeat.visible,false);
    assert.equal(repeat.route,false);
    assert.deepEqual(repeat.before,repeat.after,'repeat does not award sector gear');
    assert.equal(repeat.wave,11);
    const defeat=await page.evaluate(()=>{
      game.wave=10;game.highestWave=11;game.holdWave=false;enemies=[];projectiles=[];resetSectorBoss();_syncShadow();
      ensureSectorBoss();isPaused=false;
      const target=enemies[0];target.x=tower.x-90;target.y=tower.y;
      target.duelRockWindup=.01;tower.hp=1;tower.shield=0;
      tickTitanBoulder(target,.02,90,getTowerRange());
      target.dmg=0;
      for(let i=0;i<10&&!isDefeated;i++) updateGame(.04);
      const observed=document.getElementById('defeat-detail').textContent;
      recoverFromDefeat();
      const prep=[game.wave,game.bossRetryWave,game.holdWave];
      game.wave=10;game.holdWave=false;resetSectorBoss();triggerTowerDefeat();
      return {observed,prep,unknown:document.getElementById('defeat-detail').textContent};
    });
    assert.match(defeat.observed,/Son darbe: Titan’ın kayası/);
    assert.deepEqual(defeat.prep,[8,10,true]);
    assert.doesNotMatch(defeat.unknown,/Son darbe/);
    assert.deepEqual(errors,[]);
    console.log('PASS quiet sector HUD, loot, replay and retreat',engine,width,height);
   } finally {await context.close();}
  }
 } finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
