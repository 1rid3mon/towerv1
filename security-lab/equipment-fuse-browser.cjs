'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const [stageArg,out]=process.argv.slice(2),root=path.resolve(stageArg),engine=process.env.BROWSER_ENGINE||'chromium';
const origin='https://appassets.androidplatform.net',type={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const b=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 if(out)fs.mkdirSync(out,{recursive:true});
 try{for(const [width,height] of [[568,320],[390,780],[844,390],[1180,820]]){
  const reduce=width!==844;
  const page=await b.newPage({viewport:{width,height},hasTouch:true,locale:'tr-TR',reducedMotion:reduce?'reduce':'no-preference',timezoneId:'Europe/Istanbul'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.addInitScript(()=>localStorage.setItem('towerDefenseLanguage','tr'));
   await page.route('**/*',route=>{
    const u=new URL(route.request().url()),f=path.resolve(root,'.'+u.pathname);
    return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()
     ?route.fulfill({path:f,contentType:type[path.extname(f)]||'application/octet-stream'})
     :route.abort();
   });
   await page.goto(origin+'/index.html');
   const legacyRaw=await page.evaluate(()=>{
    MetaRuntime.prepare();
    const ok=EndlessOperations.transactMeta('qa:fuse-browser','disposable old and new inventory',m=>{
     m.archive.equipment.weapon_0={level:1,copies:12,seen:true,stock:{1:13}};
     m.archive.equipment.weapon_15={level:1,copies:1,seen:true,stock:{1:2}};
     m.archive.equipment.weapon_2={level:2,copies:8,seen:true,stock:{1:6,2:3}};
     m.archive.equipment.weapon_59={level:20,copies:0,seen:true,stock:{20:1}};
     m.archive.equippedWeapon='weapon_0';return {ok:true};
    });
    if(!ok.ok)throw Error(ok.message);
    const key='towerEndlessOperationsV1:guest';
    const envelope=JSON.parse(localStorage.getItem(key));
    delete envelope.meta.archive.stockVersion;
    // The signed v0 form predates the stock field. Keep the mixed-level
    // fixture separately in a later transaction; it cannot exist in v0.
    for(const gear of Object.values(envelope.meta.archive.equipment))delete gear.stock;
    envelope._sig=window._generateSaveSignature(envelope);
    const raw=JSON.stringify(envelope);
    return raw;
   });
   await page.addInitScript(raw=>{
    if(sessionStorage.getItem('qa-migration-injected'))return;
    sessionStorage.setItem('qa-migration-injected','1');
    localStorage.setItem('towerEndlessOperationsV1:guest',raw);
   },legacyRaw);
   await page.reload();
   const migrated=await page.evaluate(()=>{
    const key='towerEndlessOperationsV1:guest';MetaRuntime.prepare();
    const saved=JSON.parse(localStorage.getItem(key));
    return {backup:localStorage.getItem(key+':before-equipment-stock-v1'),v:saved.meta.archive.stockVersion,stock:saved.meta.archive.equipment.weapon_0.stock};
   });
   assert.deepEqual(migrated,{backup:legacyRaw,v:1,stock:{1:13}},'signed legacy document is backed up before its real load rewrite');
   await page.evaluate(()=>{
    const seeded=EndlessOperations.transactMeta('qa:mixed-fixture','disposable mixed level stock',m=>{
     m.archive.equipment.weapon_2={level:2,copies:8,seen:true,stock:{1:6,2:3}};
     return {ok:true};
    });
    if(!seeded.ok)throw Error(seeded.message);
   });
   const panel=page.locator('#meta-center[open]'),detail=panel.locator('[data-foundry-detail]'),overlay=page.locator('#meta-overlay[open]');
   const choose=async id=>{
    const back=detail.locator('.meta-archive-back');
    if(await back.isVisible())await back.tap();
    await panel.locator('[data-item-id='+id+']').tap();
   };
   const closeOverlay=()=>page.waitForFunction(()=>!document.querySelector('#meta-overlay')?.open&&history.state?.metaUI==='main');
   const state=()=>page.evaluate(()=>{const m=MetaRuntime.getState();return {funds:m.currencies,stock:m.archive.equipment,fusions:m.progress.fusions,equipped:m.archive.equippedWeapon};});
   await page.locator('#mode-menu-archive').tap();
   const filter=panel.locator('[data-archive-compact-filter]');
   if(await filter.isVisible())await filter.selectOption('owned');else await panel.locator('[data-archive-filter=owned]').tap();
   await choose('weapon_0');
   const view=await state();
   assert.deepEqual(view.stock.weapon_0.stock,{1:13});
   assert.deepEqual(view.stock.weapon_15.stock,{1:2});
   assert.equal(view.equipped,'weapon_0');
   const fuse=detail.locator('[data-equipment-fuse]');
   assert.equal(await fuse.isEnabled(),true);
   assert.equal(await panel.getByRole('button',{name:'Hepsini birleştir',exact:true}).count(),0);
   await fuse.tap();
   assert.match(await overlay.innerText(),/10/);
   assert.match(await overlay.innerText(),/1 → 2/);
   assert.deepEqual(await state(),view,'opening prompt does not commit or spend');
   assert.ok(await overlay.evaluate(e=>{
    const content=e.querySelector('.meta-overlay-content'),r=e.getBoundingClientRect();
    return e.scrollWidth<=e.clientWidth+1&&r.bottom<=innerHeight+1&&r.height<=365&&content.scrollHeight<=content.clientHeight+1;
   }),'compact dialog fits the facts and controls without hiding stats');
   if(out&&engine==='chromium')await page.screenshot({path:path.join(out,'fuse-confirm-'+width+'.png'),animations:'disabled'});
   await overlay.getByRole('button',{name:'Vazgeç',exact:true}).tap();await closeOverlay();
   assert.deepEqual(await state(),view,'cancelling does not mutate');
   await fuse.tap();
   await overlay.locator('[data-equipment-fuse-confirm]').evaluate(e=>{e.click();e.click();});
   assert.ok(await overlay.locator('[data-equipment-fuse-result]').isVisible());
   const motionResult=overlay.locator('[data-equipment-fuse-result]'),beforeSkip=await state();
   const skip=overlay.getByRole('button',{name:'Atla',exact:true});
   if(reduce)assert.equal(await skip.count(),0,'reduced motion never needs a skip');
   else{
    assert.equal(await motionResult.locator('.fuse-upgraded').evaluate(x=>getComputedStyle(x).animationDuration),'0.52s');
    await skip.tap();
    assert.ok(await motionResult.evaluate(x=>x.classList.contains('is-skipped')));
    assert.deepEqual(await state(),beforeSkip,'animation skip never touches the committed stock');
   }
   await overlay.locator('[data-equipment-fuse-done]').click();await closeOverlay();
   const first=await state();
   assert.deepEqual(first.stock.weapon_0.stock,{1:3,2:1});
   assert.equal(first.stock.weapon_0.level,2);
   assert.equal(first.equipped,'weapon_0');
   assert.equal(first.fusions,view.fusions+1);
   assert.deepEqual(first.funds,view.funds);
   await choose('weapon_2');
   assert.equal(await fuse.isDisabled(),true,'six level-one copies cannot borrow three from next level or another item');
   await detail.locator('[data-equipment-fuse-level]').selectOption('1');
   assert.equal(await fuse.isDisabled(),true);
   await choose('weapon_59');
   assert.equal(await fuse.isDisabled(),true,'max level is protected');
   await choose('weapon_15');
   const mismatched=await page.evaluate(()=>{
    const q=MetaRuntime.equipmentFuseQuotes('weapon_15')[0];
    return MetaRuntime.action('fuseEquipment',{id:'weapon_0',level:1,quote:q}).ok;
   });
   assert.equal(mismatched,false,'quote is not transferable to a different item');
   await fuse.tap();
   await overlay.locator('[data-equipment-fuse-confirm]').tap();
   const result=overlay.locator('[data-equipment-fuse-result]');
   await result.waitFor();assert.match(await result.innerText(),/1 → 2/);
   if(out&&engine==='chromium')await page.screenshot({path:path.join(out,'fuse-result-'+width+'.png'),animations:'disabled'});
   await overlay.locator('[data-equipment-fuse-done]').click();await closeOverlay();
   const second=await state();
   assert.deepEqual(second.stock.weapon_15.stock,{2:1});assert.equal(second.fusions,first.fusions+1);
   assert.equal(second.equipped,'weapon_0');
   await page.reload();
   const reopened=await state();
   assert.deepEqual(reopened.stock,second.stock,'actual close/reload keeps stacks and untouched copies');
   assert.equal(reopened.equipped,second.equipped);
   assert.equal(reopened.fusions,second.fusions);
   assert.deepEqual(errors,[]);
   console.log('PASS',engine,width,height,'old save, exact Common/Legendary, cancel, duplicate click, equip, reload');
  }finally{await page.close();}
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
