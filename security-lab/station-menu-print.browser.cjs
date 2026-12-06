'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),out=process.argv[3],origin='https://appassets.androidplatform.net';
const engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  if(out)fs.mkdirSync(out,{recursive:true});
  for(const [w,h] of [[390,780],[568,320],[1180,820]])for(const lang of ['tr','en','de','es']){
   const p=await browser.newPage({viewport:{width:w,height:h},locale:lang,hasTouch:true,reducedMotion:'reduce'}),errors=[],ink=new Set();
   try{
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.ok()&&r.url().includes('/assets/station/menu/'))ink.add(new URL(r.url()).pathname.split('/').pop());});
    await p.route('**/*',r=>{
     const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
     return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()
      ?r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'}):r.abort();
    });
    await p.addInitScript(l=>localStorage.setItem('towerDefenseLanguage',l),lang);
    await p.goto(origin+'/index.html');
    const menu=p.locator('#mode-main-menu');await menu.waitFor();
    await p.waitForFunction(l=>document.querySelector('#language-select')?.value===l,lang);
    const state=await menu.evaluate(async m=>{
     const chars='ÇĞİÖŞÜçğıöşüäëñß';
     const faces=(await Promise.all([['400','Relay Sans'],['650','Relay Sans'],['750','Relay Serif']].map(([k,f])=>document.fonts.load(k+' 16px "'+f+'"',chars)))).flat();
     await document.fonts.ready;
     const visible=e=>e.getBoundingClientRect().width>0;
     const body=[...m.querySelectorAll('#mode-menu-subtitle,.mode-menu-card-desc,.mode-menu-card-action,.mode-menu-tool-label,#mode-menu-more>summary')].filter(visible);
     const title=[...m.querySelectorAll('#mode-menu-title,.mode-menu-card-title')].filter(visible);
     const hits=[...m.querySelectorAll('.mode-menu-grid button,.mode-menu-tools button,#mode-menu-more>summary')].filter(visible);
     const icons=[...m.querySelectorAll('.ls-menu-stamp')].filter(visible);
     return {faces:faces.filter(f=>f.status==='loaded').length,title:title.every(e=>getComputedStyle(e).fontFamily.includes('Relay Serif')),
      body:body.every(e=>getComputedStyle(e).fontFamily.includes('Relay Sans')&&parseFloat(getComputedStyle(e).fontSize)>=12&&e.scrollWidth<=e.clientWidth+2),
      badBody:body.filter(e=>!getComputedStyle(e).fontFamily.includes("Relay Sans")||parseFloat(getComputedStyle(e).fontSize)<12||e.scrollWidth>e.clientWidth+2).map(e=>[e.textContent,e.scrollWidth,e.clientWidth]),hits:hits.every(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth;}),
      icons:icons.length,missing:icons.filter(e=>!getComputedStyle(e).backgroundImage.includes("relay-tools.png")).map(e=>e.className),ink:icons.every(e=>getComputedStyle(e).backgroundImage.includes('relay-tools.png')),overflow:m.scrollWidth>m.clientWidth+2};
    });
    assert.ok(state.faces===3&&state.title&&state.body&&state.hits&&state.icons>=6&&state.ink&&!state.overflow,JSON.stringify({engine,w,h,lang,...state}));
    for(const file of ['relayserif.woff2','relaysans.woff2','relaysanssemibold.woff2','relay-tools.png'])assert.ok(ink.has(file),file);
    if(out&&lang==='tr')await p.screenshot({path:path.join(out,w+'x'+h+'.png'),animations:'disabled'});
    await menu.locator('#mode-menu-more summary').tap();await menu.locator('#mode-menu-dungeon').waitFor();
    await menu.locator('#mode-menu-dungeon').tap();await p.locator('#dungeon-route [data-act=inspect]').tap();await p.locator('#dungeon-route [data-act=start]').tap();await p.locator('#dungeon-trial[open]').waitFor();
    await p.keyboard.press('Escape');await p.locator('#dungeon-trial[open]').waitFor({state:'hidden'});await p.locator('#dungeon-route [data-act=close]').tap();
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,w,h,lang,'local type, raster icons, 44px actions, dungeon route');
   }finally{await p.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
