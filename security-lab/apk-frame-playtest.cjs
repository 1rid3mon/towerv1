// Disposable guest canvas smoke. Chromium/WebKit on the test host, not physical FPS.
// node security-lab/apk-frame-playtest.cjs <extracted assets/web>
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),origin='https://appassets.androidplatform.net';
assert.ok(fs.existsSync(path.join(root,'qa/offline.js')),'Pass the exact APK assets');
const engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf'};
const viewports=[{id:'phone-landscape',width:740,height:360},{id:'ipad-portrait',width:1032,height:1376},{id:'ipad-landscape',width:1376,height:1032}];
async function main(){
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  for(const {id,width,height} of viewports.filter(v=>!process.env.FRAME_VIEWS||process.env.FRAME_VIEWS.split(',').includes(v.id))){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,deviceScaleFactor:2});
   try{
    await context.addInitScript(()=>{
     // Isolate the renderer so its own normal RAF loop can't double-paint the exact same scene.
     const native=window.requestAnimationFrame.bind(window);
     window.requestAnimationFrame=cb=>cb.name==='gameLoop'?0:native(cb);
    });
    const page=await context.newPage(),errors=[],external=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
     const u=new URL(r.request().url()),p=path.resolve(root,'.'+u.pathname);
     if(u.origin!==origin){external.push(u.origin);return r.abort();}
     return p.startsWith(root+path.sep)&&fs.existsSync(p)&&fs.statSync(p).isFile()?
       r.fulfill({path:p,contentType:mime[path.extname(p)]||'application/octet-stream'}):r.abort();
    });
    await page.goto(origin+'/index.html',{waitUntil:'load'});
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    await page.waitForFunction(()=>canvas.width>280&&TowerEnemySpritesV17&&TowerEnemyDiversity);
    const rows=await page.evaluate(async only=>{
     isPaused=true;
     const saved=localStorage.getItem(SAVE_KEY);
     const original={wave:game.wave,highest:game.highestWave,theme:game.settings.activeTheme,range:game.settings.showRange,
      enemies,projectiles,rings,particles,floatingTexts,lightningBeams};
     const kinds=TowerEnemyDiversity.VARIANTS;
     TowerEnemySpritesV17.preload(kinds.map(k=>k.id));
     await new Promise(r=>setTimeout(r,450));
     const width=canvas.width,height=canvas.height;
     const p=(xs,q)=>{const a=xs.slice().sort((x,y)=>x-y);return +a[Math.max(0,Math.ceil(a.length*q)-1)].toFixed(2);};
     const next=()=>new Promise(r=>requestAnimationFrame(r));
     async function measure(scene,theme,foes,shots,repeat){
      game.wave=41;game.highestWave=450;game.settings.activeTheme=theme;game.settings.showRange=false;
      const selected=activeOwnedTheme();
      if(selected!==theme) throw Error('Wrong equipped environment '+selected);
      enemies=Array.from({length:foes},(_,i)=>{
       const k=kinds[i%kinds.length],a=i*2.39996,d=.19+(i%8)*.039;
       return {type:k.base,subType:k.base,variantId:k.id,name:k.name, color:k.color,
        x:width*(.5+Math.cos(a)*d),y:height*(.5+Math.sin(a)*d),
        radius:10+i%4,maxHp:100,hp:36+i%54,animPhase:i*.17,hitFlash:0,slowTimer:0,attackCooldown:0,dashCooldown:0,isElite:i%19===0};
      });
      projectiles=Array.from({length:shots},(_,i)=>{
       const x=width*(.16+(i%17)*.038),y=height*(.15+(i%13)*.047);
       return {x,y,vx:95,vy:24, radius:2.9,color:i%4===0?'#ea927a':'#aed1de',history:[{x:x-4,y:y-1},{x:x-8,y:y-2},{x:x-12,y:y-3}],fromEnemy:i%4===0};
      });
      rings=Array.from({length:foes<=16?2:6},(_,i)=>({x:width*(.38+i*.045),y:height*.52,radius:11+i*3,color:'#c4b6a0',life:.64}));
      particles=Array.from({length:foes<=16?12:40},(_,i)=>({x:width*(.2+(i%13)*.043),y:height*(.37+(i%5)*.05),radius:1.7,color:'#b8b59f',alpha:.65}));
      floatingTexts=[];lightningBeams=[];
      for(let i=0;i<5;i++){await next();renderGame();}
      let previous;const draw=[],interval=[];
      for(let i=0;i<45;i++){
       const now=await next();const start=performance.now();
       renderGame();draw.push(performance.now()-start);
       if(previous!==undefined)interval.push(now-previous);
       previous=now;
      }
      assertOpaque();
      return {scene,theme,foes,shots,repeat,bitmap:[width,height],drawP50:p(draw,.5),drawP95:p(draw,.95),frameP50:p(interval,.5),frameP95:p(interval,.95),over33ms:interval.filter(ms=>ms>33.5).length,frames:interval.length};
     }
     function assertOpaque(){if(!ctx.getImageData(6,6,1,1).data[3])throw Error('Empty rendered field');}
     const report=[];
     // On long synthetic runs the regular autosave timer may wake. Block that
     // one key only during the disposable fixture, then restore native storage.
     const write=Storage.prototype.setItem;
     Storage.prototype.setItem=function(key,value){
      if(this===window.localStorage&&key===SAVE_KEY)return;
      return write.call(this,key,value);
     };
     try{
      for(const scene of [['normal','aurora',14,14],['crowded','cengiz',40,38],['crowded','aurora',40,38],['extreme','cengiz',265,91]].filter(x=>!only||only.split(',').includes(x[0]))){
       const samples=scene[0]==='normal'?1:2;
       for(let i=1;i<=samples;i++)report.push(await measure(...scene,i));
      }
     }finally{
      game.wave=original.wave;game.highestWave=original.highest;game.settings.activeTheme=original.theme;game.settings.showRange=original.range;
      ({enemies,projectiles,rings,particles,floatingTexts,lightningBeams}=original);
      Storage.prototype.setItem=write;
     }
     if(localStorage.getItem(SAVE_KEY)!==saved)throw Error('Synthetic scene leaked into the save');
     return report;
    },process.env.FRAME_CASES||'');
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log(JSON.stringify({engine,viewport:id,rows}));
   }finally{await context.close();}
  }
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
