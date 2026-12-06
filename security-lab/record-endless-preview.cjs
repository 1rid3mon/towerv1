'use strict';
// Run in an isolated Chromium guest with a disclosed Wave 19 test checkpoint.
// TRIAL=1 accelerates only the preflight simulation; without it, recording is real-time.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const { chromium }=require('playwright');
const root=path.resolve(__dirname,'..'),origin='https://appassets.androidplatform.net';
const out=process.argv[2]||'/tmp/lost-signal-boss-record';
const trial=process.env.TRIAL==='1';
const ext={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try {
  const context=await browser.newContext({viewport:{width:960,height:540},hasTouch:true});
  await context.route('**/*',r=>{
   const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
   if(u.origin==='https://cdn.tailwindcss.com')return r.fulfill({path:process.env.DECK_TAILWIND_PATH,contentType:'text/javascript'});
   if(u.origin!==origin||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
   return r.fulfill({path:f,contentType:ext[path.extname(f)]||'application/octet-stream'});
  });
  const page=await context.newPage();
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.goto(origin+'/index.html');
  await page.locator('#mode-endless-button').tap();
  await page.locator('#meta-command-bar').waitFor({state:'visible'});
  await page.getByText('Günlük ikmal alındı',{exact:true}).first().waitFor({state:'hidden'});
  await page.evaluate((trial)=>{
   // Prepare one disposable checkpoint BEFORE the recording begins. Thereafter game logic alone plays.
   isPaused=true;resizeCanvas();tower.x=canvas.width/2;tower.y=canvas.height/2;
   game.wave=game.highestWave=19;game.bossRetryWave=0;game.holdWave=false;
   game.waveKills=0;game.waveTargetKills=endlessWaveKillQuota(19);game.settings.showRange=false;
   Object.assign(game.upgrades,{damage:31,attackSpeed:25,range:23,maxHp:40,hpRegen:17,armor:26,shield:35,critChance:11});
   tower.maxHp=getTowerMaxHp();tower.hp=tower.maxHp;
   tower.maxShield=getTowerMaxShield(); tower.shield=tower.maxShield;
   gameSpeed=1;isDefeated=false;spawnTimer=0;enemies=[];projectiles=[];
   resetSectorBoss();_syncShadow();clearBattleNotices();rings=[];particles=[];floatingTexts=[];
   updateHUD();MetaCommand.refresh(true);renderGame();
   window.recordWaveMilestones=[];
   if(!trial){
    let w=19;
    setInterval(()=>{if(game.wave!==w){w=game.wave;recordWaveMilestones.push([w,performance.now()]);}},100);
   }
  },trial);
  if(trial){
   console.log(await page.evaluate(()=>{
    const samples=[];isPaused=false;
    for(let i=0;i<1800;i++){updateGame(.05);if(i%100===0||game.wave>20)samples.push([i*.05,game.wave,game.waveKills,game.waveTargetKills,tower.hp,tower.maxHp,enemies.find(e=>e.type==='boss')?.hp||0]);if(game.wave>20)break;}
    return samples;
   }));return;
  }
  fs.mkdirSync(out,{recursive:true});
  const devtools=await context.newCDPSession(page);
  // Screencast captures only the rendered browser page, no menus or overlays added in post.
  const frames=[];
  devtools.on('Page.screencastFrame',async e=>{
   await devtools.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});
   frames.push({data:e.data,ts:e.metadata.timestamp});
  });
  await devtools.send('Page.startScreencast',{format:'jpeg',quality:91,maxWidth:960,maxHeight:540,everyNthFrame:2});
  await page.evaluate(()=>{window.recordStart=performance.now();isPaused=false;syncPlaybackControls();});
  await page.waitForFunction(()=>game.wave===21&&game.stats.bossKills>0,null,{timeout:95000});
  await new Promise(resolve=>setTimeout(resolve,5000));
  await devtools.send('Page.stopScreencast');
  const result=await page.evaluate(()=>({wave:game.wave,bossWins:game.stats.bossKills,milestones:recordWaveMilestones.map(([w,t])=>[w,(t-recordStart)/1000])}));
  assert.deepEqual(errors,[]);assert.equal(result.bossWins,1);
  assert(frames.length>=400);
  const index=[];
  frames.forEach((frame,i)=>{
   const f=path.join(out,String(i).padStart(5,'0')+'.jpg');
   fs.writeFileSync(f,Buffer.from(frame.data,'base64'));
   index.push([f,frame.ts]);
  });
  fs.writeFileSync(path.join(out,'frames.json'),JSON.stringify(index));
  fs.writeFileSync(path.join(out,'run.json'),JSON.stringify(result));
  console.log(result,frames.length);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
