/* Premium battlefield paint. Cache only the current static canvas by dimensions;
 * it neither participates in nor reads battle state. */
(function(root,factory){
 const api=factory();
 if(root)root.TowerPremiumThemes=api;
 if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:null,()=>{
 'use strict';
 const ids=Object.freeze(['pass_theme_ash','pass_theme_frost','pass_theme_horizon']);
 let cache=null;
 function poly(c,points,fill,stroke,width=1){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
 }
 function line(c,points,stroke,width=1){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.strokeStyle=stroke;c.lineWidth=width;c.stroke();
 }
 function ground(c,w,h,a,b){
  const g=c.createLinearGradient(0,0,w*.5,h);g.addColorStop(0,a);g.addColorStop(1,b);
  c.fillStyle=g;c.fillRect(0,0,w,h);
 }
 function grid(c,w,h,n,col,angle=0){
  c.save();c.translate(w*.5,h*.5);c.rotate(angle);c.beginPath();
  for(let i=-n;i<=n;i++){
   const x=i*w/n,y=i*h/n;
   c.moveTo(x,-h);c.lineTo(x,h);c.moveTo(-w,y);c.lineTo(w,y);
  }
  c.strokeStyle=col;c.lineWidth=.65;c.stroke();c.restore();
 }
 function flecks(c,w,h,n,seed,color){
  let r=seed>>>0;
  const q=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)>>>8)/16777216;
  c.fillStyle=color;
  for(let i=0;i<n;i++){const x=q()*w,y=q()*h,a=q();c.globalAlpha=.16+a*.64;c.fillRect(x,y,a> .9?1.8:1,a>.9?1.8:1);}
  c.globalAlpha=1;
 }
 function ash(c,w,h){
  ground(c,w,h,'#242226','#151923');
  const heat=c.createRadialGradient(w*.12,h*.72,0,w*.12,h*.72,w*.46);
  heat.addColorStop(0,'#9a3d30');heat.addColorStop(.3,'#4d2929');heat.addColorStop(1,'#4d292900');
  c.fillStyle=heat;c.fillRect(0,0,w,h);
  grid(c,w,h,17,'#b9a99f15',-.12);
  // The wrecked traction corridor is an edge landmark, never a lane warning.
  for(const j of [0,1]){
   const y=(j?.93:.18)*h,flip=j?-1:1;
   const p=(x,dy)=>[x*w,y+dy*h*flip];
   poly(c,[p(0,-.16),p(.19,-.16),p(.25,-.05),p(.37,-.05),p(.42,.01),p(.22,.01),p(.18,.10),p(0,.10)],'#19171e','#805751',1.5);
   line(c,[p(0,0),p(.16,0),p(.23,-.08),p(.35,-.08)],'#b76651',2);
   line(c,[p(0,.04),p(.17,.04),p(.22,-.02),p(.28,-.02)],'#d3b9a0',.8);
   for(let i=0;i<7;i++){
    const x=.01+i*.022;
    line(c,[p(x,.08),p(x+.012,.04)],'#986558',1.5);
   }
  }
  const base=(x,y,s)=>{
   const p=(a,b)=>[(x+a*s)*w,(y+b*s)*h];
   poly(c,[p(-.075,-.05),p(-.035,-.12),p(.048,-.12),p(.073,-.06),p(.077,.07),p(.022,.129),p(-.055,.096)],'#252733','#725b56',1.2);
   poly(c,[p(-.05,.025),p(-.032,-.082),p(.041,-.084),p(.056,.046),p(.028,.09),p(-.037,.074)],'#32323a','#493d3d');
   c.save();c.beginPath();c.ellipse(x*w,y*h,w*s*.029,h*s*.035,0,0,Math.PI*2);c.fillStyle='#52362e';c.fill();c.lineWidth=1.5;c.strokeStyle='#ba7356';c.stroke();c.restore();
   line(c,[p(-.022,-.06),p(.02,-.06),p(.035,-.035)],'#d4bca6',1.4);
   line(c,[p(-.04,.06),p(-.028,.076),p(.003,.081)],'#c46653',1.1);
  };
  base(.83,.16,1);base(.938,.33,.82);base(.87,.85,1.14);
  flecks(c,w,h,120,705,'#a67d67');
 }
 function frost(c,w,h){
  ground(c,w,h,'#142e40','#10222d');
  grid(c,w,h,20,'#b3d4d219');
  // Edge shelf fractured by station pilings. The playable core is flat and darker.
  for(const right of [false,true]){
   const p=(x,y)=>[(right?1-x:x)*w,y*h];
   poly(c,[p(0,0),p(.15,0),p(.185,.19),p(.15,.33),p(.18,.47),p(.105,.67),p(.15,.78),p(.1,1),p(0,1)],'#1b4252','#7fbab9',1.3);
   poly(c,[p(.075,0),p(.15,0),p(.185,.19),p(.12,.22),p(.09,.11)],'#2e5361');
   poly(c,[p(.15,.33),p(.18,.47),p(.105,.67),p(.093,.52),p(.116,.4)],'#285360','#477a82');
   poly(c,[p(0,.68),p(.105,.67),p(.15,.78),p(.09,.8),p(.046,.77)],'#254553','#6799a1');
   for(const [x,y] of [[.025,.12],[.095,.29],[.035,.53],[.08,.8],[.036,.93]]){
    poly(c,[p(x-.02,y+.06),p(x-.022,y-.02),p(x,y-.075),p(x+.024,y-.04),p(x+.027,y+.04),p(x+.002,y+.073)],'#276775','#80aeb0');
    poly(c,[p(x,y-.075),p(x+.024,y-.04),p(x+.027,y+.04),p(x+.002,y+.073)],'#234653');
    line(c,[p(x-.017,y+.015),p(x,y-.062)],'#b0c6cc',.9);
   }
   line(c,[p(.19,.0),p(.218,.14),p(.21,.235),p(.195,.311),p(.195,.375)],'#8bafb486',1);
   for(let i=0;i<8;i++) line(c,[p(.196,.68+i*.031),p(.213+(i%2)*.008,.68+i*.031)],'#9fc2c77b',1);
  }
  const p=(x,y)=>[(.5+x)*w,(.165+y)*h];
  poly(c,[p(-.112,-.11),p(-.076,-.16),p(.076,-.16),p(.112,-.11),p(.087,.1),p(.038,.149),p(-.038,.149),p(-.087,.1)],'#142c40','#759aa7',1.5);
  poly(c,[p(-.076,-.074),p(-.045,-.122),p(.05,-.122),p(.076,-.074),p(.053,.069),p(-.053,.069)],'#294e5c','#688d96');
  for(let i=-2;i<=2;i++) line(c,[p(i*.019,-.107),p(i*.025,.053)],'#70a9ad88',1);
  line(c,[p(-.037,.113),p(.038,.113)],'#bbdfe0',1.7);
  flecks(c,w,h,95,191,'#a2bfca');
 }
 function horizon(c,w,h){
  ground(c,w,h,'#191d3b','#141828');
  const x=w*.78,y=h*.28,r=Math.min(w*.172,h*.29);
  const halo=c.createRadialGradient(x,y,r*.55,x,y,r*2.45);
  halo.addColorStop(0,'#6a5370');halo.addColorStop(.58,'#382b4a');halo.addColorStop(1,'#382b4a00');
  c.fillStyle=halo;c.fillRect(0,0,w,h);
  flecks(c,w,h,165,977,'#b3b0d0');
  const world=c.createLinearGradient(x-r,y+r,x+r,y-r);
  world.addColorStop(0,'#1a2136');world.addColorStop(.78,'#372e4d');world.addColorStop(1,'#675659');
  c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=world;c.fill();c.strokeStyle='#946d67';c.lineWidth=1.5;c.stroke();
  c.clip();for(let b=-2;b<=2;b++){
   line(c,[[x-r,y+b*r*.19-r*.4],[x-r*.45,y+b*r*.19],[x+r*.21,y+b*r*.2],[x+r,y+b*r*.17+r*.23]],'#a083802d',r*.06);
  }
  c.restore();
  for(let i=0;i<5;i++){
   c.beginPath();c.ellipse(x,y,r*(1.34+i*.18),r*(.45+i*.056),-.3,.22,Math.PI*1.16);
   c.strokeStyle=['#e3bd87','#9e7471','#b79b80','#715a73','#746177'][i];c.lineWidth=Math.max(.75,2-i*.23);c.stroke();
  }
  // Abandoned dish array and telemetry trails in the lower left.
  const p=(x,y)=>[x*w,y*h];
  poly(c,[p(.045,.75),p(.105,.61),p(.201,.636),p(.252,.773),p(.21,.895),p(.09,.92)],'#252839','#746879',1.4);
  poly(c,[p(.083,.787),p(.115,.691),p(.188,.7),p(.211,.77),p(.18,.844),p(.109,.851)],'#2f3049','#8d7b81');
  line(c,[p(.027,.889),p(.101,.869),p(.153,.898),p(.226,.872),p(.29,.907),p(.365,.907)],'#987f85',1.25);
  c.beginPath();c.ellipse(w*.149,h*.76,w*.043,h*.050,-.29,0,Math.PI*2);c.fillStyle='#45405a';c.fill();c.strokeStyle='#ab9186';c.lineWidth=1;c.stroke();
  line(c,[p(.13,.791),p(.165,.752),p(.19,.67)],'#d2b59a',1.6);
  for(let j=0;j<4;j++)line(c,[p(.223+j*.019,.947),p(.236+j*.019,.947)],'#b99b83',1.4);
 }
 const paint=Object.freeze({pass_theme_ash:ash,pass_theme_frost:frost,pass_theme_horizon:horizon});
 function draw(c,id,w,h){
  if(!ids.includes(id)||!c||!(w>0&&h>0))return false;
  if(cache?.id===id&&cache.w===w&&cache.h===h){c.drawImage(cache.buff,0,0);return true;}
  const buff=c.canvas?.ownerDocument?.createElement('canvas');
  if(buff){buff.width=w;buff.height=h;}
  const copy=buff?.getContext('2d');
  if(copy){paint[id](copy,w,h);cache={id,w,h,buff};c.drawImage(buff,0,0);}
  else {c.save();paint[id](c,w,h);c.restore();}
  return true;
 }
 return Object.freeze({ids,draw});
});
