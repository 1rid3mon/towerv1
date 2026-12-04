const assert=require('node:assert/strict');

async function verifyAfkCamp(page){
 const camp=page.locator('#meta-center[open] .meta-afk-camp');
 const claim=page.locator('#meta-center [data-afk-claim]');
 const resume=page.locator('#meta-center [data-afk-return]');
 const dim=page.locator('#meta-center [data-afk-dim]');
 const dark=page.locator('#meta-overlay.meta-afk-dim[open]');
 const wake=dark.locator('[data-afk-dim-wake]');
 const waitFrames=(stopped)=>page.waitForFunction(stopped=>(combatFrameRequest===null)===stopped,stopped);
 const dims=async()=>{
  await dim.tap();await dark.waitFor();await waitFrames(true);
  const darkStyle=await dark.evaluate(d=>{
   const r=d.getBoundingClientRect(),wr=d.querySelector('button').getBoundingClientRect();
   return {black:getComputedStyle(d).backgroundColor,full:r.x===0&&r.y===0&&r.width>=innerWidth&&r.height>=innerHeight,
    control:wr.height>=44&&wr.width>=44,focus:document.activeElement.matches('[data-afk-dim-wake]')};
  });
  assert.deepEqual(darkStyle,{black:'rgb(0, 0, 0)',full:true,control:true,focus:true});
 };
 const dimClosed=async()=>{
  await dark.waitFor({state:'hidden'});
  await page.waitForFunction(()=>history.state?.metaUI==='main');
  assert.equal(await camp.isVisible(),true,'wake returns to camp, not battle');
  await waitFrames(false);
  assert.equal(await dim.evaluate(b=>b===document.activeElement),true,'wake returns focus to the dim control');
 };
 const value=key=>camp.locator('[data-afk-value="'+key+'"]').textContent();
 const account=()=>page.evaluate(()=>{const s=MetaRuntime.getState();return {offline:s.offline,parts:s.currencies.parca,crystal:s.currencies.kristal,credit:s.currencies.kredi,progress:s.progress}});
 const field=()=>page.evaluate(()=>({wave:game.wave,waveKills:game.waveKills,playTime:game.stats.playTimeSeconds,gold:game.gold,crystals:game.crystals}));
 const closeWait=()=>page.waitForFunction(()=>!document.querySelector('#meta-center')?.open&&!history.state?.metaUI);
 const settings=page.locator('#settings-modal');
 const openCamp=async(inBattle=false)=>{
  const landscape=await page.evaluate(()=>matchMedia('(orientation:landscape)').matches);
  const selector=!inBattle?'#mode-main-menu button[onclick="openSettingsModal()"]':
   landscape?'#meta-command-bar [aria-label="Ses ve ayarlar"]':'#btn-portrait-settings';
  const trigger=page.locator(selector);
  await trigger.tap();
  await settings.waitFor();
  await settings.locator('#settings-afk-mode').tap();
  await camp.waitFor();
  assert.equal(await settings.isVisible(),false);
  assert.equal(await page.evaluate(()=>Boolean(history.state?.signalSettings)),false);
 };
 await closeWait();
 await page.evaluate(()=>{
  const r=EndlessOperations.transactMeta('qa:afk-empty','disposable AFK fixture',d=>{d.offline.pending=0;d.offline.cleared=0;return {ok:true};});
  if(!r.ok)throw new Error(r.message);
 });
 await openCamp();
 assert.equal(await value('rate'),'0');
 assert.equal(await value('pending'),'0');
 assert.match(await value('limit'),/^12/);
 assert.equal(await claim.isDisabled(),true);
 await dims();await page.keyboard.press('Escape');await dimClosed();
 await resume.tap();await closeWait();
 assert.equal(await page.locator('#mode-main-menu:not(.menu-hidden)').isVisible(),true);
 await page.locator('#mode-main-menu button[onclick*="enterGameMode"]').first().tap();
 await page.waitForFunction(()=>!isPaused);
 await openCamp(true);
 const stop=await field();
 await page.waitForTimeout(350);
 assert.deepEqual(await field(),stop,'AFK dialog pauses actual combat without advancing waves, time or currencies');
 await page.evaluate(()=>{
  const r=EndlessOperations.transactMeta('qa:afk-rate','disposable sector rate fixture',d=>{d.offline.cleared=2;return {ok:true};});
  if(!r.ok)throw new Error(r.message);
 });
 await dims();
 const beforeDark=await account();
 const frames=await page.evaluate(async()=>{
  let frames=0,steps=0;
  const render=window.renderGame,update=window.updateGame;
  try{
   window.renderGame=(...args)=>{frames++;return render(...args);};
   window.updateGame=(...args)=>{steps++;return update(...args);};
   await new Promise(r=>setTimeout(r,250));return [frames,steps];
  }finally{window.renderGame=render;window.updateGame=update;}
 });
 assert.deepEqual(frames,[0,0],'no rendering or simulation while the dark view is open');
 assert.deepEqual(await account(),beforeDark,'visible dimming itself mints no resources');
 assert.deepEqual(await field(),stop);
 // Mimic a browser that discards a hidden page after 13 hours. Pagehide must not overwrite departure time.
 const interval=await page.evaluate(()=>{
  const hidden=Object.getOwnPropertyDescriptor(document,'hidden');
  const original=Date.now;
  const edge=original();
  try{
   Object.defineProperty(document,'hidden',{configurable:true,value:true});
   document.dispatchEvent(new Event('visibilitychange'));
   const checkpoint=MetaRuntime.getState().offline.activeAt;
   const hiddenStopped=combatFrameRequest===null;
   Date.now=()=>edge+13*MetaConfig.offline.hourMs;
   window.dispatchEvent(new Event('pagehide'));
   const discard=MetaRuntime.getState().offline.activeAt;
   // The real browser would unload here. Reclaim this fixture's released tab lock
   // so the same test page can drive the simulated foreground event and claim.
   if(typeof claimActiveTab==='function')claimActiveTab();
   Object.defineProperty(document,'hidden',{configurable:true,value:false});
   document.dispatchEvent(new Event('visibilitychange'));
   return {checkpoint,discard,hiddenStopped,darkStillStopped:combatFrameRequest===null};
  }finally{
   Date.now=original;
   if(hidden)Object.defineProperty(document,'hidden',hidden);else delete document.hidden;
  }
 });
 assert.equal(interval.discard,interval.checkpoint,'late tab discard cannot erase time away');
 assert.ok(interval.hiddenStopped&&interval.darkStillStopped,'foreground events cannot start the loop behind dim mode');
 await wake.tap();await dimClosed();
 await dims();
 await page.evaluate(()=>history.back());
 await dimClosed();
 assert.equal(await value('rate'),'2');
 assert.equal(await value('pending'),'24','2 parts per hour × cap of 12 hours, not 13');
 assert.deepEqual(await field(),stop,'offline supply cannot advance a battle or grant gold or battle crystals');
 const before=await account();
 await claim.tap();
 await page.waitForFunction(()=>document.querySelector('[data-afk-value="pending"]')?.textContent==='0',{},{timeout:3000});
 assert.equal(await value('pending'),'0');
 assert.ok(await camp.getByRole('status').textContent().then(x=>x.includes('+24')));
 const paid=await account();
 assert.equal(paid.parts,before.parts+24);
 assert.equal(paid.crystal,before.crystal);
 assert.equal(paid.credit,before.credit);
 assert.deepEqual(paid.progress,before.progress);
 assert.equal(await claim.isDisabled(),true);
 assert.equal(await page.evaluate(()=>MetaRuntime.action('offline').ok),false,'direct repeat is also refused');
 await resume.tap();
 await closeWait();
 assert.equal(await page.evaluate(()=>game.wave),stop.wave,'returning resumes the exact same wave');
 assert.equal(await page.evaluate(()=>isPaused),false,'camp does not force paused state after return');
 await openCamp(true);await dims();
 await page.reload();await page.waitForFunction(()=>window.MetaRuntime&&window.MetaUI);
 assert.equal(await dark.isVisible(),false,'dimming does not survive a reload');
 await openCamp();
 assert.equal(await value('pending'),'0');
 assert.equal(await claim.isDisabled(),true);
 assert.equal((await account()).parts,paid.parts,'collected parts persist across reload');
 await resume.tap();await closeWait();
}
module.exports={verifyAfkCamp};
