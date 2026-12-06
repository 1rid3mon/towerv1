// Exact offline game assets. No network or production account.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const {verifyAfkCamp}=require('./meta-afk-camp-assertions.cjs');
const root=path.resolve(process.argv[2]),out=process.argv[3],origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const engine=process.env.BROWSER_ENGINE||'chromium';
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 if(out)fs.mkdirSync(out,{recursive:true});
 try {for(const [width,height,locale] of [[568,320,'tr'],[390,780,'tr'],[844,390,'de'],[1180,820,'es']]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,locale,timezoneId:"UTC"});
  try{
   const page=await context.newPage(),errors=[];
   // AFK QA temporarily jumps 13 hours forward and then restores the clock.
   // Keep that exercise within the same 04:00 reward day; otherwise it grants
   // tomorrow's daily reward in the fixture and comes back with a future receipt.
   await page.clock.setFixedTime(new Date('2026-12-06T08:00:00Z'));
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
    return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()
     ?r.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'}):r.abort();
   });
   await page.addInitScript(lang=>localStorage.setItem('towerDefenseLanguage',lang),locale);
   await page.goto(origin+'/index.html');
   await page.waitForFunction(()=>window.MetaRuntime&&window.MetaUI);
   const dialog=page.locator('#meta-center[open]');
   const fits=()=>dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&
    [...el.querySelectorAll('.meta-close,.meta-footer button')].filter(n=>n.getClientRects().length)
     .every(n=>{const r=n.getBoundingClientRect();return r.width>=43.9&&r.height>=43.9&&r.bottom<=innerHeight+1;}));
   const save=label=>out?page.screenshot({path:path.join(out,label+'-'+width+'.png'),animations:'disabled'}):null;

   await page.locator('#mode-menu-settings').tap();
   await page.locator('#settings-modal #settings-afk-mode').tap();
   const empty=dialog.locator('.afk-camp-readout');
   await empty.waitFor();
   assert.equal(await empty.getAttribute('data-ready'),'false');
   assert.ok(await fits());
   await save('camp');
   await dialog.locator('[data-afk-return]').tap();
   await page.waitForFunction(()=>!history.state?.metaUI);
   await verifyAfkCamp(page);

   const wallet=await page.evaluate(()=>MetaRuntime.getState().currencies);
   await page.evaluate(()=>MetaRuntime.route('streak'));
   const live=await page.evaluate(()=>({day:MetaRuntime.getState().streak.day,rewards:MetaConfig.daily.rewards,claimed:MetaRuntime.getState().streak.lastClaimDay,today:MetaModel.localDay(Date.now())}));
   const highlight=dialog.locator('[data-streak-next]');
   assert.equal(live.claimed,live.today,'the actual automatic deposit belongs to the current supply day');
   const next=live.day%live.rewards.length;
   assert.equal(await highlight.getAttribute('data-streak-next'),String(next+1));
   assert.match(await highlight.innerText(),new RegExp('\\+'+live.rewards[next]));
   assert.ok(await dialog.locator('.streak-day[data-state=upcoming]').getAttribute('aria-label'));
   assert.ok(await highlight.evaluate(e=>{
    const item=e.getBoundingClientRect(),body=e.closest('.meta-body').getBoundingClientRect();
    return item.top>=body.top&&item.bottom<=body.bottom+1;
   }),'next delivery stays above the fold');
   assert.ok(await dialog.locator('.streak-rail').evaluate(e=>{
    const rail=e.getBoundingClientRect(),body=e.closest('.meta-body').getBoundingClientRect();
    return rail.top>=body.top&&rail.bottom<=body.bottom+1;
   }),'the seven-day calendar stays readable without scrolling');
   assert.ok(await fits());
   await save('streak');
   assert.deepEqual(await page.evaluate(()=>MetaRuntime.getState().currencies),wallet,'preview must not pay');
   await dialog.locator('.meta-close').tap();
   await page.waitForFunction(()=>!history.state?.metaUI);
   const seed=await page.evaluate(()=>EndlessOperations.transactMeta('qa:supply-wrap','disposable calendar fixture',d=>{
    d.streak.day=7;d.streak.totalDays=7;d.streak.lastClaimDay=MetaModel.localDay(Date.now());
    return {ok:true};
   }));
   assert.equal(seed.ok,true);
   await page.evaluate(()=>MetaRuntime.route('streak'));
   assert.equal(await highlight.getAttribute('data-streak-next'),'1');
   assert.match(await highlight.textContent(),/\+6\b/);
   assert.match(await dialog.locator('.streak-day[aria-current=step]').innerText(),/24/);
   assert.equal(await dialog.locator('.streak-day[data-state=upcoming]').count(),1);
   assert.deepEqual(await page.evaluate(()=>MetaRuntime.getState().currencies),wallet,'cycle wrap must not pay');
   assert.deepEqual(errors,[]);
   console.log('PASS',engine,width,height,locale,'AFK lifecycle, one claim, wallet and next calendar reward');
  }finally{await context.close();}
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
