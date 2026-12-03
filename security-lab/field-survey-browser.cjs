const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const { chromium, webkit }=require('playwright');
const root=path.resolve(process.argv[2]||'.');
assert.ok(fs.existsSync(path.join(root,'qa/offline.js')));
const origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const isWebKit=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (isWebKit?webkit:chromium).launch({headless:true,executablePath:isWebKit?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[568,320],[390,780],[1180,820]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true});
   try{
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
     const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname);
     if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
     return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
    });
    await page.goto(origin+'/index.html');
    const menu=page.locator('#mode-main-menu');
    await menu.locator('button[onclick="enterGameMode(\'endless\')"]').tap();
    const landscape=width>height;
    const radio=page.locator('#meta-radio');
    await radio.waitFor({state:'visible'});
    const radioGeometry=await radio.evaluate(el=>{
     const a=el.getBoundingClientRect();
     const collisions=[...document.querySelectorAll('#meta-command-shortcuts button,#meta-command-shelf button,#meta-command-bar button,#game-mascot')].filter(btn=>{
      const b=btn.getBoundingClientRect(), style=getComputedStyle(btn);
      return style.visibility==='visible'&&b.width&&b.height&&a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom;
     }).map(btn=>({id:btn.id,text:btn.textContent,rect:btn.getBoundingClientRect().toJSON()}));
     return {radio:a.toJSON(),inside:a.bottom<=innerHeight+.5 && a.right<=innerWidth+.5,collisions};
    });
    assert.equal(radioGeometry.inside,true,JSON.stringify({width,height,...radioGeometry}));
    assert.deepEqual(radioGeometry.collisions,[],JSON.stringify({width,height,...radioGeometry}));
    assert.equal(await page.locator('#meta-center[open]').count(),0,'no modal forced during combat');
    const scan=landscape?page.locator('#meta-command-rail [data-view=field]'):page.locator('#game-mascot');
    const cash=await page.evaluate(()=>MetaRuntime.getState().currencies.kristal);
    await scan.tap();
    const panel=page.locator('#meta-center[open]');
    await panel.getByRole('heading',{name:'Kör Kum'}).waitFor();
    assert.equal(await panel.locator('.field-survey-scene img').evaluate(async img=>{await img.decode();return img.naturalWidth;}),320);
    assert.equal(await panel.locator('.field-survey-readout').getAttribute('data-cue'),'clear');
    assert.equal(await page.evaluate(()=>MetaRuntime.getState().currencies.kristal),cash);
    assert.ok(await panel.evaluate(el=>{const r=el.getBoundingClientRect();return r.width<=innerWidth&&r.height<=innerHeight&&r.top>=0&&el.scrollWidth<=el.clientWidth+1;}));
    if(process.env.FIELD_SCREENSHOTS) await page.screenshot({path:path.join(process.env.FIELD_SCREENSHOTS,width+'-survey.png')});
    assert.equal(await page.evaluate(()=>qaBack()),true);
    await panel.waitFor({state:'hidden'});
    const fog=page.locator('#field-fog');
    const jump=wave=>page.evaluate(w=>{
     if(!isPaused)togglePause();
     game.wave=w;game.highestWave=w;window._syncShadow();updateHUD();
    },wave);
    await jump(6);
    await fog.waitFor({state:'visible'});
    assert.equal(await fog.getAttribute('data-state'),'forecast');
    await fog.tap();
    const threat=panel.locator('.field-survey-readout');
    await threat.waitFor();
    assert.equal(await threat.getAttribute('data-cue'),'fog');
    assert.match(await threat.innerText(),/7\. dalgada menzil %18/);
    await panel.locator('.meta-close').tap();
    await panel.waitFor({state:'hidden'});
    await jump(7);
    assert.equal(await fog.getAttribute('data-state'),'active');
    await fog.tap();
    await threat.waitFor();
    assert.match(await threat.innerText(),/Sinyal sisi/i);
    await panel.getByRole('button',{name:'Menzile bak'}).tap();
    if(landscape){
     await page.locator('#meta-command-upgrades:not([hidden]) [data-upgrade-row=range]:not([hidden])').waitFor();
     await page.locator('#meta-command-upgrades .workshop-close').tap();
    }else{
     await page.locator('#upgrade-drawer:not(.-translate-x-full)').waitFor();
     await page.evaluate(()=>toggleUpgradeDrawer());
    }
    const standoff=await page.evaluate(()=>{
     game.upgrades.range=22;
     window._syncShadow();
     enemies=[];projectiles=[];
     // Use the real caster, forcing the disposable fixture's type roll to frost.
     const rng=Math.random;Math.random=()=>.2;
     try{spawnEnemy(false);}finally{Math.random=rng;}
     const frost=enemies[0], base=getTowerRange(), ranged=effectiveCombatRange();
     frost.x=tower.x+ranged+4;frost.y=tower.y;
     spawnTimer=999;isPaused=false;tower.fireCooldown=0;
     const start=Math.hypot(frost.x-tower.x,frost.y-tower.y);
     for(let i=0;i<20;i++)updateGame(1/60);
     const moved=Math.hypot(frost.x-tower.x,frost.y-tower.y);
     const returnedFire=projectiles.some(p=>p.fromTower);
     const visibleTime=game.stats.playTimeSeconds;
     const original=Object.getOwnPropertyDescriptor(document,'hidden');
     Object.defineProperty(document,'hidden',{value:true,configurable:true});
     try{for(let i=0;i<20;i++)updateGame(.1);}
     finally{if(original)Object.defineProperty(document,'hidden',original);else delete document.hidden;}
     isPaused=true;
     return {base,ranged,start,moved,returnedFire,shorthand:frost.type==='frost',
         frozenTime:visibleTime===game.stats.playTimeSeconds};
    });
    assert.ok(standoff.shorthand);
    assert.ok(Math.abs(standoff.ranged-standoff.base*.82)<1e-6);
    assert.ok(standoff.moved<standoff.ranged && standoff.start>standoff.ranged);
    assert.equal(standoff.frozenTime,true);
    assert.equal(standoff.returnedFire,true);
    const frostBarrage=await page.evaluate(()=>{
     enemies=[];projectiles=[];spawnTimer=999;isPaused=false;gameSpeed=1;
     tower.freezeTimer=0;tower.freezeImmunityTimer=0;tower.frostSlowTimer=0;
     tower.normalFrostCooldown=0;tower.hp=tower.maxHp;tower.shield=0;
     const results=[], random=Math.random;
     Math.random=()=>.95;
     try {
      for(let i=0;i<10;i++){
       const hp=tower.hp;
       projectiles.push({x:tower.x,y:tower.y,vx:0,vy:0,life:1,damage:2,
         fromEnemy:true,isFrost:true,freezeDuration:.85,frostSlowDuration:3.2});
       updateGame(.1);
       results.push({slow:tower.frostSlowTimer,hit:tower.hp<hp});
       updateGame(.2);
      }
     } finally {Math.random=random;isPaused=true;}
     return results;
    });
    assert.ok(frostBarrage.every(shot=>shot.hit),'frost recovery does not stop enemy damage');
    assert.ok(frostBarrage.slice(5,9).some(shot=>shot.slow===0),'sustained frost fire leaves a window to shoot back');
    await jump(8);
    assert.equal(await fog.isVisible(),false);
    await page.evaluate(()=>MetaUI.open('archive'));
    await panel.getByRole('button',{name:'Nasıl kazanırım?'}).tap();
    const sources=page.locator('#meta-overlay[open] .archive-crystal-sources');
    await sources.waitFor();
    const listed=await sources.locator('li b').allTextContents();
    assert.deepEqual(listed,['+150','+3','+20 / +35']);
    await page.evaluate(()=>MetaUI.close());
    await page.locator('#meta-overlay[open]').waitFor({state:'hidden'});
    const companions=panel.locator('.meta-nav [data-route=companion]');
    await companions.tap();
    await page.locator('#tab-companions:not(.hidden)').waitFor();
    assert.deepEqual(errors,[]);console.log('PASS field survey/handoff',width,height,isWebKit?'WebKit':'Chromium');
   } finally {await context.close();}
  }
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
