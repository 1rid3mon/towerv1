/* LOST SIGNAL sound event integration. Opt-in, no autoplay. */
(function(root){'use strict';
function init(){
 const btn=document.getElementById('ls-sound-optin');
 if(btn&&root.TowerCommandSounds){btn.addEventListener('click',function(){const on=!root.TowerCommandSounds.isEnabled();root.TowerCommandSounds.setEnabled(on);btn.textContent=on?'KONSOL SESİ: AÇIK':'KONSOL SESİ: KAPALI';btn.setAttribute('aria-pressed',String(on));if(on)root.TowerCommandSounds.play('confirm')})}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
// Wave, clear and boss moments already have a battle score in renderBattleMoment.
root.TowerLostSignalEventSound=function(kind){
 if(kind==='loss'||kind==='gameOver')root.TowerCommandSounds?.play('warning');
};
})(typeof window!=='undefined'?window:globalThis);
