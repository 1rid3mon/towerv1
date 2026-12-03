'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { chromium, webkit } = require('playwright');
const root = path.resolve(process.argv[2]);
const engine = process.env.BROWSER_ENGINE === 'webkit' ? 'webkit' : 'chromium';
const host = 'https://appassets.androidplatform.net';
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async () => {
    const browser = await ({chromium,webkit})[engine].launch({headless:true,
        executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
    try {
        for (const viewport of [{width:390,height:780},{width:844,height:390},{width:1280,height:960}]) {
            const context = await browser.newContext({viewport,hasTouch:true,locale:'tr-TR'});
            try {
                const page = await context.newPage(), errors = [];
                page.on('pageerror',error=>errors.push(error.message));
                await page.route('**/*',route=>{
                    const url = new URL(route.request().url()), file = path.resolve(root,'.'+url.pathname);
                    return url.origin===host && file.startsWith(root+path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()
                        ? route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'})
                        : route.abort();
                });
                page.setDefaultTimeout(10000);
                await page.goto(host+'/index.html');
                const menu=page.locator('#mode-main-menu'),
                    story=menu.locator('#mode-story-button'),
                    endless=menu.locator('button[onclick*=endless]'),
                    settings=menu.locator('button[onclick="openSettingsModal()"]');
                await menu.waitFor({state:'visible'});
                const layout=await menu.evaluate(node=>{
                    const buttons=[...node.querySelectorAll('button')].filter(el=>el.getClientRects().length);
                    const rects=buttons.map(el=>el.getBoundingClientRect());
                    const fields={};
                    for(const [key,selector] of [['entry','button[onclick*=endless]'],['story','#mode-story-button']]){
                        const child=node.querySelector(selector);
                        fields[key]={top:child.getBoundingClientRect().top,bottom:child.getBoundingClientRect().bottom,
                            edge:getComputedStyle(child,'::before').backgroundColor};
                    }
                    return {...fields,min:Math.min(...rects.map(b=>b.height)),
                        overflow:node.scrollWidth-node.clientWidth,
                        panel:getComputedStyle(node.querySelector('.mode-menu-inner')).backgroundImage,
                        art:getComputedStyle(node,'::before').backgroundImage,
                        artMask:getComputedStyle(node,'::before').maskImage || getComputedStyle(node,'::before').webkitMaskImage,
                        status:getComputedStyle(node.querySelector('.ls-status-light')).animationName};
                });
                assert.ok(layout.min>=44, JSON.stringify(layout));
                assert.ok(layout.overflow<=1, JSON.stringify(layout));
                assert.ok(layout.entry.top>=0 && layout.entry.bottom<=viewport.height, JSON.stringify(layout));
                assert.ok(layout.story.top>=0 && layout.story.bottom<=viewport.height, JSON.stringify(layout));
                assert.notEqual(layout.entry.edge,layout.story.edge,'Playable route must be visually distinct');
                assert.equal(layout.panel,'none');
                assert.match(layout.art,/relay-keyart\.webp/);
                assert.match(layout.artMask,/linear-gradient.*33%.*53%/);
                assert.equal(layout.status,'none');
                assert.equal(await menu.locator('.mode-menu-grid > button').first().getAttribute('onclick'), "enterGameMode('endless')");
                await endless.focus();
                await page.keyboard.press('Tab');
                assert.equal(await story.evaluate(b=>b===document.activeElement),true);
                const focus=await story.evaluate(b=>({style:getComputedStyle(b).outlineStyle,
                    width:parseFloat(getComputedStyle(b).outlineWidth)}));
                assert.equal(focus.style,'solid');
                assert.ok(focus.width>=2);
                await story.tap();
                await page.locator('#story-preview[open]').waitFor({state:'visible'});
                await page.locator('#story-preview-close').tap();
                await page.locator('#story-preview').waitFor({state:'hidden'});
                await settings.tap();
                await page.locator('#settings-modal').waitFor({state:'visible'});
                await page.evaluate(()=>closeSettingsModal());
                await endless.tap();
                await menu.waitFor({state:'hidden'});
                assert.deepEqual(errors,[]);
                console.log('PASS welcome deck',engine,viewport.width,viewport.height);
            } finally {await context.close();}
        }
    } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
