// Disposable guest verifies exact offers and purchase feedback through touch controls.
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
    await new Promise((resolve,reject) => server.once('error',reject).listen(0,'127.0.0.1',resolve));
    const url='http://127.0.0.1:' + server.address().port + '/';
    let browser;
    try {
        const webkit=process.env.BROWSER_ENGINE==='webkit';
        browser=await (webkit?playwright.webkit:playwright.chromium).launch({headless:true,executablePath:webkit?undefined:process.env.CHROMIUM_PATH});
        for (const [width,height] of [[568,320],[390,780],[1376,975]]) {
            const portrait=height>width;
            const c=await browser.newContext({viewport:{width,height},hasTouch:true,reducedMotion:portrait ? 'reduce' : 'no-preference'});
            try {
                await c.route('**/*',route => {
                    const request=route.request().url();
                    if (request.startsWith(url)) return route.continue();
                    if (!request.startsWith('https://cdn.tailwindcss.com')) return route.abort();
                    return process.env.DECK_TAILWIND_PATH
                        ? route.fulfill({contentType:'text/javascript',path:process.env.DECK_TAILWIND_PATH})
                        : route.continue();
                });
                await c.addInitScript(()=>localStorage.setItem('towerDefenseLanguage','tr'));
                const page=await c.newPage(), errors=[];
                page.on('pageerror',e=>errors.push(e.message));
                await page.goto(url,{waitUntil:'domcontentloaded'});
                await page.waitForFunction(()=>typeof GameModeRuntime!=='undefined'&&typeof game!=='undefined');
                await page.locator("#mode-main-menu button[onclick=\"enterGameMode('endless')\"]").tap();
                const startup=page.locator('#meta-center[open] .meta-close');
                for(let i=0;i<4;i++){
                    await page.waitForFunction(()=>document.querySelector('#meta-center[open]')||window.MetaRuntime?.pending().length===0);
                    if(!await startup.isVisible())break;
                    await startup.tap();
                }
                await page.evaluate(()=>{
                    if(!isPaused)togglePause();
                    game.gold=1500;window._syncShadow?.();setBuyMultiplier(1);MetaCommand.refresh(true);
                });
                const receipt=page.locator('#battle-upgrade-receipt');
                if(portrait){
                    const hud=await page.locator('#hud-wave-card').boundingBox();
                    assert.ok(hud&&hud.x>=0&&hud.x+hud.width<=width&&hud.y+hud.height<height*.40,
                        'top instruments do not reach the center of the arena');
                    assert.equal(await page.locator('#hud-wave-card').evaluate(e=>getComputedStyle(e).backgroundImage),'none');
                }
                let control;
                if(portrait){
                    await page.locator('header button[onclick="toggleUpgradeDrawer()"]').tap();
                    control=page.locator('#upg-btn-damage');
                    const nav=page.locator('#upgrade-drawer nav');
                    for(const btn of await nav.locator('button:visible').all()){
                        const r=await btn.boundingBox();
                        assert.ok(r.width>=44&&r.height>=44,'portrait tab is a full touch target');
                    }
                    await nav.locator('#tab-btn-defense').tap();
                    assert.ok(await page.locator('#tab-defense').isVisible());
                    await nav.locator('#tab-btn-attack').tap();
                    assert.ok(!await page.locator('#battle-sfx-toggle').isVisible(),'overlapping sound control gives way to workshop');
                }else control=page.locator('#meta-command-shelf [data-upgrade="damage"]');
                const offer=await page.evaluate(()=>{
                    const level=game.upgrades.damage,info=getBulkUpgradeInfo('damage');
                    return {level,gold:game.gold,cost:info.totalCost,from:UPGRADE_DEFS.damage.getValueText(level),to:UPGRADE_DEFS.damage.getValueText(level+info.count)};
                });
                await control.tap();
                await receipt.waitFor();
                assert.match(await receipt.innerText(),/Plazma Hasarı/);
                assert.equal(await receipt.locator('[data-upgrade-before]').textContent(),offer.from);
                assert.equal(await receipt.locator('[data-upgrade-after]').textContent(),offer.to);
                assert.deepEqual(await page.evaluate(()=>[game.upgrades.damage,game.gold]),[offer.level+1,offer.gold-offer.cost]);
                if(!portrait){
                    await page.locator('#meta-command-shelf .command-all-upgrades').tap();
                    await page.locator('#meta-command-upgrades [data-workshop-multiplier="10"]').tap();
                    control=page.locator('#meta-command-upgrades [data-upgrade="damage"]');
                }
                const beforeSecond=await page.evaluate(()=>{
                    const level=game.upgrades.damage,info=getBulkUpgradeInfo('damage');
                    return {level,gold:game.gold,cost:info.totalCost,count:info.count,
                        text:UPGRADE_DEFS.damage.getValueText(level+info.count)};
                });
                await control.tap();
                assert.equal(await receipt.locator('[data-upgrade-before]').textContent(),offer.from,'same-key purchases roll up to the initial value');
                assert.equal(await receipt.locator('[data-upgrade-after]').textContent(),beforeSecond.text);
                assert.equal(await receipt.locator('.upgrade-receipt-head > span').textContent(),'+'+(1+beforeSecond.count)+' Sv.');
                assert.deepEqual(await page.evaluate(()=>[game.upgrades.damage,game.gold]),[beforeSecond.level+beforeSecond.count,beforeSecond.gold-beforeSecond.cost]);
                if(!portrait)assert.equal(await page.locator('[data-upgrade-row=damage]').getAttribute('data-recent-upgrade'),'true');
                if(!portrait && width===568){
                    // The hold is already a purchase; releasing the pointer must not buy again.
                    await page.locator('#meta-command-upgrades [data-workshop-multiplier="1"]').tap();
                    const baseline=await page.evaluate(()=>game.upgrades.damage);
                    const button=await control.boundingBox();
                    await page.mouse.move(button.x+button.width/2,button.y+button.height/2);
                    await page.mouse.down();
                    await page.waitForFunction(n=>game.upgrades.damage>n,baseline);
                    const immediatelyBeforeRelease=await page.evaluate(()=>game.upgrades.damage);
                    await page.mouse.up();
                    assert.equal(await page.evaluate(()=>game.upgrades.damage),immediatelyBeforeRelease);
                }
                assert.ok(!await page.locator('#meta-radio').isVisible(),'radio never overlays an open workshop');
                const styleOfWorkshop=await control.evaluate(e=>getComputedStyle(e.closest('article, .legacy-workshop-card')).backgroundImage);
                assert.equal(styleOfWorkshop,'none','workshop plate has no glowing gradient');
                const rect=await receipt.boundingBox();
                assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width&&rect.y+rect.height<=height);
                const style=await receipt.evaluate(el=>({events:getComputedStyle(el).pointerEvents,animation:getComputedStyle(el).animationName}));
                assert.equal(style.events,'none');
                if(portrait)assert.equal(style.animation,'none');
                await receipt.waitFor({state:'hidden',timeout:6800});
                await page.evaluate(()=>{game.gold=0;window._syncShadow?.();buyUpgrade('damage');});
                assert.ok(!await receipt.isVisible(),'rejected purchase has no receipt');
                if(portrait){
                    await page.locator('#upgrade-drawer [data-workshop-close]').tap();
                    assert.ok(!await page.locator('#battle-sfx-toggle').isVisible(),'portrait keeps the second audio button out of the battle HUD');
                    const soundSettings=page.locator('#btn-portrait-settings');
                    await soundSettings.tap();
                    const settings=page.locator('#settings-modal:not(.hidden)');
                    const effects=settings.getByRole('switch',{name:'Efektler',exact:true});
                    await effects.waitFor();
                    const enabled=await effects.getAttribute('aria-checked');
                    await effects.tap();
                    assert.equal(await effects.getAttribute('aria-checked'),enabled==='true'?'false':'true');
                    assert.equal(await page.evaluate(()=>String(battleSfxEnabled)),enabled==='true'?'false':'true');
                    await effects.tap();
                    assert.equal(await effects.getAttribute('aria-checked'),enabled);
                    await page.keyboard.press('Escape');
                    await settings.waitFor({state:'hidden'});
                    assert.equal(await soundSettings.evaluate(e=>document.activeElement===e),true,'closing sound settings restores portrait HUD focus');
                }
                assert.deepEqual(errors,[]);
                console.log('PASS',width+'x'+height,'touch purchases, exact stat and gold, repeat receipt and expiry');
            } finally {await c.close();}
        }
    } finally {if(browser)await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
