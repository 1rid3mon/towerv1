'use strict';
// Staged production build with touch input; deterministic live renderer fixture,
// not a physical phone or a synthetic preview disconnected from renderGame().
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require('playwright');
const base = path.resolve(process.argv[2]||'.');
const out = path.resolve(process.argv[3]||'/tmp/dustworks-poses');
const engine = process.env.BROWSER_ENGINE||'chromium';
const origin = 'https://appassets.androidplatform.net';
const types = {'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
// Explicit matrix; when a group is added it must run in both phone geometries.
const groups = [
 ['shield','drone','sand'],['scout','circuit','raider'],['amber','scorpion','cactus'],
 ['redrunner','ice','glacier'],['snowghost','violet','prism'],['void','nebula','pulse'],
 ['bubble','butterfly','candy']
];
if(process.env.POSE_GROUPS) {
 const selected=process.env.POSE_GROUPS.split(';').map(part=>part.split(','));
 assert(selected.every(ids=>ids.length>=1&&ids.length<=3&&ids.every(id=>/^[a-z]+$/.test(id))));
 groups.splice(0,groups.length,...selected);
}
fs.mkdirSync(out,{recursive:true});

;(async()=>{
 const browser=await pw[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  for(const [width,height] of [[568,320],[844,390]])for(const ids of groups){
   const scene=engine+'-'+width+'-'+ids[0];
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'no-preference'});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   try{
    await page.route('**/*',r=>{
     const url=new URL(r.request().url()),file=path.resolve(base,'.'+url.pathname);
     if(url.origin!==origin||!file.startsWith(base+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
     return r.fulfill({path:file,contentType:types[path.extname(file)]||'application/octet-stream'});
    });
    await page.goto(origin+'/index.html');
    await page.locator('#mode-endless-button').tap();
    await page.evaluate(ids=>{
     isPaused=true;
     syncPlaybackControls();
     resizeCanvas();
     if(typeof clearBattleNotices==='function')clearBattleNotices();
     let before;
     const sprites=new Set();
     const draw=CanvasRenderingContext2D.prototype.drawImage;
     CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
      const id=(img?.src||img?.dataset?.enemySpriteSource)?.match(/\/(?:gemini|dustworks|regular-poses|repaint|studio)\/([a-z_-]+)\.webp$/)?.[1];
      if(id&&this.canvas===canvas)sprites.add(id);
      return draw.call(this,img,...args);
     };
     enemies=ids.map((variantId,i)=>({
      type:variantId==='drone'?'ranged':'tank',subType:variantId==='drone'?'ranged':'tank',variantId,
      x:canvas.width*(.23+.265*i),y:canvas.height*(i%2===0?.42:.24),
      radius:15,hp:100,maxHp:100,hitFlash:0,animPhase:0,attackCooldown:1,dashCooldown:0
     }));
     projectiles=[];
     const inspect=()=>({save:localStorage.getItem(SAVE_KEY),hp:tower.hp,wave:game.wave});
     window.poseProbe={sprites:()=>[...sprites].sort(),reset:()=>sprites.clear(),
      move:()=>{for(const e of enemies)e.x+=2},
      cooldown:n=>{for(const e of enemies)e.attackCooldown=n},
      snapshot:()=>{before=inspect()},
      unchanged:()=>{const after=inspect();return {save:before.save===after.save,hp:before.hp===after.hp,wave:before.wave===after.wave}}};
    },ids);
    await page.waitForFunction(ids=>ids.every(id=>poseProbe.sprites().includes(id)),ids);
    await page.screenshot({path:path.join(out,scene+'-rest.png')});
    await page.evaluate(()=>{poseProbe.snapshot();poseProbe.reset()});
    for(let i=0;i<24;i++){
     await page.evaluate(()=>poseProbe.move());
     await page.waitForTimeout(31);
    }
    assert.ok(await page.evaluate(ids=>ids.every(id=>poseProbe.sprites().includes(id+'-step')),ids),'each new alternate travel bitmap is drawn');
    // Keep decreasing the real countdown field until candidate image decode
    // completes. The direct gameplay state is never changed by pose rendering.
    await page.evaluate(()=>poseProbe.reset());
    await page.evaluate(()=>poseProbe.cooldown(.30));
    await page.waitForTimeout(45);
    for(const n of [.14,.12,.10,.08,.06,.04,.02,1.2]){
     await page.evaluate(n=>poseProbe.cooldown(n),n);
     await page.waitForTimeout(42);
    }
    assert.ok(await page.evaluate(ids=>ids.every(id=>poseProbe.sprites().includes(id+'-strike')),ids),'each new attack bitmap is drawn');
    await page.screenshot({path:path.join(out,scene+'-strike.png')});
    assert.deepEqual(await page.evaluate(()=>poseProbe.unchanged()),{save:true,hp:true,wave:true});
    assert.deepEqual(errors,[]);
    console.log(engine,width+'x'+height,ids.join(','),'travel/strike bitmaps drawn in battle, no save/wave/HP changes');
   }finally{await page.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
