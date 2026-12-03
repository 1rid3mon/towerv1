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

async function main() {
    const engine = process.env.BROWSER_ENGINE || 'chromium';
    const executablePath = engine === 'chromium' && process.env.CHROMIUM_PATH || undefined;
    await new Promise((resolve, reject) => server.once('error', reject).listen(0,'127.0.0.1',resolve));
    let browser;
    try {
        browser = await playwright[engine].launch({headless:true,executablePath});
        for (const [width,height] of [[740,360],[844,390],[600,530],[390,640],[1180,820]]) {
            const context = await browser.newContext({
                viewport:{width,height},hasTouch:width<1000,ignoreHTTPSErrors:true
            });
            await context.route(/(?:firestore|identitytoolkit|securetoken)\.googleapis\.com/,route=>route.abort());
            if (process.env.DECK_TAILWIND_PATH) {
                await context.route('https://cdn.tailwindcss.com/', route => route.fulfill({
                    contentType:'text/javascript',path:process.env.DECK_TAILWIND_PATH
                }));
            }
            await context.addInitScript(() => localStorage.setItem('towerDefenseLanguage','de'));
            try {
                const page = await context.newPage(), errors = [];
                page.on('pageerror',error=>errors.push(error.message));
                await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
                await page.waitForFunction(() => typeof GameModeRuntime !== 'undefined' && typeof game !== 'undefined' && typeof tailwind !== 'undefined');
                const menu = page.locator('#mode-main-menu'), artwork = await menu.evaluate(async el => {
                    const image = new Image();
                    image.src = 'assets/station/relay-keyart.webp';
                    await image.decode();
                    return {width:image.naturalWidth, background:getComputedStyle(el).backgroundImage,
                        title:el.querySelector('h1').getBoundingClientRect().top, scrollWidth:el.scrollWidth,
                        clientWidth:el.clientWidth};
                });
                assert.ok(artwork.width > 1000);
                assert.match(artwork.background,/relay-keyart\.webp/);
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
                await page.waitForFunction(() => document.activeElement.id === 'daily-missions-close-icon');
                await page.keyboard.press('Escape');
                await menu.waitFor({state:'visible'});
                assert.equal(await dialog.isVisible(),false);
                assert.equal(await page.evaluate(() => document.activeElement.id),'mode-menu-daily-missions');
                await endless.click();
                await page.evaluate(() => {
                    if (!isPaused) togglePause();
                    game.settings.showRange = false;
                    window._syncShadow?.();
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
                // Existing first-run rewards are queued independently of the command bar.
                // Wait for either a delivered reward or the empty queue, not a guessed delay.
                const startup = page.locator('#meta-center[open] .meta-close');
                for (let i = 0; i < 2; i++) {
                    await page.waitForFunction(() => document.querySelector('#meta-center[open]')
                        || window.MetaRuntime?.pending().length === 0);
                    if (!await startup.isVisible()) break;
                    await startup.click();
                }
                const home = page.locator(width > height ? '.command-main-menu' : '#battle-main-menu');
                await home.click({timeout:5000});
                await menu.waitFor({state:'visible'});
                await endless.click();
                assert.equal(await page.evaluate(() => isPaused),false);
                assert.equal(await page.locator('#btn-pause').getAttribute('aria-pressed'),'false');
                if (width === 740) {
                    await page.reload({waitUntil:'domcontentloaded'});
                    await page.waitForFunction(() => typeof game !== 'undefined' && game.settings?.showRange === false);
                }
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
