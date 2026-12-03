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
   assert.deepEqual(await page.evaluate(()=>[hasTowerSkin('pass_relay_copper'),hasTowerSkin('pass_horizon_signal')]),[false,false]);
   await verifySeasonPass(page);
   await page.evaluate(()=>enterGameMode('endless'));
   const result=await page.evaluate(()=>{
    const ids=['pass_relay_copper','pass_horizon_signal'];
    return ids.map(id=>{
     const before=getTowerDamage(12);
     selectTowerSkin(id);
     const active=activeOwnedTowerSkin();
     return [id,active,boxTowerSkinIds().includes(id),before===getTowerDamage(12)];
    });
   });
   assert.deepEqual(result,[['pass_relay_copper','pass_relay_copper',false,true],['pass_horizon_signal','pass_horizon_signal',false,true]]);
   await page.reload();
   await page.waitForFunction(()=>window.MetaRuntime&&window.MetaRuntime.ownedPassSkins().length===2);
   await page.evaluate(()=>enterGameMode('endless'));
   assert.equal(await page.evaluate(()=>activeOwnedTowerSkin()),'pass_horizon_signal','chosen skin survives reload');
   console.log('PASS 30 free / 100 Premium / no purchase / claim once / equip / reload',web?'WebKit':'Chromium',width,height);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
