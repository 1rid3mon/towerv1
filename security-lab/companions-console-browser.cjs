/* Browser acceptance for the existing companion economy and the new read-only preview. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, webkit } = require('playwright');
const root=path.resolve(process.argv[2]||'.');
const origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
assert.ok(fs.existsSync(path.join(root,'qa/offline.js')),'Pass staged APK assets/web');
(async()=>{
    const isWebkit=process.env.BROWSER_ENGINE==='webkit';
    const browser=await (isWebkit?webkit:chromium).launch({headless:true,executablePath:isWebkit?undefined:process.env.CHROMIUM_PATH});
    try{
        for (const [width,height,lang] of [[390,780,'tr'],[568,320,'en'],[740,360,'de'],[1180,820,'es']]){
            const page=await browser.newPage({viewport:{width,height},hasTouch:true});
            const log=[];page.on('pageerror', error=>log.push(error.message));
            try{
                await page.route('**/*',async route=>{
                    const url=new URL(route.request().url()), target=path.resolve(root,'.'+url.pathname);
                    if(url.origin!==origin||!target.startsWith(root+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile())return route.abort();
                    return route.fulfill({path:target,contentType:mime[path.extname(target)]||'application/octet-stream'});
                });
                await page.goto(origin+'/index.html');
                await page.waitForFunction(()=>typeof game!=='undefined'&&typeof buildCompanionsUI==='function');
                await page.evaluate(lang=>{
                    localStorage.setItem('towerDefenseLanguage',lang);
                    enterGameMode('endless');
                    isPaused=true;
                    switchTab('companions');
                    if(!isDrawerOpen)toggleUpgradeDrawer();
                },lang);
                const list=page.locator('#companions-list');
                assert.equal(await list.locator('article').count(),5);
                await page.waitForFunction(()=>document.querySelectorAll('.companion-console-art canvas').length===5);
                const sprites=await list.locator('.companion-console-art canvas').evaluateAll(nodes=>nodes.map(c=>[c.dataset.companionRoleArt,c.toDataURL()]));
                assert.equal(new Set(sprites.map(s=>s[0])).size,5,'The five role identities still appear');
                assert.equal(new Set(sprites.map(s=>s[1])).size,5,'Painted role silhouettes differ');
                const laser=list.locator('[data-companion=laserDrone]');
                assert.equal(await laser.getAttribute('data-active'),'false');
                assert.match(await laser.innerText(),/30\s*%/);
                assert.equal(await laser.locator('button').isDisabled(),true);
                // A disposable profile can afford a pet, but must still clear wave 35.
                await page.evaluate(()=>{game.crystals=750;game.highestWave=35;window._syncShadow();buildCompanionsUI();});
                assert.equal(await laser.locator('button').isDisabled(),true);
                await page.evaluate(()=>buyCompanion('laserDrone'));
                assert.deepEqual(await page.evaluate(()=>[game.crystals,game.companions.laserDrone.level]),[750,0]);
                await page.evaluate(()=>{game.highestWave=36;window._syncShadow();buildCompanionsUI();});
                assert.equal(await laser.locator('button').isEnabled(),true);
                await laser.locator('button').tap();
                // Previously unlocked companions must not lose their rank or access on an old save.
                await page.evaluate(()=>{game.highestWave=12;window._syncShadow();buildCompanionsUI();});
                assert.equal(await list.locator('[data-companion=frostOrb] button').isDisabled(),true);
                assert.equal(await laser.locator('button').isEnabled(),true);
                assert.equal(await laser.getAttribute('data-active'),'true');
                assert.match(await laser.innerText(),/55\s*%/);
                assert.deepEqual(await page.evaluate(()=>[game.crystals,game.companions.laserDrone.level]),[600,1]);
                await laser.locator('button').tap();
                assert.deepEqual(await page.evaluate(()=>[game.crystals,game.companions.laserDrone.level]),[0,2]);
                assert.equal(await laser.locator('button').isDisabled(),true);
                await page.evaluate(()=>{game.crystals=11200;window._syncShadow();buildCompanionsUI();});
                for(const [left,stars] of [[9700,3],[6500,4],[0,5]]){
                    await laser.locator('button').tap();
                    assert.deepEqual(await page.evaluate(()=>[game.crystals,game.companions.laserDrone.level]),[left,stars]);
                }
                assert.equal(await laser.locator('button').isDisabled(),true);
                await page.evaluate(()=>buyCompanion('laserDrone'));
                assert.deepEqual(await page.evaluate(()=>[game.crystals,game.companions.laserDrone.level]),[0,5]);
                assert.ok(await list.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
                assert.deepEqual(log,[]);
                console.log('PASS companion roles and actual purchase',width,height,lang);
            }finally{await page.close();}
        }
    }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
