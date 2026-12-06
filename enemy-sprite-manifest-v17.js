/* LOST SIGNAL V17 · Painted game sprites.
 * Art-only registry; Canvas remains the fallback while an image loads or fails.
 */
(function(root){'use strict';
 const sprites=root.TowerEnemySpritesV17;
 if(!sprites)return;
 const query=root.location?.search||'';
 const artMode=/(?:[?&])enemyArt=(classic|legacy|baseline)(?:&|$)/.exec(query)?.[1];
 const additionalPoses=new Set([
  'amber','cactus','circuit','raider','scorpion',
  'redrunner','ice','glacier','snowghost','violet','prism',
  'void','nebula','pulse','bubble','butterfly','candy'
 ]);
 const regularPose=id=>!artMode&&additionalPoses.has(id)?{
   step:'assets/enemies/v17/regular-poses/'+id+'-step.webp',
   attack:'assets/enemies/v17/regular-poses/'+id+'-strike.webp'
 }:{};
 sprites.register({
   id:'scout',body:'assets/enemies/v17/scout/body.webp',
   pivot:[0.5,0.5],facing:'down',scale:1.24
 });
 sprites.register({
   id:'tank_boss',body:'assets/enemies/v17/tank_boss/body.webp',
   pivot:[0.5,0.5],facing:'down',scale:1.13,phaseIntensity:[1.10,1.22]
 });
 // Layer 5: one 320x80 transparent atlas, four distinct boss silhouettes.
 // Each 80x80 frame is a complete raster body, not an overlay on legacy vectors.
 const bossVariants=[
   ['ranged_boss',0,1.24,[1.13,1.25]],
   ['speed_boss',1,1.35,[1.16,1.28]],
   ['frost_boss',2,1.34,[1.10,1.23]],
   ['leviathan',3,1.37,[1.14,1.29]]
 ];
 for(const [id,slot,scale,phaseIntensity] of bossVariants){
   sprites.register({
     id,body:'assets/enemies/v17/atlas/bosses.webp',
     frame:[slot*80,0,80,80],pivot:[0.5,0.5],
     facing:'down',scale,phaseIntensity
   });
 }
 // Gemini concept art is keyed to existing visual IDs only. These four bodies
 // opt in ahead of the unified Canvas art, which remains their loading/error fallback.
 const texturedBodies=[
   ['circuit','down',1.54], // teal beetle
   ['cactus','down',1.40],  // copper rock crab
   ['ice','up',1.48],       // glacial ray
   ['scorpion','up',1.68]   // green mantis
 ];
 const texturedIds=new Set(texturedBodies.map(([id])=>id));
 for(const [id,facing,scale] of texturedBodies){
   sprites.register({id,body:'assets/enemies/v17/gemini/'+id+'.webp',facing,scale,preferred:true,...regularPose(id)});
 }
 // Layer 4: first two complete standard-enemy families.
 const earlyVariantIds=['circuit','drone','shield','raider','amber','redrunner'];
 for(const id of earlyVariantIds){
   if(texturedIds.has(id))continue;
   sprites.register({
     id,body:'assets/enemies/v17/'+id+'/body.webp',
     pivot:[0.5,0.5],facing:'down',scale:id==='amber'?1.20:1.34
   });
 }
 // Layer 4: compact atlas, preserving its original tile indices.
 // A frame is an explicit [x, y, width, height] tile in a 7x2, 56px WebP atlas.
 const atlasIds=['ice','glacier','snowghost','scorpion','cactus','sand','violet',
                 'prism','void','nebula','pulse','bubble','butterfly','candy'];
 for(let i=0;i<atlasIds.length;i++){
   const id=atlasIds[i];
   if(texturedIds.has(id))continue;
   sprites.register({
     id,body:'assets/enemies/v17/atlas/late-eras.webp',
     frame:[(i%7)*56,Math.floor(i/7)*56,56,56],
     pivot:[0.5,0.5],facing:'down',
     scale:id==='glacier'||id==='cactus'?1.4:1.28
   });
 }
 if(artMode!=='classic'){
   // Existing visual IDs only. Contact sheets and individual repaints keyed and
   // fitted separately to preserve silhouettes at phone combat scale.
   const repaintIds=new Set(['scout','drone','shield','redrunner','prism','ice']);
   const creatures=[
     ['scout',1.52],['drone',1.54],['shield',1.43],['raider',1.48],
     ['amber',1.40],['redrunner',1.58],['violet',1.46],['prism',1.44],['ice',1.48],
     ['glacier',1.46],['snowghost',1.58],['sand',1.56],['void',1.50],
     ['nebula',1.48],['pulse',1.46],['bubble',1.40],['butterfly',1.57],['candy',1.45]
   ];
   const bosses=[
     ['tank_boss',1.22,[1.10,1.22]],['ranged_boss',1.30,[1.13,1.25]],
     ['speed_boss',1.47,[1.16,1.28]],['frost_boss',1.42,[1.10,1.23]],
     ['leviathan',1.46,[1.14,1.29]]
   ];
   const handEdged = new Set(['pulse','bubble','butterfly','candy','nebula','violet']);
   for(const [id,scale,phaseIntensity] of [...creatures,...bosses]){
     const folder=handEdged.has(id)?'studio':(['ranged_boss','frost_boss','leviathan'].includes(id))?'studio':repaintIds.has(id)?'repaint':'gemini';
     sprites.register({id,body:'assets/enemies/v17/'+folder+'/'+id+'.webp',
       facing:'down',scale,phaseIntensity,preferred:true,fineEdge:handEdged.has(id),...regularPose(id)});
   }
 }
 // Dustworks: original painted silhouettes. The previous art remains available
 // as a visual QA baseline; it is a presentation toggle, not a save setting.
 if(!artMode){
   sprites.register({id:'tank_boss',body:'assets/enemies/v17/dustworks/tank_boss.webp',
     windup:'assets/enemies/v17/dustworks/titan-charge.webp',
     enter:'assets/enemies/v17/boss-poses/titan-enter.webp',release:'assets/enemies/v17/boss-poses/titan-strike.webp',
     down:'assets/enemies/v17/boss-poses/titan-down.webp',hit:'assets/enemies/v17/boss-poses/titan-hit.webp',
     facing:'right',pivot:[.47,.51],scale:1.46,phaseIntensity:[1.06,1.12],preferred:true,fineEdge:true});
   for(const [id,scale] of [['scout',1.62],['shield',1.54],['drone',1.65],['sand',1.65]]){
     sprites.register({id,body:'assets/enemies/v17/dustworks/'+id+'.webp',
       facing:'right',scale,preferred:true,fineEdge:true,
       step:'assets/enemies/v17/dustworks/'+id+'-step.webp',
       attack:'assets/enemies/v17/'+(id==='scout'?'regular-poses':'dustworks')+'/'+id+'-strike.webp'});
   }
 }
 // Articulated painted encounter frames. Baseline uses the original bodies.
 if(!artMode){
   for(const [id,folder,stem,impact,scale,phaseIntensity] of [
     ['ranged_boss','studio','hiperiyon','recoil',1.30,[1.13,1.25]],
     ['speed_boss','gemini','phantom','strike',1.47,[1.16,1.28]],
     ['frost_boss','studio','kryos','release',1.42,[1.10,1.23]],
     ['leviathan','studio','leviathan','strike',1.46,[1.14,1.29]]
   ]){
     const pose='assets/enemies/v17/boss-poses/'+stem;
     sprites.register({id,body:'assets/enemies/v17/'+folder+'/'+id+'.webp',
       windup:pose+'-windup.webp',release:pose+'-'+impact+'.webp',down:pose+'-down.webp',
       enter:pose+'-enter.webp',hit:pose+'-hit.webp',
       facing:'down',scale,phaseIntensity,preferred:true,fineEdge:true});
   }
 }
 if(artMode==='legacy'){
   sprites.setEnabled(false);
 }else if(artMode==='classic'){
   sprites.preload(['scout','circuit','drone','shield','raider','amber','redrunner',
                    ...atlasIds,'tank_boss',...bossVariants.map(([id])=>id)]);
 }else{
   // Only prefetch opening-wave bodies. A boss warms its own assets near
   // the encounter; late-area enemies draw a fallback until the body arrives.
   sprites.preload(['scout','circuit','drone','shield']);
 }
})(typeof window!=='undefined'?window:globalThis);
