/* Opt-in draft route. Local, unranked account progression only. No Firebase, ads or purchase path. */
(function(){
 'use strict';
 if(new URLSearchParams(location.search).get('relay-preview')!=='1')return;
 let live=null;
 const account=()=>typeof currentUser!=='undefined'&&currentUser?.uid&&currentUser.isCloud===false?currentUser:null;
 const locale=()=>document.documentElement.lang.toLowerCase().split('-')[0];
 const stillOpen=entry=>live===entry&&entry.dialog.open&&account()===entry.owner&&account()?.uid===entry.uid&&
  document.body.dataset.gameMode!=='story'&&!window.GameModeRuntime?.isStoryActive()&&!(typeof isDuplicateTab!=='undefined'&&isDuplicateTab);
 function unavailable(){return {ok:false,notice:'Ödül yazılmadı. Yerel oturum veya kayıt değişmiş olabilir.'};}
 function open(onClose){
  if(live||locale()!=='tr')return false;
  const owner=account();
  if(!owner)return false;
  const dlg=document.createElement('dialog'), frame=document.createElement('iframe');
  dlg.setAttribute('aria-label','Kör Röle · Geliştirme önizlemesi');
  dlg.style.cssText='width:100vw;height:100dvh;max-width:none;max-height:none;padding:0;border:0;overflow:hidden;background:#2a241a';
  frame.title='Kör Röle · Savaş';frame.style.cssText='width:100%;height:100%;border:0;display:block';
  const entry={owner,uid:owner.uid,dialog:dlg,frame};live=entry;
  dlg.addEventListener('close',()=>{if(live===entry)live=null;dlg.remove();onClose?.();},{once:true});
  dlg.addEventListener('cancel',event=>{event.preventDefault();back();});
  frame.src='relay-pilot.html';
  dlg.append(frame);document.body.append(dlg);dlg.showModal();
  return true;
 }
 function connect(child){
  const entry=live;
  if(!entry||entry.frame.contentWindow!==child||!stillOpen(entry))return null;
  function choice(depth){
   if(!stillOpen(entry)||!window.RelayPilotCore?.spec(depth))return null;
   const doc=window.EndlessOperations?.read()?.meta;
   return doc?window.DungeonProgress?.quote(doc,depth)??null:null;
  }
  return Object.freeze({
   choice,
   close(){if(live===entry)entry.dialog.close();},
   loadout(){
    if(!stillOpen(entry))return null;
    const meta=window.EndlessOperations?.read()?.meta;
    if(!meta)return null;
    const item=window.MetaConfig?.equipment.find(r=>r.id===meta.archive?.equippedWeapon), lvl=item?meta.archive?.equipment?.[item.id]?.level:0;
    const weapon=lvl>0?Math.min(2,Math.max(1,Math.ceil(window.MetaModel.equippedItemDamage(item,lvl)*5))):0;
    const relic=window.RelicCatalog?.quote(meta,meta.permanentRelics?.active);
    return Object.freeze({
     weapon,weaponLabel:weapon?item.name:'',weaponIcon:weapon?(window.StationArt?.spriteUrl(item.id)||'assets/station/foundry/copper-trident.webp'):'',
     aura:relic?.active&&relic.level?relic.effect:null,
     relic:relic?.active&&relic.level?Math.ceil(relic.level/2):0,
     relicLabel:relic?.active&&relic.level?relic.label:''
    });
   },
   begin(readTerminal,depth){
    if(!stillOpen(entry)||typeof readTerminal!=='function')return null;
    const spec=window.RelayPilotCore?.spec(depth);
    if(!spec||depth!==1&&!choice(depth)?.unlocked)return null;
    const nonce=Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('');
    const attempt={nonce,readTerminal};entry.attempt=attempt;
    let settled=null;
    return ()=>{
     if(settled)return settled;
     if(!stillOpen(entry)||entry.attempt!==attempt)return unavailable();
     const finish=readTerminal();
     const proof={phase:finish?.phase,stage:'blind-relay',depth,timeMs:finish?.timeMs,
      foesDown:finish?.foesDown,bossDown:finish?.bossDown};
     const ops=window.EndlessOperations,model=window.DungeonProgress,limits=window.MetaConfig?.limits;
     if(!ops||!model?.terminalMatches(proof,spec)||!limits)return unavailable();
     const tx=ops.transactMeta('dungeon:blind-relay:'+depth+':'+nonce,'dungeon-first-clear',draft=>{
      if(!stillOpen(entry))return {ok:false,message:unavailable().notice};
      const result=model.settle(draft,proof,limits.maxCurrency);
      if(!result.ok)return {ok:false,message:result.reason==='wallet-full'?'Parça deposu dolu. Kayıt değişmedi.':unavailable().notice};
      if(result.unchanged)return {ok:false,dungeonRecorded:true};
      return {ok:true,dungeonReward:result.reward};
     });
     if(tx.dungeonRecorded)return settled={ok:true,recorded:true,reward:0};
     if(!tx.ok)return {ok:false,notice:tx.message||unavailable().notice};
     return settled={ok:true,recorded:true,reward:tx.result.dungeonReward};
    };
   }
  });
 }
 function back(){
  if(!live?.dialog.open)return false;
  if(live.frame.contentWindow?.RelayPilotBack?.())return true;
  live.dialog.close();return true;
 }
 window.RelayRewardPreview=Object.freeze({connect,open,back,available:()=>locale()==='tr'&&!!account()});
})();
