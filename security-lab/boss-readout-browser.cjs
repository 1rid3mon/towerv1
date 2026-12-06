// Disposable guest verifies boss HUD, recovery, and real touch retry across orientations.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const playwright = require('playwright');
const root = process.env.QA_OFFLINE_BOSS_ROOT
    ? path.resolve(process.env.QA_OFFLINE_BOSS_ROOT)
    : path.resolve(__dirname, '..');
if (process.env.QA_OFFLINE_BOSS_ROOT) {
    assert.ok(fs.existsSync(path.join(root, 'qa/offline.js')), 'use the extracted offline release files');
}
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'};
const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
});

async function assertEarlyBossRecovery(page, portrait, wave) {
    const retry = page.locator(portrait ? '#portrait-boss-retry' : '#command-boss-retry');
    const before = await page.evaluate((wave) => {
        isPaused = true;
        game.wave = wave - 1; game.highestWave = wave - 1;
        game.bossRetryWave = 0; game.holdWave = false;
        game.upgrades.damage = 4;
        enemies = []; projectiles = []; resetSectorBoss(); _syncShadow();
        spawnEnemy(false);
        projectiles.push({fromEnemy:true});
        game.waveKills = game.waveTargetKills;
        completeWave();
        const entry = [game.wave, game.waveKills, enemies.map(e => e.type), projectiles.length];
        const balance = [game.gold, game.crystals];
        triggerTowerDefeat();
        recoverFromDefeat();
        updateHUD(); MetaCommand.refresh(true);
        return {entry, balance, prep:[game.wave, game.bossRetryWave, game.holdWave, game.upgrades.damage, game.gold, game.crystals]};
    }, wave);
    assert.deepEqual(before.entry, [wave, 0, ['boss'], 0]);
    assert.deepEqual(before.prep, [wave-2, wave, true, 4, ...before.balance]);
    await retry.waitFor();
    if (portrait) {
        assert.equal(await page.locator('#btn-hold-wave').isVisible(), false, 'only the explicit rematch control can resume boss progression');
    }
    const harvest = await page.evaluate(() => {
        toggleHoldWave();
        const untouched = game.holdWave;
        isPaused = false;
        enemies = []; projectiles = []; spawnTimer = 9999;
        for (let i=0;i<1200;i++) updateGame(.1);
        isPaused = true;
        spawnEnemy(false);
        const enemy = enemies.find(e=>e.type!=='boss');
        const gold = game.gold;
        dealDamageToEnemy(enemy,enemy.maxHp*5);
        for(let i=0;i<5;i++){
            game.waveKills = game.waveTargetKills;
            completeWave();
        }
        saveGame(true);
        return {untouched, gained:game.gold>gold, prep:[game.wave, game.bossRetryWave, game.holdWave, game.upgrades.damage, game.gold, game.crystals]};
    });
    assert.equal(harvest.untouched, true);
    assert.equal(harvest.gained, true);
    assert.deepEqual(harvest.prep.slice(0,4),[wave-2,wave,true,4]);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    const startup=page.locator('#meta-center[open] .meta-close');
    for(let i=0;i<4 && await startup.isVisible();i++) await startup.tap();
    await retry.waitFor();
    assert.deepEqual(await page.evaluate(() => [game.wave,game.bossRetryWave,game.holdWave,game.upgrades.damage,game.gold,game.crystals]),harvest.prep);
    await retry.tap();
    const won = await page.evaluate(() => {
        isPaused = true;
        const approach = [];
        for(let i=0;i<2;i++){
            game.waveKills=game.waveTargetKills;
            completeWave();
            approach.push(game.wave);
        }
        const types=enemies.map(e=>e.type);
        const boss=enemies.find(e=>e.type==='boss');
        const kills=game.waveKills;
        const quota=game.waveTargetKills;
        projectiles.push({fromEnemy:true,duelBoulder:true});
        dealDamageToEnemy(boss,boss.maxHp*5);
        return {approach,types,kills,quota,after:[game.wave,game.bossRetryWave,game.holdWave,game.upgrades.damage,projectiles.length]};
    });
    assert.deepEqual(won.approach,[wave-1,wave]);
    assert.deepEqual(won.types,['boss']);
    assert.ok(won.kills < won.quota);
    assert.deepEqual(won.after,[wave+1,0,false,4,0]);
}

