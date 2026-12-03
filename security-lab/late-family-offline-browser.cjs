/* Late waves on the staged web payload: real enemy creation and movement, no live account. */
'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium,webkit}=require('playwright');
const stage=path.resolve(process.argv[2]), baseline=path.resolve(process.argv[3]), evidence=process.argv[4];
const origin='https://appassets.androidplatform.net', wk=process.env.BROWSER_ENGINE==='webkit';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
async function run(browser,root,width,height,before){
 const c=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR',reducedMotion:width<height?'reduce':'no-preference'});
 try{
  const p=await c.newPage(), errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname);
   if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
   return r.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
  });
  await p.goto(origin+'/index.html');
  await p.locator('#mode-main-menu button[onclick*=endless]').tap();
  await p.waitForFunction(()=>window.MetaRuntime?.pending().length===0 || document.querySelector('#meta-center[open]'));
  const notice=p.locator('#meta-center[open] .meta-close');
  for(let i=0;i<4 && await notice.isVisible();i++)await notice.tap();
  await p.evaluate(()=>{
   if(!isPaused)togglePause();
   game.settings.showRange=false;game.settings.showDamageText=false;
   const draw=CanvasRenderingContext2D.prototype.drawImage;
   window.waveArtCounts={};
   CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
    const out=draw.call(this,img,...args);
    if(this.canvas===canvas) {
     const source=(img?.src||img?.dataset?.enemySpriteSource||'').match(/\/(gemini|studio)\/(pulse|bubble|butterfly|candy)\.webp$/);
     if(source){ const key=source[1]+'/'+source[2];window.waveArtCounts[key]=(window.waveArtCounts[key]||0)+1; }
    }
    return out;
   };
  });
  const samples=[];
  for(const [wave,theme,ids] of [[61,'space',['pulse']],[101,'desert',['bubble','butterfly','candy']]]){
   const seed=await p.evaluate(({wave,theme,ids})=>{
    game.wave=game.highestWave=wave;game.holdWave=false;game.waveKills=0;
    game.settings.activeTheme=theme;
    enemies=[];projectiles=[];particles=[];rings=[];clearBattleNotices();resetSectorBoss();_syncShadow();
    const locked=new Map(), orig=Math.random;
    try{
     for(let i=0;i<120&&locked.size<ids.length;i++){
      const rolls=[(i%20)/20,[.71,.37,.08][i%3],.94,.52,.55,.61];
      Math.random=()=>rolls.shift()??.63;
      spawnEnemy(false);
      const e=enemies.at(-1);
      if(ids.includes(e.variantId)&&!locked.has(e.variantId))locked.set(e.variantId,e);
     }
    }finally{Math.random=orig;}
    if(locked.size!==ids.length)throw Error('Real waves did not yield '+ids+'; got '+[...locked.keys()]);
    enemies=ids.map(id=>locked.get(id));
    const spread=canvas.width<canvas.height?canvas.width*.28:Math.min(152,canvas.height*.41);
    enemies.forEach((e,i)=>{
     const a=ids.length===1 ? -.85 : -Math.PI*.93+i*Math.PI*.72;
     e.x=tower.x+Math.cos(a)*spread;e.y=tower.y+Math.sin(a)*spread;e.animPhase=.35;
    });
    _syncShadow();MetaCommand.refresh(true);updateHUD();
    return enemies.map(e=>[e.variantId,e.type,e.radius,e.hp,e.dmg,e.gold,e.speed,e.isRanged,e.attackInterval,e.projSpeed]);
   },{wave,theme,ids});
   const prefix=before?'gemini':'studio';
   await p.waitForFunction(({prefix,ids})=>ids.every(id=>window.waveArtCounts[prefix+'/'+id]>0),{prefix,ids});
   const sampled=await p.evaluate(()=>{
    window.waveArtCounts={};
    const original=enemies.map(e=>[e.x,e.y,e.hp,e.radius,e.attackCooldown,e.animPhase]);
    renderGame();
    const unchanged=JSON.stringify(original)===JSON.stringify(enemies.map(e=>[e.x,e.y,e.hp,e.radius,e.attackCooldown,e.animPhase]));
    const art={...window.waveArtCounts};
    const reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    const motion=enemies.map(e=>TowerEnemyMotionV17.frame(e,1530));
    const runner=enemies.find(e=>e.type==='runner');
    let approach=null;
    if(runner){
     const old=Math.hypot(tower.x-runner.x,tower.y-runner.y);
     isPaused=false;
     updateGame(1/60);
     isPaused=true;
     approach=old-Math.hypot(tower.x-runner.x,tower.y-runner.y);
    }
    return {unchanged,art,reduced,motion,approach};
   });
   assert.ok(sampled.unchanged,'drawing cannot mutate enemy state');
   assert.deepEqual(sampled.art,Object.fromEntries(ids.map(id=>[prefix+'/'+id,1])),'one composition per visible body');
   if(sampled.reduced)for(const m of sampled.motion)assert.deepEqual([m.bob,m.tilt,m.scale],[0,0,1]);
   if(wave===101)assert.ok(sampled.approach>0,'runner advances in the live engine');
   samples.push({seed,motion:sampled.motion,approach:sampled.approach});
   if(evidence&&!wk){
    fs.mkdirSync(evidence,{recursive:true});
    await p.addStyleTag({content:'#meta-radio {visibility:hidden}'});
    await p.screenshot({path:path.join(evidence,`${before?'before':'after'}-${width}-wave${wave}.png`),animations:'disabled'});
   }
  }
  assert.deepEqual(errors,[]);
  return samples;
 }finally{await c.close();}
}
(async()=>{
 const browser=await(wk?webkit:chromium).launch({headless:true,executablePath:wk?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[390,780],[844,390]]){
   const old=await run(browser,baseline,width,height,true);
   const fresh=await run(browser,stage,width,height,false);
   assert.deepEqual(fresh,old,'same spawned stats and motion on the old and new art');
   console.log('PASS real waves 61/101; four sprites, identical enemy stats and movement',wk?'WebKit':'Chromium',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
