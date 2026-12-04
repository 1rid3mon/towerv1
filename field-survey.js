/* Kum Feneri: read-only field guidance. No drops, combat bonuses or save changes. */
(function(root){
'use strict';
const copy={
 tr:{name:'Kum Feneri',button:'Tarama',role:'Saha tarayıcısı',local:'Şu an',workshop:'Atölyeye bak',range:'Menzile bak',back:'Sahaya dön',wave:'Dalga',lines:{
   boss:['Tek ağır hedef','Hamleyi izle. Hedef işareti belirince darbeyi karşılamak için savunmanı hazır tut.'],
   hull:['Gövde hasarlı','Önce Gövde veya Zırh yükselt. Uzun süre ayakta kalmak, bu dalgada daha sert vurmaktan değerli.'],
   fog:['Sinyal sisi · −%18 menzil','Kule düşmanı geç görüyor. Menzil yükseltmesi daha erken ateş açmanı sağlar.'],
   ion:['İyon fırtınası · −%15 atış hızı','Atışların seyrekleşti. Atış Hızı, iki atış arasındaki boşluğu kısaltır.'],
   gravity:['Düşük yerçekimi · düşmanlar %18 daha yavaş','Bu dalgada düşmanlar daha geç varır. Hasarı yükseltirsen yaklaşırken daha çok iş çıkarırsın.'],
   swarm:['Sürü yaklaşıyor','Tek atış yetmiyorsa Atış Hızı veya Çoklu Atışa bak. Aynı sürede daha çok hedefi vurursun.'],
   clear:['Hat açık','Düşman kuleye varmadan düşmüyorsa Hasar; sana yetişip çok vuruyorsa Gövde yükselt.']
 }},
 en:{name:'Sand Lantern',button:'Scan',role:'Field scanner',local:'Right now',workshop:'Open workshop',range:'Check range',back:'Back to battle',wave:'Wave',lines:{
   boss:['One heavy target','Watch the attack pattern. When the target marker appears, prepare your defenses.'],
   hull:['Hull damaged','Upgrade Hull or Armor first. Staying alive matters more than hitting harder in this wave.'],
   fog:['Signal fog · −18% range','The tower sees enemies later. A Range upgrade lets you open fire earlier.'],
   ion:['Ion storm · −15% fire rate','Shots are farther apart. Fire Rate closes the gap between them.'],
   gravity:['Low gravity · enemies 18% slower','Enemies take longer to arrive. More Damage makes each shot count on the approach.'],
   swarm:['Swarm approaching','If one shot is not enough, check Fire Rate or Multishot. Hit more targets in the same time.'],
   clear:['Lane clear','If enemies survive the approach, raise Damage. If they reach you and hit hard, raise Hull.']
 }},
 de:{name:'Sandlaterne',button:'Scan',role:'Feldscanner',local:'Aktuell',workshop:'Zur Werkstatt',range:'Reichweite ansehen',back:'Zurück zur Schlacht',wave:'Welle',lines:{
   boss:['Ein schweres Ziel','Beobachte den Angriff. Wenn die Zielmarkierung erscheint, bereite deine Verteidigung vor.'],
   hull:['Rumpf beschädigt','Verbessere zuerst Rumpf oder Panzerung. In dieser Welle ist Überleben wichtiger als Schaden.'],
   fog:['Signalnebel · −18 % Reichweite','Der Turm erkennt Gegner später. Mehr Reichweite lässt ihn früher feuern.'],
   ion:['Ionensturm · −15 % Feuerrate','Zwischen den Schüssen liegt mehr Zeit. Eine höhere Feuerrate verkürzt die Pause.'],
   gravity:['Geringe Gravitation · Gegner 18 % langsamer','Die Gegner brauchen länger. Mehr Schaden macht jeden Schuss auf dem Anmarsch wirksamer.'],
   swarm:['Schwarm nähert sich','Mit Feuerrate oder Mehrfachschuss triffst du mehr Ziele in gleicher Zeit.'],
   clear:['Bahn frei','Überleben Gegner den Anmarsch, steigere den Schaden. Treffen sie den Turm hart, verbessere den Rumpf.']
 }},
 es:{name:'Farol de Arena',button:'Escáner',role:'Escáner de campo',local:'Ahora mismo',workshop:'Abrir taller',range:'Ver alcance',back:'Volver al combate',wave:'Oleada',lines:{
   boss:['Un objetivo pesado','Observa el ataque. Cuando aparezca la marca, prepara tus defensas.'],
   hull:['Casco dañado','Mejora primero Casco o Blindaje. En esta oleada importa más sobrevivir que golpear más fuerte.'],
   fog:['Niebla de señal · −18 % de alcance','La torre detecta más tarde. Aumenta el Alcance para disparar antes.'],
   ion:['Tormenta iónica · −15 % de cadencia','Los disparos tardan más. La Cadencia reduce el tiempo entre ellos.'],
   gravity:['Gravedad baja · enemigos un 18 % más lentos','Tardan más en llegar. Mejora el Daño para aprovechar cada tiro durante el avance.'],
   swarm:['Se acerca un enjambre','Con Cadencia o Multidisparo alcanzas a más enemigos en el mismo tiempo.'],
   clear:['Vía despejada','Si los enemigos resisten el avance, sube Daño. Si llegan y golpean fuerte, sube Casco.']
 }}
};
const fogCopy={
 tr:['7. dalgada sis','Sinyal sisi','Menzil −%18','Sırada','Şu an','Sırada sinyal sisi','7. dalgada menzil %18 kısalacak. Menzil yükseltirsen düşmanlara daha erken ateş açarsın.'],
 en:['Fog in wave 7','Signal fog','−18% range','Next','Now','Signal fog ahead','In wave 7, range is reduced by 18%. Upgrade Range to start firing earlier.'],
 de:['Nebel in Welle 7','Signalnebel','−18 % Reichweite','Als Nächstes','Aktuell','Signalnebel im Anmarsch','In Welle 7 sinkt die Reichweite um 18 %. Erhöhe die Reichweite, um früher zu feuern.'],
 es:['Niebla en la oleada 7','Niebla de señal','−18 % de alcance','Después','Ahora','Se acerca la niebla de señal','En la oleada 7 el alcance cae un 18 %. Mejora el Alcance para disparar antes.']
};
function fogBrief(wave,lang){
 if(wave!==6&&wave!==7)return null;
 const added=fogCopy[lang]||fogCopy.tr, forecast=wave===6;
 return {state:forecast?'forecast':'active',label:added[forecast?0:1],effect:added[2],when:added[forecast?3:4],
  title:added[forecast?5:1],advice:forecast?added[6]:labels(lang).lines.fog[1]};
}
function labels(lang){return copy[lang]||copy.tr;}
function assess({boss=false,hull=1,contacts=0,anomaly=''}={}){
 if(boss)return 'boss';
 if(hull<.4)return 'hull';
 if(['fog','ion','gravity'].includes(anomaly))return anomaly;
 if(contacts>=8)return 'swarm';
 return 'clear';
}
const scoutCopy = {
 tr: {
  ranks:['Saha taraması','Uzak tarama','Taktik dosyası'],
  gate:n=>n===1?'İlk sektörü tamamla.':'Üç sektör tamamla.',
  target:['Ara boss','Sektör bossu'], distance:n=>n?n+' dalga kaldı':'Bu dalga',
  bosses:{
   tank_boss:['Zırhlı Titan Behemoth','Kaya atışı','Kehribar işaret kuleyi çevrelediğinde kaya geliyor. Kalkan, darbenin bir kısmını karşılar.'],
   ranged_boss:['Hiperiyon Topçusu','Yelpaze atışı','Üç nişan çizgisi yaylımı haber verir. Menzili artırıp topçu yerleşmeden ateşe başla.'],
   speed_boss:['Kızıl Fırtına Vektörü','Ani atılım','Kırmızı nişan çizgisinin ardından mesafeyi bir anda kapatır. Gövdeni güçlendir; yakın dövüş erken başlayabilir.'],
   frost_boss:['Kutup Hükümdarı Kryos','Dondurucu mermi','Buz mermileri kuleyi kısa süre durdurur. Ateş edebildiğin aralarda her isabetten daha çok hasar çıkar.'],
   leviathan:['Kozmik Leviathan','Faz değişimi','Canı düştükçe yaylımı genişler. Yenilenen bir kalkan, dövüşün sonuna dayanmanı kolaylaştırır.']
  }
 },
 en: {
  ranks:['Field scan','Long-range scan','Tactical dossier'],
  gate:n=>n===1?'Clear the first sector.':'Clear three sectors.',
  target:['Mid boss','Sector boss'], distance:n=>n?n+(n===1?' wave left':' waves left'):'This wave',
  bosses:{
   tank_boss:['Armored Titan Behemoth','Boulder throw','An amber mark around the tower means a boulder is coming. A shield absorbs part of the impact.'],
   ranged_boss:['Hyperion Artillery','Fan volley','Three aim lines telegraph the volley. Upgrade Range to open fire before the artillery unit settles.'],
   speed_boss:['Red Storm Vector','Sudden dash','After the red aim line appears, it can close the gap in an instant. Upgrade Hull; melee can start early.'],
   frost_boss:['Kryos, the Polar Ruler','Freezing shot','Ice bolts briefly stop the tower firing. Upgrade Damage to make each shot count between freezes.'],
   leviathan:['Cosmic Leviathan','Phase shift','Its volleys spread wider as its health drops. A regenerating shield helps you survive the late fight.']
  }
 },
 de: {
  ranks:['Feldscan','Fernscan','Taktikdossier'],
  gate:n=>n===1?'Schließe den ersten Sektor ab.':'Schließe drei Sektoren ab.',
  target:['Zwischenboss','Sektorboss'], distance:n=>n?(n===1?'Noch 1 Welle':'Noch '+n+' Wellen'):'Diese Welle',
  bosses:{
   tank_boss:['Gepanzerter Titan Behemoth','Felswurf','Eine bernsteinfarbene Markierung am Turm kündigt den Felswurf an. Ein Schild fängt einen Teil des Treffers ab.'],
   ranged_boss:['Hyperion-Artillerie','Fächersalve','Drei Ziellinien kündigen die Salve an. Erhöhe die Reichweite, damit der Turm feuert, bevor die Artillerie Stellung bezieht.'],
   speed_boss:['Roter Sturmvektor','Plötzlicher Sturmangriff','Nach der roten Ziellinie rückt der Boss sprunghaft vor. Stärke den Rumpf: Der Nahkampf kann früh beginnen.'],
   frost_boss:['Kryos, der Polarherrscher','Frostgeschoss','Eisgeschosse stoppen den Turm kurz. Erhöhe den Schaden, damit zwischen den Frosttreffern jeder Schuss zählt.'],
   leviathan:['Kosmischer Leviathan','Phasenwechsel','Bei niedriger Gesundheit fächern die Salven breiter auf. Ein regenerierender Schild hilft in der Schlussphase.']
  }
 },
 es: {
  ranks:['Escaneo de campo','Escaneo de largo alcance','Informe táctico'],
  gate:n=>n===1?'Completa el primer sector.':'Completa tres sectores.',
  target:['Minijefe','Jefe de sector'], distance:n=>n?(n===1?'Falta 1 oleada':'Faltan '+n+' oleadas'):'Esta oleada',
  bosses:{
   tank_boss:['Titán acorazado Behemoth','Lanzamiento de roca','Una marca ámbar alrededor de la torre anuncia la roca. Un escudo absorbe parte del impacto.'],
   ranged_boss:['Artillero Hiperión','Descarga en abanico','Tres líneas de puntería anuncian la descarga. Mejora el Alcance para disparar antes de que el artillero se sitúe.'],
   speed_boss:['Vector de la Tormenta Roja','Embestida súbita','Tras la línea roja, el jefe acorta la distancia de golpe. Refuerza el Casco: el combate cuerpo a cuerpo puede empezar pronto.'],
   frost_boss:['Kryos, soberano polar','Proyectil congelante','Los proyectiles de hielo frenan la torre unos instantes. Mejora el Daño para aprovechar cada tiro entre congelaciones.'],
   leviathan:['Leviatán cósmico','Cambio de fase','Sus descargas se abren más al bajar su salud. Un escudo regenerativo ayuda a resistir el tramo final.']
  }
 }
};
const tacticalUpgrade={tank_boss:'shield',ranged_boss:'range',speed_boss:'maxHp',frost_boss:'damage',leviathan:'shield'};
function progress(input,lang){
 const {wave,cleared,skipCurrent=false}=input||{};
 // Only a recorded sector victory unlocks a tier. Merely reaching its boss does not.
 const completed=Number.isSafeInteger(cleared)&&cleared>=0 ? Math.min(3,cleared) : 0;
 const rank=completed===3?3:completed>=1?2:1;
 const words=Object.prototype.hasOwnProperty.call(scoutCopy,lang)?scoutCopy[lang]:scoutCopy.tr;
 const required=rank===1?1:3;
 const next=rank===3?null:{rank:rank+1,name:words.ranks[rank],completed,required,text:words.gate(required)};
 let boss=null;
 if(rank>=2&&Number.isSafeInteger(wave)&&wave>=1&&wave<=Number.MAX_SAFE_INTEGER-5&&root.EndlessSectors){
  const goal=root.EndlessSectors.bossGoal(wave,skipCurrent===true);
  const bossType=root.EndlessSectors.describe(goal.wave).boss;
  const [name,title,advice]=words.bosses[bossType]||[goal.bossName];
  boss={wave:goal.wave,remaining:goal.remaining,kind:goal.kind,name,distance:words.distance(goal.remaining),label:words.target[goal.kind==='sector'?1:0],
    tactical:rank===3&&title?{title,advice,upgrade:tacticalUpgrade[bossType]}:null};
 }
 return {rank,rankName:words.ranks[rank-1],next,boss};
}
const asset='assets/operations/kum-feneri.webp';
// A short field visit, independent of combat and persistent saves.
const visitSeconds=9;
const visitCopy={
 tr:['Kum Feneri: taramayı aç veya sürükleyerek taşı','Konumu değiştirmek için yön tuşlarına bas.'],
 en:['Sand Lantern: open scan or drag to move','Use the arrow keys to move it.'],
 de:['Sandlaterne: Scan öffnen oder verschieben','Zum Verschieben die Pfeiltasten verwenden.'],
 es:['Farol de Arena: abre el escáner o arrástralo','Usa las flechas para moverlo.']
};
function visitKind(wave){
 if(!Number.isSafeInteger(wave))return '';
 return wave===6||wave===7?'fog':wave>=11&&wave%10===1?'sector':'';
}
let visitor, visitWave=0, visitUntil=0, lastVisitTime=0, visitLocale='';
let drag=null, suppressClick=false;
function positionVisitor(button,x,y){
 const board=button.parentElement, w=board.clientWidth, h=board.clientHeight;
 if(!w||!h)return;
 const radius=button.offsetWidth/2||24;
 const clamp=(v,d)=>Math.min(Math.max(v,Math.min(radius,d/2)),Math.max(d-radius,d/2));
 button.style.left=(100*clamp(x,w)/w)+'%';
 button.style.top=(100*clamp(y,h)/h)+'%';
}
function attachVisitor(){
 const button=root.document?.getElementById('field-scout-visitor');
 if(!button)return null;
 button.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0)return;
  suppressClick=false;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,
   fromX:button.offsetLeft,fromY:button.offsetTop,moved:false};
  button.setPointerCapture(event.pointerId);
 });
 button.addEventListener('pointermove',event=>{
  if(!drag||event.pointerId!==drag.id)return;
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<7)return;
  drag.moved=true;
  positionVisitor(button,drag.fromX+dx,drag.fromY+dy);
 });
 const end=event=>{
  if(!drag||event.pointerId!==drag.id)return;
  suppressClick=drag.moved;
  drag=null;
 };
 for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,end);
 button.addEventListener('click',()=>{
  if(button.hidden||suppressClick){suppressClick=false;return;}
  root.MetaUI?.open('field');
 });
 button.addEventListener('keydown',event=>{
  if(event.key==='Enter'||event.key===' ')suppressClick=false;
  const delta={ArrowLeft:[-18,0],ArrowRight:[18,0],ArrowUp:[0,-18],ArrowDown:[0,18]}[event.key];
  if(!delta||button.hidden)return;
  event.preventDefault();event.stopPropagation();suppressClick=false;
  positionVisitor(button,button.offsetLeft+delta[0],button.offsetTop+delta[1]);
 });
 return button;
}
function syncVisit(wave,seconds,inBattle,active,locale){
 const kind=inBattle?visitKind(wave):'';
 if(!kind){
  visitWave=0;drag=null;
  if(visitor&&!visitor.hidden)visitor.hidden=true;
  return;
 }
 if(!Number.isFinite(seconds))return;
 if(!visitor)visitor=attachVisitor();
 if(!visitor)return;
 if(visitWave!==wave||seconds<lastVisitTime){
  visitWave=wave;visitUntil=seconds+visitSeconds;
  drag=null;suppressClick=false;
  visitor.style.left=wave===7?'72%':'28%';
  visitor.style.top=wave===7?'63%':'58%';
 }
 lastVisitTime=seconds;
 const hide=!active||(seconds>=visitUntil&&!drag?.moved);
 if(visitor.hidden!==hide){
  visitor.hidden=hide;
  if(hide){drag=null;suppressClick=false;}
 }
 if(!hide&&locale!==visitLocale){
  const [label,hint]=visitCopy[locale]||visitCopy.en;
  visitor.setAttribute('aria-label',label);
  visitor.title=label;
  const help=root.document?.getElementById('field-scout-visitor-hint');if(help)help.textContent=hint;
  visitLocale=locale;
 }
}
const api=Object.freeze({ labels, assess, fogBrief, progress, visitKind, syncVisit, asset });
if(typeof module!=='undefined')module.exports=api;
root.FieldSurvey=api;
})(typeof window==='undefined'?globalThis:window);
