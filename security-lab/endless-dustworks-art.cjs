'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, webkit } = require('playwright');
const root = path.resolve(process.argv[2] || '.');
const output = path.resolve(process.argv[3] || '/tmp/endless-dustworks');
const engine = process.env.BROWSER_ENGINE === 'webkit' ? 'webkit' : 'chromium';
const origin = 'https://appassets.androidplatform.net';
const mime = { '.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.webp':'image/webp', '.png':'image/png', '.svg':'image/svg+xml' };
const ids = ['scout', 'shield', 'drone', 'sand'];
const variants = ['green', 'tank', 'drone', 'tank'];
fs.mkdirSync(output, { recursive:true });
(async () => {
  const browser = await (engine === 'webkit' ? webkit : chromium).launch({headless:true, executablePath: engine === 'chromium' ? process.env.CHROMIUM_PATH : undefined});
  try {
    for (const [width,height] of [[568,320],[844,390]]) {
      for (const baseline of [true,false]) {
        const page = await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
        const pageErrors = [];
        const okArt = new Set();
        const coldEnemyArt = new Set();
        page.on('response', response => {
          if (response.ok() && response.url().includes('/assets/enemies/v17/')) coldEnemyArt.add(new URL(response.url()).pathname);
          if (response.ok() && (response.url().includes('/dustworks/') || response.url().includes('/dustworks-ceramic-receiver.webp'))) okArt.add(path.basename(response.url(), '.webp'));
        });
        page.on('pageerror', e => pageErrors.push(e.message));
        try {
          await page.route('**/*', async route => {
            const url = new URL(route.request().url()), file = path.resolve(root, '.' + url.pathname);
            if (url.origin !== origin || !file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.abort();
            await route.fulfill({path:file, contentType:mime[path.extname(file)] || 'application/octet-stream'});
          });
          await page.goto(origin + '/index.html' + (baseline ? '?enemyArt=baseline' : ''));
          if (!baseline) {
            await page.waitForFunction(() => TowerEnemySpritesV17.getState().cacheSize === 4);
            await page.waitForLoadState('networkidle');
            const painted=[...coldEnemyArt].filter(src=>!src.endsWith('/fallback/industrial.webp'));
            assert.deepEqual(painted.map(src=>path.basename(src,'.webp')).sort(),['circuit','drone','scout','shield'],
              'cold mobile menu downloads only four painted bodies; the shared fallback atlas is independent');
          }
          await page.locator('#mode-endless-button').tap();
          const proof = await page.evaluate(async ({ids,variants}) => {
            resizeCanvas();
            isPaused = true;
            syncPlaybackControls();
            const saved = localStorage.getItem(SAVE_KEY);
            const bounds = [[-.18,-.10],[.14,-.14],[-.15,.17],[.18,.09]];
            const original = { enemies, projectiles, wave:game.wave, hp:tower.hp };
            const sample = [];
            try {
              if (typeof clearBattleNotices==='function') clearBattleNotices();
              enemies = ids.map((variantId,i) => ({
                variantId, type:variants[i], subType:variants[i],
                x:canvas.width*(.5+bounds[i][0]), y:canvas.height*(.5+bounds[i][1]),
                radius:i===1?15:12, hp:70,maxHp:100, animPhase:i*.3, hitFlash:0,slowTimer:0,attackCooldown:0,dashCooldown:0
              }));
              projectiles=[];
              for(let i=0;i<80;i++){
                renderGame();
                sample.splice(0,sample.length,...enemies.map(e=>window.TowerEnemySpritesV17.renderPreferred(ctx,e,canvas.width*.5,canvas.height*.5,0)));
                if(sample.every(Boolean) && (new URLSearchParams(location.search).has('enemyArt') || performance.getEntriesByType('resource').some(x=>x.name.includes('dustworks-ceramic-receiver')))) break;
                await new Promise(resolve=>setTimeout(resolve,25));
              }
              // Repaint the full actual Canvas once to clear the direct sprite probe.
              renderGame();
              window.__dustworksRestore = () => {
                enemies=original.enemies; projectiles=original.projectiles; game.wave=original.wave;
                return { saveSame:localStorage.getItem(SAVE_KEY)===saved, hpSame:tower.hp===original.hp };
              };
              return sample;
            } catch(e) { enemies=original.enemies; projectiles=original.projectiles;game.wave=original.wave; throw e; }
          },{ids,variants});
          assert.deepEqual(proof,[true,true,true,true]);
          assert.deepEqual([...okArt].sort(),baseline?[]:[...ids,'dustworks-ceramic-receiver'].sort(),
            'the opening fixture loads opening art without loading Titan early');
          const data = await page.evaluate(()=>({url:canvas.toDataURL('image/png'),dims:[canvas.width,canvas.height], rect:canvas.getBoundingClientRect().toJSON()}));
          assert.ok(data.rect.height <= height && data.rect.height > height / 2, JSON.stringify(data.rect));
          fs.writeFileSync(path.join(output, engine+'-'+width+'-'+(baseline?'before':'after')+'-canvas.png'),Buffer.from(data.url.split(',')[1],'base64'));
          await page.screenshot({path:path.join(output, engine+'-'+width+'-'+(baseline?'before':'after')+'.png')});
          assert.deepEqual(await page.evaluate(()=>window.__dustworksRestore()),{saveSame:true,hpSame:true});
          assert.deepEqual(pageErrors,[]);
          console.log(engine,width,baseline?'baseline':'painted','PASS');
        } finally { await page.close(); }
      }
    }
    // Enter normally and let the first real enemy advance; no wave injection or save editing.
    const live = await browser.newPage({viewport:{width:844,height:390},hasTouch:true,reducedMotion:'no-preference'});
    const seen = new Set(), errors = [];
    live.on('response', r=>{if(r.ok()) seen.add(new URL(r.url()).pathname);});
    live.on('pageerror', e=>errors.push(e.message));
    await live.route('**/*', async route=>{
      const url=new URL(route.request().url()), file=path.resolve(root,'.'+url.pathname);
      if(url.origin!==origin || !file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
      await route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
    });
    await live.goto(origin+'/index.html');
    await live.locator('#mode-endless-button').tap();
    await live.locator('#meta-command-bar button[data-paused]').waitFor();
    const resume=live.locator('#meta-command-bar button[data-paused="true"]');
    if(await resume.count())await resume.tap();
    await live.waitForFunction(()=> enemies.some(e=>e.x>canvas.width*.17&&e.x<canvas.width*.83&&e.y>canvas.height*.17&&e.y<canvas.height*.83),null,{timeout:30000});
    assert.equal(await live.evaluate(()=>game.wave),1);
    assert.ok(seen.has('/assets/enemies/v17/dustworks/scout-step.webp'),'actual first wave loaded the painted step');
    const motion=await live.evaluate(()=>{
      const stable=Fx.settings().reduced;
      Fx.configure({reducedMotion:true});
      const actor={x:5,y:7,type:'runner',radius:12,animPhase:1};
      const low=TowerEnemyMotionV17.lowForFrame(Fx.settings().reduced);
      const f=TowerEnemyMotionV17.frame(actor,1800,low);
      Fx.configure({reducedMotion:stable});
      return {low,bob:f.bob,tilt:f.tilt,scale:f.scale};
    });
    assert.deepEqual(motion,{low:true,bob:0,tilt:0,scale:1});
    assert.deepEqual(errors,[]);
    await live.screenshot({path:path.join(output,engine+'-live-wave-1.png')});
    console.log(engine,'normal first-wave stride PASS');
    await live.close();
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
