'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const stage=path.resolve(process.argv[2]), output=path.resolve(process.argv[3]);
const origin='https://appassets.androidplatform.net';
const wk=process.env.BROWSER_ENGINE==='webkit';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await(wk?webkit:chromium).launch({headless:true,executablePath:wk?undefined:process.env.CHROMIUM_PATH});
 try {
  for(const [width,height] of [[568,320],[844,390]]) for(const baseline of [true,false]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,reducedMotion:width===568?'reduce':'no-preference'});
   try {
    const page=await context.newPage(),errors=[],art=new Set();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.ok())art.add(new URL(r.url()).pathname);});
    await page.route('**/*',route=>{
     const u=new URL(route.request().url()),f=path.resolve(stage,'.'+u.pathname);
     if(u.origin!==origin||!f.startsWith(stage+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return route.abort();
     return route.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
    });
    await page.goto(origin+'/index.html'+(baseline?'?enemyArt=baseline':''));
    await page.locator('#mode-endless-button').tap();
    await page.locator('#meta-command-bar').waitFor({state:'visible'});
    await page.evaluate(()=>{
     isPaused=true;
     game.wave=5; game.highestWave=5;game.settings.showRange=false;
     enemies=[];projectiles=[];resetSectorBoss();_syncShadow();ensureSectorBoss();
     const boss=enemies[0];
     if(enemies.length!==1||boss.subType!=='tank_boss')throw Error('real first duel expected');
     boss.x=tower.x+Math.min(125,canvas.width*.23);boss.y=tower.y+15;
     boss.duelRockWindup=0;
     clearBattleNotices();rings=[];particles=[];
     updateHUD();MetaCommand.refresh(true);renderGame();
    });
    await page.waitForFunction(()=>TowerEnemySpritesV17.renderPreferred(document.createElement('canvas').getContext('2d'),enemies[0],tower.x,tower.y,performance.now()));
    assert.equal(art.has('/assets/enemies/v17/dustworks/tank_boss.webp'),!baseline);
    const card=page.locator('#signal-sector-boss');
    await page.evaluate(()=>{enemies[0].duelRockWindup=.45;MetaCommand.refresh(true);renderGame();});
    if(!baseline) {
     await page.waitForFunction(()=>{
      const probe=document.createElement('canvas').getContext('2d');
      let used=false;
      probe.drawImage=(image)=>{ if(image?.src?.endsWith('/dustworks/titan-charge.webp'))used=true; };
      TowerEnemySpritesV17.renderPreferred(probe,enemies[0],tower.x,tower.y,performance.now());
      return used;
     });
     assert.ok(art.has('/assets/enemies/v17/dustworks/titan-charge.webp'));
    }

    await card.locator('[data-threat=boulder]').waitFor();
    await page.evaluate(()=>renderGame());
    await page.screenshot({path:path.join(output,(wk?'webkit':'chromium')+'-'+width+'-'+(baseline?'before':'after')+'.png')});
    await page.evaluate(()=>{
     const boss=enemies[0];
     boss.duelRockWindup=0;boss.attackCooldown=.35;
     boss.x=tower.x+8;boss.y=tower.y;MetaCommand.refresh(true);renderGame();
    });
    await card.locator('[data-threat=contact]').waitFor();
    await page.evaluate(()=>{enemies[0].x=tower.x+170;MetaCommand.refresh(true);});
    assert.equal(await card.locator('[data-threat]').count(),0);
    assert.deepEqual(errors,[]);
    console.log(wk?'WebKit':'Chromium',width,baseline?'baseline':'painted','PASS');
   }finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
