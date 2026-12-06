'use strict';
// Fixture places live Endless boss state in reach and runs the real volley path.
// Screenshots through live renderGame are browser emulation, not device footage.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..'), out=process.argv[2], useWebKit=process.env.BROWSER_ENGINE==='webkit';
const origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const engine=useWebKit?'webkit':'chromium';
 const browser=await(useWebKit?webkit:chromium).launch({headless:true,executablePath:useWebKit?process.env.WEBKIT_PATH:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({viewport:{width:568,height:320},hasTouch:true});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',route=>{
   const u=new URL(route.request().url()),f=path.resolve(root,'.'+u.pathname);
   if(u.origin==='https://cdn.tailwindcss.com'&&process.env.DECK_TAILWIND_PATH)return route.fulfill({contentType:'text/javascript',path:process.env.DECK_TAILWIND_PATH});
   if(u.origin!==origin||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return route.abort();
   return route.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
  });
  await page.goto(origin+'/index.html');
  await page.locator('#mode-endless-button').tap();
  await page.locator('#meta-command-bar').waitFor({state:'visible'});
  await page.getByText('Günlük ikmal alındı',{exact:true}).first().waitFor({state:'hidden'});
  for(const [wave,kind,stem,release,threat] of [[15,'ranged_boss','hiperiyon','recoil','cannon'],[35,'frost_boss','kryos','release','frost']]){
   await page.evaluate(({wave,kind})=>{
    isPaused=true;
    resizeCanvas(); tower.x=canvas.width/2; tower.y=canvas.height/2;
    game.wave=wave;game.highestWave=wave;game.settings.showRange=false;
    enemies=[];projectiles=[];resetSectorBoss();_syncShadow();ensureSectorBoss();
    const boss=enemies[0];
    if(enemies.length!==1||boss.subType!==kind)throw Error('Expected one real '+kind+' duel');
    boss.x=tower.x+Math.min(88,getTowerRange()-22);boss.y=tower.y-16;
    boss.duelAttackInRange=true;boss.attackCooldown=.07;
    if(kind==='ranged_boss')boss.v12Combat.artilleryWindup=.04;
    clearBattleNotices();rings=[];particles=[];floatingTexts=[];
    window.probeBossArt=now=>{
     const probe=document.createElement('canvas').getContext('2d');
     let used='';
     probe.drawImage=image=>{used=image?.src||used;};
     TowerEnemySpritesV17.renderPreferred(probe,enemies[0],tower.x,tower.y,now);
     return used;
    };
    updateHUD();MetaCommand.refresh(true);renderGame();
   },{wave,kind});
   await page.waitForFunction(stem=>probeBossArt(performance.now()).endsWith(stem+'-windup.webp'),stem);
   await page.locator('#signal-sector-boss [data-threat='+threat+']').waitFor();
   await page.evaluate(()=>renderGame());
   await page.screenshot({path:path.join(out,engine+'-'+stem+'-windup.png')});
   await page.waitForFunction(async({stem,release})=>{
    const img=new Image();img.src='assets/enemies/v17/boss-poses/'+stem+'-'+release+'.webp';
    return img.complete&&img.naturalWidth>0;
   },{stem,release});
   const result=await page.evaluate(()=>{
    isPaused=false;
    updateGame(.08);
    isPaused=true;
    const now=performance.now(), live=probeBossArt(now), later=probeBossArt(now+500);
    MetaCommand.refresh(true); renderGame();
    return {live,later,shots:projectiles.filter(p=>p.fromEnemy&&p.isBossAttack).length};
   });
   assert(result.shots>0,'real volley spawned');
   assert(result.live.endsWith(stem+'-'+release+'.webp'),JSON.stringify(result));
   assert(result.later.endsWith(kind+'.webp'),'returns to idle art after release');
   await page.screenshot({path:path.join(out,engine+'-'+stem+'-volley.png')});
  }
  assert.deepEqual(errors,[]);
  console.log(engine,'568×320: Hiperiyon and Kryos windup → weapon release → idle PASS');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
