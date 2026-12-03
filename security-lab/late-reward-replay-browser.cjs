// Actual offline reward counting, boss recovery save and prestige reset.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]), origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const engine=process.env.BROWSER_ENGINE||'chromium';
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try {
  for (const [width,height] of [[568,320],[390,780],[1180,820]]) {
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR'});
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
    const tally=await page.evaluate(()=>{
     isPaused=true;game.wave=5;game.highestWave=6;game.holdWave=false;
     game.waveTargetKills=endlessWaveKillQuota(game.wave);resetSectorBoss();_syncShadow();
     const counts=()=>[MetaRuntime.getState().progress.bosses,EndlessOperations.read().career.bosses||0];
     const before=counts();enemies=[];projectiles=[];
     for(let i=0;i<game.waveTargetKills;i++){spawnEnemy(false);killEnemy(enemies.at(-1));}
     const replay={wave:game.wave,before,after:counts()};
     game.wave=game.highestWave=10;enemies=[];projectiles=[];resetSectorBoss();_syncShadow();
     ensureSectorBoss();killEnemy(enemies.find(e=>e.type==='boss'));
     return {replay,trueBoss:counts(),sector:EndlessOperations.read().cleared};
    });
    assert.equal(tally.replay.wave,6);
    assert.deepEqual(tally.replay.after,tally.replay.before,'ordinary replay is not a boss victory');
    assert.deepEqual(tally.trueBoss,tally.replay.before.map(x=>x+1));
    assert.equal(tally.sector,1);
    await page.evaluate(()=>{
     game.wave=game.highestWave=210;game.waveTargetKills=45;game.holdWave=false;
     game.consecutiveHoldWins=1;game.stats.prestiges=0;game.upgrades.goldBonus=40;
     game.prestigeUpgrades.startWave=22;enemies=[];projectiles=[];
     _syncShadow();resetSectorBoss();ensureSectorBoss();
     triggerTowerDefeat();recoverFromDefeat();saveGame(true);
    });
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>game.wave===208&&game.bossRetryWave===210&&game.holdWave);
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    const retryLocator=page.locator(width>height?'#command-boss-retry':'#portrait-boss-retry');
    await retryLocator.waitFor();
    await page.evaluate(()=>{if(!isPaused)togglePause();openPrestigeConfirm();});
    await page.locator('#confirm-yes-btn').tap();
    const fresh=await page.evaluate(()=>({wave:game.wave,bossRetry:game.bossRetryWave,hold:game.holdWave,
       quota:game.waveTargetKills,highest:game.highestWave,gold:game.gold,expected:Math.round(25+getWaveBaseGold(game.wave)*6*getGoldMultiplier())}));
    assert.deepEqual(fresh,{wave:67,bossRetry:0,hold:false,quota:30,highest:210,gold:fresh.expected,expected:fresh.expected});
    await retryLocator.waitFor({state:'hidden'});
    // Save a legacy, signed but mismatched quota; real reload must preserve the valid kill count.
    await page.evaluate(()=>{if(!isPaused)togglePause();game.waveTargetKills=45;game.waveKills=11;saveGame(true);});
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>game.wave===67&&game.waveTargetKills===30&&game.waveKills===11);
    // Exercise a legacy save right at the old permanent receipt limit, using
    // the real account scope, signature, reload, and runtime reward path.
    const legacy=await page.evaluate(()=>{
     const key='towerEndlessOperationsV1:guest';
     const saved=JSON.parse(localStorage.getItem(key));
     const receipts={'daily:100':true};
     for(let i=1;i<MetaConfig.limits.receipts;i++)receipts['wave:'+i*2]=true;
     const max=2*(MetaConfig.limits.receipts-1);
     saved.meta.receipts=receipts;saved.meta.ledger=[];saved.meta.receiptOverflow=false;
     delete saved.meta.waveReceiptThrough;
     saved.revision=max;
     saved._sig=window._generateSaveSignature(saved);
     if(!window._verifySaveSignature(saved))throw Error('Invalid legacy test fixture');
     return {key,payload:JSON.stringify(saved),max,waves:saved.meta.progress.waves};
    });
    await page.addInitScript(({key,payload})=>{localStorage.setItem(key,payload);},{key:legacy.key,payload:legacy.payload});
    await page.reload({waitUntil:'load'});
    const after=await page.evaluate(()=>{
     const before=MetaRuntime.getState();
     const result=MetaRuntime.wave(68);
     const replay=EndlessOperations.transactMeta('wave:2','wave',()=>({ok:true}));
     const current=MetaRuntime.getState();
     return {before:before.progress.waves,result:result.ok,replay:replay.ok,after:current.progress.waves,
      through:current.waveReceiptThrough,keptDaily:current.receipts['daily:100'],
      waveKeys:Object.keys(current.receipts).filter(k=>k.startsWith('wave:')).length};
    });
    assert.equal(after.before,legacy.waves);
    assert.equal(after.after,legacy.waves+1);
    assert.ok(after.through>legacy.max);
    assert.deepEqual([after.result,after.replay,after.keptDaily,after.waveKeys],[true,false,true,0]);
    assert.deepEqual(errors,[]);
    console.log('PASS boss reward and prestige save integrity',engine,width,height);
   } finally {await context.close();}
  }
 } finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
