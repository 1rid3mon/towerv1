/* Validates paint-only culling and exact health palette against the offline game. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),origin='https://appassets.androidplatform.net';
const engine=process.env.BROWSER_ENGINE||'chromium';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp',
 '.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const browser=await(engine==='webkit'?webkit:chromium).launch({headless:true,
  executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
   if(u.origin!==origin||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
   return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
  });
  await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
  await page.locator('#mode-main-menu button[onclick*=endless]').tap();
  const result=await page.evaluate(async()=>{
   isPaused=true;
   const canvas=document.createElement('canvas'), colors=[
    ['#86efac','#15803d'],['#fbbf24','#b45309'],['#fb7185','#be123c']];
   canvas.width=100;canvas.height=200;
   const p=canvas.getContext('2d');
   let pixelDelta=0;
   for(const height of [4,5])for(let zone=0;zone<3;zone++)for(const [x,y,scale] of [[.5,1.75,1],[16,24,2],[-2.5,2.75,1.2]]){
    for(let swatch=0;swatch<2;swatch++){
     p.save();p.translate(12+x,y+40+swatch*64);p.scale(scale,scale);
     let ink;
     if(swatch===0){ink=p.createLinearGradient(-15,-24,-15,-24+height);colors[zone].forEach((c,i)=>ink.addColorStop(i,c));}
     if(swatch===1){p.translate(0,-24);ink=healthBarInk(p,height,zone);}
     p.fillStyle=ink;p.fillRect(-10,swatch===0?-24:0,31.5,height);p.restore();
    }
    const a=p.getImageData(0,0,100,64).data,b=p.getImageData(0,64,100,64).data;
    for(let i=0;i<a.length;i++)pixelDelta=Math.max(pixelDelta,Math.abs(a[i]-b[i]));
    p.clearRect(0,0,100,200);
   }
   const arena=window.document.getElementById('gameCanvas');
   const checks=[{x:-60,y:40},{x:-201,y:40},{x:44,y:-220},{x:arena.width+240,y:40},
    {x:44,y:arena.height+300},{x:-700,y:30,type:'boss'},
    {x:-700,y:30,isElite:true},{x:-700,y:30,duelRockWindup:.5},
    {x:-200,y:30,radius:32}].map(e=>isEnemyVisualFarOutsideCanvas(
     {type:'green',radius:13,...e},arena.width,arena.height));
   game.wave=12;game.highestWave=12;spawnEnemy(false);
   const e=enemies.at(-1);Object.assign(e,{x:-400,y:tower.y,dmg:.01,isRanged:false,isTeleporter:false,speed:60});
   const before=JSON.stringify(e);renderGame();const unchanged=before===JSON.stringify(e);
   const x=e.x;isPaused=false;
   updateGame(.05);isPaused=true;
   return {pixelDelta,checks,unchanged,moved:e.x>x,stillPresent:enemies.includes(e)};
  });
  assert.ok(result.pixelDelta<=1,JSON.stringify(result));
  assert.deepEqual(result.checks,[false,true,true,true,true,false,false,false,false]);
  assert.ok(result.unchanged&&result.moved&&result.stillPresent,JSON.stringify(result));
  assert.deepEqual(errors,[]);console.log('PASS',engine,JSON.stringify(result));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
