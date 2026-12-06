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
   d.archive.equipment.weapon_0={level:0,copies:0,seen:false,stock:{}};
   d.archive.equipment.weapon_1={level:1,copies:8,seen:true,stock:{1:9}};
   return {ok:true};
  });
  if(!fixture.ok)throw new Error(fixture.message);
  MetaUI.open('archive');
 });
 const read=()=>page.evaluate(()=>{const m=MetaRuntime.getState();return {currencies:m.currencies,weapons:m.archive.equipment,progress:m.progress.summons,equipped:m.archive.equippedWeapon}});
 const before=await read();
 function expectedCurrency(start,cost){return {...start,kristal:start.kristal-cost};}
 async function pull(ten,id,rarity=.10){
  // Use a disposable deterministic draw so the same batch contains one discovery and nine copies.
  await page.evaluate(({ten,id,rarity})=>{
   const expected=MetaConfig.equipment.find(item=>item.id===id);
   const pool=MetaConfig.equipment.filter(item=>item.rarity===expected.rarity);
   const pick=(pool.findIndex(item=>item.id===id)+.5)/pool.length;
   const r=Math.random;let call=0;
   Math.random=()=>++call%2?rarity:pick;
   try{document.querySelectorAll('#meta-center .meta-footer button')[ten?1:0].click();}
   finally{Math.random=r;}
  },{ten,id,rarity});
  await overlay.waitFor({state:'visible'});
 }
 await pull(true,'weapon_0');
 assert.equal(await overlay.locator('.meta-result[data-result="new"]').count(),1);
 assert.equal(await overlay.locator('.meta-result[data-result="duplicate"]').count(),9);
 const copyRows=await overlay.locator('[data-copy-before][data-copy-after]').evaluateAll(rows=>rows.map(row=>[+row.dataset.copyBefore,+row.dataset.copyAfter,row.textContent]));
 assert.deepEqual(copyRows,Array.from({length:9},(_,idx)=>[idx+1,idx+2,(idx+1)+' → '+(idx+2)+' / 10']),'each actual copy is credited once in draw order');
 assert.ok(await overlay.locator('.meta-crate-next').textContent().then(x=>x.includes('Birleştirmeye hazır')));
 const first=await read();
 assert.deepEqual(first.currencies,expectedCurrency(before.currencies,900));
 assert.equal(first.weapons.weapon_0.level,1);
 assert.equal(first.weapons.weapon_0.copies,9);
 assert.deepEqual(first.weapons.weapon_0.stock,{1:10});
 assert.equal(first.progress-before.progress,10);
 // If the optional motion is still underway, exercise the real button in
 // the same frame as the check; a slow engine can finish between round trips.
 const skipped=await overlay.evaluate(dialog=>{
  const skip=dialog.querySelector('.meta-crate-skip:not([hidden])');
  if(!skip)return false;
  skip.click();return true;
 });
 if(skipped)assert.equal(await overlay.locator('.meta-crate.meta-skip').count(),1);
 assert.deepEqual(await read(),first,'animation and skip never update purchase state');
 await overlay.getByRole('button',{name:'Arşivde incele',exact:true}).click();
 await page.waitForFunction(()=>!document.querySelector('#meta-overlay').open&&history.state?.metaUI==='main');
 assert.equal(await carousel.locator('[data-item-id="weapon_0"]').getAttribute('aria-pressed'),'true');
 assert.deepEqual(await read(),first,'inspecting is not equip or another purchase');
 await pull(false,'weapon_1');
 assert.equal(await overlay.locator('.meta-result[data-result="duplicate"]').count(),1);
 assert.match(await overlay.locator('.meta-crate-next').textContent(),/10\/10.*Birleştirmeye hazır/);
 assert.match(await overlay.locator('.meta-crate-copy-count').textContent(),/9 → 10 \/ 10/);
 const second=await read();
 assert.deepEqual(second.currencies,expectedCurrency(first.currencies,100));
 assert.equal(second.weapons.weapon_1.copies,9);
 assert.deepEqual(second.weapons.weapon_1.stock,{1:10});
 assert.equal(second.weapons.weapon_1.level,1);
 await overlay.getByRole('button',{name:'Arşivde incele',exact:true}).click();
 await page.waitForFunction(()=>!document.querySelector('#meta-overlay').open&&history.state?.metaUI==='main');
 assert.equal(await carousel.locator('[data-item-id="weapon_1"]').getAttribute('aria-pressed'),'true');
 assert.ok(await carousel.locator('.meta-detail-actions').getByRole('button',{name:'Birleştir',exact:true}).isEnabled());
 assert.deepEqual(await read(),second,'opening Archive to fuse does not actually fuse');
 await page.evaluate(()=>{
  const fixture=EndlessOperations.transactMeta('qa:comparison','disposable comparison fixture',d=>{
   d.archive.equippedWeapon='weapon_1';
   d.archive.equipment.weapon_31={level:0,copies:0,seen:false,stock:{}};
   return {ok:true};
  });
  if(!fixture.ok)throw Error(fixture.message);
  MetaUI.refresh();
 });
 const beforeCompare=await read();
 await pull(false,'weapon_31',.999);
 const forecast=await page.evaluate(()=>MetaRuntime.compareWeapon('weapon_31'));
 assert.equal(forecast.active,'weapon_1');
 assert.ok(forecast.delta>0);
 const comparison=overlay.locator('.loadout-compare[data-delta=gain]');
 assert.equal(await comparison.count(),1);
 const numbers=(await comparison.locator('.loadout-value>strong').allTextContents()).map(str=>Number(str.replace(/\D/g,'')));
 assert.deepEqual(numbers,[forecast.currentDamage,forecast.nextDamage]);
 const bought=await read();
 assert.deepEqual(bought.currencies,expectedCurrency(beforeCompare.currencies,100));
 assert.equal(bought.equipped,'weapon_1','preview does not equip');
 await overlay.locator('.meta-apply-loot').tap();
 await page.waitForFunction(()=>!document.querySelector('#meta-overlay')?.open);
 const fitted=await read();
 assert.deepEqual(fitted.currencies,bought.currencies);
 assert.equal(fitted.equipped,'weapon_31');
 assert.equal(await page.evaluate(()=>getTowerDamage()),forecast.nextDamage,'live damage matches the preview');
 await pull(false,'weapon_16',.10); // third item in tier 0: the new survey attachment.
 const rangeItem=await page.evaluate(()=>MetaRuntime.compareWeapon('weapon_16'));
 assert.equal(rangeItem.currentAttachment,null);
 assert.equal(rangeItem.nextAttachment.stat,'range');
 const tradeoff=overlay.locator('.loadout-compare[data-delta=loss]');
 assert.match(await tradeoff.locator('.loadout-attachment').textContent(),/Menzil/);
 const beforeRange=await page.evaluate(()=>getTowerRange());
 const visibleRange=tradeoff.locator('[data-loadout-stat="range"]');
 await visibleRange.waitFor();
 assert.equal(rangeItem.attachmentStats[0].before,beforeRange);
 assert.deepEqual(await visibleRange.locator('[data-stat-value]').allTextContents(),
  rangeItem.attachmentStats.flatMap(row=>[row.before,row.after]).map(value=>new Intl.NumberFormat('tr',{maximumFractionDigits:2}).format(value)));

 await overlay.getByRole('button',{name:'Arşivde incele',exact:true}).tap();
 await page.waitForFunction(()=>!document.querySelector('#meta-overlay')?.open);
 assert.equal(await page.evaluate(()=>getTowerRange()),beforeRange);
 await carousel.locator('.meta-detail-actions').getByRole('button',{name:'Tak',exact:true}).tap();
 const afterRange=await page.evaluate(()=>getTowerRange());
 assert.ok(afterRange>beforeRange,'range attachment affects actual tower range only when fitted');
 assert.ok(Math.abs(await page.evaluate(()=>MetaRuntime.bonus('range'))-rangeItem.nextAttachment.amount)<1e-8);
 assert.ok(Math.abs(afterRange-rangeItem.attachmentStats[0].after)<1e-8,'equipped range matches forecast');
 // Swapping an equipped range mod for a fire-rate mod previews the loss and gain.
 await page.evaluate(()=>{
  const r=EndlessOperations.transactMeta('qa:copy-swap','disposable attachment test',d=>{
   d.archive.equipment.weapon_18={level:2,copies:0,seen:true,stock:{2:1}};
   return {ok:true};
  });
  if(!r.ok)throw new Error(r.message);
  MetaUI.refresh();
 });
 const narrow=await page.evaluate(()=>matchMedia('(orientation: portrait) and (max-width: 540px)').matches);
 if(narrow){
  const back=carousel.locator('.meta-archive-back');
  await back.tap();
  assert.equal(await carousel.locator('[data-foundry-detail]').isVisible(),false,'phone returns to the item list before choosing another part');
 }
 await carousel.locator('.meta-collection [data-item-id="weapon_18"]').tap();
 const swap=await page.evaluate(()=>MetaRuntime.compareWeapon('weapon_18'));
 const previewRows=carousel.locator('.meta-detail [data-gear-metric="range"], .meta-detail [data-gear-metric="speed"]');
 assert.deepEqual(await previewRows.evaluateAll(rows=>rows.map(row=>[row.dataset.gearMetric,row.dataset.change])),
  [['speed','up'],['range','down']],'equipment forecast leads with fire-rate gain and shows displaced range loss');
 await carousel.locator('.meta-detail-actions').getByRole('button',{name:'Tak',exact:true}).tap();
 const applied=await page.evaluate(()=>[getTowerRange(),getTowerFireRate()]);
 assert.deepEqual(applied.map(v=>v.toFixed(8)),swap.attachmentStats.map(row=>row.after.toFixed(8)));

 // At the same tier and level, the shorter unit favors fire rate over damage.
 await page.evaluate(()=>{
  const r=EndlessOperations.transactMeta('qa:fitted-sidegrade','disposable same-tier fixture',d=>{
   d.archive.equipment.weapon_18={level:1,copies:0,seen:true,stock:{1:1}};
   d.archive.equipment.weapon_36={level:1,copies:0,seen:true,stock:{1:1}};
   return {ok:true};
  });
  if(!r.ok)throw new Error(r.message);
  MetaUI.refresh();
 });
 if(narrow)await carousel.locator('.meta-archive-back').tap();
 await carousel.locator('.meta-collection [data-item-id="weapon_36"]').tap();
 const sidegrade=await page.evaluate(()=>MetaRuntime.compareWeapon('weapon_36'));
 assert.equal(sidegrade.active,'weapon_18');
 assert.equal(sidegrade.currentAttachment.stat,'speed');
 assert.equal(sidegrade.nextAttachment.stat,'speed');
 assert.ok(sidegrade.nextAttachment.amount>sidegrade.currentAttachment.amount);
 const wallet=(await read()).currencies;
 await carousel.locator('.meta-detail-actions').getByRole('button',{name:'Tak',exact:true}).tap();
 const actual=await page.evaluate(()=>[getTowerDamage(),getTowerFireRate()]);
 assert.deepEqual(actual.map(v=>v.toFixed(8)),[sidegrade.nextDamage,sidegrade.attachmentStats[0].after].map(v=>v.toFixed(8)));
 assert.deepEqual((await read()).currencies,wallet);
 await carousel.locator('.meta-close').click();
}
module.exports={verifyCrateResults};
