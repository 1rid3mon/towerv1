/* Real requestAnimationFrame loop, renderer and game logic. Headless host, not device FPS.
   Pass a staged offline asset root. No external requests or real user data. */
'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),origin='https://appassets.androidplatform.net';
const wk=process.env.BROWSER_ENGINE==='webkit', samples=Number(process.env.FRAME_SAMPLES)||130;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const denseCount=Number(process.env.FRAME_DENSE_COUNT||32), dpr=Number(process.env.FRAME_DPR||2);
const diagnostic=process.env.FRAME_DIAGNOSTIC||'normal';
assert.ok(['normal','simulation-only'].includes(diagnostic),'known diagnostic mode');
assert.ok(Number.isFinite(dpr)&&dpr>=1&&dpr<=3,'bounded device scale factor');
assert.ok(Number.isInteger(denseCount)&&denseCount>=16&&denseCount<=64,'bounded dense count');
const cases={ordinary:{wave:11,count:7,theme:'aurora'},dense:{wave:101,count:denseCount,theme:process.env.FRAME_DENSE_THEME||'cengiz'},boss:{wave:35,count:1,theme:'aurora'}};
const compare=process.env.FRAME_COMPARE_RENDER ? path.resolve(process.env.FRAME_COMPARE_RENDER) : null;
async function scenario(browser,viewport,name,run,variant){
 const config=cases[name];
 const c=await browser.newContext({viewport,hasTouch:true,locale:'tr-TR',deviceScaleFactor:dpr});
 try{
  const p=await c.newPage(),errors=[];
  let candidateLoads=0;
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname);
   if(u.origin===origin && u.pathname==='/render.js' && variant==='candidate'){
    candidateLoads++;return r.fulfill({path:compare,contentType:mime['.js']});
   }
   if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
   return r.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
  });
  await p.goto(origin+'/index.html');
  await p.locator('#mode-main-menu button[onclick*=endless]').tap();
  await p.waitForFunction(()=>window.MetaRuntime?.pending().length===0 || document.querySelector('#meta-center[open]'));
  const close=p.locator('#meta-center[open] .meta-close');
  for(let i=0;i<4 && await close.isVisible();i++)await close.tap();
  const result=await p.evaluate(async({name,config,samples,diagnostic})=>{
   if(!isPaused)togglePause();
   game.wave=game.highestWave=config.wave;game.holdWave=false;game.waveKills=0;game.settings.activeTheme=config.theme;
   // Seed normal late-game durability instead of timing the intentional defeat/24 Hz overlay.
   game.upgrades.maxHp=name==='dense'?(config.count>32?450:185):name==='boss'?75:18;
   tower.hp=tower.maxHp=getTowerMaxHp();
   window._syncShadow?.();enemies=[];projectiles=[];particles=[];rings=[];resetSectorBoss();clearBattleNotices();
   const cols=[.81,.7,.36,.05,.49,.91];
   const rng=Math.random;
   const originalUpdate=updateGame, originalDraw=renderGame;
   let initial=[];
   try{
    if(name==='boss'){
     ensureSectorBoss();
     if(enemies.length!==1||enemies[0].subType!=='frost_boss')throw Error('expected sole Kryos boss');
     enemies[0].x=tower.x+Math.min(canvas.width*.32,160);
     enemies[0].y=tower.y-30;
    }else{
     for(let i=0;i<config.count;i++){
      const values=[i/config.count,cols[i%cols.length],.65,.16,.82,.21];
      Math.random=()=>values.shift()??.57;
      spawnEnemy(false);
      const e=enemies.at(-1);
      // Seed the outer field with real runtime enemies. No stat changes.
      const theta=i*2.39996323;
      const radius=Math.min(canvas.width,canvas.height)*(.32+(i%4)*.028);
      e.x=tower.x+Math.cos(theta)*radius;e.y=tower.y+Math.sin(theta)*radius;
      // A crowded board with wounded units reflects ongoing damage, and exercises their bars.
      if(name==='dense'&&i%4!==0)e.hp*=.28+(i%9)*.064;
     }
    }
    initial=enemies.map(e=>({e,x:e.x,y:e.y}));
    await Promise.all([document.fonts.ready,new Promise(r=>setTimeout(r,360))]);
    const next=()=>new Promise(r=>requestAnimationFrame(r));
    const newTrack=()=>({step:[],draw:[],interval:[],drawInterval:[],counts:[],shots:[],defeat:0});
    let record, prevFrame, prevDraw;
    updateGame=function(...args){
     const t=performance.now();try{return originalUpdate(...args)}finally{
      if(record){record.step.push(performance.now()-t);record.counts.push(enemies.length);record.shots.push(projectiles.length);if(isDefeated)record.defeat++;}
     }
    };
    renderGame=function(...args){
     const t=performance.now();
     try{if(diagnostic==='normal')return originalDraw(...args)}finally{
      if(record){
       record.draw.push(performance.now()-t);
       if(prevDraw!=null)record.drawInterval.push(t-prevDraw);
       prevDraw=t;
      }
     }
    };
    togglePause();
    for(let i=0;i<14;i++)await next();
    record=newTrack();
    for(let i=0;i<samples;i++){
     const ts=await next();
     if(prevFrame!=null)record.interval.push(ts-prevFrame);
     prevFrame=ts;
    }
    const row=record;
    record=null;
    const pct=(a,q)=> {
     const sorted=a.slice().sort((x,y)=>x-y);
     return +(sorted[Math.max(0,Math.ceil(sorted.length*q)-1)]??-1).toFixed(2);
    };
    return {name,diagnostic,wave:config.wave,theme:activeOwnedTheme(),viewport:[innerWidth,innerHeight],devicePixelRatio,
     defeatSteps:row.defeat,countStart:initial.length,count50:pct(row.counts,.5),maxFoes:Math.max(...row.counts),maxShots:Math.max(...row.shots),
     moved:initial.some(({e,x,y})=>!enemies.includes(e)||Math.hypot(e.x-x,e.y-y)>2),
     madeSteps:row.step.length,madeDraws:row.draw.length,
     step50:pct(row.step,.50),step95:pct(row.step,.95),draw50:pct(row.draw,.5),draw95:pct(row.draw,.95),
     raf50:pct(row.interval,.50),raf95:pct(row.interval,.95),drawGap95:pct(row.drawInterval,.95),
     rafOver25:row.interval.filter(t=>t>25).length,drawOver25:row.drawInterval.filter(t=>t>25).length};
   }finally{
    Math.random=rng;updateGame=originalUpdate;renderGame=originalDraw;
    if(!isPaused)togglePause();
   }
  },{name,config,samples,diagnostic});
  assert.equal(result.theme,config.theme);
  assert.equal(result.countStart,config.count);
  if(name==='dense')assert.ok(result.count50>=Math.floor(config.count*.7),'dense actors remain live for the sample');
  assert.ok(result.moved && result.madeSteps>=samples*.8 && result.madeDraws>samples*.2,JSON.stringify(result));
  assert.equal(result.defeatSteps,0,'active combat must fill the sample');
  assert.ok(result.maxShots>0,'runtime produced real projectiles');
  assert.deepEqual(errors,[]);
  assert.equal(candidateLoads,variant==='candidate'?1:0,'A/B sample used the expected renderer');
  console.log(JSON.stringify({engine:wk?'webkit':'chromium',run,variant,...result}));
 }finally{await c.close()}
}
(async()=>{
 assert.ok(fs.existsSync(path.join(root,'qa/offline.js')),'staged offline game required');
 if(compare) assert.ok(fs.statSync(compare).isFile(),'candidate renderer must exist');
 const b=await(wk?webkit:chromium).launch({headless:true,executablePath:wk?undefined:process.env.CHROMIUM_PATH});
 try{
  const views=[{width:390,height:780},{width:844,height:390}].filter(v=>!process.env.FRAME_WIDTH||v.width===Number(process.env.FRAME_WIDTH));
  const names=(process.env.FRAME_LIVE_SCENES||'ordinary,dense,boss').split(',');
  for(let i=1;i<=Number(process.env.FRAME_ROUNDS||2);i++)
   for(const variant of compare?['baseline','candidate','candidate','baseline']:['baseline'])
    for(const viewport of views)for(const name of names)await scenario(b,viewport,name,i,variant);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
