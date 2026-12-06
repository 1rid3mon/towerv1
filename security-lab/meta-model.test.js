const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const M=require('../meta-model.js'),C=require('../data/meta-config.js');
const DAY=C.dayMs,now=new Date(2026,10,17,12).getTime();
const fresh=()=>M.sanitizeMeta(null,now);
const transact=(m,id,fn,at=now)=>M.transaction(m,id,'test',fn,at);
function rng(seed){return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};}

const launch=Date.UTC(2026,11,3),closeFirst=launch+200*DAY,startSecond=closeFirst+14*DAY;
function calendarModel(secondReleaseAt=startSecond){
 const window={MetaConfig:{...C,season:{...C.season,releaseAt:launch,secondReleaseAt}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../data/equipment-stock.js'),'utf8'),{window});
 vm.runInNewContext(fs.readFileSync(require.resolve('../data/relics.js'),'utf8'),{window});
 vm.runInNewContext(fs.readFileSync(require.resolve('../meta-model.js'),'utf8'),{window,Date,BigInt});
 return window.MetaModel;
}
const json=value=>JSON.parse(JSON.stringify(value));

test('field sanitization handles null, arrays, invalid scalars and money without throwing',()=>{
for(const bad of [null,[],false,'{bad}',123]){const m=M.sanitizeMeta(bad,now);assert.equal(m.currencies.kredi,'0');assert.equal(m.archive.skillSlots.length,6);}
const m=M.sanitizeMeta({currencies:{kredi:'999999999999999999999999999999',kristal:Infinity,parca:-5},archive:{equipment:null,skills:[]},streak:null,returnEvent:[],offline:{activeAt:now+DAY}},now);
assert.equal(m.currencies.kredi,'999999999999999999999999999999');assert.equal(m.currencies.kristal,0);assert.equal(m.currencies.parca,0);
assert.equal(M.accrueOffline(m,now).hours,0);assert.equal(m.offline.pending,0);
});

test('legacy migration preserves all24 items, four equipped groups, parts and migrates season progress',()=>{
const l={owned:{},equipped:{0:0,1:6,2:12,3:18},parts:123,claimed:23,xp:1600,season:Math.floor(now/DAY/30),day:-1,stamps:7,activeAt:now-DAY,cleared:40,offline:21};for(let i=0;i<24;i++)l.owned[i]=(i%5)+1;
const m=M.migrateLegacy(l,now);assert.deepEqual(m.legacy.owned,l.owned);assert.deepEqual(m.legacy.equipped,l.equipped);assert.equal(m.currencies.parca,123);assert.equal(m.season.claimed,88);assert.equal(m.season.legacyFreeCarry,18);assert.equal(m.season.xp,1600);assert.equal(m.streak.day,7);assert.equal(m.offline.pending,21);
assert.deepEqual(M.sanitizeMeta(m,now),m);
});

test('migration preserves today entitlement when changing UTC daily to local04',()=>{
const m=M.migrateLegacy({day:Math.floor(now/DAY),stamps:3,activeAt:now},now);assert.equal(m.streak.lastClaimDay,M.localDay(now));assert.equal(M.claimDaily(m,now).ok,false);
});

test('local calendar reset occurs04:00 and six day gap continues whereas seven restarts',()=>{
const t=new Date(2026,10,17,3,59).getTime();assert.equal(M.localDay(t+60000),M.localDay(t)+1);
let m=fresh();let r=transact(m,'day1',d=>M.claimDaily(d,now));assert.equal(r.ok,true);m=r.state;assert.equal(m.streak.day,1);assert.equal(m.currencies.kristal,150);assert.equal(m.currencies.kredi,'100');assert.equal(m.progress.logins,1);
r=transact(m,'day2',d=>M.claimDaily(d,now+6*DAY),now+6*DAY);assert.equal(r.ok,true);assert.equal(r.state.streak.day,2);
r=transact(m,'day7',d=>M.claimDaily(d,now+7*DAY),now+7*DAY);assert.equal(r.ok,true);assert.equal(r.state.streak.day,1);
assert.equal(transact(m,'other-id',d=>M.claimDaily(d,now)).ok,false);assert.equal(transact(m,'past',d=>M.claimDaily(d,now-DAY)).ok,false);
});

test('ledger commits full currency deltas and repeats never reapply',()=>{
const m=fresh();const r=transact(m,'reward:1',d=>{d.currencies.parca+=7;d.currencies.kristal+=150;d.currencies.kredi='10000000000000000000';return {ok:true};});assert.equal(r.ok,true);
assert.deepEqual(r.state.ledger[0],{id:'reward:1',ts:now,reason:'test',delta:{kredi:'10000000000000000000',kristal:150,parca:7}});
assert.equal(m.currencies.parca,0);assert.equal(transact(r.state,'reward:1',d=>{d.currencies.parca++;return {ok:true};}).ok,false);assert.deepEqual(M.sanitizeMeta(r.state,now),r.state);
});

test('transaction failures, thrown exceptions and invalid economics never leak draft writes',()=>{
const m=fresh(),before=JSON.stringify(m);
for(const mutate of [d=>{d.currencies.parca=44;return {ok:false,message:'no'};},d=>{d.currencies.kristal=-2;return {ok:true};},d=>{d.currencies.parca=NaN;return {ok:true};},d=>{d.currencies.kredi='1e40';return {ok:true};},d=>{d.currencies.parca++;throw Error('disk?');}])assert.equal(transact(m,'x',mutate).ok,false);
assert.equal(JSON.stringify(m),before);
});

test('transaction history cannot be rewritten and receipts survive ledger truncation',()=>{
let m=fresh();for(let i=0;i<C.limits.ledger+2;i++){const r=transact(m,'item:'+i,d=>{d.currencies.parca++;return {ok:true};});assert.equal(r.ok,true);m=r.state;}
assert.equal(m.ledger.length,C.limits.ledger);assert.equal(m.receipts['item:0'],true);assert.equal(transact(m,'item:0',()=>({ok:true})).ok,false);
for(const mutate of [d=>{delete d.receipts['item:0'];return {ok:true};},d=>{d.ledger=[];return {ok:true};}])assert.equal(transact(m,'hack',mutate).ok,false);
assert.equal(transact(m,'__proto__',()=>({ok:true})).ok,false);
});

test('receipt capacity fails closed, never prunes old awards into replayability',()=>{
const m=fresh();for(let i=0;i<C.limits.receipts;i++)m.receipts['r:'+i]=true;assert.equal(transact(m,'new',()=>({ok:true})).ok,false);
m.receipts.extra=true;assert.equal(M.sanitizeMeta(m,now).receiptOverflow,true);
});

test('summon uses reproducible injected RNG, charges once, marks new signals unseen',()=>{
const initial=fresh();initial.currencies.kristal=10000;
const a=transact(initial,'summon',d=>M.summon(d,'equipment',10,rng(42))),b=transact(initial,'summon',d=>M.summon(d,'equipment',10,rng(42)));
assert.equal(a.ok,true);assert.deepEqual(a,b);assert.equal(a.state.currencies.kristal,9100);assert.equal(a.result.items.length,10);assert.equal(a.state.archive.summonStats.total,10);assert.equal(a.state.progress.summons,10);
for(const id of a.result.items){assert.equal(a.state.archive.equipment[id].seen,false);assert.ok(a.state.archive.equipment[id].level>0);}
assert.equal(transact(initial,'bad',d=>M.summon(d,'equipment',10,()=>1)).ok,false);
});

test('configured rarity table totals100 and deterministic distribution follows weights',()=>{
assert.equal(C.rarities.reduce((s,r)=>s+r.probability,0),100);
const m=fresh();m.currencies.kristal=1000000;const counts=Array(8).fill(0),random=rng(23);
for(let i=0;i<1000;i++){const r=M.summon(m,'equipment',1,random);assert.equal(r.ok,true);counts[C.equipment.find(x=>x.id===r.items[0]).rarity]++;}
C.rarities.forEach((r,i)=>assert.ok(Math.abs(counts[i]-r.probability*10)<60));
});

test('manual equipment fusion consumes exact same-level stock, once, with no parts charge',()=>{
 const m=fresh();m.archive.equipment.weapon_0={level:1,copies:8,seen:true};
 assert.equal(transact(m,'below',d=>M.fuseEquipment(d,'weapon_0',1,M.equipmentFuseQuotes(d,'weapon_0')[0])).ok,false);
 m.archive.equipment.weapon_0={level:1,copies:12,seen:true};m.archive.equippedWeapon='weapon_0';
 const q=M.equipmentFuseQuotes(m,'weapon_0')[0];
 assert.equal(transact(m,'old-all',d=>M.fuse(d,'equipment')).ok,false);
 const r=transact(m,'manual',d=>M.fuseEquipment(d,'weapon_0',1,q));
 assert.equal(r.ok,true);
 assert.deepEqual(r.state.archive.equipment.weapon_0.stock,{1:3,2:1});
 assert.equal(r.state.archive.equippedWeapon,'weapon_0');
 assert.equal(r.state.archive.equipment.weapon_0.level,2);
 assert.equal(r.state.currencies.parca,0);
 assert.equal(r.state.progress.fusions,1);
 assert.equal(transact(r.state,'same-button',d=>M.fuseEquipment(d,'weapon_0',1,q)).ok,false);
});

test('legacy protocol fuse keeps its original threshold and count',()=>{
 const m=fresh();m.archive.skills.ark={level:1,copies:C.skills.find(x=>x.id==='ark').fuseCopies*2,seen:true};
 const r=transact(m,'protocol-bulk',d=>M.fuse(d,'skill'));
 assert.equal(r.ok,true);assert.equal(r.state.archive.skills.ark.level,3);
 assert.equal(r.state.archive.skills.ark.copies,0);
});

test('single weapon and six unique skills respect two free slots and sector gates',()=>{
let m=fresh();m.archive.equipment.weapon_0.level=1;m.archive.skills.ark.level=1;m.archive.skills.slow.level=1;
assert.equal(M.equip(m,'equipment','weapon_0').ok,true);assert.equal(M.equip(m,'equipment',null).ok,true);assert.equal(m.archive.equippedWeapon,null);
assert.equal(M.equip(m,'skill','ark',0,0).ok,true);assert.equal(M.equip(m,'skill','slow',1,0).ok,true);assert.equal(M.equip(m,'skill','ark',1,0).ok,false);assert.equal(M.equip(m,'skill','slow',2,0).ok,false);
assert.equal(M.equip(m,'skill',null,1,0).ok,true);assert.equal(M.equip(m,'skill','slow',2,5).ok,true);assert.deepEqual(M.sanitizeMeta(m,now).archive.skillSlots,['ark',null,'slow',null,null,null]);
});

test('offline caps11h59 and12h01, rejects clock rollback and double claim',()=>{
for(const [minutes,reward]of [[719,330],[721,360]]){let m=fresh();m.offline.activeAt=now-minutes*60000;m.offline.cleared=30;assert.equal(M.accrueOffline(m,now).pending,reward);const r=transact(m,'offline:'+now,d=>M.claimOffline(d));assert.equal(r.ok,true);assert.equal(r.state.currencies.parca,reward);assert.equal(M.claimOffline(r.state).ok,false);assert.equal(transact(r.state,'offline:'+now,d=>M.claimOffline(d)).ok,false);}
const m=fresh();m.offline.activeAt=now+DAY;m.offline.cleared=30;assert.equal(M.accrueOffline(m,now).hours,0);assert.equal(m.offline.activeAt,now+DAY);
});

test('return triggers7d, lasts20d, enforces30d retrigger and monotonic time',()=>{
const m=fresh();m.returnEvent.lastSeenAt=now-7*DAY;assert.equal(M.touchReturn(m,now).ok,true);assert.equal(m.returnEvent.startedAt,now);assert.equal(m.returnEvent.endsAt,now+20*DAY);M.claimDaily(m,now);
assert.equal(M.claimReturn(m,now,1,'login').ok,true);assert.equal(M.claimReturn(m,now,1,'login').ok,false);assert.equal(M.claimReturn(m,now,2,'login').ok,false);
m.progress.waves=3;assert.equal(M.claimReturn(m,now,1,'waves').ok,true);assert.equal(M.claimReturn(m,now+DAY,2,'waves').ok,false);m.progress.waves=6;assert.equal(M.claimReturn(m,now+DAY,2,'waves').ok,true);
assert.equal(M.claimReturn(m,now+20*DAY,1,'bosses').ok,false);
M.touchReturn(m,now+10*DAY);assert.equal(m.returnEvent.startedAt,now);M.touchReturn(m,now-DAY);assert.equal(m.returnEvent.lastSeenAt,now+10*DAY);M.touchReturn(m,now+31*DAY);assert.equal(m.returnEvent.startedAt,now+31*DAY);
});

test('100-tier pass rewards exactly 33 meaningful free milestones and all 100 Premium tiers',()=>{
 assert.equal(C.season.tiers,100);assert.equal(C.season.tiers*C.season.xpPerTier,1800);
 const chosen=Array.from({length:100},(_,i)=>i+1);
 const free=chosen.filter(t=>!!M.seasonRewardAt('free',t));
 assert.deepEqual(free,[1,2,4,6,9,12,15,18,21,24,27,30,33,36,37,39,42,45,48,51,54,57,60,62,65,70,75,80,85,90,92,95,100]);
 assert.equal(chosen.filter(t=>!!M.seasonRewardAt('premium',t)).length,100);
 for(const track of ['free','premium'])assert.deepEqual(new Set(chosen.map(t=>M.seasonRewardAt(track,t)?.kind).filter(Boolean)),new Set(['parts','crystals','crate','boost']));
 assert.deepEqual(M.seasonRewardAt('free',100),{kind:'crate',amount:1});
 assert.deepEqual(M.seasonRewardAt('free',15),{kind:'boost',amount:1});
});
test('v1 paid ownership and earned rewards migrate without spend, loss, double grant or backup replay',()=>{
 const period=Math.floor(now/DAY/30),before=M.sanitizeMeta({season:{period,xp:600,claimed:5,premiumClaimed:4,premiumUnlocked:true},currencies:{kristal:4250,parca:17}},now);
 assert.ok(before.season.premiumUnlocked);assert.equal(before.season.xp,600);assert.equal(before.season.claimed,33);assert.equal(before.season.premiumClaimed,33);
 assert.equal(before.season.legacyFreeCarry,30);assert.equal(before.season.legacyPremiumCarry,72);
 const paid=transact(before,'v2-carry',d=>M.claimSeason(d,now));
assert.equal(paid.result.parts,102);assert.equal(paid.state.currencies.parca,119);assert.equal(paid.state.currencies.kristal,4250);
 assert.deepEqual(paid.state.passSkins,C.season.cosmetics.filter(c=>c.tier===30).map(c=>c.id));assert.equal(paid.state.season.legacyFreeCarry,0);assert.equal(paid.state.season.legacyPremiumCarry,0);
 assert.deepEqual(M.sanitizeMeta(JSON.parse(JSON.stringify(paid.state)),now),paid.state);
 assert.equal(transact(paid.state,'v2-carry',d=>M.claimSeason(d,now)).ok,false);
 assert.equal(transact(paid.state,'another-attempt',d=>M.claimSeason(d,now)).ok,false);
 assert.equal(M.claimSeason(paid.state,now-40*DAY).ok,false);
 assert.equal(calendarModel().rollSeason(paid.state,closeFirst),true);
 assert.equal(paid.state.season.premiumUnlocked,false);assert.equal(paid.state.season.xp,0);assert.deepEqual(paid.state.passSkins,C.season.cosmetics.filter(c=>c.tier===30).map(c=>c.id));
});
test('both tracks claim once, Premium is entitlement-gated, and cosmetics remain account-scoped',()=>{
 let free=fresh();free.season.xp=1800;
 const first=transact(free,'maxfree',d=>M.claimSeason(d,now));assert.equal(first.ok,true);
 assert.equal(first.state.currencies.parca,121);assert.deepEqual(first.state.passSkins,['pass_relay_copper']);assert.equal(M.seasonSummary(first.state,now).parts,0);
 assert.equal(M.claimSeason(first.state,now).ok,false);
 const demo=transact(first.state,'demo-entitlement',d=>{d.season.premiumUnlocked=true;return {ok:true};});assert.equal(demo.ok,true);
 const premium=transact(demo.state,'maxpremium',d=>M.claimSeason(d,now));assert.equal(premium.ok,true);
 assert.equal(premium.state.currencies.parca,287);assert.deepEqual(premium.state.passSkins,C.season.cosmetics.map(c=>c.id));
 assert.equal(M.claimSeason(premium.state,now).ok,false);assert.deepEqual(fresh().passSkins,[]);
 assert.deepEqual(M.sanitizeMeta({passSkins:['unrelated','pass_relay_copper','pass_relay_copper']},now).passSkins,['pass_relay_copper']);
});
test('three exact milestone sets are granted atomically, including already claimed Premium saves',()=>{
 const all=C.season.cosmetics.filter(c=>c.track==='premium');
 assert.deepEqual([...new Set(all.map(c=>c.tier))],[30,60,100]);
 let m=fresh();m.season.premiumUnlocked=true;
 for(const tier of [30,60,100]){
  const group=all.filter(c=>c.tier===tier);
  assert.deepEqual(group.map(c=>c.kind),['theme','tower','companion']);
  m.season.xp=tier*C.season.xpPerTier-1;
  assert.ok(group.every(c=>!M.seasonSummary(m,now).skins.includes(c.id)));
  m.season.xp++;
  const receipt=transact(m,'set:'+tier,d=>M.claimSeason(d,now));
  assert.equal(receipt.ok,true);
  assert.ok(group.every(c=>receipt.state.passSkins.includes(c.id)));
  m=receipt.state;
 }
 // Already owned Horizon tower and already redeemed all parts under v0.8.
 m.passSkins=['pass_relay_copper','pass_horizon_signal'];
 const recovered=transact(m,'set:existing-player',d=>M.claimSeason(d,now));
 assert.equal(recovered.ok,true);
 assert.equal(recovered.result.parts,0,'never duplicate formerly claimed parts');
 assert.equal(recovered.result.skins.length,8);assert.equal(recovered.state.passSkins.length,10);
 assert.equal(M.claimSeason(recovered.state,now).ok,false);
});
test('v2 conversion preserves unclaimed old parts; refreshed rewards start only after the already earned tier',()=>{
 const period=Math.floor(now/DAY/30);
 const m=M.sanitizeMeta({season:{format:2,period,xp:18*15,claimed:8,premiumClaimed:10,premiumUnlocked:true}},now);
 const oldParts=Object.entries(C.season.legacyFreeParts).filter(([tier])=>Number(tier)>8&&Number(tier)<=15).reduce((sum,[,v])=>sum+v,0)+20;
 assert.deepEqual(M.seasonSummary(m,now).rewards,{parts:oldParts,crystals:0,crate:0,boost:0});
 const c=transact(m,'v3-rollover',d=>M.claimSeason(d,now));assert.equal(c.state.currencies.parca,oldParts);
 assert.equal(M.claimSeason(c.state,now).ok,false);
 assert.deepEqual(M.sanitizeMeta(JSON.parse(JSON.stringify(c.state)),now),c.state);
 c.state.season.xp=18*20;
 const more=M.seasonSummary(c.state,now).rewards;
 assert.equal(more.boost,1);assert.equal(more.crate,0);
});
test('claim inventory is durable; free crate and non-stacking 5-min boost redeem atomically',()=>{
 const m=fresh();m.season.xp=18*15;
 const earned=transact(m,'mixed-free',d=>M.claimSeason(d,now));assert.ok(earned.ok);
 const s=earned.state;
 assert.equal(s.currencies.kristal,20);assert.equal(s.passStock.crate,1);assert.equal(s.passStock.boost,1);
 const bad=transact(s,'bad-draw',d=>M.openPassCrate(d,()=>NaN));assert.equal(bad.ok,false);
 const box=transact(s,'box',d=>M.openPassCrate(d,()=>.21));
 assert.ok(box.ok);assert.equal(box.result.cost,0);assert.equal(box.result.items.length,1);
 assert.equal(box.state.passStock.crate,0);assert.equal(box.state.currencies.kristal,20);
 assert.equal(transact(box.state,'empty-box',d=>M.openPassCrate(d,()=>.21)).ok,false);
 const activate=transact(box.state,'run',d=>M.activatePassGold(d,now));
 assert.equal(activate.state.passStock.boost,0);
 const save=M.sanitizeMeta(JSON.parse(JSON.stringify(activate.state)),now+100);
 assert.equal(M.passGoldMultiplier(save,now-1),1);
 assert.equal(M.passGoldMultiplier(save,now),2);
 assert.equal(M.passGoldMultiplier(save,now+C.season.boostMs-1),2);
 assert.equal(M.passGoldMultiplier(save,now+C.season.boostMs),1);
 save.passStock.boost=1;assert.equal(M.activatePassGold(save,now+1000).ok,false);
 assert.equal(save.passStock.boost,1);
});
test('browser globals expose same frozen model/config without CommonJS',()=>{
const window={};const context=vm.createContext({window,Date,BigInt});vm.runInContext(fs.readFileSync(require.resolve('../data/meta-config.js'),'utf8'),context);vm.runInContext(fs.readFileSync(require.resolve('../data/equipment-stock.js'),'utf8'),context);vm.runInContext(fs.readFileSync(require.resolve('../data/relics.js'),'utf8'),context);vm.runInContext(fs.readFileSync(require.resolve('../meta-model.js'),'utf8'),context);assert.equal(window.MetaConfig.equipment.length,60);assert.equal(window.MetaModel.sanitizeMeta(null,now).currencies.kredi,'0');assert.equal(Object.isFrozen(window.MetaConfig),true);
});

test('first-section actual duels credit each permanent signal-crystal reward once; no replay or pretend clear',()=>{
 const start=M.sanitizeMeta(null,now);
 const apply=(state,id,w,bossWon)=>M.transaction(state,id,'duel test',d=>({ok:true,paid:M.claimFirstDuelSignal(d,w,bossWon)}),now);
 const no=apply(start,'practice-five',5,false);assert.equal(no.result.paid,0);
 const one=apply(no.state,'first-five',5,true);assert.equal(one.result.paid,20);
 const reloaded=M.sanitizeMeta(JSON.parse(JSON.stringify(one.state)),now);
 const retry=apply(reloaded,'another-attempt-five',5,true);assert.equal(retry.result.paid,0);
 const ten=apply(retry.state,'first-ten',10,true);assert.equal(ten.result.paid,35);
 const later=apply(ten.state,'later-fifteen',15,true);assert.equal(later.result.paid,0);
 assert.equal(later.state.currencies.kristal,55);
 assert.equal(later.state.salvage.firstDuels,3);
});


test('archive swap preserves passive and credit bonuses without mutating ownership',()=>{
 const m=M.sanitizeMeta({creditLevel:5,archive:{equipment:{weapon_0:{level:2},weapon_4:{level:1}},equippedWeapon:'weapon_0'}},now);
 const before=JSON.stringify(m);
 const active=M.arsenalDamage(m),swap=M.arsenalDamage(m,'weapon_4');
 assert.equal(active.collection,swap.collection);
 assert.equal(active.credit,swap.credit);
 assert.equal(active.equipped,C.equipment[0].bonus*2*C.equipment[0].equippedMultiplier);
 assert.equal(swap.equipped,C.equipment[4].bonus*C.equipment[4].equippedMultiplier);
 assert.equal(JSON.stringify(m),before);
});

test('60 archive items retain original tier odds and durable old ownership',()=>{
 assert.equal(C.equipment.length,60);
 for(let tier=0;tier<8;tier++)assert.equal(C.equipment.filter(w=>w.rarity===tier).length,tier<4?8:7);
 const original=[40,25,15,10,5,3,1.5,.5];
 assert.deepEqual(C.rarities.map(t=>t.probability),original);
 const m=M.sanitizeMeta({archive:{equipment:{weapon_1:{level:2},weapon_16:{level:20}},equippedWeapon:'weapon_1'}},now);
 assert.equal(m.archive.equipment.weapon_1.level,2);
 assert.equal(m.archive.equippedWeapon,'weapon_1');
 assert.equal(M.weaponAttachment(m).stat,'range');
 assert.equal(M.weaponAttachment(m,'weapon_16').amount,.11);
 assert.equal(M.weaponAttachment(m,'weapon_19'),null);
});


test('Titan protocol is an optional one-time pick and does not spend or auto-equip',()=>{
 const m=M.sanitizeMeta({currencies:{kristal:140},archive:{skills:{slow:{level:1}}}},now);
 assert.deepEqual(M.starterOptions(m,0),[]);
 const locked=transact(m,'before-boss',d=>M.claimStarterProtocol(d,'ark',0));
 assert.equal(locked.ok,false);
 const won=transact(m,'won-titan',d=>({ok:true,salvage:M.claimFirstDuelSignal(d,5,true)})).state;
 assert.deepEqual(M.starterOptions(won,0),['ark','shield']);
 const picked=transact(won,'starter-protocol',d=>M.claimStarterProtocol(d,'ark',0));
 assert.equal(picked.ok,true);assert.deepEqual(picked.state.currencies,won.currencies);
 assert.equal(picked.state.archive.skills.ark.level,1);
 assert.equal(picked.state.archive.skillSlots[0],null);
 const reload=M.sanitizeMeta(JSON.parse(JSON.stringify(picked.state)),now);
 assert.deepEqual(M.starterOptions(reload,1),[]);
 assert.equal(transact(reload,'try-again',d=>M.claimStarterProtocol(d,'shield',1)).ok,false);
 assert.deepEqual(M.starterOptions(m,1),['ark','shield'],'older cleared profiles may pick only a missing starter');
});

test('unpublished preview has no deadline and retains its XP on explicit activation',()=>{
 assert.equal(C.season.releaseAt,null);
 assert.equal(C.season.secondReleaseAt,null);
 const preview=M.sanitizeMeta(null,launch-1);
 M.addSeasonXp(preview,55,launch-1);
 assert.equal(M.seasonSummary(preview,launch+1000*DAY).phase,'preview');
 assert.equal(M.seasonSummary(preview,launch).endsAt,0);
 assert.equal(M.seasonSummary(preview,launch).daysLeft,null);
 const live=calendarModel(),m=live.sanitizeMeta(preview,launch);
 assert.equal(live.rollSeason(m,launch),false);
 assert.equal(m.season.xp,55);
 assert.equal(live.seasonSummary(m,launch).daysLeft,200);
 const noSecond=calendarModel(null);
 assert.equal(noSecond.seasonCalendar(closeFirst+1000*DAY).phase,'between');
 assert.equal(noSecond.seasonPeriod(closeFirst+1000*DAY),1);
});

test('200-day Season 1 closes; no gap XP; explicitly published Season 2 lasts 90 days and only Pass resets',()=>{
 const M=calendarModel(),first=launch,end=closeFirst,second=startSecond;
 assert.equal(M.seasonPeriod(first),1);
 assert.equal(M.seasonCalendar(end-1).phase,'active');
 assert.equal(M.seasonCalendar(end).phase,'between');
 assert.equal(M.seasonPeriod(second),2);
 assert.equal(M.seasonCalendar(second+90*DAY-1).phase,'active');
 assert.equal(M.seasonCalendar(second+90*DAY).phase,'between');
 const m=M.sanitizeMeta(null,end-1);
 m.season.xp=1080;m.season.premiumUnlocked=true;
 m.passSkins=['pass_relay_copper','pass_horizon_signal'];
 m.archive.equipment.weapon_0={level:2,copies:1,seen:true,stock:{1:1,2:1}};
 m.archive.equippedWeapon='weapon_0';m.creditLevel=5;m.offline.pending=10;
 m.passStock.boost=2;assert.equal(M.activatePassGold(m,end-12345).ok,true);
 const pending=M.seasonSummary(m,end-1);
 assert.equal(pending.daysLeft,1);assert.equal(pending.endsAt,end);
 assert.equal(M.rollSeason(m,end-1),false);
 const r=M.transaction(m,'season-boundary','test',d=>({ok:M.rollSeason(d,end)}),end);
 assert.ok(r.ok,r.message);
 const v=r.state;
 assert.equal(v.season.period,1);assert.equal(v.season.closed,true);
 for(const k of ['xp','claimed','premiumClaimed','legacyFreeCarry','legacyPremiumCarry'])assert.equal(v.season[k],0,k);
 assert.equal(v.season.premiumUnlocked,false);
 for(const k of ['archive','offline','creditLevel','progress','streak','legacy','salvage'])assert.deepEqual(json(v[k]),json(m[k]),k);
 assert.equal(v.passStock.crate,m.passStock.crate+pending.rewards.crate);
 assert.equal(v.passStock.boost,m.passStock.boost+pending.rewards.boost);
 assert.equal(M.passGoldMultiplier(v,end),2);
 assert.equal(v.currencies.kristal,pending.rewards.crystals);
 assert.equal(v.currencies.parca,pending.rewards.parts);
 assert.ok([...pending.skins,...m.passSkins].every(id=>v.passSkins.includes(id)));
 assert.equal(v.passSkins.some(id=>C.season.nextCosmetics.some(c=>c.id===id)),false);
 const saved=M.sanitizeMeta(JSON.parse(JSON.stringify(v)),end);
 assert.deepEqual(json(saved),json(v));
 assert.equal(M.rollSeason(saved,end),false);
 assert.equal(M.claimSeason(saved,end-1).ok,false);
 assert.equal(M.addSeasonXp(saved,10,end+1),false);
 assert.equal(M.rollSeason(saved,second),true);
 assert.equal(saved.season.period,2);assert.equal(saved.season.closed,false);
 assert.equal(M.addSeasonXp(saved,100*18,second),true);
 const free2=M.claimSeason(saved,second);
 assert.ok(free2.skins.includes('pass_relay_ceramic'));
 assert.equal(free2.skins.some(id=>id.startsWith('pass_theme_')),false);
 assert.equal(M.seasonSummary(saved,second).cosmetics.length,10);
 assert.equal(M.seasonCosmetics(3).length,0,'uncurated catalog must not falsely reuse a collection');
 const back=M.sanitizeMeta(null,end);
 assert.deepEqual(json(back.passSkins),[],'another profile cannot see ownership');
});
test('rollover at saturated currency stock keeps exact bounded overflow for later without duplicate grants',()=>{
 const M=calendarModel(),end=closeFirst,m=M.sanitizeMeta(null,end-1);
 m.season.xp=1800;m.season.premiumUnlocked=true;
 m.currencies.kristal=C.limits.maxCurrency;
 m.passStock.crate=C.limits.maxCounter;
 assert.ok(M.rollSeason(m,end));
 assert.deepEqual(json(m.passCarry),{parts:0,crystals:380,crate:9,boost:0});
 let d=M.sanitizeMeta(JSON.parse(JSON.stringify(m)),end);
 assert.equal(M.rollSeason(d,end),false);
 assert.equal(M.seasonSummary(d,end).carryReady,false);
 d.currencies.kristal--;d.passStock.crate-=2;
 assert.equal(M.seasonSummary(d,end).carryReady,true);
 assert.equal(M.claimSeason(d,end).ok,true);
 assert.deepEqual(json(d.passCarry),{parts:0,crystals:379,crate:7,boost:0});
 assert.equal(M.claimSeason(d,end).ok,false);
});
test('v3 migration preserves an active entitlement and settles expired earned loot; re-sanitization cannot duplicate',()=>{
 const M=calendarModel(),oldPeriod=Math.floor(launch/DAY/30);
 const raw={season:{format:3,period:oldPeriod,xp:1800,claimed:100,premiumClaimed:25,premiumUnlocked:true},passSkins:['pass_relay_copper']};
 const m=M.sanitizeMeta(raw,launch);
 assert.equal(m.season.period,1);assert.equal(m.season.premiumUnlocked,true);assert.equal(m.season.xp,1800);
 assert.deepEqual(json(m.passCarry),{parts:0,crystals:25,crate:1,boost:1});
 assert.deepEqual(M.sanitizeMeta(m,launch),m,'carry stocked exactly once on conversion');
 const delayed=M.sanitizeMeta(raw,startSecond);
 assert.equal(delayed.season.period,2);assert.equal(delayed.season.premiumUnlocked,false);
 assert.ok(delayed.passSkins.includes('pass_horizon_signal'));
 assert.deepEqual(M.sanitizeMeta(delayed,startSecond),delayed);
});

test('Season wave earns exact tier once, respects capacity, and supports manual pending recovery',()=>{
 const start=fresh();
 const a=transact(start,'auto:first',d=>({ok:true,pass:M.earnSeasonWave(d,now)}));
 assert.equal(a.state.season.xp,10);
 assert.equal(a.result.pass,null);
 const b=transact(a.state,'auto:second',d=>({ok:true,pass:M.earnSeasonWave(d,now)}));
 assert.equal(b.state.season.xp,20);
 assert.equal(b.state.season.claimed,1);
 assert.equal(b.state.currencies.parca,8);
 assert.deepEqual(b.result.pass.rewards,{parts:8,crystals:0,crate:0,boost:0});
 assert.equal(transact(b.state,'auto:second',d=>({ok:true,pass:M.earnSeasonWave(d,now)})).ok,false);
 assert.equal(M.claimSeason(b.state,now).ok,false);
 const capped=fresh();capped.season.xp=10;capped.currencies.parca=C.limits.maxCurrency;
 const over=transact(capped,'auto:full',d=>({ok:true,pass:M.earnSeasonWave(d,now)}));
 assert.equal(over.result.pass,null);
 assert.equal(over.state.season.xp,20);
 assert.equal(over.state.season.claimed,0);
 over.state.currencies.parca-=8;
 assert.equal(M.claimSeason(over.state,now).ok,true);
 assert.equal(over.state.currencies.parca,C.limits.maxCurrency);
});

test('Automatic wave payout honors Premium ownership, unlocks matching cosmetics, and skips the off-season',()=>{
 const m=fresh();m.season.xp=18*30-10;m.season.claimed=29;m.season.premiumClaimed=29;m.season.premiumUnlocked=true;
 const paid=transact(m,'auto:premium',d=>({ok:true,pass:M.earnSeasonWave(d,now)}));
 assert.deepEqual(paid.result.pass.skins,C.season.cosmetics.filter(c=>c.tier===30).map(c=>c.id));
 assert.equal(paid.state.season.premiumClaimed,30);
 assert.equal(M.claimSeason(paid.state,now).ok,false);
 const free=fresh();free.season.xp=18*30-10;free.season.claimed=29;
 assert.deepEqual(M.earnSeasonWave(free,now).skins,['pass_relay_copper']);
 assert.equal(free.season.premiumClaimed,0);
 const A=calendarModel(),gap=closeFirst+DAY,closed=A.sanitizeMeta(null,gap);
 assert.equal(A.earnSeasonWave(closed,gap),null);
 assert.equal(closed.season.xp,0);
});

test('Season 2 bundles only later same-kind Free rewards and retains the total payout',()=>{
 const A=calendarModel(),total=(track,period)=>Array.from({length:100},(_,index)=>A.seasonRewardAt(track,index+1,false,period)).filter(Boolean).reduce((s,r)=>({...s,[r.kind]:(s[r.kind]||0)+r.amount}),{});
 assert.equal(A.seasonRewardCount('free',1),33);
 assert.equal(A.seasonRewardCount('free',2),30);
 assert.equal(A.seasonRewardCount('premium',2),100);
 assert.deepEqual(total('free',2),total('free',1));
 assert.deepEqual(total('premium',2),total('premium',1));
 for(const [from,target,kind,amount] of [[37,51,'crystals',60],[62,65,'boost',2],[92,100,'crate',2]]){
  assert.ok(A.seasonRewardAt('free',from,false,1));
  assert.equal(A.seasonRewardAt('free',from,false,2),null);
  assert.deepEqual(json(A.seasonRewardAt('free',target,false,2)),{kind,amount});
 }
 const first=A.sanitizeMeta(null,closeFirst-1);
 first.season.xp=37*18;first.season.claimed=36;
 assert.equal(A.seasonSummary(first,closeFirst-1).rewards.crystals,25);
 assert.equal(A.rollSeason(first,closeFirst),true);
 assert.equal(first.currencies.kristal,25,'already earned S1 extra reward is banked, not bundled away');
 assert.equal(A.rollSeason(first,closeFirst),false);
 assert.equal(first.currencies.kristal,25);
 const next=A.sanitizeMeta(null,startSecond);
 next.season.xp=1800;
 const paid=A.claimSeason(next,startSecond);
 assert.deepEqual(json(paid.rewards),total('free',1));
 assert.deepEqual(json(paid.skins),['pass_relay_ceramic']);
 assert.equal(A.claimSeason(next,startSecond).ok,false);
});
