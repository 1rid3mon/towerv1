/* Real Archive controls using the staged (or APK-extracted) Android asset root. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const {verifyCrateResults}=require('./meta-crate-result-assertions.cjs');
const root=path.resolve(process.argv[2]||'.'),origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const webkitMode=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (webkitMode?webkit:chromium).launch({headless:true,executablePath:webkitMode?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[568,320],[390,780],[1180,820]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR'});
   try{
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>{
      const u=new URL(route.request().url()),file=path.resolve(root,'.'+u.pathname);
      if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
      return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
    });
    await page.addInitScript(()=>localStorage.setItem('towerDefenseLanguage','tr'));
    await page.goto(origin+'/index.html');
    await page.waitForFunction(()=>window.MetaRuntime&&window.MetaUI&&typeof game!=='undefined');
    await verifyCrateResults(page);
    assert.deepEqual(errors,[]);
    console.log('PASS actual crate-copy credits and swap preview',webkitMode?'WebKit':'Chromium',width,height);
   }finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
