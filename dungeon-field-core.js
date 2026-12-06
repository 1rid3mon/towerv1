/* Separate expedition simulation. No account, DOM or reward calls. */
(function(root,make){
 const api=make();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.DungeonFieldCore=api;
})(typeof window!=='undefined'?window:null,function(){
'use strict';
const W=880,H=480,DT=.02, clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const roomNames=['Bakım Koridoru','Kum Haznesi','Kör Röle'];
const settings=[{slots:6,every:1.16},{slots:7,every:1.03},{slots:1,every:1}];
function start(depth){
 if(![1,2,3].includes(depth))return null;
 return {depth,room:0,time:0,roomTime:0,phase:'fight',x:440,y:300,hp:100,shot:0,spawn:.45,left:6,targets:[],fx:null,tell:null,nextAttack:4,recovery:0,lastHit:null,pulse:0,orders:0,cleared:0,gap:null};
}
function hit(s,damage,cause){
 s.hp=Math.max(0,s.hp-damage);s.lastHit=cause;
 if(!s.hp)s.phase='lost';
}
function add(s){
 const slot=settings[s.room].slots-s.left;
 if(s.room===2){s.targets.push({kind:'boss',x:440,y:129,hp:405+s.depth*25,maxHp:405+s.depth*25});}
 else{
  const runner=slot%4===3||(s.depth>1&&slot%4<s.depth-1);
  const side=slot%2===0;
  const e=s.room===0?{x:side?45:835,y:130+((slot*49)%215)}:{x:160+((slot*139)%560),y:side?53:435};
  s.targets.push({...e,kind:runner?'runner':'crawler',hp:runner?18:35,maxHp:runner?18:35,speed:runner?115:61});
 }
 s.left--;
}
function pulse(s){
 if(!s||s.phase!=='fight'||s.pulse>0)return false;
 const near=s.targets.filter(e=>dist(s,e)<175&&(e.kind!=='boss'||s.recovery>0));
 if(!near.length)return false;
 s.pulse=4.2;
 for(const e of near){
  e.hp-=e.kind==='boss'?17:23;
  if(e.kind==='boss')continue;
  const d=Math.max(1,dist(s,e));
  e.x=clamp(e.x+85*(e.x-s.x)/d,20,W-20);e.y=clamp(e.y+85*(e.y-s.y)/d,20,H-20);
 }
 return true;
}
function warning(s){
 const wide=s.room===2?s.depth>1&&s.orders%2===1:s.orders%2===0;
 const shape=wide?'column':s.room===1?'row':'disc';
 const size=shape==='disc'?79:shape==='row'?56:62;
 s.tell={shape,size,x:s.x,y:s.y,remaining:s.room===1?.95:1.02};
 s.orders++;
}
function threatened(p,t){
 return t.shape==='disc'?dist(p,t)<=t.size:Math.abs(p[t.shape==='column'?'x':'y']-t[t.shape==='column'?'x':'y'])<=t.size;
}
function step(s,input={}){
 if(!s||s.phase!=='fight')return;
 s.fx=null;
 s.time+=DT;s.roomTime+=DT;s.nextAttack-=DT;s.pulse=Math.max(0,s.pulse-DT);s.recovery=Math.max(0,s.recovery-DT);
 let dx=Number.isFinite(input.x)?input.x:0,dy=Number.isFinite(input.y)?input.y:0;
 const norm=Math.max(1,Math.hypot(dx,dy));
 s.x=clamp(s.x+212*DT*dx/norm,34,W-34);s.y=clamp(s.y+212*DT*dy/norm,68,H-34);
 if(s.gap!==null){
  s.gap-=DT;
  if(s.gap>0)return;
  s.room++;s.roomTime=0;s.left=settings[s.room].slots;s.spawn=.65;s.nextAttack=s.room===2?2.8:2.5;s.tell=null;s.recovery=0;s.orders=0;s.gap=null;s.x=440;s.y=320;
 }
 s.spawn-=DT;if(s.left&&s.spawn<=0){add(s);s.spawn=settings[s.room].every;}
 if(s.room>0&&s.nextAttack<=0&&!s.tell){warning(s);s.nextAttack=s.room===1?3.2-.25*s.depth:2.65-.24*s.depth;}
 if(s.tell){
  s.tell.remaining-=DT;
  if(s.tell.remaining<=0){
   const t=s.tell;s.tell=null;
   const hitPlayer=threatened(s,t);
   if(hitPlayer)hit(s,s.room===2?34+4*(s.depth-1):12,s.room===2?(t.shape==='disc'?'relay-impact':'relay-sweep'):'sand-pressure');
   if(s.room===2&&!hitPlayer)s.recovery=.74;
   if(s.phase!=='fight')return;
  }
 }
 s.shot-=DT;
 if(input.pulse)pulse(s);
 if(s.shot<=0){
  const target=s.targets.reduce((best,e)=>e.hp>0&&dist(e,s)<365&&(!best||dist(e,s)<dist(best,s))?e:best,null);
  if(target){target.hp-=s.recovery>0&&target.kind==='boss'?22:14;s.shot=.28;s.fx={x:target.x,y:target.y};}
 }
 for(const e of s.targets){
  if(e.kind==='boss'||e.hp<=0)continue;
  const d=dist(s,e);
  if(d<34){e.hp=0;hit(s,e.kind==='runner'?10:13,'contact');if(s.phase!=='fight')return;}
  else{e.x+=(s.x-e.x)/d*e.speed*DT;e.y+=(s.y-e.y)/d*e.speed*DT;}
 }
 s.targets=s.targets.filter(e=>e.hp>0);
 if(!s.left&&!s.targets.length){
  s.cleared=s.room+1;s.tell=null;
  if(s.room===2)s.phase='won';else s.gap=.75;
 }
}
function clock(){
 let last=null,carry=0;
 function reset(){last=null;carry=0;}
 return {
  reset,
  advance(t,visible,run){
   if(!visible||!Number.isFinite(t)){reset();return;}
   if(last===null||t<last){last=t;carry=0;return;}
   carry+=Math.min(t-last,100);last=t;
   while(carry+1e-7>=20){carry=Math.max(0,carry-20);if(run()===false){reset();return;}}
  }
 };
}
return Object.freeze({W,H,DT,roomNames,start,step,pulse,threatened,clock});
});
