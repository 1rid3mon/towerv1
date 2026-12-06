/* Prototype for the permanent armory. No I/O; wire this to the existing
 * account-scoped Operations transaction, never to temporary dungeon perk IDs. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RelicCatalog=api;})(typeof window!=='undefined'?window:null,function(){
'use strict';
const entries=Object.freeze([
 Object.freeze({id:'rele-disi',label:'Röle Dişi',tier:2,effect:'bossImpact',basis:500,step:150,sector:1,cost:18}),
 Object.freeze({id:'yorunge-prizmasi',label:'Yörünge Prizması',tier:3,effect:'echoBounce',basis:2000,step:250,sector:2,cost:25}),
 Object.freeze({id:'yirtik-diyafram',label:'Yırtık Diyafram',tier:4,effect:'impactGuard',basis:450,step:125,sector:3,cost:32}),
 Object.freeze({id:'yorunge-pusulasi',label:'Yörünge Pusulası',tier:5,effect:'companion',basis:450,step:175,sector:4,cost:45})
]);
const version=1,maxLevel=5;
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const one=id=>entries.find(x=>x.id===id)||null;
const validLevel=v=>Number.isSafeInteger(v)&&v>0&&v<=maxLevel;
function sanitize(v){
 const raw=plain(v),owned=plain(raw.owned),out={version,owned:{},active:null};
 for(const item of entries){if(validLevel(owned[item.id]))out.owned[item.id]=owned[item.id];}
 if(one(raw.active)&&validLevel(out.owned[raw.active]))out.active=raw.active;
 return out;
}
function unsupported(v){return Number.isSafeInteger(v?.version)&&v.version>version;}
function validate(v){
 if(!v||unsupported(v))return false;
 const normal=sanitize(v),keys=Object.keys(plain(v.owned));
 return v.version===version&&v.active===normal.active&&keys.length===Object.keys(normal.owned).length&&keys.every(k=>v.owned[k]===normal.owned[k]);
}
function magnitude(entry,level){return ((entry?.basis??0)+(entry?.step??0)*(level-1))/10000;}
function quote(m,id){
 const entry=one(id);
 if(!entry)return null;
 const level=m.permanentRelics?.owned?.[id]||0,next=Math.min(maxLevel,level+1),eligible=(m.offline?.cleared||0)>=entry.sector;
 const cost=level&&level<maxLevel?entry.cost*level:0,parts=m.currencies?.parca??0;
 return {...entry,level,next,value:level?magnitude(entry,level):0,nextValue:magnitude(entry,next),cost,parts,
  canUnlock:!level&&eligible,canUpgrade:level>0&&level<maxLevel&&parts>=cost,active:m.permanentRelics?.active===id};
}
function unlock(m,id){
 const q=quote(m,id);if(!q?.canUnlock||!validate(m.permanentRelics))return {ok:false};
 m.permanentRelics.owned[id]=1;return {ok:true,id,level:1};
}
function upgrade(m,id,expected){
 const q=quote(m,id);
 if(!q?.canUpgrade||!validate(m.permanentRelics)||q.level!==expected?.level||q.cost!==expected?.cost)return {ok:false};
 m.currencies.parca-=q.cost;m.permanentRelics.owned[id]=q.next;
 return {ok:true,id,level:q.next,spent:q.cost};
}
function equip(m,id){
 if(!validate(m.permanentRelics)||id!==null&&(!one(id)||!validLevel(m.permanentRelics.owned[id])))return {ok:false};
 m.permanentRelics.active=id;return {ok:true};
}
function bonus(m,effect){
 const id=m?.permanentRelics?.active, entry=one(id),level=entry?m?.permanentRelics?.owned?.[id]:0;
 return entry?.effect===effect&&validLevel(level)?magnitude(entry,level):0;
}
// Never loop across more than the input pool; no second hit can recursively echo.
function echoTarget(foes,source){
 if(!source)return null;
 let best=null,dist2=106*106;
 for(const foe of foes){
  if(foe===source||foe.type==='boss'||foe.hp<=0)continue;
  const d=(foe.x-source.x)**2+(foe.y-source.y)**2;
  if(d>=dist2)continue;
  best=foe;dist2=d;
 }
 return best;
}
return Object.freeze({version,maxLevel,entries,unsupported,sanitize,validate,quote,unlock,upgrade,equip,bonus,echoTarget});
});
