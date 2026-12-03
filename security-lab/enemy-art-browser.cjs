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
  for(const [width,height] of [[844,390],[1376,975]]){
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
      const id=img?.src?.match(/\/gemini\/([a-z_]+)\.webp$/)?.[1];
      if(id&&this.canvas===canvas)sources.add(id);
      return result;
     };
     window.renderedGeminiBodies=()=>[...sources].sort();
     const make=(def,x,y,boss)=>({
      type:boss?'boss':def.base,subType:boss?def.id:def.base,variantId:boss?undefined:def.id,
      x,y,radius:boss?29:14,hp:100,maxHp:100,color:def.color||'#b2bfe2',
      secColor:def.accent||'#eff1ff',name:def.id,animPhase:0,rot:0,rotSpeed:0,hitFlash:0
     });
     enemies=variants.map((def,i)=>make(def,canvas.width*(.19+(i%7)*.112),canvas.height*(.18+Math.floor(i/7)*.18),false));
     for(const [i,id] of bossIds.entries())enemies.push(make({id},canvas.width*(.19+i*.153),canvas.height*.80,true));
     return [...variants.map(v=>v.id),...bossIds].sort();
    });
    await page.waitForFunction(count=>window.renderedGeminiBodies().length===count,expected.length);
    assert.deepEqual(await page.evaluate(()=>window.renderedGeminiBodies()),expected);
    assert.deepEqual(exceptions,[]);
    if(process.env.ART_SCREENSHOTS){
     fs.mkdirSync(process.env.ART_SCREENSHOTS,{recursive:true});
     await page.screenshot({path:path.join(process.env.ART_SCREENSHOTS,'painted-enemies-'+width+'x'+height+'.png')});
    }
    console.log(engine,width+'x'+height,'rendered all 26 painted enemy and boss bodies through Canvas');
   }finally{await c.close();}
  }
 }finally{if(browser)await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
