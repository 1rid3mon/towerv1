'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const [stagedArg,evidence,baselineArg]=process.argv.slice(2);
const staged=path.resolve(stagedArg),baseline=baselineArg&&path.resolve(baselineArg);
const host='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const viewports=[[568,320],[390,780],[1180,820]];
async function chooseFilter(panel,key){
 const compact=panel.locator('[data-archive-compact-filter]');
 if(await compact.isVisible())await compact.selectOption(key);
 else await panel.locator('[data-archive-filter='+key+']').tap();
}
async function fixture(browser,root,width,height){
 const context=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR'});
 const page=await context.newPage(),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
  if(u.origin!==host){external.push(u.origin);return r.abort();}
  return f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()
   ?r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'}):r.abort();
 });
 await page.goto(host+'/index.html');await page.locator('#mode-main-menu button[onclick*=endless]').tap();
 await page.evaluate(()=>{
  if(!isPaused)togglePause();
  const result=EndlessOperations.transactMeta('qa:gear-readout','isolated layout fixture',d=>{
   d.archive.equipment.weapon_0={level:1,copies:15,seen:true,stock:{1:16}};
   d.archive.equipment.weapon_53={level:1,copies:0,seen:true,stock:{1:1}};
   d.archive.equipment.weapon_59={level:20,copies:3,seen:true,stock:{1:3,20:1}};
   return {ok:true};
  });
  if(!result.ok)throw new Error(result.message);
  MetaRuntime.action('equip',{type:'equipment',id:'weapon_0'});
 });
 if(width>height)await page.locator('#meta-command-rail [data-view=archive]').tap();
 else{
  await page.locator('#mobilePanelToggleBtn').tap();
  await page.locator('#tab-btn-items').tap();
  await page.locator('#inventory-open-archive').tap();
 }
 const panel=page.locator('#meta-center[open]');
 await chooseFilter(panel,'owned');
 await panel.locator('[data-item-id=weapon_53]').tap();
 await page.evaluate(()=>document.fonts.ready);
 return {context,page,panel,errors,external};
}
(async()=>{
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  if(evidence)fs.mkdirSync(evidence,{recursive:true});
  if(baseline&&evidence&&engine==='chromium'){
   const f=await fixture(browser,baseline,1180,820);
   try{await f.page.screenshot({path:path.join(evidence,'Lost-Signal-Arsiv-Once.png'),animations:'disabled'});}finally{await f.context.close();}
  }
  for(const [width,height] of viewports){
   const f=await fixture(browser,staged,width,height);
   const {page,panel}=f,detail=panel.locator('[data-foundry-detail]');
   try{
    assert.equal(await detail.locator('h3').textContent(),'Kutup Aynası');
    const beforeState=await page.evaluate(()=>MetaRuntime.getState().archive.equippedWeapon);
    assert.equal(beforeState,'weapon_0','preview must not equip or mutate');
    assert.match(await detail.locator('[data-gear-metric=range]').innerText(),/Menzil[\s\S]*→/);
    const d=await detail.evaluate(e=>{
      const img=e.querySelector('.meta-archive-treatment img,.meta-archive-treatment svg');
      const a=e.querySelector('.meta-detail-actions button');
      const r=a.getBoundingClientRect(),b=e.closest('.meta-body').getBoundingClientRect(),box=e.getBoundingClientRect();
      return {art:img.getBoundingClientRect().width, action:{w:r.width,h:r.height,bottom:r.bottom}, viewportBottom:b.bottom,
       fit:e.scrollWidth<=e.clientWidth+1&&box.left>=0&&box.right<=innerWidth+1};
    });
    assert.ok(d.art>=58&&d.fit,JSON.stringify(d));
    assert.ok(d.action.w>=44&&d.action.h>=44&&d.action.bottom<=d.viewportBottom+1,JSON.stringify(d));
    assert.equal(await detail.locator('details').getAttribute('open'),null,'stats secondary by default');
    assert.match(await detail.locator('.meta-gear-fusion').innerText(),/1 kopya daha gerek/);

    if(evidence&&engine==='chromium'&&width===1180)await page.screenshot({path:path.join(evidence,'Lost-Signal-Arsiv-Sonra.png'),animations:'disabled'});
    if(evidence&&engine==='chromium'&&width===390)await page.screenshot({path:path.join(evidence,'Lost-Signal-Arsiv-Telefon.png'),animations:'disabled'});
    await detail.locator('summary').tap();
    assert.match(await detail.locator('details[open]').innerText(),/Sahipken/);
    await detail.locator('summary').tap();
    await detail.getByRole('button',{name:'Tak',exact:true}).tap();
    assert.equal(await page.evaluate(()=>MetaRuntime.getState().archive.equippedWeapon),'weapon_53');
    assert.match(await detail.locator('.meta-gear-decision').innerText(),/Şu an takılı.*Çıkarınca/);
    if(evidence&&engine==='chromium'&&width===390){
     await page.locator('#meta-toast').waitFor({state:'hidden'});
     await page.screenshot({path:path.join(evidence,'Lost-Signal-Arsiv-Cikarma.png'),animations:'disabled'});
    }
    const rangeRemoval=await page.evaluate(()=>{
     const forecast=MetaRuntime.compareWeapon(null);
     return forecast.attachmentStats.find(x=>x.stat==='range').after;
    });
    assert.match(await detail.locator('[data-gear-metric=range]').innerText(),/Menzil[\s\S]*→/);
    const toggle=detail.locator('[data-archive-equip]');
    assert.equal(await toggle.evaluate(e=>e===document.activeElement),true);
    await toggle.tap();
    assert.equal(await page.evaluate(()=>MetaRuntime.getState().archive.equippedWeapon),null);
    assert.equal(await page.evaluate(()=>getTowerRange()),rangeRemoval);
    await toggle.tap();
    assert.equal(await page.evaluate(()=>MetaRuntime.getState().archive.equippedWeapon),'weapon_53');
    if(width<height)await panel.locator('.meta-archive-back').tap();
    await panel.locator('[data-item-id=weapon_0]').tap();
    const fuse=detail.getByRole('button',{name:'Birleştir',exact:true});
    assert.match(await detail.locator('.meta-gear-fusion').innerText(),/Yükseltmeye hazır/);
    const balance=await page.evaluate(()=>MetaRuntime.getState().currencies);
    await fuse.tap();
    const confirm=page.locator('#meta-overlay[open] [data-equipment-fuse-confirm]');
    assert.equal(await page.evaluate(()=>MetaRuntime.getState().archive.equipment.weapon_0.level),1,'opening confirmation does not fuse');
    await confirm.tap();
    await page.locator('#meta-overlay[open] [data-equipment-fuse-done]').click();
    await page.waitForFunction(()=>!document.querySelector('#meta-overlay').open&&history.state?.metaUI==='main');
    assert.deepEqual(await page.evaluate(()=>MetaRuntime.getState().currencies),balance);
    assert.equal(await page.evaluate(()=>MetaRuntime.getState().archive.equipment.weapon_0.level),2);
    await detail.locator('[data-equipment-fuse-level]').selectOption('1');
    assert.match(await detail.locator('.meta-gear-fusion').innerText(),/6[\s]*\/[\s]*10/);
    assert.match(await detail.locator('.meta-gear-fusion').innerText(),/4 kopya daha gerek/);
    if(width<height)await panel.locator('.meta-archive-back').tap();
    await chooseFilter(panel,'all');
    await panel.locator('[data-item-id=weapon_1]').tap();
    assert.match(await detail.locator('.meta-gear-preview').innerText(),/1\. seviye önizleme/);
    assert.equal(await detail.getByRole('button',{name:'Tak',exact:true}).count(),0);
    assert.equal(await page.evaluate(()=>MetaRuntime.getState().archive.equippedWeapon),'weapon_53');
    if(width<height)await panel.locator('.meta-archive-back').tap();
    await chooseFilter(panel,'owned');
    await panel.locator('[data-item-id=weapon_59]').tap();
    await detail.locator('[data-equipment-fuse-level]').selectOption('20');
    assert.match(await detail.locator('.meta-gear-fusion').innerText(),/Maks\. seviye/);
    assert.equal(await detail.locator('.meta-gear-fusion progress').count(),0);
    assert.equal(await detail.getByRole('button',{name:'Birleştir',exact:true}).isDisabled(),true);
    assert.deepEqual(f.errors,[]);assert.deepEqual(f.external,[]);
    console.log('PASS comparison/locked/equip/fusion/layout',engine,width,height,JSON.stringify(d));
   }finally{await f.context.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
