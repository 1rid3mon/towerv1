'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]||'.'),output=process.argv[3],origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'};
(async()=>{
 const engine=process.env.BROWSER_ENGINE||'chromium';
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try {for(const [width,height,language] of [[568,320,'tr'],[390,780,'tr'],[960,540,'en'],[844,390,'de'],[1180,820,'es']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  await page.route('**/*',r=>{const u=new URL(r.request().url()), f=path.resolve(root,'.'+u.pathname);
   return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'}):r.abort()});
  await page.addInitScript(lang=>localStorage.setItem('towerDefenseLanguage',lang),language);
  await page.goto(origin+'/index.html');
  const $=id=>page.locator('#'+id),go=$('kf-action'),d=$('kf-drill');
  const take=async label=>{if(output){fs.mkdirSync(output,{recursive:true});await page.screenshot({path:path.join(output,width+'-'+label+'.png')});}};
  const wallet=()=>page.evaluate(()=>[game.wave,game.gold,game.crystals,JSON.stringify(game.upgrades),JSON.stringify(MetaRuntime.getState().equipment),isPaused]);
  await $('kf-welcome').waitFor();
  const welcome=await $('kf-welcome').boundingBox();
  assert(welcome.width>=100&&welcome.x+welcome.width<=width+1,'Kum Feneri drops off the screen');
  await take('first-entry');
  const before=await wallet();
  assert.equal(before.at(-1),true,'live battle is running before the tutorial');
  await $('kf-begin').tap();
  assert.equal(await d.getAttribute('data-step'),'1');
  assert.equal(await go.evaluate(e=>getComputedStyle(e,'::after').borderTopStyle),'dashed');
  assert((await go.boundingBox()).height>=44);
  await take('step-one');
  for(let i=2;i<=8;i++){
   await go.tap();
   assert.equal(await d.getAttribute('data-step'),String(i));
   assert((await go.boundingBox()).height>=44);
   if(i===3)await take('upgrade');
  }
  await go.tap();
  assert.equal(await d.isVisible(),false);
  assert.deepEqual(await wallet(),before);
  assert.equal(await page.evaluate(()=>localStorage.getItem('lostSignal:fieldTutorial:v1')),'done');
  await page.reload();
  assert.equal(await $('kf-welcome').isVisible(),false);
  await $('mode-menu-settings').tap();
  await $('settings-lesson-replay').tap();
  assert.equal(await d.getAttribute('data-step'),'1');
  await $('kf-skip').tap();
  assert.equal(await d.isVisible(),false);
  assert.equal(await $('settings-modal').isVisible(),true);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'settings-lesson-replay');
  await page.evaluate(()=>localStorage.removeItem('lostSignal:fieldTutorial:v1'));
  await page.reload();
  await $('kf-welcome-skip').tap();
  assert.equal(await d.isVisible(),false);
  assert.equal(await page.evaluate(()=>localStorage.getItem('lostSignal:fieldTutorial:v1')),'skipped');
  await page.close();
  console.log('PASS',engine,width,height,language,'welcome, eight practice steps, no economy writes, settings replay and skip');
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
