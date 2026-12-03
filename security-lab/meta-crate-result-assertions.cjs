const assert=require('node:assert/strict');

async function verifyCrateResults(page){
 const overlay=page.locator('#meta-overlay');
 const carousel=page.locator('#meta-center');
 await page.evaluate(()=>{
  MetaRuntime.prepare();
  const fixture=EndlessOperations.transactMeta('qa:crate-fixture','disposable crate fixture',d=>{
   d.currencies.kristal=4000;
   // Earlier scenarios can leave weapon_0 equipped. Keep the disposable seed internally valid.
   if(d.archive.equippedWeapon==='weapon_0')d.archive.equippedWeapon=null;
   d.archive.equipment.weapon_0={level:0,copies:0,seen:false};
   d.archive.equipment.weapon_1={level:1,copies:14,seen:true};
   return {ok:true};
  });
  if(!fixture.ok)throw new Error(fixture.message);
  MetaUI.open('archive');
 });
 const read=()=>page.evaluate(()=>{const m=MetaRuntime.getState();return {currencies:m.currencies,weapons:m.archive.equipment,progress:m.progress.summons,equipped:m.archive.equippedWeapon}});
 const before=await read();
 function expectedCurrency(start,cost){return {...start,kristal:start.kristal-cost};}
 async function pull(ten,pick){
  // Use a disposable deterministic draw so the same batch contains one discovery and nine copies.
  await page.evaluate(({ten,pick})=>{
   const r=Math.random;let call=0;
   Math.random=()=>++call%2?.10:pick;
   try{document.querySelectorAll('#meta-center .meta-footer button')[ten?1:0].click();}
   finally{Math.random=r;}
  },{ten,pick});
  await overlay.waitFor({state:'visible'});
 }
 await pull(true,.00);
 assert.equal(await overlay.locator('.meta-result[data-result="new"]').count(),1);
 assert.equal(await overlay.locator('.meta-result[data-result="duplicate"]').count(),9);
 assert.ok(await overlay.locator('.meta-crate-next').textContent().then(x=>x.includes('Takmak')));
 const first=await read();
 assert.deepEqual(first.currencies,expectedCurrency(before.currencies,900));
 assert.equal(first.weapons.weapon_0.level,1);
 assert.equal(first.weapons.weapon_0.copies,9);
 assert.equal(first.progress-before.progress,10);
 const skip=overlay.getByRole('button',{name:'Atla',exact:true});
 if(await skip.isVisible()){
  await skip.click();assert.equal(await overlay.locator('.meta-crate.meta-skip').count(),1);
 }
 assert.deepEqual(await read(),first,'animation and skip never update purchase state');
 await overlay.getByRole('button',{name:'Arşivde incele',exact:true}).click();
 await page.waitForFunction(()=>!document.querySelector('#meta-overlay').open&&history.state?.metaUI==='main');
 assert.equal(await carousel.locator('[data-item-id="weapon_0"]').getAttribute('aria-pressed'),'true');
 assert.deepEqual(await read(),first,'inspecting is not equip or another purchase');
 await pull(false,.9);
 assert.equal(await overlay.locator('.meta-result[data-result="duplicate"]').count(),1);
 assert.match(await overlay.locator('.meta-crate-next').textContent(),/15\/15.*Birleştirmeye hazır/);
 const second=await read();
 assert.deepEqual(second.currencies,expectedCurrency(first.currencies,100));
 assert.equal(second.weapons.weapon_1.copies,15);
 assert.equal(second.weapons.weapon_1.level,1);
 await overlay.getByRole('button',{name:'Arşivde incele',exact:true}).click();
 await page.waitForFunction(()=>!document.querySelector('#meta-overlay').open&&history.state?.metaUI==='main');
 assert.equal(await carousel.locator('[data-item-id="weapon_1"]').getAttribute('aria-pressed'),'true');
 assert.ok(await carousel.locator('.meta-detail-actions').getByRole('button',{name:'Birleştir',exact:true}).isEnabled());
 assert.deepEqual(await read(),second,'opening Archive to fuse does not actually fuse');
 await carousel.locator('.meta-close').click();
}
module.exports={verifyCrateResults};
