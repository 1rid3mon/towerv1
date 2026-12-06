/* Live packed-arena touch, resize, cooldown and save checks. Staged disposable guest, headless only. */
'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]), out=process.argv[3], origin='https://appassets.androidplatform.net';
const engine=process.env.BROWSER_ENGINE||'chromium',goal=515;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
(async()=>{
 assert.ok(fs.existsSync(path.join(root,'qa/offline.js')),'exact staged offline build required');
 const b=await({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  for(const [width,height] of [[568,320],[844,390]]){
   if(process.env.DENSE_VIEWPORT&&process.env.DENSE_VIEWPORT!==width+'x'+height)continue;
   const c=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:2,locale:'tr-TR'});
   const p=await c.newPage(),errors=[],loaded=new Set(),external=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{const u=new URL(r.url());if(/\/assets\/enemies\/.*\.webp$/.test(u.pathname)&&r.ok())loaded.add(u.pathname);});
   await c.route('**/*',r=>{
    const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname);
    if(u.origin!==origin){external.push(u.href);return r.abort();}
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    return r.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
   });
   try{
    await p.goto(origin+'/index.html');
    await p.locator('#mode-endless-button').tap();
    await p.waitForFunction(()=>engineFramesReady&&!isPaused);
    const rows=await p.evaluate(()=>{
     togglePause();game.wave=game.highestWave=101;game.waveKills=0;game.holdWave=false;
     game.settings.activeTheme='cengiz';game.upgrades.maxHp=550;tower.hp=tower.maxHp=getTowerMaxHp();
     tower.normalFrostCooldown=200;spawnTimer=999;
     _syncShadow();enemies=[];projectiles=[];rings=[];particles=[];resetSectorBoss();clearBattleNotices();
     const r=Math.random,rolls=[.81,.7,.36,.05,.49,.91,.14,.24];
     try{
      for(let i=0;i<48;i++){
       const values=[i/48,rolls[i%rolls.length],.65,.16,.82,.21];Math.random=()=>values.shift()??.57;
       spawnEnemy(false);
       const e=enemies.at(-1),theta=i*2.39996323,rad=Math.min(canvas.width,canvas.height)*(.32+(i%4)*.028);
       e.x=tower.x+Math.cos(theta)*rad;e.y=tower.y+Math.sin(theta)*rad;
      }
     }finally{Math.random=r;}
     const state=window.qaDense={draw:0,dense:0,min:48,maxShots:0,elapsed:0,cooldown:0,dtMax:0,motion:[],renders:[],widths:[],previous:null};
     const originalUpdate=updateGame,originalDraw=renderGame,originalImage=CanvasRenderingContext2D.prototype.drawImage;
     const painted=new Set(),spriteSource=new WeakMap();
     CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
      const direct=source instanceof HTMLImageElement && /\/assets\/enemies\/.*\.webp$/.test(source.src)&&source.naturalWidth>0;
      const asset=direct?new URL(source.src).pathname:spriteSource.get(source);
      if(asset){
       if(this.canvas===canvas)painted.add(asset);
       else spriteSource.set(this.canvas,asset); // Preserve attribution through the matte sprite cache.
      }
      return originalImage.call(this,source,...args);
     };
     state.painted=painted;
     state.initial=enemies.map(e=>({e,x:e.x,y:e.y}));
     updateGame=function(dt){
      const active=!isPaused&&!isDefeated,old=tower.normalFrostCooldown;
      const result=originalUpdate(dt);
      if(active&&!isDefeated){
       state.elapsed+=dt*gameSpeed;state.cooldown+=old-tower.normalFrostCooldown;
       state.dtMax=Math.max(state.dtMax,dt);
       if(Fx.simulationScale()!==1)state.motion.push(Fx.simulationScale());
       state.maxShots=Math.max(state.maxShots,projectiles.length);
      }
      return result;
     };
     renderGame=function(...args){
      const active=!isPaused&&!isDefeated,t=performance.now(),result=originalDraw(...args);
      if(active){
       state.draw++;state.min=Math.min(state.min,enemies.length);
       if(enemies.length>=32)state.dense++;
       state.widths.push(canvas.width);
       if(state.previous!==null&&t-state.previous<250)state.renders.push(t-state.previous);
       state.previous=t;
      }else state.previous=null;
      return result;
     };
     togglePause();
     return {units:enemies.length,wave:game.wave,hp:tower.hp};
    });
    assert.equal(rows.units,48);
    await p.waitForFunction(()=>window.qaDense.draw>=135,null,{timeout:90000});
    const settings=p.locator('#settings-modal');
    await p.locator('#command-settings-button').tap();
    await settings.waitFor();
    assert.equal(await p.evaluate(()=>isPaused),true);
    const before=await p.evaluate(()=>({draw:window.qaDense.draw,hp:tower.hp,cool:tower.normalFrostCooldown,wave:game.wave,
      units:enemies.map(e=>[+(e.x-tower.x).toFixed(6),+(e.y-tower.y).toFixed(6),e.hp]),shots:projectiles.map(e=>[+(e.x-tower.x).toFixed(6),+(e.y-tower.y).toFixed(6),e.life])}));
    const appearance=settings.locator('details:has(button[role=switch][aria-label*="Hareket"])');
    await appearance.locator('summary').tap();
    const reduced=appearance.getByRole('switch',{name:/Hareket/});
    const old=await reduced.getAttribute('aria-checked');await reduced.tap();
    assert.notEqual(await reduced.getAttribute('aria-checked'),old);
    await p.setViewportSize({width:height,height:width});
    await p.waitForFunction(()=>matchMedia('(orientation: portrait)').matches&&canvas.width===canvas.parentElement.clientWidth&&canvas.height===canvas.parentElement.clientHeight);
    const after=await p.evaluate(()=>({draw:window.qaDense.draw,hp:tower.hp,cool:tower.normalFrostCooldown,wave:game.wave,
      units:enemies.map(e=>[+(e.x-tower.x).toFixed(6),+(e.y-tower.y).toFixed(6),e.hp]),shots:projectiles.map(e=>[+(e.x-tower.x).toFixed(6),+(e.y-tower.y).toFixed(6),e.life])}));
    assert.deepEqual(after,before,'paused camera rotation must not consume frames, cooldowns, enemies or shots');
    await settings.locator('header button').tap();
    await p.waitForFunction(()=>!isPaused&&!history.state?.signalSettings);
    await p.waitForFunction(()=>window.qaDense.draw>=300,null,{timeout:90000});
    await p.setViewportSize({width,height});
    await p.waitForFunction(()=>matchMedia('(orientation: landscape)').matches&&canvas.width===canvas.parentElement.clientWidth&&canvas.height===canvas.parentElement.clientHeight);
    await p.waitForFunction(g=>window.qaDense.dense>=g,goal,{timeout:90000});
    if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,`dense-${engine}-${width}x${height}.png`)});}
    const result=await p.evaluate(()=>{
     const q=window.qaDense;
     const values=q.renders.slice().sort((a,b)=>a-b);
     const p95=values[Math.ceil(values.length*.95)-1];
     if(!isPaused)togglePause();
     return {wave:game.wave,hp:tower.hp,draw:q.draw,dense:q.dense,minEnemies:q.min,elapsed:q.elapsed,cooldown:q.cooldown,
      moved:q.initial.some(({e,x,y})=>Math.hypot(e.x-x,e.y-y)>3),shotPeak:q.maxShots,wrongScales:q.motion,
      renderedWebp:q.painted.size,over25:q.renders.filter(s=>s>25).length,p95,maximumStep:q.dtMax,widths:[...new Set(q.widths)],
      settings:Fx.settings().reducedMotion,wasDefeated:isDefeated};
    });
    assert.equal(result.wave,101);assert.equal(result.wasDefeated,false);
    assert.ok(result.dense>=goal&&result.minEnemies>=32&&result.moved&&result.shotPeak>0,JSON.stringify(result));
    assert.ok(result.maximumStep<=.100001&&Math.abs(result.elapsed-result.cooldown)<.002,JSON.stringify(result));
    assert.ok(result.settings&&result.widths.includes(width)&&result.widths.includes(height),JSON.stringify(result));
    assert.deepEqual(result.wrongScales,[]);
    assert.ok(loaded.size>=4&&result.renderedWebp>=4,'decoded enemy artwork must actually paint in the live renderer');
    const saved=await p.evaluate(()=>{
     saveGame(true);
     const raw=localStorage.getItem(getEndlessStorageKey()),parsed=JSON.parse(raw);
     return {wave:parsed.wave,gold:parsed.gold,hpLevel:parsed.upgrades.maxHp,signed:!!window._verifySaveSignature(parsed)};
    });
    assert.deepEqual([saved.wave,saved.hpLevel,saved.signed],[101,550,true]);
    await p.reload();
    await p.waitForFunction(()=>engineFramesReady&&game.wave===101);
    assert.deepEqual(await p.evaluate(()=>[game.wave,game.gold,game.upgrades.maxHp,Fx.settings().reducedMotion]),[saved.wave,saved.gold,saved.hpLevel,true]);
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log(JSON.stringify({engine,viewport:[width,height],engineSHA:digest('engine.js'),renderSHA:digest('render.js'),loadedWebp:loaded.size,...result}));
   }finally{await c.close();}
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