async function assertThreats(page, card, width, height, engine) {
    const cases = [
        [5,'boulder','Kaya atışı hazırlanıyor'],
        [5,'contact','Yakın darbe hazırlanıyor'],
        [15,'cannon','Top şarj oluyor'],
        [15,'volley','Yaylım ateşi geliyor'],
        [25,'dash','Atılım geliyor'],
        [35,'frost','Dondurucu atış geliyor'],
        [45,'volley','Yaylım ateşi geliyor']
    ];
    for (const [wave, cue, copy] of cases) {
        const state = await page.evaluate(({wave,cue}) => {
            game.wave=wave;game.highestWave=wave;game.bossRetryWave=0;game.holdWave=false;
            gameSpeed=1;isDefeated=false;isPaused=false;_syncShadow();
            tower.hp=tower.maxHp;tower.fireCooldown=9999;tower.frostSlowTimer=0;
            enemies=[];projectiles=[];rings=[];floatingTexts=[];resetSectorBoss();ensureSectorBoss();
            const boss=enemies[0];
            boss.x=tower.x+Math.min(70,boss.stopDistOverride??70);boss.y=tower.y;
            boss.attackCooldown=.4;
            if(cue==='boulder') {boss.x=tower.x+75;boss.duelRockCooldown=0;}
            if(cue==='contact') {boss.x=tower.x+30;boss.duelRockCooldown=999;}
            if(cue==='dash') {boss.x=tower.x+100;boss.dashCooldown=.01;}
            if(cue==='cannon') {boss.attackCooldown=0;boss.v12Combat.artilleryShots=2;}
            updateGame(.02);
            isPaused=true;updateHUD();MetaCommand.refresh(true);
            return {cue:endlessBossThreatCue(boss),boss:boss.subType,projectiles:projectiles.filter(p=>p.fromEnemy).length};
        }, {wave,cue});
        assert.equal(state.cue,cue,JSON.stringify(state));
        assert.equal(state.projectiles,0,'warning precedes the attack');
        const actual=card.locator('.boss-live-detail');
        assert.equal(await actual.getAttribute('data-threat'),cue);
        assert.equal(await actual.innerText(),copy);
        assert.equal(await actual.evaluate(el=>getComputedStyle(el).animationName),'none');
        const bounds=await actual.boundingBox();
        assert.ok(bounds && bounds.height>0&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width+1&&bounds.y+bounds.height<=height+1,JSON.stringify({cue,bounds,width,height}));
        if(cue==='frost' && width===568) {
            const elements=await page.evaluate(()=>{
                const frame=document.querySelector('#battle-moment[data-duel-opening="true"] .battle-frame').getBoundingClientRect();
                const tasks=document.querySelector('#meta-command-shortcuts .command-tasks').getBoundingClientRect();
                return {introTop:frame.top,tasksBottom:tasks.bottom,warningTakesPriority:getComputedStyle(document.querySelector('#battle-moment')).visibility==='hidden'};
            });
            assert.ok(elements.introTop>=elements.tasksBottom && elements.warningTakesPriority,JSON.stringify(elements));
        }
        if(cue==='frost' && process.env.BOSS_SCREEN_DIR) {
            await page.screenshot({path:path.join(process.env.BOSS_SCREEN_DIR,`boss-cue-${engine}-${width}x${height}.png`)});
        }
        const noStale=await page.evaluate(()=>{
            const boss=enemies.find(e=>e.type==='boss');
            // Stand far beyond effective firing range; ranged cooldown pauses there.
            if (boss.isRanged) {
                boss.x=tower.x+500;
                isPaused=false;
                updateGame(.02);
                isPaused=true;
                if(endlessBossThreatCue(boss)!=='')return false;
            }
            isDefeated=true;
            return endlessBossThreatCue(boss)==='';
        });
        assert.ok(noStale,'never advertise an out-of-range or defeated boss attack');
    }
}

