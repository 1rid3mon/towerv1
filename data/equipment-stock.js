/* Pure Lost Signal equipment stock rules. This module never persists or grants
 * other resources. Activate only with the archive migration + confirmation UI. */
(function(root,factory){
 const value=factory();
 if(typeof module==='object'&&module.exports)module.exports=value;
 else if(root)root.EquipmentStock=value;
})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const MAX_LEVEL=20;
// Keep all eight saved rarity identifiers and roll weights intact.
// Statik, Taşıyıcı, Kararlı, Rezonans/Çekirdek, Nova/Anomali/Kayıp Sinyal.
const REQUIREMENTS=Object.freeze([10,8,6,4,4,2,2,2]);
function threshold(rarity){return Number.isInteger(rarity)&&rarity>=0&&rarity<REQUIREMENTS.length?REQUIREMENTS[rarity]:0;}
function stockCount(n,cap){return Number.isSafeInteger(n)&&n>0?Math.min(n,cap):0;}
const validCap=cap=>Number.isSafeInteger(cap)&&cap>0&&cap<Number.MAX_SAFE_INTEGER/MAX_LEVEL;
const isStock=stock=>stock&&typeof stock==='object'&&!Array.isArray(stock);
function clean(stock,cap){
 if(!validCap(cap))throw new RangeError('Invalid equipment count bound');
 const out={};
 if(!isStock(stock))return out;
 for(let level=1;level<=MAX_LEVEL;level++){
  if(!Object.prototype.hasOwnProperty.call(stock,level))continue;
  const count=stockCount(stock[level],cap);
  if(count)out[level]=count;
 }
 return out;
}
// Old saves contain one leveled item and level-less extras; new crate pulls are
// Lv1. Keep the existing item at its earned level; assign extras to Lv1.
// The adapter passes maxCounter + 1 to preserve a maxed legacy copy count.
function fromLegacy(record,cap){
 if(!validCap(cap))throw new RangeError('Invalid equipment count bound');
 const level=Number.isSafeInteger(record?.level)&&record.level>0?Math.min(record.level,MAX_LEVEL):0;
 const extras=stockCount(record?.copies,cap-1),out={};
 if(extras)out[1]=extras;
 if(level)out[level]=(out[level]||0)+1;
 return out;
}
function mirror(stock,cap){
 const st=clean(stock,cap);let count=0,level=0;
 for(let i=1;i<=MAX_LEVEL;i++)if(st[i]){count+=st[i];level=i;}
 return {level,copies:Math.max(0,count-1)};
}
function receive(stock,amount,cap){
 const st=clean(stock,cap);
 const n=st[1]||0;
 if(!Number.isSafeInteger(amount)||amount<1||amount>cap-n)return null;
 st[1]=n+amount;
 return st;
}
function inspect(stock,rarity,level,cap){
 const st=clean(stock,cap),need=threshold(rarity);
 if(!need||!Number.isInteger(level)||level<1||level>MAX_LEVEL)return null;
 const count=st[level]||0,max=level===MAX_LEVEL,nextCount=max?0:st[level+1]||0;
 return {level,nextLevel:max?null:level+1,count,nextCount,need,ready:!max&&count>=need&&nextCount<cap};
}
// The preview token is compared to the current source and destination stacks:
// a double tap or stale dialog cannot execute a second change. The eventual
// adapter also binds the intent to its real item ID and save owner's revision.
function fuseOnce(stock,rarity,level,expected,cap){
 const p=inspect(stock,rarity,level,cap);
 if(!p?.ready||expected?.count!==p.count||expected?.nextCount!==p.nextCount)return null;
 const st=clean(stock,cap),left=p.count-p.need;
 if(left)st[level]=left;else delete st[level];
 st[p.nextLevel]=p.nextCount+1;
 return {stock:st,spent:p.need,level:p.level,newLevel:p.nextLevel};
}
return Object.freeze({MAX_LEVEL,REQUIREMENTS,threshold,clean,fromLegacy,mirror,receive,inspect,fuseOnce});
});
