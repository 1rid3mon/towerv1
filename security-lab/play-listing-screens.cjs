'use strict';
// Store draft capture against a real local static server, never production.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const origin=process.env.QA_HTTP_ORIGIN;
assert.match(origin??'',/^http:\/\/127\.0\.0\.1:[0-9]{1,5}$/);
const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try{
  for(const lang of ['tr','en']){
   const ctx=await browser.newContext({viewport:{width:960,height:540},deviceScaleFactor:2,hasTouch:true,locale:lang==='tr'?'tr-TR':'en-US'});
   try{
    const page=await ctx.newPage(),bad=[];
    page.on('pageerror',e=>bad.push(String(e)));
    page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+':'+r.url());});
    await ctx.route('**/*',r=>{
     if(r.request().url().startsWith(origin+'/'))return r.continue();
     bad.push(r.request().url());return r.abort();
    });
    await page.addInitScript(lang=>localStorage.setItem('towerDefenseLanguage',lang),lang);
    const snap=label=>page.screenshot({path:path.join(out,lang+'-'+label+'.png')});
    await page.goto(origin+'/index.html');await page.evaluate(()=>document.fonts.ready);
    await snap('00-menu');
    await page.locator('#mode-endless-button').tap();
    await page.waitForFunction(()=>Array.isArray(enemies)&&enemies.length>=3&&game.wave===1);
    await snap('01-battle');
    const rail=page.locator('#meta-command-rail [data-view=archive]');
    await rail.tap();
    const panel=page.locator('#meta-center[open]');
    await panel.locator('[data-item-id]').first().waitFor();
    const text=await panel.innerText();
    assert.match(text,lang==='en'?/Drop rates/:/Olasılıklar/,'Archive odds control is localized');
    assert.match(text,lang==='en'?/Signal crystals/:/Sinyal kristali/,'Archive wallet shows localized currency');
    if(lang==='en')assert.doesNotMatch(text,/Olasılıklar|Sinyal kristali|\bKredi\b/);
    await snap('02-archive');
    await panel.locator('.meta-close').tap();await panel.waitFor({state:'hidden'});
    // Start only this photograph from a disposable later-wave fixture. Never touch a player save.
    await page.evaluate(()=>{
     isPaused=true;game.wave=game.highestWave=20;game.holdWave=false;
     enemies=[];projectiles=[];resetSectorBoss();_syncShadow();ensureSectorBoss();
     const boss=enemies[0]; if(boss?.type!=='boss')throw Error('boss fixture failed');
     boss.x=tower.x+135;boss.y=tower.y-65;boss.attackCooldown=.26;
     if(boss.v12Combat)boss.v12Combat.artilleryWindup=.25;
     clearBattleNotices();floatingTexts=[];updateHUD();MetaCommand.refresh(true);renderGame();
    });
    await page.waitForFunction(()=>TowerEnemySpritesV17.renderPreferred(document.createElement('canvas').getContext('2d'),enemies[0],tower.x,tower.y,performance.now()));
    await page.evaluate(()=>renderGame());
    await snap('03-boss');
    assert.deepEqual(bad,[]);
    console.log(lang+' 4 x 1920×1080: real game, boss QA fixture, no external requests');
   }finally{await ctx.close()}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
