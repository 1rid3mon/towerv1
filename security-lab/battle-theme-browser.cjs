// Real web entry point, disposable local save, no production Auth/Firestore calls.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const playwright = require('playwright');
const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'};
const server = http.createServer((req,res) => {
    const pathname = new URL(req.url,'http://localhost').pathname;
    const file = path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    if (!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        res.writeHead(404).end(); return;
    }
    res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream'});
    fs.createReadStream(file).pipe(res);
});

async function openBattle(page, url, viewportWidth, viewportHeight) {
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => typeof GameModeRuntime !== 'undefined' && typeof game !== 'undefined');
    await page.locator("#mode-main-menu button[onclick=\"enterGameMode('endless')\"]").tap();
    await page.waitForFunction(() => document.querySelector('#mode-main-menu').classList.contains('menu-hidden'));
    const startup = page.locator('#meta-center[open] .meta-close');
    for (let i = 0; i < 4; i++) {
        await page.waitForFunction(() => document.querySelector('#meta-center[open]')
            || window.MetaRuntime?.pending().length === 0);
        if (!await startup.isVisible()) break;
        await startup.tap();
    }
    const button = page.locator(viewportWidth > viewportHeight ? '#command-theme-button' : '#battle-theme-button');
    await button.waitFor({state:'visible'});
    return button;
}

