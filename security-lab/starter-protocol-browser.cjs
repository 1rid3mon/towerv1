/* Real Archive UI, offline web payload, disposable run. */
const {chromium,webkit}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.'),origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
(async()=>{
 const web=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (web?webkit:chromium).launch({headless:true,executablePath:web?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[568,320],[390,780]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true});
   await page.route('**/*',r=>{const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname);
    return url.origin===origin&&file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()
     ?r.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'}):r.abort();
   });
   await page.goto(origin+'/index.html');
   await page.locator('#mode-main-menu button[onclick="enterGameMode(\'endless\')"]').tap();
   await page.evaluate(()=>{if(!isPaused)togglePause();MetaUI.open('skills');});
   const panel=page.locator('#meta-center[open]');
   assert.equal(await panel.locator('[data-starter-skill]').count(),0);
   assert.equal(await page.evaluate(()=>MetaRuntime.action('starterProtocol',{id:'ark'}).ok),false);
   await panel.locator('.meta-close').tap();
   await page.evaluate(()=>{
    game.wave=5;game.highestWave=5;game.holdWave=false;enemies=[];projectiles=[];
    resetSectorBoss(); window._syncShadow(); ensureSectorBoss();
    const boss=enemies.find(e=>e.type==='boss');
    dealDamageToEnemy(boss,boss.maxHp*5);
    if(game.wave!==6)throw Error('real Titan must be defeated');
    MetaUI.open('skills');
   });
   assert.equal(await panel.locator('[data-starter-skill]').count(),3);
   const before=await page.evaluate(()=>MetaRuntime.getState().currencies);
   await panel.locator('[data-starter-skill=ark]').tap();
   const picked=await page.evaluate(()=>{const s=MetaRuntime.getState();return [s.salvage.starterProtocol,s.archive.skills.ark.level,s.archive.skillSlots[0],s.currencies];});
   assert.deepEqual(picked,['ark',1,null,before]);
   assert.equal(await panel.locator('[data-starter-skill]').count(),0);
   await panel.locator('.meta-detail-actions').getByRole('button',{name:'Tak',exact:true}).tap();
   assert.equal(await page.evaluate(()=>MetaRuntime.getState().archive.skillSlots[0]),'ark');
   await panel.locator('.meta-close').tap();
   // Complete three successive sector finales without opening or accepting any choice.
   // Seed only the checkpoint for speed; spawn and kill the actual solo boss.
   await page.evaluate(()=>{if(isPaused)togglePause();});
   for(const checkpoint of [10,20,30]){
    await page.evaluate(wave=>{
     game.wave=wave;game.highestWave=wave;game.holdWave=false;enemies=[];projectiles=[];
     resetSectorBoss();window._syncShadow();ensureSectorBoss();
     if(enemies.length!==1||enemies[0].type!=='boss')throw Error('sector should start with a solo boss');
     const boss=enemies[0];
     dealDamageToEnemy(boss,boss.maxHp*10);
    },checkpoint);
    await page.waitForFunction(wave=>game.wave===wave+1,checkpoint);
    assert.equal(await page.locator('#endless-tactics').count(),0,'no repeating tactics screen');
    assert.equal(await panel.count(),0,'sector rewards may not force open the Archive');
    assert.equal(await page.evaluate(()=>isPaused),false,'the next sector must stay unpaused');
    await page.waitForFunction(()=>enemies.some(e=>e.type!=='boss'),null,{timeout:10000});
   }
   await page.reload();await page.waitForFunction(()=>window.MetaRuntime?.getState().salvage?.starterProtocol==='ark');
   assert.equal(await page.evaluate(()=>MetaRuntime.action('starterProtocol',{id:'shield'}).ok),false);
   console.log('PASS real Titan / starter pick / equip / three automatic sector transitions / reload',web?'WebKit':'Chromium',width,height);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
