'use strict';
const C=require('../../../data/meta-config.js');
const E=require('../../../data/equipment-stock.js');
let seed=0x24c8b17, trials=12000;
const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const pools=C.rarities.map(r=>C.equipment.filter(i=>i.rarity===r.id));
const thresholds=C.rarities.map(r=>E.threshold(r.id));
const scenarios=[[],[],[]]; // any; any top tier; a chosen top-tier item
function draw(){
 let roll=rng()*100, tier=C.rarities.findIndex(r=>(roll-=r.probability)<0);
 const index=Math.floor(rng()*pools[tier].length);
 return [tier,index];
}
for(let i=0;i<trials;i++){
 const counts=pools.map(p=>p.map(()=>0));
 for(let d=1;d<=30000;d++){
  const [rank,id]=draw(), hit=++counts[rank][id]===thresholds[rank];
  if(hit){
   if(scenarios[0].length===i)scenarios[0].push(d);
   if(rank===7&&scenarios[1].length===i)scenarios[1].push(d);
   if(rank===7&&id===0){scenarios[2].push(d);break;}
  }
  if(d===30000)throw Error('Trial limit reached at '+i);
 }
}
const q=(row,p)=>row[Math.floor((row.length-1)*p)];
for(const [i,name] of ['first-any','first-any-top','first-specific-top'].entries()){
 const row=scenarios[i].sort((a,b)=>a-b);
 console.log(name,JSON.stringify({samples:row.length,mean:row.reduce((a,b)=>a+b)/row.length,p10:q(row,.1),p50:q(row,.5),p90:q(row,.9)}));
}
console.log('economic config',JSON.stringify({weights:C.rarities.map(r=>r.probability),pools:pools.map(p=>p.length),thresholds,pity:C.summon.pityEnabled,prices:C.summon.equipment}));
