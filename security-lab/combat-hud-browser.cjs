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
 await page.goto(origin+'/index.html');
 await p('#mode-endless-button').tap();
 const landscape=width>height;
 if(landscape)await p('#meta-command-bar').waitFor({state:'visible'});
 await page.evaluate(()=>{
  if(!isPaused)togglePause();
  game.gold=2400;window._syncShadow();setBuyMultiplier(1);
  if(typeof clearBattleNotices==='function')clearBattleNotices();
  tower.maxHp=100;tower.hp=75;tower.maxShield=50;tower.shield=23;
  updateHUD();MetaCommand.refresh(true);
 });
 if(landscape){
  assert.equal(await p('#signal-wave-title').innerText(),'Dalga 1');
  assert.equal(await p('#signal-health-label').innerText(),'75/100');
  assert.equal(await p('#signal-shield-label').innerText(),'23/50');
  assert.equal(await p('#signal-shield-fill').evaluate(e=>e.style.width),'46%');
  assert.ok(await p('#signal-health-label').evaluate(e=>e.getBoundingClientRect().right<=e.closest('.signal-health').getBoundingClientRect().right));
 } else {
  assert.equal(await p('#ui-hp-text').innerText(),'75 / 100');
  assert.match(await p('#ui-shield-text').innerText(),/23\s*\/\s*50/);
 }
 await page.screenshot({path:path.join(folder,width+'-battle.png')});
 if(landscape){
  await p('#meta-command-shelf .command-all-upgrades').tap();
  await p('#meta-command-upgrades').waitFor({state:'visible'});
 } else {
  await p('header button[onclick="toggleUpgradeDrawer()"]').tap();
  await p('#upg-btn-damage').waitFor({state:'visible'});
 }
 const offerUi=landscape?p('.workshop-card[data-upgrade-row=damage]'):p('#upg-btn-damage').locator('..');
 const refs=landscape?{next:'.workshop-next',now:'.workshop-current',price:'.command-upgrade-price span',btn:'[data-upgrade=damage]'}:
  {next:'#upg-next-damage',now:'#upg-val-damage',price:'#upg-cost-damage',btn:'#upg-btn-damage'};
 const switchCount=async n=>p(landscape?'[data-workshop-multiplier="'+n+'"]':'#mult-'+String(n)).tap();
 let offer;
 for(const n of [1,10,'MAX']){
  await switchCount(n);
  offer=await page.evaluate(()=>{
   const d=UPGRADE_DEFS.damage, level=game.upgrades.damage,o=getBulkUpgradeInfo('damage');
   return {from:d.getValueText(level),to:d.getValueText(Math.min(d.maxLevel,level+o.count)),price:formatNumber(o.totalCost),
    count:o.count,gold:game.gold,debit:o.totalCost,canAfford:o.canAfford,level};
  });
  assert.equal(await offerUi.locator(refs.now).innerText(),offer.from);
  assert.equal(await offerUi.locator(refs.next).innerText(),offer.to);
  assert.equal((await offerUi.locator(refs.price).innerText()).replace('🪙','').trim(),offer.price);
 }
 assert.ok(offer.canAfford);
 await page.screenshot({path:path.join(folder,width+'-workshop.png')});
 await offerUi.locator(refs.btn).tap();
 assert.deepEqual(await page.evaluate(()=>[game.gold,game.upgrades.damage]),[offer.gold-offer.debit,offer.level+offer.count]);
 if(landscape) await page.keyboard.press('Escape');
 else await p('#upgrade-drawer [data-workshop-close]').tap();
 if(landscape) {
  await page.evaluate(()=>{game.wave=10;game.highestWave=10;game.waveKills=0;enemies=[];_syncShadow();resetSectorBoss();spawnEnemy(false);updateHUD();MetaCommand.refresh(true)});
  assert.equal(await p('#signal-wave-title').innerText(),'Dalga 10');
  assert.equal(await p('#signal-wave-meter').getAttribute('data-duel'),'true');
  await page.screenshot({path:path.join(folder,width+'-boss.png')});
  await page.evaluate(()=>{triggerTowerDefeat();recoverFromDefeat();updateHUD();MetaCommand.refresh(true)});
  assert.equal(await p('#signal-wave-title').innerText(),'Dalga 8');
  assert.equal(await p('#command-boss-retry').isVisible(),true);
  assert.equal(await page.evaluate(()=>game.bossRetryWave),10);
 }
 assert.deepEqual(errors,[]);
 console.log(chrome?'chromium':'webkit',width,height,'PASS');
 await page.close();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
