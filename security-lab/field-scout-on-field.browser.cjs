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
   await page.addInitScript(()=>{
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    window.scoutDraws=[];
    CanvasRenderingContext2D.prototype.drawImage=function(img,...dims){
     if(img instanceof HTMLImageElement&&img.src.endsWith('/kum-feneri.webp'))window.scoutDraws.push({dims,width:this.canvas.width,height:this.canvas.height});
     return draw.call(this,img,...dims);
    };
   });
   await page.route('**/*',route=>{
    const url=new URL(route.request().url()),p=path.resolve(root,'.'+url.pathname);
    return url.origin===origin&&p.startsWith(root+path.sep)&&fs.existsSync(p)&&fs.statSync(p).isFile()?route.fulfill({path:p,contentType:mime[path.extname(p)]||'application/octet-stream'}):route.abort();
   });
   await page.goto(origin+'/index.html');
   await page.locator('#mode-main-menu button[onclick*=endless]').tap();
   const fog=page.locator('#field-fog');
   assert.equal(await fog.isVisible(),false);
   assert.equal(await page.evaluate(()=>scoutDraws.length),0,'no permanent ornament');
   const renderWave=wave=>page.evaluate(wave=>{game.wave=wave;game.highestWave=Math.max(game.highestWave,wave);window._syncShadow();spawnTimer=999;enemies=[];updateHUD();renderGame();},wave);
   const wallet=()=>page.evaluate(()=>({coins:game.gold,currencies:MetaRuntime.getState().currencies,companions:JSON.stringify(game.companions)}));
   await renderWave(6);
   await page.waitForFunction(()=>scoutDraws.length>0);
   await fog.waitFor({timeout:5000});
   assert.match(await fog.getAttribute('aria-label'),/Kum Feneri.*7\. dalgada sis/);
   if(height>width)assert.ok(await fog.evaluate(el=>{
    const r=el.getBoundingClientRect(),boss=document.querySelector('#portrait-boss-card')?.getBoundingClientRect();
    return !boss?.width||r.right<=boss.left||r.left>=boss.right||r.bottom<=boss.top||r.top>=boss.bottom;
   }),'warning does not cover the portrait boss card');
   const rect=await page.evaluate(()=>scoutDraws.at(-1));
   assert.ok(rect.dims[0]>=0&&rect.dims[1]>=0&&rect.dims[0]+rect.dims[2]<=rect.width&&rect.dims[1]+rect.dims[3]<=rect.height);
   if(evidence)await page.screenshot({path:path.join(evidence,'Kum-Feneri-'+width+'.png')});
   const before=await wallet();
   await fog.tap();
   await page.locator('#meta-center[open]').getByText('Sırada sinyal sisi',{exact:true}).waitFor();
   const result=await page.evaluate(()=>{const n=scoutDraws.length;isPaused=true;renderGame();return scoutDraws.length-n;});
   assert.equal(result,0,'pause draws no scout');
   assert.deepEqual(await wallet(),before,'scanning does not affect combat, currency or companion slots');
   await page.locator('#meta-center .meta-close').tap();
   await renderWave(7);
   await fog.waitFor({timeout:5000});
   assert.match(await fog.getAttribute('aria-label'),/Kum Feneri.*Sinyal sisi/);
   await renderWave(8);
   assert.equal(await fog.isVisible(),false);
   const delta=await page.evaluate(()=>{const n=scoutDraws.length;renderGame();return scoutDraws.length-n;});
   assert.equal(delta,0);
   assert.deepEqual(errors,[]);
   console.log('PASS',wk?'WebKit':'Chromium',width,height,'visible field scout, actionable forecast and no reward');
  }finally{await page.close();}
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
