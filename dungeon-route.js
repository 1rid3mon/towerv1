/* Full-viewport expedition catalogue. Practice remains an isolated, non-paying route. */
(function(){
 'use strict';
 let route,origin,destination=null;
 const translations={
 tr:['Saha seferleri','Kör Röle','Bakım koridoru','Kum haznesi','Ana röle','Rota dosyası','Dış istasyonun üç odasında Kum Nöbetçisi’ni savun; son odada Kör Röle’yi sustur.','Ücretsiz prova','Bu prova ödül vermez; ana kayıt değişmez.','Provaya gir','Geri','Zindandan çık'],
 en:['Field expeditions','Blind Relay','Service hall','Sand reservoir','Main relay','Route briefing','Defend the Sand Scout across three station rooms and shut down the Blind Relay.','Free practice','Practice grants no rewards and leaves your main save untouched.','Enter practice','Back','Leave dungeons'],
 de:['Feldexpeditionen','Blindrelais','Wartungsgang','Sandbecken','Hauptrelais','Einsatzbesprechung','Verteidige den Sandspäher in drei Räumen und schalte das Blindrelais aus.','Kostenlose Übung','Die Übung gibt keine Belohnung und ändert deinen Spielstand nicht.','Übung starten','Zurück','Verlies verlassen'],
 es:['Expediciones','Relé ciego','Pasillo técnico','Depósito de arena','Relé principal','Informe de ruta','Defiende al Explorador de Arena en tres salas y desactiva el Relé Ciego.','Práctica gratuita','La práctica no da premios ni modifica tu partida principal.','Iniciar práctica','Volver','Salir de las mazmorras']
 };
 const fieldLabels={tr:['Sahaya in','Eski prova'],en:['Deploy','Legacy trial'],de:['Einsatz starten','Ältere Übung'],es:['Entrar en combate','Prueba anterior']};
 const $=s=>route.querySelector(s);
 function show(detail){
  route.dataset.view=detail?'brief':'catalogue';
  $('[data-pane=catalogue]').hidden=detail;
  $('[data-pane=brief]').hidden=!detail;
  const action=detail?(route.dataset.pilot==='ready'?'pilot':'field'):'inspect';
  $('[data-act='+action+']').focus({preventScroll:true});
 }
 function back(){
  if(!route?.open)return false;
  if(route.dataset.view==='brief')show(false);else route.close();
  return true;
 }
 function mount(){
  if(route)return;
  route=document.createElement('dialog');
  route.id='dungeon-route';route.setAttribute('aria-labelledby','dungeon-route-title');
  route.innerHTML='<div class="dr-top"><h2 id="dungeon-route-title"></h2><button type="button" data-act="close">×</button></div><div class="dr-body"><div class="dr-sheet"><img class="dr-scene" src="assets/dungeon/relay-route-cover.webp" width="528" height="297" alt=""><section data-pane="catalogue"><h3 data-t="1"></h3><ol><li data-t="2"></li><li data-t="3"></li><li data-t="4"></li></ol><button type="button" data-act="inspect" data-t="5"></button></section><section data-pane="brief" hidden><h3 data-t="7"></h3><p data-t="6"></p><p data-t="8"></p><p class="dr-preview-note" data-preview-note hidden></p><div class="dr-actions"><button type="button" data-act="back" data-t="10"></button><button type="button" data-act="field"></button><button type="button" data-act="start" class="dr-old" data-t="9"></button><button type="button" data-act="pilot" class="dr-old" hidden>Yeni Kör Röle · Önizleme</button></div></section></div></div>';
  route.addEventListener('click',event=>{
   const button=event.target.closest('button');if(!button)return;
   switch(button.dataset.act){
    case 'close':route.close();break;
    case 'inspect':show(true);break;
    case 'back':back();break;
    case 'start':destination='trial';route.close();break;
    case 'field':destination='field';route.close();break;
    case 'pilot':destination='pilot';route.close();break;
   }
  });
  route.addEventListener('cancel',event=>{event.preventDefault();back();});
  route.addEventListener('close',()=>{
   if(destination){
    const mode=destination;destination=null;
    const returnToBrief=()=>{route.showModal();show(true);};
    if(mode==='field'){
     if(!window.DungeonField.open(returnToBrief))returnToBrief();
    }else if(mode==='pilot'){
     if(!window.RelayRewardPreview?.open(returnToBrief))returnToBrief();
    }else{
     if(!window.DungeonTrial.open(null,()=>{returnToBrief();$('[data-act=start]').focus();}))returnToBrief();
    }
    return;
   }
   if(origin?.isConnected)origin.focus({preventScroll:true});
   origin=null;
  });
  document.body.append(route);
 }
 function open(button){
  mount();if(route.open)return false;
  const lang=document.documentElement.lang.split('-')[0],copy=translations[lang]||translations.en;
  const buttons=fieldLabels[lang]||fieldLabels.en;
  $('[data-act=field]').textContent=buttons[0];
  const pilot=Boolean(window.RelayRewardPreview?.available());
  route.dataset.pilot=pilot?'ready':'off';
  $('[data-act=pilot]').hidden=!pilot;
  $('[data-preview-note]').hidden=!pilot;
  for(const item of route.querySelectorAll('[data-t]'))item.textContent=copy[Number(item.dataset.t)];
  if(pilot){
   $('[data-t="7"]').textContent='Kör Röle · Saha önizlemesi';
   $('[data-t="6"]').textContent='Tek arenada hattı savun. Siper’le darbeyi karşıla, Kırıcı’yla kalkanı ya da açık çekirdeği vur.';
   $('[data-t="8"]').textContent='İlk zaferden sonra Gömülü kat açılır. Yerel ödül yalnız ilk zaferde yazılır.';
   $('[data-preview-note]').textContent='Ücretsiz eski provalar ödül vermez. Bu önizleme sıralamayı veya bulut kaydını etkilemez.';
   $('[data-act=field]').textContent='Ödülsüz saha provası';
  }
  $('[data-act=start]').textContent=buttons[1];
  $('#dungeon-route-title').textContent=copy[0];$('[data-act=close]').setAttribute('aria-label',copy[11]);
  origin=button||document.activeElement;
  route.showModal();show(false);return true;
 }
 window.DungeonRoute=Object.freeze({open,back});
})();
