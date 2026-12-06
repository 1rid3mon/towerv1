const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2] || '.'), folder=path.resolve(process.argv[3] || '/tmp/lost-signal-arrival');
const chrome=process.env.BROWSER_ENGINE!=='webkit';
const origin='https://appassets.androidplatform.net';
const asset='/assets/station/arena/kor-kum-relay-apron.webp';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg','.wav':'audio/wav'};
fs.mkdirSync(folder,{recursive:true});
const viewports=[[568,320],[844,390],[390,780],[1180,820]];
(async()=>{
const browser=await(chrome?chromium:webkit).launch({headless:true,executablePath:chrome?process.env.CHROMIUM_PATH:undefined});
try {
for(const [width,height] of viewports.filter(([w])=>!process.env.ONLY_WIDTH||Number(process.env.ONLY_WIDTH)===w)){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
 const p=s=>page.locator(s),errors=[];let fetched=0;page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
 await page.route('**/*',async r=>{
 const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
 if(u.pathname===asset){fetched++;if(process.env.ARENA_DENY==='1')return r.abort();}
 if(u.origin!==origin||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
 await r.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'});
 });
 await page.goto(origin+'/index.html');
 await p('#mode-menu-title').waitFor();
 assert.equal(fetched,0,'title does not request gameplay terrain');
 await p('#mode-endless-button').tap();
 const landscape=width>height;
 if(landscape)await p('#meta-command-bar').waitFor({state:'visible'});
 if(landscape){
  const raid=p('#meta-command-shortcuts .command-raid');
  const short=raid.locator('[data-raid-short]');
  assert.equal(await raid.getAttribute('aria-label'),'Günlük Akına Gir');
  assert.equal(await short.isVisible(),width<=660);
  const r=await raid.boundingBox();
  assert.ok(r.width>=44&&r.height>=44);
  if(width<=660) assert.ok(r.width<110,'compact optional shortcut leaves the arena open');
  const strip=await p('#meta-command-shortcuts').evaluate(el=>{
    const boss=el.querySelector('#signal-sector-boss'),raid=el.querySelector('.command-raid'),tasks=el.querySelector('.command-tasks');
    const rect=e=>e.getBoundingClientRect();
    const reachable=e=>{const r=rect(e);return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));};
    const b=rect(boss),a=rect(raid),t=rect(tasks);
    const canvas=document.getElementById('gameCanvas');
    const gap=document.elementFromPoint((b.right+a.left)/2,a.top+a.height/2);
    return {oneRow:b.top<a.bottom&&b.bottom>a.top&&a.top===t.top,disjoint:b.right<=a.left&&a.right<=t.left,
      reachable:reachable(raid)&&reachable(tasks),openField:gap===canvas,
      taskTarget:t.width>=44&&t.height>=44, fits:t.right<=innerWidth};
  });
  assert.deepEqual(strip,{oneRow:true,disjoint:true,reachable:true,openField:true,taskTarget:true,fits:true});
 }

 await page.evaluate(()=>{if(!isPaused)togglePause();renderGame()});
 if(process.env.ARENA_DENY==='1'){
  await page.waitForFunction(()=>openingTerrainImage?.complete);
  assert.equal(fetched,1);
  assert.equal(await page.evaluate(()=>openingTerrain('aurora')===null),true);
  assert.equal(await page.evaluate(()=>ctx.getImageData(3,3,1,1).data[3]),255);
  assert.deepEqual(errors,[]);
  console.log('PASS fallback',chrome?'chromium':'webkit',width,height);
  await page.close();
  continue;
 }
 await page.waitForFunction(()=>openingTerrain('aurora')?.naturalWidth===1279);
 assert.equal(fetched,1);
 const clean=await page.evaluate(()=>{
  game.settings.showRange=true;
  if(typeof clearBattleNotices==='function')clearBattleNotices();
  const coords=[tower.x,tower.y,getTowerRange()];
  renderGame();
  return {coords,cache:arenaBackdropCache.key,alpha:ctx.getImageData(3,3,1,1).data[3]};
 });
 assert.match(clean.cache,/:true$/);assert.equal(clean.alpha,255);
 await page.screenshot({path:path.join(folder,width+'-normal.png')});
 const settle=await page.evaluate(()=>{
  game.settings.activeTheme='cengiz';renderGame();
  const cengiz=arenaBackdropCache.key;
  game.settings.activeTheme='aurora';game.wave=11;renderGame();
  const later=arenaBackdropCache.key;
  game.wave=1; renderGame();
  return {cengiz,later,coord:[tower.x,tower.y,getTowerRange()],painted:arenaBackdropCache.key};
 });
 assert.match(settle.cengiz,/^cengiz:/);assert.match(settle.later,/:false$/);
 assert.deepEqual(settle.coord,clean.coords);assert.equal(settle.painted,clean.cache);
 await page.evaluate(()=>{
  const art=TowerEnemyDiversity.VARIANTS;
  enemies=Array.from({length:40},(_,i)=>{
   const a=art[i%art.length], angle=i*.61, r=.21+(i%5)*.045;
   return {type:a.base,subType:a.base,variantId:a.id,radius:11,animPhase:i*.19,x:canvas.width*(.5+Math.cos(angle)*r),
    y:canvas.height*(.5+Math.sin(angle)*r),hp:20+i*2,maxHp:100,color:a.color,isElite:i%17===0,hitFlash:0};
  });
  projectiles=[];rings=[];particles=[];
  renderGame();
 });
 await page.waitForTimeout(250);
 await page.evaluate(()=>renderGame());
 await page.screenshot({path:path.join(folder,width+'-dense.png')});
 const draw=await page.evaluate(async()=>{
  const data=[];
  for(let frame=0;frame<45;frame++){
   const start=performance.now();renderGame();ctx.getImageData(3,3,1,1);
   data.push(performance.now()-start);
   if(frame%10===9)await new Promise(requestAnimationFrame);
  }
  data.sort((a,b)=>a-b);
  return {entities:enemies.length,median:data[22],p95:data[42],backdrop:arenaBackdropCache.key};
 });
 assert.equal(draw.entities,40);assert.equal(draw.backdrop,clean.cache);
 assert.equal(fetched,1,'theme and wave re-entry reuse decoded artwork');
 // Strategy controls must keep full-size, distinct pointer targets after painting.
 const loc=landscape?p('#meta-command-shelf .command-all-upgrades'):p('header button[onclick="toggleUpgradeDrawer()"]');
 const measured=await loc.evaluate(e=>{
   const r=e.getBoundingClientRect(),p=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
   return {w:r.width,h:r.height,reachable:e.contains(p)};
 });
 assert.ok(measured.w>=44&&measured.h>=44&&measured.reachable,JSON.stringify(measured));
 await loc.tap();
 await p(landscape?'#meta-command-upgrades':'#upg-btn-damage').waitFor({state:'visible'});
 console.log('ARENA',JSON.stringify({engine:chrome?'chromium':'webkit',width,height,draw}));
 assert.deepEqual(errors,[]);
 console.log(chrome?'chromium':'webkit',width,height,'PASS');
 await page.close();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
