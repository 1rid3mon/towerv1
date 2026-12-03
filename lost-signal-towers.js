/* LOST SIGNAL · Stage 1.6 common tower chassis.
 * Always under each existing collectible tower costume. Accent markers paint on
 * top without masking skins, aiming, projectiles, shields, or turret barrels.
 * Presentation only: all unlocked skins and save keys remain untouched.
 */
(function(root){'use strict';
const PI=Math.PI,TAU=PI*2,INK='#08111f',HULL='#172b3a',STEEL='#365267',EDGE='#d8ecf5';
const GROUPS=Object.freeze({
 warm:['ates_tower','fire_demon','dragon','lion','tiger','sunkas_tower','dgdvrn','toilet'],
 frost:['snowman','nane_tower','tree','star_cruiser'],
 crimson:['cyber_samurai','fighter_jet','car','kurt_kaan','robot'],
 violet:['black_hole','sofa','bubblegum'],
 gold:['kurt_kaan','dgdvrn','lion','tiger','sunkas_tower'],
});
const PASS_COLORS=Object.freeze({
 pass_relay_copper:'#ebbc7a',pass_tower_ash:'#fb9876',pass_tower_frost:'#9be9e7',pass_horizon_signal:'#f5c688'
});
function accent(id){
 if(Object.hasOwn(PASS_COLORS,id))return PASS_COLORS[id];
 if(GROUPS.violet.includes(id))return '#d1b5ff';
 if(GROUPS.crimson.includes(id))return '#f5ad9d';
 if(GROUPS.warm.includes(id))return '#edc08d';
 if(GROUPS.frost.includes(id))return '#a1e6ec';
 return '#8fd4de';
}
function polygon(c,pts,fill,stroke,width=1.2){
 c.beginPath();c.moveTo(pts[0][0],pts[0][1]);
 for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);
 c.closePath();
 if(fill){c.fillStyle=fill;c.fill();}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function passChassis(c,id){
 const color=PASS_COLORS[id];
 const copper=id==='pass_relay_copper';
 c.save();
 try {
  c.fillStyle='#02090db5';c.beginPath();c.ellipse(1,7,35,28,0,0,TAU);c.fill();
  if(copper) {
   // Four broad enamel skids flank an exposed copper receiver; tall sections are recessed.
   polygon(c,[[-25,-22],[23,-22],[33,-12],[33,15],[22,26],[-24,26],[-33,15],[-33,-12]],'#15222a','#9a7f60');
   polygon(c,[[-24,-21],[23,-21],[31,-13],[22,-13],[18,-17],[-19,-17],[-24,-13],[-31,-13]],'#ae956f');
   for(const x of [-27,19]) {
    polygon(c,[[x,-22],[x+8,-19],[x+8,22],[x,26],[x-4,18],[x-4,-17]],'#b9aa85','#392d27');
    c.fillStyle='#4a4339';c.fillRect(x-2,-18,6,35);
    for(let i=0;i<4;i++) {
     c.fillStyle=i===1?'#f2be74':'#9d694b';c.fillRect(x-2,-15+i*8,6,3);
    }
    c.fillStyle='#efe1b7';c.fillRect(x,-20,3,2);c.fillRect(x,20,3,2);
   }
   c.strokeStyle='#303c40';c.lineWidth=4;c.beginPath();c.arc(0,0,17,0,TAU);c.stroke();
  }else if(id==='pass_tower_ash'){
   // Swept pressure-bulkheads and paired heat vents echo the swallow companion.
   polygon(c,[[-33,-25],[-17,-22],[-8,-29],[9,-29],[18,-23],[32,-25],[27,-13],[33,-5],[33,7],[27,14],[32,27],[16,24],[9,29],[-9,29],[-18,24],[-33,27],[-27,14],[-33,7],[-33,-5],[-27,-13]],'#232127','#edd6b7',1.5);
   for(const flip of [-1,1]){
    c.save();c.scale(1,flip);
    polygon(c,[[-29,-23],[-16,-21],[-8,-27],[9,-27],[17,-22],[28,-23],[21,-17],[10,-18],[3,-22],[-4,-22],[-12,-17],[-22,-17]],'#cfb498','#3c3033',1);
    polygon(c,[[-23,-12],[-14,-17],[-8,-14],[-13,-9],[-22,-7]],'#87443c','#ed916a',1.1);
    polygon(c,[[15,-17],[23,-11],[22,-7],[13,-9],[10,-14]],'#87443c','#ed916a',1.1);
    c.fillStyle='#ffae82';c.fillRect(-24,-12,4,2);c.fillRect(19,-11,4,2);
    c.restore();
   }
   c.strokeStyle='#493136';c.lineWidth=4;c.beginPath();c.arc(0,0,17,0,TAU);c.stroke();
  }else if(id==='pass_tower_frost'){
   // A four-footed ice seal with large negative spaces between ram blocks.
   polygon(c,[[-33,0],[-18,-26],[17,-26],[33,0],[17,26],[-18,26]],'#142842','#b8dce1',1.55);
   polygon(c,[[-28,0],[-15,-21],[14,-21],[28,0],[14,21],[-15,21]],'#243d55','#7ab0b9',1.5);
   for(const v of [[1,1],[-1,1],[1,-1],[-1,-1]]){
    c.save();c.scale(v[0],v[1]);
    polygon(c,[[15,-17],[20,-28],[29,-27],[32,-19],[25,-9],[20,-9]],'#94aab9','#e5f5f7',1.25);
    polygon(c,[[20,-25],[26,-25],[29,-20],[24,-13],[21,-14]],'#537383','#18283c',1);
    c.fillStyle=color;c.fillRect(22,-19,5,2);
    c.restore();
   }
   c.strokeStyle='#102337';c.lineWidth=5;c.beginPath();c.arc(0,0,16,0,TAU);c.stroke();
  }else{
   // Broken rangefinder shell with open spaces at three swept arrays.
   polygon(c,[[0,-28],[11,-17],[25,-17],[31,-5],[23,8],[26,23],[11,26],[0,18],[-14,26],[-29,22],[-26,7],[-33,-4],[-26,-18],[-12,-17]],'#282b50','#ceb2a9');
   for(let i=0;i<3;i++){
    c.save();c.rotate(i*TAU/3);
    polygon(c,[[-20,-20],[-10,-25],[-5,-20],[-9,-13],[-18,-12],[-25,-17]],'#a697b4','#393151');
    polygon(c,[[3,-30],[12,-26],[14,-21],[8,-20],[3,-25]],'#60587d','#ead29d');
    c.fillStyle=color;c.fillRect(-19,-18,7,1.5);
    c.restore();
   }
   c.strokeStyle='#18182f';c.lineWidth=4;c.beginPath();c.arc(0,0,18,0,TAU);c.stroke();
  }
 }finally{c.restore();}
}
function drawPassBody(c,id){
 if(!Object.hasOwn(PASS_COLORS,id))return false;
 const copper=id==='pass_relay_copper';
 c.save();
 try {
  // Opaque beveled centre, fixed footprint: no combat attributes are consulted.
  c.shadowBlur=0;c.shadowOffsetY=0;
  if(copper){
   polygon(c,[[-13,-11],[-7,-17],[8,-17],[15,-10],[15,11],[8,17],[-8,17],[-15,10]],'#674331','#f0c492',1.7);
   polygon(c,[[-11,-9],[-6,-13],[6,-13],[11,-8],[11,9],[6,13],[-7,13],[-11,8]],'#242d30','#b48464',1);
   c.fillStyle='#9b6140';c.fillRect(-9,-7,18,3);c.fillRect(-9,4,18,3);
   c.fillStyle='#efac61';c.fillRect(-6,-3,12,5);
   c.fillStyle='#fff1c1';c.fillRect(-4,-2,8,2);
  }else if(id==='pass_tower_ash'){
   polygon(c,[[-16,-7],[-10,-15],[8,-13],[17,-7],[17,7],[8,13],[-10,15],[-16,7]],'#4b3033','#e8cdb3',1.7);
   polygon(c,[[-12,-5],[-6,-11],[7,-10],[12,-5],[9,0],[12,5],[7,10],[-6,11],[-12,5]],'#25252b','#d18d72',1.2);
   polygon(c,[[-7,-3],[1,-6],[8,0],[1,6],[-7,3],[-3,0]],'#ec6c49','#ffe2bf',1);
   c.fillStyle='#fff0d5';c.fillRect(-5,-1,8,2);
  }else if(id==='pass_tower_frost'){
   polygon(c,[[-16,0],[-8,-14],[8,-14],[16,0],[8,14],[-8,14]],'#233b56','#daeef0',1.65);
   polygon(c,[[-11,0],[-5,-9],[5,-9],[11,0],[5,9],[-5,9]],'#284f68','#7adbd8',1.2);
   polygon(c,[[-6,0],[0,-6],[6,0],[0,6]],'#a6eadf','#ecfffa',1.15);
   c.fillStyle='#d0f4ef';c.fillRect(-13,-1,3,2);c.fillRect(10,-1,3,2);
  }else{
   polygon(c,[[0,-17],[15,-8],[16,10],[0,16],[-16,10],[-15,-8]],'#2f2948','#f1c893',1.65);
   polygon(c,[[0,-12],[10,-5],[10,7],[0,12],[-10,7],[-10,-5]],'#42335d','#d9a47b',1.25);
   polygon(c,[[0,-10],[6,-3],[4,7],[-2,10],[-6,1]],'#ffecb8','#fff9de');
   polygon(c,[[0,-10],[-1,-1],[4,7],[6,-3]],'#c98955');
   c.fillStyle='#f4d096';c.fillRect(-13,5,3,2);c.fillRect(10,5,3,2);
  }
 }finally{c.restore();}
 return true;
}
function draw(c,skinId,time){
 if(!c||typeof c.save!=='function')return false;
 if(Object.hasOwn(PASS_COLORS,skinId)){passChassis(c,skinId);return true;}
 const color=accent(skinId);
 c.save();
 try{
  // A substantial cast-metal receiver keeps the core readable at phone scale.
  // The body is art only: tower coordinates, attack range and collision stay intact.
  c.fillStyle='rgba(0,0,0,.48)';
  c.beginPath();c.ellipse(1,7,36,29,0,0,TAU);c.fill();
  polygon(c,[[-19,-28],[19,-28],[31,-16],[31,17],[18,30],[-18,30],[-31,17],[-31,-16]],'#070f18','#51616a',1.2);
  polygon(c,[[-18,-25],[18,-25],[28,-15],[28,15],[16,26],[-16,26],[-28,15],[-28,-15]],'#263841','#92a1a5',1);
  // Bevels face a consistent upper-left light source instead of neon outlines.
  polygon(c,[[-18,-25],[18,-25],[28,-15],[23,-13],[15,-20],[-16,-20],[-23,-13],[-28,-15]],'#50616a');
  polygon(c,[[28,-15],[28,15],[16,26],[-16,26],[-28,15],[-23,12],[-14,21],[14,21],[23,12],[23,-13]],'#14222d');
  for(let i=0;i<4;i++){
   c.save();c.rotate(i*PI/2);
   polygon(c,[[-8,-23],[-7,-33],[7,-33],[8,-23]],'#12202a','#5b6c72',1);
   c.fillStyle='#090f17';c.fillRect(-5,-30,10,5);
   c.fillStyle=color;c.fillRect(-4,-28,8,1.3);
   c.fillStyle='#779099';c.fillRect(-6,-24,2,2);c.fillRect(4,-24,2,2);
   c.restore();
  }
  c.fillStyle='#07121c';c.strokeStyle='#607882';c.lineWidth=1.4;
  c.beginPath();c.arc(0,0,21,0,TAU);c.fill();c.stroke();
  c.strokeStyle='#152d3c';c.lineWidth=4;
  c.beginPath();c.arc(0,0,18,0,TAU);c.stroke();
  c.strokeStyle=color;c.lineWidth=1.4;
  for(let i=0;i<3;i++){const a=i*TAU/3+.18;c.beginPath();c.arc(0,0,18,a,a+.62);c.stroke();}
  // Recessed status lamps and rivets provide scale without covering the skin.
  for(const x of [-22,22]){
   c.fillStyle='#050c13';c.fillRect(x-2,-6,4,12);
   c.fillStyle=color;c.fillRect(x-1,-4,2,3);c.fillRect(x-1,1,2,3);
  }
  c.fillStyle='#a6b6ba';
  for(const point of [[-19,-18],[19,-18],[-19,18],[19,18]]){
   c.beginPath();c.arc(point[0],point[1],1.1,0,TAU);c.fill();
  }
  c.fillStyle='#091d2a';c.strokeStyle='#829eae';c.lineWidth=1.2;
  c.beginPath();c.arc(0,0,9.3,0,TAU);c.fill();c.stroke();
  c.strokeStyle=color;c.lineWidth=1.7;
  c.beginPath();c.arc(0,0,7.3,-.45,.65);c.stroke();
  c.fillStyle='#d8f8fb';c.fillRect(-2.15,-2.15,4.3,4.3);
 }finally{c.restore();}
 return true;
}
function drawAccent(c,skinId,angle,time){
 if(!c||typeof c.save!=='function')return false;
 const color=accent(skinId);
 let t=0;
 try{if(!root.Fx?.settings().reduced&&!(root.matchMedia&&root.matchMedia('(prefers-reduced-motion: reduce)').matches))
  t=Number.isFinite(time)?time*.001:0;}catch(_){}
 c.save();
 try{
  // Outer tactical brackets are detached from the costume body and remain
  // readable on Cengiz red, cyber dark and snow backgrounds.
  c.strokeStyle='rgba(5,13,24,0.92)';c.lineWidth=3.3;
  for(const i of [0,1,2,3]){
   const a=PI/4+i*PI/2;
   c.beginPath();c.arc(0,0,35,a-.16,a+.16);c.stroke();
  }
  c.strokeStyle='rgba(238,249,255,0.92)';c.lineWidth=1.25;
  for(const i of [0,1,2,3]){
   const a=PI/4+i*PI/2;
   c.beginPath();c.arc(0,0,35,a-.16,a+.16);c.stroke();
  }
  c.strokeStyle=color;c.lineWidth=1.8;
  c.beginPath();c.arc(0,0,36,-.54,.54);c.stroke();
  // Four tiny sensor studs, kept away from aim direction and HUD bars.
  c.fillStyle=color;
  for(const a of [0,PI/2,PI,PI*1.5]){
   c.beginPath();c.arc(Math.cos(a)*30,Math.sin(a)*30,1.1,0,TAU);c.fill();
  }
  c.globalAlpha=.6;
  c.strokeStyle=color;c.lineWidth=1.3;
  const position=t*.21;
  c.beginPath();c.arc(0,0,36,position,position+.21);c.stroke();
 }finally{c.restore();}
 return true;
}
root.TowerLostSignalTowers=Object.freeze({
 draw,drawAccent,drawPassBody,
 getState(){return {style:'lost-signal-station-chassis-v2',radius:36,visualOnly:true};}
});
})(typeof window!=='undefined'?window:globalThis);
