/* LOST SIGNAL V17: sprite registry, bounded loader and safe legacy fallback.
 * Presentation only: never mutate combat, enemy IDs, save state, or economy.
 */
(function(root){'use strict';
const VARIANTS=['scout','circuit','drone','shield','raider','amber','violet','prism','ice','glacier','snowghost','redrunner','scorpion','cactus','sand','void','nebula','pulse','bubble','butterfly','candy'];
const BOSSES=['tank_boss','ranged_boss','speed_boss','frost_boss','leviathan'];
const ids=new Set([...VARIANTS,...BOSSES]);
// Combat archetypes exist before their first theme-specific art unlock. Route
// those spawns to a readable painted body instead of the old geometric fallback.
// Elites use the same mapping; their separate gold rank marker is unchanged.
const paintedFamily=new Map([
 ['green','scout'],['tank','shield'],['runner','redrunner'],
 ['ranged','drone'],['teleporter','amber'],['purple','amber'],['frost','ice']
]);
const registry=new Map([...ids].map(id=>[id,Object.freeze({id,body:null,hit:null,phases:null,pivot:[0.5,0.5],scale:1,facing:'up'})]));
const images=new Map();
const bossPoseImages=new Map();
const MAX_BOSS_POSES=32;
// Rendering-only state; no writes to combat state or save payloads.
const bossReleaseUntil = new WeakMap();
const bossEnterUntil = new WeakMap();
let recentWreck = null;
const MAX_CACHE=64; // 21 regular bodies × three matte states, plus one spare.
const MAX_BODY_IMAGES=72; // 63 regular states + five boss bodies and the Titan charge.
// Bake each painted body once with matte edges, keeping one scene draw per
// creature; no live shadow, filter or pixel read.
const paintedBodies=new Map();
const EDGE_RES=160;
const EDGE_PAD=8;
let matteScratch=null;
const edgeOffsets=[[-1,0],[1,0],[0,-1],[0,1],[-0.707,-0.707],[-0.707,0.707],[0.707,-0.707],[0.707,0.707]];
function mattePaintedBody(def,img,pose=false){
 const frame=pose?null:def.frame;
 // Body definitions distinguish atlas frames. A dedicated pose has its own
 // decoded bitmap, so key that tile separately and keep the same contrast edge.
 const key=pose?img:def;
 if(paintedBodies.has(key))return paintedBodies.get(key);
 if(paintedBodies.size>=MAX_CACHE||!root.document?.createElement)return null;
 if(frame&&(frame[0]+frame[2]>img.naturalWidth||frame[1]+frame[3]>img.naturalHeight))return null;
 let body=null;
 try{
  const tile=root.document.createElement('canvas');
  tile.width=tile.height=EDGE_RES+EDGE_PAD*2;
  const ink=tile.getContext('2d');
  if(ink){
   const stamp=(x,y)=>{
    if(frame)ink.drawImage(img,...frame,x,y,EDGE_RES,EDGE_RES);
    else ink.drawImage(img,x,y,EDGE_RES,EDGE_RES);
   };
   // Warm stone against dark ground, charcoal next to the body on pale ground.
   // The two matte tones follow the sprite alpha rather than drawing a halo.
   const outer=def.fineEdge?3.8:6.6, inner=def.fineEdge?1.8:3.3;
   for(const [x,y] of edgeOffsets)stamp(EDGE_PAD+x*outer,EDGE_PAD+y*outer);
   ink.globalCompositeOperation='source-in';
   ink.fillStyle=def.fineEdge?'rgba(183,174,152,0.72)':'rgba(217,203,173,0.88)';
   ink.fillRect(0,0,tile.width,tile.height);
   // The core is copied synchronously; only the finished tile is cached.
   // Reuse one scratch instead of creating an expendable canvas per species.
   const core=matteScratch||(matteScratch=root.document.createElement('canvas'));
   const resized=core.width!==tile.width||core.height!==tile.height;
   if(resized)core.width=core.height=tile.width;
   const charcoal=core.getContext('2d');
   if(charcoal){
    if(!resized){charcoal.globalCompositeOperation='source-over';charcoal.clearRect(0,0,core.width,core.height);}
    for(const [x,y] of edgeOffsets){
     if(frame)charcoal.drawImage(img,...frame,EDGE_PAD+x*inner,EDGE_PAD+y*inner,EDGE_RES,EDGE_RES);
     else charcoal.drawImage(img,EDGE_PAD+x*inner,EDGE_PAD+y*inner,EDGE_RES,EDGE_RES);
    }
    charcoal.globalCompositeOperation='source-in';
    charcoal.fillStyle='#21201c';
    charcoal.fillRect(0,0,core.width,core.height);
    ink.globalCompositeOperation='source-over';
    ink.drawImage(core,0,0);
    stamp(EDGE_PAD,EDGE_PAD);
    if(tile.dataset)tile.dataset.enemySpriteSource=img.src;
    body=tile;
   }
  }
 }catch(_){/* Original sprite remains usable if the composite cannot be made. */}
 paintedBodies.set(key,body);
 return body;
}
let enabled=true;
function safeAsset(src){
 return typeof src==='string' && /^assets\/enemies\/v17\/[a-z0-9_-]+\/[a-z0-9_-]+\.(?:webp|png)$/.test(src);
}
function valid(def){
 if(!def||!ids.has(def.id)||!safeAsset(def.body))return false;
 if(def.hit!=null&&!safeAsset(def.hit))return false;
 if(def.step!=null&&(!safeAsset(def.step)||def.frame))return false;
 if(def.attack!=null&&(!VARIANTS.includes(def.id)||!safeAsset(def.attack)||def.frame))return false;
 if(def.release!=null&&(!BOSSES.includes(def.id)||!safeAsset(def.release)||def.frame))return false;
 if(def.enter!=null&&(!BOSSES.includes(def.id)||!safeAsset(def.enter)||def.frame))return false;
 if(def.down!=null&&(!BOSSES.includes(def.id)||!safeAsset(def.down)||def.frame))return false;
 if(def.windup!=null&&(!BOSSES.includes(def.id)||!safeAsset(def.windup)||def.frame))return false;
 if(def.phases!=null&&(!Array.isArray(def.phases)||def.phases.length>4||!def.phases.every(safeAsset)))return false;
 if(def.preferred!=null&&typeof def.preferred!=='boolean')return false;
 if(def.fineEdge!=null&&typeof def.fineEdge!=='boolean')return false;
 if(def.pivot!=null&&(!Array.isArray(def.pivot)||def.pivot.length!==2||!def.pivot.every(n=>Number.isFinite(n)&&n>=0&&n<=1)))return false;
 if(def.scale!=null&&(!Number.isFinite(def.scale)||def.scale<=0||def.scale>3))return false;
 if(def.facing!=null&&!['up','down','left','right'].includes(def.facing))return false;
 if(def.phaseIntensity!=null&&(!Array.isArray(def.phaseIntensity)||def.phaseIntensity.length!==2||!def.phaseIntensity.every(n=>Number.isFinite(n)&&n>=1&&n<=1.5)))return false;
 if(def.frame!=null&&(!Array.isArray(def.frame)||def.frame.length!==4||!def.frame.every(Number.isInteger)||def.frame[0]<0||def.frame[1]<0||def.frame[2]<1||def.frame[3]<1||def.frame[2]>1024||def.frame[3]>1024))return false;
 return true;
}
function register(def){
 if(!valid(def))return false;
 paintedBodies.delete(registry.get(def.id));
 registry.set(def.id,Object.freeze({id:def.id,body:def.body,hit:def.hit||null,step:def.step||null,windup:def.windup||null,attack:def.attack||null,release:def.release||null,enter:def.enter||null,down:def.down||null,
   preferred:def.preferred===true,fineEdge:def.fineEdge===true,phases:def.phases?Object.freeze([...def.phases]):null,
   pivot:Object.freeze(def.pivot?[...def.pivot]:[0.5,0.5]),scale:def.scale||1,facing:def.facing||'up',frame:def.frame?Object.freeze([...def.frame]):null,phaseIntensity:def.phaseIntensity?Object.freeze([...def.phaseIntensity]):null}));
 return true;
}
function imageFor(src){
 if(!safeAsset(src)||typeof root.Image!=='function')return null;
 const isBossPose=src.startsWith('assets/enemies/v17/boss-poses/');
 const cache=isBossPose?bossPoseImages:images;
 if(cache.has(src))return cache.get(src);
 if(cache.size>=(isBossPose?MAX_BOSS_POSES:MAX_BODY_IMAGES))return null;
 const entry={src,status:'loading',img:null};
 cache.set(src,entry);
 try{
  const img=new root.Image();
  entry.img=img;
  img.onload=()=>{entry.status=img.naturalWidth>0&&img.naturalHeight>0?'ready':'error';};
  img.onerror=()=>{entry.status='error';};
  img.src=src;
  if(img.complete&&img.naturalWidth>0&&img.naturalHeight>0)entry.status='ready';
 }catch(_){entry.status='error';}
 return entry;
}
function idFor(enemy){
 if(!enemy)return null;
 if(enemy.type==='boss')return enemy.subType||'leviathan';
 if(ids.has(enemy.variantId))return enemy.variantId;
 return paintedFamily.get(enemy.subType)||paintedFamily.get(enemy.type)||null;
}
const facingAngles=Object.freeze({up:-Math.PI/2,down:Math.PI/2,left:Math.PI,right:0});
function readyImage(src){
 if(!src)return null;
 const candidate=imageFor(src);
 return candidate?.status==='ready'?candidate:null;
}
function renderSprite(ctx,enemy,tx,ty,timeMs,low,id,def){
 if(!enabled||!ctx||!enemy||!Number.isFinite(enemy.radius)||enemy.radius<=0)return false;
 if(!def||!def.body)return false;
 const phase=Number(enemy.v12Combat?.phase)||1;
 const phaseSrc=def.phases&&phase>1?def.phases[phase-2]:null;
 const hitSrc=enemy.hitFlash>0?def.hit:null;
 const stepSrc=def.step&&root.TowerEnemyMotionV17?.stepPose?.(enemy,timeMs,low)?def.step:null;
 const threat=def.windup?root.endlessBossThreatCue?.(enemy):'';
 const windupSrc=def.windup&&(!!threat||(id==='tank_boss'&&enemy.duelRockWindup>0))?def.windup:null;
 const enterSrc=def.enter&&Number(timeMs)<(bossEnterUntil.get(enemy)||0)?def.enter:null;
 const releaseSrc=def.release&&Number(timeMs)<(bossReleaseUntil.get(enemy)||0)?def.release:null;
 const attackSrc=def.attack&&root.TowerEnemyMotionV17?.attackPose?.(enemy,timeMs,low)?def.attack:null;
 // Keep the same fallback priority with no candidate list in the render loop.
 const entry=readyImage(hitSrc)||readyImage(releaseSrc)||readyImage(windupSrc)||readyImage(enterSrc)||readyImage(phaseSrc)||readyImage(attackSrc)||readyImage(stepSrc)||readyImage(def.body);
 const chosenSrc=entry?.src;
 if(!entry)return false;
 const img=entry.img;
 // Display-only footprint: prevent transparent atlas margins and dark skins
 // from making small enemies disappear. Hitbox/pathing remain enemy.radius.
 const boss=enemy.type==='boss';
 // Keep enlarged sprites visually useful without pretending their hitboxes grew.
 // Crowded waves need bounded sprites; a 1.9x ceiling prevents giant impostors.
 const minBody=boss?46:enemy.isElite?34:28;
 const baseSize=enemy.radius*2*(def.scale||1);
 const size=Math.max(baseSize,Math.min(minBody,baseSize*1.9));
 const motion=root.TowerEnemyMotionV17;
 const animation=motion&&typeof motion.frame==='function'?motion.frame(enemy,timeMs,low):null;
 try{
  ctx.save();
  try{
   // Orient a baked sprite towards the same target used by legacy combat art.
   if(Number.isFinite(tx)&&Number.isFinite(ty)&&Number.isFinite(enemy.x)&&Number.isFinite(enemy.y)){
    const base=facingAngles[def.facing]||0;
    ctx.rotate(Math.atan2(ty-enemy.y,tx-enemy.x)-base);
   }
   // Small, deterministic movement applies only to sprites (not gameplay coordinates).
   if(animation){
    if(animation.bob&&typeof ctx.translate==='function')ctx.translate(0,animation.bob);
    if(animation.tilt&&typeof ctx.rotate==='function')ctx.rotate(animation.tilt);
    if(animation.scale!==1&&typeof ctx.scale==='function')ctx.scale(animation.scale,animation.scale);
    // This family already has visible vents; keep hit/attack cues, not extra exhaust dots.
    if(motion.under&&!def.fineEdge)motion.under(ctx,enemy,animation,size);
   }
   // Only a boss gets a material filter. Applying one to every elite body
   // sends rotated sprites through a costly intermediate canvas layer. The
   // combat painter already uses a gold ring/markers for the elite rank.
   if(boss&&typeof ctx.filter==='string'){
    const effects=[];
    if(def.phaseIntensity&&phase>1){
     const factor=def.phaseIntensity[Math.min(phase-2,1)];
     effects.push('brightness('+factor.toFixed(2)+') saturate('+Math.min(1.6,factor+0.15).toFixed(2)+')');
    }
    if(Number(enemy.maxHp)>0&&Number(enemy.hp)/enemy.maxHp<0.35){
     effects.push('contrast(1.15) saturate(0.90)');
    }
    if(effects.length)ctx.filter=effects.join(' ');
   }
   // LOST SIGNAL visual language: dark tactical backing + thin colored
   // signature rim. Draw BEFORE sprite, never over enemy detail or hit indicators.
   // The textured creatures have their own silhouette. A small ground shadow
   // separates them from the grid without enclosing them in a white vector ring.
   if(def.preferred && typeof ctx.ellipse==='function'){
    const matteBoss = boss && def.fineEdge;
    ctx.fillStyle=matteBoss?'rgba(18,14,12,0.30)':'rgba(0,4,10,0.55)';
    ctx.beginPath();
    ctx.ellipse(0,size*(matteBoss ? .10 : .14),size*.37,size*(matteBoss ? .17 : .27),0,0,Math.PI*2);
    ctx.fill();
   }else if(!def.preferred && typeof ctx.beginPath==='function'&&typeof ctx.arc==='function'&&typeof ctx.fill==='function'){
    ctx.save();
    try{
     // Red/redrunner sprites on the saturated red arena need a cool neutral edge;
     // the original warm class cue remains in their tracking notch and body.
     const hot=enemy.type==='runner'||(id==='redrunner'||id==='amber'||id==='scorpion');
     const tone=hot?'#a5f3fc':enemy.isElite?'#fff0b5':'#e0f2fe';
     const rim=Math.max(12,size*0.44);
     ctx.fillStyle='rgba(3,9,20,0.90)';
     ctx.beginPath();ctx.arc(0,0,rim,0,Math.PI*2);ctx.fill();
     if(typeof ctx.stroke==='function'){
      ctx.strokeStyle=tone;
      ctx.globalAlpha=0.96;
      ctx.lineWidth=Math.max(1.3,Math.min(1.95,size*0.052));
      ctx.beginPath();ctx.arc(0,0,rim+1.1,-Math.PI*0.92,Math.PI*0.66);ctx.stroke();
     }
     // A single tiny white tracking notch reads like the allied HUD markers.
     if(typeof ctx.fillRect==='function'){
      ctx.globalAlpha=0.96;ctx.fillStyle=hot?'#ffd2a6':'#f0fbff';
      ctx.fillRect(-1.1,-rim-3.5,2.2,2.2);
     }
    }finally{ctx.restore();}
   }
   // The original bitmap remains available for fallback and the brief hit overlay.
   const drawBody=()=>{
    if(def.frame&&chosenSrc===def.body){
      const [sx,sy,sw,sh]=def.frame;
      if(sx+sw>img.naturalWidth||sy+sh>img.naturalHeight)throw new Error('Sprite frame outside atlas');
      ctx.drawImage(img,sx,sy,sw,sh,-size*def.pivot[0],-size*def.pivot[1],size,size);
    }else{
      ctx.drawImage(img,-size*def.pivot[0],-size*def.pivot[1],size,size);
    }
   };
   // Boss cues, explicit hit frames, and classic vector art keep their own treatment.
   const pose=chosenSrc===stepSrc||chosenSrc===attackSrc;
   const matte=def.preferred&&!boss&&(chosenSrc===def.body||pose) ? mattePaintedBody(def,img,pose) : null;
   if(matte){
    const pad=size*EDGE_PAD/EDGE_RES;
    ctx.drawImage(matte,-size*def.pivot[0]-pad,-size*def.pivot[1]-pad,size+2*pad,size+2*pad);
   }else drawBody();
   if(animation&&motion.over){
    // Restore the boss material filter after drawing FX, even in lightweight test contexts.
    const materialFilter=boss&&typeof ctx.filter==='string'&&ctx.filter!=='none'?ctx.filter:null;
    try{
     if(materialFilter!==null)ctx.filter='none';
     motion.over(ctx,enemy,animation,size);
    }finally{
     if(materialFilter!==null)ctx.filter=materialFilter;
    }
   }
   // The legacy painter supplied a hit response; preserve a restrained one for sprites.
   if(enemy.hitFlash>0&&!hitSrc){
    ctx.globalAlpha=Math.min(.32,Math.max(0,Number(enemy.hitFlash)||0)*.32);
    ctx.globalCompositeOperation='screen';
    drawBody();
   }
  }finally{ctx.restore();}
  return true;
 }catch(_){return false;}
}
function render(ctx,enemy,tx,ty,timeMs,low){
 const id=idFor(enemy);
 return renderSprite(ctx,enemy,tx,ty,timeMs,low,id,registry.get(id));
}
function renderPreferred(ctx,enemy,tx,ty,timeMs,low){
 const id=idFor(enemy);
 const def=registry.get(id);
 return def?.preferred===true && renderSprite(ctx,enemy,tx,ty,timeMs,low,id,def);
}
function preload(idsToLoad,poses=false){
 if(!enabled)return;
 for(const id of idsToLoad||[]){
  const def=registry.get(id);
  if(def?.body)imageFor(def.body);
  if(poses&&def?.windup)imageFor(def.windup);
  if(poses&&def?.release)imageFor(def.release);
  if(poses&&def?.enter)imageFor(def.enter);
  if(poses&&def?.down)imageFor(def.down);
  if(poses&&def?.hit)imageFor(def.hit);
 }
}
root.TowerEnemySpritesV17=Object.freeze({
 VARIANTS:Object.freeze([...VARIANTS]),BOSSES:Object.freeze([...BOSSES]),
 register,render,renderPreferred,preload,idFor,
 markBossAttack(enemy,timeMs){
  if(enemy?.type!=='boss'||!Number.isFinite(timeMs)||!registry.get(enemy.subType)?.release)return;
  // Boss art follows a genuine volley, independent of render rate and mechanics.
  bossReleaseUntil.set(enemy,timeMs+210);
 },
 markBossEnter(enemy,timeMs){
  if(enemy?.type!=='boss'||!Number.isFinite(timeMs)||!registry.get(enemy.subType)?.enter)return;
  bossEnterUntil.set(enemy,timeMs+460);
 },
 markBossDown(enemy,tx,ty,timeMs){
  if(enemy?.type!=='boss'||!Number.isFinite(timeMs)||!registry.get(enemy.subType)?.down)return;
  recentWreck={id:enemy.subType,x:enemy.x,y:enemy.y,tx,ty,radius:enemy.radius,at:timeMs};
 },
 drawBossWreck(ctx,timeMs){
  const wreck=recentWreck;
  if(!enabled||!ctx||!wreck)return false;
  const elapsed=timeMs-wreck.at;
  if(elapsed>=720){recentWreck=null;return false;}
  if(elapsed<0)return false;
  const def=registry.get(wreck.id);
  const entry=readyImage(def?.down);
  if(!entry)return false;
  const size=Math.max(wreck.radius*2*def.scale,40);
  ctx.save();
  try{
   ctx.translate(wreck.x,wreck.y);
   ctx.rotate(Math.atan2(wreck.ty-wreck.y,wreck.tx-wreck.x)-facingAngles[def.facing]);
   ctx.globalAlpha*=Math.min(1,(720-elapsed)/270);
   ctx.drawImage(entry.img,-size*def.pivot[0],-size*def.pivot[1],size,size);
  }finally{ctx.restore();}
  return true;
 },
 setEnabled(v){enabled=!!v;},
 getState(){return {enabled,registered:[...registry.values()].filter(d=>d.body).length,cacheSize:images.size+bossPoseImages.size};}
});
})(typeof window!=='undefined'?window:globalThis);
