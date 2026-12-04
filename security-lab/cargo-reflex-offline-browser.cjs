'use strict';
const {chromium,webkit}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]),origin='https://appassets.androidplatform.net',evidence=process.argv[3];
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
(async()=>{
 const web=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (web?webkit:chromium).launch({headless:true,executablePath:web?undefined:process.env.CHROMIUM_PATH});
 try{for(const [width,height] of [[568,320],[390,780],[1180,820]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  try{
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname);
    return url.origin===origin&&file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'}):r.abort();
   });
   await page.goto(origin+'/index.html');
   await page.locator('#mode-main-menu button[onclick="enterGameMode(\'endless\')"]').tap();
   const before=await page.evaluate(()=>game.gold);
   const seed=()=>page.evaluate(()=>{
    game.wave=1;game.highestWave=Math.max(1,game.highestWave);resetSectorBoss();window._syncShadow();
    enemies=[];projectiles=[];cargoDrones=[];spawnTimer=999;cargoSpawnTimer=999;
    isPaused=false;spawnCargoDrone();
    Object.assign(cargoDrones[0],{x:canvas.width*.40,y:canvas.height*.55,vx:0,vy:0,rewardType:'gold'});
    renderGame();
    return {gold:game.gold,base:Math.max(25,Math.round(getWaveBaseGold(1)*getGoldMultiplier()*12)),bonus:Math.max(25,Math.round(getWaveBaseGold(1)*getGoldMultiplier()*12*1.5))};
   });
   const button=page.locator('#cargo-reflex-action');
   assert.equal(await button.isVisible(),false);
   const initial=await seed();assert.equal(initial.gold,before);
   await button.waitFor();assert.ok((await button.boundingBox()).height>=44);
   await button.focus();await page.keyboard.press('Enter');
   await page.waitForFunction(()=>cargoDrones[0]?.qteActive);
   assert.equal(await button.getAttribute('data-phase'),'bonus');
   if(evidence&&width===390){fs.mkdirSync(evidence,{recursive:true});await page.screenshot({path:path.join(evidence,(web?'webkit':'chromium')+'.png')});}
   const paused=await page.evaluate(()=>{
    isPaused=true;const before=cargoDrones[0].qteTimer;updateGame(1);renderGame();return [before,cargoDrones[0].qteTimer,tryCargoReflex()];
   });
   assert.equal(paused[0],paused[1]);assert.equal(paused[2],false);assert.equal(await button.isVisible(),false);
   await page.evaluate(()=>{isPaused=false;renderGame();});
   await button.focus();await page.keyboard.press('Enter');
   await page.waitForFunction(()=>cargoDrones.length===0);
   await page.keyboard.press('Enter');
   assert.equal(await page.evaluate(()=>game.gold),initial.gold+initial.bonus,'second press pays once, third cannot duplicate');
   const normal=await seed();
   await button.tap();
   await page.evaluate(()=>{for(let i=0;i<15;i++)updateGame(.1);renderGame();});
   assert.deepEqual(await page.evaluate(()=>[game.gold,cargoDrones.length]),[normal.gold+normal.base,0],'missed second press still pays the normal amount once');
   const leaving=await seed();
   await button.tap();
   await page.evaluate(()=>{cargoDrones[0].x=canvas.width+90;updateGame(.05);renderGame();});
   assert.deepEqual(await page.evaluate(()=>[game.gold,cargoDrones.length]),[leaving.gold+leaving.base,0],'accepted carrier leaving the screen pays once');
   const ignored=await seed();
   await page.evaluate(()=>{cargoDrones[0].life=.01;updateGame(.05);renderGame();});
   assert.deepEqual(await page.evaluate(()=>[game.gold,cargoDrones.length]),[ignored.gold,0],'ignoring the optional delivery is free and pays nothing');
   await seed();
   await button.tap();
   const pausedInCamp=await page.evaluate(()=>{
    MetaRuntime.route('camp');
    const start=cargoDrones[0].qteTimer;updateGame(1);renderGame();
    return [start,cargoDrones[0].qteTimer,tryCargoReflex()];
   });
   assert.equal(pausedInCamp[0],pausedInCamp[1]);assert.equal(pausedInCamp[2],false);
   await page.locator('#meta-center .meta-close').tap();await page.locator('#meta-center').waitFor({state:'hidden'});
   const duel=await page.evaluate(()=>{
    game.wave=5;game.highestWave=5;game.waveKills=0;window._syncShadow();isPaused=false;
    const start=cargoDrones[0].qteTimer;updateGame(.075);renderGame();
    return [start,cargoDrones[0].qteTimer,tryCargoReflex(),isEndlessBossDuel()];
   });
   assert.equal(duel[0],duel[1]);assert.equal(duel[2],false);assert.equal(duel[3],true);
   const bound=await seed();
   const story=await page.evaluate(()=>{
    GameModeRuntime.enterStory({active:true,completed:false,phase:'combat'});
    try{return [tryCargoReflex(),!!cargoDrones[0].qteActive,game.gold];}
    finally{GameModeRuntime.leaveStory();}
   });
   assert.deepEqual(story,[false,false,bound.gold],'Story cannot claim an Endless delivery');
   const end=await seed();await button.tap();
   await page.evaluate(()=>returnToMainMenu());
   assert.equal(await button.isVisible(),false);
   assert.deepEqual(await page.evaluate(()=>[game.gold,cargoDrones.length]),[end.gold+end.base,0],'accepted base settles before leaving the run');
   assert.deepEqual(errors,[]);
   console.log('PASS',web?'WebKit':'Chromium',width,height,'native key/touch, single payout, missed/exit, pause, boss and camp, reduced motion');
  }finally{await page.close();}
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
