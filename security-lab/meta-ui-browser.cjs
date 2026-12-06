/* Real application DOM, three target landscapes, disposable guest storage only. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {verifySeasonPass}=require('./season-pass-browser-assertions.cjs');
const {verifyAfkCamp}=require('./meta-afk-camp-assertions.cjs');
const {verifyCrateResults}=require('./meta-crate-result-assertions.cjs');
let playwright;try{playwright=require('playwright');}catch(error){if(!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES)throw error;playwright=require(path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'));}
const root=path.resolve(__dirname,'..'),engine=process.env.BROWSER_ENGINE||'chromium';
const evidence=path.join(__dirname,'browser-evidence','meta',engine);fs.mkdirSync(evidence,{recursive:true});
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'}[path.extname(file)]||'application/octet-stream';res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);});
const failures=[],reports=[];
async function inspect(page,label){
 const result=await page.evaluate(()=>{const panel=document.querySelector('#meta-center'),r=panel.getBoundingClientRect(),primary=panel.querySelector('.meta-footer .meta-primary');const rect=primary?.getBoundingClientRect();const buttons=[...panel.querySelectorAll('button,input')].filter(e=>e.getClientRects().length&&!e.closest('[hidden]'));const small=buttons.filter(e=>{const b=(e.closest('label')||e).getBoundingClientRect();return b.width<43.9||b.height<43.9;}).map(e=>({text:e.textContent,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}));const tiny=[...panel.querySelectorAll('*')].filter(e=>e.getClientRects().length&&e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim())).filter(e=>parseFloat(getComputedStyle(e).fontSize)<12).map(e=>e.textContent);return{width:innerWidth,height:innerHeight,overflow:panel.scrollWidth>panel.clientWidth+1,outside:r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1,small,tiny,clippedLabels:[...panel.querySelectorAll('.meta-nav button')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent),primaryVisible:!rect||(rect.top>=r.top&&rect.bottom<=r.bottom&&rect.right<=r.right)};});
 await page.screenshot({path:path.join(evidence,label+'.png')});reports.push({label,...result});
 assert.equal(result.overflow,false,label+' horizontal overflow');assert.equal(result.outside,false,label+' outside viewport');assert.deepEqual(result.small,[],label+' touch targets');assert.deepEqual(result.clippedLabels,[],label+' clipped rail labels');assert.deepEqual(result.tiny,[],label+' text below12');assert.equal(result.primaryVisible,true,label+' primary action below fold');
}
async function main(){await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(4184,'127.0.0.1',resolve);});let browser;try{browser=await playwright[engine].launch({headless:true,...(process.env.CHROMIUM_PATH&&engine==='chromium'?{executablePath:process.env.CHROMIUM_PATH}:{})});for(const [width,height]of[[844,390],[740,360],[1180,820]]){const context=await browser.newContext({viewport:{width,height},hasTouch:true,timezoneId:'Europe/Istanbul'});await context.route(/(?:firestore|identitytoolkit|securetoken)\.googleapis\.com/,route=>route.abort());if(process.env.DECK_TAILWIND_PATH)await context.route('https://cdn.tailwindcss.com/',route=>route.fulfill({contentType:'text/javascript',path:process.env.DECK_TAILWIND_PATH}));const page=await context.newPage(),errors=[],network=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>{if(/cdn.tailwindcss.com|fonts.googleapis.com|cdnjs.cloudflare.com|www.gstatic.com/.test(r.url()))network.push(r.url());});try{
 await page.goto('http://127.0.0.1:4184/',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.MetaRuntime&&window.MetaUI&&window.EndlessOperations);
 await page.evaluate(()=>{MetaRuntime.prepare();const result=EndlessOperations.transactMeta('qa:fixture','disposable test fixture',d=>{d.currencies.kristal=10000;d.archive.equipment.weapon_0={level:1,copies:15,seen:false,stock:{1:16}};d.archive.skills.ark={level:1,copies:15,seen:false};d.season.xp=180;d.offline.pending=12;d.returnEvent.startedAt=Date.now()-86400000;d.returnEvent.endsAt=Date.now()+19*86400000;d.returnEvent.lastTriggerAt=d.returnEvent.startedAt;d.progress.waves=6;d.progress.logins=2;return {ok:true};});if(!result.ok)throw new Error(result.message);});
 for(const view of ['archive','skills','supply','streak','season','return','event','notice']){await page.evaluate(v=>MetaRuntime.route(v),view);if(view==='season'){
 await page.locator('#meta-center').getByRole('button',{name:'Sezon ödülü',exact:true}).click();
 await page.locator('#meta-overlay.meta-season-preview[open]').waitFor();
 await page.screenshot({path:path.join(evidence,width+'x'+height+'-season-preview.png')});
 await page.locator('#meta-overlay').getByRole('button',{name:'Geçide git'}).click();
 }
 if(view==='season') {
  const icons=page.locator('#meta-center .meta-season-page');
  for (const [kind,name] of [['parts','season-parts-matte'],['crystals','season-crystal-matte']]) {
   const art=icons.locator('[data-track="free"] [data-reward-kind="'+kind+'"] img[src$="/'+name+'.webp"]').first();
   assert.equal(await art.evaluate(async img=>{await img.decode();return img.naturalWidth;}),144);
  }
 }
 if(view==='event') {
  const portrait=page.locator('#meta-center .meta-boss-portrait[data-boss] img');
  const art=await portrait.evaluate(async img=>{
   await img.decode();
   return [img.closest('[data-boss]').dataset.boss,new URL(img.src).pathname,img.naturalWidth];
  });
  const [boss,src,width]=art;
  const expected=boss==='leviathan'?'/assets/operations/leviathan-field-paint.webp':
    boss==='tank_boss'?'/assets/enemies/v17/tank_boss/body.webp':'/assets/enemies/v17/studio/'+boss+'.webp';
  assert.equal(src,expected);
  assert.ok(width>=144,'raid portrait must decode at usable resolution');
 }
 await inspect(page,width+'x'+height+'-'+view);}
 await page.evaluate(()=>MetaRuntime.route('archive'));
 // Cards describe real roles even before discovery and equip still uses the original item ID.
 const weapon=page.locator('.meta-item[data-item-id="weapon_0"]');
 assert.equal(await page.locator('.meta-item[data-item-id^="weapon_"]').count(),60,'visible Archive catalog includes all 60 equipment cards');
 assert.match(await weapon.innerText(),/Bakır Yankı[\s\S]*Hasar/);
 assert.match(await page.locator('[data-foundry-detail] [data-gear-metric="damage"]').innerText(),/Vuruş hasarı/);
 const gearDetails=page.locator('[data-foundry-detail] .meta-gear-extra');
 await gearDetails.locator('summary').tap();
 assert.match(await gearDetails.innerText(),/Takınca ek · Hasar[\s\S]*4[,.]5/);
 await page.locator('.meta-detail-actions').getByRole('button',{name:'Tak',exact:true}).click();
 assert.equal(await page.evaluate(()=>MetaRuntime.getState().archive.equippedWeapon),'weapon_0');
 await page.locator('.meta-item[data-item-id="weapon_1"]').click();
 assert.match(await page.locator('.meta-detail').innerText(),/1\. seviye önizleme/);
 await page.evaluate(()=>MetaRuntime.route('skills'));
 assert.equal(await page.locator('.meta-item-role').count(),6);
 assert.equal(new Set(await page.locator('.meta-item-role').allTextContents()).size,6);
 assert.match(await page.locator('.meta-item[data-item-id="ark"] .meta-item-effect').innerText(),/×1[,.]3/);
 await page.locator('.meta-item[data-item-id="shield"]').click();
 assert.match(await page.locator('.meta-detail .meta-archive-description').textContent(),/%15/);
 await page.evaluate(()=>MetaRuntime.route('archive'));
 await page.getByRole('button',{name:'Sandık aç · 100',exact:true}).click();await page.locator('#meta-overlay').waitFor({state:'visible'});assert.ok((await page.locator('.meta-result').count())===1);await page.locator('#meta-overlay').getByRole('button',{name:'Devam',exact:true}).click();await page.locator('#meta-overlay').waitFor({state:'hidden'});
 await page.locator('#meta-center').getByRole('button',{name:'Olasılıklar',exact:true}).click();await page.locator('#meta-overlay').waitFor({state:'visible'});assert.match(await page.locator('#meta-overlay').innerText(),/40%/);await page.goBack();await page.locator('#meta-overlay').waitFor({state:'hidden'});assert.equal(await page.locator('#meta-center').isVisible(),true);
 await page.evaluate(()=>MetaRuntime.route('supply'));await page.getByRole('button',{name:'Topla · 12 Parça',exact:true}).click();assert.equal(await page.evaluate(()=>MetaRuntime.getState().offline.pending),0);assert.equal(await page.evaluate(()=>MetaRuntime.action('offline').ok),false);
 assert.equal(await page.locator('#meta-center [data-supply-claim]').isDisabled(),true);
 const supplyNext=page.locator('#meta-center [data-supply-next]');
 assert.ok(await supplyNext.getByRole('button',{name:'Kuleyi yükselt',exact:true}).isVisible());
 await supplyNext.getByRole('button',{name:'Boss Akını',exact:true}).click();
 await page.locator('#meta-center').getByRole('button',{name:'Akına gir',exact:true}).waitFor();

 await page.evaluate(()=>MetaRuntime.route('archive'));await page.locator('#meta-center .meta-close').click();await page.locator('#meta-center').waitFor({state:'hidden'});
 await page.locator('#mode-main-menu button').filter({hasText:'Sonsuz Mod'}).tap();
 await page.locator('#meta-command-bar').waitFor({state:'visible'});
 // Rewards credit automatically in battle; the streak/upgrade shortcut is available on demand.
 assert.equal(await page.locator('#meta-center[open]').count(),0);
 await page.evaluate(()=>MetaUI.open('streak'));
 const hint=page.locator('#meta-center[open]').getByRole('button',{name:'İlk yükseltmeye bak',exact:true});
 const initialGold=await page.evaluate(()=>game.gold);
 await hint.tap();
 await page.locator('#meta-command-upgrades:not([hidden])').waitFor();
 assert.equal(await page.evaluate(()=>game.gold),initialGold,'opening the first upgrade never spends gold');
 await page.locator('#meta-command-upgrades .workshop-close').tap();
 const starterOffers=await page.evaluate(()=>{
  const {damage,maxHp}=game.upgrades;
  game.upgrades.damage=5;
  game.upgrades.maxHp=5;
  MetaCommand.refresh(true);
  const keys=[...document.querySelectorAll('#meta-command-shelf [data-upgrade]')].map(b=>b.dataset.upgrade);
  game.upgrades.damage=damage;
  game.upgrades.maxHp=maxHp;
  MetaCommand.refresh(true);
  isPaused=false;
  return keys;
 });
 assert.deepEqual(starterOffers,['damage','maxHp'],'first boss preparation keeps familiar upgrades in place');
 await page.locator('#meta-command-bar button[aria-label="Ses ve ayarlar"]').click();
 await page.locator('#settings-modal').waitFor({state:'visible'});
 await page.waitForFunction(()=>{const p=document.querySelector('.signal-settings-shell'),r=p.getBoundingClientRect();return !p.getAnimations().some(animation=>animation.playState==='running')&&r.right<=innerWidth+.5;});
 assert.equal(await page.evaluate(()=>isPaused),true,'settings pauses battle');
 const settings=await page.evaluate(()=>{const p=document.querySelector('.signal-settings-shell'),r=p.getBoundingClientRect();return{overflow:p.scrollWidth>p.clientWidth+1,outside:r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5,small:[...p.querySelectorAll('button,select,summary')].filter(e=>e.getClientRects().length).filter(e=>{const r=e.getBoundingClientRect();return r.height<44||r.width<44;}).map(e=>e.textContent)};});
 assert.equal(settings.overflow,false,'settings horizontal overflow '+JSON.stringify(settings));assert.equal(settings.outside,false,'settings outside viewport '+JSON.stringify(settings));assert.deepEqual(settings.small,[],'settings touch targets');
 const audioRows=await page.evaluate(()=>[...document.querySelectorAll('.signal-settings-section:first-child button')].map(e=>{const r=e.getBoundingClientRect();return r.top>=52&&r.bottom<=innerHeight;}));
 assert.deepEqual(audioRows,[true,true,true],'first three audio controls visible');
 await page.screenshot({path:path.join(evidence,width+'x'+height+'-settings.png')});
 await page.locator('.signal-settings-section').filter({has:page.locator('summary',{hasText:'HİS'})}).locator('summary').click();
 await page.getByRole('switch',{name:'Hareketi azalt',exact:true}).click();
 assert.equal(await page.evaluate(()=>MetaRuntime.getState().fx.reducedMotion),true,'preference saved with account');
 assert.equal(await page.evaluate(()=>Fx.settings().reduced),true,'motion setting applied');
 await page.getByRole('switch',{name:'Hareketi azalt',exact:true}).click();
 assert.equal(await page.evaluate(()=>MetaRuntime.getState().fx.reducedMotion),false);

 await page.locator('#settings-modal header button').click();
 await page.locator('#settings-modal').waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>isPaused),false,'settings resumes previously running battle');
 await page.waitForTimeout(150);
 await page.evaluate(()=>{isPaused=true;openSettingsModal();});
 await page.goBack();await page.locator('#settings-modal').waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>isPaused),true,'already paused remains paused');
 await page.evaluate(()=>{isPaused=false;});
 const hud=await page.evaluate(()=>{const ids=['meta-command-bar','meta-command-skills','meta-command-shelf'];return {field:document.querySelector('#gameCanvas').getBoundingClientRect().height,height:innerHeight,controls:ids.map(id=>{const r=document.getElementById(id).getBoundingClientRect();return {id,left:r.left,right:r.right,top:r.top,bottom:r.bottom};}),small:[...document.querySelectorAll('#meta-command-bar>button,#meta-command-skills>button:not([hidden]),#meta-command-shelf>button')].filter(b=>{const r=b.getBoundingClientRect();return r.width<44||r.height<44;}).map(b=>b.getAttribute('aria-label')),skillArt:[...document.querySelectorAll('#meta-command-skills>button:not([hidden])')].every(b=>!!b.querySelector('svg'))};});
 assert.deepEqual(hud.small,[],'command touch targets');assert.equal(hud.skillArt,true,'each skill slot has independent SVG artwork');
 assert.ok(hud.controls.every(r=>r.left>=0&&r.right<=width+1&&r.top>=0&&r.bottom<=height+1),'command surfaces stay inside viewport '+JSON.stringify(hud.controls));
 await page.screenshot({path:path.join(evidence,width+'x'+height+'-battle.png')});
 const actual=await page.evaluate(()=>({gold:game.gold,crystals:game.crystals}));
 await page.evaluate(()=>{for(let i=0;i<12;i++)Fx.emit('enemyKill',{x:tower.x-100+(i%4)*50,y:tower.y-60+Math.floor(i/4)*40,gold:1,crystals:0});});
 await page.waitForTimeout(280);
 await page.screenshot({path:path.join(evidence,width+'x'+height+'-reward-drops.png')});
 const performanceSample=await page.evaluate(()=>new Promise(resolve=>{const samples=[],start=performance.now();let previous=start,maxFxUpdateMs=0,maxDrops=0;function sample(now){samples.push(now-previous);previous=now;const fx=Fx.diagnostics();maxFxUpdateMs=Math.max(maxFxUpdateMs,fx.updateCostMs);maxDrops=Math.max(maxDrops,fx.drops);if(now-start<2200)requestAnimationFrame(sample);else resolve({maxFxUpdateMs,maxDrops,frames:samples.length,meanFrameMs:samples.reduce((a,b)=>a+b,0)/samples.length,fx:Fx.diagnostics()});}requestAnimationFrame(sample);}));
 reports.push({label:width+'x'+height+'-presentation-sample',...performanceSample});
 assert.ok(performanceSample.fx.drops<=60,'drop cap');
 assert.equal(await page.evaluate(()=>Fx.displayValue('gold',game.gold)),await page.evaluate(()=>game.gold),'all visual debt settles');
 assert.ok(await page.evaluate(before=>game.gold>=before.gold&&game.crystals>=before.crystals,actual),'visual fixture never deducts currency');

 assert.ok(hud.field/hud.height>=0.85,'Battle canvas has at least 85% viewport height: '+JSON.stringify(hud));
 await page.evaluate(()=>{
  window.MetaNotices = [...window.MetaNotices, {id:'qa-radio', title:'Test telsizi', body:'Savaş devam ediyor.'}];
 });
 await page.locator('#meta-radio:not([hidden])').waitFor({timeout:18000});
 assert.equal(await page.evaluate(()=>isPaused),false,'radio does not pause battle');
 const played=await page.evaluate(()=>game.stats.playTimeSeconds);await page.waitForTimeout(1250);
 assert.ok(await page.evaluate(before=>game.stats.playTimeSeconds>before,played),'simulation continues behind radio');
 // Defeat the actual sector finale and confirm the next wave opens without input.
 const sector = await page.evaluate(()=>{
  isPaused=true;
  game.wave=10;
  game.highestWave=Math.max(game.highestWave,game.wave);
  game.holdWave=false;
  enemies.length=0;
  resetSectorBoss();
  game.waveKills=game.waveTargetKills;
  window._syncShadow?.();
  completeWave();
  const blockedByBoss=game.wave===10;
  killEnemy(enemies.find(enemy=>enemy.type==='boss'));
  return {blockedByBoss,wave:game.wave,visible:document.getElementById('battle-moment').classList.contains('is-visible')};
 });
 assert.deepEqual(sector,{blockedByBoss:true,wave:11,visible:false});
 await page.locator('#signal-sector-label').filter({hasText:'Kırık Röle'}).waitFor();
 assert.equal(await page.locator('#endless-tactics').count(),0);
 await page.waitForFunction(()=>{
  const warning=document.getElementById('boss-cinema-v15');
  const moment=document.getElementById('battle-moment');
  return Number(getComputedStyle(moment).opacity)<.05
      && (!warning||Number(getComputedStyle(warning).opacity)<.05);
 });
 assert.equal(await page.evaluate(()=>game.wave),11,'normal save validation keeps the completed sector');
 const sectorReward = page.locator('#command-sector-reward');
 const beforeEquip = await page.evaluate(()=>getTowerDamage(12));
 await sectorReward.getByRole('button',{name:'Ekipmanı tak: Plazma Namlusu',exact:true}).tap();
 const firstGear = page.locator('#endless-operations[open] article').filter({
  has:page.getByRole('heading',{name:'Plazma Namlusu',exact:true})
 });
 assert.match(await firstGear.innerText(),/\+%2,5 hasar/);
 await firstGear.getByRole('button',{name:'Tak',exact:true}).tap();
 assert.ok(await page.evaluate(before=>getTowerDamage(12)>before,beforeEquip),'the sector reward increases real damage when equipped');
 await sectorReward.waitFor({state:'hidden'});
 await firstGear.getByRole('button',{name:'Çıkar',exact:true}).tap();
 await page.locator('#endless-operations[open] form button').tap();

 await page.screenshot({path:path.join(evidence,width+'x'+height+'-sector-clear.png')});
 // Verify the late-boss retreat and return through the live HUD.
 await page.evaluate(()=>{
  game.wave=210;game.highestWave=210;game.consecutiveDefeats=0;
  game.holdWave=false;isPaused=false;enemies.length=0;resetSectorBoss();
  window._syncShadow?.();ensureSectorBoss();triggerTowerDefeat();recoverFromDefeat();
  MetaCommand.refresh(true);
 });
 assert.equal(await page.evaluate(()=>game.wave),208);
 assert.match(await page.locator('#signal-sector-boss').innerText(),/Acele yok · Boss dalgası 210/);
 await page.locator('#command-boss-retry').tap();
 assert.equal(await page.evaluate(()=>game.wave),208,'retry does not skip the first preparation wave');
 await page.evaluate(()=>{game.waveKills=game.waveTargetKills;completeWave()});
 assert.equal(await page.evaluate(()=>game.wave),209,'the second preparation wave is also playable');
 await page.evaluate(()=>{game.waveKills=game.waveTargetKills;completeWave()});
 assert.equal(await page.evaluate(()=>game.wave),210);
 assert.equal(await page.evaluate(()=>enemies.filter(enemy=>enemy.type==='boss').length),1);
 // Art acceptance: reproduce the user's late-game foundry theme with long numbers.
 await page.evaluate(()=>{isPaused=true;game.wave=452;game.highestWave=452;game.gold=1.83e45;game.settings.activeTheme='cengiz';enemies.length=0;for(const [key,def]of Object.entries(UPGRADE_DEFS))game.upgrades[key]=Math.min(def.maxLevel,400);tower.maxHp=getTowerMaxHp();tower.hp=tower.maxHp;window._syncShadow?.();EndlessOperations.transactMeta('qa:art','disposable visual fixture',d=>{d.offline.cleared=45;return {ok:true};});MetaCommand.refresh(true);renderGame();});
 await page.waitForTimeout(350);
 const clippedUpgrades=await page.evaluate(()=>[...document.querySelectorAll('.command-upgrade-name,.command-upgrade-price')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent));assert.deepEqual(clippedUpgrades,[],'late-game upgrade names and prices fit');
 await page.screenshot({path:path.join(evidence,width+'x'+height+'-foundry-redesign.png')});
 await page.evaluate(()=>{game.settings.activeTheme='cyber';renderGame();});
 await page.waitForTimeout(150);
 await page.screenshot({path:path.join(evidence,width+'x'+height+'-cyber-redesign.png')});

 // Workshop acceptance uses real touch purchases and exact stat forecasts.
 const previousField=await page.evaluate(()=>{enemies.length=0;spawnEnemy(false);return {width:canvas.width,dx:enemies[0].x-tower.x,dy:enemies[0].y-tower.y};});
 await page.locator('#meta-command-shelf .command-all-upgrades').tap();
 await page.locator('#meta-command-upgrades:not([hidden])').waitFor();await page.waitForTimeout(220);
 const openedField=await page.evaluate(()=>({width:canvas.width,dx:enemies[0].x-tower.x,dy:enemies[0].y-tower.y,coreX:document.querySelector('#gameCanvas').getBoundingClientRect().left+tower.x,drawerRight:document.querySelector('#meta-command-upgrades').getBoundingClientRect().right}));
 assert.ok(openedField.width<previousField.width,'drawer reserves actual battlefield width');
 assert.ok(openedField.coreX>openedField.drawerRight,'tower remains outside workshop');
 assert.ok(Math.abs(openedField.dx-previousField.dx)<.01&&Math.abs(openedField.dy-previousField.dy)<.01,'opening preserves enemy positions relative to core');
 for(const category of ['attack','defense','economy']){
  await page.locator('[data-workshop-category="'+category+'"]').tap();
  if(category!=='economy') {
   const expected=category==='attack'?['damage','range']:['maxHp'];
   await page.waitForFunction(keys=>keys.every(key=>{
    const img=document.querySelector('.workshop-art img[data-station-art="'+key+'"]');
    return img?.complete&&img.naturalWidth===192;
   }),expected);
  }
  const workshop=await page.evaluate(()=>{const p=document.querySelector('#meta-command-upgrades'),r=p.getBoundingClientRect(),rows=[...p.querySelectorAll('.workshop-card:not([hidden])')];return {outside:r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight,overflow:p.scrollWidth>p.clientWidth+1,small:[...p.querySelectorAll('button')].filter(e=>e.getClientRects().length&&!e.closest('[hidden]')).filter(e=>{const r=e.getBoundingClientRect();return r.width<44||r.height<44;}).map(e=>e.getAttribute('aria-label')||e.textContent),illustrated:rows.every(e=>e.querySelector('.workshop-art [data-station-art]')?.getBoundingClientRect().width>=56),clipped:rows.flatMap(e=>[...e.querySelectorAll('h3,.workshop-level,.workshop-current,.workshop-next,.command-upgrade-price')]).filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent),allMaxDisabled:rows.filter(e=>e.dataset.maxed==='true').every(e=>e.querySelector('button').disabled)};});
  reports.push({label:width+'x'+height+'-workshop-'+category,...workshop});
  await page.screenshot({path:path.join(evidence,width+'x'+height+'-workshop-'+category+'.png')});
  assert.equal(workshop.outside,false,'workshop viewport bounds');assert.equal(workshop.overflow,false,'workshop horizontal overflow');assert.deepEqual(workshop.small,[],'workshop 44px controls');assert.deepEqual(workshop.clipped,[],'full workshop labels and values fit');assert.ok(workshop.illustrated,'all upgrades have actual colored object artwork');assert.ok(workshop.allMaxDisabled,'maxed upgrades cannot be purchased');
 }
 await page.locator('[data-workshop-category="attack"]').tap();
 for(const multiplier of [1,10,'MAX']){
  const offer=await page.evaluate(multiplier=>{game.upgrades.damage=9;game.gold=100000;window._syncShadow?.();setBuyMultiplier(multiplier);MetaCommand.refresh(true);const info=getBulkUpgradeInfo('damage');return {level:game.upgrades.damage,gold:game.gold,count:info.count,cost:info.totalCost,predicted:UPGRADE_DEFS.damage.getValueText(game.upgrades.damage+info.count)};},multiplier);
  assert.equal(await page.locator('[data-upgrade-row="damage"] .workshop-next').innerText(),offer.predicted,'displayed forecast uses actual bulk count');
  await page.locator('[data-upgrade-row="damage"] [data-upgrade="damage"]').tap();
  const purchased=await page.evaluate(()=>({level:game.upgrades.damage,gold:game.gold,value:UPGRADE_DEFS.damage.getValueText(game.upgrades.damage)}));
  assert.equal(await page.locator('[data-workshop-multiplier="'+multiplier+'"]').getAttribute('aria-pressed'),'true','selected bulk amount stays synchronized');
  assert.equal(purchased.level,offer.level+offer.count,'one touch buys selected amount once');assert.equal(purchased.gold,offer.gold-offer.cost,'one touch debits exact cost once');assert.equal(purchased.value,offer.predicted,'shown value matches actual purchased effect');
 }
 await page.evaluate(()=>{game.gold=100000;game.upgrades.damage=9;window._syncShadow?.();setBuyMultiplier(1);MetaCommand.refresh(true);renderGame();});
 await page.waitForTimeout(200);
 await page.screenshot({path:path.join(evidence,width+'x'+height+'-workshop-preview.png')});
 await page.keyboard.press('Escape');await page.locator('#meta-command-upgrades').waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>document.body.classList.contains('command-workshop-open')),false,'Escape closes workshop');
 assert.equal(await page.evaluate(()=>canvas.width),previousField.width,'closing restores full field');
 for(let i=0;i<2;i++){await page.locator('#meta-command-shelf .command-all-upgrades').tap();await page.locator('.workshop-close').tap();}
 assert.equal(await page.evaluate(()=>canvas.width),previousField.width,'repeated toggles restore full field');
 // Verify the normal HUD paths against a disposable save.
 assert.equal(await page.locator('#meta-command-skills [data-skill-slot]:visible').count(),0,'empty slots stay out of the HUD');
 await page.locator('.command-protocols').tap();
 await page.locator('#meta-center[open]').waitFor();
 assert.ok(await page.locator('#meta-center .meta-slot-grid').isVisible(),'Protokoller opens slot management');
 await page.locator('#meta-center .meta-close').tap();
 await page.locator('#meta-center').waitFor({state:'hidden'});
 await page.evaluate(()=>{
  const result=EndlessOperations.transactMeta('qa:equip-protocol','browser fixture',d=>{
   d.archive.skillSlots[0]='ark';
   return {ok:true};
  });
  if(!result.ok)throw new Error(result.message);
  MetaCommand.refresh(true);
 });
 await page.locator('#meta-command-skills').getByRole('button',{name:'Ark Darbesi · Hazır'}).waitFor();
 await page.locator('.command-raid').tap();
 await page.locator('#meta-center .meta-raid-cue').waitFor();
 assert.equal(await page.locator('#endless-operations[open]').count(),0,'raid stays on its own screen');
 await inspect(page,width+'x'+height+'-raid');
 assert.ok(await page.locator('#meta-center .meta-raid-cue').evaluate(cue=>{
  const rect=cue.getBoundingClientRect();
  const body=cue.closest('.meta-body').getBoundingClientRect();
  return rect.top>=body.top && rect.bottom<=body.bottom;
 }),'the full raid cue is readable without scrolling');
 const event=await page.evaluate(()=>MetaRuntime.eventBriefing());
 assert.equal(event.fight.step,0,'one tap starts the first turn');
 for(const move of await page.evaluate(day=>EndlessBossRush.challenge(day).pattern,event.day)){
  await page.locator('#meta-center [data-move="'+move+'"]').tap();
 }
 assert.equal(await page.evaluate(()=>MetaRuntime.eventBriefing().result),'won');
 const afterRaid=await page.evaluate(()=>{const {parts,rush,owned}=EndlessOperations.read();return {parts,rush,owned};});
 await page.getByRole('button',{name:'Savaşa dön',exact:true}).tap();
 await page.locator('.command-raid').tap();
 await page.getByRole('button',{name:'Savaşa dön',exact:true}).waitFor();
 assert.deepEqual(await page.evaluate(()=>{const {parts,rush,owned}=EndlessOperations.read();return {parts,rush,owned};}),afterRaid,'reopening a finished raid cannot grant another reward');
 await page.getByRole('button',{name:'Savaşa dön',exact:true}).tap();
 await page.locator('#meta-command-shelf .command-all-upgrades').tap();
 await page.locator('[data-workshop-category="prestige"]').tap();
 const beforePrestige=await page.evaluate(()=>game.stats.prestiges);
 await page.locator('.workshop-prestige').getByRole('button',{name:'Prestij yap',exact:true}).tap();
 await page.locator('#confirm-modal:not(.hidden)').waitFor();
 assert.equal(await page.evaluate(()=>game.stats.prestiges),beforePrestige,'opening confirmation does not reset progression');
 await page.evaluate(()=>closeConfirmModal());
 await page.screenshot({path:path.join(evidence,width+'x'+height+'-workshop-prestige.png')});
 // Restore the old collection from the normal landscape controls and use its existing selectors.
 await page.evaluate(()=>{
  game.inventory=['legendary_persona_masks'];game.equippedItems=[];
  game.ownedSkins=['default_cyber','dgdvrn'];
  game.ownedCompanionSkins=['default_tech','origami_crane'];
  window._syncShadow?.();
 });
 await page.locator('.workshop-loadout-links').getByRole('button',{name:'Eşya ve kostüm'}).tap();
 const inventory=page.locator('#upgrade-drawer:not(.-translate-x-full)');
 await inventory.waitFor({state:'visible'});
 assert.equal(await page.locator('#meta-command-upgrades').isVisible(),false);
 await inventory.locator("#inv-panel-gear [onclick=\"toggleEquipItem('legendary_persona_masks')\"]").tap();
 assert.equal(await page.evaluate(()=>game.equippedItems[0]),'legendary_persona_masks');
 await inventory.locator('#inv-sub-skins').tap();
 await inventory.locator("[onclick=\"selectTowerSkin('dgdvrn')\"]").tap();
 assert.equal(await page.evaluate(()=>game.activeSkin),'dgdvrn');
 await inventory.locator('#inv-sub-compskins').tap();
 await inventory.locator("[onclick=\"selectCompanionSkin('origami_crane')\"]").tap();
 assert.equal(await page.evaluate(()=>game.activeCompanionSkin),'origami_crane');
 await inventory.getByRole('button',{name:'Tema seç',exact:true}).tap();
 const themeDialog=page.getByRole('dialog',{name:'Tema Seçimi'});
 await themeDialog.locator('[data-theme="aurora"]').tap();
 assert.equal(await themeDialog.locator('[data-theme="aurora"]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.evaluate(()=>game.settings.activeTheme),'aurora');
 await themeDialog.getByRole('button',{name:'Kapat',exact:true}).tap();
 await inventory.locator('[data-workshop-close]').tap();
 await page.locator('#meta-command-rail').getByRole('button',{name:'Envanter',exact:true}).tap();
 await inventory.locator('#inv-panel-gear').waitFor({state:'visible'});
 await page.screenshot({path:path.join(evidence,width+'x'+height+'-inventory.png')});
 await inventory.locator('[data-workshop-close]').tap();
 await page.getByRole('button',{name:'Ana Menü',exact:true}).tap();
 await page.locator('#mode-main-menu:not(.menu-hidden)').waitFor();
 assert.equal(await page.evaluate(()=>isPaused),true,'returning to main menu pauses the battle');
 await verifyCrateResults(page);
 await verifyAfkCamp(page);
 await verifySeasonPass(page);
 assert.deepEqual(errors,[],'runtime console errors');if(network.length)throw new Error('External layout dependencies failed; screenshots are not visual acceptance: '+network.join(', '));
 }catch(error){failures.push({viewport:width+'x'+height,error:error.message,stack:error.stack,errors,network});await page.screenshot({path:path.join(evidence,width+'x'+height+'-failure.png')}).catch(()=>{});}finally{await context.close();}}
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));fs.writeFileSync(path.join(evidence,'report.json'),JSON.stringify({reports,failures},null,2));}
 if(failures.length)throw new Error(JSON.stringify(failures,null,2));console.log('Mobile meta UI passed at844×390,740×360,1180×820.');}
main().catch(error=>{console.error(error);process.exitCode=1;});
