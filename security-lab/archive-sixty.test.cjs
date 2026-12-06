'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../data/meta-config.js'),M=require('../meta-model.js');
const blank=()=>M.sanitizeMeta({currencies:{kristal:100000}});
function draw(m,item,count=1,pass=false){
 const pool=C.equipment.filter(x=>x.rarity===item.rarity);
 const prior=C.rarities.slice(0,item.rarity).reduce((sum,r)=>sum+r.probability,0);
 const odds=(prior+C.rarities[item.rarity].probability*.5)/100;
 const selector=(pool.indexOf(item)+.5)/pool.length;
 let call=0;const rng=()=>call++%2?selector:odds;
 return pass?M.openPassCrate(m,rng):M.summon(m,'equipment',count,rng);
}
test('60 stable IDs, 28 new distinct sidegrades, unchanged per-tier odds and legacy numbers',()=>{
 assert.equal(new Set(C.equipment.map(x=>x.id)).size,60);
 assert.equal(new Set(C.equipment.map(x=>x.name)).size,60);
 assert.deepEqual(C.rarities.map(x=>x.probability),[40,25,15,10,5,3,1.5,.5]);
 const [single,ten]=[C.summon.equipment.one,C.summon.equipment.ten];
 assert.deepEqual([single,ten],[100,900]);
 for(let i=0;i<32;i++){const w=C.equipment[i];assert.equal(w.id,'weapon_'+i);assert.equal(w.bonus,.015*(w.rarity+1));assert.equal(w.equippedPerLevel,undefined);}
 for(const w of C.equipment.slice(32)){
  assert.ok(w.bonus<=.002*(w.rarity+1));
  assert.ok(w.equippedPerLevel<=.045*(w.rarity+1)*1.08);
  if(w.attachment)assert.ok(w.equippedPerLevel<.045*(w.rarity+1),'utility costs some fitted damage');
 }
 const m=blank();
 for(const w of C.equipment.slice(32))m.archive.equipment[w.id].level=C.fusion.maxLevel;
 assert.ok(M.arsenalDamage(m).collection<5,'new collection cannot multiply late damage out of proportion');
});
test('all 28 new items can be earned from real draws, copied, equipped and reloaded',()=>{
 const m=blank();m.archive.equipment.weapon_9={level:7,copies:4,seen:true,stock:{1:4,7:1}};m.archive.equippedWeapon='weapon_9';
 for(const item of C.equipment.slice(32)){
  const start=m.currencies.kristal;
  const got=draw(m,item);
  assert.deepEqual(got.items,[item.id]);
  assert.equal(m.currencies.kristal,start-100);
  assert.equal(m.archive.equipment[item.id].level,1);
  const prior=m.archive.equippedWeapon;
  assert.notEqual(prior,item.id,'draw does not equip');
  assert.equal(M.equip(m,'equipment',item.id).ok,true);
  assert.equal(M.arsenalDamage(m).equipped,item.equippedPerLevel);
  m.passStock.crate=1;
  const copy=draw(m,item,1,true);
  assert.deepEqual(copy.items,[item.id]);
  assert.equal(m.passStock.crate,0);
  assert.equal(m.currencies.kristal,start-100);
  assert.equal(m.archive.equipment[item.id].copies,1);
 }
 const loaded=M.sanitizeMeta(JSON.parse(JSON.stringify(m)));
 assert.deepEqual(loaded.archive,m.archive);
 const newest=C.equipment.at(-1);
 assert.equal(M.fuseEquipment(loaded,newest.id,1,M.equipmentFuseQuotes(loaded,newest.id)[0]).ok,true);
 assert.equal(loaded.archive.equipment[newest.id].level,2);
 assert.equal(M.arsenalDamage(loaded).equipped,newest.equippedPerLevel*2);
});

test('first crate hint reflects real affordability and never reappears for owned equipment',()=>{
 const m=blank();
 m.currencies.kristal=99;
 assert.equal(M.firstEquipmentCrateReady(m),false);
 m.currencies.kristal=100;
 assert.equal(M.firstEquipmentCrateReady(m),true);
 m.archive.skills.ark.level=1;
 assert.equal(M.firstEquipmentCrateReady(m),true,'protocol is not equipment');
 m.archive.equipment.weapon_59.level=1;
 assert.equal(M.firstEquipmentCrateReady(m),false);
});

test('role alternatives offer an actual fitting choice rather than strict replacements',()=>{
 const pairs=[[1,16],[2,18],[4,20],[9,25],[11,26],[12,28],[35,17],[36,18],[40,20],[41,21],[44,7],[51,10]];
 const levels=Array.from({length:C.fusion.maxLevel},(_,i)=>i+1);
 function bonuses(item,level){
  const m={archive:{equipment:{[item.id]:{level}}}};
  return [M.equippedItemDamage(item,level),M.weaponAttachment(m,item.id)?.amount||0];
 }
 for(const [before,leader] of pairs){
  const a=C.equipment[before],b=C.equipment[leader];
  assert.equal(a.rarity,b.rarity);
  assert.equal(a.attachment.stat,b.attachment.stat);
  const [ad,au]=bonuses(a,1),[bd,bu]=bonuses(b,1);
  assert.ok((ad-bd)*(au-bu)<0,a.name+' trades damage for utility or vice versa');
 }
 const dominated=C.equipment.filter(b=>C.equipment.some(a=>{
  if(a===b||a.rarity!==b.rarity||a.attachment?.stat!==b.attachment?.stat)return false;
  let gain=false;
  for(const lv of levels){
   const [ad,au]=bonuses(a,lv),[bd,bu]=bonuses(b,lv);
   if(ad<bd-1e-9||au<bu-1e-9)return false;
   gain||=ad>bd+1e-9||au>bu+1e-9;
  }
  return gain;
 }));
 // The two same-role pure damage models still share one job; don't overbuff it to switch losers.
 assert.deepEqual(dominated.map(w=>w.id),['weapon_47']);
});
