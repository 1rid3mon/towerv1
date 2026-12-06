'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),out=process.argv[3],origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const wk=process.env.BROWSER_ENGINE==='webkit';
const baseline=process.env.GUIDE_BASELINE==='1';
(async()=>{
 const browser=await (wk?webkit:chromium).launch({headless:true,executablePath:wk?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height,lang] of baseline?[[960,540,'en']]:[[568,320,'tr'],[960,540,'en'],[1180,820,'en'],[844,390,'de'],[844,390,'es']]){
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,locale:({en:'en-US',tr:'tr-TR',de:'de-DE',es:'es-ES'})[lang]});
   try{
    const page=await ctx.newPage(),errors=[],external=[];
    page.on('pageerror',e=>errors.push(e.message));
    await ctx.addInitScript(code=>localStorage.setItem('towerDefenseLanguage',code),lang);
    await ctx.route('**/*',r=>{
     const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname);
     if(u.origin!==origin){external.push(r.request().url());return r.abort();}
     return file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()
      ?r.fulfill({path:file,contentType:types[path.extname(file)]||'application/octet-stream'}):r.abort();
    });
    await page.goto(origin+'/index.html');
    await page.locator('#mode-endless-button').tap();
    const hint=page.locator('#battle-first-upgrade'),dock=page.locator('#meta-command-shelf');
    const damage=dock.locator('[data-upgrade=damage]');
    await hint.waitFor();await damage.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const fit=await page.evaluate(()=>{
     const a=document.querySelector('#battle-first-upgrade').getBoundingClientRect();
     const b=document.querySelector('#meta-command-shelf').getBoundingClientRect();
     const c=document.querySelector('#meta-command-shelf [data-upgrade=damage]').getBoundingClientRect();
     const overlap=a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
     return {gap:b.top-a.bottom,overlap,onScreen:a.top>=0&&a.left>=0&&a.right<=innerWidth&&a.bottom<=innerHeight,
      touches:document.elementFromPoint(c.left+c.width/2,c.top+c.height/2)?.closest('button')?.dataset.upgrade==='damage',
      height:c.height};
    });
    if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,(wk?'webkit':'chromium')+'-'+width+'-'+lang+(baseline?'-before':'-after')+'.png')});}
    if(baseline)assert.ok(fit.overlap,'known 960×540 overlap not reproduced: '+JSON.stringify(fit));
    else{
     assert.ok(!fit.overlap&&fit.onScreen&&fit.gap>=6&&fit.touches&&fit.height>=44,JSON.stringify(fit));
     if(height===390){
      const visible=await page.locator('#meta-command-rail').evaluate(rail=>{
       const a=rail.getBoundingClientRect();
       return [...rail.querySelectorAll('button[data-view], #command-theme-button')].every(button=>{
        const b=button.getBoundingClientRect();
        return b.height>=44&&b.top>=a.top&&b.bottom<=a.bottom;
       });
      });
      assert.ok(visible,'390px landscape rail must show its full touch targets without scrolling');
     }
     const archive=page.locator('#meta-command-rail [data-view=archive]');
     assert.equal(await archive.getAttribute('aria-label'),({en:'Archive',tr:'Arşiv',de:'Archiv',es:'Archivo'})[lang]);
     if(lang==='en'){
      assert.match(await page.locator('#meta-command-rail [data-view=archive]').innerText(),/Archive/);
      assert.equal(await dock.locator('[data-upgrade=maxHp] .command-upgrade-name').innerText(),'Hull');
      assert.match(await page.locator('.command-protocols').innerText(),/Protocols\s+Equip a protocol/);
     }
     const old=await page.evaluate(()=>game.upgrades.damage);
     await damage.tap();await hint.waitFor({state:'hidden'});
     assert.equal(await page.evaluate(()=>game.upgrades.damage),old+1);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log(wk?'WebKit':'Chromium',width+'x'+height,baseline?'baseline reproduced':'PASS starter guide',JSON.stringify(fit));
   }finally{await ctx.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
