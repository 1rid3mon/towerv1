/* Offline mobile UI sweep with real taps; emulated viewports, not hardware. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),out=process.argv[3],origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const name=process.env.BROWSER_ENGINE||'chromium';
async function examine(panel,width,height,label){
 await panel.waitFor();
 const rect=await panel.boundingBox();
 assert.ok(rect && rect.x>=-1&&rect.y>=-1&&rect.x+rect.width<=width+1&&rect.y+rect.height<=height+1,JSON.stringify({label,rect,width,height}));
}
async function examineMeta(panel,width,height,route){
 await examine(panel,width,height,route);
 assert.ok((await panel.locator('#meta-title').innerText()).trim(),route+' has an accessible title');
 const reading=await panel.locator('.meta-body').evaluate(el=>({
  x:el.clientWidth,scrollX:el.scrollWidth,y:el.clientHeight,content:el.childElementCount,
  reading:el.scrollHeight,hasText:Boolean(el.innerText.trim())
 }));
 assert.ok(reading.x>0&&reading.y>0&&reading.scrollX<=reading.x+1&&reading.content>0&&reading.hasText,JSON.stringify({route,reading}));
 const close=panel.locator('.meta-close');
 const hit=await close.evaluate(el=>{
  const r=el.getBoundingClientRect();
  return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
 });
 assert.ok(hit,route+' close remains a touch target');
 await close.tap();
 await panel.waitFor({state:'hidden'});
}
async function assertCompactFilter(p){
 const measure=await p.evaluate(()=>{
  const expected={tr:'Tümü',en:'All',de:'Alle',es:'Todo'};
  const old=getGameLanguage(), canvas=document.createElement('canvas'), c=canvas.getContext('2d');
  const result=Object.keys(expected).map(language=>{
   localStorage.setItem('towerDefenseLanguage',language);MetaUI.refresh();
   return [...document.querySelectorAll('.meta-gear-control-row select')].map(select=>{
    const cs=getComputedStyle(select), label=select.selectedOptions[0].text;
    c.font=cs.fontSize+' '+cs.fontFamily;
    return {language,label,kind:select.hasAttribute('data-archive-compact-filter')?'category':'rarity',
     expected:select.hasAttribute('data-archive-compact-filter')?label===expected[language]+' · 60':label.endsWith(expected[language]),
     text:c.measureText(label).width,available:select.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),
     appearance:cs.appearance,height:select.getBoundingClientRect().height};
   });
  }).flat();
  localStorage.setItem('towerDefenseLanguage',old);MetaUI.refresh();
  return result;
 });
 assert.equal(measure.length,8,JSON.stringify(measure));
 assert.ok(measure.every(m=>m.expected&&m.text<=m.available&&m.height>=44&&m.appearance==='none'),JSON.stringify(measure));
}
async function assertRotation(p,width,height){
 const snapshot=()=>({
  size:[canvas.width,canvas.height],tower:[tower.x,tower.y,tower.hp], wave:game.wave,gold:game.gold,paused:isPaused,
  units:enemies.map(e=>[e.x-tower.x,e.y-tower.y,e.hp]),
  shots:projectiles.map(q=>[q.x-tower.x,q.y-tower.y,q.life])
 });
 await p.evaluate(()=>{
  if(!isPaused)togglePause();
  enemies=[];projectiles=[];
  spawnEnemy(false);
  const enemy=enemies[0];
  enemy.x=tower.x+80;enemy.y=tower.y-38;
  projectiles.push({x:tower.x+30,y:tower.y+22,vx:50,vy:-30,radius:3,color:'#ffcc80',life:1.25,fromEnemy:false});
 });
 const initial=await p.evaluate(snapshot);
 assert.equal(initial.units.length,1);
 assert.equal(initial.shots.length,1);
 for(const [w,h] of [[height,width],[width,height]]){
  const old=await p.evaluate(()=>[canvas.width,canvas.height]);
  await p.setViewportSize({width:w,height:h});
  try{
   await p.waitForFunction(([portrait,old])=>matchMedia('(orientation: portrait)').matches===portrait &&
    canvas.width===canvas.parentElement.clientWidth && canvas.height===canvas.parentElement.clientHeight &&
    (canvas.width!==old[0] || canvas.height!==old[1]),[w<h,old]);
  }catch(error){
   const dimensions=await p.evaluate(()=>({viewport:[innerWidth,innerHeight],client:[canvas.parentElement.clientWidth,canvas.parentElement.clientHeight],
    canvas:[canvas.width,canvas.height],portrait:matchMedia('(orientation: portrait)').matches}));
   throw new Error('Canvas failed to settle after rotation: '+JSON.stringify({target:[w,h],old,dimensions}),{cause:error});
  }
  const rotated=await p.evaluate(snapshot), {size,tower,...state}=rotated;
  const {size:ignore,tower:initialTower,...stable}=initial;
  assert.deepEqual(state,stable,'rotation must preserve relative positions, live shots, wave, balance and pause');
  assert.deepEqual(tower,[size[0]/2,size[1]/2,initialTower[2]],'tower re-centers without losing HP');
 }
 await p.evaluate(()=>togglePause());
 await p.waitForFunction(()=>!isPaused && projectiles[0]?.life<1.25);
}
(async()=>{
 assert.ok(fs.existsSync(path.join(root,'qa/offline.js')),'staged game required');
 const b=await (name==='webkit'?webkit:chromium).launch({headless:true,executablePath:name==='webkit'?undefined:process.env.CHROMIUM_PATH});
 try {
  for(const [width,height] of [[568,320],[390,780],[1180,820],[1024,1366]]){
   if(process.env.TOUCH_VIEWPORT && !process.env.TOUCH_VIEWPORT.split(',').includes(width+'x'+height))continue;
   const p=await b.newPage({viewport:{width,height},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'tr-TR',reducedMotion:'reduce'});
   p.setDefaultTimeout(7000);
   try {
    const errors=[],external=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',r=>{
     const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname);
     if(u.origin!==origin){external.push(u.href);return r.abort()}
     if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
     return r.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
    });
    await p.goto(origin+'/index.html');
    const meta=p.locator('#meta-center[open]');
    const home=p.locator('#mode-main-menu');
    await home.locator('#mode-menu-events').tap();await examineMeta(meta,width,height,'event');
    await home.locator('#mode-menu-season-pass').tap();await examineMeta(meta,width,height,'season');
    await home.locator('#mode-menu-more summary').tap();
    await home.locator('#mode-menu-shop').tap();await examineMeta(meta,width,height,'shop');
    await home.locator('#mode-menu-settings').tap();
    await examine(p.locator('#settings-modal > div'),width,height,'settings');
    await p.locator('#settings-modal header button').tap();
    await home.locator('#mode-endless-button').tap();
    if(await meta.isVisible())await meta.locator('.meta-close').tap();
    for(const key of ['archive','supply','relic','streak','camp','return','notice']){
     await p.evaluate(v=>MetaRuntime.route(v),key);
     if(width===568 && key==='archive')await assertCompactFilter(p);
     if(out && key==='archive'){
      fs.mkdirSync(out,{recursive:true});
      await p.screenshot({path:path.join(out,'archive-'+name+'-'+width+'x'+height+'.png')});
     }
     await examineMeta(meta,width,height,key);
    }
    const visibleCanvas=await p.locator('#gameCanvas').boundingBox();
    assert.ok(visibleCanvas&&visibleCanvas.width>0&&visibleCanvas.height>0,'battle canvas remains visible');
    if(process.env.TOUCH_ROTATION==='1'&&width>height)await assertRotation(p,width,height);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log('PASS',name,width+'x'+height,'real entry/close taps, 10 meta routes + settings, stable battle restore, no horizontal content bleed');
   }finally{await p.close()}
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
