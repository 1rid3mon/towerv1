const assert=require('node:assert/strict');

async function verifySeasonPass(page){
 const pass=page.locator('#meta-center[open]'), claim=pass.locator('[data-pass-claim]');
 const collect=()=>page.waitForFunction(()=>document.querySelector('[data-pass-claim]')?.disabled===true);
 const data=()=>page.evaluate(()=>{const s=MetaRuntime.getState();return {s:s.season,stock:s.passStock,skins:MetaRuntime.ownedPassSkins(),currencies:s.currencies};});
 await page.clock.setFixedTime(new Date('2026-12-03T10:00:00Z'));
 await page.waitForFunction(()=>!document.querySelector('#meta-center')?.open&&!history.state?.metaUI);
 await page.evaluate(()=>{
  const r=EndlessOperations.transactMeta('qa:100-tier-pass','disposable pass fixture',d=>{
   d.season={format:4,period:MetaModel.seasonPeriod(),closed:false,xp:24,claimed:0,premiumClaimed:0,premiumUnlocked:false,legacyFreeCarry:0,legacyPremiumCarry:0};
   d.passSkins=[];return {ok:true};
  });
  if(!r.ok)throw new Error(r.message);
 });
 await page.locator('#mode-menu-season-pass').tap();
 await pass.locator('.meta-season-page').waitFor();
 assert.equal(await pass.locator('.meta-season-row').count(),2);
 assert.equal(await pass.locator('.meta-season-copy strong').textContent(),'Sezon 1');
 assert.match(await pass.locator('[data-pass-calendar]').textContent(),/Önizleme.*başlangıç tarihi duyurulmadı/);
 assert.equal(await pass.locator('[data-track="free"] [data-tier]').count(),100);
 assert.equal(await pass.locator('[data-track="free"] [data-reward="true"]').count(),33);
 assert.equal(await pass.locator('[data-track="premium"] [data-reward="true"]').count(),100);
 assert.equal(await pass.locator('[data-track="premium"] [data-status="passLock"]').count(),100);
 assert.deepEqual(await pass.locator('[data-track="premium"] [data-pass-set]').evaluateAll(cells=>cells.map(c=>[Number(c.dataset.tier),c.querySelectorAll('[data-pass-cosmetic]').length])),[[30,3],[60,3],[100,3]]);
 assert.deepEqual(await pass.locator('canvas.meta-set-preview').evaluateAll(list=>list.map(c=>c.getContext('2d').getImageData(20,25,1,1).data[3])),[255,255,255]);
 assert.equal(await pass.locator('[data-equip-pass-set]').count(),0);
 assert.deepEqual(await pass.locator('[data-track="free"] [data-reward-kind]').evaluateAll(list=>[...new Set(list.map(e=>e.dataset.rewardKind))]),['parts','crystals','crate','boost']);
 assert.match(await pass.locator('.meta-pass-rewards-guide').innerText(),/Parça.*Sektör Ekipmanını geliştirmek/);
 await pass.locator('[data-pass-jump="60"]').tap();
 assert.ok(await pass.locator('[data-track="premium"] .meta-track').evaluate(e=>e.scrollLeft>0));
 assert.match(await pass.locator('[data-pass-xp]').textContent(),/6 \/ 18 XP.*12 XP/);
 assert.equal(await pass.locator('[data-track="free"] [data-tier="1"]').getAttribute('data-status'),'unclaimed');
 assert.equal(await pass.locator('[data-track="free"] [data-tier="3"]').getAttribute('data-status'),'empty');
 assert.equal(await pass.locator('[data-track="free"] [data-tier="4"]').getAttribute('data-status'),'tierLock');
 const before=await data();
 await pass.getByRole('button',{name:'Sezon ödülü',exact:true}).tap();
 const preview=page.locator('#meta-overlay[open].meta-season-preview');
 assert.match(await preview.innerText(),/33 \/ 100/);
 assert.match(await preview.innerText(),/100 \/ 100/);
 assert.match(await preview.innerText(),/satışta değil/);
 assert.equal(await preview.locator('button').count(),2,'preview has only Done and close');
 await preview.getByRole('button',{name:'Geçide git',exact:true}).tap();
 await page.waitForFunction(()=>history.state?.metaUI==='main'&&!document.querySelector('#meta-overlay').open);
 assert.deepEqual(await data(),before,'preview cannot charge, unlock, or grant');
 await claim.tap();await collect();
 const tierOne=await data();
 assert.deepEqual(tierOne.currencies,{...before.currencies,parca:before.currencies.parca+8});
 assert.equal(await pass.locator('[data-track="free"] [data-tier="1"]').getAttribute('data-status'),'claimed');
 assert.equal(await page.evaluate(()=>MetaRuntime.action('seasonUnlock').ok),false,'no former crystal purchase path');
 assert.equal(await page.evaluate(()=>MetaRuntime.action('seasonClaim').ok),false,'duplicate claim refused');
 assert.deepEqual(await data(),tierOne);
 await page.evaluate(()=>{
  const r=EndlessOperations.transactMeta('qa:100-tier-demo-entitlement','disposable existing Premium entitlement',d=>{
   d.season.xp=1800;d.season.premiumUnlocked=true;return {ok:true};
  });
  if(!r.ok)throw new Error(r.message);
  MetaUI.refresh();
 });
 await claim.tap();await collect();
 const final=await data();
 assert.equal(final.s.claimed,100);assert.equal(final.s.premiumClaimed,100);
 assert.deepEqual(final.skins,await page.evaluate(()=>MetaConfig.season.cosmetics.map(c=>c.id)));
 assert.equal(await pass.locator('[data-equip-pass-set]').count(),3);
 assert.equal(await page.evaluate(()=>MetaRuntime.action('seasonClaim').ok),false);
 assert.deepEqual(await data(),final,'retry cannot credit Premium or Free a second time');
 assert.deepEqual(final.currencies,{...before.currencies,parca:before.currencies.parca+287,kristal:before.currencies.kristal+380});
 // Other test flows can already have earned crates from real completed waves.
 // Assert the full, exact grant without discarding that earned stock.
 assert.equal(final.stock.crate,before.stock.crate+9);
 assert.equal(final.stock.boost,before.stock.boost+6);
 await pass.locator('.meta-close').tap();
 await page.waitForFunction(()=>!document.querySelector('#meta-center')?.open&&!history.state?.metaUI);
 await page.reload();await page.waitForFunction(()=>window.MetaRuntime&&window.MetaUI);
 assert.deepEqual(await page.evaluate(()=>MetaRuntime.ownedPassSkins()),final.skins);
}
module.exports={verifySeasonPass};
