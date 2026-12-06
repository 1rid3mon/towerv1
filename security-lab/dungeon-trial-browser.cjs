'use strict';
const a=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),proof=process.argv[3],origin='https://appassets.androidplatform.net';
const vk=process.env.BROWSER_ENGINE==='webkit',engine=vk?'webkit':'chromium';
const changeRelic=process.env.DUNGEON_CHANGE_RELIC==='1';
const viewports=[[568,320],[390,780],[1180,820]].filter(([w])=>!process.env.DUNGEON_WIDTH||w===Number(process.env.DUNGEON_WIDTH));
a.ok(viewports.length,'DUNGEON_WIDTH must match a covered viewport');
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
(async()=>{const browser=await(vk?webkit:chromium).launch({headless:true,executablePath:vk?undefined:process.env.CHROMIUM_PATH});
try{if(proof)fs.mkdirSync(proof,{recursive:true});for(const [w,h] of viewports){
 const page=await browser.newPage({viewport:{width:w,height:h},locale:'tr-TR',hasTouch:true,reducedMotion:'reduce'}), errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>errors.push('page crash'));
 await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
  return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()
   ?r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'}):r.abort();});
 await page.addInitScript(()=>{
  const draw=CanvasRenderingContext2D.prototype.drawImage;
  window.dungeonSpritesDrawn=new Set();
  window.dungeonSpriteTime=new Map();
  CanvasRenderingContext2D.prototype.drawImage=function(src,...args){
   const result=draw.call(this,src,...args);
   if(this.canvas.closest('#dungeon-trial')&&src instanceof HTMLImageElement&&src.naturalWidth>0){
    const name=new URL(src.src).pathname;
    window.dungeonSpritesDrawn.add(name);
    window.dungeonSpriteTime.set(name,performance.now());
   }
   return result;
  };
 });
 await page.goto(origin+'/index.html');await page.bringToFront();await page.waitForFunction(()=>typeof DungeonTrial?.open==='function'&&typeof qaBack==='function');
 await page.evaluate(()=>saveGame(true));
 const save=()=>page.evaluate(()=>{
  const real=JSON.parse(localStorage.getItem(getEndlessStorageKey())||'null');
  if(real){delete real.lastSaveTime;delete real._sig;}
  return {wave:game.wave,highest:game.highestWave,gold:game.gold,crystals:game.crystals,activeSkin:game.activeSkin,real,story:getStoryProgress(),meta:MetaRuntime.getState().currencies};
 });
 const before=await save();
 await page.locator('#mode-menu-more > summary').tap();const entry=page.locator('#mode-menu-dungeon');await entry.tap();await page.locator('#dungeon-route [data-act=inspect]').tap();await page.locator('#dungeon-route [data-act=start]').tap();
 const ui=page.locator('#dungeon-trial[open]');
 await ui.waitFor();const shot=async n=>{if(proof)await page.screenshot({path:path.join(proof,w+'-'+n+'.png')});};
 a.match(await ui.locator('[data-copy=desc]').textContent(),/Kum Nöbetçisi/);
 await shot('setup');const relic='mercek';
 await ui.locator('[data-relic='+relic+']').tap();
 a.equal(await ui.locator('[data-relic='+relic+']').getAttribute('aria-pressed'),'true');
 await ui.locator('[data-action=start]').tap();
 const fit=await ui.evaluate(e=>{const b=e.getBoundingClientRect(),c=e.querySelector('canvas').getBoundingClientRect(),p=e.querySelector('[data-action=pulse]').getBoundingClientRect();return {fits:b.left>=-1&&b.right<=innerWidth+1&&b.top>=-1&&b.bottom<=innerHeight+1,canvas:c.height,pulse:p.height,visible:p.bottom<=b.bottom+1};});
 a.ok(fit.fits&&fit.canvas>=118&&fit.pulse>=44&&fit.visible,JSON.stringify(fit));
 const startHull='Gövde 100',startRelic='Mercek: +%26 menzil';
 a.equal(await ui.locator('[data-mode=hull]').textContent(),startHull);
 a.equal(await ui.locator('[data-mode=relic]').textContent(),startRelic);
 await page.waitForFunction(()=>window.dungeonSpritesDrawn.has('/assets/dungeon/sand-scout.webp'));
 if(w===390){
  const button=ui.locator('[data-action=pulse]'),room=ui.locator('[data-mode=room]');
  await page.waitForTimeout(2100);await shot('combat');
  let clicks=0,sawBoss=false;const signals=new Set();const deadline=Date.now()+42000;
  while(Date.now()<deadline&&await ui.getAttribute('data-phase')==='fight'){
   if(await button.getAttribute('data-ready')==='true'){
    const b=await button.boundingBox();if(b){await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);clicks++;}
   }
   if(!sawBoss&&/^3\/3/.test(await room.textContent())){sawBoss=true;await shot('boss');}
   const signal=await ui.locator('[data-copy=help]').getAttribute('data-signal');
   const first=!signals.has(signal); signals.add(signal);
   if(first&&signal==='charge')await shot('charge');
   if(first&&signal==='bossNext')await shot('next');
   if(proof&&!signals.has('twoSprites')&&await page.evaluate(()=>['rust-walker','sage-skimmer'].every(n=>performance.now()-window.dungeonSpriteTime.get('/assets/dungeon/'+n+'.webp')<40))){signals.add('twoSprites');await shot('both-enemies');}

   await page.waitForTimeout(90);
  }
  a.equal(await ui.getAttribute('data-phase'),'won');a.ok(clicks>=2&&sawBoss);
  a.ok(await page.evaluate(()=>['blind-relay','rust-walker','sage-skimmer'].every(n=>window.dungeonSpritesDrawn.has('/assets/dungeon/'+n+'.webp'))),'boss and both ordinary enemy sprites were drawn');
  for(const signal of ['bossNext','pulse','charge'])a.ok(signals.has(signal),'missing '+signal);
  await shot('won');await ui.locator('[data-action=again]').tap();a.equal(await ui.getAttribute('data-phase'),'ready');
 } else {
  await page.waitForTimeout(900);await shot('combat');
  if(w===568){
   const deadline=Date.now()+47000;
   while(Date.now()<deadline&&(await ui.getAttribute('data-phase'))==='fight')await page.waitForTimeout(210);
   a.equal(await ui.getAttribute('data-phase'),'lost',JSON.stringify(await ui.evaluate(e=>({visible:document.visibilityState,room:e.querySelector('[data-mode=room]').textContent,hull:e.querySelector('[data-mode=hull]').textContent}))));
   a.match(await ui.locator('[data-mode=recap]').textContent(),/^Oda [1-3] \/ 3/);
   const retry=ui.locator('[data-action=retry]');
   a.ok(await retry.evaluate(e=>document.activeElement===e&&e.getBoundingClientRect().height>=44));
   await shot('lost');
   if(changeRelic){
    await ui.locator('[data-action=again]').tap();
    a.equal(await ui.getAttribute('data-phase'),'ready');
    const shield=ui.locator('[data-relic=siper]');
    await shield.tap();
    a.equal(await shield.getAttribute('aria-pressed'),'true');
    a.equal(await ui.locator('[data-relic=mercek]').getAttribute('aria-pressed'),'false');
   }
   await ui.locator(changeRelic?'[data-action=start]':'[data-action=retry]').tap();
   a.equal(await ui.getAttribute('data-phase'),'fight');
   a.match(await ui.locator('[data-mode=room]').textContent(),/^1\/3/);
   a.equal(await ui.locator('[data-mode=hull]').textContent(),changeRelic?'Gövde 100 + 18':startHull);
   a.equal(await ui.locator('[data-mode=relic]').textContent(),changeRelic?'Siper: 18':startRelic);
   a.equal(await ui.locator('[data-action=pulse]').textContent(),'İtki dalgası');
   if(changeRelic){
    await ui.locator('[data-action=pulse]:enabled').tap({timeout:8000});
    a.match(await ui.locator('[data-action=pulse]').textContent(),/· [56]s$/);
    await shot('changed-relic');
   }
  }
 }
 await page.evaluate(()=>qaBack());
 await page.locator('#dungeon-trial').waitFor({state:'hidden'});await page.locator('#dungeon-route [data-act=close]').tap();
 await page.waitForFunction(()=>document.activeElement?.id==='mode-menu-dungeon');
 a.deepEqual(await save(),before,'dungeon never writes money, wave or campaign progress');a.deepEqual(errors,[]);
 console.log('PASS',engine,w,h,'menu / native Back / unchanged save'+(w===390?' / real fight, final boss and win':w===568?(changeRelic?' / real defeat, alternate relic and fresh shield':' / real defeat and same-relic retry'):''));
 await page.close();
}}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
