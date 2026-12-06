'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const stage=path.resolve(process.argv[2]), out=path.resolve(process.argv[3]);
const engine=process.env.BROWSER_ENGINE||'chromium';
const origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  for(const [width,height] of [[568,320],[1180,820]]) for(const baseline of [true,false]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,reducedMotion:width===568?'reduce':'no-preference'});
   try{
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
     const draw=CanvasRenderingContext2D.prototype.drawImage;
     window.qaTowerPaint=[];
     CanvasRenderingContext2D.prototype.drawImage=function(img,...coords){
      const key=img?.src?.match(/\/assets\/station\/towers\/([^/]+)\.webp$/)?.[1];
      if(this.canvas.id==='gameCanvas'&&key&&qaTowerPaint.length<120)qaTowerPaint.push([key,...coords]);
      return draw.call(this,img,...coords);
     };
    });
    await page.route('**/*',r=>{
     const u=new URL(r.request().url()),f=path.resolve(stage,'.'+u.pathname);
     return u.origin===origin&&f.startsWith(stage+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()
      ?r.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'}):r.abort();
    });
    await page.goto(origin+'/index.html'+(baseline?'?towerArt=baseline':''));
    await page.locator('#mode-endless-button').tap();
    await page.locator('#meta-command-bar').waitFor({state:'visible'});
    await page.evaluate(()=>{
     isPaused=true;
     game.settings.showRange=false;
     game.activeSkin='pass_relay_ceramic';
     const blocked=activeOwnedTowerSkin();
     if(blocked!=='default_cyber')throw Error('an unowned paid skin must remain locked');
     game.activeSkin='default_cyber';
     tower.angle=-.43;tower.recoil=1.8;game.upgrades.multishot=0;
     clearBattleNotices();rings=[];particles=[];enemies=[];
     const random=Math.random;
     Math.random=()=>.2;
     try {
      for(const [dx,dy] of [[74,-46],[-93,-34],[103,25]]){
       spawnEnemy();
       const unit=enemies.at(-1);unit.x=tower.x+dx;unit.y=tower.y+dy;
      }
     }finally{Math.random=random;}
     updateHUD();renderGame();
    });
    const expected=baseline?'default-field-hull':'field-sentinel-head';
    await page.waitForFunction(asset=>{
     renderGame();
     return qaTowerPaint.some(row=>row[0]===asset);
    },expected,{timeout:8000});
    // Dismiss the normal first-entry supply card as the player can: swipe right.
    const radio=page.locator('#meta-radio');
    if(await radio.isVisible()){
     await radio.dispatchEvent('pointerdown',{clientX:0});
     await radio.dispatchEvent('pointerup',{clientX:80});
    }
    const prefix=path.join(out,engine+'-'+width);
    await page.screenshot({path:prefix+(baseline?'-before':'-after')+'.png'});
    if(!baseline){
     const actual=await page.evaluate(()=>{
      game.upgrades.multishot=2;
      qaTowerPaint.length=0;renderGame();
      return [qaTowerPaint.map(x=>x[0]),getEffectiveMultishot()];
     });
     assert.ok(actual[0].includes('field-sentinel-hull'));
     assert.ok(actual[0].includes('field-sentinel-head'));
     assert.equal(actual[0].filter(x=>x==='field-sentinel-barrel').length,actual[1],'all upgraded barrels use the original painted part');
     assert.equal(await page.evaluate(()=>EndlessOperations.transactMeta('qa:tower-art','disposable premium ownership fixture',d=>{
      d.passSkins.push('pass_relay_ceramic');return {ok:true};
     }).ok),true);
     assert.equal(await page.evaluate(()=>{game.activeSkin='pass_relay_ceramic';return activeOwnedTowerSkin();}),'pass_relay_ceramic');
     await page.waitForFunction(()=>{
      renderGame();
      return qaTowerPaint.some(row=>row[0]==='ceramic-breaker-head')&&qaTowerPaint.some(row=>row[0]==='ceramic-breaker-barrel');
     },null,{timeout:8000});
     await page.screenshot({path:prefix+'-ceramic.png'});
    }
    assert.deepEqual(errors,[]);
    console.log(engine,width,baseline?'before':'after', 'PASS');
   }finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
