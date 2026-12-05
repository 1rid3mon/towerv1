const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2] || '.'), folder=path.resolve(process.argv[3] || '/tmp/lost-signal-menu-pilot');
const chrome=process.env.BROWSER_ENGINE!=='webkit', name=chrome?'chromium':'webkit';
const origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
fs.mkdirSync(folder,{recursive:true});
const errors=[];
(async()=>{
const browser=await(chrome?chromium:webkit).launch({headless:true,executablePath:chrome?process.env.CHROMIUM_PATH:undefined});
try{
for(const [width,height] of [[568,320],[844,390],[390,780],[1180,820]])for(const language of (width===568||width===844?['tr','en','de','es']:['tr'])){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(15000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async r=>{
 const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
 if(u.origin===origin&&u.pathname==='/docs/visual-preview/observation-station.webp')return r.fulfill({path:path.join(__dirname,'observation-station.webp'),contentType:'image/webp'});
 if(u.origin!==origin||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
 await r.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'});
 });
 const p=s=>page.locator(s),shot=async key=>{await page.screenshot({path:path.join(folder,width+'-'+key+'.png')});};

 await page.addInitScript(value=>localStorage.setItem('towerDefenseLanguage',value),language);
 await page.goto(origin+'/index.html');
 await p('#mode-menu-title').waitFor();
 await page.evaluate(()=>document.fonts.ready);
 if(language==='tr')await shot('before');
 await page.addStyleTag({path:path.join(__dirname,'menu-pilot.css')});
 await page.evaluate(async()=>{const a=new Image();a.src='/docs/visual-preview/observation-station.webp';await a.decode()});
 if(language==='tr')await shot('pilot');
 const items=await p('#mode-main-menu button[onclick*=endless]').evaluate(e=>{const b=e.getBoundingClientRect();return {w:b.width,h:b.height,scroll:document.querySelector('#mode-main-menu').scrollWidth,inner:window.innerWidth}});
 assert.ok(items.h>=44&&items.w>=44&&items.scroll<=items.inner+1,JSON.stringify(items));

 assert.equal(await page.locator('html').getAttribute('lang'),language);
 const targets=await p('#mode-main-menu .mode-menu-tools button, #mode-menu-more summary').evaluateAll(es=>es.map(e=>{
   const b=e.getBoundingClientRect(),r=e.querySelector('.mode-menu-tool-label');
   return {text:e.textContent.trim(),width:b.width,height:b.height,bottom:b.bottom,labelClips:r&&r.scrollWidth>r.clientWidth+1};
 }));
 assert.equal(targets.length,7);
 assert.ok(targets.every(t=>t.width>=44&&t.height>=44&&!t.labelClips),JSON.stringify(targets));
 if(width===568||width===844)assert.ok(targets.every(t=>t.bottom<=height),JSON.stringify(targets));
 await p('#mode-menu-more summary').focus();
 await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
 assert.equal(await page.evaluate(()=>document.activeElement.tagName),'SUMMARY');
 assert.equal(await p('#mode-menu-more summary').evaluate(e=>getComputedStyle(e).outlineWidth),'2px');
 await page.keyboard.press('Enter');await p('#mode-menu-dungeon').waitFor({state:'visible'});
 if(language==='tr' && width===844)await shot('more');
 await page.keyboard.press('Enter');await p('#mode-menu-dungeon').waitFor({state:'hidden'});
 await p('#mode-main-menu button[onclick*=endless]').tap();
 await p('#mode-main-menu').waitFor({state:'hidden'});await page.waitForFunction(()=>document.body.dataset.gameMode==='endless'&&typeof game!=='undefined'&&game.wave===1);
 console.log(name,width,height,language,'PASS start, all 7 targets, keyboard details',items);
 await page.close();
}
assert.deepEqual(errors,[]);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
