// Endless, real first wave in a disposable guest: no seeded gold, kills or rewards.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const playwright = require('playwright');
const root = path.resolve(process.env.TOWER_WEB_ROOT || path.join(__dirname, '..'));
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'};
const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
});

async function main() {
    const engine = process.env.BROWSER_ENGINE || 'chromium';
    await new Promise((resolve,reject) => server.once('error',reject).listen(0,'127.0.0.1',resolve));
    const url = 'http://127.0.0.1:' + server.address().port + '/';
    let browser;
    try {
        browser = await playwright[engine].launch({headless:true, executablePath:engine === 'chromium' ? process.env.CHROMIUM_PATH : undefined});
        for (const [width,height] of [[844,390],[1376,975]]) {
            const c = await browser.newContext({viewport:{width,height},hasTouch:true});
            try {
                await c.route('**/*', route => {
                    const target = route.request().url();
                    if (target.startsWith(url)) return route.continue();
                    if (!target.startsWith('https://cdn.tailwindcss.com')) return route.abort();
                    return process.env.DECK_TAILWIND_PATH
                        ? route.fulfill({contentType:'text/javascript',path:process.env.DECK_TAILWIND_PATH})
                        : route.continue();
                });
                await c.addInitScript(() => localStorage.setItem('towerDefenseLanguage','tr'));
                const page = await c.newPage(), errors = [];
                page.on('pageerror', e => errors.push(e.message));
                await page.goto(url,{waitUntil:'domcontentloaded'});
                await page.waitForFunction(() => typeof GameModeRuntime !== 'undefined' && typeof game !== 'undefined');
                await page.evaluate(() => {
                    const original = drawBattleImpact;
                    window.testBattleImpacts = 0;
                    drawBattleImpact = function (...args) { window.testBattleImpacts++; return original(...args); };
                });
                await page.locator("#mode-main-menu button[onclick=\"enterGameMode('endless')\"]").tap();
                const guide = page.locator('#battle-first-upgrade');
                await guide.waitFor();
                assert.match(await guide.textContent(),/Kule otomatik ateş eder/);
                assert.equal(await guide.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
                assert.equal(await page.locator('#meta-center[open]').count(),0,'daily reward never takes over the first battle');
                const checkout = await page.evaluate(()=>[game.gold,MetaRuntime.getState().streak.day]);
                assert.equal(checkout[1],1,'nonmodal startup still applies the daily reward');
                assert.ok(checkout[0]>=25);
                const meter = page.locator('#signal-wave-meter');
                await meter.waitFor();
                await page.locator('#meta-command-shelf [data-upgrade="damage"]').tap();
                await guide.waitFor({state:'hidden'});
                const speed = page.locator('#meta-command-bar > button').first();
                await speed.tap();
                await speed.tap();
                await page.waitForFunction(() => {
                    const meter = document.querySelector('#signal-wave-meter');
                    return game.wave === 1 && game.waveKills > 0 && Number(meter?.getAttribute('aria-valuenow')) > 0 && window.testBattleImpacts > 0;
                },null,{timeout:45000});
                await page.waitForFunction(() => {
                    const el = document.querySelector('#battle-moment');
                    return game.wave === 2 && el?.matches('[data-kind="clear"].is-visible') && el?.dataset.nextWave === '2';
                },null,{timeout:75000, polling:50});
                assert.equal(await page.locator('#meta-center[open]').count(),0,'reward notices never interrupt the live wave');
                const receipt = page.locator('#battle-moment');
                assert.match(await receipt.locator('#battle-title').textContent(),/DALGA 01 TEMİZLENDİ/);
                assert.match(await receipt.locator('#battle-subtitle').textContent(),/Sırada dalga 2 · Boss’a 3 dalga/);
                const rect = await receipt.boundingBox();
                assert.ok(rect.x >= 0 && rect.x + rect.width <= width && rect.y >= 0 && rect.y + rect.height <= height);
                assert.equal(await receipt.evaluate(el => getComputedStyle(el).pointerEvents),'none');
                await page.evaluate(() => showBattleMoment('wave',{wave:2}));
                assert.equal(await receipt.getAttribute('data-kind'),'clear');
                const reduced = await page.evaluate(() => {
                    Fx.configure({reducedMotion:true});
                    if (!isPaused) togglePause();
                    const count = window.testBattleImpacts;
                    if (enemies[0]) enemies[0].hitFlash = 1;
                    renderGame();
                    renderBattleMoment('clear',{wave:1,nextWave:2,gold:12});
                    return {impacts:window.testBattleImpacts-count, reward:document.querySelector('.battle-reward')?.textContent,
                        animation:getComputedStyle(document.querySelector('.battle-frame')).animationName};
                });
                assert.deepEqual(reduced,{impacts:0,reward:'+12 ALTIN',animation:'none'});
                assert.ok(await page.evaluate(() => game.stats.totalKills >= 14),'real first wave killed normal enemies');
                await page.evaluate(() => {
                    if (!isPaused) togglePause();
                    saveGame(true);
                });
                await page.reload({waitUntil:'domcontentloaded'});
                await page.waitForFunction(() => typeof game !== 'undefined' && game.wave === 2);
                // Pick up a later save fixture, then drive defeats through the actual
                // damage/update loop. The retry itself uses the player's touch control.
                await page.locator("#mode-main-menu button[onclick=\"enterGameMode('endless')\"]").tap();
                const before = await page.evaluate(() => {
                    game.wave=20; game.highestWave=20; game.waveTargetKills=19;
                    game.holdWave=false; game.consecutiveDefeats=0;
                    _syncShadow(); enemies=[]; projectiles=[]; resetSectorBoss();
                    const snapshot=[game.highestWave,game.upgrades.damage,game.gold,game.crystals];
                    tower.hp=1; tower.shield=0; damageTower(10000,null); updateGame(2.6);
                    return snapshot;
                });
                const retry=page.locator('#command-boss-retry');
                await retry.waitFor();
                const after=await page.evaluate(() => {
                    tower.hp=1; tower.shield=0; damageTower(10000,null);
                    tower.hp=1; tower.shield=0; damageTower(10000,null);
                    updateGame(2.6);
                    return {wave:game.wave, quota:game.waveTargetKills, hold:game.holdWave,
                        snapshot:[game.highestWave,game.upgrades.damage,game.gold,game.crystals]};
                });
                assert.deepEqual(after,{wave:18,quota:18,hold:true,snapshot:before});
                await page.reload({waitUntil:'domcontentloaded'});
                await page.waitForFunction(() => game.wave===18 && game.holdWave && game.waveTargetKills===18);
                await page.locator("#mode-main-menu button[onclick=\"enterGameMode('endless')\"]").tap();
                const idle=await page.evaluate(() => {
                    // Isolate the old 60-second auto-return timer from combat.
                    enemies=[];projectiles=[]; const savedTimer=spawnTimer; spawnTimer=999;
                    for(let i=0;i<1200;i++)updateGame(.1);
                    spawnTimer=savedTimer;
                    const start=game.gold;
                    for(let i=0;i<game.waveTargetKills;i++){spawnEnemy(false);killEnemy(enemies.at(-1));}
                    return {wave:game.wave,hold:game.holdWave,timer:game.holdWaveTimer,gold:game.gold-start,
                        next:getBulkUpgradeInfo('damage').totalCost};
                });
                assert.equal(idle.wave,18);
                assert.equal(idle.hold,true);
                assert.equal(idle.timer,0,'two simulated minutes do not start the rematch');
                assert.ok(idle.gold>=idle.next,'one clear pays for this fixture’s next damage upgrade');
                await page.locator('#meta-command-shelf .command-all-upgrades').tap();
                await page.locator('#meta-command-upgrades [data-upgrade="damage"]').tap();
                const upgraded=await page.evaluate(() => game.upgrades.damage);
                assert.ok(upgraded>before[1]);
                await page.locator('#meta-command-shelf .command-all-upgrades').tap();
                await page.locator('#meta-command-rail [data-view="archive"]').tap();
                await page.getByRole('button',{name:'Sandık aç · 100',exact:true}).tap();
                await page.locator('#meta-overlay').getByRole('button',{name:'Devam',exact:true}).tap();
                assert.equal(await page.locator('.meta-item[data-owned="true"]').count(),1);
                await page.locator('#meta-center .meta-close').tap();
                assert.deepEqual(await page.evaluate(() => [game.wave,game.holdWave]),[18,true]);
                await retry.tap();
                await page.waitForFunction(() => game.wave===18 && !game.holdWave);
                const rematch=await page.evaluate(() => {
                    for(let i=0;i<36;i++){spawnEnemy(false);killEnemy(enemies.at(-1));}
                    return {wave:game.wave, types:enemies.map(e=>e.type), damage:game.upgrades.damage};
                });
                assert.deepEqual(rematch,{wave:20,types:['boss'],damage:upgraded});
                assert.deepEqual(errors,[]);
                console.log('PASS', engine, width+'x'+height, 'first wave, two-minute hold, shop, crate, reload and touch rematch');
            } finally { await c.close(); }
        }
    } finally {
        if (browser) await browser.close();
        server.close();
    }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
