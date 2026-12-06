/* Navigation and no-checkout contract on staged offline game files. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),output=process.argv[3],origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const wk=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (wk?webkit:chromium).launch({headless:true,executablePath:wk?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[568,320],[390,780],[1180,820]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,locale:'tr-TR',reducedMotion:'reduce'});
   const external=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname);
    if(u.origin!==origin){external.push(u.href);return r.abort();}
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    return r.fulfill({path:file,contentType:types[path.extname(file)]||'application/octet-stream'});
   });
   await page.goto(origin+'/index.html');
   // Prepare only the normal offline guest wallet before taking the snapshot.
   await page.waitForFunction(()=>Boolean(window.MetaRuntime&&window.MetaUI));
   await page.evaluate(()=>MetaRuntime.prepare());
   const before=await page.evaluate(()=>MetaRuntime.getState().currencies);
   await page.locator('#mode-menu-more summary').tap();
   await page.locator('#mode-menu-shop').tap();
   const modal=page.locator('#meta-center[open]');
   assert.equal(await modal.locator('h2').textContent(),'Mağaza');
   assert.match(await modal.locator('.meta-shop-intro').innerText(),/Gerçek para ile satış açık değil/);
   assert.equal(await modal.locator('[data-shop-state=in-game]').count(),1);
   assert.equal(await modal.locator('[data-shop-state=unavailable]').count(),3);
   assert.equal(await modal.locator('[data-shop-offer=crystals] button').count(),0);
   assert.equal(await modal.locator('form,a[href^=http],input').count(),0);
   for(const tile of await modal.locator('[data-shop-offer]').all()){
    const b=await tile.boundingBox();assert.ok(b&&b.x>=-1&&b.x+b.width<=width+1,JSON.stringify({width,b}));
    await tile.locator('img').evaluate(async s=>{await s.decode();if(!(s.naturalWidth>0))throw Error('missing shop art');});
   }
   const widths=await modal.locator('.meta-shop').evaluate(el=>[el.clientWidth,el.scrollWidth]);assert.ok(widths[1]<=widths[0]+1,JSON.stringify(widths));
   if(output){fs.mkdirSync(output,{recursive:true});await page.screenshot({path:path.join(output,(wk?'webkit':'chromium')+'-'+width+'.png')});}
   for(const route of ['season','archive']){
    const button=modal.locator('[data-shop-route="'+route+'"]').first();
    assert.ok((await button.boundingBox()).height>=44);
    await button.tap();
    await modal.locator(route==='season'?'.meta-season-summary':'[data-item-id^=weapon_]').first().waitFor();
    await modal.locator('.meta-close').tap();
    await page.locator('#mode-menu-shop').tap();
   }
   const outfits=modal.locator('[data-shop-route=sets]');
   await outfits.tap();
   const preview=page.locator('#meta-overlay[open] .meta-pass-preview-facts');
   await preview.waitFor();
   assert.match(await preview.innerText(),/Kademe 30/);
   assert.deepEqual(await page.evaluate(()=>MetaRuntime.getState().currencies),before,'browse and preview never spend');
   assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
   console.log('PASS shop',wk?'WebKit':'Chromium',width,height,'painted cards, routes, no sales or debit');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
