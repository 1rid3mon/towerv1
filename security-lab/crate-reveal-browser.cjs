'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const [stage,proof]=process.argv.slice(2),origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const useWebkit=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (useWebkit?webkit:chromium).launch({headless:true,executablePath:useWebkit?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height,reducedMotion] of [[568,320,'no-preference'],[390,780,'no-preference'],[844,390,'reduce']]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,locale:'tr-TR',reducedMotion});
   try{
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
     const u=new URL(r.request().url()),f=path.resolve(stage,'.'+u.pathname);
     return u.origin===origin&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'}):r.abort();
    });
    await page.addInitScript(()=>localStorage.setItem('towerDefenseLanguage','tr'));
    await page.goto(origin+'/index.html');await page.waitForFunction(()=>window.MetaRuntime&&window.MetaUI);
    const start=await page.evaluate(()=>{
     MetaRuntime.prepare();
     let r=EndlessOperations.transactMeta('qa:supply-film','disposable crate fixture',m=>{
      m.passStock.crate=1;m.currencies.kristal=1500;return {ok:true};
     });if(!r.ok)throw Error(r.message);
     MetaUI.open('archive');
     const f=Math.random;
     const seeds=[.03,.01,.09,.01,.16,.22,.28,.8,.4,.25,.59,.52,.7,.12,.83,.22,.94,.4,.999,.39];
     Math.random=()=>seeds.shift()??.04;
     try{document.querySelectorAll('#meta-center .meta-footer button')[1].click();}finally{Math.random=f;}
     // Sample before the reveal timer and a slow browser round trip can race.
     const film=document.querySelector('.meta-crate-theater');
     return {film:Boolean(film),rare:film?.dataset.rare==='true',inert:document.querySelector('#meta-overlay .meta-crate').inert};
    });
    const ov=page.locator('#meta-overlay');
    assert.deepEqual(start,reducedMotion==='reduce'?{film:false,rare:false,inert:false}:{film:true,rare:true,inert:true});
    const read=()=>page.evaluate(()=>{const m=MetaRuntime.getState();return [m.currencies.kristal,m.passStock.crate,m.progress.summons,m.archive.equipment];});
    const opened=await read();assert.equal(opened[0],600);assert.equal(opened[1],1);assert.equal(opened[2],10);
    assert.equal(await ov.locator('.meta-result').count(),10);
    if(proof&&!useWebkit&&width===568){
     await ov.locator('.meta-crate-ajar img').evaluate(x=>x.decode());
     await page.waitForTimeout(650);
     await page.screenshot({path:path.join(proof,'crate-opening.png')});
    }
    await ov.locator('.meta-crate-theater').waitFor({state:'detached'});
    assert.equal(await ov.locator('.meta-crate').evaluate(el=>el.inert),false);
    assert.equal(await ov.locator('[data-result=duplicate]').count(),1);
    assert.deepEqual(await read(),opened,'natural animation never grants a second reward');
    if(width===568){
     await page.waitForTimeout(680);
     const fit=await ov.locator('.meta-result-grid').evaluate(grid=>{
      const view=grid.closest('.meta-overlay-content').getBoundingClientRect();
      const rects=[...grid.children].map(c=>{const {top,bottom,right,height}=c.getBoundingClientRect();return {top,bottom,right,height};});return {ok:rects.every(r=>r.bottom<=view.bottom+1&&r.right<=view.right+1),bottom:view.bottom,right:view.right,rects};
     });
     assert.ok(fit.ok,'ten drops must fit at 568×320: '+JSON.stringify(fit));
     if(proof&&!useWebkit)await page.screenshot({path:path.join(proof,'crate-ten.png')});
    }
    await ov.getByRole('button',{name:'Devam',exact:true}).tap();
    await page.waitForFunction(()=>history.state?.metaUI==='main');
    const forcedSkip=await page.evaluate(shouldSkip=>{
     MetaUI.open('season');
     const p=Math.random;Math.random=()=>.05;
     try{document.querySelector('[data-pass-crate]').click();}finally{Math.random=p;}
     if(!shouldSkip)return null;
     const skip=document.querySelector('#meta-overlay .meta-crate-skip:not([hidden])');
     if(!skip)throw Error('No skip while opening');
     skip.click();
     return {finished:!document.querySelector('.meta-crate-theater'),classApplied:!!document.querySelector('.meta-crate.meta-skip')};
    },reducedMotion!=='reduce'&&width===568&&!(proof&&!useWebkit));
    assert.equal(await ov.locator('[data-crate-kind=relay]').count(),1);
    if(forcedSkip){
     assert.deepEqual(forcedSkip,{finished:true,classApplied:true});
    }else if(reducedMotion!=='reduce'){
     if(proof&&!useWebkit&&width===568){
      await ov.locator('.meta-crate-shut img').evaluate(x=>x.decode());
      await page.waitForTimeout(270);await page.screenshot({path:path.join(proof,'crate-relay.png')});
      await ov.locator('.meta-crate-theater').waitFor({state:'detached'});
     }else await ov.getByRole('button',{name:'Kapat',exact:true}).tap();
    }
    if(await ov.isVisible()){
     assert.equal(await ov.locator('.meta-crate-theater').count(),0);
     assert.equal(await ov.locator('.meta-result').count(),1);
     if(proof&&!useWebkit&&width===568)await page.screenshot({path:path.join(proof,'crate-one.png')});
    }
    const pass=await read();assert.equal(pass[0],600);assert.equal(pass[1],0);assert.equal(pass[2],11);
    await page.reload();await page.evaluate(()=>MetaRuntime.prepare());
    assert.deepEqual(await read(),pass,'ordinary reload preserves the paid and Pass draws exactly once');
    assert.deepEqual(errors,[]);
    console.log('PASS',useWebkit?'WebKit':'Chromium',width,height,reducedMotion);
   }finally{await page.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
