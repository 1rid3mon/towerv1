'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {chromium, webkit} = require('playwright');
const [previewArg, defaultArg, screenshot] = process.argv.slice(2);
const host = 'https://appassets.androidplatform.net';
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const engine = process.env.BROWSER_ENGINE === 'webkit' ? 'webkit' : 'chromium';

async function open(browser, rootArg, viewport) {
    const root = path.resolve(rootArg), context = await browser.newContext({viewport, hasTouch:true, locale:'tr-TR'});
    const page = await context.newPage(), errors = [], external = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', request => {
        const url = new URL(request.request().url()), file = path.resolve(root,'.'+url.pathname);
        if (url.origin !== host) external.push(url.origin);
        return url.origin === host && file.startsWith(root+path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()
            ? request.fulfill({path:file, contentType:mime[path.extname(file)]||'application/octet-stream'})
            : request.abort();
    });
    page.setDefaultTimeout(10000);
    await page.goto(host+'/index.html');
    await page.locator('#mode-main-menu').waitFor({state:'visible'});
    return {page,context,errors,external};
}
const cases = [
    {width:390,height:780,fits:false},
    {width:430,height:1000,fits:true},
    {width:844,height:390,fits:false},
    {width:1280,height:960,fits:true},
];
(async () => {
    const browser = await ({chromium,webkit})[engine].launch({headless:true,
        executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
    try {
        const ordinary = await open(browser,defaultArg,{width:390,height:780});
        assert.equal(await ordinary.page.locator('#qa-banner-placement').count(),0);
        assert.equal(await ordinary.page.evaluate(()=>typeof window.TowerQABannerPreview),'undefined');
        assert.deepEqual(ordinary.errors,[]);assert.deepEqual(ordinary.external,[]);
        await ordinary.context.close();
        for (const {fits,...viewport} of cases) {
            const {page,context,errors,external} = await open(browser,previewArg,viewport);
            const banner = page.locator('#qa-banner-placement'), menu = page.locator('#mode-main-menu');
            const state = (consent, available) => page.evaluate(([c,a]) => TowerQABannerPreview.setStatus({consent:c,available:a}),[consent,available]);
            const waitFor = visible=>banner.waitFor({state:visible?'visible':'hidden'});
            await waitFor(false);
            await state(false,true); await waitFor(false);
            await state(true,false); await waitFor(false);
            await state(true,true); await waitFor(fits);
            assert.equal(await menu.evaluate(node=>node.classList.contains('qa-banner-reserved')),fits);
            if (fits) {
                const dim = await page.evaluate(()=>{
                    const strip = document.querySelector('#qa-banner-placement');
                    const graphic = strip.firstElementChild.getBoundingClientRect();
                    const controls = [...document.querySelectorAll('#mode-main-menu button')]
                        .filter(node=>node.getClientRects().length)
                        .map(node=>node.getBoundingClientRect());
                    return {bottom:strip.getBoundingClientRect().bottom, viewport:innerHeight,
                        gap:graphic.top-Math.max(...controls.map(rect=>rect.bottom)),
                        hitTest:document.elementFromPoint(graphic.x+graphic.width/2,graphic.y+graphic.height/2)?.id};
                });
                assert.equal(dim.bottom,dim.viewport);
                assert.ok(dim.gap>=24,JSON.stringify(dim));
                assert.equal(dim.hitTest,'qa-banner-placement');
                if (screenshot && viewport.width===430 && engine==='chromium') await page.screenshot({path:screenshot,animations:'disabled'});
                await state(true,false); await waitFor(false);
                await state(true,true); await waitFor(true);
                await menu.locator('button[onclick="openSettingsModal()"]').tap();
                await page.locator('#settings-modal').waitFor({state:'visible'});
                await waitFor(false);
                await page.evaluate(()=>closeSettingsModal()); await waitFor(true);
                await menu.locator('#mode-story-button').tap();
                await page.locator('#story-preview').waitFor({state:'visible'}); await waitFor(false);
                await page.locator('#story-preview-close').tap(); await waitFor(true);
                await menu.locator('#mode-menu-season-pass').tap();
                await page.locator('#meta-center[open]').waitFor({state:'visible'}); await waitFor(false);
                await page.evaluate(()=>window.MetaUI.close()); await waitFor(true);
                await page.setViewportSize({...viewport,height:320}); await waitFor(false);
                await page.setViewportSize(viewport); await waitFor(true);
            }
            await menu.locator('button[onclick*=endless]').tap();
            await menu.waitFor({state:'hidden'}); await waitFor(false);
            assert.equal(await menu.evaluate(node=>node.classList.contains('qa-banner-reserved')),false);
            assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
            await context.close();
            console.log('PASS',engine,viewport,fits?'clean footer + modal/battle suppression':'no cramped banner');
        }
    } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