async function main() {
    const engine = process.env.BROWSER_ENGINE || 'chromium';
    const executablePath = engine === 'chromium' && process.env.CHROMIUM_PATH || undefined;
    await new Promise((resolve,reject) => server.once('error',reject).listen(0,'127.0.0.1',resolve));
    let browser;
    try {
        browser = await playwright[engine].launch({headless:true,executablePath});
        const url = 'http://127.0.0.1:'+server.address().port+'/';
        // The closed overlay must not intercept the game if the utility CDN is slow or unreachable.
        const offline = await browser.newContext({viewport:{width:844,height:390},hasTouch:true});
        try {
            await offline.route('**/*', route => route.request().url().startsWith(url) ? route.continue() : route.abort());
            const page = await offline.newPage();
            await page.goto(url,{waitUntil:'domcontentloaded'});
            const modal = page.locator('#theme-modal');
            assert.equal(await modal.evaluate(el => getComputedStyle(el).display),'none');
        } finally { await offline.close(); }
        for (const [width,height] of [[1376,975],[975,1376],[844,390],[740,360],[568,320],[390,780]]) {
            const context = await browser.newContext({viewport:{width,height},hasTouch:true});
            await context.route('**/*',route => {
                const target = route.request().url();
                if (target.startsWith(url)) return route.continue();
                if (process.env.DECK_TAILWIND_PATH && target.startsWith('https://cdn.tailwindcss.com')) {
                    return route.fulfill({contentType:'text/javascript',path:process.env.DECK_TAILWIND_PATH});
                }
                if (target.startsWith('https://cdn.tailwindcss.com')) return route.continue();
                return route.abort();
            });
            await context.addInitScript(() => localStorage.setItem('towerDefenseLanguage','tr'));
            try {
                const page = await context.newPage();
                const errors = [];
                page.on('pageerror',error => errors.push(error.message));
                const button = await openBattle(page,url,width,height);
                const modal = page.getByRole('dialog',{name:'Tema Seçimi'});
                const scale = await button.boundingBox();
                assert.ok(scale.width >= 44 && scale.height >= 44, 'touch-size target');
                assert.ok(scale.x >= 0 && scale.y >= 0 && scale.x+scale.width <= width && scale.y+scale.height <= height);
                await button.tap({timeout:5000});
                await modal.waitFor({state:'visible'});
                const panel = await modal.locator('.theme-picker').boundingBox();
                assert.ok(panel.y >= 0 && panel.y + panel.height <= height, 'picker panel fits the viewport');
                assert.equal(await modal.locator('[data-theme]:not([data-theme^="pass_"])').count(),7);
                const layout = await modal.locator('#theme-list').evaluate(el => ({
                    columns: getComputedStyle(el).gridTemplateColumns.split(' ').length,
                    fits: el.scrollWidth <= el.clientWidth + 1,
                    matte: Array.from(el.children).every(card =>
                        getComputedStyle(card).backgroundImage === 'none' &&
                        getComputedStyle(card.querySelector('.theme-swatch')).backgroundImage === 'none')
                }));
                assert.ok(layout.fits && layout.matte, 'no horizontal clipping or gradient over arena samples');
                assert.equal(layout.columns, width > height && width >= 560 ? 2 : 1);
                if(width<height && width<=480) assert.ok(!await page.locator('#mobilePanelToggleBtn').isVisible(), 'floating workshop control is behind the modal');
                await page.keyboard.press('Tab');
                assert.equal(await modal.locator('.theme-choice:focus-visible').count(), 1, 'keyboard focus remains visible');
                assert.ok(await modal.locator(".theme-choice-desc").evaluateAll(nodes => nodes.every(node => node.getBoundingClientRect().bottom <= node.closest(".theme-choice").getBoundingClientRect().bottom)), "descriptions fit their cards");
                const locked = modal.locator('[data-theme=snow]');
                assert.ok(await locked.isDisabled());
                assert.equal(await locked.locator('.theme-choice-state').textContent(),'Dalga 30');
                assert.equal(await locked.locator('.theme-choice-name').textContent(),'Buzul Gezegeni');
                assert.equal(await locked.locator('.theme-choice-desc').textContent(),'Karlı çamlar ve kutup ışığı.');
                const original = await page.evaluate(() => game.settings.activeTheme);
                await page.evaluate(() => selectTheme('snow'));
                assert.equal(await page.evaluate(() => game.settings.activeTheme),original);
                await modal.locator('[data-theme=cyber]').tap();
                assert.equal(await modal.locator('[data-theme=cyber]').getAttribute('aria-pressed'),'true');
                assert.equal(await page.evaluate(() => game.settings.activeTheme),'cyber');
                await modal.locator('#theme-modal-close').tap();
                await modal.waitFor({state:'hidden'});
                assert.equal(await button.evaluate(el => el === document.activeElement),true);
                await page.evaluate(() => { if (!isPaused) togglePause(); game.highestWave = 459; game.wave = 459; window._syncShadow?.(); saveGame(true); });
                await button.tap();
                const desert = modal.locator('[data-theme=desert]');
                assert.ok(await desert.isEnabled());
                await page.evaluate(() => {
                    const atmosphere = window.LostSignalThemeAtmosphere;
                    window.LostSignalThemeAtmosphere = {
                        ...atmosphere,
                        draw(ctx,w,h,theme,...rest) {
                            window.lastBattleTheme = theme;
                            return atmosphere.draw(ctx,w,h,theme,...rest);
                        }
                    };
                });
                await desert.tap();
                assert.equal(await desert.getAttribute('aria-pressed'),'true');
                await page.keyboard.press('Escape');
                await modal.waitFor({state:'hidden'});
                assert.equal(await page.evaluate(() => game.settings.activeTheme),'desert');
                await page.waitForFunction(() => window.lastBattleTheme === 'desert');
                const reopened = await openBattle(page,url,width,height);
                await reopened.tap();
                assert.equal(await modal.locator('[data-theme=desert]').getAttribute('aria-pressed'),'true');
                assert.equal(await page.evaluate(() => game.wave),459);
                if (process.env.DECK_SCREENSHOTS) {
                    fs.mkdirSync(process.env.DECK_SCREENSHOTS,{recursive:true});
                    await page.screenshot({path:path.join(process.env.DECK_SCREENSHOTS,'theme-picker-'+width+'x'+height+'.png')});
                }
                if(width<height&&width<=480){
                    await modal.locator('#theme-modal-close').tap();
                    const toggle=page.locator('#mobilePanelToggleBtn');
                    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
                    await toggle.tap();
                    assert.equal(await toggle.getAttribute('aria-expanded'),'true');
                    await page.locator('#tab-btn-items').tap();
                    await page.locator('#inv-sub-skins').tap();
                    assert.ok(await page.locator('#inv-panel-skins').isVisible());
                    await page.locator('#inv-sub-compskins').tap();
                    assert.ok(await page.locator('#inv-panel-compskins').isVisible());
                    await page.locator('#inv-sub-gear').tap();
                    assert.ok(await page.locator('#inv-panel-gear').isVisible());
                    await page.locator('#inventory-open-archive').tap();
                    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
                    const archive=page.locator('#meta-center[open]');
                    assert.equal(await archive.locator('[data-item-id^="weapon_"]').count(),60,'portrait Archive shows all 60 equipment cards');
                    await archive.locator('.meta-close').tap();
                }
                assert.deepEqual(errors,[]);
                console.log('PASS',engine,width+'x'+height,'theme access, touch, gated selection and save/reload');
            } finally { await context.close(); }
        }
    } finally {
        if (browser) await browser.close();
        server.close();
    }
}
main().catch(error => {console.error(error);process.exitCode=1;});
