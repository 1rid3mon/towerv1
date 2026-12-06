/* First-entry field drill. Only this device's tutorial preference is written.
 * All currency, item and damage feedback belongs to the mock-up below. */
(() => {
  'use strict';
  if (window !== window.top) return;
  const key = 'lostSignal:fieldTutorial:v1';
  const $ = (id) => document.getElementById(id);
  const locales = {
    tr:{
      name:'Kum Feneri', intro:'İstasyona hoş geldin. İlk savaştan önce kontrolleri burada dene.', begin:'Provaya başla', skip:'Öğreticiyi atla', again:'Öğreticiyi tekrar oyna', practice:'SAHA PROVASI', sample:'Prova altını', damage:'Hasar', end:'Ana menüye dön', back:'Ayarlara dön',
      steps:[
        ['Kule kendisi ateş eder','Nişan alman gerekmiyor. Savaşta düşmanlar yaklaşırken sen yukarıdaki dalga, can ve altını izlersin. Şimdi sarı kesikli çerçevedeki düğmeye dokun.','Sahaya bak'],
        ['Yükseltmeler sağ altta','Savaş sırasında sağ alttaki Yükselt düğmesi Atölye’yi açar. Burada güçlendirmeleri ve ücretlerini görürsün.','Yükselt'],
        ['İlk yükseltmeni dene','Hasar’a dokun. Prova altınından 35 düşecek ve kule 8 yerine 12 hasar verecek. Gerçek altının harcanmaz.','Hasar · 35 altın'],
        ['Sandıklar Arşiv’de','Dalgalardan ve görevlerden kaynak kazanırsın. Soldaki Arşiv düğmesi sandıklara ve eşyalara götürür.','Arşiv'],
        ['Bir prova sandığı aç','Sandıktan çıkan eşya envantere gider. Bu sandık ücretsiz bir örnek; kayıtlı envanterini değiştirmez.','Prova sandığını aç'],
        ['Çıkan eşyayı kuşan','Bakır Yankı’yı kuşanmayı dene. Aynı eşyanın kopyaları birikir; yeterli kopyan olunca Fuse ile kendin birleştirirsin.','Bakır Yankı’yı kuşan'],
        ['Boss zor gelirse güçlen','Boss’a kaybedersen iki dalga geri çekilirsin; kazandığın güçlendirmeler kalır. Hazır olunca Rövanş ile kendi zamanında dönersin.','Rövanşı dene'],
        ['İlk dalgaya hazırsın','Kule kendi ateş eder. Sen yükselt, sandık aç ve eşyaları kuşan. Bu provayı Ayarlar’dan istediğin zaman yeniden oynayabilirsin.','Provayı bitir']
      ]},
    en:{
      name:'Sand Lantern',intro:'Welcome to the station. Learn the controls before your first battle.',begin:'Start practice',skip:'Skip tutorial',again:'Replay tutorial',practice:'FIELD PRACTICE',sample:'Practice gold',damage:'Damage',end:'Back to main menu',back:'Back to settings',
      steps:[
        ['The tower fires on its own','You don’t need to aim. Watch the wave, health and gold while enemies approach. Tap the button outlined in yellow.','Inspect field'],
        ['Upgrades are at the bottom right','Upgrade opens the Workshop. It shows the available upgrades and their prices.','Upgrade'],
        ['Try your first upgrade','Tap Damage. Practice gold falls by 35 and damage rises from 8 to 12. You won’t spend any real gold.','Damage · 35 gold'],
        ['Find chests in the Archive','Waves and missions give you resources. The Archive button on the left leads to chests and gear.','Archive'],
        ['Open a practice chest','The drop goes into your inventory. This free practice chest won’t change the real inventory.','Open practice chest'],
        ['Equip your drop','Try equipping Copper Echo. Copies accumulate in your inventory; use Fuse yourself when you have enough.','Equip Copper Echo'],
        ['Prepare for a rematch','Losing to a boss sends you back two waves. Upgrades stay. When you’re ready, choose Rematch to return.','Try rematch'],
        ['Ready for your first wave','Your tower fires automatically. Buy upgrades, open chests and equip gear. You can replay this practice in Settings.','Finish practice']
      ]},
    de:{
      name:'Sandlaterne',intro:'Willkommen. Übe die Steuerung vor dem ersten Kampf.',begin:'Übung starten',skip:'Tutorial überspringen',again:'Tutorial erneut spielen',practice:'TRAINING',sample:'Übungsgold',damage:'Schaden',end:'Zum Hauptmenü',back:'Zu den Einstellungen',
      steps:[
        ['Der Turm feuert selbst','Du musst nicht zielen. Achte auf Welle, Leben und Gold. Tippe auf den gelb markierten Knopf.','Feld ansehen'],
        ['Upgrades findest du unten rechts','Die Werkstatt zeigt Verbesserungen und Preise.','Verbessern'],
        ['Probiere eine Verbesserung','Schaden steigt von 8 auf 12. Du zahlst 35 Übungsgold, kein echtes Gold.','Schaden · 35 Gold'],
        ['Truhen findest du im Archiv','Wellen und Aufgaben liefern Ressourcen. Links geht es zu Truhen und Ausrüstung.','Archiv'],
        ['Öffne eine Übungstruhe','Der Gegenstand landet im Übungsinventar. Dein echtes Inventar bleibt unverändert.','Übungstruhe öffnen'],
        ['Lege den Fund an','Gleiche Gegenstände sammeln sich im Inventar. Mit genug Kopien kannst du sie manuell fusionieren.','Kupferecho anlegen'],
        ['Bereite eine Revanche vor','Nach einer Bossniederlage gehst du zwei Wellen zurück. Upgrades bleiben. Starte die Revanche, wenn du bereit bist.','Revanche üben'],
        ['Bereit für die erste Welle','Der Turm feuert selbst. Verbessere ihn, öffne Truhen und lege Ausrüstung an. Wiederholung in den Einstellungen.','Übung beenden']
      ]},
    es:{
      name:'Farol de Arena',intro:'Bienvenido. Practica los controles antes de tu primera batalla.',begin:'Empezar práctica',skip:'Saltar tutorial',again:'Repetir tutorial',practice:'PRÁCTICA DE CAMPO',sample:'Oro de práctica',damage:'Daño',end:'Volver al menú',back:'Volver a ajustes',
      steps:[
        ['La torre dispara sola','No hace falta apuntar. Vigila la oleada, la vida y el oro. Toca el botón marcado en amarillo.','Ver el campo'],
        ['Mejoras abajo a la derecha','El Taller muestra las mejoras y sus precios.','Mejorar'],
        ['Prueba tu primera mejora','El daño sube de 8 a 12 por 35 de oro de práctica. No gastas oro real.','Daño · 35 de oro'],
        ['Hay cofres en el Archivo','Las oleadas y misiones dan recursos. El Archivo está a la izquierda.','Archivo'],
        ['Abre un cofre de práctica','El objeto se guarda en el inventario de práctica. Tu inventario real no cambia.','Abrir cofre de práctica'],
        ['Equipa el objeto','Las copias se acumulan. Cuando tengas suficientes, podrás fusionarlas manualmente.','Equipar Eco de Cobre'],
        ['Prepara la revancha','Si pierdes contra un jefe, retrocedes dos oleadas. Conservas las mejoras. Vuelve cuando quieras intentarlo.','Probar revancha'],
        ['Listo para la primera oleada','La torre dispara sola. Mejora, abre cofres y equipa objetos. Puedes repetir la práctica en Ajustes.','Terminar práctica']
      ]}
  };
  const lang = () => (typeof getGameLanguage === 'function' && locales[getGameLanguage()]) || locales.tr;
  const pictures = [
    'assets/station/towers/default-field-hull.webp','assets/station/foundry/turret-spanner-paint.webp',
    'assets/station/foundry/plasma.webp','assets/station/foundry/relay-wheel-paint.webp',
    'assets/station/foundry/salvage.webp','assets/station/foundry/copper-echo-paint.webp',
    'assets/enemies/v17/studio/ranged_boss.webp','assets/station/towers/default-field-hull.webp'
  ];
  let step = 0, opener = null, seen = false;
  function remember(outcome) {
    seen = true;
    try { localStorage.setItem(key,outcome); } catch (_) {}
    $('kf-welcome').hidden = true;
  }
  function updateLanguage() {
    const copy=lang();
    $('kf-welcome-name').textContent=copy.name;
    $('kf-intro').textContent=copy.intro;
    $('kf-begin').textContent=copy.begin;
    $('kf-welcome-skip').textContent=copy.skip;
    if ($('settings-lesson-replay')) $('settings-lesson-replay').textContent=copy.again;
  }
  function draw() {
    const copy=lang(), [title,body,action]=copy.steps[step];
    $('kf-drill').dataset.step=String(step+1);
    $('kf-label').textContent=copy.practice;
    $('kf-count').textContent=(step+1)+' / '+copy.steps.length;
    $('kf-progress').value=step+1;
    $('kf-speaker').textContent=copy.name;
    $('kf-heading').textContent=title;
    $('kf-instruction').textContent=body;
    $('kf-art').src=pictures[step];
    $('kf-action').textContent=action;
    $('kf-skip').textContent=copy.skip;
    $('kf-sample').textContent=copy.sample+' · '+(step<3?'100':'65')+'   /   '+copy.damage+' '+(step<3?'8':'12');
    $('kf-action').focus({preventScroll:true});
  }
  function finish(outcome='skipped') {
    const d=$('kf-drill'); if (!d.open) return false;
    remember(outcome);d.close();
    const target=opener?.getClientRects().length ? opener : $('mode-endless-button');
    target?.focus({preventScroll:true});opener=null;
    return true;
  }
  function open(source) {
    const d=$('kf-drill');
    if(d.open||typeof d.showModal!=='function')return;
    opener=source instanceof HTMLElement?source:null;
    step=0;d.showModal();draw();
  }
  function showInvitation() {
    const welcome=$('kf-welcome');
    const menu=$('mode-main-menu');
    if (window.LostSignalTerms?.isPending()) { welcome.hidden = true; return; }
    if (!welcome || menu.classList.contains('menu-hidden') || document.body.dataset.gameMode==='story') return;
    try { seen=seen||Boolean(localStorage.getItem(key)); } catch (_) {}
    const progress=typeof game!=='undefined' && ((game.highestWave||1)>1 || (game.stats?.totalKills||0)>0);
    welcome.hidden=Boolean(seen||progress);
    updateLanguage();
  }
  $('kf-begin').onclick=e=>open(e.currentTarget);
  $('kf-welcome-skip').onclick=()=>{remember('skipped');$('mode-endless-button').focus()};
  $('kf-skip').onclick=()=>finish();
  $('kf-action').onclick=()=>{
    if(step===lang().steps.length-1)finish('done');else {step++;draw();}
  };
  $('kf-drill').addEventListener('cancel',e=>{e.preventDefault();finish();});
  $('mode-endless-button').addEventListener('click',()=>{if(!$('kf-welcome').hidden)remember('skipped');},{capture:true});
  document.addEventListener('change',e=>{if(e.target.id==='language-select')setTimeout(updateLanguage,0);});
  document.addEventListener('DOMContentLoaded',showInvitation,{once:true});
  document.addEventListener('lostsignal:termsAccepted',showInvitation);
  window.KumFeneriTutorial={open,skip:finish,refreshCopy:updateLanguage};
})();
