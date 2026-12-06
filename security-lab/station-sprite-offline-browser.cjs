// Inspect the actual offline UI, not a contact-sheet mock-up.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]), origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const engine=process.env.BROWSER_ENGINE||'chromium';
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try {
  for (const [width,height] of [[568,320],[390,780],[1180,820]]) {
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR'});
   try {
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
     const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname);
     // Force only the new terrain to fail; the zipped opening-arena test
     // verifies the same path succeeds normally. All legacy sprites must still paint.
     if(url.pathname.endsWith('/kor-kum-relay-apron.webp'))return route.abort();
     if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
     return route.fulfill({path:file,contentType:types[path.extname(file)]||'application/octet-stream'});
    });
    await page.goto(origin+'/index.html');
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    await page.evaluate(()=>{
     isPaused=true;game.settings.activeTheme='aurora';
     const original=CanvasRenderingContext2D.prototype.drawImage;
     window.testDockArt=new Set();
     CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
      if(this.canvas===canvas && img?.src?.includes('/workshop-visuals/'))testDockArt.add(img.src.split('/').pop());
      return original.call(this,img,...args);
     };
    });
    await page.waitForFunction(()=>{
     renderGame();
     return testDockArt.has('sol-menfez.webp')&&testDockArt.has('sag-servis-kapagi.webp');
    });
    const close=()=>page.locator('#meta-center .meta-close').tap();
    async function openSprite(view,name){
     await page.evaluate(view=>MetaUI.open(view),view);
     await visibleSprite('#meta-center[open]',name);
    }
    async function visibleSprite(scope,name){
     const art=page.locator(scope+' img.station-ui-sprite[src$="/'+name+'.webp"]');
     await art.waitFor();
     await art.evaluate(i=>i.decode());
     assert.ok(await art.evaluate(i=>{
      const r=i.getBoundingClientRect();
      return i.naturalWidth>50&&r.width>=20&&r.height>=20&&r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;
     }),name+' decodes and fits on screen');
    }
    await openSprite('camp','enkaz-yoldasi'); await close();
    await openSprite('streak','gunluk-odul-rozeti'); await close();
    await page.evaluate(()=>MetaUI.open('archive'));
    await visibleSprite('#meta-center[open] .archive-crate-open','arsiv-sandik-mat-kapali');
    await page.getByRole('button',{name:'Sandık aç · 100',exact:true}).tap();
    await visibleSprite('#meta-overlay[open] .meta-crate-ledger','arsiv-sandik-mat-acik');
    await page.locator('#meta-overlay').getByRole('button',{name:'Devam',exact:true}).tap();
    await close();
    await page.evaluate(()=>MetaUI.open('season'));
    const season=page.locator('#meta-center[open] .meta-season-summary');
    await season.waitFor();
    assert.ok((await season.evaluate(el=>getComputedStyle(el,'::before').backgroundImage)).includes('relay-keyart.webp'));
    await page.locator('#meta-center').getByRole('button',{name:'Sezon ödülü',exact:true}).tap();
    const cover=page.locator('#meta-overlay.meta-season-preview .meta-overlay-content');
    await cover.waitFor();
    assert.ok((await cover.evaluate(el=>getComputedStyle(el,'::before').backgroundImage)).includes('relay-keyart.webp'));
    assert.ok(await page.evaluate(async()=>{
     const img=new Image();img.src='assets/station/relay-keyart.webp';await img.decode();
     return img.naturalWidth===1376&&img.naturalHeight===768;
    }));
    if(process.env.STATION_ART_PREVIEW)await page.screenshot({path:path.join(process.env.STATION_ART_PREVIEW,'pass-'+width+'x'+height+'.png')});
    assert.deepEqual(errors,[]);
    console.log('PASS six painted station assets and original Pass cover',engine,width,height);
   } finally {await context.close();}
  }
 } finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
