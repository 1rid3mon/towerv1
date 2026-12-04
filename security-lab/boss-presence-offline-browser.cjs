/* Real boss painter in the exact offline stage. Optional evidence uses baseline render.js only. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const stage=path.resolve(process.argv[2]), evidence=process.argv[3], baseline=process.argv[4];
const origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const wk=process.env.BROWSER_ENGINE==='webkit';
async function run(browser,width,height,reduced,before=false){
 const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,reducedMotion:reduced?'reduce':'no-preference',locale:'tr-TR'});
 try{
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),f=path.resolve(stage,'.'+u.pathname);
   if(u.origin!==origin||!f.startsWith(stage+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
   return r.fulfill({path:before&&u.pathname==='/render.js'?path.resolve(baseline):f,contentType:mime[path.extname(f)]||'application/octet-stream'});
  });
  await p.goto(origin+'/index.html');
  await p.locator('#mode-main-menu button[onclick*=endless]').tap();
  await p.locator('#meta-command-rail [data-view=archive]').waitFor({state:'attached'});
  await p.evaluate(()=>{
   if(!isPaused)togglePause();
   game.wave=35;game.highestWave=35;game.holdWave=false;game.waveKills=0;
   game.settings.activeTheme='aurora';game.settings.showRange=false;
   enemies=[];projectiles=[];resetSectorBoss();_syncShadow();ensureSectorBoss();
   // Isolate the idle boss mark at the same frame; the random-position opening pulse is not under test.
   rings=[];particles=[];cargoDrones=[];
   const boss=enemies[0];if(enemies.length!==1||boss.subType!=='frost_boss')throw Error('Expected real Kryos duel');
   boss.x=tower.x+Math.min(151,canvas.width*.18);boss.y=tower.y-54;
   boss.animPhase=.3;
   updateHUD();
  });
  // Monitor the final painted sprite, rather than accidentally capturing the
  // loading fallback or substituting a different enemy body for the comparison.
  await p.waitForFunction(()=>{
   const dummy=document.createElement('canvas').getContext('2d');
   return TowerEnemySpritesV17.renderPreferred(dummy,enemies[0],tower.x,tower.y,1440);
  });
  await p.evaluate(()=>document.fonts.ready);
  const state=await p.evaluate(({before,reduced})=>{
   const e=enemies[0], calls=[], expectGame=()=>JSON.stringify([e,game.wave,game.waveKills]);
   const old=expectGame();
   if(!before){
    const original=drawBossPresenceMark;
    drawBossPresenceMark=function(c,boss,t,reducedMode){
     const captured={boss:boss.subType,reduced:reducedMode,coords:[],inks:[],gradients:0};
     const proto=CanvasRenderingContext2D.prototype;
     const move=proto.moveTo,stroke=proto.stroke,gradient=proto.createRadialGradient;
     proto.moveTo=function(x,y){if(this===c)captured.coords.push([x,y]);return move.apply(this,arguments);};
     proto.stroke=function(){if(this===c)captured.inks.push([this.strokeStyle,this.lineWidth,this.globalAlpha]);return stroke.apply(this,arguments);};
     proto.createRadialGradient=function(){if(this===c)captured.gradients++;return gradient.apply(this,arguments);};
     try{original(c,boss,t,reducedMode);}finally{proto.moveTo=move;proto.stroke=stroke;proto.createRadialGradient=gradient;}
     calls.push(captured);
    };
   }
   // Freeze the two sampled render instants only, not the actual game loop.
   const realNow=performance.now;
   try{
    Object.defineProperty(performance,'now',{configurable:true,value:()=>1440});renderGame();
    Object.defineProperty(performance,'now',{configurable:true,value:()=>2130});renderGame();
   }finally{delete performance.now;if(performance.now!==realNow)Object.defineProperty(performance,'now',{configurable:true,value:realNow});}
   return {calls,old,same:old===expectGame(),reduced:!!Fx.settings().reduced};
  },{before,reduced});
  assert.equal(state.same,true,'painting does not mutate the real enemy or run');
  assert.equal(state.reduced,reduced);
  if(!before){
   assert.equal(state.calls.length,2);
   for(const x of state.calls){
    assert.equal(x.boss,'frost_boss');assert.equal(x.reduced,reduced);
    assert.equal(x.gradients,0);assert.equal(x.coords.length,4);
    assert.deepEqual(x.inks.map(i=>i[0]),['#24211e','#aebdc1']);
   }
   if(reduced)assert.deepEqual(state.calls[0],state.calls[1]);
   else assert.ok(Math.abs(state.calls[0].coords[0][1]-state.calls[1].coords[0][1])<1.1);
  }
  if(evidence&&!wk&&width===844&&!reduced){
   await p.locator('#meta-command-rail [data-view=archive]').waitFor({state:'visible'});
   await p.addStyleTag({content:'#meta-radio, .meta-radio-badge { visibility: hidden !important; }'});
   await p.evaluate(()=>{
    document.getElementById('battle-moment')?.classList.remove('is-visible');
    MetaCommand.refresh(true);updateHUD();renderGame();
   });
   await p.screenshot({path:path.join(evidence,before?'Kryos-before.png':'Kryos-after.png'),animations:'disabled'});
   await p.screenshot({path:path.join(evidence,before?'Kryos-before-detail.png':'Kryos-after-detail.png'),clip:{x:498,y:95,width:160,height:135},animations:'disabled'});
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',wk?'WebKit':'Chromium',width,height,reduced?'reduced-motion':'normal-motion',before?'baseline':'matte');
 }finally{await c.close();}
}
(async()=>{
 const browser=await (wk?webkit:chromium).launch({headless:true,executablePath:!wk?process.env.CHROMIUM_PATH:undefined});
 try{
  if(baseline&&evidence&&!wk)await run(browser,844,390,false,true);
  for(const [w,h,reduce] of [[844,390,false],[568,320,true],[390,780,true]])await run(browser,w,h,reduce);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
