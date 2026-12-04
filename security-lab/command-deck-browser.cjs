// Real entry point, disposable guest profile; no production Auth/Firestore calls.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const playwright = require('playwright');
const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'};
const server = http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        res.writeHead(404).end(); return;
    }
    res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream'});
    fs.createReadStream(file).pipe(res);
});

// Reproduce the user's Sector 46 / stage 9 in a disposable guest game.
async function testSector46Enemies(page) {
    const ids = ['circuit','cactus','ice','scorpion'];
    await page.evaluate(() => {
        if (!isPaused) togglePause();
        game.wave = 459;
        game.highestWave = 459;
        game.settings.activeTheme = 'cengiz';
        game.settings.showRange = false;
        localStorage.setItem('towerDefenseLanguage','tr');
        saveGame(true);
    });
    await page.reload({waitUntil:'load'});
    await page.waitForFunction(()=>typeof game!=='undefined'&&game.wave===459);
    await page.locator("#mode-main-menu button[onclick=\"enterGameMode('endless')\"]").click();
    const setup = await page.evaluate(ids => {
        if (!isPaused) togglePause();
        waveFrostSpawns = 0;
        const bases = ['green','tank','frost','runner'];
        const rolls = [0.99,0.05,0.20,0.37];
        const chosen = [];
        const originalRandom = Math.random;
        try {
            ids.forEach((id,i) => {
                const ordinal = Array.from({length:20},(_,n)=>n)
                    .find(n=>TowerEnemyDiversity.select(bases[i],game.wave,n)?.id===id);
                if (ordinal===undefined) throw new Error('No wave variant for '+id);
                enemies = Array.from({length:ordinal},()=>({type:'green'}));
                let n=0;
                Math.random=()=>n++===1 ? rolls[i] : 0.65;
                spawnEnemy();
                const unit=enemies.at(-1);
                unit.x=tower.x+[-155,-66,95,168][i];
                unit.y=tower.y+[-115,100,-134,80][i];
                chosen.push(unit);
            });
        } finally { Math.random=originalRandom; }
        // The engine appends/removes entries in its live list. Keep the four
        // unit references separate so rendering/movement probes follow the same
        // identities and never pick up later spawns by array index.
        enemies=[...chosen];
        updateHUD();
        const drawn = new Set();
        const draw = CanvasRenderingContext2D.prototype.drawImage;
        CanvasRenderingContext2D.prototype.drawImage = function(img,...args) {
            const result=draw.call(this,img,...args);
            const match=(img?.src||img?.dataset?.enemySpriteSource)?.match(/\/v17\/(gemini|repaint)\/([a-z]+)\.webp$/);
            if(this.canvas===canvas&&match)drawn.add(match[1]+"/"+match[2]);
            return result;
        };
        window.sector46Test=()=>({positions:chosen.map(unit=>[unit.x,unit.y]),drawn:[...drawn]});
        return {sector:EndlessSectors.describe(game.wave),ids:chosen.map(unit=>unit.variantId)};
    },ids);
    assert.equal(setup.sector.sector,46);
    assert.equal(setup.sector.stage,9);
    assert.deepEqual(setup.ids,ids,'existing spawn logic selects each art variant');
    const expectedBodies = ids.map(id => (id === 'ice' ? 'repaint/' : 'gemini/') + id);
    await page.waitForFunction(bodies=>bodies.every(body=>window.sector46Test().drawn.includes(body)),expectedBodies);
    const sample = await page.evaluate(()=>{
        const original=window.sector46Test().positions;
        // Deterministically let the real engine grow the active enemy list
        // between snapshots, even on a runner that happens to render fast.
        const liveBefore=enemies.length;
        spawnEnemy();
        const liveAfter=enemies.length;
        const trackedAfter=window.sector46Test().positions.length;
        togglePause();
        return {original,liveBefore,liveAfter,trackedAfter};
    });
    assert.equal(sample.original.length,ids.length,'initial sample includes only the intended fixtures');
    assert.ok(sample.liveAfter>sample.liveBefore,'genuine additional spawn exercised the regression');
    assert.equal(sample.trackedAfter,ids.length,'an extra live enemy does not enter the tracked sample');
    await page.waitForFunction(original=>{
        const latest=window.sector46Test().positions;
        return latest.length===original.length && latest.every((xy,i)=>
            Math.hypot(xy[0]-original[i][0],xy[1]-original[i][1])>=2);
    },sample.original);
    assert.equal(await page.evaluate(()=>game.wave),459,'guest remains on the fixture wave');
    if(process.env.DECK_SCREENSHOTS) {
        fs.mkdirSync(process.env.DECK_SCREENSHOTS,{recursive:true});
        await page.screenshot({path:path.join(process.env.DECK_SCREENSHOTS,'sector-46-enemies.png')});
    }
    console.log('PASS Sector 46/9: four native spawns use textured bodies while moving');
}

