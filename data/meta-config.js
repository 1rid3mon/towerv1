/* Shared station balance. Battle gold and station credits remain separate. */
(function(root,factory){const value=factory();if(typeof module==='object'&&module.exports)module.exports=value;if(root)root.MetaConfig=value;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const names=['Statik','Taşıyıcı','Kararlı','Rezonans','Çekirdek','Nova','Anomali','Kayıp Sinyal'];
const probabilities=[40,25,15,10,5,3,1.5,.5], thresholds=[15,15,13,6,6,2,2,1];
const weapons=['Bakır Yankı','Toz Atıcı','Akım Çatalı','Röle İğnesi','Denge Namlusu','Sessiz Darbe','Rezonans Yayı','Frekans Dişi','Çekirdek Oyuğu','Kızıl Bobin','Nova Çiçeği','Yıldız Kırığı','Anomali Çengeli','Zaman Çentiği','Kayıp İşaret','Son Frekans',
'Katlanır Dürbün','Perçinli Kabuk','Seri Çark','Kum Tokmağı','Gövde Kuşağı','Çift Mercek','Üç Uçlu Darbe','Çift Piston',
'Parazit Halkası','Köşe Zırhı','Eksen Türbini','Bakır Kamçı','Ufuk Çivisi','Kurşun Mahfaza','Tarama Kanadı','Kor Çekirdek'];
// Tactical attachments affect only the equipped item. Collection damage remains unchanged.
const attachments={
 1:['range',.05],2:['speed',.045],3:['range',.05],4:['hp',.06],5:['speed',.052],
 6:['range',.055],7:['hp',.064],8:['speed',.057],9:['hp',.065],10:['hp',.068],11:['speed',.055],12:['range',.065],13:['speed',.06],14:['range',.072],15:['hp',.078],
 16:['range',.055],17:['hp',.06],18:['speed',.055],20:['hp',.065],21:['range',.06],
 23:['speed',.06],24:['range',.065],25:['hp',.07],26:['speed',.065],28:['range',.07],
 29:['hp',.075],30:['speed',.07]
};
const heavy=new Set([19,22,27,31]);
// The range/speed/armor leaders still lead in utility. These narrower
// models trade some of that utility for a small fitted hit advantage.
const tunedFitted=new Set([1,2,4,9,11,12]);
function weaponRarity(i){return Math.floor((i%16)/2);}
// The new catalog gives sidegrades, not another full passive damage track.
const foundry = [
 // name, rarity, fitted role, starting attachment, fitted damage fraction
 ['Saha Mili',0,'speed',.050,.88], ['Teneke Siper',0,'hp',.061,.83],
 ['Fener Merceği',0,'range',.059,.80], ['Sac Kelepçe',0,'hp',.0605,.94],
 ['Kısa Mekik',1,'speed',.058,.89], ['Kireç Plakası',1,'hp',.069,.79],
 ['Yarım Ay Vizörü',1,'range',.062,.81], ['Bürgü Tamburu',1,'speed',.061,.82],
 ['Kilit Kaması',2,'hp',.069,.92], ['Döküm Dirsek',2,'range',.064,.93],
 ['Eşik Prizması',2,'range',.070,.77], ['Körük Kutusu',2,'speed',.062,.83],
 ['Lastik Taban',3,'hp',.069,.89], ['Kesit Köprüsü',3,'range',.058,.91],
 ['Vanalı Göbek',3,'speed',.065,.83], ['Burç Anahtarı',3,null,0,1.06],
 ['Ray Yatağı',4,'range',.068,.85], ['Ters Kıskaç',4,null,0,1.05],
 ['Kurşun Göz',4,'hp',.074,.82], ['Porselen Tapa',5,'hp',.073,.90],
 ['Yiv Süzgeci',5,'speed',.068,.87], ['Kutup Aynası',5,'range',.076,.79],
 ['Çelik Örs',6,'hp',.081,.81], ['Kum Saati Valfi',6,'speed',.073,.85],
 ['Halka Dengeci',6,null,0,1.075], ['Yarık Lens',7,'range',.078,.88],
 ['Demir Nervür',7,'hp',.084,.84], ['Ufuk Rölesi',7,'speed',.079,.86]
].map(([name,rarity,stat,base,factor],i)=>({
 id:'weapon_'+(32+i), name, rarity, stat:'damage', bonus:.002*(rarity+1),
 equippedPerLevel:.045*(rarity+1)*factor, fuseCopies:thresholds[rarity],
 ...(stat?{attachment:{stat,base,perLevel:.002,cap:.11}}:{})
}));
const c={version:1,dayMs:86400000,
rarities:names.map((name,id)=>({id,name,probability:probabilities[id],color:['#9aa7ad','#4fbf8a','#4a9be8','#a66bf0','#f0a23a','#5fe6d4','#e5544d','#f5d36b'][id]})),
equipment:weapons.map((name,i)=>({id:'weapon_'+i,name,rarity:weaponRarity(i),stat:'damage',bonus:.015*(weaponRarity(i)+1),equippedMultiplier:heavy.has(i)?3.25:tunedFitted.has(i)?3.05:3,fuseCopies:thresholds[weaponRarity(i)],
 ...(attachments[i]?{attachment:{stat:attachments[i][0],base:attachments[i][1],perLevel:.003,cap:.11}}:{})})).concat(foundry),

skills:[
{id:'ark',name:'Ark Darbesi',rarity:0,cooldown:16,power:1.3,duration:0},
{id:'slow',name:'Yavaşlatma Alanı',rarity:1,cooldown:22,power:.35,duration:5},
{id:'shield',name:'Kalkan Pulsu',rarity:2,cooldown:28,power:.15,duration:6},
{id:'emp',name:'EMP Halkası',rarity:3,cooldown:30,power:1,duration:2},
{id:'overload',name:'Aşırı Yük',rarity:4,cooldown:32,power:.3,duration:5},
{id:'signal',name:'Sinyal Çağrısı',rarity:7,cooldown:40,power:2.2,duration:0}
].map(x=>({...x,fuseCopies:thresholds[x.rarity]})),
summon:{equipment:{one:100,ten:900},skill:{one:120,ten:1080},pityEnabled:false,pityAfter:50,pityTier:3},
fusion:{copiesPerLevel:15,maxLevel:20,partsPerLevel:0},skillUnlockSectors:[0,0,5,10,15,20],
daily:{resetHour:4,resetGapDays:7,rewards:[6,8,10,12,14,16,24],kristal:150,kredi:100},
creditUpgrade:{baseCost:100,growthNumerator:5,growthDenominator:4,maxLevel:50,damagePerLevel:.02},
waveRewards:{kristal:3,kredi:20,xp:10},
firstDuelSignal:{5:20,10:35},
starterProtocols:['ark','slow','shield'],
offline:{maxHours:12,maxCleared:30,maxPending:360,hourMs:3600000,popupMinutes:5},
returnEvent:{absenceDays:7,durationDays:20,retriggerDays:30,warningHours:48,taskDays:7,tasks:[{id:'login',target:1,reward:10},{id:'waves',target:3,reward:10},{id:'bosses',target:1,reward:15},{id:'summons',target:1,reward:15},{id:'fusions',target:1,reward:20}]},
season:{firstDays:200,days:90,releaseAt:null,secondReleaseAt:null,legacyDays:30,tiers:100,xpPerTier:18,
 extraFreeTiers:[37,62,92],
 // First season preserves earned milestones. In subsequent unpublished
 // schedules, each extra reward is bundled into a matching later milestone.
 bundledFreeTiers:{37:51,62:65,92:100},
 legacyFreeParts:{1:8,2:6,4:6,6:6,9:5,12:6,15:6,18:6,21:6,24:6,27:6,30:10,33:5,36:5,39:5,42:5,45:5,48:5,51:5,54:5,57:5,60:12,65:5,70:5,75:5,80:5,85:5,90:5,95:5,100:16},
 legacyPremiumPartsPerTier:4,
 boostMs:5*60*1000,
 freeSpecial:{37:['crystals',25],62:['boost',1],92:['crate',1],2:['crystals',20],9:['crate',1],15:['boost',1],24:['crystals',30],39:['crate',1],51:['crystals',35],65:['boost',1],75:['crate',1],85:['crystals',45],100:['crate',1]},
 premiumSpecial:{5:['crystals',10],10:['crate',1],15:['crystals',15],20:['boost',1],25:['crystals',15],35:['crystals',20],40:['crate',1],45:['crystals',20],50:['boost',1],55:['crystals',25],65:['crate',1],70:['crystals',25],75:['boost',1],80:['crystals',30],85:['crate',1],90:['crystals',30],95:['crystals',35]},
 premiumPartsPerTier:2,
 cosmetics:[
  {id:'pass_relay_copper',track:'free',tier:30,kind:'tower'},
  {id:'pass_theme_ash',track:'premium',tier:30,kind:'theme',set:'ash'},
  {id:'pass_tower_ash',track:'premium',tier:30,kind:'tower',set:'ash'},
  {id:'pass_companion_ash',track:'premium',tier:30,kind:'companion',set:'ash'},
  {id:'pass_theme_frost',track:'premium',tier:60,kind:'theme',set:'frost'},
  {id:'pass_tower_frost',track:'premium',tier:60,kind:'tower',set:'frost'},
  {id:'pass_companion_frost',track:'premium',tier:60,kind:'companion',set:'frost'},
  {id:'pass_theme_horizon',track:'premium',tier:100,kind:'theme',set:'horizon'},
  {id:'pass_horizon_signal',track:'premium',tier:100,kind:'tower',set:'horizon'},
  {id:'pass_companion_horizon',track:'premium',tier:100,kind:'companion',set:'horizon'}
 ],
 nextCosmetics:[
  {id:'pass_relay_ceramic',track:'free',tier:30,kind:'tower'},
  ...[['salt',30],['gully',60],['zenith',100]].flatMap(([set,tier])=>['theme','tower','companion'].map(kind=>({id:'pass_'+kind+'_'+set,track:'premium',tier,kind,set})))
 ]},

limits:{maxCounter:1000000000,maxCurrency:Number.MAX_SAFE_INTEGER,maxKrediDigits:120,ledger:200,receipts:20000,maxIdLength:160}
};
function freeze(v){if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}return freeze(c);
});
