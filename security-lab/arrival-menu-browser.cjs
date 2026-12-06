const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2] || '.'), folder=path.resolve(process.argv[3] || '/tmp/lost-signal-arrival');
const chrome=process.env.BROWSER_ENGINE!=='webkit';
const origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg','.wav':'audio/wav'};
fs.mkdirSync(folder,{recursive:true});
const viewports=[[568,320],[844,390],[390,780],[1180,820]];
(async()=>{
const browser=await(chrome?chromium:webkit).launch({headless:true,executablePath:chrome?process.env.CHROMIUM_PATH:undefined});
try {
for(const [width,height] of viewports){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
 const p=s=>page.locator(s),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
 await page.route('**/*',async r=>{
 const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
 if(u.origin!==origin||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
 await r.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'});
 });
 await page.goto(origin+'/index.html'); await p('#mode-menu-title').waitFor();
 assert.equal(await p('#mode-endless-action').innerText(),'Başla');
 assert.equal(await p('#mode-menu-title').innerText(),'LOST SIGNAL');
 assert.deepEqual(await p('.mode-menu-insignia').evaluate(async e=>{await e.decode();return [e.naturalWidth,e.naturalHeight]}),[192,192]);
 assert.ok(await p('#mode-menu-title').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 assert.equal(await p('#mode-endless-action').evaluate(e=>getComputedStyle(e).color),'rgb(241, 229, 201)');
 await page.evaluate(async()=>{await document.fonts.ready;const a=new Image();a.src='/assets/station/menu/observation-station.webp';await a.decode()});
 assert.match(await p('#mode-main-menu').evaluate(e=>getComputedStyle(e).backgroundImage),/observation-station/);
 await page.screenshot({path:path.join(folder,width+'-main.png')});
 async function geometry(){
  const boxes=await p('#mode-endless-button,#mode-main-menu .mode-menu-tools button,#mode-menu-more summary').evaluateAll(es=>es.map(e=>{
   const b=e.getBoundingClientRect();return {text:e.textContent.trim(),w:b.width,h:b.height,bottom:b.bottom,y:b.y};
  }));
  assert.equal(boxes.length,8);assert.ok(boxes.every(b=>b.w>=44&&b.h>=44&&b.bottom<=height+1&&b.y>=0),JSON.stringify(boxes));
 }
 await geometry();
 if(width===568||width===844) {
  for(const [lang,dungeon,start] of [['en','Dungeon','Start'],['de','Verlies','Starten'],['es','Mazmorra','Empezar'],['tr','Zindan','Başla']]) {
   await page.evaluate(l=>setGameLanguage(l),lang);
   assert.equal(await p('#mode-menu-dungeon .mode-menu-tool-label').innerText(),dungeon);
   assert.equal(await p('#mode-endless-action').innerText(),start);
   assert.equal(await p('#mode-menu-title').innerText(),'LOST SIGNAL');
   await geometry();
  }
 }
 await p('#mode-menu-dungeon').tap();await p('#dungeon-route [data-act=inspect]').tap();await p('#dungeon-route [data-act=start]').tap();await p('#dungeon-trial[open]').waitFor();
 await p('#dungeon-trial [data-action=close]').tap();await p('#dungeon-trial').waitFor({state:'hidden'});await p('#dungeon-route [data-act=close]').tap();
 await p('#mode-menu-archive').tap();await p('#meta-center[open]').waitFor();
 await p('#meta-center .meta-close').tap();await p('#meta-center').waitFor({state:'hidden'});
 await p('#mode-menu-season-pass').tap();await p('#meta-center[open]').waitFor();
 await p('#meta-center .meta-close').tap();await p('#meta-center').waitFor({state:'hidden'});
 await p('#mode-menu-events').tap();await p('#meta-center[open]').waitFor();
 await p('#meta-center .meta-close').tap();await p('#meta-center').waitFor({state:'hidden'});
 await p('#mode-menu-daily-missions').tap();await p('#daily-missions-modal').waitFor();
 await p('#daily-missions-close-icon').tap();await p('#mode-main-menu').waitFor();
 await p('#mode-menu-more summary').tap();await p('#mode-menu-achievements').waitFor();
 await p('#mode-menu-more summary').tap();await p('#mode-menu-achievements').waitFor({state:'hidden'});
 await p('#mode-endless-button').tap();await p('#mode-main-menu').waitFor({state:'hidden'});
 await page.waitForFunction(()=>document.body.dataset.gameMode==='endless'&&game.wave===1);
 if(width===844) {
   const fixture={wave:8, highestWave:10, bossRetryWave:10};
   await page.evaluate(f=>{Object.assign(game,f);window._syncShadow();saveGame(true)},fixture);
   await page.reload();await p('#mode-main-menu').waitFor();
   assert.equal(await p('#mode-endless-action').innerText(),'Devam et');
   assert.equal(await p('#mode-endless-progress').innerText(),'Dalga 8');
   const before=await page.evaluate(()=>localStorage.getItem(getEndlessStorageKey()));
   await page.evaluate(()=>{setGameLanguage('es');refreshEndlessMenu()});
   assert.equal(await p('#mode-endless-progress').innerText(),'Oleada 8');
   assert.equal(await page.evaluate(()=>localStorage.getItem(getEndlessStorageKey())),before);
   await page.evaluate(()=>setGameLanguage('tr'));
   await page.screenshot({path:path.join(folder,'844-continue.png')});
   await p('#mode-endless-button').tap();await p('#mode-main-menu').waitFor({state:'hidden'});
   assert.equal(await page.evaluate(()=>game.bossRetryWave),10);
 }
 assert.deepEqual(errors,[]);
 console.log(chrome?'chromium':'webkit',width,height,'PASS');
 await page.close();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
