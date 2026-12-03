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
const api=Object.freeze({ labels, assess, fogBrief, asset:'assets/operations/kum-feneri.webp' });
if(typeof module!=='undefined')module.exports=api;
root.FieldSurvey=api;
})(typeof window==='undefined'?globalThis:window);
