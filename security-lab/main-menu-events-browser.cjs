'use strict';
const {chromium,webkit}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.'),origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
(async()=>{
 const web=process.env.BROWSER_ENGINE==='webkit', engine=web?'WebKit':'Chromium';
 const browser=await (web?webkit:chromium).launch({headless:true,executablePath:web?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height,locale] of [[568,320,'tr'],[740,360,'tr'],[390,780,'tr'],[1180,820,'en']]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,timezoneId:'Europe/Istanbul',reducedMotion:'reduce'});
   page.setDefaultTimeout(7500);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname);
    return url.origin===origin&&file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()
     ?r.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'}):r.abort();
   });
   await page.addInitScript(lang=>localStorage.setItem('towerDefenseLanguage',lang),locale);
   await page.clock.setFixedTime(new Date('2026-12-04T14:00:00Z'));
   await page.goto(origin+'/index.html');
   const menu=page.locator('#mode-main-menu'),entry=menu.locator('#mode-menu-events');
   const endless=menu.locator('button[onclick="enterGameMode(\'endless\')"]');
   assert.equal(await entry.innerText(),locale==='tr'?'Etkinlikler':'Events');
   const shortcut=await entry.boundingBox(),play=await endless.boundingBox();
   assert.ok(shortcut.height>=44&&shortcut.y>play.y&&shortcut.x>=0&&shortcut.x+shortcut.width<=width,JSON.stringify({shortcut,play}));
   const evidence=process.env.EVENT_SCREENSHOTS;
   if(evidence&&width===740) await page.screenshot({path:path.join(evidence,'ana-menu.png')});
   await entry.tap();
   const dialog=page.locator('#meta-center[open]'), sheet=dialog.locator('.meta-event-sheet');
   const start=dialog.locator('.meta-footer button.meta-primary');
   await sheet.waitFor();
   const initial=await page.evaluate(()=>MetaRuntime.eventBriefing());
   assert.equal(await sheet.getAttribute('data-phase'),'open');
   const localized=await page.evaluate(e=>[
    GameLocale.translate(e.boss),GameLocale.translate((document.documentElement.lang==='tr'?'Kazanırsan: ':MetaStrings.eventReward+' · ')+e.reward)
   ],initial);
   assert.equal(await sheet.locator('h3').innerText(),localized[0]);
   assert.equal((await sheet.locator('.meta-boss-reward p').innerText()).trim(),localized[1]);
   assert.equal(await sheet.locator('time').getAttribute('datetime'),new Date(initial.endsAt).toISOString());
   assert.equal(initial.fight,null);
   const view=await dialog.evaluate(panel=>{
    const r=panel.getBoundingClientRect(), btn=panel.querySelector('.meta-footer .meta-primary').getBoundingClientRect();
    return {scroll:panel.scrollWidth-panel.clientWidth,btn:btn.top>=r.top&&btn.bottom<=r.bottom&&btn.height>=44};
   });
   assert.ok(view.btn&&view.scroll<=1,JSON.stringify(view));
   const scene=await sheet.locator('.meta-event-art').evaluate(async art=>{
    const source=getComputedStyle(art).backgroundImage.replace(/^url\(["']?|["']?\)$/g,'');
    const img=new Image();img.src=source;await img.decode();
    const {width,height}=art.getBoundingClientRect();
    return {path:new URL(img.src).pathname,artWidth:img.naturalWidth,artHeight:img.naturalHeight,width,height};
   });
   assert.equal(scene.path,'/assets/operations/salt-relay-painted.webp');
   assert.equal(scene.artWidth,760);
   assert.equal(scene.artHeight,420);
   if(initial.boss.includes('Leviathan')){
    const featured=sheet.locator('[data-field-study] img');
    await featured.evaluate(img=>img.decode());
    assert.equal(await featured.getAttribute('src'),'assets/operations/leviathan-field-paint.webp');
    assert.deepEqual(await featured.evaluate(img=>[img.naturalWidth,img.naturalHeight]),[432,282]);
   }
   assert.ok(scene.width>140&&scene.height>70);
   if(evidence&&[390,568,740].includes(width)) await page.screenshot({path:path.join(evidence,width===390?'etkinlik-dikey.png':width===568?'etkinlik-yatay-dar.png':'etkinlik-acik.png')});
   await page.keyboard.press('Escape');
   await dialog.waitFor({state:'hidden'});
   assert.equal(await page.evaluate(()=>document.activeElement.id),'mode-menu-events');
   await entry.tap();
   await page.evaluate(()=>history.back());
   await dialog.waitFor({state:'hidden'});
   assert.equal(await menu.evaluate(m=>m.classList.contains('menu-hidden')),false);
   await entry.tap();
   await start.tap();
   assert.equal(await sheet.getAttribute('data-phase'),'fighting');
   assert.equal(await dialog.locator('.meta-raid-cue').evaluate(cue=>{
    const r=cue.getBoundingClientRect(), b=cue.closest('.meta-body').getBoundingClientRect();
    return r.top>=b.top&&r.bottom<=b.bottom+1;
   }),true,'tactical cue fits the scroll viewport');
   const moves=await page.evaluate(day=>EndlessBossRush.challenge(day).pattern,initial.day);
   for(const move of moves) await dialog.locator('[data-move="'+move+'"]').tap();
   assert.equal(await sheet.getAttribute('data-phase'),'closed');
   assert.ok((await start.innerText()).includes(locale==='tr'?'Ana menü':'menu'));
   assert.equal(await sheet.locator('time').getAttribute('datetime'),new Date(initial.endsAt).toISOString());
   assert.equal(await page.evaluate(()=>MetaRuntime.eventBriefing().result),'won');
   if(evidence&&width===740) await page.screenshot({path:path.join(evidence,'etkinlik-sonuc.png')});
   const saved=await page.evaluate(()=>{const {parts,owned,rush}=EndlessOperations.read();return {parts,owned,rush};});
   await page.reload();
   await entry.tap();
   assert.equal(await sheet.getAttribute('data-phase'),'closed');
   assert.deepEqual(await page.evaluate(()=>{const {parts,owned,rush}=EndlessOperations.read();return {parts,owned,rush};}),saved);
   await page.clock.setFixedTime(new Date(initial.endsAt+1000));
   await sheet.filter({visible:true}).waitFor();
   await page.waitForFunction(()=>document.querySelector('.meta-event-sheet')?.dataset.phase==='open');
   assert.notEqual(await page.evaluate(()=>MetaRuntime.eventBriefing().day),initial.day);
   assert.deepEqual(errors,[]);
   console.log('PASS menu, reward preview, touch raid, close/history, reload, reset',engine,width,height,locale);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
