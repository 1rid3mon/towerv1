/* Web and offline QA entry shells, with CDNs served from local fixtures and no live backend. */
'use strict';
const a=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium,webkit}=require('playwright');
const stage=path.resolve(process.argv[2]),web=path.join(__dirname,'..'),engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.ttf':'font/ttf'};
async function check(browser,offline,w,h){
 const origin=offline?'https://appassets.androidplatform.net':'https://lost-signal.test';
 const p=await browser.newPage({viewport:{width:w,height:h},locale:'tr-TR',hasTouch:false,reducedMotion:'reduce'});
 p.setDefaultTimeout(6500);
 const errors=[],external=[],missing=[],art=[];p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!==origin){
    external.push(u.toString());
    if(u.hostname==='cdn.tailwindcss.com'&&process.env.DECK_TAILWIND_PATH)
     return r.fulfill({path:process.env.DECK_TAILWIND_PATH,contentType:'application/javascript'});
    if(u.hostname==='fonts.googleapis.com'||u.hostname==='cdnjs.cloudflare.com')
     return r.fulfill({status:200,contentType:'text/css',body:''});
    if(u.hostname==='www.gstatic.com'&&/^\/firebasejs\//.test(u.pathname))
     return r.fulfill({status:200,contentType:'application/javascript',body:'/* Cloud intentionally unavailable in this fixture. */'});
    return r.abort();
   }
   if(u.pathname.startsWith('/assets/dungeon/'))art.push(u.pathname);
   const f=path.resolve(stage,'.'+u.pathname),real=!offline&&u.pathname==='/index.html'?path.join(web,'index.html'):f;
   if(!f.startsWith(stage+path.sep)||!fs.existsSync(real)||!fs.statSync(real).isFile()){missing.push(u.pathname);return r.abort();}
   return r.fulfill({path:real,contentType:mime[path.extname(real)]||'application/octet-stream'});
  });
  await p.goto(origin+'/index.html');await p.bringToFront();
  await p.waitForFunction(()=>typeof DungeonTrial?.open==='function'&&typeof getStoryProgress==='function');
  await p.evaluate(()=>saveGame(true));
  const getState=()=>p.evaluate(()=>({
   level:game.wave,gold:game.gold,crystals:game.crystals,story:getStoryProgress(),wallet:MetaRuntime.getState().currencies
  }));
  const baseline=await getState(), externalAfterBoot=external.length;
  a.equal(await p.locator('#offline-qa-status').count(),Number(offline));
  a.equal(await p.evaluate(()=>typeof window.qaBack==='function'),offline);
  a.deepEqual(art,[],'the menu must not request dungeon art');
  const dialog=p.locator('#dungeon-trial'),opener=p.locator('#mode-menu-dungeon');
  await opener.press('Enter');
  const catalogue=p.locator('#dungeon-route'),inspect=catalogue.locator('[data-act=inspect]'),start=catalogue.locator('[data-act=start]');
  await catalogue.waitFor();await catalogue.locator('.dr-scene').evaluate(img=>img.decode());
  const box=await catalogue.boundingBox();
  a.deepEqual([box.x,box.y,box.width,box.height],[0,0,w,h]);
  a.equal(await catalogue.evaluate(d=>d.scrollWidth),w);
  a.equal(await inspect.evaluate(b=>b.offsetHeight>=44),true);
  if(process.env.DUNGEON_EVIDENCE&&offline&&w===568) await catalogue.screenshot({path:process.env.DUNGEON_EVIDENCE+'/'+engine+'-rota.png'});
  await inspect.press('Enter');await start.waitFor();
  a.match(await catalogue.locator('[data-pane=brief]').innerText(),/ödül vermez/i);
  if(process.env.DUNGEON_EVIDENCE&&offline&&w===568) await catalogue.screenshot({path:process.env.DUNGEON_EVIDENCE+'/'+engine+'-prova.png'});
  if(offline)a.equal(await p.evaluate(()=>qaBack()),true);else await p.keyboard.press('Escape');
  await inspect.press('Enter');await start.press('Enter');
  await dialog.waitFor();a.equal(await dialog.evaluate(d=>d.dataset.phase),'ready');
  a.equal(await p.evaluate(()=>document.activeElement?.dataset.action),'start');
  await p.waitForFunction(()=>[...document.querySelectorAll('#dungeon-trial [data-relic] img')].filter(img=>img.complete&&img.naturalWidth>0).length===2);
  if(process.env.DUNGEON_EVIDENCE&&offline&&w===568) await dialog.screenshot({path:process.env.DUNGEON_EVIDENCE+'/'+engine+'-eski-savunma.png'});
  const layout=await dialog.evaluate(d=>{
   const r=d.getBoundingClientRect();
   return {scroll:d.scrollHeight-d.clientHeight,fits:[...d.querySelectorAll('[data-relic],[data-action=start]')].every(b=>{
    const t=b.getBoundingClientRect();return t.height>=44&&t.width>=44&&t.left>=r.left&&t.right<=r.right&&t.bottom<=r.bottom;
   }),text:[...d.querySelectorAll('[data-relic] small')].every(e=>parseFloat(getComputedStyle(e).fontSize)>=12&&e.scrollWidth<=e.clientWidth+1)};
  });
  a.ok(layout.fits&&layout.text&&layout.scroll<=1,JSON.stringify(layout));
  await p.keyboard.press('Tab'); const lens=dialog.locator('[data-relic=mercek]');
  await lens.focus();await p.keyboard.press('Space');a.equal(await lens.getAttribute('aria-pressed'),'true');
  await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  await p.waitForFunction(()=>document.activeElement?.dataset.act==='start');
  await start.press('Enter');await dialog.waitFor();
  const practiceStart=dialog.locator('[data-action=start]');
  await p.waitForFunction(()=>document.activeElement?.dataset.action==='start');
  await practiceStart.press('Enter');
  await p.waitForFunction(()=>document.getElementById('dungeon-trial').dataset.phase==='fight');
  a.match(await dialog.locator('[data-mode=room]').textContent(),/^1\/3/);
  a.equal(await p.evaluate(()=>document.activeElement?.tagName),'CANVAS');
  if(offline)a.equal(await p.evaluate(()=>qaBack()),true);
  else await dialog.getByRole('button',{name:'Zindandan çık'}).click();
  await dialog.waitFor({state:'hidden'});
  await p.waitForFunction(()=>document.activeElement?.dataset.act==='start');
  if(offline){a.equal(await p.evaluate(()=>qaBack()),true);a.equal(await p.evaluate(()=>qaBack()),true);}
  else {await p.keyboard.press('Escape');await inspect.waitFor();await p.keyboard.press('Escape');}
  await p.waitForFunction(()=>document.activeElement?.id==='mode-menu-dungeon');
  a.deepEqual(await getState(),baseline);
  a.equal(external.length,externalAfterBoot,'opening, running and closing dungeon makes no off-origin request');
  if(offline)a.deepEqual(external,[]);
  a.deepEqual(art.sort(),['/assets/dungeon/blind-relay.webp','/assets/dungeon/cracked-shield.webp','/assets/dungeon/relay-route-cover.webp','/assets/dungeon/rust-walker.webp','/assets/dungeon/sage-skimmer.webp','/assets/dungeon/sand-scout.webp','/assets/dungeon/watch-lens.webp']);
  a.deepEqual(missing,[]);a.deepEqual(errors,[]);
  console.log('PASS',engine,offline?'offline shell':'web entry (local dependencies)',w,h,'keyboard enter, Escape, reopen, exit/focus, unchanged save');
 }finally{await p.close();}
}
(async()=>{
 const b=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{for(const offline of (process.env.DUNGEON_OFFLINE_ONLY?[true]:[false,true]))for(const [w,h] of [[568,320],[390,780],[1180,820]])await check(b,offline,w,h);}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
