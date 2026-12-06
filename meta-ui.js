/* Native, keyboard-accessible landscape meta interface. Gameplay lives in MetaRuntime. */
(function(){'use strict';
let dialog,overlay,body,footer,nav,wallet,title,toast,view='menu',type='equipment',selected=null,slot=0,returnDay=1,oldOverflow='',toastTimer,seasonPreviewTimer,suppressPop=0,historySerial=0;
let lastActionRect, celebratedDailyDay,lastCampClaim=0;
let archiveFilter='all', archiveTier='all', archiveInspect=false, archiveListTop=null;
const narrowArchive=()=>matchMedia('(orientation: portrait) and (max-width: 540px)').matches;
function resetArchivePane(){archiveInspect=false;archiveListTop=null;}
function focusArchiveDetail(){body.querySelector('.meta-archive-intro h3')?.focus({preventScroll:true});}
function backToArchive(){
 archiveInspect=false;refresh();if (archiveListTop!==null) body.scrollTop=archiveListTop;
 const card=selected&&body.querySelector('[data-item-id="'+selected+'"]');
 if (archiveListTop===null) card?.scrollIntoView({block:'nearest'});
 (card||body.querySelector('[data-archive-filter][aria-pressed=true]'))?.focus({preventScroll:true});
}
const colors=['#9aa7ad','#4fbf8a','#4a9be8','#a66bf0','#f0a23a','#5fe6d4','#e5544d','#f5d36b'];
const S=()=>window.MetaStrings||{},C=()=>window.MetaConfig||{},R=()=>window.MetaRuntime;
// Equipment proper names are intentionally kept as recorded in MetaConfig;
// translate the Archive's interface labels, not item IDs or saved values.
const archiveLabelsEn=Object.freeze({
 close:'Close',back:'Back',archive:'Archive',menu:'Station',equipment:'Equipment',skills:'Protocols',
 companion:'Companions',relic:'Relics',trait:'Traits',kredi:'Credits',kristal:'Signal crystals',parca:'Parts',
 probability:'Drop rates',equip:'Equip',equipped:'EQUIPPED',remove:'Unequip',
 fuse:'Fuse',level:'LV',copies:'Copies',locked:'Locked',done:'Continue',radioView:'View'
});
const t=k=>((typeof getGameLanguage==='function'&&getGameLanguage()==='en'&&Object.hasOwn(archiveLabelsEn,k))
 ?archiveLabelsEn[k]:S()[k])||k;
const gearGalleryCopy={
 tr:{title:'Eşyalar',count:(have,total)=>have+' / '+total+' sende',locked:'Sende yok',showAll:'Tüm eşyalara bak',noItems:'İlk sandığından çıkan eşyalar burada birikir.'},
 en:{title:'Equipment',count:(have,total)=>have+' / '+total+' owned',locked:'Not owned yet',showAll:'Browse all items',noItems:'Items from your first crate will appear here.'},
 de:{title:'Ausrüstung',count:(have,total)=>have+' / '+total+' im Besitz',locked:'Noch nicht im Besitz',showAll:'Alle Teile ansehen',noItems:'Teile aus deiner ersten Kiste erscheinen hier.'},
 es:{title:'Equipo',count:(have,total)=>have+' / '+total+' en propiedad',locked:'Todavía no lo tienes',showAll:'Ver todos los objetos',noItems:'Aquí aparecerá el equipo de tu primera caja.'}
};
const gearGallery=()=>gearGalleryCopy[typeof getGameLanguage==='function'?getGameLanguage():'tr']||gearGalleryCopy.en;
// Catalogue labels are grounded in the same tier IDs as the draw table.
const tierCopy={
 tr:{label:'Nadirlik',odds:'Sandıkta bu sınıfın toplam şansı'},
 en:{label:'Rarity',odds:'Total crate chance for this tier',names:['Static','Carrier','Stable','Resonance','Core','Nova','Anomaly','Lost Signal']},
 de:{label:'Seltenheit',odds:'Gesamtchance für diese Stufe',names:['Rauschen','Träger','Stabil','Resonanz','Kern','Nova','Anomalie','Verlorenes Signal']},
 es:{label:'Rareza',odds:'Probabilidad total de esta categoría',names:['Estática','Portadora','Estable','Resonancia','Núcleo','Nova','Anomalía','Señal perdida']}
};
const tierInk=['#c6c1b5','#b7c7a4','#a9c2cd','#c4b0ca','#ddbf91','#99c4b4','#dfa99f','#ead39d'];
function tierInfo(id){
 const locale=typeof getGameLanguage==='function'?getGameLanguage():'tr',words=tierCopy[locale]||tierCopy.en;
 const tier=C().rarities?.[id],name=words.names?.[id]||tier?.name||'';
 return {label:words.label,odds:words.odds,name,ink:tierInk[id]||tierInk[0],
  rank:(id+1)+'/'+(C().rarities?.length||8),
  rate:Number.isFinite(tier?.probability)?new Intl.NumberFormat(locale,{style:'percent',maximumFractionDigits:1}).format(tier.probability/100):''};
}
function tierTag(id){
 const tier=tierInfo(id),tag=el('span',null,'meta-tier-tag');
 tag.style.setProperty('--tier-ink',tier.ink);
 tag.setAttribute('aria-label',tier.label+': '+tier.name+' · '+tier.rank);
 tag.append(el('span',tier.rank,'meta-tier-rank'),el('span',tier.name));
 return tag;
}
const n=v=>typeof formatNumber==='function'?formatNumber(v??0):String(v??0);
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined&&text!==null)e.textContent=text;if(cls)e.className=cls;return e;}
function button(text,fn,cls){const b=el('button',text,cls);b.type='button';b.onclick=e=>{lastActionRect=b.getBoundingClientRect();fn(e);};return b;}
function state(){return R()?.getState?.()||{};}function legacy(){return R()?.getLegacy?.()||state().legacy||{};}
function notify(message){mount();const e=toast;if(!e)return;(overlay?.open?overlay:dialog?.open?dialog:document.body).append(e);e.textContent=message||t('failed');clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.textContent='',2200);}
function outlineGlyph(item,kind){
 const e=el('span',null,'meta-glyph');e.setAttribute('aria-hidden','true');e.style.setProperty('--rarity',colors[item?.rarity||0]);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 48 48');svg.setAttribute('width','48');svg.setAttribute('height','48');
 const paths=kind==='skills'?['M24 5 9 26h13l-2 17 19-25H26z','M24 5 8 12v14l16 16 16-16V12z','M8 24h32M24 8v32M12 12l24 24M12 36l24-24']:['M20 8h8v23h-8zM16 31h16v9H16zM16 14h16M21 4h6','M12 13h24v22H12zM18 7h12v6M18 35v6h12v-6M18 20h12v8H18z','M8 24 24 8l16 16-16 16zM17 24l7-7 7 7-7 7z'];
 const seed=String(item?.id||'').split('').reduce((sum,c)=>sum+c.charCodeAt(0),0),path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[seed%paths.length]);path.setAttribute('fill','currentColor');path.setAttribute('fill-opacity','.15');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','2');path.setAttribute('stroke-linejoin','round');svg.append(path);e.append(svg);return e;
}
function itemArt(key,color,cls='meta-item-art'){
 const art=el('span',null,cls);art.setAttribute('aria-hidden','true');
 if(window.StationArt)art.innerHTML=window.StationArt.markup(key,{color});
 else art.append(outlineGlyph({id:key,rarity:0},'equipment'));
 return art;
}
function stationSprite(name,cls,fallback){
 const art=el('span',null,cls);art.setAttribute('aria-hidden','true');
 const img=el('img',null,'station-ui-sprite');
 img.alt='';img.width=144;img.height=144;img.decoding='async';
 img.addEventListener('error',()=>art.replaceChildren(fallback()),{once:true});
 img.src='assets/station/workshop-visuals/'+name+'.webp';art.append(img);
 return art;
}
function glyph(item,kind){
 const id=item?.id||'part',color=colors[item?.rarity||0],art=itemArt(id,color,'meta-glyph meta-painted-item');
 art.style.setProperty('--rarity',color);
 if(id.startsWith('weapon_')){
  const img=art.querySelector('img.station-sprite');
  img?.addEventListener('error',()=>{art.innerHTML=window.StationArt.svg(id,{color});},{once:true});
 }
 return art;
}
function motionReduced(){const reduced=window.Fx?.settings().reduced||matchMedia('(prefers-reduced-motion: reduce)').matches;document.documentElement.dataset.metaReduced=String(!!reduced);return reduced;}
function badge(label){const b=el('small',null,'meta-badge');b.title=label;b.setAttribute('aria-label',label);return b;}
function navIcon(key){const e=outlineGlyph({id:key,rarity:5},key==='skills'?'skills':'equipment');e.classList.add('meta-nav-icon');return e;}
function flyRewards(source,count=3){
 if(motionReduced()||!source||!wallet?.isConnected)return;
 const target=wallet.lastElementChild?.getBoundingClientRect();if(!target?.width)return;
 for(let i=0;i<count;i++){
  const dot=el('span','◆','meta-wallet-flight');dot.setAttribute('aria-hidden','true');
  const x=source.left+source.width/2,y=source.top+source.height/2,dx=target.left+target.width/2-x,dy=target.top+target.height/2-y;
  dot.style.left=x+'px';dot.style.top=y+'px';dialog.append(dot);
  const anim=dot.animate([{transform:'translate(-50%,-50%) scale(.7)',opacity:0},{transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:.15},{transform:'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) scale(.25)',opacity:0}],{duration:600,delay:i*40,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
  anim.onfinish=()=>{dot.remove();wallet.classList.remove('meta-wallet-reward');void wallet.offsetWidth;wallet.classList.add('meta-wallet-reward');};
 }
}
function card(parent,name,description){const e=el('article',null,'meta-card');e.append(el('h3',name));if(description)e.append(el('p',description));parent.append(e);return e;}
function progress(parent,value,max,label){const p=el('progress');p.max=max||1;p.value=value||0;p.setAttribute('aria-label',label);parent.append(p);}
function remaining(end){const minutes=Math.max(0,Math.ceil((end-Date.now())/60000));return Math.floor(minutes/1440)+t('days')+' '+Math.floor(minutes%1440/60)+t('hours')+' '+minutes%60+t('minutes');}
function action(name,args={}){if(!R()?.action){notify(t('unavailable'));return {ok:false};}try{
 const cratesForEquipment=name==='seasonCrate'||args.type==='equipment';
 const priorOwned=(name==='summon'||name==='seasonCrate')?Object.entries(state().archive?.[cratesForEquipment?'equipment':'skills']||{}).filter(([,record])=>record.level>0).map(([id,record])=>[id,cratesForEquipment?(record.stock?.[1]||0):(record.copies||0)]):null;
 const result=R().action(name,args);if(result?.then){notify(t('failed'));return {ok:false};}refresh();if(result?.message)notify(result.message);else if(!result?.ok)notify(t('failed'));if(result?.ok&&['fuse','fuseEquipment'].includes(name)){body.classList.add('meta-fusion-success');setTimeout(()=>body.classList.remove('meta-fusion-success'),300);}if(result?.ok&&['seasonClaim','offline','returnClaim'].includes(name)){flyRewards(lastActionRect);wallet.classList.add('meta-wallet-reward');setTimeout(()=>wallet.classList.remove('meta-wallet-reward'),600);}if(result?.ok&&(name==='summon'||name==='seasonCrate'))showResults(result.results||result.items||[],name==='seasonCrate'?'equipment':args.type,priorOwned,result.cost,name==='seasonCrate'?'relay':'archive');return result;}catch(error){console.error('Meta action',error);notify(t('failed'));return {ok:false};}}
function push(layer){history.pushState({...history.state,metaUI:layer,metaSerial:++historySerial},'');}
function unwind(layer){if(history.state?.metaUI===layer){suppressPop++;history.back();}}
function clearStaleMetaHistory(){
 const state=history.state;
 if(!state?.metaUI)return;
 // The browser retains history.state on reload; native dialogs do not survive it.
 const {metaUI,metaSerial,...rest}=state;
 history.replaceState(rest,'');
}
function mount(){if(dialog||!document.body)return;clearStaleMetaHistory();dialog=el('dialog');dialog.id='meta-center';dialog.setAttribute('aria-labelledby','meta-title');const header=el('header',null,'meta-header');title=el('h2',t('title'));title.id='meta-title';wallet=el('div',null,'meta-wallet');const closeBtn=button('×',close,'meta-close');closeBtn.setAttribute('aria-label',t('close'));header.append(title,wallet,closeBtn);nav=el('nav',null,'meta-nav');nav.setAttribute('aria-label',t('menu'));body=el('div',null,'meta-body');footer=el('footer',null,'meta-footer');const layout=el('div',null,'meta-layout'),main=el('div',null,'meta-main');main.append(body,footer);layout.append(nav,main);dialog.append(header,layout);overlay=el('dialog');overlay.id='meta-overlay';overlay.setAttribute('aria-labelledby','meta-overlay-title');toast=el('div');toast.id='meta-toast';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.append(dialog,overlay,toast);dialog.addEventListener('cancel',e=>{e.preventDefault();close();});overlay.addEventListener('cancel',e=>{e.preventDefault();closeOverlay();});overlay.addEventListener('close',()=>{if(!overlay.open)stopCrateReveal?.(false);restoreCampDim();});dialog.addEventListener('close',()=>{document.body.style.overflow=oldOverflow;document.dispatchEvent(new Event('meta-dialog-closed'));});window.addEventListener('popstate',()=>{if(suppressPop){suppressPop--;return;}if(overlay.open){overlay.close();restoreCampDim();}else if(dialog.open)dialog.close();else clearStaleMetaHistory();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});}
function open(next='menu'){mount();if(!dialog)return;if(next==='notice'&&!window.MetaNotices?.length)return;
 if(next==='season')R()?.action('seasonSync');
 if(next==='camp'&&(!dialog.open||view!=='camp')){
  lastCampClaim=0;
  if(document.body.dataset.gameMode==='endless'&&document.getElementById('mode-main-menu')?.classList.contains('menu-hidden')&&typeof saveGame==='function')saveGame(true);
 }
 dialog.classList.toggle('meta-notice-panel',next==='notice');view=next==='gear'?'archive':next==='offline'?'supply':next;if(next==='skills'){view='archive';type='skills';}else if(next==='archive'||next==='gear'){type='equipment';}selected=null;resetArchivePane();if(!dialog.open){oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.showModal();push('main');}refresh();}
function close(){if(overlay?.open){closeOverlay();return;}if(!dialog?.open)return;dialog.close();unwind('main');}
function closeForRoute(callback){
 // Consume both owned history entries before the next screen can push its own.
 const depth=history.state?.metaUI==='overlay'?(dialog?.open?2:1):history.state?.metaUI==='main'?1:0;
 if(overlay?.open){clearTimeout(seasonPreviewTimer);overlay.close();}
 if(dialog?.open)dialog.close();
 if(!depth){callback();return;}
 suppressPop++;window.addEventListener('popstate',callback,{once:true});history.go(-depth);
}
let stopCrateReveal=null;
function closeOverlay(){if(!overlay?.open)return;stopCrateReveal?.(false);clearTimeout(seasonPreviewTimer);overlay.classList.remove('meta-season-preview');overlay.close();restoreCampDim();unwind('overlay');}
function popup(heading,content,buttons){stopCrateReveal?.(false);motionReduced();const already=overlay.open;clearTimeout(seasonPreviewTimer);overlay.classList.remove('meta-season-preview');if(already)overlay.close();overlay.replaceChildren();const h=el('header',null,'meta-header'),name=el('h2',heading);name.id='meta-overlay-title';const x=button('×',closeOverlay,'meta-close');x.setAttribute('aria-label',t('close'));h.append(name,x);const c=el('div',null,'meta-overlay-content');c.append(content);const f=el('footer',null,'meta-overlay-footer');(buttons||[button(t('done'),closeOverlay)]).forEach(b=>f.append(b));overlay.append(h,c,f);overlay.showModal();if(!already)push('overlay');}
function probabilities(){const wrap=el('div');wrap.append(el('p',t('probabilityNote')));const table=el('table'),catalog=C()[type]||[],rates=new Map();for(const r of C().rarities||[]){let rarity=r.id;if(type==='skills')while(rarity>0&&!catalog.some(i=>i.rarity===rarity))rarity--;rates.set(rarity,(rates.get(rarity)||0)+r.probability);}for(const [id,rate]of rates){if(!rate)continue;const tr=el('tr');tr.append(el('th',tierInfo(id).name),el('td',rate.toLocaleString(typeof getGameLanguage==='function'?getGameLanguage():'tr')+'%'));table.append(tr);}wrap.append(table);popup(t('probability'),wrap);}
function loadoutWords(locale){
 return ({
  tr:['Kule hasarı · vuruş başına','Takılı','Bunu takarsan','Takılı eşya yok','Tak','Takılı eşya','Eşyayı takmak sadece etkin bonusu değiştirir.'],
  en:['Tower damage · per hit','Equipped','If equipped','No weapon equipped','Equip','Active weapon','Equipping swaps only the active bonus.'],
  de:['Turmschaden · pro Treffer','Ausgerüstet','Nach Ausrüsten','Keine Waffe ausgerüstet','Ausrüsten','Aktive Waffe','Ausrüsten wechselt nur den aktiven Bonus.'],
  es:['Daño de torre · por golpe','Equipado','Al equipar','No hay arma equipada','Equipar','Arma activa','Equipar solo cambia el bono activo.']
 })[locale]||['Tower damage · per hit','Equipped','If equipped','No weapon equipped','Equip','Active weapon','Equipping swaps only the active bonus.'];
}
function attachmentName(stat,locale){
 return ({tr:{range:'Menzil',speed:'Atış hızı',hp:'Maks. can'},en:{range:'Range',speed:'Fire rate',hp:'Max HP'},
  de:{range:'Reichweite',speed:'Feuerrate',hp:'Max. LP'},es:{range:'Alcance',speed:'Cadencia',hp:'Vida máx.'}})[locale]?.[stat]||stat;
}
function weaponPreview(comp,locale,compact=false){
 if(!comp)return null;
 const [heading,from,to,empty]=loadoutWords(locale);
 const count=value=>new Intl.NumberFormat(locale,{maximumFractionDigits:0}).format(value);
 const pct=value=>new Intl.NumberFormat(locale,{style:'percent',maximumFractionDigits:2}).format(value);
 const compare=el('section',null,'loadout-compare'+(compact?' is-compact':''));
 // Color describes the actual hit value shown above, not the raw bonus.
 compare.dataset.delta=comp.nextDamage>comp.currentDamage?'gain':comp.nextDamage<comp.currentDamage?'loss':'same';
 compare.setAttribute('aria-label',heading);
 compare.append(el('h4',heading));
 const endpoints=el('div',null,'loadout-endpoints');
 for(const [label,name,hits,bonus,attachment] of [[from,comp.activeName||empty,comp.currentDamage,comp.currentBonus,comp.currentAttachment],[to,comp.name,comp.nextDamage,comp.nextBonus,comp.nextAttachment]]){
  const endpoint=el('div',null,'loadout-value');
  endpoint.append(el('small',label),el('strong',count(hits)),el('span',name),el('small','+'+pct(bonus)));
  if(attachment)endpoint.append(el('span','+'+pct(attachment.amount)+' '+attachmentName(attachment.stat,locale),'loadout-attachment'));
  endpoints.append(endpoint);
 }
 compare.append(endpoints);
 if(compare.dataset.delta==='same'&&Math.abs(comp.delta)>1e-10){
  const same=({tr:'Bu seviyede vuruş hasarı değişmez.',en:'Hit damage stays the same at this level.',
   de:'Der Trefferschaden bleibt auf dieser Stufe gleich.',es:'El daño por golpe no cambia en este nivel.'})[locale]||'Hit damage stays the same at this level.';
  compare.append(el('p',same,'loadout-note loadout-rounding-note'));
 }
 if(comp.attachmentStats?.length){
  const stats=el('dl',null,'loadout-stat-ledger');
  for(const {stat,before,after} of comp.attachmentStats){
   const row=el('div',null,'loadout-stat-row'),value=el('dd');
   const format=new Intl.NumberFormat(locale,{maximumFractionDigits:stat==='hp'?0:2});
   const unit=stat==='speed'?' / '+({tr:'sn',en:'s',de:'s',es:'s'}[locale]||'s'):'';
   const from=el('span',format.format(before)+unit),to=el('strong',format.format(after)+unit);
   from.dataset.statValue='before';to.dataset.statValue='after';
   row.dataset.loadoutStat=stat;
   value.append(from,el('span',' → '),to);
   row.append(el('dt',attachmentName(stat,locale)),value);stats.append(row);
  }
  compare.append(stats);
 }
 if(!compact)compare.append(el('p',loadoutWords(locale)[6],'loadout-note'));
 return compare;
}
function showResults(results,kind,priorOwned,cost,crate='archive'){
 const skillMode=kind==='skill'||kind==='skills',group=skillMode?'skills':'equipment';
 const catalog=C()[group]||[],known=new Map(priorOwned||[]),received=state().archive?.[group]||{};
 const locale=typeof getGameLanguage==='function'?getGameLanguage():'tr';
 const copy=({
  tr:['Teslimat açıldı','Yeni','Kopya','Birleştirmeye hazır','Arşivde incele','Takmak için Arşivde incele','Yeterli kopya olduğunda Arşivde birleştir','Harcanan'],
  en:['Delivery opened','New','Duplicate','Ready to fuse','Inspect in Archive','Inspect in Archive to equip','Fuse in Archive when you have enough copies','Spent'],
  de:['Lieferung geöffnet','Neu','Kopie','Bereit zum Kombinieren','Im Archiv ansehen','Zum Ausrüsten im Archiv ansehen','Mit genug Kopien im Archiv kombinieren','Ausgegeben'],
  es:['Envío abierto','Nuevo','Copia','Listo para fusionar','Ver en el archivo','Ve al archivo para equipar','Fusiona en el archivo cuando tengas suficientes copias','Gastado']
 })[locale]||['Delivery opened','New','Duplicate','Ready to fuse','Inspect in Archive','Inspect in Archive to equip','Fuse in Archive when you have enough copies','Spent'];
 const content=el('section',null,'meta-crate'),grid=el('div',null,'meta-result-grid');
 content.dataset.crateKind=crate;
 const rendered=[];
 for(const result of results){
  const id=typeof result==='string'?result:result?.id,item=catalog.find(x=>x.id===id);
  if(!item)continue;
  const isNew=!known.has(id),copiesBefore=known.get(id)||0,copiesAfter=copiesBefore+(skillMode&&isNew?0:1);
  known.set(id,copiesAfter);
  rendered.push({item,isNew});
  const c=el('article',null,'meta-result');
  c.dataset.itemId=id;c.dataset.result=isNew?'new':'duplicate';
  c.style.setProperty('--rarity',colors[item.rarity]||colors[0]);
  c.style.setProperty('--reveal-delay',(rendered.length*32+75)+'ms');
  c.append(el('span',isNew?copy[1]:'+1 '+copy[2],'meta-crate-state'),glyph(item,kind),el('strong',item.name),
    tierTag(item.rarity));
  if(!isNew){
   const emit=({
    tr:['Kopya stoku','Birleştirmek için'],en:['Copy stock','Required to fuse'],
    de:['Kopienbestand','Zum Kombinieren nötig'],es:['Copias guardadas','Necesarias para fusionar']
   })[locale]||['Copy stock','Required to fuse'];
   const maxed=skillMode&&received[id]?.level>=C().fusion?.maxLevel;
   const need=skillMode?item.fuseCopies:window.EquipmentStock.threshold(item.rarity);
   const count=el('span',n(copiesBefore)+' → '+n(copiesAfter)+(maxed?'':' / '+n(need)),'meta-crate-copy-count');
   count.dataset.copyBefore=String(copiesBefore);count.dataset.copyAfter=String(copiesAfter);
   count.setAttribute('aria-label',emit[0]+': '+n(copiesBefore)+' → '+n(copiesAfter)+(maxed?'':'. '+emit[1]+': '+n(need)));
   c.append(count);
  }
  grid.append(c);
 }
 const newly=rendered.filter(r=>r.isNew).length;
 const duplicates=rendered.filter(r=>!r.isNew).length;
 const rarity=Math.max(0,...rendered.map(r=>r.item.rarity));
 content.dataset.crateCount=String(rendered.length);
 const ledger=el('div',null,'meta-crate-ledger'),
  tally=el('p',[newly+' '+copy[1],duplicates+' '+copy[2]].join(' · '),'meta-crate-tally');
 ledger.append(stationSprite('delivery-'+crate+'-open','meta-crate-emblem',()=>itemArt('crate','#e5a561')),tally);
 if(Number.isSafeInteger(cost)&&cost>=0)ledger.append(el('p',copy[7]+': '+cost.toLocaleString(locale)+' '+t('kristal'),'meta-crate-spend'));
 content.append(ledger,grid);
 if(!rendered.length)grid.append(el('p',t('claimed')));
 const fuse=rendered.find(r=>skillMode
  ?!r.isNew&&received[r.item.id]?.copies>=r.item.fuseCopies&&received[r.item.id]?.level<C().fusion?.maxLevel
  :window.MetaModel.equipmentFuseQuotes({archive:{equipment:received}},r.item.id).some(q=>q.ready));
 const found=fuse||rendered.find(r=>r.isNew)||rendered[0];
 const preview=!skillMode?rendered.map(r=>R().compareWeapon?.(r.item.id))
   .filter(r=>r&&r.id!==r.active).sort((a,b)=>b.delta-a.delta)[0]:null;
 if(found){
  const fitNow=({tr:'Aşağıdaki Tak düğmesiyle hemen kuşanabilirsin.',en:'Use Equip below to fit it now.',de:'Mit Ausrüsten gleich einbauen.',es:'Usa Equipar para colocarlo ahora.'})[locale]||'Use Equip below to fit it now.';
  const hint=fuse?copy[3]:found.isNew?(preview?.id===found.item.id&&preview.delta>1e-10?fitNow:copy[5]):copy[6];
  const rec=received[found.item.id];
  const maxed=skillMode&&!found.isNew&&!fuse&&rec?.level>=C().fusion?.maxLevel;
  const count=skillMode?(rec?.copies||0):(rec?.stock?.[1]||0);
  const need=skillMode?found.item.fuseCopies:window.EquipmentStock.threshold(found.item.rarity);
  const stat=!found.isNew&&!maxed?' · '+count+'/'+need:'';
  const step=el('p',(rendered.length===1&&!stat?'':found.item.name+stat+' · ')+(maxed?copy[4]:hint),'meta-crate-next');
  content.append(step);
 }
 if(preview)content.append(weaponPreview(preview,locale,true));
 const actions=[];
 const reveal=rendered.length>0&&!motionReduced();
 const skip=reveal?button(t('skip'),()=>stopCrateReveal?.(true,true),'meta-crate-skip'):null;
 if(skip)actions.push(skip);
 if(found)actions.push(button(copy[4],()=>{
  closeOverlay();view='archive';type=group;selected=found.item.id;if(group==='equipment'){archiveFilter='all';archiveTier='all';archiveInspect=narrowArchive();archiveListTop=null;}
  refresh();focusArchiveDetail();
 },preview?.delta>1e-10?'meta-crate-archive-link':'meta-primary meta-crate-archive-link'));
 if(preview?.delta>1e-10){
  actions.push(button(loadoutWords(locale)[4]+' · '+preview.name,()=>{
   const result=action('equip',{type:'equipment',id:preview.id});
   if(result?.ok){closeOverlay();view='archive';type='equipment';selected=preview.id;archiveFilter='all';archiveTier='all';archiveInspect=narrowArchive();archiveListTop=null;refresh();focusArchiveDetail();}
  },'meta-primary meta-apply-loot'));
 }
 actions.push(button(t('done'),closeOverlay,found?'':'meta-primary'));
 const openedName=copy[0];
 const openingName=({tr:'Teslimat açılıyor',en:'Opening delivery',de:'Lieferung wird geöffnet',es:'Abriendo envío'})[locale]||'Opening delivery';
 popup(reveal?openingName:openedName,content,actions);
 if(rendered.length)window.TowerCommandSounds?.play('crate',{rare:rarity>=4});
 if(!reveal)return;
 const theater=el('div',null,'meta-crate-theater');
 theater.setAttribute('aria-hidden','true');
 theater.dataset.rare=String(rarity>=4);
 const words=({
  tr:['Arşiv ikmali','Sezon kapsülü','Kilit açılıyor','ödül'],
  en:['Archive supply','Season capsule','Releasing the latch','rewards'],
  de:['Archivvorrat','Saisonkapsel','Riegel öffnet sich','Belohnungen'],
  es:['Suministro del archivo','Cápsula de temporada','Se abre el cierre','recompensas']
 })[locale]||['Archive supply','Season capsule','Releasing the latch','rewards'];
 theater.append(el('strong',words[crate==='relay'?1:0]),
  stationSprite('delivery-'+crate+'-closed','meta-crate-shut',()=>itemArt('crate','#aa8e61')),
  stationSprite('delivery-'+crate+'-open','meta-crate-ajar',()=>itemArt('crate','#aa8e61')),
  el('span',words[2]));
 let timer;
 const finish=(show=true,skipped=false)=>{
  clearTimeout(timer);stopCrateReveal=null;
  const focused=document.activeElement===skip;
  content.inert=false;content.classList.remove('meta-reveal-pending');theater.remove();
  if(skipped)content.classList.add('meta-skip');
  for(const control of actions)if(control!==skip)control.disabled=false;
  skip.hidden=true;
  if(show&&overlay.open){
   overlay.querySelector('h2').textContent=openedName;
   if(focused)actions.find(control=>control!==skip)?.focus();
   const status=el('p',null,'meta-crate-announcement');
   status.setAttribute('role','status');status.setAttribute('aria-live','polite');
   content.append(status);requestAnimationFrame(()=>{status.textContent=n(rendered.length)+' '+words[3]+': '+tally.textContent;});
  }
 };
 stopCrateReveal=finish;
 content.inert=true;content.classList.add('meta-reveal-pending');content.after(theater);
 for(const control of actions)if(control!==skip)control.disabled=true;
 timer=setTimeout(()=>finish(),rarity>=4?1190:930);
}
function footerAction(label,fn,primary=false){const control=button(label,fn,primary?'meta-primary':'');footer.append(control);return control;}
function refresh(){motionReduced();if(!dialog?.open)return;dialog.classList.toggle('meta-daily-supply',view==='streak'||view==='field'||view==='camp');dialog.classList.toggle('meta-relic-mode',view==='relic');const m=state(),curr=m.currencies||{};wallet.replaceChildren(...Object.entries({kredi:'credit',kristal:'crystal',parca:'part'}).map(([k,mark])=>{const balance=el('span'),art=el('i',null,'material-mark material-mark--'+mark);art.setAttribute('aria-hidden','true');balance.append(art,n(curr[k])+' '+t(k));return balance;}));title.textContent=view==='shop'?shopWords().title:view==='relic'?relicWords().title:view==='camp'?campCopy().title:view==='field'&&window.FieldSurvey?FieldSurvey.labels(getGameLanguage()).name:view==='archive'&&type==='equipment'?gearGallery().title:t(view);nav.replaceChildren();body.replaceChildren();footer.replaceChildren();body.className='meta-body';body.onclick=null;footer.hidden=false;const entries=view==='relic'?['equipment','skills','companion','menu','relic']:view==='archive'?(type==='equipment'?['equipment','skills','companion','menu','relic','trait']:['menu','equipment','skills','companion','relic','trait']):['menu','archive','shop','supply','season','return','event','notice'];entries.forEach(key=>{const companionLabel={tr:'Yoldaşlar',en:'Companions',de:'Begleiter',es:'Compañeros'};const b=button(key==='companion'?companionLabel[getGameLanguage()]||companionLabel.tr:key==='equipment'?gearGallery().title:key==='relic'?({tr:'Relikler',en:'Relics',de:'Relikte',es:'Reliquias'})[getGameLanguage()]||'Relics':key==='shop'?shopWords().title:t(key),()=>{if(key==='companion'){R().route('companions');return;}if(key==='trait'){notify(t('noSignal'));return;}if(key==='relic'){open('relic');return;}if((view==='archive'||view==='relic')&&['equipment','skills'].includes(key)){view='archive';type=key;selected=null;resetArchivePane();refresh();}else open(key);});b.dataset.route=key;b.setAttribute('aria-pressed',String(view==='archive'?type===key:view===key));b.prepend(navIcon(key));nav.append(b);});if(view==='archive')renderArchive(m);else if(view==='relic')renderRelics(m);else if(view==='shop')renderShop();else if(view==='supply')renderSupply(m);else if(view==='camp')renderAfkCamp(m);else if(view==='streak')renderStreak(m);else if(view==='field')renderField();else if(view==='season')renderSeason(m);else if(view==='return')renderReturn(m);else if(view==='notice')renderNotices();else if(view==='event')renderEvent();else renderMenu();if(!footer.childElementCount)footer.hidden=true;}
const relicText={
 tr:{title:'Sinyal Relikleri',sub:'Kayıp teknolojiler',tag:'KALICI KOLEKSİYON',hint:'Tek yuva · yalnız Sonsuz Mod',locked:'Keşfedilmedi',ready:'Keşfe hazır',equipped:'Takılı',shelf:'Koleksiyon',lv:'Seviye',sector:'Sektör {n} ana boss’unu yen',discover:'Reliki keşfet',fit:'Tak',unfit:'Çıkar',improve:'Geliştir',max:'Son seviye',parts:'Parça',short:'Yetersiz parça',need:'gereken / eldeki',old:'Şu an',next:'Sonraki',role:'İşlev',place:'Edinme',stable:'Zindan içi geçici desteklerden ayrı tutulur.',up:'Geliştirme tamamlandı',names:['Röle Dişi','Yörünge Prizması','Yırtık Diyafram','Yörünge Pusulası'],fx:['Boss’a doğrudan mermi hasarı (sekme hariç)','Her 4 ana atış isabetinde yakındaki bir düşmana ek hasar','Zırh sonrası, kalkan öncesi hasar azaltma','Savaş yoldaşlarının verdiği hasar']},
 en:{title:'Signal Relics',sub:'Recovered technology',tag:'PERMANENT COLLECTION',hint:'One slot · Endless only',locked:'Undiscovered',ready:'Ready to discover',equipped:'Equipped',shelf:'Collection',lv:'Level',sector:'Defeat the main boss of Sector {n}',discover:'Discover relic',fit:'Equip',unfit:'Unequip',improve:'Upgrade',max:'Max level',parts:'Parts',short:'Not enough parts',need:'needed / owned',old:'Current',next:'Next',role:'Effect',place:'Source',stable:'Separate from temporary dungeon perks.',up:'Upgrade complete',names:['Relay Tine','Orbital Prism','Torn Diaphragm','Orbital Compass'],fx:['Direct projectile damage to bosses (not bounces)','Every 4 primary-shot hits, extra damage to one nearby enemy','Damage reduction after armor and before shields','Damage dealt by combat companions']},
 de:{title:'Signalrelikte',sub:'Geborgene Technologie',tag:'DAUERHAFTE SAMMLUNG',hint:'Ein Platz · nur Endlos',locked:'Unentdeckt',ready:'Bereit zur Entdeckung',equipped:'Ausgerüstet',shelf:'Sammlung',lv:'Stufe',sector:'Besiege den Hauptboss von Sektor {n}',discover:'Relikt entdecken',fit:'Ausrüsten',unfit:'Ablegen',improve:'Verbessern',max:'Maximalstufe',parts:'Teile',short:'Nicht genug Teile',need:'benötigt / vorhanden',old:'Aktuell',next:'Danach',role:'Effekt',place:'Fundort',stable:'Getrennt von temporären Dungeon-Boni.',up:'Verbesserung abgeschlossen',names:['Relaiszinken','Orbitalprisma','Gerissene Membran','Orbitalkompass'],fx:['Direkter Projektilschaden gegen Bosse (kein Abpraller)','Nach je 4 Haupttreffern Zusatzschaden an einem nahen Gegner','Schadensminderung nach Panzerung und vor Schilden','Schaden von Kampfbegleitern']},
 es:{title:'Reliquias de la señal',sub:'Tecnología recuperada',tag:'COLECCIÓN PERMANENTE',hint:'Una ranura · solo Infinito',locked:'Sin descubrir',ready:'Lista para descubrir',equipped:'Equipada',shelf:'Colección',lv:'Nivel',sector:'Derrota al jefe principal del Sector {n}',discover:'Descubrir reliquia',fit:'Equipar',unfit:'Quitar',improve:'Mejorar',max:'Nivel máximo',parts:'Piezas',short:'Faltan piezas',need:'requeridas / disponibles',old:'Actual',next:'Siguiente',role:'Efecto',place:'Origen',stable:'No son las ventajas temporales de mazmorra.',up:'Mejora completada',names:['Diente del relé','Prisma orbital','Diafragma roto','Brújula orbital'],fx:['Daño directo de proyectil contra jefes (sin rebotes)','Cada 4 impactos del disparo principal daña a un enemigo cercano','Reduce el daño después del blindaje y antes del escudo','Daño infligido por los compañeros de combate']}
};
const relicWords=()=>relicText[typeof getGameLanguage==='function'?getGameLanguage():'tr']||relicText.en;
let relicSelected='',relicNew=null;
function relicPicture(id,small=false){
 const img=el('img',null,small?'relic-mini':'relic-hero');
 img.src='assets/station/relics/'+id+'.webp';img.alt='';img.width=192;img.height=192;img.decoding='async';
 return img;
}
function renderRelics(m){
 const w=relicWords(),catalog=window.RelicCatalog.entries;
 const locale=typeof getGameLanguage==='function'?getGameLanguage():'tr';
 const shelfLock=({tr:'Kilitli',en:'Locked',de:'Gesperrt',es:'Bloqueada'})[locale]||'Locked';
 const owned=m.permanentRelics?.owned||{},root=el('section',null,'relic-collection');
 const header=el('header',null,'relic-heading'),head=el('div');
 head.append(el('small',w.tag),el('h3',w.sub));
 const tally=el('div',null,'relic-tally'),count=el('strong',Object.keys(owned).length+' / '+catalog.length);
 tally.append(count,el('span',w.hint));
 header.append(head,tally);
 const shelf=el('nav',null,'relic-shelf');
 shelf.setAttribute('aria-label',w.shelf);
 const preview=catalog.find(x=>x.id===relicSelected)||catalog.find(x=>x.id===m.permanentRelics?.active)||catalog[0];
 relicSelected=preview.id;
 for(let i=0;i<catalog.length;i++){
  const {id,tier}=catalog[i],q=R().relicQuote(id);
  const pick=button('',()=>{
   relicSelected=id;refresh();body.querySelector('[data-relic-record="'+id+'"]')?.focus({preventScroll:true});
  },'relic-record');
  pick.dataset.relicRecord=id;pick.dataset.unlocked=String(!!q.level);
  pick.dataset.relicState=q.active?'active':q.level?'owned':q.canUnlock?'ready':'locked';
  pick.setAttribute('aria-pressed',String(id===preview.id));
  const meta=el('span',null,'relic-record-meta');
  meta.append(el('strong',w.names[i]),el('small',q.active?w.equipped:q.level?w.lv+' '+q.level:q.canUnlock?w.ready:shelfLock));
  pick.append(relicPicture(id,true),meta);
  pick.style.setProperty('--relic-side',tierInfo(tier).ink);
  shelf.append(pick);
 }
 const q=R().relicQuote(preview.id),index=catalog.indexOf(preview),detail=el('article',null,'relic-detail');
 detail.dataset.relicDetail=q.id;
 detail.dataset.relicState=q.active?'active':q.level?'owned':q.canUnlock?'ready':'locked';
 const hero=el('div',null,'relic-pedestal');hero.append(relicPicture(q.id));
 if(q.level){
  const pips=el('div',null,'relic-level-pips');pips.setAttribute('aria-label',w.lv+' '+q.level+' / '+window.RelicCatalog.maxLevel);
  for(let i=1;i<=window.RelicCatalog.maxLevel;i++){const pip=el('span');pip.dataset.lit=String(i<=q.level);pips.append(pip);}
  hero.append(pips);
 }
 const info=el('div',null,'relic-info');
 const idline=el('div',null,'relic-title');
 idline.append(el('h4',w.names[index]),tierTag(q.tier));
 info.append(idline,el('p',(q.level?w.lv+' '+q.level+' · ':'')+w.place+': '+w.sector.replace('{n}',String(q.sector)),'relic-source'));
 info.append(el('p',w.fx[index],'relic-effect'));
 const stats=el('div',null,'relic-forecast');
 const percent=x=>new Intl.NumberFormat(locale,{style:'percent',maximumFractionDigits:2}).format(x);
 const previewStat=(label,value,key)=>{
  const st=el('div');st.dataset.relicStat=key;st.append(el('small',label),el('b',value));return st;
 };
 if(q.level)stats.append(previewStat(w.old,percent(q.value),'current'));
 if(q.next!==q.level)stats.append(previewStat((q.level?w.next:w.lv)+' '+q.next,percent(q.nextValue),'next'));
 if(q.cost){
  const cost=previewStat(w.parts,n(q.cost)+' / '+n(q.parts),'cost');
  cost.title=w.parts+' · '+w.need;cost.setAttribute('aria-label',cost.title+': '+n(q.cost)+' / '+n(q.parts));
  cost.dataset.affordable=String(q.parts>=q.cost);stats.append(cost);
 }
 info.append(stats);
 const actions=el('div',null,'relic-actions');
 function choose(name,fn,mark,primary=false,off=false){
  const b=button(name,fn,primary?'meta-primary':'');
  b.dataset.relicAction=mark;b.disabled=off;actions.append(b);
 }
 if(!q.level)choose(q.canUnlock?w.discover:w.locked,()=>action('relicUnlock',{id:q.id}),'unlock',true,!q.canUnlock);
 else{
  choose(q.active?w.unfit:w.fit,()=>action('relicEquip',{id:q.active?null:q.id}),'equip');
  choose(q.level>=window.RelicCatalog.maxLevel?w.max:q.canUpgrade?w.improve:w.short,()=>{
   const result=action('relicUpgrade',{id:q.id,quote:q});
   if(result.ok){relicNew={id:q.id,level:result.level};refresh();}
  },'upgrade',true,!q.canUpgrade);
 }
 info.append(actions);
 if(relicNew?.id===q.id&&relicNew?.level===q.level){
  const receipt=el('p',w.up+' · '+w.lv+' '+q.level,'relic-upgraded');receipt.setAttribute('role','status');
  info.append(receipt);relicNew=null;detail.classList.add('relic-promoted');
 }
 detail.append(hero,info);
 const bench=el('div',null,'relic-bench');bench.append(shelf,detail);
 root.append(header,bench,el('p',w.stable,'relic-permanent-note'));
 body.append(root);
}

function acquisitionWords(){
 const lang=typeof getGameLanguage==='function'?getGameLanguage():'tr';
 const [title,stock,price,earn,daily,waves,duels,note,supply,returnLabel]=({
  tr:['Sinyal kristali','Kasanda','Tek sandık','Nasıl kazanırım?','Günlük giriş','Geçilen her dalga','İlk 5. ve 10. dalga boss zaferi (birer kez)','Sandıklar sinyal kristaliyle açılır. Savaş kristali, yoldaşları açmak ve yükseltmek içindir.','Giriş ikmalini gör','Savaşa dön'],
  en:['Signal crystals','In wallet','Single crate','Where do I earn them?','Daily check-in','Each cleared wave','First wins against the wave 5 and 10 bosses (once each)','Crates use signal crystals. Battle crystals unlock and upgrade companions.','See daily supply','Back to battle'],
  de:['Signalkristalle','Im Vorrat','Einzelkiste','Wie verdiene ich sie?','Tägliche Anmeldung','Jede geschaffte Welle','Erste Siege gegen Bosse in Welle 5 und 10 (je einmal)','Kisten kosten Signalkristalle. Gefechtskristalle schalten Begleiter frei und verbessern sie.','Zum Tagesvorrat','Zur Schlacht'],
  es:['Cristales de señal','En tu saldo','Una caja','¿Cómo se consiguen?','Entrada diaria','Cada oleada superada','Primeras victorias ante los jefes de las oleadas 5 y 10 (una vez cada uno)','Las cajas usan cristales de señal. Los cristales de combate desbloquean y mejoran compañeros.','Ver suministro diario','Volver al combate']
 })[lang]||['Signal crystals','In wallet','Single crate','Where do I earn them?','Daily check-in','Each cleared wave','First wins against wave 5 and 10 bosses','Battle crystals upgrade companions.','See daily supply','Back to battle'];
 return {title,stock,price,earn,daily,waves,duels,note,supply,returnLabel};
}
function showCrystalSources(){
 const c=acquisitionWords(), cfg=C();
 const panel=el('div',null,'archive-crystal-sources');
 const list=el('ul');
 for(const [key,value] of [[c.daily,'+'+n(cfg.daily.kristal)],[c.waves,'+'+n(cfg.waveRewards.kristal)],[c.duels,'+'+n(cfg.firstDuelSignal[5])+' / +'+n(cfg.firstDuelSignal[10])]]){
  const row=el('li');row.append(el('span',key),el('b',value));list.append(row);
 }
 panel.append(list,el('p',c.note));
 popup(c.title,panel,[button(c.supply,()=>closeForRoute(()=>open('streak'))),button(c.returnLabel,()=>R().route('battle'),'meta-primary')]);
}
const archiveCopy={
 tr:{damage:'Hasar', owned:'Sahipken', equip:'Takınca ek', total:'Tüm eşyalardan', lockedPreview:'1. seviye önizleme', roles:{
  ark:['Zincir Hasarı','En fazla 3 düşmana hasar verir.'],slow:['Yavaşlatma','Düşmanları normal hızlarının %35’ine indirir.'],shield:['Kalkan','Kule canının %15’i kadar hasar emer.'],emp:['Durdurma','Düşmanları durdurur ve saldırılarını keser.'],overload:['Hızlı Atış','Kule iki kat hızlı ateş eder.'],signal:['Altın','Kule hasarına ve protokol seviyesine göre savaş altını verir.']}},
 en:{damage:'Damage', owned:'When owned', equip:'Extra equipped', total:'From all items', lockedPreview:'Level 1 preview', roles:{
  ark:['Chain Damage','Damages up to 3 enemies.'],slow:['Slow','Limits enemies to 35% of their normal speed.'],shield:['Shield','Absorbs damage up to 15% of the tower’s max health.'],emp:['Shutdown','Stops enemies and interrupts their attacks.'],overload:['Rapid Fire','The tower fires twice as fast.'],signal:['Gold','Grants battle gold based on tower damage and protocol level.']}},
 de:{damage:'Schaden', owned:'Im Besitz', equip:'Zusätzlich aktiv', total:'Alle Gegenstände', lockedPreview:'Vorschau: Stufe 1', roles:{
  ark:['Kettenschaden','Trifft bis zu 3 Gegner.'],slow:['Bremse','Senkt das Gegnertempo auf 35 %.'],shield:['Schild','Absorbiert Schaden bis zu 15 % der maximalen Turmgesundheit.'],emp:['Stillstand','Stoppt Gegner und unterbricht ihre Angriffe.'],overload:['Schnellfeuer','Der Turm feuert doppelt so schnell.'],signal:['Gold','Gewährt Kampfgold abhängig von Turmschaden und Protokollstufe.']}},
 es:{damage:'Daño', owned:'Al poseer', equip:'Extra equipado', total:'De todos los objetos', lockedPreview:'Vista previa: nivel 1', roles:{
  ark:['Daño en cadena','Daña hasta a 3 enemigos.'],slow:['Ralentizar','Reduce la velocidad enemiga al 35 % de la habitual.'],shield:['Escudo','Absorbe daño hasta el 15 % de la salud máxima de la torre.'],emp:['Bloqueo','Detiene a los enemigos e interrumpe sus ataques.'],overload:['Fuego rápido','La torre dispara el doble de rápido.'],signal:['Oro','Da oro de combate según el daño de la torre y el nivel del protocolo.']}}
};
function starterProtocolPicker(m,locale) {
 const options=window.MetaModel?.starterOptions(m,legacy().cleared)||[];
 if(!options.length)return null;
 const [title,bodyText,choose]=({
  tr:['Titan ganimeti · Bir protokol seç','Tek seferlik, kristal harcamaz. Seçtiğini bir yuvaya kendin takarsın.','Aç'],
  en:['Titan salvage · Choose a protocol','One-time, no crystal cost. You can equip your pick in a skill slot.','Unlock'],
  de:['Titan-Beute · Wähle ein Protokoll','Einmalig, ohne Kristalle. Du rüstest deine Wahl selbst in einem Slot aus.','Freischalten'],
  es:['Botín del titán · Elige un protocolo','Una vez, sin gastar cristales. Equipa tu elección en una ranura.','Desbloquear']
 })[locale]||['Titan salvage · Choose a protocol','One-time, no crystal cost. Equip your pick in a skill slot.','Unlock'];
 const box=el('section',null,'archive-starter-picker');
 box.append(el('h3',title),el('p',bodyText));
 const roles=(archiveCopy[locale]||archiveCopy.tr).roles;
 const choices=el('div',null,'archive-starter-choices');
 for(const id of options){
  const item=C().skills.find(row=>row.id===id);
  if(!item)continue;
  const option=button('',()=>{
   const result=action('starterProtocol',{id});
   if(!result?.ok)return;
   selected=id;refresh();
   body.querySelector('.meta-archive-intro h3')?.focus({preventScroll:true});
  });
  option.dataset.starterSkill=id;
  option.append(itemArt(id,colors[item.rarity],'archive-starter-art'),el('span',roles[id][0]),el('small',choose));
  option.setAttribute('aria-label',choose+' · '+roles[id][0]+' · '+roles[id][1]);
  choices.append(option);
 }
 box.append(choices);return box;
}
// Decision card for equipment only. The crate comparison and skill dossier
// retain their own layouts; all values come from the existing live forecast.
function foundryWords(locale){
 const all={
  tr:['Takınca ne değişir?','Şu an takılı','Bonus ayrıntıları','Birleştirme kopyaları','Vuruş hasarı','sn','Maks. seviye'],
  en:['Tower after equipping','Currently equipped','Bonus details','Copies to fuse','Damage per hit','s','Max level'],
  de:['Turm nach dem Ausrüsten','Aktiv ausgerüstet','Bonusdetails','Kopien zum Kombinieren','Schaden pro Treffer','s','Maximalstufe'],
  es:['Torre al equipar','Equipado ahora','Detalles del bono','Copias para fusionar','Daño por golpe','s','Nivel máximo']
 };
 return all[locale]||all.en;
}
// Duplicate stock is local to one item. The first find unlocks level 1.
function fusionWords(locale,missing){
 const words={
  tr:[n(missing)+' kopya daha gerek','Yükseltmeye hazır','Birleştirince bu eşya seviye atlar. Kristale dönüşmez.'],
  en:[n(missing)+' more copies needed','Ready to upgrade','Fusing levels up this item. Copies do not become crystals.'],
  de:[n(missing)+' Kopien fehlen','Aufwertung bereit','Kombinieren verbessert dieses Teil. Kopien werden nicht zu Kristallen.'],
  es:[n(missing)+' copias más','Mejora disponible','Fusionar sube el nivel de este objeto. Las copias no se convierten en cristales.']
 };
 return words[locale]||words.en;
}
function equipmentFuseWords(locale){
 return ({
  tr:['Birleştirme seviyesi','Birleştirmeyi onayla','Kopya tüketilecek','Aynı eşya ve seviye','Vazgeç'],
  en:['Fusion level','Confirm fusion','Copies consumed','Same item and level','Cancel'],
  de:['Kombinationsstufe','Kombinieren bestätigen','Verbrauchte Kopien','Gleiches Teil und gleiche Stufe','Abbrechen'],
  es:['Nivel de fusión','Confirmar fusión','Copias consumidas','Mismo objeto y nivel','Cancelar']
 })[locale]||['Fusion level','Confirm fusion','Copies consumed','Same item and level','Cancel'];
}
function confirmEquipmentFuse(item,q,locale){
 if(!q?.ready)return;
 const w=equipmentFuseWords(locale),summary=el('section',null,'equipment-fuse-confirm');
 summary.append(glyph(item,'equipment'),el('h3',item.name),el('p',t('level')+' '+q.level+' → '+q.nextLevel),
  el('p',w[2]+': '+q.need+' · '+w[3]),
  el('p',t('copies')+': '+n(q.count)+' → '+n(q.count-q.need)));
 const percent=value=>new Intl.NumberFormat(locale,{style:'percent',maximumFractionDigits:2}).format(value);
 const amount=level=>{
  const mod=item.attachment;
  return '+'+percent(mod?Math.min(mod.cap,mod.base+(level-1)*mod.perLevel):window.MetaModel.equippedItemDamage(item,level));
 };
 const stat=item.attachment?attachmentName(item.attachment.stat,locale):t('damage');
 summary.append(el('strong',stat+': '+amount(q.level)+' → '+amount(q.nextLevel)));
 const cancel=button(w[4],()=>{closeOverlay();body.querySelector('[data-equipment-fuse]')?.focus({preventScroll:true});});
 const apply=button(w[1],()=>{
  apply.disabled=true;
  const result=action('fuseEquipment',{id:item.id,level:q.level,quote:q});
  if(!result?.ok){closeOverlay();focusArchiveDetail();return;}
  showEquipmentFuseResult(item,q,locale,stat,amount);
 },'meta-primary');
 apply.dataset.equipmentFuseConfirm='';
 popup(w[1],summary,[cancel,apply]);
 cancel.focus();
}
function showEquipmentFuseResult(item,q,locale,stat,amount){
 const label=({tr:'Eşya birleştirildi',en:'Equipment fused',de:'Ausrüstung kombiniert',es:'Equipo fusionado'})[locale]||'Equipment fused';
 const panel=el('section',null,'equipment-fuse-confirm equipment-fuse-result');
 panel.dataset.equipmentFuseResult='';panel.setAttribute('role','status');
 const art=el('div',null,'equipment-fuse-art');
 const left=glyph(item,'equipment'),right=glyph(item,'equipment'),main=glyph(item,'equipment');
 left.classList.add('fuse-echo','fuse-echo-left');right.classList.add('fuse-echo','fuse-echo-right');main.classList.add('fuse-upgraded');
 left.setAttribute('aria-hidden','true');right.setAttribute('aria-hidden','true');
 art.append(left,right,main);
 panel.append(art,el('h3',item.name),el('p',t('level')+' '+q.level+' → '+q.nextLevel),
  el('strong',stat+': '+amount(q.level)+' → '+amount(q.nextLevel)));
 const done=button(t('done'),()=>{closeOverlay();focusArchiveDetail();},'meta-primary');
 done.dataset.equipmentFuseDone='';
 const actions=[done];
 if(!motionReduced()){
  const skip=button(t('skip'),()=>{
   panel.classList.add('is-skipped');skip.hidden=true;done.focus({preventScroll:true});
  });
  actions.unshift(skip);
 }
 popup(label,panel,actions);
 window.TowerCommandSounds?.play('forge');
 done.focus({preventScroll:true});
}
function foundryDecision(comp,mainStat,locale,equipped,currentName){
 if(!comp)return null;
 const w=foundryWords(locale),view=el('section',null,'meta-gear-decision');
 const label=({
  tr:['Çıkarınca','Şimdi','Sonra'],en:['After removing','Now','After'],
  de:['Nach dem Ablegen','Jetzt','Danach'],es:['Al quitarlo','Ahora','Después']
 })[locale]||['After removing','Now','After'];
 view.append(el('h4',equipped?w[1]+' · '+label[0]:w[0]));
 if(!equipped){
  const noGear=({tr:'Eşya takılı değil',en:'No item equipped',de:'Kein Teil ausgerüstet',es:'Sin equipo'})[locale]||'No item equipped';
  view.append(el('p',currentName?w[1]+': '+currentName:noGear,'meta-gear-compare-base'));
 }
 const damage={id:'damage',label:w[4],before:comp.currentDamage,after:comp.nextDamage};
 const values=[damage,...(comp.attachmentStats||[]).map(r=>({
  id:r.stat,label:attachmentName(r.stat,locale),before:r.before,after:r.after
 }))];
 values.sort((a,b)=>Number(b.id===mainStat)-Number(a.id===mainStat));
 const rows=el('dl');
 for(const item of values){
  if(!Number.isFinite(item.before)||!Number.isFinite(item.after))continue;
  const fmt=new Intl.NumberFormat(locale,{maximumFractionDigits:item.id==='speed'||item.id==='range'?2:0});
  const unit=item.id==='speed'?' / '+w[5]:'';
  const before=fmt.format(item.before)+unit,after=fmt.format(item.after)+unit;
  if(item.id!==mainStat&&before===after)continue;
  const row=el('div'),value=el('dd');row.dataset.gearMetric=item.id;
  row.dataset.change=item.after<item.before?'down':item.after>item.before?'up':'same';
  if(before!==after){
   const first=el('span',before,'meta-gear-before');first.setAttribute('aria-label',label[1]+': '+before);
   value.append(first,el('span',' → ','meta-gear-arrow'));
  }
  const next=el('strong',after);
  if(before!==after)next.setAttribute('aria-label',label[2]+': '+after);
  value.append(next);
  row.append(el('dt',item.label),value);rows.append(row);
 }
 if(!rows.childElementCount)return null;
 view.append(rows);return view;
}
function renderArchive(m){
 body.classList.add('meta-archive');
 const a=m.archive||{},catalog=C()[type]||[],owned=a[type]||{},skillMode=type==='skills';
 const language=typeof getGameLanguage==='function'?getGameLanguage():'tr';
 const copy=archiveCopy[language]||archiveCopy.tr;
 const percentFormat=new Intl.NumberFormat(language,{style:'percent',maximumFractionDigits:2});
 const percent=value=>percentFormat.format(value);
 const sec=value=>n(value)+' s';
 const multiplier=value=>new Intl.NumberFormat(language,{maximumFractionDigits:2}).format(value);
 const role=item=>skillMode?(copy.roles[item.id]||[item.name,'']):[item.attachment?attachmentName(item.attachment.stat,language):copy.damage,''];
 const quickValue=(item,level)=>skillMode?(item.duration?sec(item.duration):(item.id==='ark'?'×'+multiplier(item.power*level):'+'+copy.roles.signal[0])):'+'+percent(window.MetaModel?.weaponAttachment(m,item.id,level)?.amount??window.MetaModel.equippedItemDamage(item,level));
 const detail=el('section',null,'meta-detail'),collection=el('section',null,'meta-collection');
 detail.setAttribute('aria-label',t('choose'));collection.setAttribute('aria-label',t(type));
 if(!skillMode){detail.dataset.foundryDetail='';body.classList.add('meta-equipment-archive');if(archiveInspect)body.classList.add('meta-archive-inspect');}
 const source=acquisitionWords(), walletBalance=m.currencies?.kristal||0;
 const cost=C().summon?.[skillMode?'skill':type]?.one||0;
 const earn=el('section',null,'archive-earn');
 earn.setAttribute('aria-label',source.title);
 const tally=el('div',null,'archive-earn-summary');tally.append(stationSprite('delivery-archive-closed','archive-earn-crate',()=>itemArt('crate','#e5a561')));
 const amounts=el('div');
 if(skillMode)amounts.append(el('strong',source.title),el('p',source.stock+' '+n(walletBalance)+' · '+source.price+' '+n(cost)));
 else {
  amounts.append(el('strong',n(walletBalance)+' '+source.title));
  earn.classList.add('archive-gear-wallet');
 }
 tally.append(amounts);
 const help=button(source.earn,showCrystalSources,'archive-earn-help');
 if(!skillMode){
  const shortHelp=({tr:'Kristal?',en:'Crystals?',de:'Kristalle?',es:'¿Cristales?'})[language]||'Crystals?';
  help.replaceChildren(el('span',source.earn,'archive-earn-full'),el('span',shortHelp,'archive-earn-short'));
  help.setAttribute('aria-label',shortHelp+' '+source.earn);
 }
 earn.append(tally,help);
 collection.append(earn);
 const cardCopy=({
  tr:['Keşfedilmedi','Birleştirmeye hazır','Kopya','Koleksiyon işlemleri'],
  en:['Undiscovered','Ready to fuse','Copies','Collection actions'],
  de:['Unentdeckt','Bereit zum Verbinden','Kopien','Sammlung verwalten'],
  es:['Sin descubrir','Listo para fusionar','Copias','Gestionar colección']
 })[language]||['Undiscovered','Ready to fuse','Copies','Collection actions'];
 const starter=skillMode?starterProtocolPicker(m,language):null;
 if(starter)collection.append(starter);
 const [allFilter,ownedFilter,emptyOwned,filterLabel]=({
  tr:['Tümü','Bende','Henüz Arşiv eşyan yok.','Eşya filtresi'],en:['All','Owned','No Archive equipment owned yet.','Equipment filter'],
  de:['Alle','Im Besitz','Noch keine Archivausrüstung.','Ausrüstungsfilter'],es:['Todo','En propiedad','Aún no tienes equipo de Archivo.','Filtro de equipo']
 })[language]||['All','Owned','No Archive equipment owned yet.','Equipment filter'];
 const roleMatches=skillMode||archiveFilter==='all'?catalog:catalog.filter(i=>archiveFilter==='owned'?owned[i.id]?.level>0:(i.attachment?.stat||'damage')===archiveFilter);
 const filtered=skillMode||archiveTier==='all'?roleMatches:roleMatches.filter(i=>String(i.rarity)===archiveTier);
 if(!skillMode){
  const filters=el('div',null,'meta-archive-filters');filters.setAttribute('role','group');filters.setAttribute('aria-label',filterLabel);
  const count=catalog.filter(i=>owned[i.id]?.level>0).length;
  const summary=el('p',gearGallery().count(count,catalog.length),'meta-gear-count');
  const controls=el('div',null,'meta-gear-control-row'),tier=tierInfo(0);
  const select=el('select');select.dataset.archiveTier='';select.setAttribute('aria-label',tier.label);
  for(const [value,label] of [['all',tier.label+': '+allFilter],...(C().rarities||[]).map(r=>[String(r.id),tierInfo(r.id).rank+' · '+tierInfo(r.id).name])]){
   const option=el('option',label);option.value=value;select.append(option);
  }
  select.value=archiveTier;
  select.onchange=()=>{archiveTier=select.value;resetArchivePane();refresh();body.querySelector('[data-archive-tier]')?.focus({preventScroll:true});};
  controls.append(summary,select);collection.insertBefore(controls,earn);controls.append(earn);
  const options=[['all',allFilter+' · '+catalog.length],['owned',ownedFilter+' · '+count],
   ['damage',copy.damage],...['range','speed','hp'].map(stat=>[stat,attachmentName(stat,language)])];
  const compactFilter=el('select');
  compactFilter.dataset.archiveCompactFilter='';compactFilter.setAttribute('aria-label',filterLabel);
  for(const [value,label] of options){const option=el('option',label);option.value=value;compactFilter.append(option);}
  compactFilter.value=archiveFilter;
  compactFilter.onchange=()=>{
   archiveFilter=compactFilter.value;resetArchivePane();refresh();
   body.querySelector('[data-archive-compact-filter]')?.focus({preventScroll:true});
  };
  controls.insertBefore(compactFilter,select);
  for(const [key,label] of options){
   const control=button(label,()=>{
    archiveFilter=key;resetArchivePane();refresh();
    body.querySelector('[data-archive-filter="'+key+'"]')?.focus({preventScroll:true});
   });
   control.dataset.archiveFilter=key;control.setAttribute('aria-pressed',String(archiveFilter===key));filters.append(control);
  }
  collection.append(filters);
  if(!filtered.length){
   const empty=el('div',null,'meta-gear-empty');
   const noMatch=({tr:'Bu filtreye uyan eşya yok.',en:'No items match these filters.',de:'Keine Teile passen zu diesen Filtern.',es:'Ningún objeto coincide con los filtros.'})[language]||'No items match these filters.';
   if(archiveTier!=='all')empty.append(el('h3',noMatch));
   else empty.append(el('h3',emptyOwned),el('p',gearGallery().noItems));
   const allButton=button(gearGallery().showAll,()=>{
    archiveTier='all';archiveFilter='all';resetArchivePane();refresh();
    const filter=body.querySelector('[data-archive-compact-filter]');
    (filter?.getClientRects().length?filter:body.querySelector('[data-archive-filter="all"]'))?.focus({preventScroll:true});
   });
   empty.append(allButton);collection.append(empty);
  }
 }
 const isNarrowEquipment=!skillMode&&narrowArchive();
 const selectedItem=filtered.find(i=>i.id===selected)||filtered[0];selected=selectedItem?.id;
 for(const rarity of C().rarities||[]){
  const items=filtered.filter(i=>i.rarity===rarity.id);if(!items.length)continue;
  const heading=el('h3',skillMode?t('class')+' '+(rarity.id+1)+' · '+rarity.name+' '+ '◆'.repeat(rarity.id+1):tierInfo(rarity.id).label+' · '+tierInfo(rarity.id).name,'meta-rarity-heading');
  heading.style.setProperty('--rarity',colors[rarity.id]);
  const grid=el('div',null,'meta-grid');
  for(const item of items){
   const rec=owned[item.id],has=rec?.level>0,equipped=skillMode?a.skillSlots?.includes(item.id):a.equippedWeapon===item.id;
   const name=role(item)[0],status=has?t('level')+' '+rec.level:skillMode?t('locked'):cardCopy[0];
   const b=button('',()=>{
    const position=collection.scrollTop;
    if(isNarrowEquipment){archiveListTop=body.scrollTop;archiveInspect=true;}
    selected=item.id;if(has&&!rec.seen)action('seen',{type,id:item.id});else refresh();
    if(matchMedia('(max-width: 540px)').matches){
     body.scrollTop=0;body.querySelector('.meta-archive-intro h3')?.focus({preventScroll:true});
    }else{
     body.querySelector('.meta-collection').scrollTop=position;
     body.querySelector('[data-item-id="'+item.id+'"]')?.focus({preventScroll:true});
    }
   },'meta-item');
   b.dataset.owned=String(has);b.dataset.equipped=String(!!equipped);b.dataset.itemId=item.id;
   b.setAttribute('aria-pressed',String(selected===item.id&&(!isNarrowEquipment||archiveInspect||archiveListTop!==null)));b.style.setProperty('--rarity',colors[item.rarity]);
   b.setAttribute('aria-label',item.name+' · '+name+' · '+status);b.title=item.name+' · '+status;
   const appearance=glyph(item,type);
   const heading=el('span',item.name,'meta-item-name');
   const identity=el('span',null,'meta-item-identity');identity.append(heading,el('span',name,'meta-item-role'));
   if(skillMode)identity.append(el('strong',quickValue(item,has?rec.level:1),'meta-item-effect'));
   else{
    const value=quickValue(item,has?rec.level:1);
    identity.querySelector('.meta-item-role').prepend(el('strong',value+' ','meta-gear-quick-value'));
    const tier=tierInfo(item.rarity);
    b.setAttribute('aria-label',item.name+' · '+tier.label+': '+tier.name+' · '+value+' '+name+' · '+status+(equipped?' · '+t('equipped'):''));
   }
   const record=el('span',null,'meta-item-record');record.append(el('span',status,'meta-item-level'));
   if(skillMode)record.append(el('small',(rec?.copies||0)+'/'+item.fuseCopies,'meta-item-count'));
   else {
    record.prepend(tierTag(item.rarity));
    if(has){
     const canFuse=window.MetaModel.equipmentFuseQuotes(m,item.id).some(q=>q.ready);
     const copies=el('small',n(rec.copies||0)+' '+cardCopy[2],'meta-item-copy-stock');
     record.append(copies);
     if(equipped)record.append(el('small',t('equipped'),'meta-item-equipped-mark'));
     if(canFuse){record.append(el('small',cardCopy[1],'meta-item-fuse-ready'));b.dataset.fuseReady='true';}
     b.setAttribute('aria-label',b.getAttribute('aria-label')+' · '+copies.textContent+(canFuse?' · '+cardCopy[1]:''));
    }
   }
   b.append(appearance,identity,record);
   if(skillMode)progress(b,rec?.copies||0,item.fuseCopies,item.name);
   if(equipped&&skillMode)b.append(badge(t('equipped')));
   else if(has&&!rec.seen)b.append(badge(t('newRecord')));
   else if(skillMode&&has&&rec.copies>=item.fuseCopies)b.append(badge(t('ready')));
   grid.append(b);
  }
  collection.append(heading,grid);
 }
 if(selectedItem){
  const item=selectedItem,rec=owned[item.id],has=rec?.level>0,rarity=C().rarities?.[item.rarity];
  const equipped=skillMode?a.skillSlots?.[slot]===item.id:a.equippedWeapon===item.id;
  const treatment=el('div',null,'meta-archive-treatment'),intro=el('div',null,'meta-archive-intro');
  let ownedOdds=null;
  if(!skillMode){
   treatment.style.setProperty('--rarity',colors[item.rarity]);
   treatment.dataset.owned=String(has);
  }
  const heading=el('h3',item.name);heading.tabIndex=-1;
  if(!skillMode&&isNarrowEquipment){
   const back=({tr:'‹ Eşyalara dön',en:'‹ Back to equipment',de:'‹ Zur Ausrüstung',es:'‹ Volver al equipo'})[language]||'‹ Back to equipment';
   detail.append(button(back,backToArchive,'meta-archive-back'));
  }
  intro.append(el('span',role(item)[0],'meta-archive-role'),heading);
  if(skillMode)intro.append(el('p',(rarity?.name||'')+' '+ '◆'.repeat((item.rarity||0)+1)));
  else {
   const tier=tierInfo(item.rarity);
   intro.append(tierTag(item.rarity));
   if(tier.rate){
    const odds=el('p',tier.odds+': '+tier.rate,'meta-tier-odds');
    if(has)ownedOdds=odds;else intro.append(odds);
   }
   intro.append(el('p',has?t('level')+' '+rec.level:gearGallery().locked));
   if(has)intro.append(el('span',quickValue(item,rec.level)+' '+role(item)[0],'meta-gear-worn-effect'));
  }
  treatment.append(glyph(item,type),intro);detail.append(treatment);
  const values=el('dl',null,'meta-archive-values');
  const row=(label,value)=>{const group=el('div');group.append(el('dt',label),el('dd',value));values.append(group);};
  const actions=el('div',null,'meta-detail-actions');
  const equipButton=button(equipped?t('remove'):t('equip'),()=>{
   const scroll=collection.scrollTop;
   const result=action('equip',{type,id:equipped?null:item.id,slot});
   if(!skillMode&&result?.ok){
    body.querySelector('.meta-collection').scrollTop=scroll;
    body.querySelector('[data-archive-equip]')?.focus({preventScroll:true});
   }
  });
  if(!skillMode)equipButton.dataset.archiveEquip='';
  const quotes=skillMode?[]:R().equipmentFuseQuotes(item.id);
  const wFuse=equipmentFuseWords(language);
  let quote=quotes.find(q=>q.ready)||quotes.at(-1);
  const fuseButton=button(t('fuse'),()=>skillMode?action('fuse',{type,id:item.id}):confirmEquipmentFuse(item,quote,language));
  if(!skillMode)fuseButton.dataset.equipmentFuse='';
  equipButton.disabled=!has||Boolean(skillMode&&(m.offline?.cleared||legacy().cleared||0)<(C().skillUnlockSectors||[])[slot]&&!equipped);
  fuseButton.disabled=skillMode?(!has||(rec?.copies||0)<item.fuseCopies||rec.level>=C().fusion.maxLevel):!quote?.ready;
  actions.append(equipButton,fuseButton);
  if(!skillMode){
   const w=foundryWords(language),level=has?rec.level:1,stat=item.attachment?.stat||'damage';
   const equippedDamage=window.MetaModel.equippedItemDamage(item,level);
   const attachment=window.MetaModel.weaponAttachment(m,item.id,level);
   const forecast=has?foundryDecision(R().compareWeapon?.(equipped?null:item.id),stat,language,equipped,catalog.find(gear=>gear.id===a.equippedWeapon)?.name):null;
   if(forecast)detail.append(forecast);
   else if(!has){
    const preview=el('section',null,'meta-gear-decision meta-gear-preview');
    preview.append(el('h4',copy.lockedPreview),el('strong','+'+percent(attachment?.amount??equippedDamage)+' '+role(item)[0]));
    detail.append(preview);
   }
   if(has){
    const copies=el('div',null,'meta-gear-fusion'),readout=el('div');
    function readQuote(){
     if(!quote)return;
     const {count,need,level,nextLevel,ready}=quote,missing=Math.max(0,need-count);
     const line=el('p'),fuseCopy=fusionWords(language,missing);
     line.append(el('span',nextLevel===null?w[6]:ready?fuseCopy[1]:fuseCopy[0]),
      el('strong',nextLevel===null?n(count):n(count)+' / '+n(need)));
     readout.replaceChildren(line);
     if(nextLevel!==null)progress(readout,count,need,w[3]+' · '+item.name+' · '+level);
     fuseButton.disabled=!ready;
    }
    if(quotes.length>1){
     const label=el('label',wFuse[0]+' '),levels=el('select');
     levels.dataset.equipmentFuseLevel='';
     for(const q of quotes){
      const option=el('option',t('level')+' '+q.level+' · '+n(q.count));
      option.value=String(q.level);levels.append(option);
     }
     levels.value=String(quote.level);
     levels.addEventListener('change',()=>{quote=quotes.find(q=>q.level===Number(levels.value));readQuote();});
     label.append(levels);copies.append(label);
    }
    copies.append(readout);readQuote();
    detail.append(actions,copies);
    if(ownedOdds)detail.append(ownedOdds);
   }
   const extra=el('details',null,'meta-gear-extra');
   row(copy.owned,'+'+percent(item.bonus*level));
   row(copy.equip+' · '+copy.damage,'+'+percent(equippedDamage));
   if(attachment)row(copy.equip+' · '+attachmentName(attachment.stat,language),'+'+percent(attachment.amount));
   row(copy.total,'+'+percent(catalog.reduce((sum,i)=>sum+i.bonus*(owned[i.id]?.level||0),0)));
   extra.append(el('summary',w[2]),values);
   if(has)extra.append(el('p',fusionWords(language,0)[2],'meta-note'));
   detail.append(extra);
  }else{
   detail.append(el('p',role(item)[1],'meta-archive-description'));
   if(item.duration)row(role(item)[0],sec(item.duration));
   row(t('cooldown'),sec(item.cooldown));
   detail.append(values,el('p',has?t('level')+' '+rec.level+' · '+t('copies')+' '+(rec.copies||0)+'/'+item.fuseCopies:t('empty')));
   progress(detail,rec?.copies||0,item.fuseCopies,item.name);
   const slots=el('div',null,'meta-slot-grid');slots.setAttribute('aria-label',t('slots'));
   (C().skillUnlockSectors||[]).forEach((unlock,index)=>{
    const id=a.skillSlots?.[index],skill=C().skills?.find(s=>s.id===id),isLocked=(m.offline?.cleared||legacy().cleared||0)<unlock;
    const b=button((index+1)+'. '+(isLocked?t('sector')+' '+unlock:skill?.name||t('emptySlot')),()=>{slot=index;if(isLocked)notify(t('sector')+' '+unlock+' · '+t('locked'));refresh();});
    b.setAttribute('aria-pressed',String(slot===index));slots.append(b);
   });
   detail.append(slots,actions,el('p',item.fuseCopies+' '+t('fusionNote'),'meta-note'));
  }
 }
 // Equipment never performs a hidden or bulk fusion. Protocols still
 // have their original separate bulk control below.
 body.append(detail,collection);
 const prices=C().summon?.[skillMode?'skill':type]||{};
 const [crateOne,crateTen]=({tr:['Sandık aç','10 sandık aç'],en:['Open crate','Open 10 crates'],
  de:['Kiste öffnen','10 Kisten öffnen'],es:['Abrir caja','Abrir 10 cajas']})[language]||['Open crate','Open 10 crates'];
 const single=footerAction((skillMode?t('summonOne'):crateOne)+' · '+n(prices.one),()=>action('summon',{type,count:1}),true);
 if(!skillMode){
  single.classList.add('archive-crate-open');
  single.prepend(stationSprite('delivery-archive-closed','archive-crate-open-icon',()=>itemArt('crate','#5e4a35')));
 }
 footerAction((skillMode?t('summonTen'):crateTen)+' · '+n(prices.ten),()=>action('summon',{type,count:10}));
 if(skillMode)footerAction(t('fuseAll'),()=>action('fuse',{type,id:null}));
 footerAction(t('probability'),probabilities);
}
const afkLabels={
 tr:{title:'AFK Kampı',name:'Çevrimdışı ikmal',resume:'Savaşa dön',menu:'Ana menüye dön',
 paused:'Savaş durdu. Döndüğünde aynı dalgadan devam edersin.',
 standby:'Kampı açık bırakman gerekmiyor.',
 note:'Sekmeden ayrılınca veya oyunu kapatınca ikmal başlar. Dalga, altın veya kristal kazanılmaz.',
 rate:'Parça / saat',available:'Toplanabilir parça',limit:'Bir ayrılışta en fazla',hour:'sa.',wave:'Dalga',
 first:'İlk sektörü tamamla; sonraki tam saatlerde ikmal birikir.',ready:'İkmal depoda. Toplamadan da oyuna dönebilirsin.',
 empty:'Henüz ikmal yok. Yalnızca tam saatler sayılır.',claim:'Parçaları topla',collected:'Depoya eklendi',supply:'AFK Kampını aç'},
 en:{title:'AFK Camp',name:'Offline supply',resume:'Return to battle',menu:'Return to main menu',
 paused:'Battle is paused. You will continue from the same wave.',
 standby:'You can safely close this screen.',
 note:'Supply accumulates while the tab is hidden or the game is closed. No wave progress, gold or crystals.',
 rate:'Parts / hour',available:'Parts ready to collect',limit:'Maximum per absence',hour:'hr',wave:'Wave',
 first:'Clear your first sector to earn supply for each full hour away.',ready:'Supply is ready. You can return to battle without collecting it.',
 empty:'No supply yet. Only full hours away count.',claim:'Collect parts',collected:'Added to storage',supply:'Open AFK Camp'},
 de:{title:'AFK-Lager',name:'Offline-Vorräte',resume:'Zurück in den Kampf',menu:'Zum Hauptmenü',
 paused:'Der Kampf pausiert. Du setzt dieselbe Welle fort.',
 standby:'Du kannst dieses Fenster schließen.',
 note:'Vorräte sammeln sich im Hintergrund oder bei geschlossenem Spiel. Keine Wellen, kein Gold und keine Kristalle.',
 rate:'Teile / Stunde',available:'Teile zum Abholen',limit:'Höchstens pro Abwesenheit',hour:'Std.',wave:'Welle',
 first:'Schließe den ersten Sektor ab. Jede volle Stunde Abwesenheit zählt.',ready:'Vorräte sind bereit. Du kannst sie später abholen.',
 empty:'Noch keine Vorräte. Nur volle Stunden zählen.',claim:'Teile abholen',collected:'Eingelagert',supply:'AFK-Lager öffnen'},
 es:{title:'Campamento AFK',name:'Suministros sin conexión',resume:'Volver al combate',menu:'Volver al menú',
 paused:'El combate está en pausa. Continuarás en la misma oleada.',
 standby:'Puedes cerrar esta pantalla.',
 note:'Los suministros se acumulan con la pestaña oculta o el juego cerrado. No avanzan oleadas ni dan oro o cristales.',
 rate:'Piezas / hora',available:'Piezas disponibles',limit:'Máximo por ausencia',hour:'h',wave:'Oleada',
 first:'Completa el primer sector para ganar suministros por cada hora completa fuera.',ready:'Hay suministros. Puedes volver sin recogerlos.',
 empty:'Aún no hay suministros. Solo cuentan las horas completas.',claim:'Recoger piezas',collected:'Guardadas en el almacén',supply:'Abrir campamento AFK'}
};
function campCopy(){
 const lang=typeof getGameLanguage==='function'?getGameLanguage():'tr';
 return afkLabels[lang]||afkLabels.tr;
}
function restoreCampDim(){
 if(!overlay?.classList.contains('meta-afk-dim')||overlay.open)return;
 overlay.classList.remove('meta-afk-dim');
 document.dispatchEvent(new Event('meta-camp-standby-change'));
 if(dialog?.open&&view==='camp')footer.querySelector('[data-afk-dim]')?.focus({preventScroll:true});
}
function showCampDim(){
 if(view!=='camp'||!dialog?.open||overlay?.open)return;
 const lang=typeof getGameLanguage==='function'?getGameLanguage():'tr';
 const [heading,note,back]=({
  tr:['Ekran karartıldı','Savaş durdu. Çevrimdışı ikmal için sekmeden ayrılabilir veya oyunu kapatabilirsin.','Kampa dön'],
  en:['Screen dimmed','Battle is paused. Leave the tab or close the game for offline supply.','Return to camp'],
  de:['Bildschirm abgedunkelt','Der Kampf pausiert. Für Offline-Vorräte wechsle den Tab oder schließe das Spiel.','Zurück ins Lager'],
  es:['Pantalla atenuada','El combate está en pausa. Cambia de pestaña o cierra el juego para recibir suministros.','Volver al campamento']
 })[lang]||['Screen dimmed','Battle is paused. Leave the tab or close the game for offline supply.','Return to camp'];
 const name=el('h2',heading);name.id='meta-overlay-title';
 const content=el('div',null,'afk-dim-content');
 const wake=button(back,closeOverlay,'afk-dim-wake');wake.dataset.afkDimWake='';
 content.append(name,el('p',note),wake);
 overlay.replaceChildren(content);
 overlay.classList.add('meta-afk-dim');
 overlay.showModal();push('overlay');
 document.dispatchEvent(new Event('meta-camp-standby-change'));
 wake.focus({preventScroll:true});
}
function renderAfkCamp(m){
 body.classList.add('meta-afk-camp');
 const copy=campCopy(),cfg=C().offline||{},pending=m.offline?.pending||0;
 const rate=Math.min(cfg.maxCleared||30,m.offline?.cleared||0);
 const inBattle=document.getElementById('mode-main-menu')?.classList.contains('menu-hidden')&&typeof game!=='undefined';
 const transmission=el('section',null,'afk-camp-transmission'),info=el('div',null,'afk-camp-info');
 const art=stationSprite('enkaz-yoldasi','afk-camp-beacon afk-scout',()=>itemArt('shield','#79c4ba'));
 if(inBattle)info.append(el('span',copy.wave+' '+n(game.wave),'afk-camp-signal'));
 info.append(el('h3',copy.name),el('p',inBattle?copy.paused:copy.standby));
 transmission.append(info,art);
 const readout=el('dl',null,'afk-camp-readout');readout.dataset.ready=String(pending>0);
 for(const [key,label,value] of [['pending',copy.available,n(pending)],['rate',copy.rate,n(rate)],['limit',copy.limit,n(cfg.maxHours||12)+' '+copy.hour]]){
  const item=el('div',null,key==='pending'?'afk-depot-balance':'afk-depot-rule');
  const output=el('dd',value);output.dataset.afkValue=key;
  item.append(el('dt',label),output);
  if(key==='pending')item.prepend(stationSprite('season-parts-matte','afk-depot-part-art',()=>itemArt('part','#d4bf91')));
  readout.append(item);
 }
 const note=el('div',null,'afk-camp-note');
 note.append(el('p',copy.note),el('p',lastCampClaim?copy.collected+': +'+n(lastCampClaim)+' '+t('parca'):pending?copy.ready:rate?copy.empty:copy.first,'afk-camp-state'));
 const status=note.lastElementChild;status.setAttribute('role','status');
 status.dataset.afkStatus=lastCampClaim?'claimed':pending?'ready':rate?'waiting':'locked';
 note.prepend(status);
 body.append(transmission,readout,note);
 const claim=button(copy.claim+' · '+n(pending),()=>{
  const result=action('offline');
  if(result?.ok){lastCampClaim=result.reward;refresh();footer.querySelector('[data-afk-return]')?.focus({preventScroll:true});}
 },pending?'meta-primary':'');
 claim.dataset.afkClaim='';claim.disabled=pending<=0;
 const back=button(inBattle?copy.resume:copy.menu,close,pending?'':'meta-primary');
 back.dataset.afkReturn='';
 footer.append(claim);
 if(inBattle&&lastCampClaim&&Object.values(legacy().owned||{}).some(level=>level>0)){
  const spend={tr:'Parçaları kullan',en:'Spend parts',de:'Teile einsetzen',es:'Usar piezas'};
  footer.append(button(spend[getGameLanguage()]||spend.tr,()=>R().route('gear')));
 }
 const dimLabel={tr:'Ekranı karart',en:'Dim screen',de:'Bildschirm abdunkeln',es:'Atenuar pantalla'};
 const dim=button(dimLabel[getGameLanguage()]||dimLabel.tr,showCampDim);
 dim.dataset.afkDim='';
 footer.append(dim,back);
}
const shopCopy={
 tr:{title:'Mağaza',line:'İstasyon pazarı',intro:'Arşivde oyun içi kristallerini kullan. Gerçek para ile satış açık değil.',available:'Oyun içi',locked:'Satışta değil',
  archive:['Ekipman sandığı','Sinyal Kristali ile açılır. Ücret ve olasılıkları Arşiv’de gör.','Arşiv’e git'],
  crystals:['Kristal paketleri','Paketler satışa açılmadı. Sinyal Kristali, Sonsuz Mod dalgalarından da kazanılır.'],
  pass:['Sezon Geçidi','Ücretsiz yol oynanarak ilerler. Premium ve 30/60/100 setlerini satış olmadan incele.','Geçidi incele'],
  outfits:['Kozmetikler','Tema, kule ve yoldaş görünümleri. Kazanılmış haklar korunur; ayrı paket satışı yok.','Setleri incele']},
 en:{title:'Shop',line:'Station market',intro:'Spend in-game crystals in the Archive. Real-money sales are off.',available:'In game',locked:'Not for sale',
  archive:['Equipment crate','Open with Signal Crystals. See prices and odds in the Archive.','Open Archive'],
  crystals:['Crystal packs','Packs are not on sale. Earn Signal Crystals by clearing Endless waves.'],
  pass:['Season Pass','Play to advance the free track. Preview Premium and its tier 30/60/100 sets without buying.','Preview pass'],
  outfits:['Cosmetics','Themes, towers and companions. Earned cosmetics stay yours; no separate packs are on sale.','Preview sets']},
 de:{title:'Shop',line:'Stationsmarkt',intro:'Verwende Spielkristalle im Archiv. Kein Echtgeldverkauf.',available:'Im Spiel',locked:'Nicht erhältlich',
  archive:['Ausrüstungskiste','Öffne sie mit Signalkristallen. Preise und Chancen stehen im Archiv.','Archiv öffnen'],
  crystals:['Kristallpakete','Nicht im Verkauf. Verdiene Signalkristalle in Endloswellen.'],
  pass:['Saisonpass','Spiele für die Gratisstufen. Sieh dir Premium und die Sets für 30/60/100 an.','Pass ansehen'],
  outfits:['Designs','Designs für Arena, Turm und Begleiter. Verdientes bleibt; keine Einzelpakete.','Sets ansehen']},
 es:{title:'Tienda',line:'Mercado de la estación',intro:'Usa cristales del juego en el Archivo. No hay ventas con dinero real.',available:'En el juego',locked:'No está a la venta',
  archive:['Cofre de equipo','Ábrelo con cristales de señal. Consulta el precio y las probabilidades en el Archivo.','Abrir Archivo'],
  crystals:['Paquetes de cristales','No están a la venta. Gana cristales de señal completando oleadas infinitas.'],
  pass:['Pase de temporada','Juega para avanzar en la ruta gratis. Previsualiza Prémium y los conjuntos 30/60/100 sin comprar.','Ver pase'],
  outfits:['Aspectos','Temas, torres y compañeros. Conservas lo ganado; no hay paquetes independientes.','Ver conjuntos']}
};
function shopWords(){
 const language=typeof getGameLanguage==='function'?getGameLanguage():'tr';
 return shopCopy[language]||shopCopy.en;
}
function renderShop(){
 const w=shopWords(),head=el('section',null,'meta-shop-intro'),grid=el('div',null,'meta-shop-grid');
 body.classList.add('meta-shop');
 const shopHeading=el('div',null,'meta-shop-heading');
 shopHeading.append(el('h3',w.line),el('p',w.intro));
 head.append(shopHeading);
 const offerings=[
  ['archive','delivery-archive-closed','archive',true],
  ['crystals','season-crystal-matte',null,false],
  ['pass','season-parts-matte','season',false],
  ['outfits','enkaz-yoldasi','sets',false]
 ];
 for(const [id,asset,route,available] of offerings){
  const [name,desc,cta]=w[id],tile=el('article',null,'meta-shop-card'),copy=el('div',null,'meta-shop-copy');
  tile.dataset.shopOffer=id;tile.dataset.shopState=available?'in-game':'unavailable';
  const preview=route==='season'||route==='sets';
  const previewLabel={tr:'Önizleme',en:'Preview',de:'Vorschau',es:'Vista previa'}[getGameLanguage()]||'Preview';
  const badge=el('span',available?w.available:preview?previewLabel:w.locked,'meta-shop-badge');
  if(available)tile.classList.add('meta-shop-feature');
  else if(preview)tile.classList.add('meta-shop-preview');
  copy.append(badge,el('h4',name),el('p',desc));
  if(route){
   const link=button(cta,()=>{open(route==='sets'?'season':route);body.scrollTop=0;if(route==='sets')showSeasonPreview();},available?'meta-primary':'');
   link.dataset.shopRoute=route;copy.append(link);
  }
  tile.append(stationSprite(asset,'meta-shop-art',()=>outlineGlyph({id,rarity:0},'equipment')),copy);
  if(available)head.append(tile);else grid.append(tile);
 }
 body.append(head,grid);
}
function renderSupply(m){
 body.classList.add('meta-cards');
 const pending=m.offline?.pending||0;
 const c=card(body,t('offlineTitle'),n(pending)+' '+t('parca'));
 c.classList.add('afk-supply-entry');
 c.prepend(stationSprite('delivery-archive-closed','afk-supply-crate-art',()=>itemArt('crate','#d4bb98')));
 c.append(el('p',t('offlineNote')));
 progress(c,pending,C().offline?.maxPending||360,t('offlineTitle'));
 const camp=button(campCopy().supply,()=>open('camp'));camp.dataset.openAfkCamp='';c.append(camp);
 const hasGear=Object.values(legacy().owned||{}).some(level=>level>0);
 const lang=typeof getGameLanguage==='function'?getGameLanguage():'tr';
 const [heading,equipped,fresh,gearLabel,towerLabel,bossLabel]=({
  tr:['Sıradaki hamle','Topladığın parçalarla ekipmanını geliştir, sonra akına dön.','Kuleyi güçlendir veya Boss Akını’nda ilk ekipmanını kazan.','Ekipmanı geliştir','Kuleyi yükselt','Boss Akını'],
  en:['Next move','Spend your collected parts on equipment, then return to the raid.','Upgrade your tower or win your first piece of gear in Boss Rush.','Upgrade equipment','Upgrade tower','Boss Rush'],
  de:['Nächster Zug','Verbessere deine Ausrüstung mit den gesammelten Teilen und kehre zum Angriff zurück.','Verbessere deinen Turm oder gewinne deine erste Ausrüstung im Boss-Angriff.','Ausrüstung verbessern','Turm verbessern','Boss-Angriff'],
  es:['Siguiente paso','Mejora tu equipo con las piezas recogidas y vuelve al asalto.','Mejora tu torre o consigue tu primer equipo en el asalto de jefes.','Mejorar equipo','Mejorar torre','Asalto de jefes']
 })[lang]||['Next move','Spend your collected parts on equipment, then return to the raid.','Upgrade your tower or win your first piece of gear in Boss Rush.','Upgrade equipment','Upgrade tower','Boss Rush'];
 const next=card(body,heading,hasGear?equipped:fresh);
 next.dataset.supplyNext='';
 next.append(button(hasGear?gearLabel:towerLabel,()=>R().route(hasGear?'gear':'upgrade'),'meta-primary'),
             button(bossLabel,()=>open('event')));
 const d=card(body,t('dailyTitle'),t('dailyNote'));
 d.append(el('p',t('dailyAuto')),el('strong',t('day')+' '+(m.streak?.day||0)),button(t('streak'),()=>open('streak')));
 const claim=button(t('offlineClaim')+' · '+n(pending)+' '+t('parca'),()=>action('offline'),'meta-primary');
 claim.dataset.supplyClaim='';
 claim.disabled=pending<=0;
 footer.append(claim);
}
function renderStreak(m){
 const cfg=C().daily||{},rewards=cfg.rewards||[],streak=m.streak||{};
 const total=streak.totalDays||0,day=streak.day||0;
 const key=window.MetaModel?.localDay?.(Date.now());
 const received=day>0&&streak.lastClaimDay===key;
 const celebrate=received&&celebratedDailyDay!==key&&!motionReduced();
 if(received)celebratedDailyDay=key;
 body.classList.add('meta-streak');
 const lang=typeof getGameLanguage==='function'?getGameLanguage():'tr';
 const [eyebrow,ready,pending,days,cycle]=({
  tr:['İSTASYON İKMALİ','İkmal kasası teslim edildi','Bugünün ikmali','günlük seri','İkmal döngüsü'],
  en:['STATION SUPPLY','Supply crate delivered','Today’s supply','day streak','Supply cycle'],
  de:['STATIONSVERSORGUNG','Vorratskiste geliefert','Heutige Versorgung','Tage in Serie','Versorgungszyklus'],
  es:['SUMINISTRO DE LA ESTACIÓN','Caja de suministros entregada','Suministro de hoy','días de racha','Ciclo de suministros']
 })[lang]||['STATION SUPPLY','Supply crate delivered','Today’s supply','day streak','Supply cycle'];
 const nextIndex=received?day-1:!day||key-streak.lastClaimDay>=cfg.resetGapDays?0:day%rewards.length;
 const tomorrow=received&&rewards.length?day%rewards.length:-1;
 const outlook=({
  tr:['Bugün otomatik eklendi.','Sonraki ikmal'],en:['Added automatically today.','Next supply'],
  de:['Heute automatisch hinzugefügt.','Nächster Vorrat'],es:['Añadido hoy automáticamente.','Próximo suministro']
 })[lang]||['Added automatically today.','Next supply'];
 const transmission=el('section',null,'streak-transmission');
 transmission.dataset.delivery=received?'delivered':'pending';
 if(celebrate)transmission.classList.add('is-new');
 const scene=el('div',null,'streak-scene');
 scene.setAttribute('aria-hidden','true');
 const scout=el('img',null,'streak-piko streak-scout');
 scout.src=window.FieldSurvey?.asset||'assets/operations/piko-supply.png';scout.alt='';scout.width=110;scout.height=110;
 scene.append(stationSprite('gunluk-odul-rozeti','streak-crate',()=>itemArt('crate','#f6c67f')),scout);
 const hero=el('div',null,'streak-hero');
 hero.append(el('span',eyebrow,'streak-kicker'),el('h3',received?ready:pending),el('p',received?outlook[0]:t('dailyAuto')));
 const loot=el('ul',null,'streak-loot');
 for(const [asset,label,amount,color] of [['part','parca',rewards[nextIndex],'#dcb084'],['crystal','kristal',cfg.kristal,'#79e5ff'],['credits','kredi',cfg.kredi,'#ffd27f']]){
  const row=el('li');row.style.setProperty('--loot-color',color);
  row.append(itemArt(asset,color,'streak-loot-art'),el('strong','+'+n(amount||0)),el('span',t(label)));
  loot.append(row);
 }
 transmission.append(hero,scene,loot);body.append(transmission);
 const schedule=el('section',null,'streak-schedule');
 schedule.setAttribute('aria-label',cycle);
 const header=el('div',null,'streak-schedule-header');
 header.append(el('span',cycle,'streak-cycle-title'),el('strong',total+' '+days,'streak-counter'));
 if([3,7,14,30].includes(total))header.append(el('span',t('milestone'),'streak-milestone'));
 const rail=el('ol',null,'streak-rail');
 rewards.forEach((count,index)=>{
  const tile=el('li',null,'streak-day');
  tile.dataset.state=index===nextIndex?'current':index===tomorrow?'upcoming':index<nextIndex?'past':'next';
  if(index===nextIndex)tile.setAttribute('aria-current','step');
  const dayLabel=t('day')+' '+(index+1);
  tile.append(el('span',received&&index===nextIndex?'✓ '+dayLabel:dayLabel),el('strong',n(count)));
  tile.setAttribute('aria-label',dayLabel+': '+n(count)+' '+t('parca')+(received&&index===nextIndex?' · '+t('claimed'):''));
  rail.append(tile);
 });
 schedule.append(header);
 if(tomorrow>=0){
  const next=el('p',null,'streak-outlook');
  next.dataset.streakNext=String(tomorrow+1);
  next.append(el('span',outlook[1]),el('strong',t('day')+' '+n(tomorrow+1)+' · +'+n(rewards[tomorrow])+' '+t('parca')));
  schedule.append(next);
 }
 schedule.append(rail);body.append(schedule);
 const freshBattle=total===1&&typeof game!=='undefined'&&game.wave===1&&
  game.upgrades?.damage===1&&game.upgrades?.maxHp===1&&document.body.classList.contains('meta-command-active');
 if(freshBattle){
  const lang=typeof getGameLanguage==='function'?getGameLanguage():'tr';
  const help=({
   tr:'İlk yükseltmeye bak',en:'See your first upgrade',de:'Erste Verbesserung ansehen',es:'Ver primera mejora'
  })[lang]||'See your first upgrade';
  footerAction(t('done'),close);
  footerAction(help,()=>R().route('upgrade'),true);
 }else footerAction(t('done'),close,true);

}
function renderField(){
 const atlas=window.FieldSurvey;
 if(!atlas||typeof game==='undefined')return;
 const lang=getGameLanguage(), words=atlas.labels(lang), wave=game.wave;
 const area=window.EndlessSectors?.describe(wave);
 const contacts=typeof enemies==='undefined'?[]:enemies.filter(e=>e.hp>0);
 const anomaly=window.TowerStationSystemsV14?.anomalyFor(wave,false);
 const hull=typeof tower==='undefined'?1:tower.hp/Math.max(1,tower.maxHp);
 const fog=atlas.fogBrief(wave,lang);
 const cue=fog?'fog':atlas.assess({boss:contacts.some(e=>e.type==='boss'),hull,contacts:contacts.length,anomaly:anomaly?.id});
 const nextBoss=window.EndlessSectors?.bossDuel(game,wave)===false&&Boolean(area?.bossWave);
 const raid=atlas.progress?.({wave,cleared:legacy().cleared,skipCurrent:nextBoss},lang);
 body.classList.add('field-survey');
 const hero=el('section',null,'field-survey-scene'),info=el('div'),sprite=el('img');
 sprite.src=atlas.asset;sprite.alt='';sprite.width=128;sprite.height=128;
 info.append(el('span',words.role,'streak-kicker'),el('h3',window.EndlessSectors?.label(area,lang)),el('p',words.wave+' '+wave));
 if(raid)info.append(el('span',raid.rankName,'scout-rank'));
 hero.append(info,sprite);
 const readout=el('section',null,'field-survey-readout');
 readout.dataset.cue=cue;
 const [headline,advice]=fog?[fog.title,fog.advice]:words.lines[cue];
 readout.append(itemArt(cue==='hull'?'armor':cue==='swarm'?'multishot':cue==='boss'?'shield':'range','#efbc74','field-survey-icon'));
 const brief=el('div');brief.append(el('span',fog?.when||words.local),el('h3',headline),el('p',advice));
 readout.append(brief);body.append(hero,readout);
 if(raid?.boss||raid?.next){
  const dossier=el('section',null,'scout-dossier');
  dossier.dataset.rank=String(raid.rank);
  if(raid.boss){
   const contact=el('div',null,'scout-contact');
   contact.append(el('strong',raid.boss.name),el('span',raid.boss.label+' · '+raid.boss.distance));
   dossier.append(contact);
   if(raid.boss.tactical){
    const tactics=el('details',null,'scout-tactics');
    tactics.append(el('summary',raid.boss.tactical.title),el('p',raid.boss.tactical.advice));
    dossier.append(tactics);
   }
  }
  if(raid.next){
   const lock=el('p',raid.next.name+' · '+raid.next.completed+'/'+raid.next.required+' · '+raid.next.text,'scout-rank-next');
   dossier.append(lock);
  }
  body.append(dossier);
 }
 footerAction(words.back,close);
 footerAction(cue==='fog'?words.range:words.workshop,()=>closeForRoute(()=>{
  const upgrade=(cue==='clear'?raid?.boss?.tactical?.upgrade:null)||{boss:'maxHp',hull:'maxHp',fog:'range',ion:'attackSpeed',swarm:'attackSpeed',gravity:'damage',clear:'damage'}[cue];
  if(document.body.classList.contains('meta-command-active'))window.MetaCommand?.inspectUpgrade(upgrade);
  else if(typeof isDrawerOpen!=='undefined'&&typeof toggleUpgradeDrawer==='function'){
   if(!isDrawerOpen)toggleUpgradeDrawer();
   switchTab(UPGRADE_DEFS[upgrade].category);
   document.getElementById('upg-btn-'+upgrade)?.scrollIntoView({block:'nearest'});
  }
 }),true);
}
const seasonWords={
 tr:{title:'Sinyal Sezonu',tier:'Kademe',parts:'parça',premium:'Premium',free:'Ücretsiz',rewards:'Sezon ödülü',view:'Geçide git',
  claim:'Ödülleri al',none:'Alınacak ödül yok',done:'Son kademe tamam',next:'Sonraki kademe',needed:'XP kaldı',current:'Kademe ilerlemesi',
  unclaimed:'Alınabilir',claimed:'Alındı',tierLock:'Kademe bekliyor',passLock:'Önizleme',empty:'Bu kademede ödül yok',tasks:'Görevler',gain:'Sonsuz Modda tamamlanan her dalga',
  earned:'ödül kademesi',carry:'Önceki geçitten kalan',noCheckout:'Premium şu anda satışta değil. Önceden açanların bu sezondaki hakkı korunur.',
  active:'Bu sezon Premium açık',skin:'kule kostümü',skins:['Bakır Röle','Yitik Ufuk Feneri']},
 en:{title:'Signal Season',tier:'Tier',parts:'parts',premium:'Premium',free:'Free',rewards:'Season rewards',view:'Back to pass',
  claim:'Collect rewards',none:'Nothing to collect',done:'Final tier complete',next:'Next tier',needed:'XP to go',current:'Tier progress',
  unclaimed:'Ready',claimed:'Collected',tierLock:'Tier not reached',passLock:'Preview',empty:'No reward at this tier',tasks:'Tasks',gain:'Each wave cleared in Endless Mode',
  earned:'reward tiers',carry:'Carried over from the previous pass',noCheckout:'Premium is not for sale now. Existing unlocks for this season are kept.',
  active:'Premium unlocked this season',skin:'tower skin',skins:['Copper Relay','Lost Horizon Beacon']},
 de:{title:'Signalsaison',tier:'Stufe',parts:'Teile',premium:'Premium',free:'Gratis',rewards:'Saisonbelohnungen',view:'Zum Pass',
  claim:'Abholen',none:'Nichts zum Abholen',done:'Letzte Stufe erreicht',next:'Nächste Stufe',needed:'XP fehlen',current:'Stufenfortschritt',
  unclaimed:'Bereit',claimed:'Abgeholt',tierLock:'Stufe fehlt',passLock:'Vorschau',empty:'Keine Belohnung auf dieser Stufe',tasks:'Aufgaben',gain:'Jede abgeschlossene Welle im Endlosmodus',
  earned:'Belohnungsstufen',carry:'Vom vorherigen Pass übernommen',noCheckout:'Premium wird derzeit nicht verkauft. Bestehende Freischaltungen dieser Saison bleiben erhalten.',
  active:'Premium für diese Saison frei',skin:'Turmdesign',skins:['Kupferrelais','Leuchtfeuer des verlorenen Horizonts']},
 es:{title:'Temporada de Señales',tier:'Nivel',parts:'piezas',premium:'Prémium',free:'Gratis',rewards:'Recompensas',view:'Volver al pase',
  claim:'Recoger premios',none:'Nada que recoger',done:'Último nivel completado',next:'Próximo nivel',needed:'XP restantes',current:'Progreso de nivel',
  unclaimed:'Disponible',claimed:'Recogido',tierLock:'Falta nivel',passLock:'Vista previa',empty:'Nivel sin recompensa',tasks:'Misiones',gain:'Por cada oleada completada en el modo infinito',
  earned:'niveles con premio',carry:'Transferido del pase anterior',noCheckout:'Prémium no está a la venta. Se conservan los desbloqueos de esta temporada.',
  active:'Prémium abierto esta temporada',skin:'aspecto de torre',skins:['Relé de cobre','Faro del Horizonte Perdido']}
};
const passSetWords={
 tr:{name:['Kül Hattı','Ayaz İstasyonu','Yitik Ufuk'],kind:{theme:'Tema',tower:'Kule',companion:'Yoldaş'},equip:'Seti tak',equipped:'Set takıldı',count:'görünüm'},
 en:{name:['Ash Line','Frost Station','Lost Horizon'],kind:{theme:'Theme',tower:'Tower',companion:'Companion'},equip:'Equip set',equipped:'Set equipped',count:'cosmetics'},
 es:{name:['Línea de ceniza','Estación helada','Horizonte perdido'],kind:{theme:'Tema',tower:'Torre',companion:'Compañero'},equip:'Equipar conjunto',equipped:'Conjunto equipado',count:'aspectos'},
 de:{name:['Aschelinie','Froststation','Verlorener Horizont'],kind:{theme:'Design',tower:'Turm',companion:'Begleiter'},equip:'Set anlegen',equipped:'Set angelegt',count:'Designs'}
};
const passRewardWords={
 tr:{crystals:'Kristal',crate:'Ekipman sandığı',boost:'2× Altın · 5 dk',boostCount:'kullanım',partsHint:'Parça, Sektör Ekipmanını geliştirmek için harcanır.',gear:'Sektör ekipmanı',open:'Sandık aç',start:'2× altın başlat',back:'Savaşa gir ve',active:'2× altın etkin',effect:'Düşman ve dalga ödülü altınını ikiye katlar. Süre başlatınca işler.'},
 en:{crystals:'Crystals',crate:'Equipment crate',boost:'2× Gold · 5 min',boostCount:'uses',partsHint:'Use parts to upgrade Sector Equipment.',gear:'Sector equipment',open:'Open crate',start:'Activate 2× gold',back:'Enter battle and',active:'2× gold active',effect:'Doubles gold from enemies and wave rewards. Time starts on activation.'},
 de:{crystals:'Kristalle',crate:'Ausrüstungskiste',boost:'2× Gold · 5 Min.',boostCount:'Anwendungen',partsHint:'Verwende Teile zum Aufwerten von Sektorausrüstung.',gear:'Sektorausrüstung',open:'Kiste öffnen',start:'2× Gold aktivieren',back:'Kampf starten und',active:'2× Gold aktiv',effect:'Verdoppelt Gold von Gegnern und Wellenbelohnungen. Die Zeit beginnt bei Aktivierung.'},
 es:{crystals:'Cristales',crate:'Cofre de equipo',boost:'2× Oro · 5 min',boostCount:'usos',partsHint:'Usa piezas para mejorar el equipo de sector.',gear:'Equipo de sector',open:'Abrir cofre',start:'Activar oro 2×',back:'Ir a la batalla y',active:'Oro 2× activo',effect:'Duplica el oro de enemigos y oleadas. El tiempo empieza al activarlo.'}
};
function passRewardText(r,words,rw,number){
 if(!r)return '';
 if(r.kind==='parts')return number(r.amount)+' '+words.parts;
 if(r.kind==='crystals')return number(r.amount)+' '+rw.crystals;
 if(r.kind==='boost'&&r.amount>1)return number(r.amount)+' '+rw.boostCount+' · '+rw.boost;
 return (r.amount>1?number(r.amount)+' × ':'')+rw[r.kind];
}
function passRewardBreakdown(summary,words,rw,sets,number){
 const line=Object.entries(summary.rewards).filter(([,amount])=>amount>0).map(([kind,amount])=>passRewardText({kind,amount},words,rw,number));
 if(summary.skins.length)line.push(number(summary.skins.length)+' '+sets.count);
 return line.join(' + ');
}
const passSetStyle={ash:{index:0,accent:'#f58c73'},frost:{index:1,accent:'#8bdbd8'},horizon:{index:2,accent:'#edc478'},salt:{accent:'#f0d7b2'},gully:{accent:'#a8ab73'},zenith:{accent:'#d996a8'}};
const passCalendarWords={
 tr:{season:'Sezon',end:'Bitiş',days:'gün kaldı',carry:'Önceki sezonun kalan ödülleri',preview:'Önizleme · başlangıç tarihi duyurulmadı',between:'Yeni sezon henüz başlamadı',late:'Son günler',auto:'Ödüller otomatik eklenir'},
 en:{season:'Season',end:'Ends',days:'days left',carry:'Rewards remaining from last season',preview:'Preview · start date not announced',between:'The new season has not started',late:'Final days',auto:'Rewards added automatically'},
 de:{season:'Saison',end:'Ende',days:'Tage verbleiben',carry:'Ausstehende Belohnungen der letzten Saison',preview:'Vorschau · Startdatum noch offen',between:'Die neue Saison hat noch nicht begonnen',late:'Letzte Tage',auto:'Belohnungen automatisch'},
 es:{season:'Temporada',end:'Termina',days:'días restantes',carry:'Recompensas pendientes de la última temporada',preview:'Vista previa · fecha de inicio sin anunciar',between:'La próxima temporada aún no ha comenzado',late:'Últimos días',auto:'Recompensas automáticas'}
};
function passSetName(c,sets){
 const index=passSetStyle[c.set]?.index;
 if(index!==undefined)return sets.name[index];
 const theme=THEME_DEFS['pass_theme_'+c.set];
 return theme?cosmeticName(theme):c.id;
}
function passCosmeticLabel(c,words){
 const lookup=c.kind==='theme'?(typeof THEME_DEFS!=='undefined'&&THEME_DEFS):c.kind==='companion'?(typeof COMPANION_SKIN_DATABASE!=='undefined'&&COMPANION_SKIN_DATABASE):(typeof SKIN_DATABASE!=='undefined'&&SKIN_DATABASE);
 const def=lookup?.[c.id];
 return def&&typeof cosmeticName==='function'?cosmeticName(def):c.track==='free'?words.skins[0]:words.skins[1];
}
const passSetPreviews=new Map();
function passSetPreview(group){
 const set=group[0].set,ids=Object.fromEntries(group.map(c=>[c.kind,c.id]));
 const preview=el('canvas',null,'meta-set-preview');preview.width=218;preview.height=84;
 preview.setAttribute('aria-hidden','true');
 const c=preview.getContext('2d');
 if(!c)return preview;
 let cached=passSetPreviews.get(set);
 if(!cached){
  cached=el('canvas');cached.width=preview.width;cached.height=preview.height;
  const art=cached.getContext('2d');
  if(!art||!window.TowerPremiumThemes?.draw(art,ids.theme,cached.width,cached.height))return preview;
  if(typeof drawCustomTowerSkin==='function'){
   art.save();art.translate(87,48);art.scale(.72,.72);
   drawCustomTowerSkin(art,ids.tower,-.55,0,1,0);
   art.restore();
  }
  art.save();art.translate(151,37);art.scale(.78,.78);
  window.TowerCompanionSkinsV17?.drawCompanion(art,ids.companion,'laserDrone',1,-.55,0);
  art.restore();
  passSetPreviews.set(set,cached);
 }
 c.drawImage(cached,0,0);
 return preview;
}
function passInfo(m,now=Date.now()){
 const config=C().season,language=typeof getGameLanguage==='function'?getGameLanguage():'tr',words=seasonWords[language]||seasonWords.tr;
 const summary=window.MetaModel.seasonSummary(m,now),s=summary.season,tier=summary.level,full=tier>=config.tiers;
 const step=full?config.xpPerTier:s.xp%config.xpPerTier;
 const number=value=>new Intl.NumberFormat(language).format(value||0);
 return {config,words,calendar:passCalendarWords[language]||passCalendarWords.tr,language,rw:passRewardWords[language]||passRewardWords.tr,sets:passSetWords[language]||passSetWords.tr,summary,s,tier,full,step,number};
}
function seasonRewardArt(key,color,cls='meta-item-art'){
 const painted={part:'season-parts-matte',crystal:'season-crystal-matte'}[key];
 return painted?stationSprite(painted,cls,()=>itemArt(key,color,'')):itemArt(key,color,cls);
}
function showSeasonPreview(){
 mount();if(overlay.open)return;
 const {words,sets,config,summary,number,calendar}=passInfo(state());
 const reward=el('article',null,'meta-season-feature');
 reward.append(seasonRewardArt('part','#e6b578','meta-season-emblem meta-painted-item'),el('h3',calendar.season+' '+number(summary.season.period)+' · '+number(config.tiers)));
 const table=el('dl',null,'meta-pass-preview-facts');
 for(const track of ['free','premium']){
  const cell=el('div'),rewards=summary.cosmetics.filter(c=>c.track===track&&(track==='free'||c.kind==='theme'));
  const count=window.MetaModel.seasonRewardCount(track,summary.season.period);
  cell.append(el('dt',words[track]),el('dd',number(count)+' / '+number(config.tiers)+' '+words.earned));
  for(const reward of rewards)cell.append(el('dd',words.tier+' '+reward.tier+' · '+(reward.set?passSetName(reward,sets):passCosmeticLabel(reward,words))));
  table.append(cell);
 }
 if(summary.valid)reward.append(table);
 reward.append(el('p',summary.season.premiumUnlocked?words.active:words.noCheckout,'meta-pass-notice'));
 popup(words.rewards,reward,[button(words.view,closeOverlay,'meta-primary')]);
 overlay.classList.add('meta-season-preview');
}
const nextFreePassCopy={tr:'Sıradaki ücretsiz ödül',en:'Next free reward',de:'Nächste Gratisbelohnung',es:'Próxima recompensa gratis'};
function nextFreePassReward(tier,config,period,cosmetics){
 for(let index=tier+1;index<=config.tiers;index++){
  const payout=window.MetaModel.seasonRewardAt('free',index,false,period);
  const cosmetic=cosmetics.find(c=>c.track==='free'&&c.tier===index);
  if(payout||cosmetic)return {index,payout,cosmetic};
 }
 return null;
}
function wearingPassSet(cosmetics){
 const active={theme:typeof activeOwnedTheme==='function'?activeOwnedTheme():null,
  tower:typeof activeOwnedTowerSkin==='function'?activeOwnedTowerSkin():null,
  companion:typeof activeOwnedCompanionSkin==='function'?activeOwnedCompanionSkin():null};
 return cosmetics.length===3&&cosmetics.every(c=>active[c.kind]===c.id);
}
function renderSeason(m){
 const {config,s,words,rw,sets,summary,tier,full,step,number,calendar,language}=passInfo(m);
 const header=el('section',null,'meta-season-summary'),copy=el('div',null,'meta-season-copy'),next=el('div',null,'meta-season-next');
 body.classList.add('meta-season-page');
 const end=summary.endsAt?new Intl.DateTimeFormat(language,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(summary.endsAt):'';
 const date=el('small',end?(summary.daysLeft<=7?calendar.late+' · ':'')+calendar.end+' '+end+' · '+number(summary.daysLeft)+' '+calendar.days:summary.phase==='preview'?calendar.preview:calendar.between);
 date.dataset.passCalendar='';date.dataset.period=String(s.period);date.dataset.days=String(summary.daysLeft);date.dataset.phase=summary.phase;
 copy.append(el('strong',calendar.season+' '+number(s.period)),el('span',words.tier+' '+tier+' / '+config.tiers),date);
 const nextTier=el('strong',full?words.done:words.next+' · '+words.tier+' '+(tier+1));
 const remaining=el('small',full?number(config.tiers)+' / '+number(config.tiers):number(step)+' / '+number(config.xpPerTier)+' XP · '+number(config.xpPerTier-step)+' '+words.needed);
 remaining.dataset.passXp='';
 next.append(nextTier,remaining);
 if(summary.valid){
  const reward=nextFreePassReward(tier,config,s.period,summary.cosmetics);
  if(reward){
   const label=nextFreePassCopy[language]||nextFreePassCopy.en;
   const text=reward.payout?passRewardText(reward.payout,words,rw,number):passCosmeticLabel(reward.cosmetic,words);
   const upcoming=el('small',label+' · '+words.tier+' '+number(reward.index)+' · '+text,'meta-pass-next-reward');
   upcoming.dataset.passNextReward=String(reward.index);
   const rewardKind={parts:'part',crystals:'crystal',crate:'crate',boost:'overload'}[reward.payout?.kind]||'shield';
   const reveal=el('div',null,'meta-pass-featured-reward');
   const icon=seasonRewardArt(rewardKind,'#ecd39b','meta-pass-featured-art');
   icon.setAttribute('aria-hidden','true');
   reveal.append(icon,upcoming);next.append(reveal);
  }
  const information=el('small',calendar.auto,'meta-pass-auto');
  information.dataset.passAuto='';next.append(information);
 }
 header.append(seasonRewardArt('part','#e6b578'),copy);
 if(summary.valid){header.append(next);progress(header,step,config.xpPerTier,words.current);}
 body.append(header);
 for(const {track,claimed,unlocked} of (summary.valid?summary.tracks:[])){
  const color=track==='free'?'#70d9d5':'#e6b578',row=el('section',null,'meta-season-row'),rail=el('div',null,'meta-track');
  const count=window.MetaModel.seasonRewardCount(track,s.period);
  const heading=el('div',null,'meta-pass-track-heading');
  heading.append(el('h3',words[track]),el('small',number(count)+' / '+number(config.tiers)));
  row.dataset.track=track;row.append(heading);
  rail.setAttribute('role','group');rail.setAttribute('aria-label',words[track]);rail.tabIndex=0;
  let anchor=null,upcoming=null,last=null;
  const byTier=new Map();
  for(const cosmetic of summary.cosmetics.filter(c=>c.track===track)){
   if(!byTier.has(cosmetic.tier))byTier.set(cosmetic.tier,[]);
   byTier.get(cosmetic.tier).push(cosmetic);
  }
  for(let i=1;i<=config.tiers;i++){
   const payout=window.MetaModel.seasonRewardAt(track,i,false,s.period),cosmetics=byTier.get(i)||[],set=cosmetics[0]?.set;
   const owned=cosmetics.every(c=>m.passSkins?.includes(c.id)),reward=!!payout||cosmetics.length>0;
   const key=!reward?'empty':i<=claimed&&owned?'claimed':!unlocked?'passLock':i<=tier?'unclaimed':'tierLock';
   const cell=el('article',null,'meta-reward-cell');
   const names=cosmetics.map(c=>passCosmeticLabel(c,words));
   cell.dataset.status=key;cell.dataset.tier=String(i);cell.dataset.claimed=String(key==='claimed');cell.dataset.ready=String(key==='unclaimed');cell.dataset.reward=String(reward);
   const rewardLabel=passRewardText(payout,words,rw,number);
   if(payout)cell.dataset.rewardKind=payout.kind;
   cell.setAttribute('aria-label',[words.tier+' '+i,rewardLabel,...names,words[key]].filter(Boolean).join(' · '));
   cell.append(el('small',String(i),'meta-reward-tier'));
   if(reward&&!set){
    const kind={parts:'part',crystals:'crystal',crate:'crate',boost:'overload'}[payout?.kind]||'shield';
    const rewardTint={crystals:'#9de9f7',crate:'#f1b884',boost:'#f7d67a'}[payout?.kind]||color;
    cell.append(seasonRewardArt(kind,rewardTint),el('strong',rewardLabel));
    if(payout?.kind==='parts')cell.title=rw.partsHint;
   }
   if(set){
    cell.dataset.passSet=set;
    cell.style.setProperty('--pass-set-accent',passSetStyle[set].accent);
    cell.append(passSetPreview(cosmetics),el('strong',passSetName(cosmetics[0],sets),'meta-set-title'),el('strong',rewardLabel));
    const pieces=el('ul',null,'meta-set-pieces');
    cosmetics.forEach((c,index)=>{
     const li=el('li',null);
     li.dataset.passCosmetic=c.id;
     li.append(el('small',sets.kind[c.kind]),el('span',names[index]));pieces.append(li);
    });
    cell.append(pieces);
    if(owned&&typeof equipPassSet==='function') {
     const mark=(use,active)=>{
      use.textContent=active?sets.equipped:sets.equip;
      use.setAttribute('aria-pressed',String(active));
     };
     const use=button(sets.equip,()=>{
      if(!equipPassSet(i,s.period))return;
      for(const item of rail.querySelectorAll('[data-equip-pass-set]'))mark(item,item===use);
      notify(sets.equipped);
     });
     mark(use,wearingPassSet(cosmetics));
     use.dataset.equipPassSet=String(i);cell.append(use);
    }
   } else if(cosmetics.length) {
    const name=el('span',names[0],'meta-pass-cosmetic');name.dataset.passCosmetic=cosmetics[0].id;cell.append(name);
   }
   cell.append(el('small',key==='empty'?'—':words[key],'meta-reward-state'));
   if(i===tier)cell.dataset.current='true';
   if(key==='unclaimed'&&!anchor)anchor=cell;
   if(i>tier&&!upcoming&&reward)upcoming=cell;
   last=cell;rail.append(cell);
  }
  row.append(rail);
  if(track==='premium'){
   const jumps=el('div',null,'meta-pass-set-jumps');
   for(const [level,group] of byTier){
    if(!group[0]?.set)continue;
    const choice=button(String(level)+' · '+passSetName(group[0],sets),()=>{
     const cell=rail.querySelector('[data-tier="'+level+'"]');
     if(cell)rail.scrollLeft=cell.offsetLeft;
    });
    choice.dataset.passJump=String(level);jumps.append(choice);
   }
   row.append(jumps);
  }
  body.append(row);
  requestAnimationFrame(()=>{if(rail.isConnected)rail.scrollLeft=Math.max(0,(anchor||upcoming||last)?.offsetLeft||0);});
 }
 const claimable=summary.ready||summary.skins.length>0||summary.carryReady;
 const claimBreakdown=passRewardBreakdown(summary,words,rw,sets,number);
 const stock=m.passStock||{},boostActive=window.MetaModel.passGoldMultiplier(m)===2;
 const tools=el('section',null,'meta-pass-rewards-guide');
 tools.append(el('p',rw.partsHint),button(rw.gear,()=>R()?.route?.('gear')));
 if(stock.crate>0){
  const open=button(rw.open+' · '+number(stock.crate),()=>action('seasonCrate'));
  open.dataset.passCrate='';tools.append(open);
 }
 if(stock.boost>0||boostActive){
  const inBattle=R()?.inEndlessBattle?.();
  const label=boostActive?rw.active+' · '+Math.max(1,Math.ceil((stock.goldUntil-Date.now())/60000))+' '+t('minutes'):rw.start+' · '+number(stock.boost);
  const activate=button(inBattle||boostActive?label:rw.back+' '+label,()=>{
   if(!R()?.inEndlessBattle?.()){
    closeForRoute(()=>{
     if(typeof enterGameMode==='function')enterGameMode('endless');
     const r=R()?.action('seasonGold');
     if(r?.message&&typeof showToast==='function')showToast(r.message);
    });
    return;
   }
   const result=action('seasonGold');
   if(result?.ok)close();
  });
  activate.dataset.passBoost='';activate.disabled=boostActive;activate.title=rw.effect;
  tools.append(activate,el('p',rw.effect));
 }
 body.append(tools);
 const claim=button(claimable?words.claim:words.none,()=>{
  const claimed=action('seasonClaim',{period:summary.current});
  if(claimed?.ok)footer.querySelector('[data-pass-preview]')?.focus({preventScroll:true});
 },claimable?'meta-primary':'');
 claim.dataset.passClaim='';claim.disabled=!claimable;footer.append(claim);
 if(claimBreakdown)body.append(el('p',words.unclaimed+' · '+claimBreakdown,'meta-pass-notice'));
 if(Object.values(m.passCarry||{}).some(Boolean))body.append(el('p',calendar.carry,'meta-pass-notice'));
 const carry=s.legacyFreeCarry+(s.premiumUnlocked?s.legacyPremiumCarry:0);
 if(carry>0)body.append(el('p',words.carry+': '+number(carry)+' '+words.parts,'meta-pass-notice'));
 body.append(el('p',s.premiumUnlocked?words.active:words.noCheckout,'meta-pass-notice'));
 if(summary.valid)body.append(el('p',words.gain+': +'+number(C().waveRewards.xp)+' XP','meta-pass-notice'));
 const preview=button(words.rewards,showSeasonPreview);preview.dataset.passPreview='';footer.append(preview);
 footerAction(words.tasks,()=>R()?.route?.('tasks'));
}
function renderReturn(m){const r=m.returnEvent||{};if(!r.startedAt){body.append(el('h3',t('returnTitle')),el('p',t('returnInactive')));return;}if(Date.now()>=r.endsAt){body.append(el('h3',t('expired')));return;}body.classList.add('meta-return');const days=el('nav',null,'meta-days');days.setAttribute('aria-label',t('day'));for(let d=1;d<=7;d++){const b=button(t('day')+' '+d,()=>{returnDay=d;refresh();});b.setAttribute('aria-pressed',String(d===returnDay));days.append(b);}const content=el('div',null,'meta-return-content');content.append(el('h3',t('returnTitle')),el('p',t('returnNote')+' '+t('expires')+' '+remaining(r.endsAt)));const list=el('div',null,'meta-cards');for(const task of C().returnEvent?.tasks||[]){const key=returnDay+':'+task.id,claimed=!!r.tasks?.[key],count=Math.max(0,(m.progress?.[task.id==='login'?'logins':task.id]||0)-(r.baseline?.[task.id==='login'?'logins':task.id]||0)),target=task.target*returnDay,c=card(list,t(task.id),(task.reward||0)+' '+t('parca'));progress(c,Math.min(target,count),target,t(task.id));c.append(el('p',Math.min(target,count)+' / '+target),button(claimed?t('claimed'):t('claim'),()=>action('returnClaim',{day:returnDay,task:task.id})),button(t('go'),()=>{const target={login:'supply',waves:'battle',bosses:'boss',summons:'archive',fusions:'archive'}[task.id];if(R()?.route)R().route(target);else open(target);}));}content.append(list);body.append(days,content);}
function renderNotices(){body.classList.add('meta-cards','meta-notices');for(const notice of radioNotices()){const c=card(body,notice.title,notice.body);const kind=notice.type||'yenilik';c.dataset.category=kind;c.prepend(itemArt(({sezon:'part',odul:'crate',guncelleme:'overload',etkinlik:'ark',yenilik:'signal'})[kind]||'signal',({sezon:'#e6b578',odul:'#83d6b3',guncelleme:'#90b8eb',etkinlik:'#d59bed'})[kind]||'#70d9d5','meta-notice-art'));c.dataset.read=String(state().seenNotices?.[notice.id]===true);if(notice.detail)c.append(button(t('noticeDetails'),()=>{R().action('noticeSeen',{id:notice.id});popup(notice.title,el('p',notice.detail));}));if(notice.action?.route)c.append(button(t('go'),()=>R().route(notice.action.route)));}footerAction(t('done'),close,true);}
function renderEvent(){
 const locale=document.documentElement.lang||'tr';
 const words=({
  tr:['Günün akını','Bugünün rakibi','Akın sürüyor','Bugünkü akın bitti','Sonraki akın','Yeni rakip','Akına gir','Ana menüye dön','Savaşa dön'],
  en:['Daily Boss Raid','Open today','Raid in progress','Today’s raid is over','Next raid','Resets','Start raid','Return to menu','Return to battle'],
  de:['Täglicher Bossangriff','Heute offen','Angriff läuft','Heutiger Angriff beendet','Nächster Angriff','Wechsel','Angriff starten','Zum Menü','Zum Kampf'],
  es:['Incursión diaria','Disponible hoy','Incursión en curso','Incursión de hoy terminada','Próxima incursión','Se renueva','Iniciar incursión','Volver al menú','Volver al combate']
 })[locale]||['Daily Boss Raid','Open today','Raid in progress','Today’s raid is over','Next raid','Resets','Start raid','Return to menu','Return to battle'];
 title.textContent = words[0];
 const event=R().eventBriefing(),challenge=window.EndlessBossRush.challenge(event.day),art=el('div',null,'meta-event-art'),portrait=el('div',null,'meta-boss-portrait');
 body.dataset.eventDay=String(event.day);
 const phase=event.result?'closed':event.fight?'fighting':'open';
 const sheet=el('section',null,'meta-event-sheet');
 sheet.dataset.phase=phase;
 const reset=new Date(event.endsAt);
 const time=el('time',new Intl.DateTimeFormat(locale,{hour:'2-digit',minute:'2-digit'}).format(reset));
 time.dateTime=reset.toISOString();
 const schedule=el('p',null,'meta-event-schedule');
 schedule.append(document.createTextNode((event.result?words[4]:words[5])+' · '),time);
 const bossId=({0:'tank_boss',6:'ranged_boss',12:'frost_boss',18:'leviathan'})[challenge.item]||'tank_boss';
 portrait.setAttribute('role','img');portrait.setAttribute('aria-label',event.boss);portrait.dataset.boss=bossId;
 const img=el('img');
 const fieldStudy=bossId==='leviathan'&&phase!=='fighting';
 if(fieldStudy)art.dataset.fieldStudy='';
 img.src=fieldStudy?'assets/operations/leviathan-field-paint.webp':bossId==='tank_boss'?'assets/enemies/v17/tank_boss/body.webp':'assets/enemies/v17/studio/'+bossId+'.webp';
 img.alt='';portrait.append(img);
 art.append(portrait);
 body.classList.add('meta-event');body.append(sheet);sheet.append(art);
 const intro=({tr:bossId==='leviathan'?'Röle sustu. Leviathan’ı tuz düzlüğünde gördüler.':'Düşmanın hamlesine göre kalkan kur ya da ateş et.',en:'Read the boss: raise your shield or fire.',de:'Lies den Angriff: Schild heben oder feuern.',es:'Lee el ataque: levanta el escudo o dispara.'})[locale]||t('bossNote');
 const briefing=card(sheet,event.boss,phase==='open'?intro:'');briefing.classList.add('meta-boss-briefing');
 briefing.prepend(el('small',event.result?words[3]:event.fight?words[2]:words[1],'meta-event-status'));
 const reward=el('div',null,'meta-boss-reward');
 const rewardLine=el('p',(locale==='tr'?'Kazanırsan: ':t('eventReward')+' · ')+event.reward);
 const rewardMark=seasonRewardArt('part','#d5b684','meta-event-reward-mark');rewardMark.setAttribute('aria-hidden','true');
 reward.append(rewardMark,rewardLine);
 if (!event.result) briefing.append(reward);
 if (phase!=='fighting') briefing.append(schedule);
 if (event.result) {
  const recap=el('p',t(event.result==='won'?'eventWon':'eventLost'),'meta-event-recap');
  recap.dataset.result=event.result;
  briefing.querySelector('.meta-event-schedule').before(recap);
  footerAction(R().inEndlessBattle()?words[8]:words[7], close, true);
 } else if (event.fight) {
  const {hp, step, feedback} = event.fight;
  const cue = el('div', null, 'meta-raid-cue');
  cue.dataset.cue = event.cue;
  cue.setAttribute('role', 'status');
  const cues=({
   tr:['Gövde','Hamle','Boss saldırıya hazırlanıyor','Boss’un zırhı açık','Hasarı engellemek için kalkan kur.','Açıklıktan yararlanmak için ateş et.','Kalkan kur','Ateş et'],
   en:['Hull','Move','The boss is preparing an attack','The boss’s armor is open','Raise your shield to block the hit.','Fire while the armor is open.','Raise shield','Fire'],
   de:['Hülle','Zug','Der Boss bereitet einen Angriff vor','Die Panzerung ist offen','Hebe den Schild, um den Treffer zu blocken.','Feuere, solange die Panzerung offen ist.','Schild heben','Feuern'],
   es:['Casco','Turno','El jefe prepara un ataque','El blindaje del jefe está abierto','Levanta el escudo para bloquear el golpe.','Dispara mientras el blindaje esté abierto.','Levantar escudo','Disparar']
  })[locale]||['Hull','Move','The boss is preparing an attack','The boss’s armor is open','Raise your shield to block the hit.','Fire while the armor is open.','Raise shield','Fire'];
  const guarding=event.cue==='guard';
  cue.append(
   el('small', cues[0]+' '+hp+'/2 · '+cues[1]+' '+(step+1)+'/'+event.turns),
   el('strong', cues[guarding?2:3]),
   el('span', cues[guarding?4:5])
  );
  body.classList.add('meta-raid-active');
  reward.before(cue);
  if (feedback) briefing.append(el('p', feedback));
  for (const [move, label] of [['guard',cues[6]],['strike',cues[7]]]) {
   const action = button(label, () => {
    const result = window.EndlessOperations.raidMove(event.day, move);
    refresh();
    if (!result.ok) notify(result.message);
   }, 'meta-raid-move');
   action.dataset.move = move;
   footer.append(action);
  }
 } else {
  footerAction(words[6], () => R().startEvent(event.day), true);
 }
}
function renderMenu(){body.classList.add('meta-cards');
const meta=state();
const level=meta.creditLevel||0;
const upgrade=card(body,t('creditUpgrade'),t('level')+' '+level+' · +'+(level*C().creditUpgrade.damagePerLevel*100).toLocaleString('tr-TR')+'%');
upgrade.append(button(level>=C().creditUpgrade.maxLevel?t('maxLevel'):t('upgrade')+' · '+n(R().creditCost(level))+' '+t('kredi'),()=>action('creditUpgrade')));

const controls=card(body,t('battleControls'),'');
controls.append(button(t('settings'),()=>closeForRoute(openSettingsModal)),button(t('workshop'),()=>closeForRoute(()=>{if(!isDrawerOpen)toggleUpgradeDrawer();})),button(t('mainMenu'),()=>R()?.route?.('main')));
for(const v of ['archive','shop','supply','streak','season','return','event','notice']){const label=v==='shop'?shopWords().title:t(v);const c=card(body,label,'');c.append(button(label,()=>open(v)));}}
// Radio cards stay outside the modal layer and never change pause state.
let radioQueue,radioCard,radioBadge,radioId='',radioOwner='',radioTimer;
const radioHistory=new Map();
function welcomeRadio(now){
 const cfg=C(), lang=typeof getGameLanguage==='function'?getGameLanguage():'tr';
 const labels=({
  tr:['Günlük ikmal alındı','Uzak ikmal hazır','Dönüş protokolü','Parça','Kristal','Kredi','Dönüş görevleri hazır.'],
  en:['Daily supply received','Offline supply ready','Return protocol','Parts','Crystals','Credits','Return tasks are ready.'],
  de:['Tagesvorrat erhalten','Offline-Vorrat bereit','Rückkehrprotokoll','Teile','Kristalle','Credits','Rückkehraufgaben sind bereit.'],
  es:['Suministro diario recibido','Suministro sin conexión','Protocolo de regreso','Piezas','Cristales','Créditos','Las tareas de regreso están listas.']
 })[lang]||['Daily supply received','Offline supply ready','Return protocol','Parts','Crystals','Credits','Return tasks are ready.'];
 return MetaModel.welcomeSignals(state(),now).map(s=>({...s,welcome:true,type:'odul',
  title:labels[s.kind==='daily'?0:s.kind==='offline'?1:2],
  body:s.kind==='daily'?'+'+s.amount+' '+labels[3]+' · '+cfg.daily.kristal+' '+labels[4]+' · '+cfg.daily.kredi+' '+labels[5]
   :s.kind==='offline'?s.amount+' '+labels[3]:labels[6],
  action:{route:s.kind==='daily'?'streak':s.kind==='offline'?'supply':'return'}
 }));
}
function radioNotices(now=Date.now(), welcome=welcomeRadio(now)){
 return [...new Map([...welcome,...(window.MetaNotices||[]),...radioHistory.values()].map(n=>[n.id,n])).values()]
  .filter(n=>MetaModel.noticeEligible(n,now,window.MetaBuild||2));
}
function radioBusy(){
 const legacyDrawer=document.getElementById('upgrade-drawer');
 const settings=document.getElementById('settings-modal'),cinema=document.getElementById('boss-cinema-v15'),moment=document.getElementById('battle-moment');
 return document.hidden||!!(legacyDrawer&&!legacyDrawer.classList.contains('-translate-x-full'))||document.body.classList.contains('command-workshop-open')||document.body.dataset.gameMode==='story'||document.getElementById('story-mode-screen')?.getAttribute('aria-hidden')==='false'||
 !document.getElementById('mode-main-menu')?.classList.contains('menu-hidden')||!!document.querySelector('dialog[open]')||
 !!(settings&&!settings.classList.contains('hidden'))||!!(moment?.classList.contains('is-visible')&&['boss','bossKill','clear','loss','defeat'].includes(moment.dataset.kind))||!!(cinema&&Number(getComputedStyle(cinema).opacity)>.05)||
 (typeof isDefeated!=='undefined'&&isDefeated)||
 (typeof isEndlessBossDuel==='function'&&isEndlessBossDuel())||
 (typeof isBossPreparationWave==='function'&&isBossPreparationWave());
}
function radioTick(){
 if(!R())return;
 motionReduced();
 const account=typeof currentUser!=='undefined'&&currentUser?.uid||'guest';
 if(!radioQueue||account!==radioOwner){radioOwner=account;radioQueue=MetaModel.createNoticeQueue(state().seenNotices,window.MetaBuild||2);radioHistory.clear();radioId='';}
 const now=Date.now(),welcome=welcomeRadio(now),available=new Set(welcome.map(n=>n.id));
 // Patch notes belong in the radio inbox, not on top of the battlefield.
 for(const notice of radioNotices(now,welcome)){
  if(notice.type!=='guncelleme'&&notice.type!=='yenilik')radioQueue.enqueue(notice,now);
 }
 const meta=state();
 if(window.MetaModel.needsSeasonSync(meta,now))R().action('seasonSync');
 if(dialog?.open&&view==='event'&&body.dataset.eventDay!==String(MetaModel.localDay(now)))refresh();
 const dates=body?.querySelector('[data-pass-calendar]'),pass=passInfo(state(),now);
 if(dialog?.open&&view==='season'&&dates&&(dates.dataset.days!==String(pass.summary.daysLeft)||dates.dataset.phase!==pass.summary.phase))refresh();
 if(pass.summary.ready||pass.summary.skins.length){
  const amount=passRewardBreakdown(pass.summary,pass.words,pass.rw,pass.sets,pass.number);
  const notice={id:'season-v2:'+pass.s.period+':'+pass.tier+':'+pass.summary.skins.length,type:'sezon',welcome:true,title:pass.words.title+' · '+pass.words.unclaimed,body:amount,action:{route:'season'}};
  available.add(notice.id);
  if(radioQueue.enqueue(notice))radioHistory.set(notice.id,notice);
 }
 const entry=radioQueue.tick(now,radioBusy(),n=>!n.welcome||available.has(n.id));
 if(!radioCard){radioCard=el('aside',null,'meta-radio-card');radioCard.id='meta-radio';radioCard.setAttribute('aria-live','polite');let start=0;radioCard.addEventListener('pointerdown',e=>start=e.clientX);radioCard.addEventListener('pointerup',e=>{if(e.clientX-start>50){radioQueue.dismiss(Date.now());radioTick();}});radioBadge=button('',()=>open('notice'),'meta-radio-badge');radioBadge.setAttribute('aria-label',t('radioTitle'));document.body.append(radioCard,radioBadge);}
 const rail=document.getElementById('meta-command-rail');if(rail&&radioBadge.parentElement!==rail)rail.append(radioBadge);radioCard.hidden=!entry;radioBadge.hidden=radioBusy()||!rail;radioBadge.textContent='◉ '+radioNotices(now,welcome).filter(n=>!state().seenNotices?.[n.id]).length;
 if(entry&&radioId!==entry.id){radioId=entry.id;R().action('noticeSeen',{id:entry.id});const copy=el('div');copy.append(el('strong',entry.title.slice(0,28)),el('p',entry.body.slice(0,60)));radioCard.replaceChildren(copy,button(t('radioView'),()=>{radioQueue.dismiss(Date.now());radioTick();if(entry.type==='sezon'){open('season');showSeasonPreview();}else R().route(entry.action?.route||'notice');}));}
 if(!entry)radioId='';
}
let radioReady=false;
function syncRadio(){
 if(!radioReady)return;
 if(document.hidden||(overlay?.open&&overlay.classList.contains('meta-afk-dim'))){
  if(radioTimer){clearInterval(radioTimer);radioTimer=null;}
 }else if(!radioTimer)radioTimer=setInterval(radioTick,250);
}
document.addEventListener('meta-camp-standby-change',syncRadio);
document.addEventListener('visibilitychange',syncRadio);
window.MetaUI=Object.freeze({open,close,closeForRoute,notify,refresh,showResults,showSeasonPreview});document.addEventListener('meta-runtime-ready',()=>{mount();refresh();radioReady=true;syncRadio();});document.addEventListener('meta-state-changed',refresh);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
