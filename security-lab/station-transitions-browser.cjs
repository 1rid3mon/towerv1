const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, webkit } = require('playwright');
const root = path.resolve(process.argv[2] || '.');
const variant = process.env.TRANSITION_BASELINE === '1' ? 'baseline' : 'candidate';
assert.ok(fs.existsSync(path.join(root,'qa/offline.js')), 'Pass a staged web build');
const origin = 'https://appassets.androidplatform.net';
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const start = '#mode-menu-daily-missions';
const menu = '#mode-main-menu';
const board = '#daily-missions-modal';
const panel = board+' .daily-ops-panel';
const close = '#daily-missions-close-icon';
const snapshots = process.env.TRANSITION_SHOTS;
const titlePaper = menu+' .mode-menu-inner';
const expected = (reduced, name) => variant === 'candidate' && !reduced ? name : 'none';
const motion = e => getComputedStyle(e).animationName;
const active = e => e === document.activeElement;
const isOpen = e => e.open;
async function bind(page) {
    await page.route('**/*', async r => {
        const url = new URL(r.request().url()), file = path.resolve(root,'.'+url.pathname);
        if (url.origin!==origin || !file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return r.abort();
        await r.fulfill({path:file,contentType:types[path.extname(file)] || 'application/octet-stream'});
    });
    await page.goto(origin+'/index.html');
    await page.waitForFunction(()=>typeof qaBack==='function');
}
(async () => {
    if (snapshots) fs.mkdirSync(snapshots,{recursive:true});
    const useWebkit=process.env.BROWSER_ENGINE==='webkit';
    const browser=await (useWebkit ? webkit : chromium).launch({headless:true,executablePath:useWebkit?undefined:process.env.CHROMIUM_PATH});
    try {
        for(const [width,height] of [[568,320],[390,780],[1180,820]]) {
            const viewport={width,height};
            for(const reduced of [false,true]) {
                const ctx=await browser.newContext({hasTouch:true,viewport,reducedMotion:reduced?'reduce':'no-preference'});
                try {
                    const page=await ctx.newPage();
                    const errors=[];
                    page.on('pageerror',e=>errors.push(e.message));
                    await bind(page);
                    assert.equal(await page.locator(titlePaper).evaluate(motion),expected(reduced,'station-paper-in'),'menu entry');
                    await page.locator(start).tap();
                    assert.ok(await page.locator(board).evaluate(isOpen));
                    assert.equal(await page.locator(panel).evaluate(motion),expected(reduced,'station-paper-in'),'dialog entry');
                    await page.keyboard.press('Escape');
                    assert.equal(await page.locator(board).isVisible(),false);
                    assert.ok(await page.locator(start).evaluate(active),'Escape restores focus immediately');
                    assert.equal(await page.locator(titlePaper).evaluate(motion),expected(reduced,'station-paper-in'),'menu re-entry');
                    await page.locator(start).tap();
                    assert.deepEqual(await page.locator(board).evaluate(e=>[e.open,e.contains(document.activeElement)]),[true,true]);
                    if(snapshots&&!reduced) {
                        await page.waitForTimeout(180);
                        await page.screenshot({path:path.join(snapshots,`${variant}-${useWebkit?'webkit':'chromium'}-${width}.png`)});
                    }
                    await page.locator(close).tap();
                    assert.ok(await page.locator(start).evaluate(active),'touch dismissal restores focus');
                    await page.locator(start).tap();
                    assert.equal(await page.evaluate(()=>qaBack()),true);
                    assert.ok(await page.locator(start).evaluate(active),'app Back restores focus immediately');
                    if(variant==='candidate'){
                        const settingsStart=page.locator('#mode-menu-settings');
                        const settings=page.locator('#settings-modal');
                        await settingsStart.tap();
                        assert.ok(await settings.isVisible(),'settings is immediately operable');
                        assert.equal(await settings.locator('.signal-settings-shell').evaluate(motion),expected(reduced,'station-surface-in'));
                        assert.deepEqual(await settings.evaluate(e=>{
                            e.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
                            return [e.classList.contains('hidden'),document.activeElement.id];
                        }),[true,'mode-menu-settings'],'Escape releases settings and restores focus in the same task');
                        await page.waitForFunction(()=>!history.state?.signalSettings);

                        const storyStart=page.locator('#mode-story-button');
                        const story=page.locator('#story-preview');
                        await storyStart.tap();
                        assert.ok(await story.evaluate(isOpen));
                        assert.equal(await story.evaluate(motion),expected(reduced,'station-surface-in'));
                        await page.locator('#story-preview-close').tap();
                        assert.ok(await storyStart.evaluate(active));

                        const archive=page.locator('#mode-menu-archive');
                        const hub=page.locator('#meta-center');
                        await archive.tap();
                        assert.ok(await hub.evaluate(isOpen));
                        assert.equal(await hub.evaluate(motion),expected(reduced,'station-surface-in'));
                        await hub.locator('.meta-nav [data-route=menu]').tap();
                        await hub.locator('.meta-nav [data-route=season]').tap();
                        const season=hub.locator('.meta-season-summary');
                        assert.equal(await season.evaluate(motion),expected(reduced,'station-section-in'),'switching sections settles the new header, not the scroll region');
                        await hub.locator('.meta-close').tap();
                        assert.ok(!(await hub.evaluate(isOpen)),'native dialog closes without an exit delay');
                        await page.waitForFunction(()=>!history.state?.metaUI);
                    }
                    if(variant==='candidate'&&!reduced){
                        await page.evaluate(()=>MetaRuntime.action('fxPreference',{reducedMotion:true}));
                        await page.reload();
                        await page.waitForFunction(()=>typeof qaBack==='function');
                        assert.equal(await page.locator(titlePaper).evaluate(motion),'none','saved in-game motion setting');
                        await page.locator(start).tap();
                        assert.equal(await page.locator(panel).evaluate(motion),'none','saved setting disables panel animation too');
                        assert.equal(await page.evaluate(()=>qaBack()),true);
                        await page.locator('#mode-menu-settings').tap();
                        assert.equal(await page.locator('#settings-modal .signal-settings-shell').evaluate(motion),'none','saved game preference suppresses the Settings entrance');
                    }
                    assert.deepEqual(errors,[]);
                    console.log(variant,useWebkit?'WebKit':'Chromium',width,height,reduced?'reduced':'normal','PASS');
                } finally { await ctx.close(); }
            }
        }
    } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
