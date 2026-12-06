/* Station meta uses the existing account-scoped Operations envelope as its atomic commit point. */
(function () {
'use strict';
const C=window.MetaConfig,M=window.MetaModel;
// Capture pre-account device preferences once; switching accounts must not copy the previous account.
let legacyFx;try{legacyFx=M.sanitizeFx(JSON.parse(localStorage.getItem('lostSignal:fx')));}catch{legacyFx=M.sanitizeFx(null);} 
let ready=false,preparing=false,lastOwner='',cooldowns={},barrier=0,barrierTime=0,relicBattleKey='',relicPrimed=0;
const owner=()=>typeof currentUser!=='undefined'&&currentUser?.uid||'guest';
const allowed=()=>document.getElementById('story-mode-screen')?.getAttribute('aria-hidden')!=='false'&&document.body.dataset.gameMode!=='story'&&!window.GameModeRuntime?.isStoryActive()&&!(typeof isDuplicateTab!=='undefined'&&isDuplicateTab);
const legacy=()=>window.EndlessOperations.read();
const state=()=>legacy().meta;
function change(name,id,fn){
 if(!allowed())return {ok:false,message:'Hikâye sırasında istasyon işlemi yapılamaz.'};
 const r=window.EndlessOperations.transactMeta(id||name+':'+((legacy().revision||0)+1),name,fn);
 if(r.ok)document.dispatchEvent(new Event('meta-state-changed'));
 return r.ok?{...r.result,ok:true,message:r.message}:r;
}
function creditCost(level) {
 const {baseCost,growthNumerator,growthDenominator}=C.creditUpgrade;
 return BigInt(baseCost)*BigInt(growthNumerator)**BigInt(level)/BigInt(growthDenominator)**BigInt(level);
}
function applyFxPreferences(){const saved=state().fx,current=window.Fx?.settings();if(current&&['intensity','reducedMotion','vibration'].some(k=>saved[k]!==current[k]))window.Fx.configure(saved);}
function inEndlessBattle(){
 return allowed()&&document.body.dataset.gameMode==='endless'&&document.getElementById('mode-main-menu')?.classList.contains('menu-hidden');
}
function passGold(){
 return inEndlessBattle()?M.passGoldMultiplier(state()):1;
}
function action(name,args={}){
 const s=state(),now=Date.now(),type=args.type==='skills'?'skill':args.type;
 switch(name){
 case 'fxPreference':{const result=change(name,null,d=>{d.fx=M.sanitizeFx({...d.fx,...args});d.fxInitialized=true;return {ok:true};});if(result.ok)applyFxPreferences();return result;}
 case 'summon':return change(name,null,d=>M.summon(d,type,args.count));
 case 'fuse':return change(name,null,d=>M.fuse(d,type,args.id??null));
 case 'fuseEquipment':{
  const q=args.quote,current=legacy();
  if(!q||q.owner!==owner()||q.revision!==current.revision||
    q.id!==args.id||q.level!==args.level)return {ok:false,message:'Arşiv değişti. Yeniden incele.'};
  return change(name,null,d=>M.fuseEquipment(d,args.id,args.level,q));
 }
 case 'equip':return change(name,null,d=>M.equip(d,type,args.id??null,args.slot??0,legacy().cleared));
 case 'seen':return change(name,null,d=>{const b=type==='equipment'?d.archive.equipment:d.archive.skills;if(!b[args.id])return {ok:false,message:'Sinyal bulunamadı.'};b[args.id].seen=true;return {ok:true};});
 case 'relicUnlock':return change(name,'relic-unlock:'+args.id,d=>{
  d.offline.cleared=Math.max(d.offline.cleared,legacy().cleared||0);
  const result=window.RelicCatalog.unlock(d,args.id);
  return {...result,message:result.ok?'Relik koleksiyona eklendi.':'Önce gereken sektörü tamamla.'};
 });
 case 'relicEquip':return change(name,null,d=>{
  const result=window.RelicCatalog.equip(d,args.id??null);
  if(result.ok){relicPrimed=0;relicBattleKey='';}
  return {...result,message:result.ok?'Relik yuvası güncellendi.':'Relik henüz keşfedilmedi.'};
 });
 case 'relicUpgrade':{
  const q=args.quote,current=legacy();
  if(!q||q.owner!==owner()||q.revision!==current.revision||q.id!==args.id)return {ok:false,message:'Koleksiyon değişti. Yeniden incele.'};
  return change(name,null,d=>{
   const result=window.RelicCatalog.upgrade(d,args.id,q);
   return {...result,message:result.ok?'Relik güçlendi.':'Seviyeyi ve parça bakiyesini kontrol et.'};
  });
 }
 case 'starterProtocol':return change(name,'starter-protocol',d=>M.claimStarterProtocol(d,args.id,legacy().cleared));
 case 'daily':return change(name,'daily:'+M.localDay(now),d=>M.claimDaily(d,now));
 case 'offline':return change(name,'offline:'+s.offline.activeAt,d=>{const r=M.claimOffline(d);if(r.ok)d.offline.lastClaimId='offline:'+s.offline.activeAt;return r;});
 case 'seasonSync':{
  if(!M.needsSeasonSync(s,now)&&!M.seasonSummary(s,now).carryReady)return {ok:true,unchanged:true};
  return change(name,null,d=>{M.rollSeason(d,now);M.settlePassCarry(d);return {ok:true};});
 }
 case 'seasonClaim':{
  const period=M.seasonPeriod(now);
  if((args.period!==undefined&&args.period!==period)||s.season.period!==period){
   action('seasonSync');
   return {ok:false,message:'Sezon değişti. Yeni sezonu kontrol et.'};
  }
  const summary=M.seasonSummary(s,now);
  if(summary.carryReady&&!summary.ready&&!summary.skins.length)return action('seasonSync');
  const style=s.passSkins?.length||0;
  return change(name,'season-v4:'+period+':'+Math.floor(s.season.xp/C.season.xpPerTier)+':'+s.season.premiumUnlocked+':'+style,d=>M.claimSeason(d,now));
 }
 case 'seasonCrate':return change(name,null,d=>M.openPassCrate(d));
 case 'seasonGold':if(!inEndlessBattle())return {ok:false,message:'Takviyeyi başlatmak için Sonsuz Mod’a gir.'};
  return change(name,null,d=>M.activatePassGold(d,now));
 case 'returnClaim':return change(name,'return:'+s.returnEvent.startedAt+':'+args.day+':'+args.task,d=>M.claimReturn(d,now,args.day,args.task));
 case 'noticeSeen':return change(name,null,d=>{if(typeof args.id!=='string'||args.id.length>80||['__proto__','constructor','prototype'].includes(args.id))return {ok:false};d.seenNotices[args.id]=true;const keys=Object.keys(d.seenNotices);if(keys.length>128)delete d.seenNotices[keys[0]];return {ok:true};});
 case 'noticeDismiss':return change(name,'notice:'+M.localDay(now),d=>{d.notice.dismissedDay=M.localDay(now);return {ok:true};});
 case 'creditUpgrade':return change(name,null,d=>{
  if(d.creditLevel>=C.creditUpgrade.maxLevel)return {ok:false,message:'Son seviyeye ulaştın.'};
  const cost=creditCost(d.creditLevel);
  if(BigInt(d.currencies.kredi)<cost)return {ok:false,message:'Yeterli Kredi yok.'};
  d.currencies.kredi=(BigInt(d.currencies.kredi)-cost).toString();
  d.creditLevel++;
  return {ok:true,message:'Kalıcı hasar yükseltildi.'};
 });
 case 'autoSkills':return change(name,null,d=>{d.autoSkills=!d.autoSkills;return {ok:true,message:d.autoSkills?'Protokoller otomatik.':'Protokoller elle.'};});
 default:return {ok:false,message:'Bu işlem kullanılamıyor.'};
 }
}
function equipmentFuseQuotes(id){
 const current=legacy(),uid=owner();
 return M.equipmentFuseQuotes(current.meta,id).map(q=>({...q,id,owner:uid,revision:current.revision}));
}
function prepare(){
 if(!allowed()||preparing||(ready&&owner()===lastOwner))return;
 preparing=true;lastOwner=owner();cooldowns={};barrier=0;barrierTime=0;relicBattleKey='';relicPrimed=0;
 const r=change('session',null,d=>{if(!d.fxInitialized){d.fx={...legacyFx};d.fxInitialized=true;}M.rollSeason(d,Date.now());M.settlePassCarry(d);M.touchReturn(d);M.accrueOffline(d,Date.now(),legacy().cleared);return {ok:true};});
 if(r.ok){
  applyFxPreferences();
  // Rewards still auto-credit as before. Report welcome items on the radio,
  // not via dialogs which steal the first click and stop the fight.
  action('daily');
 }else window.MetaUI?.notify(r.message);
 ready=true;preparing=false;document.dispatchEvent(new Event('meta-runtime-ready'));
}
function route(view){
 prepare();
 const leave=fn=>window.MetaUI?.closeForRoute?window.MetaUI.closeForRoute(fn):fn();
 if(['boss','gear','tasks'].includes(view))leave(()=>window.EndlessOperations.open(view));
 else if(view==='companions')leave(()=>{
  if(document.body.classList.contains('command-workshop-open'))window.MetaCommand?.openUpgrades();
  switchTab('companions');
  if(!isDrawerOpen)toggleUpgradeDrawer();
  const content=document.getElementById('tab-content-area');if(content)content.scrollTop=0;
  document.getElementById('tab-btn-companions')?.focus({preventScroll:true});
 });
 else if(['upgrade','station'].includes(view))leave(()=>window.MetaCommand?.openUpgrades());
 else if(view==='battle')leave(()=>{if(!document.getElementById('mode-main-menu')?.classList.contains('menu-hidden'))enterGameMode('endless');});
 else if(view==='main')leave(()=>returnToMainMenu());
 else window.MetaUI?.open(view);
}
function startEvent(day) {
 const result = window.EndlessOperations.raidMove(day, 'start');
 window.MetaUI?.open('event');
 if (!result.ok) window.MetaUI?.notify(result.message);
}
function wave(waveNumber,bossWon=false){
 if(!allowed())return;prepare();
 return change('wave',null,d=>{
  d.progress.waves++;if(bossWon===true)d.progress.bosses++;
  d.currencies.kristal+=C.waveRewards.kristal;d.currencies.kredi=(BigInt(d.currencies.kredi)+BigInt(C.waveRewards.kredi)).toString();
  const salvage=M.claimFirstDuelSignal(d,waveNumber,bossWon);
  M.addSeasonXp(d,C.waveRewards.xp,Date.now());d.offline.cleared=legacy().cleared;
  d.offline.activeAt=Math.max(d.offline.activeAt,Date.now());d.returnEvent.lastSeenAt=Math.max(d.returnEvent.lastSeenAt,Date.now());return {ok:true,salvage};
 });
}
function relicQuote(id){
 const current=legacy(),m=current.meta;
 const q=window.RelicCatalog.quote({...m,offline:{cleared:Math.max(m.offline.cleared,current.cleared||0)}},id);
 return q?{...q,owner:owner(),revision:current.revision}:null;
}
function relicBonus(effect){
 return ready&&inEndlessBattle()?window.RelicCatalog.bonus(state(),effect):0;
}
function relicEcho(foes,source,base){
 const amount=relicBonus('echoBounce');
 if(!amount||source?.type==='boss'||!Number.isFinite(base)||base<=0)return null;
 const key=owner()+':'+game.wave;
 if(relicBattleKey!==key){relicBattleKey=key;relicPrimed=0;}
 relicPrimed=Math.min(4,relicPrimed+1);
 if(relicPrimed<4)return null;
 const target=window.RelicCatalog.echoTarget(foes,source);
 if(!target)return null;
 relicPrimed=0;
 return {target,damage:Math.max(1,Math.round(base*amount))};
}
function bonus(stat){
 if(!allowed()||!ready)return 0;
 if(stat==='damage')return M.arsenalDamage(state()).total;
 if(!['hp','range','speed'].includes(stat))return 0;
 const attachment=M.weaponAttachment(state());
 return attachment?.stat===stat?attachment.amount:0;
}
function compareWeapon(id) {
 if(!allowed()||!ready||typeof getTowerDamage!=='function')return null;
 const m=state(), target=C.equipment.find(item=>item.id===id);
 if(id!==null&&(!target||!m.archive.equipment[id]?.level))return null;
 const active=m.archive.equippedWeapon,current=M.arsenalDamage(m),newGear=M.arsenalDamage(m,id);
 // The collection bonus stays owned either way; only the equipped contribution changes.
 const diff=newGear.equipped-current.equipped;
 const currentAttachment=M.weaponAttachment(m,active),nextAttachment=M.weaponAttachment(m,id);
 const attachmentStats=[];
 for(const stat of new Set([currentAttachment?.stat,nextAttachment?.stat])){
  if(!stat)continue;
  const getter=stat==='range'?getTowerRange:stat==='speed'?getTowerFireRate:getTowerMaxHp;
  const currentAmount=currentAttachment?.stat===stat?currentAttachment.amount:0;
  const nextAmount=nextAttachment?.stat===stat?nextAttachment.amount:0;
  attachmentStats.push({stat,before:getter(),after:getter(undefined,nextAmount-currentAmount)});
 }
 return {id,active,activeName:C.equipment.find(item=>item.id===active)?.name||'',
  name:target?.name||'',currentDamage:getTowerDamage(),nextDamage:getTowerDamage(undefined,diff),
  currentBonus:current.equipped,nextBonus:newGear.equipped,delta:diff,
  currentAttachment,nextAttachment,attachmentStats};
}
function useSkill(slot,automatic=false){
 if(!allowed()||typeof isPaused==='undefined'||isPaused||isDefeated)return {ok:false,message:'Protokol için aktif savaş gerekli.'};
 const s=state(),key=s.archive.skillSlots[slot],item=C.skills.find(x=>x.id===key);
 if(!item)return {ok:false,message:'Arşiv’den bu yuvaya protokol tak.'};
 if((cooldowns[key]||0)>0)return {ok:false,message:'Protokol yeniden doluyor.'};
 if(automatic&&['ark','slow','emp'].includes(key)&&!enemies.length)return {ok:false};
 cooldowns[key]=item.cooldown;const level=s.archive.skills[key].level;
 if(key==='ark')for(const e of [...enemies].slice(0,3))dealDamageToEnemy(e,getTowerDamage()*item.power*level,false,'#6aefe8');
 if(key==='slow'||key==='emp')for(const e of enemies){e.slowFactor=Math.min(e.slowFactor,key==='emp'?0:item.power);e.slowTimer=Math.max(e.slowTimer,item.duration);if(key==='emp')e.metaSilenced=item.duration;}
 if(key==='shield'){barrier=tower.maxHp*item.power;barrierTime=item.duration;}
 if(key==='overload')tower.overdriveTimer=Math.max(tower.overdriveTimer,item.duration);
 if(key==='signal'){game.gold+=Math.ceil(getTowerDamage()*item.power*level);window._syncShadow?.();}
 return {ok:true,message:item.name};
}
function tick(dt){
 if(!ready||!allowed())return;
 for(const key of Object.keys(cooldowns))cooldowns[key]=Math.max(0,cooldowns[key]-dt);
 for(const e of enemies)if(e.metaSilenced)e.metaSilenced=Math.max(0,e.metaSilenced-dt);
 barrierTime=Math.max(0,barrierTime-dt);if(!barrierTime)barrier=0;
 if(state().autoSkills)state().archive.skillSlots.forEach((_,slot)=>useSkill(slot,true));
}
function absorb(amount){if(!allowed())return amount;const used=Math.min(barrier,amount);barrier-=used;return amount-used;}
let hiddenCheckpointOwner=null;
function seen(){
 if(!ready||!allowed())return;
 const leavingOwner=owner();
 // A browser can discard the page hours after visibilitychange marked departure.
 // Bind the checkpoint to this in-memory owner and never erase that absence on pagehide.
 if(hiddenCheckpointOwner===leavingOwner)return;
 const result=change('last-seen',null,d=>{d.offline.activeAt=Math.max(d.offline.activeAt,Date.now());d.returnEvent.lastSeenAt=Math.max(d.returnEvent.lastSeenAt,Date.now());return {ok:true};});
 if(result.ok)hiddenCheckpointOwner=leavingOwner;
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)hiddenCheckpointOwner=null;
 if(!ready||!allowed())return;
 if(document.hidden)seen();else {change('resume',null,d=>{M.rollSeason(d,Date.now());M.settlePassCarry(d);M.touchReturn(d);M.accrueOffline(d,Date.now(),legacy().cleared);return {ok:true};});action('daily');window.MetaUI?.refresh();}
});
window.addEventListener('pagehide',seen);
window.MetaRuntime=Object.freeze({getState:()=>JSON.parse(JSON.stringify(state())),getLegacy:()=>JSON.parse(JSON.stringify(legacy())),passGold, inEndlessBattle,relicBonus,relicQuote,relicEcho,prepare,action,ownedPassSkins:()=>[...(state().passSkins||[])],ownsPassCosmetic:id=>state().passSkins?.includes(id)===true,creditCost,route,equipmentFuseQuotes,eventBriefing:()=>window.EndlessOperations.eventBriefing(),startEvent,wave,bonus,compareWeapon,useSkill,tick,absorb,cooldown:slot=>cooldowns[state().archive.skillSlots[slot]]||0,pending:()=>[]});
window.addEventListener('load',prepare);
})();
