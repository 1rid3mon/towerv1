// Disposable guest verifies boss HUD, recovery, and real touch retry across orientations.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const playwright = require('playwright');
const root = path.resolve(__dirname, '..');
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
        browser = await playwright[engine].launch({headless:true,executablePath:engine === 'chromium' ? process.env.CHROMIUM_PATH : undefined});
        for (const [width,height] of [[568,320],[390,780],[1376,975]]) {
            const c = await browser.newContext({viewport:{width,height},hasTouch:true});
            try {
                await c.route('**/*', route => {
                    const request = route.request().url();
                    if (request.startsWith(url)) return route.continue();
                    if (!request.startsWith('https://cdn.tailwindcss.com')) return route.abort();
                    return process.env.DECK_TAILWIND_PATH
                        ? route.fulfill({contentType:'text/javascript',path:process.env.DECK_TAILWIND_PATH})
                        : route.continue();
                });
                await c.addInitScript(() => localStorage.setItem('towerDefenseLanguage','tr'));
                const page=await c.newPage(), errors=[];
                page.on('pageerror',e=>errors.push(e.message));
                await page.goto(url,{waitUntil:'domcontentloaded'});
                await page.waitForFunction(() => typeof GameModeRuntime !== 'undefined' && typeof game !== 'undefined');
                await page.locator("#mode-main-menu button[onclick=\"enterGameMode('endless')\"]").tap();
                const startup=page.locator('#meta-center[open] .meta-close');
                for (let i=0;i<4;i++) {
                    await page.waitForFunction(() => document.querySelector('#meta-center[open]') || window.MetaRuntime?.pending().length===0);
                    if (!await startup.isVisible()) break;
                    await startup.tap();
                }
                const portrait=height>width;
                const goal=page.locator(portrait ? '#ui-sector-countdown' : '#signal-sector-boss [data-boss-status]');
                await goal.waitFor();
                assert.match(await goal.textContent(),/Ara boss · 4 dalga/);
                await page.evaluate(() => {
                    if (!isPaused) togglePause();
                    game.wave=4;game.highestWave=4;game.waveKills=6;game.waveTargetKills=15;
                    enemies.length=0; resetSectorBoss(); window._syncShadow?.(); updateHUD(); MetaCommand.refresh(true);
                });
                assert.match(await goal.textContent(),/Ara boss · 1 dalga/);
                const waveReadout=page.locator(portrait ? '#ui-wave-progress-text' : '#signal-wave-meter [data-wave-count]');
                assert.equal((await waveReadout.textContent()).replace(/\s/g,''),'6/15');
                const reading=await waveReadout.boundingBox();
                assert.ok(reading.width>0 && reading.x>=0 && reading.x+reading.width<=width && reading.y>=0 && reading.y+reading.height<=height);
                if(!portrait)assert.equal(await page.locator('#signal-wave-meter').getAttribute('aria-valuetext'),'6 / 15 düşman');
                const duel=await page.evaluate(() => {
                    // Carry a normal enemy and enemy shot over from the old wave deliberately.
                    spawnEnemy(false);
                    projectiles.push({fromEnemy:true,legacyFixture:true});
                    game.waveKills=game.waveTargetKills;completeWave();
                    const initial={wave:game.wave,types:enemies.map(e=>e.type),oldShots:projectiles.some(p=>p.legacyFixture)};
                    const boss=enemies[0];
                    initial.inFrame=boss.x>0&&boss.x<canvas.width&&boss.y>0&&boss.y<canvas.height;
                    boss.x=tower.x+Math.min(82,canvas.width*.25);boss.y=tower.y;
                    boss.duelRockCooldown=0;
                    let paintedWarning=0,paintedRock=0;
                    const oldWarn=drawDuelBoulderWarning,oldRock=drawDuelBoulder;
                    drawDuelBoulderWarning=function(...args){paintedWarning++;return oldWarn(...args);};
                    drawDuelBoulder=function(...args){paintedRock++;return oldRock(...args);};
                    game.settings.showRange=false;
                    isPaused=false;spawnTimer=0;updateGame(.05);renderGame();
                    const warning=boss.duelRockWindup>0;
                    for(let i=0;i<17;i++)updateGame(.05);
                    renderGame();
                    drawDuelBoulderWarning=oldWarn;drawDuelBoulder=oldRock;
                    const rock=projectiles.find(p=>p.duelBoulder);
                    const open={warning,paintedWarning,paintedRock,rock:!!rock,hostiles:enemies.length,kills:game.waveKills};
                    // Go through the real damage path. No quota was fulfilled.
                    dealDamageToEnemy(boss,boss.maxHp*5);
                    if(!isPaused)togglePause();
                    window.TowerBossCinemaV15?.dismiss();updateHUD();MetaCommand.refresh(true);
                    return {initial,open,finished:game.wave,hostileShots:projectiles.filter(p=>p.fromEnemy).length};
                });
                assert.deepEqual(duel.initial,{wave:5,types:['boss'],oldShots:false,inFrame:true});
                assert.deepEqual(duel.open,{warning:true,paintedWarning:1,paintedRock:1,rock:true,hostiles:1,kills:0});
                assert.equal(duel.finished,6,'only the boss is needed to finish the duel');
                assert.equal(duel.hostileShots,0,'no boss projectile survives victory');
                assert.match(await goal.textContent(),/Sektör bossu · 4 dalga/);
                const card=page.locator(portrait ? '#portrait-boss-card' : '#signal-sector-boss');
                const retry=page.locator(portrait ? '#portrait-boss-retry' : '#command-boss-retry');
                const meter=card.getByRole('progressbar',{name:'Boss canı'});
                const fight=await page.evaluate(() => {
                    if (!isPaused) togglePause();
                    game.wave=210; game.highestWave=210; game.holdWave=false;
                    game.upgrades.damage=4;
                    enemies.length=0;
                    resetSectorBoss(); window._syncShadow?.(); ensureSectorBoss();
                    const boss=enemies.find(e=>e.type==='boss');
                    updateHUD(); MetaCommand.refresh(true); window.TowerBossCinemaV15?.dismiss();
                    return {name:boss.name,max:boss.maxHp};
                });
                await meter.waitFor();
                assert.match(await card.innerText(),/%100/);
                assert.ok((await card.innerText()).includes(fight.name));
                const onHit=await page.evaluate(() => {
                    const boss=enemies.find(e=>e.type==='boss');
                    dealDamageToEnemy(boss,boss.maxHp*.36,true);
                    updateHUD(); MetaCommand.refresh(true);
                    return Math.ceil(boss.hp/boss.maxHp*100);
                });
                assert.ok(onHit>0 && onHit<100);
                assert.equal(await meter.getAttribute('aria-valuenow'),String(onHit));
                let bounds=await card.boundingBox();
                assert.ok(bounds.x>=0 && bounds.y>=0 && bounds.x+bounds.width<=width && bounds.y+bounds.height<=height);
                await page.evaluate(() => {
                    triggerTowerDefeat(); recoverFromDefeat();
                    window.TowerBossCinemaV15?.dismiss(); updateHUD(); MetaCommand.refresh(true);
                });
                assert.deepEqual(await page.evaluate(() => [game.wave,game.highestWave,game.upgrades.damage,game.holdWave]),[209,210,4,true]);
                await meter.waitFor({state:'hidden'});
                assert.match(await card.innerText(),/Rövanş hazırlığı/);
                assert.match(await card.innerText(),/Yükseltmeler duruyor · Boss dalgası 210/);
                bounds=await retry.boundingBox();
                assert.ok(bounds.width>=44 && bounds.height>=44 && bounds.x>=0 && bounds.y>=0 && bounds.x+bounds.width<=width && bounds.y+bounds.height<=height);
                await retry.tap();
                assert.deepEqual(await page.evaluate(() => [game.wave,game.holdWave]),[209,false]);
                await retry.waitFor({state:'hidden'});
                assert.match(await card.innerText(),/Bu dalgayı bitir · Sırada boss/);
                await page.evaluate(() => {
                    if (!isPaused) togglePause();
                    game.waveKills=game.waveTargetKills;
                    completeWave(); updateHUD(); MetaCommand.refresh(true);
                });
                const returned=await page.evaluate(() => {
                    const bosses=enemies.filter(e=>e.type==='boss');
                    return {wave:game.wave,upgrade:game.upgrades.damage,count:bosses.length,max:bosses[0]?.maxHp};
                });
                assert.deepEqual(returned,{wave:210,upgrade:4,count:1,max:fight.max});
                await meter.waitFor();
                assert.equal(await meter.getAttribute('aria-valuenow'),'100');
                assert.deepEqual(errors,[]);
                console.log('PASS',engine,width+'x'+height,'solo boss matchup, boulder telegraph, no kill quota, health and retry');
            } finally { await c.close(); }
        }
    } finally {
        if (browser) await browser.close();
        server.close();
    }
}
main().catch(e=>{console.error(e);process.exitCode=1});
