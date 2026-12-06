'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..');
const output=process.argv[2];
const engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await(engine==='webkit'?webkit:chromium).launch({headless:true,executablePath:engine==='webkit'?process.env.WEBKIT_PATH:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({viewport:{width:568,height:320},hasTouch:true});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
   if(u.origin==='https://cdn.tailwindcss.com'&&process.env.DECK_TAILWIND_PATH)return r.fulfill({contentType:'text/javascript',path:process.env.DECK_TAILWIND_PATH});
   if(u.origin!==origin||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
   return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
  });
  await page.goto(origin+'/index.html');
  await page.locator('#mode-endless-button').tap();
  await page.locator('#meta-command-bar').waitFor({state:'visible'});
  await page.getByText('Günlük ikmal alındı',{exact:true}).first().waitFor({state:'hidden'});
  const cases=[
   {wave:5,id:'tank_boss',stem:'titan',enter:'enter',strike:'strike',hit:'hit',down:'down'},
   {wave:15,id:'ranged_boss',stem:'hiperiyon',enter:'enter',strike:'recoil',hit:'hit',down:'down'},
   {wave:25,id:'speed_boss',stem:'phantom',enter:'enter',strike:'strike',hit:'hit',down:'down'},
   {wave:35,id:'frost_boss',stem:'kryos',enter:'enter',strike:'release',hit:'hit',down:'down'},
   {wave:45,id:'leviathan',stem:'leviathan',enter:'enter',strike:'strike',hit:'hit',down:'down'}
  ];
  for(const spec of cases){
   await page.evaluate(async spec=>{
    isPaused=true;
    const sprites=TowerEnemySpritesV17;
    sprites.preload([spec.id],true);
    await Promise.all([spec.enter,spec.strike,spec.hit,spec.down].filter(Boolean).map(suffix=>{
     const img=new Image();img.src='assets/enemies/v17/boss-poses/'+spec.stem+'-'+suffix+'.webp';return img.decode();
    }));
    resizeCanvas();tower.x=canvas.width/2;tower.y=canvas.height/2;
    game.wave=game.highestWave=spec.wave;game.bossRetryWave=0;game.holdWave=false;game.settings.showRange=false;
    game.upgrades.range=25; tower.hp=tower.maxHp;
    enemies=[];projectiles=[];resetSectorBoss();_syncShadow();
    window.lifeCycleBirth=performance.now();ensureSectorBoss();
    const boss=enemies[0];
    if(enemies.length!==1||boss?.subType!==spec.id)throw Error('real Endless boss required: '+spec.id);
    boss.x=tower.x-106;boss.y=tower.y+12;
    boss.stopDistOverride=145;
    clearBattleNotices();rings=[];particles=[];floatingTexts=[];
    window.probeLifecycle=(which,now=performance.now(),e=boss)=>{
     const c=document.createElement('canvas').getContext('2d');
     const paths=[];
     c.drawImage=im=>paths.push(im?.src||'');
     if(which==='wreck')sprites.drawBossWreck(c,now); else sprites.renderPreferred(c,e,tower.x,tower.y,now);
     return paths.find(src=>src.includes('/boss-poses/'))||paths.at(-1)||'';
    };
    updateHUD();MetaCommand.refresh(true);renderGame();
   },spec);
   const matches=(src,suffix)=>assert(src.endsWith(spec.stem+'-'+suffix+'.webp'),spec.id+' '+suffix+' actual: '+src);
   if(spec.enter){
    await page.waitForFunction(stem=>probeLifecycle('body',lifeCycleBirth+100).endsWith(stem+'-enter.webp'),spec.stem);
    await page.screenshot({path:path.join(output,engine+'-'+spec.stem+'-arrival.png')});
   }
   const attack=await page.evaluate(spec=>{
    const b=enemies[0],x=b.x,sourceHp=tower.hp;
    b.hitFlash=0;
    if(spec.id==='tank_boss'){
     b.duelRockWindup=.01;tickTitanBoulder(b,.03,102,getTowerRange());
    } else if(spec.id==='speed_boss'){
     b.duelDashWindup=.01;stepEnemyDash(b,.03,true);
    } else {
     b.attackCooldown=.01;
     isPaused=false;updateGame(.03);isPaused=true;
    }
    const actual=spec.id==='speed_boss'?b.x>x:projectiles.some(p=>p.fromEnemy&&(p.isBossAttack||p.duelBoulder));
    MetaCommand.refresh(true);renderGame();
    return {actual,body:probeLifecycle('body'),sourceHp};
   },spec);
   assert(attack.actual,'real attack '+spec.id);
   matches(attack.body,spec.strike);
   await page.screenshot({path:path.join(output,engine+'-'+spec.stem+'-strike.png')});
   if(spec.hit){
    matches(await page.evaluate(()=>{dealDamageToEnemy(enemies[0],2);renderGame();return probeLifecycle('body');}),spec.hit);
    await page.screenshot({path:path.join(output,engine+'-'+spec.stem+'-impact.png')});
   }
   const defeat=await page.evaluate(spec=>{
    const b=enemies[0],before=game.stats.bossKills;
    dealDamageToEnemy(b,b.maxHp*30);
    const now=performance.now(),wreck=probeLifecycle('wreck',now);
    MetaCommand.refresh(true);renderGame();
    return {wave:game.wave,kills:game.stats.bossKills-before,wreck,canvas:canvas.toDataURL('image/png'),expired:probeLifecycle('wreck',now+800),stillAlive:enemies.includes(b)};
   },spec);
   assert.deepEqual([defeat.wave,defeat.kills,defeat.expired,defeat.stillAlive],[spec.wave+1,1,'',false]);
   matches(defeat.wreck,spec.down);
   await page.screenshot({path:path.join(output,engine+'-'+spec.stem+'-defeat.png')});
  }
  assert.deepEqual(errors,[]);
  console.log(engine+' 568×320: five real boss attacks and five defeat transitions passed; all five authored entrance and impact poses passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
