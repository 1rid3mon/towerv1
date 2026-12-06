/* Real dialog, local disposable storage and the exact web payload from the offline APK. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, webkit } = require('playwright');
const root = path.resolve(process.argv[2] || '.');
assert.ok(fs.existsSync(path.join(root,'qa/offline.js')), 'Pass the staged assets/web directory');
const evidence = process.env.DAILY_SCREENSHOTS;
if (evidence) fs.mkdirSync(evidence,{recursive:true});
const origin = 'https://appassets.androidplatform.net';
const mime = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml',
    '.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
(async () => {
    const web = process.env.BROWSER_ENGINE === 'webkit';
    const browser = await (web ? webkit : chromium).launch({headless:true,executablePath:web ? undefined : process.env.CHROMIUM_PATH});
    try {
        for (const [width,height] of [[568,320],[390,780],[740,360],[1180,820]]) {
            const reducedMotion = width === 390 ? 'reduce' : 'no-preference';
            const context = await browser.newContext({viewport:{width,height},hasTouch:true,reducedMotion});
            try {
                const errors = [];
                const page = await context.newPage();
                page.on('pageerror', e => errors.push(e.message));
                await page.route('**/*', async route => {
                    const url = new URL(route.request().url());
                    const file = path.resolve(root,'.'+url.pathname);
                    if (url.origin !== origin || !file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.abort();
                    await route.fulfill({path:file,contentType:mime[path.extname(file)] || 'application/octet-stream'});
                });
                await page.goto(origin+'/index.html');
                await page.waitForFunction(() => typeof qaBack === 'function' && typeof game !== 'undefined');
                const entry = page.locator('#mode-menu-daily-missions');
                const board = page.locator('#daily-missions-modal');
                await entry.tap();
                assert.equal(await board.locator('[data-mission]').count(),4);
                assert.equal(await board.locator('[data-ops-mission]').count(),3);
                assert.equal(await board.locator('[data-mission="daily-boss"] .daily-ops-amount').innerText(),'0 / 1');
                assert.equal(await board.locator('[data-mission="daily-boss"] button').innerText(),'Git');
                await board.locator('[data-daily-period="weekly"]').tap();
                assert.equal(await board.locator('[data-ops-mission]').count(),1);
                assert.match(await board.locator('[data-ops-mission] .daily-ops-payout').innerText(),/120/);
                assert.equal(await board.locator('[data-ops-mission] .daily-ops-amount').innerText(),'0 / 20');
                await board.locator('[data-daily-period="career"]').tap();
                assert.equal(await board.locator('[data-ops-mission] .daily-ops-amount').innerText(),'0 / 3');
                await board.locator('[data-daily-period="daily"]').tap();
                assert.equal(await board.evaluate(el=>el.open),true);
                await page.keyboard.press('Escape');
                assert.equal(await board.isVisible(),false);
                assert.equal(await entry.evaluate(e=>e===document.activeElement),true);

                // Existing daily mission logic awards exactly once, with a real first click and no extra resources.
                const before = await page.evaluate(()=>{
                    const state = readDailyMissionState();
                    game.stats.totalKills = state.baseline.kills+50;
                    return [game.gold,game.crystals];
                });
                await entry.tap();
                const ready=board.locator('#daily-missions-ready');
                assert.match(await ready.innerText(),/^1 · Alınabilir ödül$/);
                const claim = board.locator('[data-daily-claim=daily-kills]');
                await claim.tap();
                assert.equal(await board.locator('[data-mission=daily-kills]').getAttribute('data-state'),'claimed');
                assert.equal(await ready.isHidden(),true);
                assert.equal(await board.locator('[data-mission]').last().getAttribute('data-mission'),'daily-kills');
                assert.equal(await board.locator('#daily-missions-count').evaluate(e=>e.value),1);
                assert.match(await board.locator('#daily-missions-receipt').textContent(),/250.*4/);
                await page.evaluate(()=>claimDailyMission('daily-kills'));
                // Wait for the real periodic game economy check, which used to remove a valid payout.
                await page.waitForTimeout(650);
                assert.deepEqual(await page.evaluate(()=>[game.gold,game.crystals]),[before[0]+250,before[1]+4]);
                assert.equal(await board.locator('[data-daily-claim=daily-kills]').count(),0);
                assert.equal(await board.locator('#daily-missions-close-action').evaluate(e=>e===document.activeElement),true);
                assert.ok(await board.evaluate(el=>{
                    const b=el.querySelector('.daily-ops-panel'), r=b.getBoundingClientRect();
                    return r.left>=0 && r.right<=innerWidth+.5 && r.top>=0 && r.bottom<=innerHeight+.5 && b.scrollWidth<=b.clientWidth+1;
                }));
                if (evidence) { await page.waitForTimeout(525); await page.screenshot({path:path.join(evidence,`${width}x${height}-missions.png`)}); }
                await board.locator('#daily-missions-close-action').tap();
                assert.equal(await entry.evaluate(e=>e===document.activeElement),true);

                await page.reload();
                await page.waitForFunction(()=>typeof qaBack === 'function' && typeof game !== 'undefined');
                assert.deepEqual(await page.evaluate(()=>[game.gold,game.crystals]),[before[0]+250,before[1]+4]);

                await page.evaluate(()=>{
                    for(let i=1;i<=20;i++) EndlessOperations.record(i);
                });
                const xpBefore=await page.evaluate(()=>MetaRuntime.getState().season.xp);
                await entry.tap();
                await board.locator('[data-daily-period="weekly"]').tap();
                assert.match(await ready.innerText(),/^1 · Alınabilir ödül$/);
                if (evidence) await page.screenshot({path:path.join(evidence,`${width}x${height}-weekly.png`)});
                await board.locator('[data-ops-claim="weekly:waves"]').tap();
                assert.equal(await board.locator('[data-ops-mission="weekly:waves"]').getAttribute('data-state'),'claimed');
                assert.equal(await page.evaluate(()=>MetaRuntime.getState().season.xp),xpBefore+120);
                assert.equal(await page.evaluate(()=>EndlessOperations.claimTask('weekly','waves').ok),false);
                await board.locator('#daily-missions-close-action').tap();
                await page.reload();
                await entry.tap();
                await board.locator('[data-daily-period="weekly"]').tap();
                assert.equal(await board.locator('[data-ops-mission="weekly:waves"]').getAttribute('data-state'),'claimed');
                assert.equal(await page.evaluate(()=>MetaRuntime.getState().season.xp),xpBefore+120);
                await board.locator('[data-daily-period="daily"]').tap();
                await board.locator('[data-mission="daily-boss"] .daily-ops-go').tap();
                assert.equal(await board.isVisible(),false);
                const menu = page.locator('#mode-main-menu');
                assert.equal(await menu.evaluate(m=>m.classList.contains('menu-hidden')),true);
                await page.waitForFunction(()=>MetaRuntime.getState().streak.lastClaimDay===MetaModel.localDay());
                const actual = await page.evaluate(()=>MetaRuntime.getState().currencies);
                assert.equal(await page.locator('#meta-center[open]').count(),0,'no modal forced on joining battle');
                await page.evaluate(()=>MetaUI.open('streak'));
                const daily = page.locator('#meta-center[open]');
                await daily.locator('.streak-crate').waitFor();
                assert.equal(await daily.locator('.streak-transmission').evaluate(el=>el.classList.contains('is-new')),reducedMotion!=='reduce');
                assert.equal(await daily.locator('.streak-scene').evaluate(e=>getComputedStyle(e,'::after').content),'none');
                assert.doesNotMatch(await daily.locator('.streak-transmission').evaluate(e=>getComputedStyle(e).backgroundImage),/relay-keyart/);
                assert.equal(await daily.locator('.streak-day[aria-current=step]').count(),1);
                assert.equal(await daily.locator('.streak-day').count(),7);
                assert.deepEqual(await daily.locator('.streak-loot li strong').allTextContents(),['+6','+150','+100']);
                assert.equal(await daily.locator('.streak-piko').evaluate(async im=>{await im.decode();return im.naturalWidth>0;}),true);
                assert.ok(await daily.locator('.streak-rail').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
                if (evidence) { await page.waitForTimeout(675); await page.screenshot({path:path.join(evidence,`${width}x${height}-supply.png`)}); }
                await daily.locator('.meta-close').tap();
                await page.evaluate(()=>MetaUI.open('streak'));
                assert.equal(await daily.locator('.streak-transmission.is-new').count(),0,'no repeated celebration when reopening');
                assert.deepEqual(await page.evaluate(()=>MetaRuntime.getState().currencies),actual);
                assert.deepEqual(errors,[]);
                console.log('PASS daily operations',width,height,reducedMotion);
            } finally { await context.close(); }
        }
    } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
