/* Boss V15 presentation: bounded, nonblocking, Endless-only HUD events. */
(function(w){
'use strict';
if(w.TowerBossCinemaV15)return;
const NAMES={tank_boss:['TİTAN','TITAN'],ranged_boss:['TOPÇU','ARTILLERY'],speed_boss:['GÖLGE','PHANTOM'],frost_boss:['KRİYO','CRYO'],leviathan:['LEVİATHAN','LEVIATHAN']};
let host=null,timer=null,token=0,enabled=true,lastCue=null;
const english=()=>{try{return typeof getGameLanguage==='function'&&getGameLanguage()==='en';}catch(_){return false;}};
const label=(tr,en)=>english()?en:tr;
function mount(){if(!w.document?.body)return null;if(host?.isConnected)return host;host=w.document.createElement('div');host.id='boss-cinema-v15';host.setAttribute('role','status');host.setAttribute('aria-live','polite');host.dataset.active='false';w.document.body.appendChild(host);return host;}
function cue(type,phase){
 if(!enabled||!NAMES[type]||![1,2,3].includes(phase))return false;
 try{if(w.document?.body?.dataset?.gameMode==='story')return false;if(typeof GameModeRuntime!=='undefined'&&(GameModeRuntime.isStoryActive()||GameModeRuntime.isIsolatedStoryRuntime()))return false;}catch(_){return false;}
 if(lastCue&&lastCue.type===type&&lastCue.phase===phase&&host?.style?.opacity==='1')return false;
 const node=mount();if(!node)return false;
 const name=NAMES[type],title=phase===1?label('TEHDİT ALGILANDI','THREAT DETECTED'):phase===2?label('İKİNCİ EVRE','SECOND PHASE'):label('SON EVRE','FINAL PHASE');
 const TACTICS={tank_boss:[['Zırh güçleniyor · Menzil düşebilir','Armor strengthens · Range may drop'],['Alan baskısı artıyor','Area pressure intensifies']],ranged_boss:[['Kule atışları kesintiye uğrayabilir','Tower fire may be jammed'],['Sinyal darbeleri tekrarlanacak','Signal pulses will repeat']],speed_boss:[['Atılma aralıkları kısalıyor','Dash intervals shorten'],['Hızlı atılmalara dikkat','Watch for rapid dashes']],frost_boss:[['Soğuk alanı menzili daraltabilir','Cold field may reduce range'],['Buz baskısı güçleniyor','Cryo pressure intensifies']],leviathan:[['Sinyal bozucu etkin','Signal jammer active'],['Güçlü bozucu darbeler geliyor','Strong jamming pulses incoming']]};
 const tactic=TACTICS[type]?.[phase===3?1:0];
 const subtitle=phase===1?label('Savunma düzenini koru','Hold your defenses'):tactic?label(...tactic):label('Kritik tehdit','Critical threat');
 const piko=w.TowerPikoV3?.battleCue(phase===1?'boss':'phase',phase,english()?'en':'tr');
 node.textContent=title+' · '+name[english()?1:0]+' — '+subtitle+(piko?' | PIKO: '+piko:'');
 lastCue={type,phase};
 node.dataset.phase=String(phase);
 node.dataset.boss=type;
 const reduced=!!(w.Fx?.settings?.().reduced||w.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
 node.style.transition=reduced?'none':'opacity .22s';
 node.dataset.active='true';
 node.style.opacity='1';
 if(phase>1){
  const opening=w.document.getElementById?.('battle-moment');
  if(opening?.dataset.duelOpening==='true')opening.classList.remove('is-visible');
 }
 if(timer)w.clearTimeout(timer);const id=++token;
 timer=w.setTimeout(()=>{if(id===token)hide();},phase===1?2400:1900);
 return true;
}
function hide(){if(host){host.dataset.active='false';host.style.opacity='0';}}
function setEnabled(value){enabled=!!value;if(!enabled)dismiss();return enabled;}
function dismiss(){lastCue=null;token++;if(timer)w.clearTimeout(timer);timer=null;hide();}
function state(){return {enabled,phase:host?.dataset.phase||null,boss:host?.dataset.boss||null};}
function resetEncounter(){dismiss();if(host){delete host.dataset.phase;delete host.dataset.boss;}}
w.TowerBossCinemaV15=Object.freeze({cue,setEnabled,dismiss,resetEncounter,state});
})(window);
