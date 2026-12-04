const {chromium,webkit}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.'),origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
(async()=>{
 const web=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (web?webkit:chromium).launch({headless:true,executablePath:web?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[568,320],[844,390],[390,780]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname);
    return url.origin===origin&&file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()
     ?r.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'}):r.abort();
   });
   await page.goto(origin+'/index.html');
   await page.locator('#mode-main-menu button[onclick="enterGameMode(\'endless\')"]').tap();
   const point=await page.evaluate(()=>{
    clearBattleNotices();
    showToast('Önceki mesaj');
    const wasVisible=!document.getElementById('toast-msg').classList.contains('opacity-0');
    showBattleMoment('clear',{wave:1,nextWave:2,gold:6});
    showToast('Yeni savaş bildirimi');
    cargoDrones=[];spawnCargoDrone();
    const d=cargoDrones[0];
    d.x=canvas.width*.65;d.y=canvas.height*.5;d.vx=0;d.vy=0;d.rewardType='crystal';
    announceCargo(d);
    const r=canvas.getBoundingClientRect();
    return {x:r.x+r.width*.65,y:r.y+r.height*.5,crystals:game.crystals,wasVisible};
   });
   assert.equal(point.wasVisible,true);
   const card=page.locator('#battle-moment.is-visible');
   await card.waitFor();
   assert.match(await card.innerText(),/DALGA 01 TEMİZLENDİ/);
   assert.equal(await page.locator('#toast-msg').evaluate(el=>el.getAttribute('data-parked')!==null&&getComputedStyle(el).visibility==='hidden'),true);
   assert.match(await page.locator('#cargo-live').textContent(),/Kristal · Kargoyu al/);
   await page.touchscreen.tap(point.x,point.y);
   assert.equal(await page.evaluate(()=>cargoDrones[0]?.qteActive),true);
   assert.match(await page.locator('#cargo-live').textContent(),/Bonus için tekrar dokun.*Normal ödül ayrıldı/);
   await page.touchscreen.tap(point.x,point.y);
   assert.equal(await page.evaluate(()=>cargoDrones.length),0,'actual second touch claims the delivery');
   assert.ok(await page.evaluate(n=>game.crystals>=n+6,point.crystals),'reflex reward remains credited');
   assert.equal(await page.locator('#cargo-live').textContent(),'');
   assert.equal(await card.count(),1,'cargo reward does not interrupt the wave card');
   await page.waitForFunction(()=>!document.getElementById('battle-moment').classList.contains('is-visible')&&!document.getElementById('toast-msg').classList.contains('opacity-0'));
   assert.match(await page.locator('#toast-text').textContent(),/Kristal Kazandın/);
   await page.evaluate(()=>{
    showBattleMoment('clear',{wave:1,nextWave:2});
    showToast('Bu mesaj ana menüye sızmamalı');
    returnToMainMenu();
   });
   assert.equal(await page.locator('#battle-moment.is-visible').count(),0);
   assert.equal(await page.locator('#toast-msg.opacity-0').count(),1);
   assert.deepEqual(errors,[]);
   console.log('PASS wave priority / two actual touches / delayed payout / clear on exit',web?'WebKit':'Chromium',width,height);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
