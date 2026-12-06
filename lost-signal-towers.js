/* Lost Signal · Workshop editions. Painted hull, receiver and articulated barrels; legacy hull fallbacks.
 * World coordinates, aim, recoil and barrel count come from the existing renderer.
 * Colors are surfaces: paint, patina, brushed metal and rubber. No emissive trim.
 */
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,INK='#161916',GASKET='#242625',SHADE='#292b27';
const MATERIAL={
 slate:['#51636b','#809093','#35464d','#c1b8a0'],
 rust:['#76544a','#aa7662','#4a3732','#b7a384'],
 cream:['#9b947e','#c2b9a2','#625c4d','#594d3e'],
 navy:['#4c606a','#7e8990','#303d48','#b3a081'],
 olive:['#5d6651','#899078','#393f33','#b9ab92'],
 ochre:['#837049','#b59b64','#554930','#c7b891'],
 frost:['#7a8990','#a2afb0','#4a5d66','#c1b9a4'],
 dark:['#4c4948','#817773','#29282a','#b09a86'],
 violet:['#6b606a','#97878f','#403840','#baa892'],
 red:['#794d43','#aa7564','#472f2d','#bdad91'],
 rose:['#896960','#b38e87','#59444a','#bfb19a'],
 wood:['#826b55','#b59776','#584331','#b0a794']
};
// Authored hull plan, material, field stamp and specific treatment (not rarity).
// Flat coordinate lists avoid allocations during play after the initial read.
const DESIGNS={
 default_cyber:['slate','01','vent',[-20,-24,18,-24,27,-15,27,17,19,25,-19,25,-27,17,-27,-15]],
 pass_relay_copper:['ochre','CU','rail',[-21,-25,20,-25,30,-12,30,13,19,25,-22,25,-31,14,-31,-15]],
 pass_tower_ash:['rust','ASH','slats',[-29,-24,-12,-21,-5,-28,11,-27,18,-21,29,-23,23,-12,29,0,24,13,28,23,14,22,6,28,-11,26,-17,20,-30,23,-24,11,-30,-2,-23,-14]],
 pass_tower_frost:['frost','FST','blocks',[-30,-15,-20,-14,-17,-25,17,-25,20,-14,30,-16,31,15,21,14,16,25,-16,25,-21,15,-30,17]],
 pass_horizon_signal:['violet','HZ','lens',[-19,-24,-1,-19,14,-28,24,-19,24,-5,31,6,22,22,6,24,-5,18,-23,24,-30,13,-24,1,-32,-11]],
 pass_relay_ceramic:['cream','CR','rail',[-26,-20,-20,-27,18,-27,27,-20,26,-8,31,1,24,9,27,20,18,27,-20,27,-27,20,-25,8,-31,1,-26,-8]],
 pass_tower_salt:['cream','SALT','blocks',[-26,-19,-16,-19,-16,-27,19,-27,19,-19,28,-19,28,19,19,19,19,27,-16,27,-16,19,-26,19]],
 pass_tower_gully:['olive','GLY','slats',[-30,-12,-25,-23,-15,-26,-5,-20,13,-24,30,-15,27,-5,30,2,26,13,17,26,-1,24,-9,20,-23,23,-31,10,-25,0]],
 pass_tower_zenith:['rose','ZTH','lens',[-30,-18,-15,-26,10,-23,24,-13,31,5,21,23,5,29,-8,21,-24,24,-29,14,-20,3,-30,-3]],
 kurt_kaan:['frost','KAAN','chevrons',[-29,-22,-18,-24,-10,-16,11,-23,29,-17,23,-1,29,15,11,22,-10,17,-18,25,-28,20,-24,5,-31,-4]],
 dgdvrn:['ochre','DGD','stamp',[-24,-23,19,-23,22,-16,29,-16,29,15,22,15,18,23,-24,23,-24,14,-30,14,-30,-16,-24,-16]],
 black_hole:['dark','BH','lens',[-23,-18,-13,-26,9,-27,21,-21,29,-8,28,12,18,24,-3,27,-19,22,-28,12,-29,-7]],
 nane_tower:['olive','NANE','veins',[-23,-20,-11,-22,-4,-27,12,-24,27,-16,27,13,14,24,-5,28,-14,21,-26,18,-31,8,-32,-10]],
 sunkas_tower:['ochre','SUN','radial',[-25,-23,-15,-28,-4,-22,9,-28,19,-22,28,-24,26,-10,32,-2,27,10,28,23,15,22,7,29,-5,22,-17,27,-26,21,-25,9,-31,-1,-25,-10]],
 ates_tower:['rust','ATES','radial',[-24,-26,-11,-22,0,-28,14,-24,27,-16,26,-5,31,4,26,14,26,25,11,25,-3,29,-15,24,-26,25,-25,13,-31,4,-26,-7]],
 teyzir_tower:['navy','TZR','coils',[-28,-22,-11,-22,-8,-17,12,-21,24,-25,31,-17,26,-8,26,8,31,16,24,24,12,20,-8,17,-11,22,-28,22]],
 bubblegum:['rose','GUM','pods',[-22,-20,-15,-26,-3,-24,6,-19,16,-25,25,-19,27,-9,24,-1,31,7,27,19,18,25,7,21,-2,26,-13,24,-22,16,-30,12,-30,-2,-25,-9]],
 cyber_samurai:['red','SAM','slats',[-28,-26,-9,-24,0,-18,17,-24,28,-17,22,-8,30,0,22,8,27,18,16,24,0,18,-9,24,-28,26,-23,15,-26,0,-23,-14]],
 snowman:['cream','SN','pods',[-14,-26,14,-26,22,-17,20,-9,29,0,30,16,21,24,-19,25,-28,16,-27,0,-18,-8,-22,-15]],
 star_cruiser:['navy','SC','vents',[-29,-19,-15,-16,-4,-25,9,-27,18,-16,26,-9,32,0,26,9,18,16,9,27,-4,25,-15,16,-29,19,-24,6,-30,0,-24,-6]],
 dragon:['rust','DRA','scales',[-31,-24,-13,-20,-5,-27,12,-22,17,-15,28,-13,31,0,26,11,16,15,10,25,-7,27,-14,20,-31,24,-25,10,-29,0,-25,-10]],
 fighter_jet:['frost','FJ','airframe',[-30,-10,-18,-19,-12,-24,-5,-23,5,-12,17,-13,31,0,17,13,5,12,-5,23,-12,24,-18,19,-30,10,-24,0]],
 lion:['ochre','LIO','radial',[-24,-19,-21,-25,-12,-26,-5,-23,7,-27,16,-25,24,-20,28,-12,27,-4,31,3,29,12,23,18,20,24,11,27,4,23,-7,28,-17,23,-23,18,-28,13,-31,1,-27,-9]],
 tiger:['rust','TGR','stripes',[-27,-23,-15,-25,-8,-20,14,-23,25,-16,26,-7,30,0,26,9,25,18,14,23,-8,20,-17,26,-28,21,-26,9,-30,0,-26,-7]],
 sofa:['violet','SOF','pads',[-27,-19,-19,-22,-13,-28,15,-28,22,-22,28,-21,28,19,20,22,17,26,-14,26,-20,22,-28,19]],
 robot:['slate','RBT','blocks',[-27,-23,-13,-23,-9,-28,11,-28,16,-23,29,-23,29,-5,25,-3,25,7,29,9,29,22,16,22,11,27,-11,27,-16,22,-27,22,-27,9,-23,6,-23,-6,-27,-9]],
 fire_demon:['red','FD','chevrons',[-29,-26,-12,-21,-6,-26,13,-23,23,-15,28,-7,25,0,30,7,24,15,14,24,-6,27,-12,21,-30,26,-24,13,-28,0,-24,-12]],
 car:['red','CAR','stripes',[-27,-21,-15,-23,-10,-18,11,-19,16,-22,26,-21,26,-12,30,-9,30,9,26,12,26,22,16,22,10,18,-11,18,-16,22,-27,22,-27,11,-30,8,-30,-9,-27,-13]],
 monkey:['wood','MK','pods',[-27,-18,-24,-25,-15,-27,-8,-22,10,-22,17,-26,25,-24,29,-18,27,-7,27,10,23,18,15,23,-13,26,-24,20,-28,9,-26,0]],
 tree:['olive','TR','veins',[-26,-13,-20,-24,-10,-23,-3,-29,7,-25,19,-26,25,-19,28,-10,24,0,32,8,25,17,19,24,6,23,-7,29,-18,23,-17,16,-29,15,-31,6,-25,-2]],
 sleep_emoji:['ochre','ZZ','pads',[-27,-19,-18,-22,-14,-27,15,-27,19,-23,29,-18,28,18,20,22,15,27,-15,27,-20,22,-28,18]],
 alien:['olive','51','lens',[-31,-9,-24,-18,-15,-21,-7,-27,10,-26,17,-21,26,-16,32,-4,28,9,22,17,13,19,7,26,-8,26,-15,20,-25,17,-32,7]],
 bird:['navy','BRD','airframe',[-30,-20,-15,-18,-4,-23,11,-16,20,-12,28,-7,30,1,25,9,14,12,8,16,-1,22,-14,20,-30,24,-23,11,-25,3,-22,-7]],
 water_bottle:['frost','H2O','rail',[-24,-22,-13,-24,17,-24,22,-15,30,-12,30,12,22,15,17,24,-13,24,-24,22,-28,13,-28,-13]],
 chair:['dark','CH','pads',[-29,-21,-19,-24,-13,-21,11,-22,24,-19,27,-10,29,-9,29,10,25,12,25,22,13,24,-10,20,-21,25,-29,20,-27,9,-30,0,-27,-7]],
 table:['wood','TB','rail',[-29,-23,-17,-23,-17,-25,19,-25,19,-23,29,-23,29,23,19,23,19,25,-17,25,-17,23,-29,23]],
 pizza:['ochre','PZ','radial',[-26,-20,-17,-24,-12,-25,-5,-22,11,-26,20,-21,28,-12,26,-7,31,0,28,13,22,20,13,26,2,26,-8,22,-18,25,-27,17,-29,8,-26,0,-30,-10]],
 toilet:['cream','WC','pods',[-29,-23,-17,-23,-12,-19,11,-22,24,-14,29,-5,29,8,23,17,10,24,-9,22,-17,19,-29,19]]
};
const descriptor=id=>DESIGNS[Object.hasOwn(DESIGNS,id)?id:'default_cyber'];
const ids=Object.freeze(Object.keys(DESIGNS));
function trace(c,pts,scale=1,dx=0,dy=0){
 c.beginPath();c.moveTo(pts[0]*scale+dx,pts[1]*scale+dy);
 for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i]*scale+dx,pts[i+1]*scale+dy);
 c.closePath();
}
function materialFace(c,start,base,end,x,y){
 // Fake-test / reduced Canvas contexts still get the same surface geometry.
 const g=c.createLinearGradient?.(-x,-y,x,y);
 if(!g?.addColorStop)return base;
 g.addColorStop(0,start);g.addColorStop(.22,base);g.addColorStop(1,end);
 return g;
}
function poly(c,pts,fill,stroke=INK,width=1.15,scale=1,dx=0,dy=0){
 trace(c,pts,scale,dx,dy);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function disc(c,x,y,r,fill,stroke=null,width=1){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function line(c,x,y,x2,y2,color,w=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function bolt(c,x,y,bright){
 disc(c,x,y,2.25,INK);disc(c,x-.25,y-.3,1.4,bright);
 line(c,x-1,y+.45,x+.7,y-.65,INK,.6);
}
const HULL_TILE=76,HULL_ORIGIN=38;
const hullTiles=new Map();
function coatWear(c,skinId,mat,pts,rim,under,mark){
 // Authored wear recipe runs once per hull cache. Restrict scuffs to the paint
 // plane, with longer brushed scratches following the plate's grain.
 let seed=0;for(const ch of skinId)seed=(seed*31+ch.charCodeAt(0))>>>0;
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 c.save();trace(c,pts,.87,0,-1.3);c.clip();
 for(let i=0;i<120;i++){
  const x=-31+next()*62,y=-29+next()*58,jitter=next(),shade=next();
  c.globalAlpha=shade*.18+.035;
  const width=mat==='wood'?(1.2+jitter*4):(.55+jitter*2.3);
  line(c,x,y,x+width,y+(mat==='wood'?jitter*.30:jitter*.45-.2),shade>.47?rim:under,(jitter>.9?.75:.43));
 }
 // Purposeful scrape clusters along the service edge, with exposed primer at
 // the cut and a dark occlusion mark next to it rather than light emission.
 for(let i=0;i<4;i++){
  const x=-25+next()*50,y=(i<2?-1:1)*(8+next()*13),d=2+next()*4;
  c.globalAlpha=.40;
  line(c,x,y,x+d,y-1.3,under,1.35);
  c.globalAlpha=.47;
  line(c,x+.4,y+.6,x+d*.8,y-.6,mark,.65);
 }
 c.restore();
}
function paintHull(c,skinId,textured=false){
 const [mat,,finish,pts]=descriptor(skinId), [paint,rim,under,mark]=MATERIAL[mat];
 c.save();c.shadowBlur=0;c.shadowOffsetY=0;
 // Opaque, extruded depth beneath a moving turret. Ground shadow is painted
 // with three alpha silhouettes rather than any glow filter.
 poly(c,pts,'#10120f30',null,1,1.06,2,4);
 poly(c,pts,'#10120f65',null,1,1.016,2,3.5);
 poly(c,pts,INK,INK,1.3,1,0,2.4);
 poly(c,pts,materialFace(c,under,under,INK,24,23),INK,1.25,1,0,.8);
 poly(c,pts,materialFace(c,rim,paint,under,28,26),INK,.85,.986,0,-1.1);
 poly(c,pts,materialFace(c,rim,paint,under,30,31),INK,.75,.89,0,-1.3);
 if(textured)coatWear(c,skinId,mat,pts,rim,under,mark);
 // Four larger recessed fasteners sit inside the hull, not outside it.
 for(const x of [-16,16])for(const y of [-13,13])bolt(c,x,y,rim);
 // Flank design has a painted texture/inset, not a glowing accent or halo.
 for(const sign of [-1,1]){
  c.save();c.scale(1,sign);
  if(finish==='rail'||finish==='blocks'){
   poly(c,[-18,-16,-14,-21,15,-21,19,-17,15,-15,-14,-15],under);
   rect(c,-10,-20,20,1.4,mark);
   if(finish==='blocks')for(const x of [-13,-3,7])rect(c,x,-19,5,3,rim);
  }else if(finish==='veins'||finish==='chevrons'||finish==='airframe'){
   poly(c,[-21,-16,-13,-21,4,-22,19,-15,9,-16,2,-18,-6,-18,-13,-15],under);
   line(c,-17,-17,1,-20,mark,1.2);line(c,2,-20,14,-17,rim,.9);
  }else if(finish==='coils'||finish==='pods'){
   for(const x of [-11,0,11]){disc(c,x,-19,3.1,under,INK);line(c,x-1,-20,x+1,-20,rim,1.1);}
  }else if(finish==='radial'||finish==='scales'||finish==='stripes'){
   for(const x of [-10,-3,4,11])poly(c,[x-2,-18,x+2,-21,x+4,-20,x,-17],(x<0?under:mark),null);
  }else{
   rect(c,-11,-20,22,4,GASKET);
   for(let i=-3;i<=3;i++)rect(c,i*3,-19.8,1.1,2.6,rim);
  }
  c.restore();
 }
 // Static tooling marks on the near plating. No time / RNG changes the surface.
 line(c,-12,20,-7,20,rim,.7);line(c,-11,21,-8,21,under,.65);
 line(c,11,-20,14,-20,rim,.6);
 c.restore();
 return true;
}
// A few recognizable forms are stamped into the turret face, as physical
// fittings rather than an animated aura. The coat of paint alone isn't the design.
let fieldHull, ceramicReceiver;
const painted = {
 default_cyber: {stem:'field-sentinel', flank:32, hullHeight:67, tail:14, headHeight:26},
 pass_relay_ceramic: {stem:'ceramic-breaker', flank:33, hullHeight:72, tail:15, headHeight:27}
};
const paintedImages=new Map();
const usePaintedArt = !/(?:[?&])towerArt=baseline(?:&|$)/.test(root.location?.search || '');
function art(id,part,c){
 if(!usePaintedArt||!Object.hasOwn(painted,id)||typeof root.Image!=='function'||typeof c.drawImage!=='function')return null;
 const src='assets/station/towers/'+painted[id].stem+'-'+part+'.webp';
 if(!paintedImages.has(src)){
  const image=new root.Image();
  image.decoding='async';
  image.src=src;
  paintedImages.set(src,image);
 }
 const image=paintedImages.get(src);
 return image.complete&&image.naturalWidth>0?image:null;
}
function paintedBase(c,id){
 const sprite=art(id,'hull',c);
 if(!sprite)return false;
 const w=painted[id].flank*2,h=w*sprite.naturalHeight/sprite.naturalWidth;
 c.save();
 // Ground contact is kept across scales, not baked into the moving receiver.
 c.fillStyle='#19181366';
 c.beginPath();c.ellipse(0,h*.09,w*.43,h*.42,0,0,TAU);c.fill();
 c.drawImage(sprite,-w/2,-h/2,w,h);
 c.restore();
 return true;
}
const useDustworksArt = !/(?:[?&])enemyArt=(baseline|classic|legacy)(?:&|$)/.test(root.location?.search || '');
function paintedCeramicReceiver(c){
 if(!useDustworksArt||typeof root.Image!=='function'||typeof c.drawImage!=='function')return false;
 if(!ceramicReceiver){
  ceramicReceiver=new root.Image();
  ceramicReceiver.src='assets/station/towers/dustworks-ceramic-receiver.webp';
 }
 if(!ceramicReceiver.complete||!ceramicReceiver.naturalWidth)return false;
 c.drawImage(ceramicReceiver,-19,-13.5,37,27);
 return true;
}
function paintedFieldHull(c){
 if(typeof root.Image!=='function'||typeof c.drawImage!=='function')return false;
 if(!fieldHull){
  fieldHull=new root.Image();
  fieldHull.src='assets/station/towers/default-field-hull.webp';
 }
 if(!fieldHull.complete||!fieldHull.naturalWidth)return false;
 c.drawImage(fieldHull,-30,-30,60,60);
 return true;
}
function draw(c,skinId){
 if(!c||typeof c.save!=='function')return false;
 const id=Object.hasOwn(DESIGNS,skinId)?skinId:'default_cyber';
 if(paintedBase(c,id))return true;
 if(id==='default_cyber'&&paintedFieldHull(c))return true;
 if(root.document?.createElement&&typeof c.drawImage==='function'){
  let tile=hullTiles.get(id);
  if(!tile){
   tile=root.document.createElement('canvas');tile.width=HULL_TILE*2;tile.height=HULL_TILE*2;
   const back=tile.getContext('2d');
   if(!back)return paintHull(c,id);
   back.scale(2,2);back.translate(HULL_ORIGIN,HULL_ORIGIN);paintHull(back,id,true);
   hullTiles.set(id,tile);
  }
  c.drawImage(tile,-HULL_ORIGIN,-HULL_ORIGIN,HULL_TILE,HULL_TILE);
  return true;
 }
 return paintHull(c,id);
}
function personality(c,id,paint,rim,under,mark){
 switch(id){
 case 'kurt_kaan':
 case 'dragon':
 case 'fire_demon':
  poly(c,[0,-6,4,-9,6,-4,12,-3,14,0,12,3,6,4,4,9,0,6,3,3,1,0,3,-3],under,INK,.85);
  line(c,8,-2,11,-1,mark,1.1);line(c,8,2,11,1,mark,1.1);
  return;
 case 'lion':
  for(let i=0;i<7;i++){const theta=(i-3)*PI/5;disc(c,5+Math.cos(theta)*5,Math.sin(theta)*5,1.75,rim,under,.45);}
  disc(c,5,0,4.8,under,INK,.85);line(c,7,-1,8,1,mark,1.1);
  return;
 case 'car':
 case 'tiger':
  for(const y of [-5,2])line(c,-2,y,11,y-2,mark,2);
  return;
 case 'robot':
  rect(c,2,-5,9,10,under);rect(c,4,-4,2,8,'#ab7770');line(c,7,-4,7,4,rim);
  return;
 case 'snowman':
  disc(c,4,0,5.6,rim,INK,.85);disc(c,7,-2,1,under);disc(c,7,2,1,under);
  poly(c,[7,-.8,12,.2,7,1.4],'#b58162',null);
  return;
 case 'water_bottle':
  poly(c,[0,-5,6,-5,9,-2,12,-2,12,2,9,2,6,5,0,5],under,INK,.7);
  line(c,1,-3,7,-3,rim,1.6);line(c,10,-2,10,2,mark);
  return;
 case 'pizza':
  poly(c,[0,-6,0,6,12,0],rim,INK,.8);
  disc(c,3,-2,1.4,'#83534c');disc(c,3,2,1.4,'#83534c');disc(c,7,.15,1.2,'#83534c');
  return;
 case 'toilet':
  disc(c,6,0,6.5,rim,INK,1);disc(c,6,0,4,under,paint,.8);
  line(c,2,-4,5,-5,mark);
  return;
 case 'alien':
  poly(c,[0,-4,5,-6,11,-4,11,4,5,6,0,4],rim,under,.8);
  disc(c,7,-2.3,1.8,under);disc(c,7,2.3,1.8,under);
  return;
 case 'cyber_samurai':
  for(const y of [-5,5]){line(c,-1,y,10,y+Math.sign(y)*2,under,2.8);line(c,3,y,9,y+Math.sign(y)*2,mark,1.1);}
  return;
 case 'black_hole':
  disc(c,4,0,7,under,mark,.75);disc(c,4,0,4.5,INK);
  c.beginPath();c.arc(4,0,5.4,-1.3,.45);c.strokeStyle=rim;c.lineWidth=1.3;c.stroke();
  return;
 }
 if(id==='nane_tower'||id==='tree'){
  poly(c,[0,0,5,-5,12,-2,9,3,4,5],under,INK,.8);
  line(c,2,1,10,-1,rim);line(c,5,.5,7,-2.5,rim,.7);
  return;
 }
 return false;
}
function drawTurret(c,id,angle,recoil,barrelCount){
 const [mat,stamp,finish]=descriptor(id), [paint,rim,under,mark]=MATERIAL[mat];
 const head=art(id,'head',c);
 const pipe=art(id,'barrel',c);
 c.save();c.rotate(angle);
 // Same aim, recoil and offsets as the existing legacy barrels.
 const wide=finish==='blocks'||finish==='radial', long=finish==='airframe'||finish==='rail';
 const length=long?23:wide?21:19, baseWidth=wide?8:7;
 for(let i=0;i<barrelCount;i++){
  const norm=i-(barrelCount-1)/2;
  const y=barrelCount===2?norm*9.5:barrelCount===3?norm*6.5:barrelCount>=4?norm*4.8:0;
  const fan=barrelCount===3?norm*.12:barrelCount>=4?norm*.13:0;
  const l=length+(barrelCount>=3&&Math.abs(norm)<.6?2.5:0);
  const w=barrelCount>=4?Math.max(4.5,baseWidth-1.5):barrelCount>=2?Math.max(5.5,baseWidth-1):baseWidth;
  const x=6-recoil,tip=x+l,e=w/2;
  c.save();c.translate(0,y);c.rotate(fan);
  if(pipe)c.drawImage(pipe,x,-e,l,w);
  else{
   poly(c,[x,-e,tip-1,-e*.78,tip,e*.77,x,e],under,INK,1.15);
   line(c,x+2,-e+1,tip-2,-e*.74+1,rim,.9);
   rect(c,tip-4,-e*.91,3.7,e*1.82,paint);
   rect(c,tip-1,-e*.65,1.8,e*1.3,INK);
  }
  if(recoil>.25){
   const flash=Math.min(1,recoil/4);
   c.globalAlpha=flash*.8;
   poly(c,[tip,-e*.62,tip+3+flash*3,0,tip,e*.62,tip+1,0],'#e3c59a',null);
   c.globalAlpha=1;
  }
  c.restore();
 }
 if(head){
  const def=painted[id],h=def.headHeight,w=h*head.naturalWidth/head.naturalHeight;
  c.drawImage(head,-def.tail-recoil*.23,-h/2,w,h);
  c.restore();
  return true;
 }
 if((id==='default_cyber'||!id)&&paintedCeramicReceiver(c)){
  c.restore();
  return true;
 }
 const plate=finish==='lens'?[-15,-8,-8,-13,6,-13,15,-7,15,7,6,13,-8,13,-15,8]:
             wide?[-16,-9,-11,-14,6,-14,13,-9,16,-5,16,5,13,9,6,14,-11,14,-16,9]:
             finish==='airframe'?[-16,-6,-3,-12,9,-9,16,0,9,9,-3,12,-16,6]:
             [-15,-9,-10,-13,7,-11,15,-7,15,7,7,11,-10,13,-15,9];
 poly(c,plate,'#1c1d1a9f',null,1,1.06,1.1,2.5);
 poly(c,plate,under,INK,1.4);
 poly(c,plate,materialFace(c,rim,paint,under,14,11),null,1,.97,0,-1);
 poly(c,plate,materialFace(c,rim,paint,under,16,12),INK,.65,.84,0,-1);
 poly(c,[-13,-8,-8,-11,-3,-10,-7,-7,-10,-3,-13,-4],rim,null);
 if(personality(c,id,paint,rim,under,mark)!==false){
  // The individual fitting is already painted.
 }else if(finish==='lens'){
  disc(c,3,0,6,GASKET,INK,1.2);disc(c,3,0,3.4,under,rim,.8);
  line(c,2,-1.4,4,-1.5,rim,.8);
 }else if(finish==='chevrons'||finish==='airframe'){
  poly(c,[-4,-3,5,-5,11,0,5,5,-4,3],GASKET);
  line(c,-2,-2,5,-2,mark,1.1);
 }else if(finish==='pads'||finish==='pods'){
  for(const y of [-4,4]){
   disc(c,6,y,3,under,INK,.8);line(c,5,y-1,7,y-1,rim,.8);
  }
 }else{
  rect(c,1,-5,10,10,under);
  for(let i=0;i<3;i++)rect(c,3+i*2,-3.5,1,7,INK);
  line(c,2,-5,10,-5,rim,.75);
 }
 c.textAlign='center';c.textBaseline='middle';c.font='bold 5.1px monospace';c.fillStyle=mark;
 c.fillText(stamp,-6,1);
 line(c,-10,6,-7.5,5.4,rim,.58);line(c,-10.4,6.5,-9.2,6.1,under,.44);
 c.restore();
 return true;
}
function drawAccent(c){
 if(!c||typeof c.save!=='function')return false;
 // Two recessed edge chips, not a big animated targeting ring.
 c.save();
 line(c,-18,15,-15,16,SHADE,1);line(c,15,-13,18,-12,SHADE,.9);
 c.restore();
 return true;
}
// Fixed-size matte thumbnails need room for these taller, non-square
// silhouettes. The live-world transform is deliberately left untouched.
function previewScale(id,width,height,preferred,offsetX=0,offsetY=0){
 if(!Object.hasOwn(painted,id))return preferred;
 const def=painted[id],pad=2;
 return Math.min(preferred,(width-2*(pad+Math.abs(offsetX)))/(def.flank*2),
  (height-2*(pad+Math.abs(offsetY)))/def.hullHeight);
}
root.TowerLostSignalTowers=Object.freeze({draw,drawTurret,drawAccent,previewScale,IDS:ids,
 getState(){return {style:'lost-signal-workshop-matte',radius:34,visualOnly:true,paintedRasterSkins:Object.keys(painted)};}});
})(typeof window!=='undefined'?window:globalThis);
