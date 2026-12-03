// Local synthetic Canvas workload. TOWER_BASELINE_RENDER compares the same fixture with an older renderer.
'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
 if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return res.writeHead(404).end();
 res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try{
 for(const fixture of [{width:568,height:320},{width:844,height:390},{width:1032,height:758}]){
  const variants=process.env.TOWER_BASELINE_RENDER?['before','after']:['after'];
  for(const version of variants){
   const context=await browser.newContext({viewport:fixture,hasTouch:true,deviceScaleFactor:2});
   try{
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await context.route('**/*',r=>{
     const url=r.request().url();
     if(url.startsWith(origin)){if(version==='before'&&new URL(url).pathname==='/render.js')return r.fulfill({path:process.env.TOWER_BASELINE_RENDER,contentType:'text/javascript'});return r.continue();}
     if(url.startsWith('https://cdn.tailwindcss.com')&&process.env.DECK_TAILWIND_PATH)return r.fulfill({path:process.env.DECK_TAILWIND_PATH,contentType:'text/javascript'});
     return r.abort();
    });
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    const results=await page.evaluate(async()=>{
     isPaused=true;
     if (typeof drawArenaBase==='function') {
      const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true});};
      for(const [theme,w,h] of [['aurora',480,300],['cengiz',568,282],['cengiz',390,688],['aurora',480,300]]){
       const expected=make(w,h), actual=make(w,h), args=[theme,w,h,w/2,h/2,Math.max(w,h)];
       paintArenaBase(expected,...args);drawArenaBase(actual,...args);
       const direct=expected.getImageData(0,0,w,h).data;
       const cached=actual.getImageData(0,0,w,h).data;
       let mismatches=0;
       for(let i=0;i<direct.length;i++)if(Math.abs(direct[i]-cached[i])>2)mismatches++;
       if(mismatches>direct.length*.001)throw new Error(`Backdrop changed significantly on theme/resize (${theme}, ${w}x${h}): ${mismatches}`);
      }
     }
     const art=TowerEnemyDiversity.VARIANTS;
     const ids=art.map(x=>x.id);
     await TowerEnemySpritesV17.preload(ids);
     const names=['createRadialGradient','createLinearGradient','drawImage','fillRect','strokeRect','arc','stroke'];
     const proto=CanvasRenderingContext2D.prototype;
     let count,zeroAlpha=0;
     for(const name of names){
      const universal=proto[name];
      proto[name]=function(...args){
       if(count)count[name]++;
       return universal.apply(this,args);
      };
     }
     const results=[];
     for(const theme of ['cengiz','aurora']){
      game.settings.activeTheme=theme;
      game.wave=41;game.settings.showRange=false;tower.hp=tower.maxHp;
      const {width,height}=canvas;
      enemies=Array.from({length:40},(_,i)=>{
       const a=art[i%art.length], angle=i*.61, radius=.22+(i%6)*.05;
       return {type:a.base,subType:a.base,variantId:a.id,radius:11,animPhase:i*.19,x:width*(.5+Math.cos(angle)*radius),y:height*(.5+Math.sin(angle)*radius),hp:20+i*2,maxHp:100,color:a.color,isElite:i%17===0,hitFlash:i%6===0?.5:0};
      });
      projectiles=Array.from({length:38},(_,i)=>{
       const x=width*(.11+(i%12)*.065),y=height*(.21+(i%7)*.085);
       return {x,y,vx:95,vy:12,radius:2.5,color:i%3?'#fca5a5':'#9ae8f0',history:[{x:x-4,y},{x:x-12,y:y+1}],fromEnemy:i%3===0};
      });
      rings=Array.from({length:8},(_,i)=>({x:width*.5+(i-4)*22,y:height*.5,radius:10+i*3,color:'#c3dabf',life:.73}));
      particles=Array.from({length:50},(_,i)=>({x:width*(.15+(i%15)*.045),y:height*(.14+(i%11)*.065),radius:1.7,color:'#b4c3a0',alpha:.65}));
      floatingTexts=[];lightningBeams=[];
      for(let i=0;i<8;i++){renderGame();ctx.getImageData(3,3,1,1);}
      const times=[];count=Object.fromEntries(names.map(n=>[n,0]));
      for(let frame=0;frame<55;frame++){
       const now=performance.now();renderGame();zeroAlpha+=ctx.getImageData(3,3,1,1).data[3]===0?1:0;times.push(performance.now()-now);
      }
      times.sort((a,b)=>a-b);
      results.push({theme,median:times[27],p95:times[52],commands:count});
      count=null;
     }
     return {results,zeroAlpha};

    });
    assert.deepEqual(errors,[]);
    assert.equal(results.zeroAlpha,0,'frame remains opaque after each composition');
    console.log(JSON.stringify({fixture,version,...results}));
   }finally{await context.close();}
  }
 }
 }finally{await browser.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
