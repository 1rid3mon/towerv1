/* Actual Endless boss scene; both variants use the same arena, layout and runtime. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const stage=path.resolve(process.argv[2]),evidence=process.argv[3];
const origin='https://appassets.androidplatform.net',wk=process.env.BROWSER_ENGINE==='webkit';
const bosses={
 ranged_boss:{theme:'cengiz',wave:15,name:'Hiperiyon'},
 frost_boss:{theme:'aurora',wave:35,name:'Kryos'},
 leviathan:{theme:'cengiz',wave:45,name:'Leviathan'}
};
const id=process.env.STUDIO_BOSS||'ranged_boss';
assert(Object.hasOwn(bosses,id),'known studio boss');
const {theme,wave,name}=bosses[id];
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
async function run(browser,width,height,before=false){
 const c=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR',reducedMotion:'reduce'});
 try{
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),f=path.resolve(stage,'.'+u.pathname);
   if(u.origin!==origin||!f.startsWith(stage+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
   if(before&&u.pathname==='/enemy-sprite-manifest-v17.js'){
    const text=fs.readFileSync(f,'utf8'), old="(['ranged_boss','frost_boss','leviathan'].includes(id))?'studio':";
    assert(text.includes(old));
    return r.fulfill({body:text.replace(old,''),contentType:mime['.js']});
   }
   return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
  });
  await p.goto(origin+'/index.html');await p.locator('#mode-main-menu button[onclick*=endless]').tap();
  await p.evaluate(({id,theme,wave})=>{
   if(!isPaused)togglePause();
   game.wave=wave;game.highestWave=wave;game.holdWave=false;game.waveKills=0;
   game.settings.activeTheme=theme;game.settings.showRange=false;
   enemies=[];projectiles=[];resetSectorBoss();_syncShadow();ensureSectorBoss();
   const e=enemies[0];
   if(enemies.length!==1||e.subType!==id)throw Error('Expected the real boss duel');
   e.x=tower.x+Math.min(151,canvas.width*.18);e.y=tower.y-54;e.animPhase=.3;
   rings=[];particles=[];
   updateHUD();TowerEnemySpritesV17.preload([id]);
  },{id,theme,wave});
  await p.waitForFunction(()=>TowerEnemySpritesV17.renderPreferred(document.createElement('canvas').getContext('2d'),enemies[0],tower.x,tower.y,1000));
  await p.evaluate(()=>document.fonts.ready);
  if(evidence&&!wk&&width===844){
   await p.locator('#meta-command-rail [data-view=archive]').waitFor({state:'visible'});
   await p.addStyleTag({content:'#meta-radio, .meta-radio-badge { visibility: hidden !important; }'});
  }
  const result=await p.evaluate(id=>{
   document.getElementById('battle-moment')?.classList.remove('is-visible');
   MetaCommand.refresh(true);updateHUD();
   const e=enemies[0],starting=JSON.stringify(e),sources=[];
   const draw=CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
    if(this.canvas===canvas&&img?.src?.endsWith('/'+id+'.webp'))sources.push({src:img.src,size:args.at(-1)});
    return draw.call(this,img,...args);
   };
   try{renderGame();}finally{CanvasRenderingContext2D.prototype.drawImage=draw;}
   const bounds=canvas.getBoundingClientRect();
   return {same:starting===JSON.stringify(e),sources,x:bounds.left+e.x*bounds.width/canvas.width,y:bounds.top+e.y*bounds.height/canvas.height};
  },id);
  assert.equal(result.same,true);assert.equal(result.sources.length,1);
  assert.ok(result.sources[0].src.endsWith('/'+(before?'gemini':'studio')+'/'+id+'.webp'));
  assert(result.sources[0].size>=46,'existing boss display footprint');
  assert.deepEqual(errors,[]);
  if(evidence&&!wk&&width===844){
   await p.screenshot({path:path.join(evidence,name+(before?'-before.png':'-after.png')),animations:'disabled'});
   await p.screenshot({path:path.join(evidence,name+(before?'-before-detail.png':'-after-detail.png')),
    clip:{x:Math.max(0,result.x-66),y:Math.max(0,result.y-66),width:132,height:132},animations:'disabled'});
  }
  console.log('PASS real',name,wk?'WebKit':'Chromium',width,height,before?'legacy bitmap':'studio bitmap');
 } finally {await c.close();}
}
(async()=>{
 const browser=await (wk?webkit:chromium).launch({headless:true,executablePath:wk?undefined:process.env.CHROMIUM_PATH});
 try{
  if(evidence&&!wk)await run(browser,844,390,true);
  for(const [w,h] of [[844,390],[390,780]])await run(browser,w,h);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
