// Diagnostic counter trace of the actual staged dungeon, not a physical-device FPS test.
'use strict';
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium',origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'};
const file=fs.readFileSync(path.join(root,'dungeon-trial.js'),'utf8');
const point='  paint();\n  if(live.phase';
a.ok(file.includes(point),'profile hook needs the dungeon animation boundary');
const instrumented=file.replace(point, '  const mark=performance.now();paint();window.dungeonPerf.frames.push({t,ms:performance.now()-mark});\n  if(live.phase');
(async()=>{
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{for(const [width,height,dpr] of [[568,320,1],[390,780,2],[1180,820,1]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,deviceScaleFactor:dpr,reducedMotion:'reduce',locale:'tr-TR'}),p=await ctx.newPage();
  try{
   await p.addInitScript(()=>{
    const perf=window.dungeonPerf={frames:[],strokes:0,mutations:0};
    const native=CanvasRenderingContext2D.prototype.stroke;
    CanvasRenderingContext2D.prototype.stroke=function(...args){
     if(this.canvas.closest('#dungeon-trial'))perf.strokes++;
     return native.apply(this,args);
    };
   });
   await p.route('**/*',r=>{
    const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
    if(u.origin!==origin||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
    if(u.pathname==='/dungeon-trial.js')return r.fulfill({contentType:'text/javascript',body:instrumented});
    return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
   });
   await p.goto(origin+'/index.html');await p.bringToFront();
   await p.locator('#mode-menu-more>summary').tap();await p.locator('#mode-menu-dungeon').tap();await p.locator('#dungeon-route [data-act=inspect]').tap();await p.locator('#dungeon-route [data-act=start]').tap();
   await p.evaluate(()=>new MutationObserver(rows=>{window.dungeonPerf.mutations+=rows.length;})
    .observe(document.querySelector('#dungeon-trial [data-mode=battle]'),{subtree:true,childList:true,attributes:true}));
   await p.locator('#dungeon-trial [data-action=start]').tap();
   await p.waitForFunction(()=>window.dungeonPerf.frames.length>=10);
   await p.evaluate(()=>{
    const {frames}=window.dungeonPerf, base=frames.at(-1).t;
    Object.assign(window.dungeonPerf,{frames:[],strokes:0,mutations:0,base});
   });
   await p.waitForFunction(()=>window.dungeonPerf.frames.at(-1)?.t-window.dungeonPerf.base>=2200);
   const stats=await p.evaluate(()=>{
    const {frames,strokes,mutations,base}=window.dungeonPerf;
    const sample=frames.filter(f=>f.t-base<=2240);
    const t=sample.map(f=>f.ms).sort((a,b)=>a-b);
    const quantile=(v,q)=>v[Math.min(v.length-1,Math.floor(q*v.length))];
    return {frames:t.length,strokesPerFrame:+(strokes/frames.length).toFixed(2),mutationsPerFrame:+(mutations/frames.length).toFixed(2),paintP50:+quantile(t,.50).toFixed(3),paintP95:+quantile(t,.95).toFixed(3),phase:document.querySelector('#dungeon-trial').dataset.phase};
   });
   a.ok(stats.frames>50&&stats.phase==='fight',JSON.stringify(stats));
   console.log(JSON.stringify({engine,width,height,dpr,...stats}));
  }finally{await ctx.close();}
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
