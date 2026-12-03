/* Tests the actual staged APK assets, not the original web page. No external network calls. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const origin = 'https://appassets.androidplatform.net';
const root = process.argv[2] && path.resolve(process.argv[2]);
assert.ok(root && fs.existsSync(path.join(root,'qa/offline.js')), 'Pass the staged WebView assets directory');
const type = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp',
    '.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf'};

(async () => {
    const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH || undefined});
    try {
        for (const [width,height] of [[740,360],[1180,820]]) {
            const context = await browser.newContext({viewport:{width,height},hasTouch:true});
            const external = [], missing = [], errors = [];
            try {
                await context.route('**/*', async route => {
                    const url = new URL(route.request().url());
                    if (url.origin !== origin) { external.push(url.origin); return route.abort(); }
                    const file = path.resolve(root, '.' + url.pathname);
                    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
                        missing.push(url.pathname); return route.fulfill({status:404,body:''});
                    }
                    return route.fulfill({path:file,contentType:type[path.extname(file)] || 'application/octet-stream'});
                });
                const page = await context.newPage();
                page.on('pageerror', e => errors.push(e.message));
                await page.goto(origin+'/index.html');
                await page.waitForFunction(()=>typeof qaBack === 'function' && typeof game !== 'undefined');
                const menu = page.locator('#mode-main-menu');
                assert.equal(await menu.isVisible(),true);
                assert.equal(await page.locator('#offline-qa-status').isVisible(),true);
                assert.equal(await page.locator('#btn-header-account').isVisible(),false);
                const fonts = await page.evaluate(async () => {
                    const faces = await Promise.all(['400 14px Inter','700 14px Rajdhani','900 14px "Font Awesome 6 Free"']
                        .map((f,i)=>document.fonts.load(f,i===2?'\uf11b':'Kule şı')));
                    return faces.map(face=>face.length > 0);
                });
                assert.deepEqual(fonts,[true,true,true]);
                await page.locator('#mode-menu-daily-missions').tap();
                await page.locator('#daily-missions-modal').waitFor();
                assert.equal(await page.evaluate(()=>qaBack()),true);
                assert.equal(await page.locator('#daily-missions-modal').isVisible(),false);

                await menu.locator('button[onclick="enterGameMode(\'endless\')"]').tap();
                for (let i=0; i<4; i++) {
                    await page.waitForFunction(()=>document.querySelector('#meta-center[open]') || window.MetaRuntime?.pending().length === 0);
                    const notice = page.locator('#meta-center[open] .meta-close');
                    if (!await notice.isVisible()) break;
                    await notice.tap();
                }
                await page.locator('#signal-wave-meter').waitFor();
                const speed = page.locator('#meta-command-bar > button').first();
                await speed.tap(); await speed.tap();
                await page.waitForFunction(()=>game.wave===2 && game.stats.totalKills >= 14,null,{timeout:85000});
                await page.evaluate(()=>{ if (!isPaused) togglePause(); });
                await page.reload();
                await page.waitForFunction(()=>typeof game !== 'undefined' && game.wave===2);
                assert.equal(await menu.isVisible(),true,'completed wave is restored on fresh launch');

                // Isolated fixture tests a locked feature without reading any user save.
                await page.evaluate(()=>{game.highestWave=26;window._syncShadow();saveGame(true);updateStoryUnlockUI();});
                const prePreviewSave=await page.evaluate(()=>localStorage.getItem(SAVE_KEY));
                await page.locator('#mode-story-button').tap();
                await page.locator('#story-preview[open]').waitFor();
                assert.match(await page.locator('#story-preview-kicker').textContent(),/YAKINDA|COMING SOON/);
                assert.equal(await page.locator('#story-mode-screen').isVisible(),false);
                assert.equal(await page.evaluate(()=>qaBack()),true);
                assert.equal(await page.locator('#story-preview').isVisible(),false);
                assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),prePreviewSave,'teaser changes no save');
                await page.evaluate(()=>openStoryMode()); // Retained campaign regression behind the public teaser.
                await page.locator('#story-skip').tap();
                await page.locator('#story-start-mission1').tap();
                await page.frameLocator('#lost-signal-interior-overlay iframe').locator('canvas').first().waitFor();
                assert.equal(await page.evaluate(()=>qaBack()),true);
                assert.equal(await page.locator('#lost-signal-interior-overlay').count(),0);
                assert.deepEqual(external,[]);
                assert.deepEqual(missing,[]);
                assert.deepEqual(errors,[]);
                console.log('PASS',width+'x'+height,'packaged fonts, touch, real first wave, save reload and offline Story frame');
            } finally { await context.close(); }
        }
    } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
