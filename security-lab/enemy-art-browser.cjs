/* Verify painted art through the live battle Canvas, in a disposable guest session. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const pw=require('playwright');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
  res.writeHead(404).end();return;
 }
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
async function main(){
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
 let browser;
 const engine=process.env.BROWSER_ENGINE||'chromium';
 try{
  browser=await pw[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
  for(const [width,height] of [[568,320],[844,390],[1376,975]]){
   const c=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR',timezoneId:'Europe/Istanbul'});
   try{
    await c.route(/(?:firestore|identitytoolkit|securetoken)\.googleapis\.com/,r=>r.abort());
    if(process.env.DECK_TAILWIND_PATH){
     await c.route('https://cdn.tailwindcss.com/',r=>r.fulfill({
      contentType:'text/javascript',path:process.env.DECK_TAILWIND_PATH
     }));
    }
    const page=await c.newPage(),exceptions=[];
    page.on('pageerror',e=>exceptions.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});
    await page.locator("#mode-main-menu button[onclick*=endless]").tap();
    await page.locator('#meta-command-bar').waitFor();
    await page.waitForFunction(()=>document.querySelector('#meta-center[open]')||MetaRuntime.pending().length===0);
    const first=page.locator('#meta-center[open] .meta-close');
    if(await first.isVisible())await first.tap();
    const expected=await page.evaluate(()=>{
     if(!isPaused)togglePause();
     game.settings.activeTheme='cengiz';game.settings.showRange=false;
     const variants=TowerEnemyDiversity.VARIANTS;
     const bossIds=TowerEnemySpritesV17.BOSSES;
     const drawImage=CanvasRenderingContext2D.prototype.drawImage;
     const sources=new Set();
     CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
      const result=drawImage.call(this,img,...args);
      const id=(img?.src||img?.dataset?.enemySpriteSource)?.match(/\/(?:gemini|repaint|studio|dustworks)\/([a-z_]+)\.webp$/)?.[1];
      if(id&&this.canvas===canvas)sources.add(id);
      return result;
     };
     window.renderedPaintedBodies=()=>[...sources].sort();
     const make=(def,x,y,boss)=>({
      type:boss?'boss':def.base,subType:boss?def.id:def.base,variantId:boss?undefined:def.id,
      x,y,radius:boss?29:14,hp:100,maxHp:100,color:def.color||'#b2bfe2',
      secColor:def.accent||'#eff1ff',name:def.id,animPhase:0,rot:0,rotSpeed:0,hitFlash:0
     });
     enemies=variants.map((def,i)=>make(def,canvas.width*(.19+(i%7)*.112),canvas.height*(.18+Math.floor(i/7)*.18),false));
     for(const [i,id] of bossIds.entries())enemies.push(make({id},canvas.width*(.19+i*.153),canvas.height*.80,true));
     return [...variants.map(v=>v.id),...bossIds].sort();
    });
    await page.waitForFunction(count=>window.renderedPaintedBodies().length===count,expected.length);
    assert.deepEqual(await page.evaluate(()=>window.renderedPaintedBodies()),expected);
    assert.deepEqual(exceptions,[]);
    if(process.env.ART_SCREENSHOTS){
     fs.mkdirSync(process.env.ART_SCREENSHOTS,{recursive:true});
     await page.screenshot({path:path.join(process.env.ART_SCREENSHOTS,'painted-enemies-'+width+'x'+height+'.png')});
    }
    // Actual wave-4 spawns of four gameplay roles. Use deterministic roll
    // and in-view starting positions only; production art never changes them.
    const roles=await page.evaluate(()=>{
     game.wave=4;game.highestWave=4;game.settings.activeTheme='aurora';
     enemies=[];projectiles=[];resetSectorBoss();window._syncShadow();
     const originals=Math.random;
     const fixtures=[[.70,'ranged'],[.49,'teleporter'],[.36,'runner'],[.22,'frost'],[.89,'green'],[.89,'green']];
     const renderIds=new Set();
     const draw=CanvasRenderingContext2D.prototype.drawImage;
     CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
      const value=draw.call(this,img,...args);
      const id=(img?.src||img?.dataset?.enemySpriteSource)?.match(/\/(?:gemini|repaint|studio|dustworks)\/([a-z_]+)\.webp$/)?.[1];
      if(id&&this.canvas===canvas)renderIds.add(id);
      return value;
     };
     window.renderEarlyPaint=()=>[...renderIds].sort();
     try{
      return fixtures.map(([roll,expected],i)=>{
       const rolls=[i*.25,roll];Math.random=()=>rolls.shift()??.61;
       spawnEnemy(false);
       const e=enemies.at(-1);
       if(e.type!==expected)throw new Error('spawn fixture expected '+expected+', got '+e.type);
       const a=(i/fixtures.length*2+.17)*Math.PI;
       e.x=tower.x+Math.cos(a)*canvas.height*.35;
       e.y=tower.y+Math.sin(a)*canvas.height*.35;
       return [e.type,e.variantId??null,TowerEnemySpritesV17.idFor(e)];
      });
     }finally{Math.random=originals;}
    });
    assert.deepEqual(roles,[['ranged','drone','drone'],['teleporter',null,'amber'],['runner',null,'redrunner'],['frost',null,'ice'],['green','scout','scout'],['green','circuit','circuit']]);
    await page.waitForFunction(()=>renderEarlyPaint().length===6);
    assert.deepEqual(await page.evaluate(()=>renderEarlyPaint()),['amber','circuit','drone','ice','redrunner','scout']);
    if(process.env.ART_SCREENSHOTS)await page.screenshot({path:path.join(process.env.ART_SCREENSHOTS,'early-enemy-roles-'+width+'x'+height+'.png')});
    console.log(engine,width+'x'+height,'rendered all 26 painted bodies and actual early-wave roles through Canvas');
   }finally{await c.close();}
  }
 }finally{if(browser)await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
