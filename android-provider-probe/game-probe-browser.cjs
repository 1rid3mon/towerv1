'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('../security-lab/node_modules/playwright');
const origin = 'https://appassets.androidplatform.net';
const root = path.join(__dirname,'app','build','generated','lostsignal-game','assets','web');
(async () => {
    const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,headless:true});
    try {
        for (const platform of ['no-bridge','android']) {
            const context = await browser.newContext({ viewport:{width:844,height:390}, hasTouch:true });
            await context.route('**/*',async route => {
                const url = new URL(route.request().url());
                const filename = path.resolve(root, '.' + url.pathname);
                if (url.origin !== origin || !filename.startsWith(root+path.sep) ||
                        !fs.existsSync(filename) || !fs.statSync(filename).isFile()) return route.abort();
                await route.fulfill({path:filename});
            });
            await context.addInitScript(platform => {
                window.probeEvents = [];
                if (platform === 'android') window.LostSignalRewardedProbe = {postMessage:message=>window.probeEvents.push(message)};
            }, platform);
            const page = await context.newPage();
            await page.goto(origin+'/index.html',{waitUntil:'load'});
            const button = page.locator('#ls-rewarded-probe');
            if (platform === 'no-bridge') assert.equal(await button.count(),0);
            else {
                await button.evaluate(el=>el.click());
                assert.deepEqual(await page.evaluate(()=>probeEvents),[]);
                await button.tap();
                assert.deepEqual(await page.evaluate(()=>probeEvents),['open-demo']);
                assert.match(await button.textContent(),/ödül yok/);
            }
            await context.close();
            console.log(platform,'passed');
        }
    } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