async function main() {
    const engine = process.env.BROWSER_ENGINE || 'chromium';
    await new Promise((resolve,reject) => server.once('error',reject).listen(0,'127.0.0.1',resolve));
    const url = 'http://127.0.0.1:' + server.address().port + '/';
    let browser;
    try {
        browser = await playwright[engine].launch({headless:true,executablePath:engine === 'chromium' ? process.env.CHROMIUM_PATH : undefined});
        for (const [width,height] of [[568,320],[390,780],[1376,975]]) {
            if (process.env.BOSS_VIEWPORT && process.env.BOSS_VIEWPORT !== width+'x'+height) continue;
            const c = await browser.newContext({viewport:{width,height},hasTouch:true,
                reducedMotion: process.env.BOSS_REDUCED_MOTION === '1' ? 'reduce' : 'no-preference'});
            try {
                await c.route('**/*', route => {
                    const request = route.request().url();
                    if (request.startsWith(url)) return route.continue();
                    if (process.env.QA_OFFLINE_BOSS_ROOT) return route.abort();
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
                const secondary=page.locator('#mode-menu-more');
                const summary=secondary.locator('summary');
                await summary.tap();
                assert.equal(await secondary.evaluate(el=>el.open),true);
                assert.equal(await secondary.locator('.mode-menu-secondary-links').evaluate(el=>getComputedStyle(el).animationName),
                    process.env.BOSS_REDUCED_MOTION === '1' ? 'none' : 'station-secondary-unfold');
                await summary.tap();
                assert.equal(await secondary.evaluate(el=>el.open),false);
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
                    spawnCargoDrone();
                    const cargo = cargoDrones[0], cargoLife = cargo?.life;
                    projectiles.push({fromEnemy:true,legacyFixture:true});
                    game.waveKills=game.waveTargetKills;completeWave();
                    const initial={wave:game.wave,types:enemies.map(e=>e.type),oldShots:projectiles.some(p=>p.legacyFixture),
                        hiddenToast:document.getElementById('toast-msg').classList.contains('opacity-0'),
                        doubleEntrance:window.TowerBossCinemaV15?.state().phase==='1'};
                    const boss=enemies[0];
                    initial.inFrame=boss.x>0&&boss.x<canvas.width&&boss.y>0&&boss.y<canvas.height;
                    boss.x=tower.x+Math.min(82,canvas.width*.25);boss.y=tower.y;
                    boss.duelRockCooldown=0;
                    let paintedWarning=0,paintedRock=0,paintedCargo=0;
                    const oldWarn=drawDuelBoulderWarning,oldRock=drawDuelBoulder,oldCargo=drawCargoDrone;
                    drawDuelBoulderWarning=function(...args){paintedWarning++;return oldWarn(...args);};
                    drawDuelBoulder=function(...args){paintedRock++;return oldRock(...args);};
                    drawCargoDrone=function(...args){paintedCargo++;return oldCargo(...args);};
                    game.settings.showRange=false;
                    isPaused=false;spawnTimer=0;updateGame(.05);renderGame();
                    const warning=boss.duelRockWindup>0;
                    const notices = document.createElement('div');
                    syncEndlessBossReadout(notices,boss,false,game.wave);
                    const shot=notices.querySelector('[data-threat]')?.dataset.threat;
                    const contacted={...boss,duelRockWindup:0,attackCooldown:.35,x:tower.x+10,y:tower.y};
                    syncEndlessBossReadout(notices,contacted,false,game.wave);
                    const close=notices.querySelector('[data-threat]')?.dataset.threat;
                    syncEndlessBossReadout(notices,{...contacted,x:tower.x+200},false,game.wave);
                    const far=notices.querySelector('[data-threat]')?.dataset.threat;
                    if(shot!=='boulder'||close!=='contact'||far!==undefined)throw Error('wrong Titan warning');
                    const hasStaleWarning=()=>floatingTexts.some(text=>text.text==='KAYA ATIŞI');
                    const warningUsesLiveState = !hasStaleWarning();
                    for(let i=0;i<17;i++)updateGame(.05);
                    renderGame();
                    drawDuelBoulderWarning=oldWarn;drawDuelBoulder=oldRock;
                    const rock=projectiles.find(p=>p.duelBoulder);
                    const open={warning,paintedWarning,paintedRock,paintedCargo,cargoFrozen:Boolean(cargo&&cargo.life===cargoLife),
                        rock:!!rock,hostiles:enemies.length,kills:game.waveKills};
                    const balance = [game.gold,game.crystals,MetaRuntime.getState().currencies.kristal];
                    // Win while a projectile and a subsequent windup are present.
                    // No quota was fulfilled; use the real damage path.
                    boss.duelRockCooldown=0;
                    tickTitanBoulder(boss,.05,Math.hypot(boss.x-tower.x,boss.y-tower.y),getTowerRange());
                    const interrupted=boss.duelRockWindup>0;
                    dealDamageToEnemy(boss,boss.maxHp*5);
                    if(!isPaused)togglePause();
                    renderGame();drawCargoDrone=oldCargo;
                    const moment = document.getElementById('battle-moment');
                    updateHUD();MetaCommand.refresh(true);
                    return {initial,open,finished:game.wave,hostileShots:projectiles.filter(p=>p.fromEnemy).length,
                        warningUsesLiveState,interrupted,staleAfterWin:hasStaleWarning(),
                        resumedCargo:paintedCargo===1&&cargoDrones[0]===cargo, victory:moment.dataset.duelVictory,
                        receipt:[...moment.querySelectorAll('.battle-reward')].map(node=>node.getAttribute('aria-label')),
                        text:[...moment.querySelectorAll('.battle-reward')].map(node=>node.textContent),
                        materials:[...moment.querySelectorAll('.battle-reward')].map(node=>node.dataset.material),
                        armorFragments:particles.filter(p=>p.material==='titanArmor').length,
                        earned:[game.gold-balance[0],game.crystals-balance[1]], stationEarned:MetaRuntime.getState().currencies.kristal-balance[2], respite:spawnTimer, hp:tower.hp/tower.maxHp};
                });
                assert.deepEqual(duel.initial,{wave:5,types:['boss'],oldShots:false,inFrame:true,hiddenToast:true,doubleEntrance:false});
                assert.deepEqual(duel.open,{warning:true,paintedWarning:1,paintedRock:1,paintedCargo:0,cargoFrozen:true,rock:true,hostiles:1,kills:0});
                assert.equal(duel.finished,6,'only the boss is needed to finish the duel');
                assert.equal(duel.hostileShots,0,'no boss projectile survives victory');
                assert.ok(duel.warningUsesLiveState && duel.interrupted && !duel.staleAfterWin,'windup is visible but leaves no warning once the boss falls');
                assert.equal(duel.resumedCargo,true,'pending cargo continues after the solo encounter without being lost');
                assert.equal(duel.victory,'true');
                assert.ok(duel.respite>=5.4&&duel.hp>=.5,'a successful first duel grants a clean reset window');
                assert.equal(duel.stationEarned,23,'three normal signal crystals plus twenty once-only duel crystals');
                assert.deepEqual(duel.receipt,['+20 SİNYAL KRİSTALİ','+'+duel.earned[0]+' ALTIN','+'+duel.earned[1]+' KRİSTAL'],'the single receipt distinguishes the currencies actually credited');
                assert.deepEqual(duel.text,duel.receipt,'credited amounts are legible immediately, without +0 count-up');
                assert.deepEqual(duel.materials,['signal','gold','crystal']);
                assert.ok(duel.armorFragments>0 && duel.armorFragments<=24);
                const victor=page.locator('#battle-moment.is-visible');
                if (process.env.BOSS_REDUCED_MOTION === '1') {
                    assert.equal(await victor.getAttribute('data-reduced'),'true');
                    assert.equal(await victor.locator('.battle-reward').first().evaluate(el=>getComputedStyle(el).animationName),'none');
                }
                assert.match((await victor.innerText()).toLocaleLowerCase('tr'),/düello zaferi.*titan/);
                const victoryRect = await victor.evaluate(el=>{
                    const r=el.querySelector('.battle-frame').getBoundingClientRect();
                    return {x:r.x,y:r.y,w:r.width,h:r.height,top:getComputedStyle(el).top,bottom:getComputedStyle(el).bottom};
                });
                assert.ok(victoryRect.x>=-1 && victoryRect.x+victoryRect.w<=width+1 &&
                    victoryRect.y>=-1 && victoryRect.y+victoryRect.h<=height+1,JSON.stringify({width,height,victoryRect}));
                assert.equal(await victor.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
                assert.match(await goal.textContent(),/Sektör bossu · 4 dalga/);
                if(!portrait)assert.deepEqual(await page.locator('#meta-command-shelf [data-upgrade]').evaluateAll(nodes=>nodes.map(n=>n.dataset.upgrade)),['damage','maxHp']);
                if (process.env.BOSS_SHOT_DIR && !portrait && width === 568) {
                    await page.screenshot({path:path.join(process.env.BOSS_SHOT_DIR, 'victory-'+engine+(process.env.BOSS_REDUCED_MOTION==='1'?'-reduced':'')+'.png'),animations:'disabled'});
                }
                const card=page.locator(portrait ? '#portrait-boss-card' : '#signal-sector-boss');
                const normalResume=page.locator(portrait ? '#portrait-practice-resume' : '#command-practice-resume');
                await page.evaluate(()=>{
                    game.wave=3;game.highestWave=3;game.upgrades.damage=4;game.consecutiveDefeats=1;window._syncShadow?.();
                    triggerTowerDefeat();recoverFromDefeat();updateHUD();MetaCommand.refresh(true);
                });
                await normalResume.waitFor();
                assert.match(await card.innerText(),/Toparlanma/);
                await normalResume.tap();
                assert.deepEqual(await page.evaluate(()=>[game.wave,game.highestWave,game.holdWave,game.upgrades.damage]),[2,3,false,4]);
                await normalResume.waitFor({state:'hidden'});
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
                    const boss=enemies.find(e=>e.type==='boss');
                    boss.duelRockWindup=.3;
                    projectiles.push({fromEnemy:true,duelBoulder:true});
                    triggerTowerDefeat();
                    // The arena no longer advertises an attack during the retreat overlay.
                    const persisting=projectiles.some(p=>p.duelBoulder)||boss.duelRockWindup>0;
                    recoverFromDefeat();
                    window.TowerBossCinemaV15?.dismiss(); updateHUD(); MetaCommand.refresh(true);
                    if(persisting)throw new Error('Boulder visuals persisted into retreat');
                });
                assert.deepEqual(await page.evaluate(() => [game.wave,game.highestWave,game.upgrades.damage,game.holdWave]),[208,210,4,true]);
                await meter.waitFor({state:'hidden'});
                assert.match(await card.innerText(),/Rövanş hazırlığı/);
                assert.match(await card.innerText(),/Acele yok · Boss dalgası 210/);
                bounds=await retry.boundingBox();
                assert.ok(bounds.width>=44 && bounds.height>=44 && bounds.x>=0 && bounds.y>=0 && bounds.x+bounds.width<=width && bounds.y+bounds.height<=height);
                await retry.tap();
                assert.deepEqual(await page.evaluate(() => [game.wave,game.holdWave]),[208,false]);
                await retry.waitFor({state:'hidden'});
                assert.match(await card.innerText(),/İki dalga kaldı · Boss dalgası 210/);
                await page.evaluate(() => {
                    if (!isPaused) togglePause();
                    game.waveKills=game.waveTargetKills;
                    completeWave(); updateHUD(); MetaCommand.refresh(true);
                });
                assert.equal(await page.evaluate(() => game.wave),209);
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
                for (const wave of [5,10]) await assertEarlyBossRecovery(page, portrait, wave);
                await assertThreats(page,card,width,height,engine);
                assert.deepEqual(errors,[]);
                console.log('PASS',engine,width+'x'+height,'solo boss matchup, all five live boss families, no kill quota, health and retry');
            } finally { await c.close(); }
        }
    } finally {
        if (browser) await browser.close();
        server.close();
    }
}
main().catch(e=>{console.error(e);process.exitCode=1});
