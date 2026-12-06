'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),origin='https://appassets.androidplatform.net';
const preview=process.env.ARCHIVE_PREVIEW;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const isWebKit=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (isWebKit?webkit:chromium).launch({headless:true,executablePath:isWebKit?undefined:process.env.CHROMIUM_PATH});
 try{for(const [width,height,portrait] of [[360,760,true],[390,780,true],[844,390,false],[1180,820,false]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR'});
  try{
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>{
    const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
    return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'}):r.abort();
   });
   await p.goto(origin+'/index.html');
   const start=p.locator('#mode-main-menu button[onclick*=endless]');
   await start.waitFor();
   if(preview){fs.mkdirSync(preview,{recursive:true});await p.screenshot({path:path.join(preview,'menu-'+width+'.png')});}
   await start.tap();
   const wave=p.locator(portrait?'#ui-wave-progress-text':'#signal-wave-meter');
   await wave.waitFor();
   assert.ok(await wave.evaluate(e=>e.getBoundingClientRect().width>=10));
   if(preview)await p.screenshot({path:path.join(preview,'battle-'+width+'.png')});
   const result=await p.evaluate(()=>{
    MetaRuntime.prepare();
    const out=EndlessOperations.transactMeta('qa:pane','disposable Archive fixture',m=>{
     m.archive.equipment.weapon_50={level:2,copies:1,seen:true,stock:{1:1,2:1}};
     m.archive.equippedWeapon='weapon_50';return {ok:true};
    });
    MetaUI.open('archive');return out.ok;
   });
   assert.equal(result,true);
   const panel=p.locator('#meta-center[open]'),body=panel.locator('.meta-body'),detail=panel.locator('[data-foundry-detail]');
   const card=id=>panel.locator('.meta-item[data-item-id="weapon_'+id+'"]');
   const count=await body.evaluate(el=>{
    const frame=el.getBoundingClientRect();
    return [...el.querySelectorAll('.meta-item')].filter(e=>{const r=e.getBoundingClientRect();return r.height&&r.top>=frame.top&&r.bottom<=frame.bottom;}).length;
   });
   if(preview)await p.screenshot({path:path.join(preview,'catalog-'+width+'.png')});
   if(portrait)assert.ok(count>=6,'at least six complete cards in mobile list, got '+count);
   if(width===844)assert.ok(count>=2,'two complete compact landscape cards, got '+count);
   assert.match(await panel.locator('.meta-gear-count').textContent(),/1 \/ 60 sende/);
   assert.equal(await panel.getByRole('button',{name:'Hepsini birleştir',exact:true}).count(),0,'equipment cannot bulk fuse');
   const nav=panel.locator('.meta-nav [data-route="equipment"]');
   assert.equal(await nav.getAttribute('aria-pressed'),'true');
   assert.match(await card(0).locator('.meta-item-role').textContent(),/\+%4,5 Hasar/);
   assert.equal(await panel.locator('.meta-item .meta-tier-tag').count(),60);
   assert.match(await card(0).locator('.meta-tier-tag').textContent(),/1\/8Statik/);
   const tier=panel.locator('[data-archive-tier]');
   await tier.selectOption('7');
   const tierIds=await p.evaluate(()=>MetaConfig.equipment.filter(x=>x.rarity===7).map(x=>x.id));
   assert.deepEqual(await panel.locator('.meta-item').evaluateAll(els=>els.map(e=>e.dataset.itemId)),tierIds);
   const compact=panel.locator('[data-archive-compact-filter]');
   if(await compact.isVisible())await compact.selectOption('owned');
   else await panel.locator('[data-archive-filter="owned"]').tap();
   assert.match(await panel.locator('.meta-gear-empty').textContent(),/Bu filtreye uyan eşya yok/);
   await panel.getByRole('button',{name:'Tüm eşyalara bak',exact:true}).tap();
   assert.equal(await tier.inputValue(),'all');
   assert.equal(await panel.locator('.meta-item').count(),60);

   assert.equal(await detail.isVisible(),!portrait);
   const look=card(50);
   await look.scrollIntoViewIfNeeded();
   const scroll=await body.evaluate(e=>e.scrollTop);
   assert.match(await look.getAttribute('aria-label'),/TAKILI.*1 Kopya/i);
   assert.match(await look.locator('.meta-item-record').innerText(),/Sv.*2|Seviye 2/i);
   assert.equal(await look.locator('.meta-item-fuse-ready').count(),0);
   await look.tap();
   assert.equal(await detail.isVisible(),true);
   const heading=detail.locator('h3');
   assert.match(await heading.textContent(),/Kurşun Göz/);
   assert.match(await detail.locator('.meta-tier-tag').textContent(),/5\/8Çekirdek/);
   assert.match(await detail.locator('.meta-tier-odds').textContent(),/toplam şansı: %5/);
   assert.equal(await detail.locator('img[data-station-art=weapon_50]').evaluate(async img=>{await img.decode();return img.naturalWidth;}),192);
   if(preview)await p.screenshot({path:path.join(preview,'equipment-'+width+'.png')});
   if(portrait){
    assert.equal(await look.isVisible(),false);
    assert.equal(await heading.evaluate(e=>document.activeElement===e),true);
    const back=panel.locator('.meta-archive-back');
    assert.ok((await back.boundingBox()).height>=44);
    await back.tap();
    assert.equal(await detail.isVisible(),false);
    assert.equal(await look.evaluate(e=>document.activeElement===e),true);
    assert.ok(Math.abs(await body.evaluate(e=>e.scrollTop)-scroll)<=3,'restore list position');
   }
   assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   assert.deepEqual(await p.evaluate(()=>[MetaRuntime.getState().archive.equippedWeapon,MetaRuntime.getState().archive.equipment.weapon_50.copies]),['weapon_50',1]);
   const resultAfter=await p.evaluate(()=>{
    const item=MetaConfig.equipment.find(i=>i.id==='weapon_50'),need=EquipmentStock.threshold(item.rarity);
    const out=EndlessOperations.transactMeta('qa:pane-ready','disposable fusion preview',m=>{
     m.archive.equipment.weapon_50.stock={1:need,2:1};
     m.archive.equipment.weapon_50.copies=need;
     return {ok:true};
    });
    return [out.ok,need];
   });
   assert.equal(resultAfter[0],true);
   await panel.locator('.meta-close').tap();
   await p.evaluate(()=>MetaUI.open('archive'));
   await look.scrollIntoViewIfNeeded();
   assert.match(await look.getAttribute('aria-label'),new RegExp(resultAfter[1]+' Kopya.*Birleştirmeye hazır','i'));
   assert.equal(await look.locator('.meta-item-fuse-ready').innerText(),'Birleştirmeye hazır');
   assert.ok(await look.locator('.meta-item-fuse-ready').evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=12));
   assert.ok(await look.locator('.meta-item-copy-stock').evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=12));
   assert.equal(await panel.getByRole('button',{name:'Hepsini birleştir',exact:true}).count(),0,'equipment cannot bulk fuse');
   if(preview)await p.screenshot({path:path.join(preview,'stock-'+width+'.png')});
   assert.deepEqual(await p.evaluate(()=>[MetaRuntime.getState().archive.equippedWeapon,MetaRuntime.getState().archive.equipment.weapon_50.level,MetaRuntime.getState().archive.equipment.weapon_50.copies]),['weapon_50',2,resultAfter[1]]);
   if(width===390||width===844)for(const [lang,expected] of [['en','Ready to fuse'],['de','Bereit zum Verbinden'],['es','Listo para fusionar']]){
    await panel.locator('.meta-close').tap();
    await p.evaluate(lang=>{setGameLanguage(lang);MetaUI.open('archive');},lang);
    assert.equal(await look.locator('.meta-item-fuse-ready').textContent(),expected);
    assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',isWebKit?'WebKit':'Chromium',width+'x'+height,'catalog',count,'complete cards, actual battle HUD and no gear mutation');
  }finally{await ctx.close();}
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
