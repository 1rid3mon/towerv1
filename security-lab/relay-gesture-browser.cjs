'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),origin='https://relay-gesture.test';
const engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const kinds={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp'};
(async()=>{
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  const page=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname);
   return url.origin===origin&&file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()
    ?r.fulfill({path:file,contentType:kinds[path.extname(file)]||'application/octet-stream'}):r.abort();
  });
  await page.addInitScript(()=>{
   let seq=0;const callbacks=new Map();
   requestAnimationFrame=f=>{callbacks.set(++seq,f);return seq;};cancelAnimationFrame=i=>callbacks.delete(i);
   window.relayClock=0;
   window.advanceRelay=(n=1)=>{for(let i=0;i<n;i++){window.relayClock+=20;const f=[...callbacks.values()];callbacks.clear();for(const handle of f)handle(relayClock);}};
  });
  await page.goto(origin+'/relay-pilot.html');
  await page.locator('[data-start]').tap();
  const guard=page.locator('[data-skill=guard]'),breaker=page.locator('[data-skill=break]');
  const ready=await page.evaluate(()=>{
   const g=document.querySelector('[data-skill=guard]'),b=document.querySelector('[data-skill=break]');
   for(let i=0;i<1600;i++){advanceRelay();if(!g.disabled&&b.dataset.ready==='now'&&!b.disabled)return true;}
   return false;
  });
  assert.equal(ready,true,'real enemy shield did not enter the Kırıcı window');
  // Press both native keyboard bindings before advancing the one browser draw frame.
  await page.keyboard.press('s');await page.keyboard.press('k');
  await page.evaluate(()=>advanceRelay());
  assert.equal(await guard.isDisabled(),true,'Siper was not the first applied gesture');
  assert.equal(await breaker.isEnabled(),true,'Kırıcı should not consume Siper’s tick');
  await page.evaluate(()=>advanceRelay());
  assert.equal(await breaker.isDisabled(),true,'Kırıcı was dropped instead of following Siper');
  assert.match(await guard.getAttribute('aria-description'),/bekleme/);
  assert.match(await breaker.getAttribute('aria-description'),/bekleme/);
  await page.keyboard.press('k');
  await page.evaluate(()=>advanceRelay(285));
  assert.equal(await guard.isEnabled(),true);
  assert.equal(await breaker.isEnabled(),true,'cooldown key unexpectedly repeated an old action');
  await guard.tap();
  await page.evaluate(()=>advanceRelay());
  assert.equal(await guard.isDisabled(),true,'touch and keyboard should use the same action');
  assert.deepEqual(errors,[]);
  console.log(engine,'real keyboard/touch order, cooldown and stale-input flow PASS');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
