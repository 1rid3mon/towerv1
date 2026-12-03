// Exact APK guest smoke: the elite's affordable render still marks it gold.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const wk=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (wk?webkit:chromium).launch({headless:true,executablePath:wk?undefined:process.env.CHROMIUM_PATH});
 try {
  for(const [width,height] of [[740,360],[1032,1376],[1376,1032]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>{const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'}):r.abort();});
   await p.goto(origin+'/index.html',{waitUntil:'load'});await p.locator('#mode-main-menu button[onclick*=endless]').tap();
   await p.evaluate(()=>TowerEnemySpritesV17.preload(['scout']));
   await p.waitForFunction(()=>{const c=document.createElement('canvas').getContext('2d');return TowerEnemySpritesV17.renderPreferred(c,{type:'green',variantId:'scout',radius:13,hitFlash:0},0,0,0);});
   const a=await p.evaluate(()=>{
    isPaused=true;
    const preserved=enemies;const gold=[];let images=0;const ctxProto=CanvasRenderingContext2D.prototype;
    const stroke=ctxProto.stroke,draw=ctxProto.drawImage;
    const e={type:'green',subType:'green',variantId:'scout',name:'Elite test',radius:13,hp:90,maxHp:100,x:tower.x+120,y:tower.y+40,isElite:true,hitFlash:0};
    const before=JSON.stringify(e);
    ctxProto.stroke=function(...v){if(this===ctx&&/251,\s*191,\s*36/.test(this.strokeStyle))gold.push(this.strokeStyle);return stroke.apply(this,v);};
    ctxProto.drawImage=function(...v){if(this===ctx&&/scout/.test(v[0]?.src||v[0]?.dataset?.enemySpriteSource||''))images++;return draw.apply(this,v);};
    try{enemies=[e];renderGame();}finally{ctxProto.stroke=stroke;ctxProto.drawImage=draw;enemies=preserved;}
    return {gold:gold.length,images,unchanged:JSON.stringify(e)===before};
   });
   assert.deepEqual(a,{gold:1,images:1,unchanged:true});assert.deepEqual(errors,[]);
   console.log('PASS elite sprite and gold marker',wk?'WebKit':'Chromium',width,height);
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
