/* Pure settlement rules. Import from the account-bound dungeon controller; never from the practice shell. */
(function(root,make){
 const core=()=>typeof module==='object'&&module.exports?require('../dungeon-relay-pilot-core.js'):root?.RelayPilotCore;
 const api=make(core);
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.DungeonProgress=api;
})(typeof window!=='undefined'?window:null,function(getCore){
'use strict';
const version=1;
// The v1 save parser still recognizes the old planned third tier so no
// previously recorded best/layer is erased from an existing account.
const stages=Object.freeze([
 Object.freeze({depth:1,parts:22,guard:'single',runners:0,hazards:1,title:'Saha keşfi'}),
 Object.freeze({depth:2,parts:34,guard:'paired',runners:1,hazards:2,title:'Gömülü kat'}),
 Object.freeze({depth:3,parts:48,guard:'sweep',runners:2,hazards:3,title:'Kör frekans',planned:true})
]);
const byDepth=depth=>stages.find(r=>r.depth===depth)||null;
function playable(depth){
 const tier=byDepth(depth);
 return tier&&!tier.planned?getCore()?.spec(depth)||null:null;
}
function terminalMatches(proof,spec){
 return !!spec&&proof?.phase==='won'&&proof.stage==='blind-relay'&&spec?.depth===proof.depth&&
  proof.foesDown===spec.count&&proof.bossDown===true&&Number.isSafeInteger(proof.timeMs)&&
  proof.timeMs>=spec.minMs&&proof.timeMs<spec.maxMs;
}
function nextDepth(depth){return playable(depth+1)?depth+1:null;}
const validTime=n=>Number.isSafeInteger(n)&&n>0&&n<3600000;
const unsupported=v=>Number.isSafeInteger(v?.version)&&v.version>version;
function clean(v){
 const src=v?.cleared??{},cleared={};let through=0;
 for(const stage of stages){
  const record=src[stage.depth];
  if(!validTime(record?.bestMs)||record?.paid!==true)break;
  cleared[stage.depth]={bestMs:record.bestMs,paid:true};through=stage.depth;
 }
 return {version,cleared,through};
}
function quote(doc,depth){
 const tier=byDepth(depth);
 if(!tier||!playable(depth)||unsupported(doc?.dungeonProgress))return null;
 const data=clean(doc?.dungeonProgress),cleared=data.through>=depth;
 return {...tier,unlocked:depth<=data.through+1,cleared,
  bestMs:data.cleared[depth]?.bestMs||null,partsAvailable:cleared?0:tier.parts};
}
function settle(doc,proof,cap){
 if(!terminalMatches(proof,playable(proof?.depth))||!Number.isSafeInteger(cap)||cap<0)return {ok:false};
 const row=quote(doc,proof.depth);
 if(!row?.unlocked||!Number.isSafeInteger(doc?.currencies?.parca)||doc.currencies.parca<0)return {ok:false};
 const data=clean(doc.dungeonProgress);
 if(row.cleared){
  if(proof.timeMs>=row.bestMs)return {ok:true,unchanged:true,reward:0,next:null};
  data.cleared[row.depth].bestMs=proof.timeMs;
 }else{
  if(doc.currencies.parca>cap-row.parts)return {ok:false,reason:'wallet-full'};
  doc.currencies.parca+=row.parts;
  data.cleared[row.depth]={bestMs:proof.timeMs,paid:true};data.through=row.depth;
 }
 doc.dungeonProgress=data;
 return {ok:true,reward:row.partsAvailable,next:nextDepth(row.depth)};
}
return Object.freeze({version,stages,unsupported,clean,quote,settle,terminalMatches});
});
