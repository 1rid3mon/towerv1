'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const [stage,proof]=process.argv.slice(2),origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const wk=process.env.BROWSER_ENGINE==='webkit';
 const browser=await (wk?webkit:chromium).launch({headless:true,executablePath:wk?undefined:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height] of [[568,320],[390,780],[844,390]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,locale:'tr-TR',reducedMotion:width===390?'reduce':'no-preference'});
   try{
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
     const u=new URL(r.request().url()),f=path.resolve(stage,'.'+u.pathname);
     return u.origin===origin&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'}):r.abort();
    });
    await page.addInitScript(()=>localStorage.setItem('towerDefenseLanguage','tr'));
    await page.goto(origin+'/index.html');
    await page.locator('#mode-menu-archive').tap();
    const shell=page.locator('#meta-center'),shelf=shell.locator('.relic-shelf'),detail=shell.locator('[data-relic-detail]');
    const open=()=>shell.locator('.meta-nav [data-route=relic]').tap();
    await open();
    assert.equal(await shelf.locator('[data-relic-record]').count(),4);
    assert.equal(await shelf.locator('[data-unlocked=false]').count(),4);
    assert.match(await detail.locator('.relic-source').textContent(),/Sektör 1/);
    assert.ok(await detail.locator('[data-relic-action=unlock]').isDisabled());
    const layouts=await shelf.evaluate(async e=>{
     await Promise.all([...e.querySelectorAll('img')].map(im=>im.decode()));
     const rect=e.getBoundingClientRect();
     return {size:[rect.width,rect.height],bounds:[...e.children].map(c=>[c.clientWidth,c.clientHeight]),
      ready:[...e.querySelectorAll('img')].map(im=>im.naturalWidth),
      isClipped:e.closest('.meta-body').scrollWidth>e.closest('.meta-body').clientWidth+1, visibleBottom:Math.round(rect.bottom), scrollBottom:Math.round(e.closest('.meta-body').getBoundingClientRect().bottom)};
    });
    assert.deepEqual(layouts.ready,[192,192,192,192]);assert.ok(!layouts.isClipped);
    assert.ok(layouts.bounds.every(([w,h])=>w>=44&&h>=42),JSON.stringify(layouts));
    if(width===568)assert.ok(layouts.visibleBottom<=layouts.scrollBottom,JSON.stringify(layouts));
    if(proof&&!wk&&width===568)await page.screenshot({path:path.join(proof,'relic-locked.png')});
    await page.evaluate(()=>{
     // Disposable local test account: exercise the real boss-sector receipt path.
     for(const wave of [10,20,30,40])EndlessOperations.record(wave,true);
     const write=EndlessOperations.transactMeta('qa:relic-wallet','disposable relic fixture',d=>{
      d.currencies.parca=128;return {ok:true};
     });
     if(!write.ok)throw Error(write.message);
     MetaUI.refresh();
    });
    const wallet=()=>page.evaluate(()=>MetaRuntime.getState().currencies.parca);
    const old=await wallet();assert.equal(old,128);
    await detail.locator('[data-relic-action=unlock]').tap();
    assert.equal(await wallet(),128);
    assert.equal(await detail.locator('[data-relic-stat=current] b').textContent(),'%5');
    await detail.locator('[data-relic-action=equip]').tap();
    const quote=await page.evaluate(()=>MetaRuntime.relicQuote('rele-disi'));
    const up=detail.locator('[data-relic-action=upgrade]');
    await up.tap();assert.equal(await wallet(),110);
    assert.match(await detail.locator('.relic-upgraded').textContent(),/Seviye 2/);
    const repeat=await page.evaluate(q=>MetaRuntime.action('relicUpgrade',{id:q.id,quote:q}),quote);
    assert.equal(repeat.ok,false);assert.equal(await wallet(),110);
    for(const id of ['yorunge-prizmasi','yirtik-diyafram','yorunge-pusulasi']){
     await shelf.locator('[data-relic-record="'+id+'"]').tap();
     await detail.locator('[data-relic-action=unlock]').tap();
    }
    await shelf.locator('[data-relic-record=rele-disi]').tap();
    await detail.locator('.relic-hero').evaluate(im=>im.decode());
    if(proof&&!wk){await page.waitForFunction(()=>!document.getElementById('meta-toast').textContent);await page.screenshot({path:path.join(proof,'relic-owned-'+width+'.png')});}
    const saved=await page.evaluate(()=>MetaRuntime.getState().permanentRelics);
    assert.deepEqual(saved.owned,{'rele-disi':2,'yorunge-prizmasi':1,'yirtik-diyafram':1,'yorunge-pusulasi':1});
    assert.equal(saved.active,'rele-disi');
    await page.reload();await page.evaluate(()=>MetaRuntime.prepare());
    assert.deepEqual(await page.evaluate(()=>MetaRuntime.getState().permanentRelics),saved);
    assert.equal(await wallet(),110);
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    const checks=await page.evaluate(()=>{
     const equip=id=>{const r=MetaRuntime.action('relicEquip',{id});if(!r.ok)throw Error(r.message);};
     const damage=()=>{
      isPaused=true;tower.hp=5000;tower.shield=0;
      damageTower(220,null);return 5000-tower.hp;
     };
     equip(null);const raw=damage();equip('yirtik-diyafram');const guard=damage();
     equip('yorunge-prizmasi');
     const a={x:40,y:40,hp:200,type:'green'},b={x:60,y:50,hp:200,type:'blue'};
     const echo=Array.from({length:5},()=>{const r=MetaRuntime.relicEcho([a,b],a,100);return r?.target===b?r.damage:0;});
     const shoot=()=>{
      game.wave=1;game.highestWave=1;game.holdWave=false;spawnTimer=20;tower.fireCooldown=20;
      enemies=[];projectiles=[];resetSectorBoss();spawnEnemy(true);
      const boss=enemies[0];boss.x=tower.x+105;boss.y=tower.y;boss.hp=boss.maxHp=4000;
      projectiles.push({x:boss.x,y:boss.y,vx:0,vy:0,radius:4,life:2,damage:200,fromTower:true,isCrit:false,hitList:[],bouncesLeft:0});
      isPaused=false;updateGame(.013);isPaused=true;return 4000-boss.hp;
     };
     equip(null);const base=shoot();equip('rele-disi');const marked=shoot();
     const laser=()=>{
      enemies=[];projectiles=[];spawnEnemy(false);
      const target=enemies[0];target.x=tower.x+95;target.y=tower.y;target.hp=target.maxHp=10000;
      game.companions.laserDrone={unlocked:true,level:1,angle:.3,cooldown:0};
      game.upgrades.damage=45;window._syncShadow?.();
      updateCompanions(.03);return 10000-target.hp;
     };
     equip(null);const plainDrone=laser();equip('yorunge-pusulasi');const poweredDrone=laser();
     const active=MetaRuntime.relicBonus('companion');
     document.body.dataset.gameMode='story';
     const story=MetaRuntime.relicBonus('companion');
     document.body.dataset.gameMode='endless';
     return {raw,guard,echo,base,marked,plainDrone,poweredDrone,active,story};
    });
    assert.ok(checks.guard<checks.raw,JSON.stringify(checks));
    assert.deepEqual(checks.echo,[0,0,0,20,0]);
    assert.ok(checks.base>=100&&checks.marked>checks.base,JSON.stringify(checks));
    assert.ok(checks.plainDrone>=10&&checks.poweredDrone>checks.plainDrone,JSON.stringify(checks));
    assert.equal(checks.active,.045);assert.equal(checks.story,0);
    assert.deepEqual(errors,[]);
    console.log('PASS relics',wk?'WebKit':'Chromium',width,height,JSON.stringify(checks));
   }finally{await page.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
