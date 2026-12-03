'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../meta-model.js');
const C=require('../data/meta-config.js');
const now=Date.UTC(2026,11,3,16), minute=60_000;
test('seven underused weapons preserve collection damage and add equipped choices only',()=>{
 const options={3:'range',5:'speed',7:'hp',8:'speed',10:'hp',14:'range',15:'hp'};
 for(const [index,stat] of Object.entries(options)){
  const id='weapon_'+index, def=C.equipment.find(w=>w.id===id), counterpart=C.equipment.find(w=>w.rarity===def.rarity&&w.id!==id);
  const m=M.sanitizeMeta({archive:{equipment:{[id]:{level:1},[counterpart.id]:{level:1}}}},now);
  assert.equal(M.weaponAttachment(m),null,'owning a choice cannot activate its bonus');
  assert.ok(M.equip(m,'equipment',id).ok);
  const attached=M.weaponAttachment(m);
  assert.equal(attached.stat,stat);
  assert.ok(attached.amount>=.05&&attached.amount<.08);
  assert.equal(M.arsenalDamage(m).collection,def.bonus+counterpart.bonus);
  assert.equal(def.bonus,.015*(def.rarity+1));
  assert.equal(def.equippedMultiplier,3);
  assert.ok(M.equip(m,'equipment',null).ok);
  assert.equal(M.weaponAttachment(m),null);
  assert.equal(M.arsenalDamage(m).collection,def.bonus+counterpart.bonus);
 }
 assert.deepEqual(C.rarities.map(x=>x.probability),[40,25,15,10,5,3,1.5,.5]);
});
test('two short AFK periods count without charging time spent playing or claiming twice',()=>{
 let m=M.sanitizeMeta({offline:{activeAt:now,cleared:4}},now);
 const first=now+32*minute,second=first+40*minute;
 assert.equal(M.accrueOffline(m,first).pending,0);
 assert.equal(m.offline.carryMs,32*minute);
 // Saving after an active interval must not turn that time into supplies.
 m.offline.activeAt=second;
 m=M.sanitizeMeta(JSON.parse(JSON.stringify(m)),second);
 assert.equal(M.accrueOffline(m,second+28*minute).pending,4);
 assert.equal(m.offline.carryMs,0);
 assert.equal(M.accrueOffline(m,second+28*minute).hours,0);
 assert.equal(M.claimOffline(m).reward,4);
 assert.equal(M.claimOffline(m).ok,false);
});
test('AFK carry is bounded and cannot shorten prerequisites or bypass existing caps',()=>{
 let m=M.sanitizeMeta({offline:{activeAt:now,carryMs:Infinity}},now);
 assert.equal(M.accrueOffline(m,now+59*minute).pending,0);
 assert.equal(m.offline.carryMs,0,'no advance before the first sector clear');
 m=M.sanitizeMeta({offline:{activeAt:now,cleared:30,carryMs:59*minute}},now);
 assert.equal(M.accrueOffline(m,now-minute).hours,0);
 assert.equal(m.offline.carryMs,59*minute);
 const capped=M.accrueOffline(m,now+900*minute);
 assert.equal(capped.hours,12);assert.equal(capped.pending,360);
 assert.equal(m.offline.carryMs,59*minute);
 assert.equal(M.accrueOffline(m,now+901*minute).pending,360);
});