async function main() {
    const engine = process.env.BROWSER_ENGINE || 'chromium';
    const executablePath = engine === 'chromium' && process.env.CHROMIUM_PATH || undefined;
    await new Promise((resolve, reject) => server.once('error', reject).listen(0,'127.0.0.1',resolve));
    let browser;
    try {
        browser = await playwright[engine].launch({headless:true,executablePath});
        for (const [width,height] of (process.env.DECK_SECTOR_ONLY ? [[1376,975]] : [[740,360],[844,390],[600,530],[390,640],[1180,820],[1376,975]])) {
            const context = await browser.newContext({
                viewport:{width,height},hasTouch:width<1000||width===1376,ignoreHTTPSErrors:true
            });
            await context.route(/(?:firestore|identitytoolkit|securetoken)\.googleapis\.com/,route=>route.abort());
            if (process.env.DECK_TAILWIND_PATH) {
                await context.route('https://cdn.tailwindcss.com/', route => route.fulfill({
                    contentType:'text/javascript',path:process.env.DECK_TAILWIND_PATH
                }));
            }
            await context.addInitScript(() => {
                if (!localStorage.getItem('towerDefenseLanguage')) localStorage.setItem('towerDefenseLanguage','de');
            });
            try {
                const page = await context.newPage(), errors = [];
                page.on('pageerror',error=>errors.push(error.message));
                await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
                await page.waitForFunction(() => typeof GameModeRuntime !== 'undefined' && typeof game !== 'undefined' && typeof tailwind !== 'undefined');
                if (process.env.DECK_SECTOR_ONLY) {
                    await testSector46Enemies(page);
                    assert.deepEqual(errors,[]);
                    continue;
                }
                const menu = page.locator('#mode-main-menu'), artwork = await menu.evaluate(async el => {
                    const image = new Image();
                    image.src = 'assets/station/relay-keyart.webp';
                    await image.decode();
                    const art = getComputedStyle(el,'::before');
                    return {width:image.naturalWidth, background:art.backgroundImage,
                        mask:art.maskImage || art.webkitMaskImage,
                        title:el.querySelector('h1').getBoundingClientRect().top, scrollWidth:el.scrollWidth,
                        clientWidth:el.clientWidth};
                });
                assert.ok(artwork.width > 1000);
                assert.match(artwork.background,/relay-keyart\.webp/);
                assert.match(artwork.mask,/linear-gradient.*33%.*53%/,'art mask hides the baked neon beam');
                assert.ok(await page.locator("#toast-msg").evaluate(el=>el.classList.contains("opacity-0")),"startup does not cover the deck with a device setting toast");
                assert.ok(artwork.title >= 0,'menu title is reachable at the initial scroll position');
                assert.ok(artwork.scrollWidth <= artwork.clientWidth + 1,'menu never scrolls sideways');
                assert.equal(await page.locator('#battle-sfx-toggle').isVisible(),false);
                assert.equal(await page.locator('#mobilePanelToggleBtn').isVisible(),false);
                const endless = menu.locator("button[onclick=\"enterGameMode('endless')\"]");
                if (height <= 390) {
                    const rect = await endless.boundingBox();
                    assert.ok(rect.y >= 0 && rect.y + rect.height <= height,'primary mode fits on short landscape phones');
                }
                if (process.env.DECK_SCREENSHOTS) {
                    fs.mkdirSync(process.env.DECK_SCREENSHOTS,{recursive:true});
                    await page.screenshot({path:path.join(process.env.DECK_SCREENSHOTS,width+'x'+height+'.png')});
                }
                const daily = menu.locator('#mode-menu-daily-missions');
                await daily.click();
                const dialog = page.locator('#daily-missions-modal');
                await dialog.waitFor({state:'visible'});
                await page.waitForFunction(() => document.querySelector('#daily-missions-close-action').textContent === 'ZUM HAUPTMENÜ');
                await page.waitForFunction(() => document.querySelector('#daily-missions-modal').contains(document.activeElement));
                await page.keyboard.press('Escape');
                await menu.waitFor({state:'visible'});
                assert.equal(await dialog.isVisible(),false);
                assert.equal(await page.evaluate(() => document.activeElement.id),'mode-menu-daily-missions');
                await endless.click();
                await page.evaluate(() => {
                    if (!isPaused) togglePause();
                    if (game.settings.showRange) toggleRangeCircle();
                    if (game.settings.showRange !== false) throw new Error('range toggle did not apply');
                });
                assert.equal(await page.locator('#btn-pause').getAttribute('aria-pressed'),'true');
                assert.equal(await menu.isVisible(),false);
                assert.equal(await page.evaluate(() => document.body.dataset.gameMode),'endless');
                if (width > height) await page.locator('#meta-command-bar').waitFor({state:'visible'});
                if (width >= 700 && height <= 390) {
                    const skill = await page.locator('#meta-command-skills').boundingBox();
                    const upgrades = await page.locator('#meta-command-shelf').boundingBox();
                    assert.ok(skill.x + skill.width <= upgrades.x,'bottom controls never cover each other');
                    assert.ok(upgrades.y >= height - 82, 'quick upgrades leave the battlefield center clear');
                }
                assert.equal(await page.locator('#meta-center[open]').count(),0,'no automatic welcome dialog');
                const home = page.locator(width > height ? '.command-main-menu' : '#battle-main-menu');
                if(width<1000||width===1376){
                    await home.waitFor();
                    const rect=await home.boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2;
                    assert.ok(x>=0&&x<=width&&y>=0&&y<=height,'home touch target is in the viewport');
                    assert.ok(await home.evaluate((el,[x,y])=>el.contains(document.elementFromPoint(x,y)),[x,y]),
                        'home touch target is not covered by another surface');
                    await page.touchscreen.tap(x,y);
                }else await home.click({timeout:10000});
                await menu.waitFor({state:'visible'});
                await endless.click();
                assert.equal(await page.evaluate(() => isPaused),false);
                assert.equal(await page.locator('#btn-pause').getAttribute('aria-pressed'),'false');
                if (width === 740) {
                    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SAVE_KEY))?.settings?.showRange),false,'range preference saved before reloading');
                    await page.reload({waitUntil:'load'});
                    assert.equal(await page.evaluate(()=>game.settings.showRange),false,'range preference restored on reload');
                }
                if (width === 1376) await testSector46Enemies(page);
                assert.deepEqual(errors,[]);
                console.log('PASS',engine,width+'x'+height,'key art, menu layout, daily exit and Endless round trip');
            } finally { await context.close(); }
        }
    } finally {
        if (browser) await browser.close();
        server.close();
    }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
