/* Pure domain model. Mutators operate on a transaction draft only; callers persist
 * the resulting state and legacy envelope together with one atomic storage write. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./data/meta-config.js'):root.MetaConfig,typeof module==='object'&&module.exports?require('./data/equipment-stock.js'):root.EquipmentStock,typeof module==='object'&&module.exports?require('./data/relics.js'):root.RelicCatalog,typeof module==='object'&&module.exports?require('./data/dungeon-progress.js'):root.DungeonProgress);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.MetaModel=api;})(typeof window!=='undefined'?window:globalThis,function(C,S,Relics,Dungeon){
'use strict';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const object=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const integer=(v,f=0,max=C.limits.maxCounter)=>Number.isSafeInteger(v)&&v>=0?Math.min(v,max):f;
const timestamp=(v,f=0)=>integer(v,f,8640000000000000);
const ok=(message='Tamam')=>({ok:true,message}), fail=message=>({ok:false,message});
const EQUIPMENT_STOCK_CAP=C.limits.maxCounter+1;
function stockEntry(entry,stock){
 const {level,copies}=S.mirror(stock,EQUIPMENT_STOCK_CAP);
 return {level,copies,seen:entry.seen===true,stock};
}
function equipmentStock(entry){
 return own(entry,'stock')?S.clean(entry.stock,EQUIPMENT_STOCK_CAP):S.fromLegacy(entry,EQUIPMENT_STOCK_CAP);
}
function equipmentFuseQuotes(m,id){
 const item=C.equipment.find(x=>x.id===id),entry=m?.archive?.equipment?.[id];
 if(!item||!entry)return [];
 const stock=equipmentStock(entry);
 return Object.keys(stock).map(n=>S.inspect(stock,item.rarity,Number(n),EQUIPMENT_STOCK_CAP));
}
const catalog=t=>t==='equipment'?C.equipment:t==='skill'?C.skills:null;
const bucket=(m,t)=>t==='equipment'?m.archive.equipment:m.archive.skills;
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=C.limits.maxIdLength&&!['__proto__','prototype','constructor'].includes(id);
// Wave IDs come only from the atomically committed Operations revision.
// A bounded watermark rejects already applied (and older) waves even after
// the display ledger rolls over. Other receipts keep exact-id semantics.
function waveReceiptSequence(id){
 const match=typeof id==='string'&&/^wave:([1-9][0-9]{0,15})$/.exec(id);
 const value=match?Number(match[1]):0;
 return Number.isSafeInteger(value)?value:0;
}
function rememberReceipt(m,id){
 const seq=waveReceiptSequence(id);
 if(seq)m.waveReceiptThrough=Math.max(m.waveReceiptThrough,seq);
 else m.receipts[id]=true;
}
const clone=v=>JSON.parse(JSON.stringify(v));
function stable(v){if(Array.isArray(v))return '['+v.map(stable).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}';return JSON.stringify(v);}
function localDay(now=Date.now()) {const d=new Date(timestamp(now));if(d.getHours()<C.daily.resetHour)d.setDate(d.getDate()-1);return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/C.dayMs);}
function progress(raw){raw=object(raw);const p={};if(Number.isSafeInteger(raw.period))p.period=raw.period;for(const k of ['waves','bosses','sectors']){p[k]=integer(raw[k]);if(raw['claimed_'+k]===true)p['claimed_'+k]=true;}return p;}
function legacySnapshot(raw){raw=object(raw);const l={owned:{},equipped:{}};for(const k of ['day','stamps','parts','cleared','xp','claimed','season','activeAt','offline'])l[k]=integer(raw[k],k==='day'?-1:0,k==='activeAt'?8640000000000000:k==='parts'?C.limits.maxCurrency:C.limits.maxCounter);l.claimed=Math.min(30,l.claimed);l.offline=Math.min(C.offline.maxPending,l.offline);for(let id=0;id<24;id++){const level=integer(object(raw.owned)[id],0,5);if(level)l.owned[id]=level;}for(let group=0;group<4;group++){const id=object(raw.equipped)[group];if(Number.isInteger(id)&&id>=group*6&&id<group*6+6&&l.owned[id])l.equipped[group]=id;}for(const k of ['daily','weekly','career'])l[k]=progress(raw[k]);return l;}
function sanitizeFx(raw){raw=object(raw);return {intensity:['auto','low','medium','high'].includes(raw.intensity)?raw.intensity:'auto',reducedMotion:raw.reducedMotion===true,vibration:raw.vibration!==false};}
const legacySeasonPeriod=now=>Math.floor(timestamp(now)/C.dayMs/C.season.legacyDays);
// Local QA uses a deliberately unpublished calendar. Production needs an
// explicitly published release timestamp and authoritative entitlement service.
function seasonCalendar(now=Date.now()){
 const {releaseAt,secondReleaseAt,firstDays,days}=C.season;
 if(!Number.isSafeInteger(releaseAt)||releaseAt<=0||now<releaseAt)return {period:1,phase:'preview',start:0,end:0};
 const firstEnd=releaseAt+firstDays*C.dayMs;
 if(now<firstEnd)return {period:1,phase:'active',start:releaseAt,end:firstEnd};
 if(Number.isSafeInteger(secondReleaseAt)&&secondReleaseAt>=firstEnd&&now>=secondReleaseAt){
  const end=secondReleaseAt+days*C.dayMs;
  return now<end?{period:2,phase:'active',start:secondReleaseAt,end}:{period:2,phase:'between',start:0,end:0};
 }
 return {period:1,phase:'between',start:0,end:0};
}
function seasonPeriod(now=Date.now()){return seasonCalendar(now).period;}
const allPassCosmetics=[...C.season.cosmetics,...C.season.nextCosmetics];
function seasonCosmetics(period){return period===1?C.season.cosmetics:period===2?C.season.nextCosmetics:[];}
const emptyPassRewards=()=>({parts:0,crystals:0,crate:0,boost:0});
const passKeys=Object.keys(emptyPassRewards());
function passCarry(raw){return Object.fromEntries(passKeys.map(k=>[k,integer(object(raw)[k],0,C.limits.maxCurrency)]));}
function seasonState(raw,now){
 const config=C.season,s=object(raw),xp=integer(s.xp);
 const common={format:4,period:integer(s.period,seasonPeriod(now)),closed:s.closed===true,xp,claimed:integer(s.claimed,0,config.tiers),premiumClaimed:integer(s.premiumClaimed,0,config.tiers),premiumUnlocked:s.premiumUnlocked===true,legacyFreeCarry:integer(s.legacyFreeCarry,0,185),legacyPremiumCarry:integer(s.legacyPremiumCarry,0,400)};
 if(s.format===4||s.format===3)return common;
 if(s.format===2){
  const earned=Math.min(config.tiers,Math.floor(xp/config.xpPerTier));
  for(let t=common.claimed+1;t<=earned;t++)common.legacyFreeCarry+=config.legacyFreeParts[t]||0;
  if(common.premiumUnlocked)common.legacyPremiumCarry+=Math.max(0,earned-common.premiumClaimed)*config.legacyPremiumPartsPerTier;
  common.claimed=Math.max(common.claimed,earned);
  if(common.premiumUnlocked)common.premiumClaimed=Math.max(common.premiumClaimed,earned);
  return common;
 }
 // v1 awarded rewards every 60 XP. Preserve exact old carry and translate
 // already earned watermarks without paying both the old and new tracks.
 const oldEarned=Math.min(30,Math.floor(xp/60));
 const convert=level=>Math.min(config.tiers,Math.floor(level*60/config.xpPerTier));
 const newEarned=Math.min(config.tiers,Math.floor(xp/config.xpPerTier));
 const freeClaimed=integer(s.claimed,0,30),premiumClaimed=integer(s.premiumClaimed,0,30);
 common.legacyFreeCarry=Math.max(0,oldEarned-freeClaimed)*6;
 common.legacyPremiumCarry=common.premiumUnlocked?Math.max(0,oldEarned-premiumClaimed)*12:0;
 common.claimed=Math.max(oldEarned?newEarned:0,convert(freeClaimed));
 common.premiumClaimed=common.premiumUnlocked?Math.max(oldEarned?newEarned:0,convert(premiumClaimed)):0;
 return common;
}
function pendingSeason(s,owned,legacy=false){
 const level=Math.min(C.season.tiers,Math.floor(s.xp/C.season.xpPerTier));
 const tracks=['free','premium'].map(track=>{
  const unlocked=track==='free'||s.premiumUnlocked;
  const claimed=track==='free'?s.claimed:s.premiumClaimed,rewards=emptyPassRewards();
  if(unlocked) {
   rewards.parts=track==='free'?s.legacyFreeCarry:s.legacyPremiumCarry;
   for(let t=claimed+1;t<=level;t++){
    const r=seasonRewardAt(track,t,legacy,s.period);if(r)rewards[r.kind]+=r.amount;
   }
  }
  const skins=unlocked?seasonCosmetics(s.period).filter(c=>c.track===track&&c.tier<=level&&!owned.includes(c.id)).map(c=>c.id):[];
  return {track,unlocked,claimed,rewards,skins};
 });
 const rewards=Object.fromEntries(passKeys.map(k=>[k,tracks.reduce((sum,t)=>sum+t.rewards[k],0)]));
 return {level,tracks,rewards,skins:tracks.flatMap(t=>t.skins)};
}
function archiveSeason(m,s,legacy=false){
 const {rewards,skins}=pendingSeason(s,m.passSkins,legacy);
 for(const k of passKeys)m.passCarry[k]=Math.min(C.limits.maxCurrency,m.passCarry[k]+rewards[k]);
 if(skins.length)m.passSkins=allPassCosmetics.map(c=>c.id).filter(id=>m.passSkins.includes(id)||skins.includes(id));
}
function settlePassCarry(m){
 const pockets={parts:[m.currencies,'parca',C.limits.maxCurrency],crystals:[m.currencies,'kristal',C.limits.maxCurrency],crate:[m.passStock,'crate',C.limits.maxCounter],boost:[m.passStock,'boost',C.limits.maxCounter]};
 let credited=false;
 for(const k of passKeys){
  const [bucket,id,max]=pockets[k],credit=Math.min(m.passCarry[k],max-bucket[id]);
  if(credit>0){bucket[id]+=credit;m.passCarry[k]-=credit;credited=true;}
 }
 return credited;
}
function priorSeason(m,raw,now){
 const s=object(raw),calendar=seasonCalendar(now),current=calendar.period;
 if(s.format===4)return seasonState({...s,period:Math.max(1,integer(s.period,current))},now);
 const period=legacySeasonPeriod(now),eligible=Number.isSafeInteger(s.period)&&s.period>0&&s.period<=period;
 if(eligible){
  const legacy=seasonState({...s,period:1},now);
  if(current===1&&calendar.phase!=='between'&&s.period===period){
   // Keep currently open paid access and earned XP for the first 90-day Pass.
   // Credit new milestone rewards below the migrated watermark exactly once.
   for(const tier of C.season.extraFreeTiers)if(tier<=legacy.claimed){
    const r=seasonRewardAt('free',tier);m.passCarry[r.kind]=Math.min(C.limits.maxCurrency,m.passCarry[r.kind]+r.amount);
   }
   return legacy;
  }
  archiveSeason(m,legacy,true);
 }
 return seasonState({format:4,period:current,closed:calendar.phase==='between'},now);
}
function needsSeasonSync(m,now=Date.now()){
 const calendar=seasonCalendar(now),s=m.season;
 return calendar.period>s.period||calendar.period===s.period&&calendar.phase==='between'&&!s.closed;
}
function rollSeason(m,now=Date.now()){
 if(!needsSeasonSync(m,now))return false;
 const calendar=seasonCalendar(now);
 if(!m.season.closed)archiveSeason(m,m.season);
 m.season=seasonState({format:4,period:calendar.period,closed:calendar.phase==='between'},now);
 settlePassCarry(m);
 return true;
}
function addSeasonXp(m,amount,now=Date.now()){
 rollSeason(m,now);
 const calendar=seasonCalendar(now);
 if(m.season.period!==calendar.period||m.season.closed||calendar.phase==='between')return false;
 m.season.xp=Math.min(C.limits.maxCounter,m.season.xp+integer(amount));
 return true;
}
function seasonRewardAt(track,tier,legacy=false,period=1){
 if(!Number.isInteger(tier)||tier<1||tier>C.season.tiers)return null;
 const c=C.season;
 if(track!=='free'&&track!=='premium')return null;
 if(track==='free'&&!c.legacyFreeParts[tier]&&(legacy||period>1||!c.extraFreeTiers.includes(tier)))return null;
 const special=(track==='free'?c.freeSpecial:c.premiumSpecial)[tier];
 if(!special)return {kind:'parts',amount:track==='free'?c.legacyFreeParts[tier]:c.premiumPartsPerTier};
 const [kind,value]=special;
 let amount=value;
 if(track==='free'&&!legacy&&period>1){
  for(const [from,to] of Object.entries(c.bundledFreeTiers)){
   if(to===tier&&c.freeSpecial[from]?.[0]===kind)amount+=c.freeSpecial[from][1];
  }
 }
 return {kind,amount};
}
function seasonRewardCount(track,period){
 let count=0;
 for(let tier=1;tier<=C.season.tiers;tier++)if(seasonRewardAt(track,tier,false,period))count++;
 return count;
}
function sanitizePassStock(raw){
 const s=object(raw),goldStarted=timestamp(s.goldStarted),goldUntil=timestamp(s.goldUntil);
 const windowValid=goldStarted>0&&goldUntil===goldStarted+C.season.boostMs;
 return {crate:integer(s.crate),boost:integer(s.boost),goldStarted:windowValid?goldStarted:0,goldUntil:windowValid?goldUntil:0};
}
function passGoldMultiplier(m,now=Date.now()){
 const stock=m?.passStock;
 return stock?.goldStarted>0&&now>=stock.goldStarted&&now<stock.goldUntil?2:1;
}
function activatePassGold(m,now=Date.now()){
 const stock=m.passStock;
 if(stock.boost<1)return fail('Altın takviyesi yok.');
 if(now<stock.goldUntil)return fail('Bir altın takviyesi zaten açık.');
 if(!Number.isSafeInteger(now)||now<=0)return fail('Geçersiz saat.');
 stock.boost--;stock.goldStarted=now;stock.goldUntil=now+C.season.boostMs;
 return ok('2× altın · 5 dakika');
}
function seasonSummary(m,now=Date.now()){
 const calendar=seasonCalendar(now),current=calendar.period,stored=seasonState(m?.season,now);
 const s=current>stored.period||current===stored.period&&!stored.closed&&calendar.phase==='between'
  ?seasonState({format:4,period:current,closed:calendar.phase==='between'},now):stored;
 const valid=current===s.period&&!s.closed&&calendar.phase!=='between',owned=Array.isArray(m?.passSkins)?m.passSkins:[];
 const pending=valid?pendingSeason(s,owned):pendingSeason({...s,xp:0,legacyFreeCarry:0,legacyPremiumCarry:0},owned);
 const endsAt=valid?calendar.end:0;
 const stock=m?.passStock||{},money=m?.currencies||{},carry=passCarry(m?.passCarry);
 const available={parts:C.limits.maxCurrency-(money.parca||0),crystals:C.limits.maxCurrency-(money.kristal||0),crate:C.limits.maxCounter-(stock.crate||0),boost:C.limits.maxCounter-(stock.boost||0)};
 return {...pending,season:s,current,valid,phase:s.closed?(current<s.period||calendar.phase!=='between'?'unavailable':'between'):calendar.phase,endsAt,
  daysLeft:endsAt?Math.max(0,Math.ceil((endsAt-now)/C.dayMs)):null,
  cosmetics:valid?seasonCosmetics(s.period):[],
  parts:pending.rewards.parts,ready:Object.values(pending.rewards).some(amount=>amount>0),
  carryReady:current>=s.period&&passKeys.some(k=>carry[k]>0&&available[k]>0)};
}
function sanitizeMeta(raw,now=Date.now()){
raw=object(raw);now=timestamp(now);const money=object(raw.currencies),a=object(raw.archive),s=object(raw.streak),o=object(raw.offline),r=object(raw.returnEvent);
const kredi=typeof money.kredi==='string'&&/^\d+$/.test(money.kredi)&&money.kredi.length<=C.limits.maxKrediDigits?BigInt(money.kredi).toString():'0';
const m={version:C.version,fx:sanitizeFx(raw.fx),fxInitialized:own(raw,'fxInitialized')?raw.fxInitialized===true:!!raw.fx&&typeof raw.fx==='object'&&!Array.isArray(raw.fx),currencies:{kredi,kristal:integer(money.kristal,0,C.limits.maxCurrency),parca:integer(money.parca,0,C.limits.maxCurrency)},archive:{stockVersion:1,equipment:{},skills:{},equippedWeapon:null,skillSlots:Array(6).fill(null),summonStats:{total:integer(object(a.summonStats).total),sinceTier4:integer(object(a.summonStats).sinceTier4)}},streak:{totalDays:integer(s.totalDays,integer(s.day,0,7)),day:integer(s.day,0,7),lastClaimDay:Number.isSafeInteger(s.lastClaimDay)?s.lastClaimDay:-1,resetAfterMissedDays:C.daily.resetGapDays},offline:{activeAt:timestamp(o.activeAt,now),carryMs:integer(o.carryMs,0,C.offline.hourMs-1),pending:integer(o.pending,0,C.offline.maxPending),cleared:integer(o.cleared),lastClaimId:typeof o.lastClaimId==='string'?o.lastClaimId.slice(0,160):''},returnEvent:{startedAt:timestamp(r.startedAt),endsAt:timestamp(r.endsAt),lastTriggerAt:timestamp(r.lastTriggerAt),lastSeenAt:timestamp(r.lastSeenAt,now),claimed:r.claimed===true,tasks:{},baseline:{}},season:null,passStock:sanitizePassStock(raw.passStock),passCarry:passCarry(raw.passCarry),passSkins:allPassCosmetics.map(c=>c.id).filter(id=>Array.isArray(raw.passSkins)&&raw.passSkins.includes(id)),legacy:legacySnapshot(raw.legacy),ledger:[],receipts:{},waveReceiptThrough:integer(raw.waveReceiptThrough,0,Number.MAX_SAFE_INTEGER),receiptOverflow:raw.receiptOverflow===true||Object.keys(object(raw.receipts)).length>C.limits.receipts,progress:{},seenNotices:{},notice:{dismissedDay:Number.isSafeInteger(object(raw.notice).dismissedDay)?raw.notice.dismissedDay:-1},creditLevel:integer(raw.creditLevel,0,C.creditUpgrade.maxLevel),autoSkills:raw.autoSkills!==false};
m.season=priorSeason(m,raw.season,now);
m.permanentRelics=Relics.sanitize(raw.permanentRelics);
if(Dungeon&&own(raw,'dungeonProgress'))m.dungeonProgress=Dungeon.clean(raw.dungeonProgress);
const salvage=object(raw.salvage);
m.salvage={firstDuels:integer(salvage.firstDuels,0,3),
 starterProtocol:C.starterProtocols.includes(salvage.starterProtocol)?salvage.starterProtocol:''};
for(const id of Object.keys(object(raw.seenNotices)).slice(-128))if(validId(id)&&raw.seenNotices[id]===true)m.seenNotices[id]=true;
for(const k of ['waves','bosses','summons','fusions','logins']){m.progress[k]=integer(object(raw.progress)[k]);m.returnEvent.baseline[k]=integer(object(r.baseline)[k]);}
for(let day=1;day<=C.returnEvent.taskDays;day++)for(const task of C.returnEvent.tasks){const k=day+':'+task.id;if(object(r.tasks)[k]===true)m.returnEvent.tasks[k]=true;}
for(const type of ['equipment','skill']){const src=object(type==='equipment'?a.equipment:a.skills),dst=bucket(m,type);for(const item of catalog(type)){const entry=object(src[item.id]);dst[item.id]=type==='equipment'?stockEntry(entry,equipmentStock(entry)):{level:integer(entry.level,0,C.fusion.maxLevel),copies:integer(entry.copies),seen:entry.seen===true};}}
if(typeof a.equippedWeapon==='string'&&m.archive.equipment[a.equippedWeapon]?.level>0)m.archive.equippedWeapon=a.equippedWeapon;
const used=new Set();for(let slot=0;slot<6;slot++){const id=Array.isArray(a.skillSlots)?a.skillSlots[slot]:null;if(typeof id==='string'&&m.archive.skills[id]?.level>0&&!used.has(id)&&m.offline.cleared>=C.skillUnlockSectors[slot]){m.archive.skillSlots[slot]=id;used.add(id);}}
for(const id of Object.keys(object(raw.receipts)).slice(0,C.limits.receipts))if(validId(id)&&raw.receipts[id]===true)rememberReceipt(m,id);
for(const entry of (Array.isArray(raw.ledger)?raw.ledger:[]).slice(-C.limits.ledger)){if(!validId(entry?.id))continue;const d=object(entry.delta),delta={kredi:typeof d.kredi==='string'&&/^-?\d+$/.test(d.kredi)&&d.kredi.length<=C.limits.maxKrediDigits+1?d.kredi:'0',kristal:Number.isSafeInteger(d.kristal)?d.kristal:0,parca:Number.isSafeInteger(d.parca)?d.parca:0};m.ledger.push({id:entry.id,ts:timestamp(entry.ts??entry.at),reason:typeof entry.reason==='string'?entry.reason.slice(0,160):'',delta});rememberReceipt(m,entry.id);}
if(Object.keys(m.receipts).length>C.limits.receipts)m.receiptOverflow=true;
return m;
}
function migrateLegacy(raw,now=Date.now()){
const m=sanitizeMeta(null,now),l=legacySnapshot(raw);m.legacy=l;m.currencies.parca=l.parts;
m.offline={activeAt:l.activeAt||now,carryMs:0,pending:l.offline,cleared:l.cleared,lastClaimId:''};m.season=priorSeason(m,{period:l.season,xp:l.xp,claimed:l.claimed},now);
// Legacy uses UTC days. If the UTC entitlement was already taken today, map it
// to the current local04 period instead of exposing a second daily claim.
const utcDay=Math.floor(now/C.dayMs), claimedToday=l.day>=utcDay;
m.streak={totalDays:l.stamps,day:l.stamps?((l.stamps-1)%7)+1:0,lastClaimDay:claimedToday?Math.max(localDay(now),l.day>utcDay?l.day:localDay(now)):l.day,resetAfterMissedDays:C.daily.resetGapDays};
m.returnEvent.lastSeenAt=l.activeAt||now;return m;
}
function transaction(meta,id,reason,mutator,now=Date.now()){
if(!validId(id)||typeof mutator!=='function'||(Relics.unsupported(meta?.permanentRelics)||Dungeon?.unsupported(meta?.dungeonProgress)))return fail('Geçersiz işlem');const draft=sanitizeMeta(meta,now);
const waveSeq=waveReceiptSequence(id);
if(own(draft.receipts,id)||(waveSeq>0&&waveSeq<=draft.waveReceiptThrough))return fail('İşlem zaten uygulandı');if(draft.receiptOverflow||Object.keys(draft.receipts).length>=C.limits.receipts)return fail('İşlem kaydı dolu');
const history=stable({ledger:draft.ledger,receipts:draft.receipts,waveReceiptThrough:draft.waveReceiptThrough,receiptOverflow:draft.receiptOverflow}),before=clone(draft.currencies);
try{const result=mutator(draft);if(!result||result.ok!==true)return result?.ok===false?result:fail('İşlem reddedildi');
if(history!==stable({ledger:draft.ledger,receipts:draft.receipts,waveReceiptThrough:draft.waveReceiptThrough,receiptOverflow:draft.receiptOverflow}))return fail('İşlem geçmişi değiştirilemez');
if(stable(draft)!==stable(sanitizeMeta(draft,now)))return fail('Geçersiz durum');
const delta={kredi:(BigInt(draft.currencies.kredi)-BigInt(before.kredi)).toString(),kristal:draft.currencies.kristal-before.kristal,parca:draft.currencies.parca-before.parca};
rememberReceipt(draft,id);draft.ledger.push({id,ts:timestamp(now),reason:typeof reason==='string'?reason.slice(0,160):'',delta});draft.ledger=draft.ledger.slice(-C.limits.ledger);return {ok:true,state:draft,result,message:result.message||'Tamam'};
}catch{return fail('İşlem tamamlanamadı');}}
function addParts(m,n){if(!Number.isSafeInteger(n)||n<0||m.currencies.parca>C.limits.maxCurrency-n)return false;m.currencies.parca+=n;return true;}
function firstEquipmentCrateReady(m){
 return (m?.currencies?.kristal??0)>=C.summon.equipment.one&&
  !Object.values(m?.archive?.equipment||{}).some(item=>item.level>0);
}
function summon(m,type,count,rng=Math.random){return drawArchive(m,type,count,rng,false);}
function openPassCrate(m,rng=Math.random){
 if(m.passStock.crate<1)return fail('Pass sandığı yok.');
 const r=drawArchive(m,'equipment',1,rng,true);
 if(r.ok){m.passStock.crate--;r.message='Pass sandığı açıldı';}
 return r;
}
function drawArchive(m,type,count,rng,isPass){
const items=catalog(type);if(!items||![1,10].includes(count)||typeof rng!=='function')return fail('Geçersiz çağrı');const cost=isPass?0:C.summon[type][count===1?'one':'ten'];if(m.currencies.kristal<cost)return fail('Yetersiz kristal');
const draws=[];let since=m.archive.summonStats.sinceTier4;
for(let i=0;i<count;i++){const roll=rng(),pick=rng();if(!Number.isFinite(roll)||roll<0||roll>=1||!Number.isFinite(pick)||pick<0||pick>=1)return fail('Geçersiz rastgele kaynak');let sum=0,rarity=0;for(const r of C.rarities){sum+=r.probability;if(roll*100<sum){rarity=r.id;break;}}if(C.summon.pityEnabled&&since>=C.summon.pityAfter-1)rarity=Math.max(rarity,C.summon.pityTier);let pool=items.filter(x=>x.rarity===rarity);while(!pool.length&&rarity>0)pool=items.filter(x=>x.rarity===--rarity);const item=pool[Math.floor(pick*pool.length)];draws.push(item.id);since=item.rarity>=C.summon.pityTier?0:since+1;}
const dst=bucket(m,type),counts={},nextStock={};
for(const id of draws)counts[id]=(counts[id]||0)+1;
for(const id of Object.keys(counts)){
 if(type==='equipment'){
  nextStock[id]=S.receive(equipmentStock(dst[id]),counts[id],EQUIPMENT_STOCK_CAP);
  if(!nextStock[id])return fail('Arşiv dolu');
 }else if(dst[id].copies+counts[id]>C.limits.maxCounter)return fail('Arşiv dolu');
}
if(m.progress.summons>C.limits.maxCounter-count||m.archive.summonStats.total>C.limits.maxCounter-count)return fail('Çağrı sınırı');
m.currencies.kristal-=cost;
if(type==='equipment'){
 for(const id of Object.keys(counts))dst[id]=stockEntry({seen:false},nextStock[id]);
}else for(const id of draws){const entry=dst[id];if(!entry.level)entry.level=1;else entry.copies++;entry.seen=false;}m.progress.summons+=count;m.archive.summonStats.total+=count;m.archive.summonStats.sinceTier4=since;return {ok:true,message:'Sinyal alındı',items:draws,cost};
}
function fuseEquipment(m,id,level,expected){
 const item=C.equipment.find(x=>x.id===id),entry=m.archive.equipment[id];
 if(!item||!entry||m.progress.fusions>=C.limits.maxCounter)return fail('Geçersiz ekipman işlemi');
 const result=S.fuseOnce(equipmentStock(entry),item.rarity,level,expected,EQUIPMENT_STOCK_CAP);
 if(!result)return fail('Kopyaları yeniden kontrol et');
 m.archive.equipment[id]=stockEntry(entry,result.stock);
 // Equipped identity stays in the same slot; all combat reads use its real
 // highest owned level. Fusing a lower stack never downgrades the equipped item.
 m.progress.fusions++;
 return {ok:true,message:'Eşya birleştirildi',id,upgrades:1,changed:1,spent:result.spent,level:result.level,newLevel:result.newLevel};
}
function fuse(m,type,id=null){if(type==='equipment')return fail('Ekipman için seviye ve onay gerekir');const items=catalog(type);if(!items||id!==null&&!items.some(x=>x.id===id))return fail('Geçersiz arşiv öğesi');const dst=bucket(m,type);let upgrades=0,changed=0;for(const item of items){if(id!==null&&item.id!==id)continue;const e=dst[item.id];if(!e.level)continue;const steps=Math.min(Math.floor(e.copies/item.fuseCopies),C.fusion.maxLevel-e.level);if(steps>0){e.copies-=steps*item.fuseCopies;e.level+=steps;upgrades+=steps;changed++;}}if(!upgrades)return fail('Yeterli kopya yok veya son seviye');m.progress.fusions+=upgrades;return {ok:true,message:changed+' eşya yükseldi',upgrades,changed};}
function equip(m,type,id,slot=0,sectors=0){const items=catalog(type);if(!items||id!==null&&!items.some(x=>x.id===id))return fail('Geçersiz arşiv öğesi');if(id!==null&&bucket(m,type)[id].level<1)return fail('Öğe kilitli');if(type==='equipment')m.archive.equippedWeapon=id;else{if(!Number.isInteger(slot)||slot<0||slot>=6||integer(sectors)<C.skillUnlockSectors[slot])return fail('Yuva kilitli');if(id!==null&&m.archive.skillSlots.includes(id)&&m.archive.skillSlots[slot]!==id)return fail('Protokol zaten takılı');m.archive.skillSlots[slot]=id;m.offline.cleared=Math.max(m.offline.cleared,integer(sectors));}return ok('Donanım güncellendi');}
// The two first-sector duel rewards are permanent per save owner, not per run.
// The comparison and combat use one calculation. A hypothetical item never
// changes ownership, active gear, wallet, or the player's save.
function weaponAttachment(m,id=m.archive?.equippedWeapon,previewLevel=0){
 const item=C.equipment.find(row=>row.id===id), level=m.archive?.equipment?.[id]?.level||previewLevel;
 const mod=item?.attachment;
 if(!mod||!level)return null;
 return {stat:mod.stat,amount:Math.min(mod.cap,mod.base+(level-1)*mod.perLevel)};
}
function equippedItemDamage(item,level){
 return level*(item.equippedPerLevel??item.bonus*item.equippedMultiplier);
}
function arsenalDamage(m,equippedId=m.archive?.equippedWeapon){
 const archive=m.archive||{}, owned=archive.equipment||{};
 let collection=0,equipped=0;
 for(const item of C.equipment){
  const level=owned[item.id]?.level||0;
  collection+=level*item.bonus;
  if(item.id===equippedId)equipped=equippedItemDamage(item,level);
 }
 const credit=(m.creditLevel||0)*C.creditUpgrade.damagePerLevel;
 return {collection,equipped,credit,total:collection+equipped+credit};
}
function claimFirstDuelSignal(m,wave,bossWon){
 if(!bossWon||(wave!==5&&wave!==10))return 0;
 const bit=wave===5?1:2, amount=C.firstDuelSignal[wave];
 if((m.salvage.firstDuels&bit)!==0 || m.currencies.kristal>C.limits.maxCurrency-amount)return 0;
 m.salvage.firstDuels|=bit;
 m.currencies.kristal+=amount;
 return amount;
}
// A real checkpoint reward: one player-selected unlock with no roll, ads or debit.
function starterOptions(m,cleared=0){
 if(m.salvage.starterProtocol||(!(m.salvage.firstDuels&1)&&integer(cleared)<1))return [];
 return C.starterProtocols.filter(id=>!m.archive.skills[id]?.level);
}
function claimStarterProtocol(m,id,cleared=0){
 if(!starterOptions(m,cleared).includes(id))return fail('Başlangıç protokolü alınamıyor.');
 m.archive.skills[id]={level:1,copies:0,seen:true};
 m.salvage.starterProtocol=id;
 return {ok:true,itemId:id,message:'Başlangıç protokolü açıldı.'};
}
function claimDaily(m,now=Date.now()){const day=localDay(now),s=m.streak;if(day<=s.lastClaimDay)return fail('Bugünün ikmali alındı');const index=s.lastClaimDay<0||day-s.lastClaimDay>=C.daily.resetGapDays?0:s.day%7;if(m.currencies.kristal>C.limits.maxCurrency-C.daily.kristal||!addParts(m,C.daily.rewards[index]))return fail('Para sınırı');m.currencies.kristal+=C.daily.kristal;m.currencies.kredi=(BigInt(m.currencies.kredi)+BigInt(C.daily.kredi)).toString();s.totalDays=s.lastClaimDay<0||day-s.lastClaimDay>=C.daily.resetGapDays?1:(s.totalDays||s.day||0)+1;s.day=index+1;s.lastClaimDay=day;m.progress.logins++;return {ok:true,message:'Günlük ikmal alındı',day:index+1,reward:C.daily.rewards[index]};}
function accrueOffline(m,now=Date.now(),cleared=m.offline.cleared){
 now=timestamp(now);const o=m.offline;
 o.cleared=Math.max(o.cleared,integer(cleared));
 if(now<=o.activeAt)return {ok:true,message:now<o.activeAt?'Saat geriye alındı; ek ikmal yok.':'Tamam',hours:0};
 const cfg=C.offline,rate=Math.min(cfg.maxCleared,o.cleared);
 // Track only time actually spent away. Advancing activeAt independently keeps
 // repeated resume events or clock rollback from counting the same interval twice.
 const elapsed=Math.min(cfg.maxHours*cfg.hourMs,now-o.activeAt);
 const eligible=rate>0?elapsed+integer(o.carryMs,0,cfg.hourMs-1):0;
 const hours=Math.floor(eligible/cfg.hourMs);
 o.carryMs=eligible%cfg.hourMs;
 o.pending=Math.min(cfg.maxPending,o.pending+hours*rate);
 o.activeAt=now;
 return {ok:true,message:'Çevrimdışı ikmal hesaplandı',hours,pending:o.pending};
}
function claimOffline(m){const reward=m.offline.pending;if(!reward)return fail('İkmal boş');if(!addParts(m,reward))return fail('Para sınırı');m.offline.pending=0;m.offline.lastClaimId='offline:'+m.offline.activeAt;return {ok:true,message:'Çevrimdışı ikmal alındı',reward};}
function touchReturn(m,now=Date.now()){now=timestamp(now);const r=m.returnEvent;if(now<=r.lastSeenAt)return ok();if(now-r.lastSeenAt>=C.returnEvent.absenceDays*C.dayMs&&(!r.lastTriggerAt||now-r.lastTriggerAt>=C.returnEvent.retriggerDays*C.dayMs)){r.startedAt=now;r.endsAt=now+C.returnEvent.durationDays*C.dayMs;r.lastTriggerAt=now;r.claimed=false;r.tasks={};for(const k of Object.keys(m.progress))r.baseline[k]=m.progress[k];}r.lastSeenAt=now;return ok();}
function claimReturn(m,now=Date.now(),day=1,task='login'){now=timestamp(now);const r=m.returnEvent,spec=C.returnEvent.tasks.find(t=>t.id===task),key=day+':'+task;if(!r.startedAt||now<r.startedAt||now>=r.endsAt||!Number.isInteger(day)||day<1||day>C.returnEvent.taskDays||!spec||localDay(now)-localDay(r.startedAt)<day-1||r.tasks[key])return fail('Dönüş ikmali hazır değil');const count=task==='login'?Math.max(0,m.progress.logins-r.baseline.logins):Math.max(0,m.progress[task]-r.baseline[task]);if(count<spec.target*day)return fail('Görev tamamlanmadı');if(!addParts(m,spec.reward))return fail('Para sınırı');r.tasks[key]=true;return ok('Dönüş görevi alındı');}
function claimSeason(m,now=Date.now()){
 const current=seasonPeriod(now);
 if(current<m.season.period||current===m.season.period&&m.season.closed&&seasonCalendar(now).phase!=='between')return fail('Saat geriye alındı');
 if(rollSeason(m,now))return ok('Yeni sezon başladı');
 const result=seasonSummary(m,now),s=m.season;
 const {parts,crystals,crate,boost}=result.rewards;
 if(!result.ready&&!result.skins.length){
  if(settlePassCarry(m))return ok('Önceki sezon ödülleri alındı');
  return fail('Sezon ödülü hazır değil');
 }
 if(m.currencies.kristal>C.limits.maxCurrency-crystals||
    m.passStock.crate>C.limits.maxCounter-crate||m.passStock.boost>C.limits.maxCounter-boost||
    !addParts(m,parts))return fail('Ödül sınırı');
 m.currencies.kristal+=crystals;m.passStock.crate+=crate;m.passStock.boost+=boost;
 s.legacyFreeCarry=0;s.legacyPremiumCarry=0;s.claimed=Math.max(s.claimed,result.level);
 if(s.premiumUnlocked)s.premiumClaimed=Math.max(s.premiumClaimed,result.level);
 m.passSkins=allPassCosmetics.map(c=>c.id).filter(id=>m.passSkins.includes(id)||result.skins.includes(id));
 settlePassCarry(m);
 return {ok:true,message:'Sezon ödülleri alındı',parts,rewards:result.rewards,skins:result.skins};
}
// Called inside the existing completed-wave transaction. A full wallet leaves
// rewards claimable without discarding XP or the wave payout.
function earnSeasonWave(m,now=Date.now()){
 if(!addSeasonXp(m,C.waveRewards.xp,now))return null;
 // The reward collector performs its bounds checks before changing any award.
 const result=claimSeason(m,now);
 return result.ok&&result.rewards?{rewards:result.rewards,skins:result.skins}:null;
}
// Welcome surfaces derive from saved state, not additional reward claims.
function welcomeSignals(m, now=Date.now()) {
 const notices=[],day=localDay(now),streak=m?.streak;
 if(streak?.lastClaimDay===day&&streak.day>0)notices.push({kind:'daily',id:'welcome:daily:'+day,amount:C.daily.rewards[streak.day-1]});
 const supply=m?.offline;
 if(supply?.pending>0)notices.push({kind:'offline',id:'welcome:offline:'+String(supply.lastClaimId||'initial').slice(0,48),amount:supply.pending});
 const returning=m?.returnEvent;
 if(returning?.startedAt>0&&now<returning.endsAt)
  notices.push({kind:'return',id:'welcome:return:'+returning.startedAt,validTo:returning.endsAt});
 return notices;
}
// Presentation queue never mutates rewards or gameplay pause state.
function noticeEligible(notice,now=Date.now(),build=2){
 if(!validId(notice?.id)||!Number.isFinite(now))return false;
 const date=value=>typeof value==='number'?value:Date.parse(value);
 if(notice.validFrom!=null&&(!Number.isFinite(date(notice.validFrom))||now<date(notice.validFrom)))return false;
 if(notice.validTo!=null&&(!Number.isFinite(date(notice.validTo))||now>=date(notice.validTo)))return false;
 if(notice.minBuild!=null){const minimum=Number(notice.minBuild);if(!Number.isFinite(minimum)||minimum<0||minimum>build)return false;}
 return true;
}
function createNoticeQueue(seen = {},build=2) {
 const pending=[],known=new Set(Object.keys(object(seen))),archive=[];
 let active=null,until=0,nextAt=0;
 return Object.freeze({
  enqueue(notice,now=Date.now()){if(!noticeEligible(notice,now,build)||known.has(notice.id))return false;known.add(notice.id);pending.push(notice);archive.push(notice);return true;},
  tick(now,busy=false,current=()=>true){
   if(active&&(busy||now>=until||!noticeEligible(active,now,build)||!current(active))){active=null;nextAt=now+2000;}
   if(!active&&!busy&&now>=nextAt){while(pending.length&&(!noticeEligible(pending[0],now,build)||!current(pending[0])))pending.shift();if(pending.length){active=pending.shift();until=now+6000;}}
   return active;
  },
  dismiss(now){active=null;nextAt=now+2000;},
  entries:()=>archive.slice(),
  get pending(){return pending.length;}
 });
}
return Object.freeze({seasonRewardCount,earnSeasonWave,sanitizeFx,noticeEligible,createNoticeQueue,welcomeSignals,sanitizeMeta,migrateLegacy,transaction,summon,firstEquipmentCrateReady,fuse,fuseEquipment,equipmentFuseQuotes,equip,arsenalDamage,equippedItemDamage,weaponAttachment,localDay,claimFirstDuelSignal,starterOptions,claimStarterProtocol,claimDaily,accrueOffline,claimOffline,touchReturn,claimReturn,seasonCalendar,seasonPeriod,needsSeasonSync,rollSeason,addSeasonXp,settlePassCarry,seasonRewardAt,seasonCosmetics,seasonSummary,claimSeason,openPassCrate,activatePassGold,passGoldMultiplier});
});
