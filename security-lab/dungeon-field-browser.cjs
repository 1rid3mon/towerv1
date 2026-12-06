'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit}=require('playwright');
const stage=path.resolve(process.argv[2]),out=process.env.FIELD_EVIDENCE,video=process.env.FIELD_RECORD;
const mode=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
async function run(b,width,height){
 const p=await b.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[],bad=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(6000);
 try{
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),f=path.resolve(stage,'.'+u.pathname);
   if(u.origin!==origin||!f.startsWith(stage+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){bad.push(u.href);return r.abort();}
   return r.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'});
  });
  // Drive browser RAF deterministically, observing only visible countdown glyphs and the painted Scout.
  await p.addInitScript(wall=>{
   localStorage.setItem('towerDefenseLanguage','tr');
   let frame=0;const callbacks=new Map();
   if(!wall){window.requestAnimationFrame=f=>{callbacks.set(++frame,f);return frame;};
    window.cancelAnimationFrame=id=>callbacks.delete(id);}
   window.qaTick=t=>{const next=[...callbacks];callbacks.clear();for(const [,fn] of next)fn(t);};
   window.qaFieldVisual={};
   const draw=CanvasRenderingContext2D.prototype.drawImage,fill=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.drawImage=function(img,...v){
    if(this.canvas.closest('#dungeon-field')&&img.src?.endsWith('/sand-scout.webp')&&v.length===4)
     window.qaFieldVisual.scout={x:v[0]+v[2]/2,y:v[1]+v[3]*.75};
    return draw.call(this,img,...v);
   };
   CanvasRenderingContext2D.prototype.fillText=function(s,x,y,...args){
    if(this.canvas.closest('#dungeon-field')&&/^0\.\d|^1\.0$/.test(s))window.qaFieldVisual.marker={x,y:y+19};
    return fill.call(this,s,x,y,...args);
   };
  },!!video);
  await p.goto(origin+'/index.html');
  const baseline=()=>p.evaluate(()=>JSON.stringify({wave:game.wave,gold:game.gold,meta:MetaRuntime.getState().currencies,story:getStoryProgress()}));
  const saved=await baseline(),field=p.locator('#dungeon-field'),canvas=field.locator('canvas');
  await p.locator('#mode-menu-dungeon').tap();await p.locator('#dungeon-route [data-act=inspect]').tap();await p.locator('#dungeon-route [data-act=field]').tap();
  await p.locator('#dungeon-field[data-phase=fight]').waitFor();
  const box=await field.boundingBox(),arena=await canvas.boundingBox();
  for(const [actual,expected] of [[box.x,0],[box.y,0],[box.width,width],[box.height,height]])a.ok(Math.abs(actual-expected)<1,JSON.stringify(box));
  a.ok(Math.abs(arena.width/arena.height-880/480)<.03,JSON.stringify(arena));
  a.ok((await field.locator('[data-f=pulse]').boundingBox()).height>=44);
  let time=10000;
  const step=async()=>{if(video)await new Promise(r=>setTimeout(r,75));return p.evaluate(t=>{
   if(t!==null)qaTick(t);
   const s=document.getElementById('dungeon-field');
   return [s.dataset.phase,s.dataset.room,s.dataset.signal,{...qaFieldVisual}];
  },video?null:time+=80);};
  const shot=async name=>{if(out&&width===568)await field.screenshot({path:path.join(out,mode+'-'+name+'.png')});};
  let r;const seen=new Set();
  if(!video){
   const first=await step(),initialX=first[3].scout.x;
   await p.keyboard.down('ArrowRight');const right=(await step())[3].scout.x;await p.keyboard.up('ArrowRight');
   a.ok(right>initialX+10);
   await p.keyboard.down('ArrowLeft');const restored=(await step())[3].scout.x;await p.keyboard.up('ArrowLeft');
   a.ok(Math.abs(initialX-restored)<.05);
  }
  for(let i=0;!video&&i<460;i++){
   r=await step();if(r[0]!=='fight')break;
   if(!seen.has(r[1])&&((r[1]==='0'&&i>20)||(r[1]!=='0'&&['disc','row','column'].includes(r[2])&&r[3].marker))){
    seen.add(r[1]);await shot('room-'+r[1]);
   }
  }
  if(!video){a.equal(r[0],'lost');a.deepEqual([...seen],['0','1','2']);a.match(await field.locator('[data-v=reason]').innerText(),/darbe/i);await shot('lose');}
  a.equal(await baseline(),saved);
  if(width!==390){
   if(!video){await field.locator('[data-f=retry]').tap();await p.locator('#dungeon-field[data-phase=fight]').waitFor();}
   let cd,frames=[];
   if(video){
    fs.mkdirSync(video,{recursive:true});cd=await p.context().newCDPSession(p);
    cd.on('Page.screencastFrame',f=>{
     void cd.send('Page.screencastFrameAck',{sessionId:f.sessionId});
     const filename='frame-'+String(frames.length).padStart(5,'0')+'.jpg';
     fs.writeFileSync(path.join(video,filename),Buffer.from(f.data,'base64'));
     frames.push([filename,f.metadata.timestamp]);
    });
    await cd.send('Page.startScreencast',{format:'jpeg',quality:82,maxWidth:568,maxHeight:320,everyNthFrame:1});
   }
   let marker='';
   for(let i=0;i<500;i++){
    r=await step();if(r[0]!=='fight')break;
    const t=r[3].marker;
    if(!t||!['disc','row','column'].includes(r[2])){marker='';continue;}
    const k=r[1]+'|'+r[2]+'|'+t.x+'|'+t.y;
    if(k===marker)continue;marker=k;
    const x=r[2]!=='row'?Math.max(34,Math.min(846,t.x+(t.x>440?-133:133))):t.x;
    const y=r[2]==='row'?t.y+(t.y>240?-115:115):t.y;
    await p.touchscreen.tap(arena.x+x*arena.width/880,arena.y+y*arena.height/480);
   }
   a.equal(r[0],'won');await shot('win');a.equal(await baseline(),saved);
   if(cd){
    await new Promise(r=>setTimeout(r,900));await cd.send('Page.stopScreencast');
    a.ok(frames.length>85);
    fs.writeFileSync(path.join(video,'frames.ffconcat'),frames.map(([f,t],i)=>"file '"+f+"'\nduration "+(i+1<frames.length?Math.max(.012,frames[i+1][1]-t):1).toFixed(3)+'\n').join('')+"file '"+frames.at(-1)[0]+"'\n");
   }
  }
  a.equal(await p.evaluate(()=>qaBack()),true);
  await p.locator('#dungeon-route[open][data-view=brief]').waitFor();
  a.equal(await p.evaluate(()=>document.activeElement?.dataset.act),'field');
  a.deepEqual(errors,[]);a.deepEqual(bad,[]);
  console.log(mode,width,height,video?'wall-clock win recorded':(width===390?'loss, painted hazard, Back and save':'loss/win, painted hazard, Back and save'));
 }finally{await p.close();}
}
(async()=>{
 if(out)fs.mkdirSync(out,{recursive:true});
 const b=await ({chromium,webkit})[mode].launch({headless:true,executablePath:mode==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{for(const [w,h] of (video?[[568,320]]:[[568,320],[390,780],[844,390]]))await run(b,w,h);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
