'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),evidence=process.argv[3],origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const wk=process.env.BROWSER_ENGINE==='webkit';
 if(evidence)fs.mkdirSync(evidence,{recursive:true});
 const browser=await (wk?webkit:chromium).launch({headless:true,executablePath:wk?undefined:process.env.CHROMIUM_PATH});
 try{for(const [width,height] of [[568,320],[390,780],[1180,820]]){
  const page=await browser.newPage({viewport:{width,height},locale:'tr-TR',hasTouch:true,reducedMotion:'reduce'});
  try{
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{
    const url=new URL(route.request().url()),p=path.resolve(root,'.'+url.pathname);
    return url.origin===origin&&p.startsWith(root+path.sep)&&fs.existsSync(p)&&fs.statSync(p).isFile()?route.fulfill({path:p,contentType:mime[path.extname(p)]||'application/octet-stream'}):route.abort();
   });
   await page.goto(origin+'/index.html');
   await page.locator('#mode-main-menu button[onclick*=endless]').tap();
   const fog=page.locator('#field-fog'),scout=page.locator('#field-scout-visitor');
   assert.equal(await fog.isVisible(),false);
   assert.equal(await scout.isVisible(),false);
   const renderWave=wave=>page.evaluate(wave=>{
    game.wave=wave;game.highestWave=Math.max(game.highestWave,wave);window._syncShadow();
    spawnTimer=999;enemies=[];updateHUD();renderGame();
   },wave);
   const wallet=()=>page.evaluate(()=>({coins:game.gold,currencies:MetaRuntime.getState().currencies,companions:JSON.stringify(game.companions)}));
   await renderWave(6);
   await scout.waitFor({timeout:5000});await fog.waitFor({timeout:5000});
   assert.match(await fog.getAttribute('aria-label'),/Kum Feneri.*7\. dalgada sis/);
   const start=await scout.boundingBox();assert.ok(start.width>=44&&start.height>=44);
   if(height>width)assert.ok(await fog.evaluate(el=>{
    const r=el.getBoundingClientRect(),boss=document.querySelector('#portrait-boss-card')?.getBoundingClientRect();
    return !boss?.width||r.right<=boss.left||r.left>=boss.right||r.bottom<=boss.top||r.top>=boss.bottom;
   }),'warning does not cover the portrait boss card');
   const before=await wallet();
   const touchPoint={x:start.x+24,y:start.y+24};
   if(!wk){
    const client=await page.context().newCDPSession(page);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touchPoint]});
    await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:touchPoint.x+49,y:touchPoint.y+12}]});
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await client.detach();
   }else{
    await page.mouse.move(touchPoint.x,touchPoint.y);await page.mouse.down();
    await page.mouse.move(touchPoint.x+49,touchPoint.y+12,{steps:4});await page.mouse.up();
   }
   const moved=await scout.boundingBox();
   assert.ok(moved.x>start.x+35,'the robot moved with the pointer');
   assert.equal(await page.locator('#meta-center[open]').count(),0,'drag does not open the panel');
   await scout.focus();await page.keyboard.press('ArrowLeft');
   assert.ok((await scout.boundingBox()).x<moved.x-15,'keyboard can reposition the robot');
   if(evidence)await page.screenshot({path:path.join(evidence,'Kum-Feneri-'+width+'.png')});
   await scout.tap();
   const panel=page.locator('#meta-center[open]');
   await panel.getByText('Sırada sinyal sisi',{exact:true}).waitFor();
   assert.equal(await scout.isVisible(),false,'no floating robot above the scan panel');
   assert.deepEqual(await wallet(),before,'scan and positioning do not affect combat, currency or ally slots');
   await panel.locator('.meta-close').tap();await panel.waitFor({state:'hidden'});
   await page.evaluate(()=>{game.stats.playTimeSeconds+=10;window._syncShadow();renderGame();});
   await scout.waitFor({state:'hidden'});
   assert.equal(await fog.isVisible(),true,'advice remains available after departure');
   await renderWave(7);await scout.waitFor({timeout:5000});
   await renderWave(8);assert.equal(await scout.isVisible(),false);
   await renderWave(10);assert.equal(await scout.isVisible(),false);
   await renderWave(11);await scout.waitFor({timeout:5000});
   await renderWave(12);assert.equal(await scout.isVisible(),false);
   assert.deepEqual(errors,[]);
   console.log('PASS',wk?'WebKit':'Chromium',width,height,'temporary, movable Sand Lantern, clear forecast, no reward');
  }finally{await page.close();}
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
