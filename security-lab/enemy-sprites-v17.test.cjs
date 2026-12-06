'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const path=require('node:path');
const repoFile=(p)=>path.join(__dirname,'..',p);
const vm=require('node:vm');
const source=fs.readFileSync(repoFile('enemy-sprites-v17.js'),'utf8');
const art=[];
class FakeImage{
 constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}
 set src(src){this._src=src;art.push(this);}
 get src(){return this._src;}
}
const root={Image:FakeImage};root.window=root;
vm.runInNewContext(source,{window:root,globalThis:root});
const sprites=root.TowerEnemySpritesV17;
assert.equal(sprites.VARIANTS.length,21);
assert.equal(sprites.BOSSES.length,5);
assert.equal(sprites.getState().registered,0);
assert.equal(sprites.register({id:'invented',body:'assets/enemies/v17/invented/body.webp'}),false);
assert.equal(sprites.register({id:'scout',body:'https://example.com/a.webp'}),false);
assert.equal(sprites.register({id:'scout',body:'assets/enemies/v17/../secret.png'}),false);
assert.equal(sprites.register({id:'scout',body:'assets/enemies/v17/scout/body.webp',scale:2,pivot:[0.5,0.5]}),true);
const calls=[];const ctx={save(){calls.push('save')},restore(){calls.push('restore')},drawImage(){calls.push('draw')}};
const enemy={type:'green',variantId:'scout',radius:13,hp:10,maxHp:10,hitFlash:0};
assert.equal(sprites.render(ctx,enemy),false,'pending image must preserve legacy fallback');
assert.equal(art.length,1);
art[0].naturalWidth=128;art[0].naturalHeight=128;art[0].complete=true;art[0].onload();
assert.equal(sprites.render(ctx,enemy),true,'loaded image must draw');
assert.deepEqual(calls,['save','draw','restore']);
assert.equal(sprites.render(ctx,enemy),true,'cache should reuse image');
assert.equal(art.length,1);
const eliteTrace=[];
const eliteCanvas={filter:'none',save(){},restore(){},drawImage(){eliteTrace.push(this.filter);}};
const elite={...enemy,isElite:true},gameplay=JSON.stringify(elite);
assert.equal(sprites.render(eliteCanvas,elite),true);
assert.deepEqual(eliteTrace,['none'],'elite uses its native sprite without a per-entity filter');
assert.equal(JSON.stringify(elite),gameplay,'presentation does not mutate the elite');
sprites.setEnabled(false);
assert.equal(sprites.render(ctx,enemy),false,'disabled adapter must preserve legacy');
sprites.setEnabled(true);
assert.equal(sprites.register({id:'tank_boss',body:'assets/enemies/v17/tank_boss/body.webp',phases:['assets/enemies/v17/tank_boss/phase2.webp']}),true);
assert.equal(sprites.idFor({type:'boss',subType:'tank_boss'}),'tank_boss');
assert.equal(sprites.render(ctx,{type:'boss',subType:'tank_boss',radius:40,v12Combat:{phase:2}}),false);
assert.equal(art.length,3,'phase and default image begin loading');
art[1].onerror();
art[2].naturalWidth=128;art[2].naturalHeight=128;art[2].onload();
assert.equal(sprites.render(ctx,{type:'boss',subType:'tank_boss',radius:40,v12Combat:{phase:2}}),true,'phase error falls back to ready base sprite');
const render=fs.readFileSync(repoFile('render.js'),'utf8');
assert.match(render,/if \(!v17SpriteDrawn\) \{\s*drawCustomEnemy\(/);
assert.match(render,/TowerEnemySpritesV17\.render\(ctx, e, tx, ty, nowCompTime, enemyMotionLow\)/);
const index=fs.readFileSync(repoFile('index.html'),'utf8');
assert(index.indexOf('enemy-sprites-v17.js')>index.indexOf('enemy-visual-v4.js'));
const binaryAssets=['scout','tank_boss'];
for(const name of binaryAssets){
 const asset=fs.readFileSync(repoFile('assets/enemies/v17/'+name+'/body.webp'));
 assert.equal(asset.subarray(0,4).toString('ascii'),'RIFF');
 assert.equal(asset.subarray(8,12).toString('ascii'),'WEBP');
}
const manifest=fs.readFileSync(repoFile('enemy-sprite-manifest-v17.js'),'utf8');
assert.match(manifest,/sprites\.register\(/);
const activeArt=['scout','circuit','drone','shield','raider','amber','redrunner','tank_boss'];
for(const id of activeArt){
 const asset=fs.readFileSync(repoFile('assets/enemies/v17/'+id+'/body.webp'));
 assert.equal(asset.subarray(0,4).toString('ascii'),'RIFF',id+' RIFF signature');
 assert.equal(asset.subarray(8,12).toString('ascii'),'WEBP',id+' WEBP signature');
 assert.equal(asset.readUInt32LE(4)+8,asset.length,id+' exact RIFF byte length');
 assert(asset.length>100,id+' nonempty compressed art');
 assert.match(manifest,new RegExp(id==='tank_boss'?id:id));
}
assert.equal(activeArt.length,8);
const atlasBytes=fs.readFileSync(repoFile('assets/enemies/v17/atlas/late-eras.webp'));
assert.equal(atlasBytes.subarray(0,4).toString('ascii'),'RIFF');
assert.equal(atlasBytes.subarray(8,12).toString('ascii'),'WEBP');
assert.equal(atlasBytes.readUInt32LE(4)+8,atlasBytes.length,'atlas RIFF size');
root.location={search:'?enemyArt=classic'};
vm.runInNewContext(manifest,{window:root,globalThis:root});
assert.equal(sprites.getState().registered,26,'21 normal variants and all 5 boss sprites');
const atlasImages=art.filter(img=>img.src==='assets/enemies/v17/atlas/late-eras.webp');
assert.equal(atlasImages.length,1,'all 14 late variants share one cached image');
atlasImages[0].naturalWidth=392;atlasImages[0].naturalHeight=112;atlasImages[0].complete=true;atlasImages[0].onload();
const drawArity=[];
const tileCtx={save(){},restore(){},drawImage(...args){drawArity.push(args.length)}};
assert.equal(sprites.render(tileCtx,{type:'frost',variantId:'glacier',radius:13,hitFlash:0}),true);
assert.equal(sprites.render(tileCtx,{type:'tank',variantId:'candy',radius:20,hitFlash:0}),true);
assert.deepEqual(drawArity,[9,9],'atlas frame must use 9-argument source crop, not full atlas');

const bossAtlasBytes=fs.readFileSync(repoFile('assets/enemies/v17/atlas/bosses.webp'));
assert.equal(bossAtlasBytes.subarray(0,4).toString('ascii'),'RIFF');
assert.equal(bossAtlasBytes.subarray(8,12).toString('ascii'),'WEBP');
assert.equal(bossAtlasBytes.readUInt32LE(4)+8,bossAtlasBytes.length,'boss atlas RIFF integrity');
assert.equal(bossAtlasBytes.toString('ascii',12,16),'VP8X','boss atlas extended WebP');
const atlasWidth=1+bossAtlasBytes.readUIntLE(24,3);
const atlasHeight=1+bossAtlasBytes.readUIntLE(27,3);
assert.equal(atlasWidth,320,'four boss tiles are 80px wide');
assert.equal(atlasHeight,80);
const ids=['ranged_boss','speed_boss','frost_boss','leviathan'];
const bossImgs=art.filter(img=>img.src==='assets/enemies/v17/atlas/bosses.webp');
assert.equal(bossImgs.length,1,'all four boss identities share a single atlas cache entry');
bossImgs[0].naturalWidth=320;bossImgs[0].naturalHeight=80;
bossImgs[0].complete=true;bossImgs[0].onload();
const bossCalls=[];
const bossCtx={filter:'none',save(){},restore(){},drawImage(...args){bossCalls.push({args,filter:this.filter});}};
ids.forEach((id,slot)=>{
 assert.equal(sprites.render(bossCtx,{type:'boss',subType:id,radius:30,hitFlash:0,v12Combat:{phase:2}}),true,id+' phase 2 draws');
 assert.equal(bossCalls[slot].args.length,9,'boss atlas must use source crop');
 assert.equal(bossCalls[slot].args[1],slot*80,'correct atlas tile');
 assert.match(bossCalls[slot].filter,/^brightness\(1\./,'phase intensity visual treatment applied');
});
assert.equal(sprites.render(bossCtx,{type:'boss',subType:'leviathan',radius:32,hitFlash:0,v12Combat:{phase:3}}),true,'phase 3 draws');
assert.equal(sprites.idFor({type:'tank',subType:'tank',isElite:true}),'shield','elite tank uses armored sprite');
assert.equal(sprites.idFor({type:'runner',subType:'runner',isElite:true}),'redrunner');
assert.equal(sprites.idFor({type:'unknown',isElite:true}),null,'unknown elite keeps legacy fallback');
for(const [e,id] of [
 [{type:'frost',subType:'frost'},'ice'],
 [{type:'teleporter',subType:'purple'},'amber'],
 [{type:'green',subType:'normal'},'scout'],
 [{type:'ranged',subType:'ranged'},'drone'],
 [{type:'tank',subType:'tank'},'shield'],
 [{type:'runner',subType:'runner'},'redrunner'],
 [{type:'frost',subType:'frost',variantId:'ice'},'ice'],
 [{type:'tank',subType:'tank',variantId:'glacier'},'glacier']
]){
 const saved=JSON.stringify(e);
 assert.equal(sprites.idFor(e),id,'archetype fallback uses painted art without replacing a real themed variant');
 assert.equal(JSON.stringify(e),saved,'choosing a material never changes gameplay state');
}
assert.equal(sprites.idFor({type:'__proto__'}),null,'unknown type keeps Canvas fallback');
const visualCtx={filter:'none',save(){},restore(){},drawImage(){}};
assert.equal(sprites.render(visualCtx,{type:'boss',subType:'leviathan',radius:32,
  hp:25,maxHp:100,hitFlash:0,v12Combat:{phase:3}}),true);
assert.match(visualCtx.filter,/contrast\(1\.15\)/,'low HP changes materials, not combat stats');
// Readability pass must not change the hitbox or enemy coordinates.
const tiny={type:'runner',variantId:'redrunner',radius:7,x:0,y:0,hp:10,maxHp:10,hitFlash:0};
const original=JSON.stringify(tiny);
const tinyImg=art.find(img=>img.src==='assets/enemies/v17/redrunner/body.webp');
assert(tinyImg,'red runner asset preloaded');
tinyImg.naturalWidth=80;tinyImg.naturalHeight=80;tinyImg.complete=true;tinyImg.onload();
const smallDraw=[];
const readableCtx={save(){},restore(){},rotate(){},translate(){},scale(){},
 beginPath(){},arc(){},fill(){},stroke(){},fillRect(){},
 drawImage(...args){smallDraw.push(args)}};
assert.equal(sprites.render(readableCtx,tiny,0,0,0),true,'tiny red enemy draws on dark/red themes');
assert(smallDraw.length>0,'raster drawn');
const last=smallDraw[smallDraw.length-1];
assert(last[3]>=23,'tiny enemy display footprint is enlarged');
assert.equal(JSON.stringify(tiny),original,'readability does not change gameplay hitbox or stats');
const replacements={circuit:'green',cactus:'tank',ice:'frost',scorpion:'runner'};
for(const [id,type] of Object.entries(replacements)){
 const src='assets/enemies/v17/gemini/'+id+'.webp';
 const bytes=fs.readFileSync(repoFile(src));
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert.equal(bytes.toString('ascii',12,16),'VP8X');
 assert(bytes[20]&0x10,id+' asset has real transparency');
 assert(bytes.length<32*1024,id+' compressed tablet asset stays small');
 const entry=art.find(img=>img.src===src);
 assert(entry,id+' preloads');
 const unit={type,variantId:id,radius:13,hitFlash:0};
 assert.equal(sprites.renderPreferred(tileCtx,unit),false,id+' initially falls back');
 entry.naturalWidth=224; entry.naturalHeight=224;
 if(id==='cactus'){
  entry.onerror();
  assert.equal(sprites.renderPreferred(tileCtx,unit),false,'load error still falls back');
 }else{
  entry.onload();
  assert.equal(sprites.renderPreferred(tileCtx,unit),true,id+' draws before Canvas');
  assert.equal(drawArity.at(-1),5,'transparent image is not cropped as an atlas');
  sprites.setEnabled(false);
  assert.equal(sprites.renderPreferred(tileCtx,unit),false,'legacy mode suppresses new art');
  sprites.setEnabled(true);
 }
}
assert.equal(sprites.renderPreferred(tileCtx,{type:'tank',variantId:'candy',radius:13}),false,
 'non-replaced variant retains its existing renderer order');
assert.match(render,/!texturedEnemyDrawn && !unifiedEnemyDrawn && window.TowerUnifiedEnemyFamiliesV17/);
// Default mode opts every existing identity into textured artwork without
// loading all late-area assets during menu startup.
const modern={Image:FakeImage,location:{search:''}};modern.window=modern;
const oldCount=art.length;
vm.runInNewContext(source,{window:modern,globalThis:modern});
vm.runInNewContext(manifest,{window:modern,globalThis:modern});
const painted=modern.TowerEnemySpritesV17;
assert.equal(painted.getState().registered,26);
assert.equal(painted.getState().cacheSize,4,'first screen only preloads four early bodies');
assert.ok(!art.slice(oldCount).some(a=>/(tank_boss|titan-charge|raider|amber)\.webp$/.test(a.src)), 'no deferred bodies on cold boot');
painted.preload(['tank_boss'],true);
assert.equal(painted.getState().cacheSize,10,'four opening enemies plus the Titan body and five authored poses');
assert.deepEqual(art.slice(oldCount+4).map(a=>a.src.split('/').at(-1)),[
 'tank_boss.webp','titan-charge.webp','titan-strike.webp','titan-enter.webp','titan-down.webp','titan-hit.webp'
],'only the upcoming boss base and its specific poses are warmed');
let total=0;
for(const id of [...painted.VARIANTS,...painted.BOSSES]){
 const boss=painted.BOSSES.includes(id);
 const file='assets/enemies/v17/'+(['scout','shield','drone','sand','tank_boss'].includes(id)?'dustworks':['ranged_boss','frost_boss','leviathan','pulse','bubble','butterfly','candy','nebula','violet'].includes(id)?'studio':['scout','drone','shield','redrunner','prism','ice'].includes(id)?'repaint':'gemini')+'/'+id+'.webp';
 const bytes=fs.readFileSync(repoFile(file));
 total+=bytes.length;
 if (['nebula','violet'].includes(id)) {
  assert.equal(bytes.toString('ascii',8,16),'WEBPVP8L',id+' is lossless WebP');
  assert.equal(bytes[20],0x2f,id+' has a valid lossless frame');
  assert(bytes[24]&0x10,id+' lossless frame includes alpha');
  assert.match(fs.readFileSync(repoFile('docs/art-source/'+id+'.svg'),'utf8'),/<svg[^>]+viewBox="0 0 144 144"/);
 } else {
  assert.equal(bytes.toString('ascii',8,16),'WEBPVP8X',id+' is extended WebP');
  assert(bytes[20]&0x10,id+' has a transparent background');
 }
 assert(bytes.length<45*1024,id+' is a small game asset');
 const e=boss?{type:'boss',subType:id,radius:32}:{type:'green',variantId:id,radius:13};
 assert.equal(painted.renderPreferred(tileCtx,e),false,id+' safe before image load');
 const image=art.slice(oldCount).find(a=>a.src===file);
 assert(image,id+' resolves to distinct local art');
 image.naturalWidth=image.naturalHeight=boss?256:224;image.onload();
 assert.equal(painted.renderPreferred(tileCtx,e),true,id+' painted body draws when ready');
}
assert(total<550*1024,'all painted enemies fit within half a MiB-ish budget');
assert.match(render,/bossFamilyDrawn = !texturedEnemyDrawn && window.TowerBossFamiliesV17/);

const configured=new Map();
const capture={TowerEnemySpritesV17:{register:d=>configured.set(d.id,d),preload(){}}};
vm.runInNewContext(manifest,{window:capture});
const motionSprites=painted.VARIANTS.map(id=>configured.get(id)).filter(d=>d.step&&d.attack);
assert.equal(motionSprites.length,21,'count only variants with distinct authored travel and strike');
const motionAssets=motionSprites.flatMap(d=>[d.step,d.attack]);
assert.equal(new Set(motionAssets).size,42);
let motionBytes=0;
const poseHashes=new Set();
for(const file of motionAssets){
 const raster=fs.readFileSync(repoFile(file));
 assert.equal(raster.toString('ascii',8,16),'WEBPVP8X',file+' is extended WebP');
 assert(raster[20]&0x10,file+' has transparent background');
 assert(raster.length<20*1024,file+' uses a bounded WebP budget');
 poseHashes.add(createHash('sha256').update(raster).digest('hex'));
 motionBytes+=raster.length;
}
assert.equal(poseHashes.size,motionAssets.length,'no two movement/strike frames share the same bytes');
assert(motionBytes<400*1024,'all authored regular motion poses are under 400 KiB');
// Exercise lazy loading over the whole roster in one context, not one clean
// scene per family. Prevent the final families silently falling back after the
// image cache fills; the opening/menu preload asserted above remains small.
const beforeRoster=art.length;
let simulateStrike=false;
modern.TowerEnemyMotionV17={stepPose:()=>!simulateStrike,attackPose:()=>simulateStrike};
for(const wantsStrike of [false,true]){
 simulateStrike=wantsStrike;
 for(const d of motionSprites){
  const unit={type:'green',variantId:d.id,radius:13};
  painted.renderPreferred(tileCtx,unit);
  const src=wantsStrike?d.attack:d.step;
  const image=art.slice(oldCount).find(a=>a.src===src);
  assert(image,src+' did not load after other families filled the cache');
  image.naturalWidth=image.naturalHeight=160;image.onload();
  assert(painted.renderPreferred(tileCtx,unit),src+' now draws');
 }
}
assert.equal(art.length-beforeRoster,motionAssets.length);

// Preferred ordinary sprites bake the matte contour once and keep their
// original bitmap, rotation and game radius. A boss never draws this layer.
const layers=[];
root.document={createElement(tag){
 assert.equal(tag,'canvas');
 const layer={dataset:{},stamps:[],clears:0,getContext(){return {
  drawImage(...args){layer.stamps.push(args);},
  clearRect(){layer.clears++;},
  fillRect(){}
 };}};
 layers.push(layer);
 return layer;
}};
const markArtReady=(src,w=128,h=128)=>{
 const img=art.find(img=>img.src.endsWith(src));
 assert.ok(img,src+' expected in the loader');
 img.naturalWidth=w;img.naturalHeight=h;img.complete=true;img.onload();
 return img;
};
const tracedActions=[];
const battle={save(){},restore(){},drawImage(...args){tracedActions.push(args);}};
assert.equal(sprites.register({id:'circuit',body:'assets/enemies/v17/test/edge.webp',preferred:true,frame:[64,0,64,64]}),true);
const paintedEnemy={type:'green',variantId:'circuit',radius:12};
assert.equal(sprites.renderPreferred(battle,paintedEnemy),false);
const paintedImage=markArtReady('/test/edge.webp');
assert.equal(sprites.renderPreferred(battle,paintedEnemy),true);
assert.equal(sprites.renderPreferred(battle,paintedEnemy),true);
assert.equal(layers.length,2,'warm draws reuse the baked contour');
assert.deepEqual(layers[0].stamps[0].slice(1,5),[64,0,64,64],'contour cannot sample neighbouring atlas tiles');
assert.equal(tracedActions.length,2,'ordinary enemies use one cached draw per frame');
assert.equal(tracedActions[0][0],layers[0]);
assert.equal(layers[0].stamps.at(-1)[0],paintedImage,'full-detail original bitmap is drawn above matte edges');
assert.equal(layers[0].dataset.enemySpriteSource,paintedImage.src,'composite retains source attribution');
assert.equal(tracedActions[1][0],layers[0],'same composite is reused');
assert.equal(paintedEnemy.radius,12);
assert.equal(sprites.register({id:'tank_boss',body:'assets/enemies/v17/tank_boss/body.webp',preferred:true}),true);
assert.equal(sprites.renderPreferred(battle,{type:'boss',subType:'tank_boss',radius:25}),true);
assert.equal(tracedActions.length,3,'boss incurs only its existing sprite draw');
assert.equal(layers.length,2,'no boss canvas allocation');

const withAlternateHit={...paintedEnemy,hitFlash:1};
assert.equal(sprites.register({id:'circuit',body:'assets/enemies/v17/test/edge.webp',hit:'assets/enemies/v17/test/hit.webp',preferred:true}),true);
assert.equal(sprites.renderPreferred(battle,withAlternateHit),true,'base body still available while alternate hit bitmap loads');
assert.equal(layers.length,3,'new paint definition adds only one finished tile; charcoal scratch is reused');
assert.equal(layers[1].clears,1,'scratch is reset before re-use so silhouettes cannot bleed together');
assert.equal(tracedActions.at(-1)[0],layers[2],'re-registered art does not retain the old baked tile');
const alternateHit=markArtReady('/test/hit.webp');
const preHitDraws=tracedActions.length;
assert.equal(sprites.renderPreferred(battle,withAlternateHit),true);
assert.equal(tracedActions.length,preHitDraws+1,'alternate hit frame draws once without old silhouette');
assert.equal(tracedActions.at(-1)[0],alternateHit);

// Both authored travel and strike sprites keep the matte outline, but neither
// may reuse the original silhouette or build another contour on warm frames.
root.TowerEnemyMotionV17={stepPose:()=>true,attackPose:()=>false};
assert.equal(sprites.register({id:'raider',body:'assets/enemies/v17/test/edge.webp',preferred:true,
 step:'assets/enemies/v17/test/step.webp',attack:'assets/enemies/v17/test/strike.webp'}),true);
const articulating={...paintedEnemy,variantId:'raider'};
assert.equal(sprites.renderPreferred(battle,articulating),true,'rest available while step decodes');
const step=markArtReady('/test/step.webp');
sprites.renderPreferred(battle,articulating);
const stepTile=tracedActions.at(-1)[0];
assert.equal(stepTile.dataset.enemySpriteSource,step.src);
sprites.renderPreferred(battle,articulating);
assert.equal(tracedActions.at(-1)[0],stepTile,'separate travel contour is cached');
root.TowerEnemyMotionV17.attackPose=()=>true;
assert.equal(sprites.renderPreferred(battle,articulating),true,'travel available while strike decodes');
const strike=markArtReady('/test/strike.webp');
sprites.renderPreferred(battle,articulating);
const strikeTile=tracedActions.at(-1)[0];
assert.equal(strikeTile.dataset.enemySpriteSource,strike.src);
assert.notEqual(strikeTile,stepTile,'strike keeps its own contour, not rest or travel');
sprites.renderPreferred(battle,articulating);
assert.equal(tracedActions.at(-1)[0],strikeTile,'separate strike contour is cached');
console.log('V17 sprite registry/loader/fallback and raster assets checks passed');
