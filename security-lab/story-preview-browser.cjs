// Public Story preview: touch, saved progress, Android back, retained campaign.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]||'.'),origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
(async()=>{
 const web=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (web?webkit:chromium).launch({headless:true,executablePath:web?undefined:process.env.CHROMIUM_PATH});
 try {
  for(const [width,height,lang,label] of [[568,320,'tr','Yakında'],[390,780,'en','Coming soon'],[740,360,'de','Demnächst'],[1180,820,'es','Próximamente']]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(l=>localStorage.setItem('towerDefenseLanguage',l),lang);
   await page.route('**/*',r=>{const u=new URL(r.request().url()),p=path.resolve(root,'.'+u.pathname);return u.origin===origin&&p.startsWith(root+path.sep)&&fs.existsSync(p)&&fs.statSync(p).isFile()?r.fulfill({path:p,contentType:mime[path.extname(p)]||'application/octet-stream'}):r.abort();});
   try {
    await page.goto(origin+'/index.html');
    await page.waitForFunction(()=>typeof qaBack==='function');
    const saved=await page.evaluate(()=>{game.highestWave=26;window._syncShadow();saveGame(true);return localStorage.getItem(SAVE_KEY);});
    assert.equal(await page.locator('#mode-story-action').textContent(),label);
    const button=page.locator('#mode-story-button');
    await button.focus();await button.tap();
    const dialog=page.locator('#story-preview[open]');
    await dialog.waitFor();
    assert.equal(await page.locator('#story-preview-close').evaluate(e=>e===document.activeElement),true);
    assert.equal(await page.locator('#story-mode-screen').isVisible(),false);
    assert.ok(await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth;}));
    if(process.env.STORY_QA_SCREENSHOT&&lang==='tr')await page.screenshot({path:process.env.STORY_QA_SCREENSHOT});
    await page.locator('#story-preview-close').tap();
    assert.equal(await dialog.count(),0);
    await button.tap();
    assert.equal(await page.evaluate(()=>qaBack()),true);
    assert.equal(await dialog.count(),0);
    assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),saved);
    assert.equal(await page.evaluate(()=>updateStoryUnlockUI()),true);
    await page.evaluate(()=>openStoryMode());
    await page.locator('#story-mode-screen.is-open').waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS story teaser',web?'WebKit':'Chromium',width,height,lang);
   } finally {await page.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
