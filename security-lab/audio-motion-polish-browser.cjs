// Exercise the actual offline game and recorded foley schedule with a disposable guest.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]), origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const engine=process.env.BROWSER_ENGINE||'chromium',evidence=process.env.AUDIO_QA_EVIDENCE;
 if(evidence)fs.mkdirSync(evidence,{recursive:true});
 const browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,
  executablePath:engine==='webkit'?undefined:process.env.CHROMIUM_PATH});
 try {
  for(const [width,height] of [[568,320],[390,780],[1180,820]]){
   const portrait=height>width;
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,reducedMotion:portrait?'reduce':'no-preference'});
   try{
    await context.addInitScript(()=>{
     localStorage.setItem('towerV1LostSignalSoundV5','on');
     const Audio=window.AudioContext||window.webkitAudioContext;
     if(!Audio)return;
     window.scheduledNotes=[];
     window.scheduledTextures=[];
     window.scheduledGainRamps=[];
     const gainRamp=window.AudioParam.prototype.linearRampToValueAtTime;
     window.AudioParam.prototype.linearRampToValueAtTime=function(value,time){
      scheduledGainRamps.push([value,time]);
      return gainRamp.call(this,value,time);
     };
     class TracedAudio extends Audio{
      createBufferSource(){
       const src=super.createBufferSource(),start=src.start.bind(src);
       src.start=(...args)=>{
        const pcm=src.buffer.getChannelData(0);
        const energy=pcm.subarray(0,Math.min(2048,pcm.length)).reduce((sum,x)=>sum+x*x,0);
        const peak=pcm.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
        scheduledTextures.push({length:pcm.length,rate:src.buffer.sampleRate,energy,peak,at:this.currentTime});
        return start(...args);
       };
       return src;
      }
      createOscillator(){
       const osc=super.createOscillator();
       const start=osc.start.bind(osc),setAt=osc.frequency.setValueAtTime.bind(osc.frequency);
       let initial=null;
       osc.frequency.setValueAtTime=(f,t)=>{if(initial===null)initial=f;return setAt(f,t);};
       osc.start=(...args)=>{scheduledNotes.push(initial??osc.frequency.value);return start(...args);};
       return osc;
      }
     }
     window.AudioContext=TracedAudio;
    });
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
     const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname);
     if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
     return route.fulfill({path:file,contentType:types[path.extname(file)]||'application/octet-stream'});
    });
    await page.goto(origin+'/index.html');
    assert.equal(await page.evaluate(()=>{
     TowerCommandSounds.setEnabled(true);
     return TowerCommandSounds.play('tap')||TowerCommandSounds.play('crate')||TowerCommandSounds.playRadio('boss');
    }),false,'never synthesize before a user gesture');
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    await page.evaluate(()=>{
     isPaused=true;game.gold=200;window._syncShadow?.();setBuyMultiplier(1);MetaCommand.refresh(true);
    });
    if(portrait)await page.locator('header button[onclick="toggleUpgradeDrawer()"]').tap();
    const notes=()=>page.evaluate(()=>[...scheduledNotes]);
    const resetNotes=()=>page.evaluate(()=>{scheduledNotes.length=0;scheduledTextures.length=0;});
    const textures=(...keys)=>page.evaluate(keys=>scheduledTextures.filter(v=>
     keys.some(key=>TowerCommandSounds.makeMaterial(key,v.rate).length===v.length)&&v.energy>.001),keys);
    const near=(actual,expected)=>Math.abs(actual-expected)<.08;
    const count=(arr,f)=>arr.filter(v=>near(v,f)).length;
    await resetNotes();
    const upgrade=portrait?page.locator('#upg-btn-damage'):page.locator('#meta-command-shelf [data-upgrade="damage"]');
    await upgrade.tap();
    assert.equal((await textures('upgrade')).length,1,'upgrade cue plays one tactile sound');
    assert.equal(count(await notes(),588),0,'legacy confirmation no longer doubles the upgrade');
    if(portrait)await page.evaluate(()=>toggleUpgradeDrawer());

    await resetNotes();
    await page.evaluate(async()=>{
     for(let i=0;i<45;i++){
      playBattleCue('impact');playBattleCue('shot');
      await new Promise(r=>setTimeout(r,8));
     }
    });
    const dense=await textures('shot','impact');
    // Timers stretch on a loaded runner. Measure the density over the actual
    // audio clock (the original 45×8 ms burst is 360 ms), not the whole run.
    const peakBurst=Math.max(0,...dense.map(first=>dense.filter(e=>e.at>=first.at&&e.at-first.at<.36).length));
    assert.ok(dense.length>=2&&peakBurst<=10,'automatic cue storm is sparse: '+peakBurst+' in 360 ms');
    assert.ok(dense.every(x=>x.peak<.15),'dense raw cue headroom');
    await page.waitForTimeout(175);
    await resetNotes();
    const duck=await page.evaluate(()=>{
     scheduledGainRamps.length=0;
     playBattleCue('shot');
     playBattleCue('titanLoad');
     return scheduledGainRamps;
    });
    assert.ok(duck.some((r,i)=>r[0]===.24&&duck[i+1]?.[0]===1&&duck[i+1][1]-r[1]>.15),
     'real WebAudio ducks a playing texture for a visual attack warning, then recovers');

    await page.waitForTimeout(85);
    await resetNotes();
    await page.evaluate(async()=>{
     const plain={type:'normal',x:tower.x+45,y:tower.y,radius:9,hp:100,maxHp:100};
     const elite={...plain,isElite:true};
     const titan={...plain,type:'boss',subType:'tank_boss',v12Combat:{phase:3}};
     const oldEnemies=enemies, oldWave=game.wave, oldHp=tower.hp, oldShield=tower.shield;
     const wait=()=>new Promise(r=>setTimeout(r,160));
     try {
      await wait();
      enemies=[plain,elite,titan]; game.wave=10;
      dealDamageToEnemy(plain,3);
      dealDamageToEnemy(elite,3); // same moment shares the dry texture lane
      await wait();
      dealDamageToEnemy(elite,3);
      await wait();
      dealDamageToEnemy(plain,3,true);
      await wait();
      tower.shield=10000; damageTower(5,plain);
      if(!(tower.shield<10000&&tower.hp===oldHp&&tower.shieldStrikeUntil>performance.now())) throw Error('shield feedback without HP loss');
      await new Promise(r=>setTimeout(r,300));
      dealDamageToEnemy(titan,40);
      if(!(titan.impactGuarded&&titan.hp===64)) throw Error('armor feedback must match actual mitigation');
     } finally {enemies=oldEnemies;game.wave=oldWave;tower.hp=oldHp;tower.shield=oldShield;}
    });
    assert.equal((await textures('impact')).length,1,'normal hit retains one dry cue');
    assert.equal((await textures('armorImpact')).length,1,'elite armor has a distinct cue without doubling simultaneous impacts');
    assert.equal((await textures('critical')).length,1,'critical hit retains its own cue');
    assert.equal((await textures('guardImpact')).length,2,'tower shield and active Titan plates both produce one guard cue');
    assert.ok((await textures('armorImpact','guardImpact')).every(x=>x.peak<.14));
    await page.waitForTimeout(180);
    await resetNotes();
    await page.evaluate(()=>{
     game.wave=2;game.waveKills=0;enemies=[];
     spawnEnemy(false);const enemy=enemies[0];
     dealDamageToEnemy(enemy,enemy.maxHp*5);
     dealDamageToEnemy(enemy,enemy.maxHp*5);
    });
    assert.equal((await textures('enemyDown')).length,1,'ordinary takedown has one distinct recorded cue');
    assert.equal((await textures('impact','armorImpact','guardImpact')).length,0,'no dry impact stacked onto normal death');
    await resetNotes();
    const firstClear=await page.evaluate(()=>{
     game.wave=1;game.highestWave=1;game.holdWave=false;enemies=[];projectiles=[];resetSectorBoss();
     const before=MetaRuntime.getState().currencies.kristal;
     game.waveKills=game.waveTargetKills;
     completeWave();
     const receipt=document.querySelector('#battle-moment .battle-reward[data-material=signal]');
     return {wave:game.wave, amount:MetaRuntime.getState().currencies.kristal-before,
      receipt:receipt?.textContent, animation:receipt&&getComputedStyle(receipt).animationName};
    });
    assert.deepEqual(firstClear,{wave:2,amount:3,receipt:'+3 SİNYAL KRİSTALİ',animation:portrait?'none':'signalRewardStamp'});
    assert.equal((await textures('reward')).length,1,'one audible recorded cue on the credited first-wave reward');
    assert.equal((await textures('clear')).length,0,'no duplicate generic clear cue');
    await resetNotes();
    await page.evaluate(()=>{
     game.wave=5;game.highestWave=5;game.holdWave=false;enemies=[];projectiles=[];
     rings=[];resetSectorBoss();window._syncShadow?.();ensureSectorBoss();
    });
    await page.waitForFunction(()=>scheduledTextures.some(v=>v.length===Math.ceil(.44*v.rate)),null,{timeout:4000});
    assert.equal((await textures('boss')).length,1,'one audible boss entry cue');
    assert.equal(await page.evaluate(()=>rings.filter(r=>r.bossArrival).length),1,'one matte arrival mark');
    let got=await notes();
    assert.equal(count(got,132),0,'legacy entry cue is not layered over main score');
    assert.deepEqual(got,[],'no oscillator sounds during boss entry');
    assert.equal((await textures('radioBoss')).length,0,'radio entry cue is not layered over main score');

    await resetNotes();
    const boulder=await page.evaluate(()=>{
     const boss=enemies.find(e=>e.type==='boss');
     boss.x=tower.x+65;boss.y=tower.y;boss.duelRockCooldown=0;
     tickTitanBoulder(boss,.04,65,getTowerRange());
     tickTitanBoulder(boss,.04,65,getTowerRange());
     playBattleCue('shot');playBattleCue('impact');
     const winding=boss.duelRockWindup>0;
     const launchedBefore=projectiles.some(p=>p.duelBoulder);
     tickTitanBoulder(boss,1,65,getTowerRange());
     const shot=projectiles.find(p=>p.duelBoulder);
     const savedHp=tower.hp,savedShield=tower.shield;
     tower.shield=tower.maxHp*100;
     damageTower(shot.damage,null,'boulder');
     const usedShield=tower.shield<tower.maxHp*100;
     const hpPreserved=tower.hp===savedHp;
     tower.shield=savedShield;
     return {winding,launchedBefore,launched:Boolean(shot),usedShield,hpPreserved};
    });
    assert.deepEqual(boulder,{winding:true,launchedBefore:false,launched:true,usedShield:true,hpPreserved:true});
    assert.equal((await textures('titanLoad')).length,1,'windup has one audible cue, not one per frame');
    assert.equal((await textures('titanImpact')).length,1,'even a shielded boulder collision has one unique impact');
    assert.equal((await textures('towerHit','shot','impact')).length,0,'no texture stack on the windup or duplicate generic hit at landing');
    await resetNotes();
    const takedown=await page.evaluate(()=>{
     const boss=enemies.find(e=>e.type==='boss'),gold=game.gold,kills=game.stats.bossKills;
     const oldParticleCount=particles.length;
     killEnemy(boss);
     return {gold:game.gold-gold,kills:game.stats.bossKills-kills,
      matte:particles.slice(oldParticleCount).some(p=>p.matte===true),
      oldRings:rings.filter(r=>r.isBossDeath).length};
    });
    assert.ok(takedown.gold>0&&takedown.kills===1&&takedown.matte&&takedown.oldRings===0,JSON.stringify(takedown));
    got=await notes();
    assert.equal((await textures('bossKill')).length,1,'one audible boss victory cue');
    assert.equal(count(got,588),0,'legacy victory cue is not layered over main score');
    assert.equal((await textures('radioClear')).length,0,'radio victory cue is not layered over main score');
    if(evidence){
     await page.evaluate(()=>renderGame());
     await page.screenshot({path:path.join(evidence,'finish-'+width+'x'+height+'.png')});
    }
    assert.equal(await page.evaluate(()=>Fx.simulationScale()),1);
    assert.equal(await page.evaluate(()=>Fx.settings().reduced),portrait);

    await page.evaluate(()=>MetaUI.open('archive'));
    await resetNotes();
    await page.getByRole('button',{name:'Sandık aç · 100',exact:true}).tap();
    await page.locator('#meta-overlay[open] .meta-crate').waitFor();
    got=await notes();
    assert.equal((await textures('crate','crateRare')).length,1,'crate latch and reveal are one tactile sound');
    assert.equal((await textures('ui')).length,0,'the initiating tap does not pile on top of the crate reveal');
    await page.evaluate(()=>MetaUI.close());
    await page.locator('#meta-overlay[open]').waitFor({state:'hidden'});
    await page.waitForFunction(()=>history.state?.metaUI==='main');
    await page.evaluate(()=>{
     const result=EndlessOperations.transactMeta('qa:audio-forge','disposable forge fixture',m=>{
      m.archive.equipment.weapon_0={level:1,copies:12,seen:true,stock:{1:13}};return {ok:true};
     });
     if(!result.ok)throw Error(result.message);
     MetaUI.refresh();
    });
    const forgePanel=page.locator('#meta-center[open]');
    const compact=forgePanel.locator('[data-archive-compact-filter]');
    if(await compact.isVisible())await compact.selectOption('owned');
    else await forgePanel.locator('[data-archive-filter=owned]').tap();
    await forgePanel.locator('[data-item-id=weapon_0]').tap();
    await resetNotes();
    await forgePanel.locator('[data-equipment-fuse]').tap();
    assert.equal((await textures('forge')).length,0,'opening confirmation never sounds like a successful fuse');
    const confirmation=page.locator('#meta-overlay[open]');
    await confirmation.locator('[data-equipment-fuse-confirm]').evaluate(btn=>{btn.click();btn.click();});
    await confirmation.locator('[data-equipment-fuse-result]').waitFor();
    assert.equal((await textures('forge')).length,1,'successful fuse double-tap emits exactly one recorded cue');
    const inventory=()=>page.evaluate(()=>MetaRuntime.getState().archive.equipment.weapon_0.stock);
    const committed=await inventory();
    assert.deepEqual(committed,{1:3,2:1});
    const skip=confirmation.getByRole('button',{name:'Atla',exact:true});
    if(portrait){assert.equal(await skip.count(),0,'reduced-motion fuse has nothing to skip');}
    else {
     await skip.tap();
     assert.equal((await textures('forge')).length,1,'skipping visual never replays sound');
     assert.deepEqual(await inventory(),committed,'skipping visual never awards again');
    }
    await confirmation.locator('[data-equipment-fuse-done]').tap();
    await page.waitForFunction(()=>!document.querySelector('#meta-overlay')?.open&&history.state?.metaUI==='main');
    await page.evaluate(()=>MetaUI.close());
    await page.locator('#meta-center[open]').waitFor({state:'hidden'});
    await page.waitForFunction(()=>!history.state?.metaUI);
    await page.evaluate(()=>openSettingsModal());
    const effects=page.locator('#settings-modal .signal-settings-section').first().getByRole('switch');
    assert.equal(await effects.getAttribute('aria-checked'),'true');
    await effects.tap();
    assert.equal(await effects.getAttribute('aria-checked'),'false');
    assert.equal(await page.evaluate(()=>localStorage.getItem('lostSignal:battleSfx')),'off');
    assert.equal(await page.evaluate(()=>TowerCommandSounds.play('crate')),false,'battle mute silences crate');
    await page.waitForTimeout(660);
    await resetNotes();
    await page.evaluate(()=>{playBattleCue('armorImpact');playBattleCue('guardImpact');});
    assert.equal((await textures('armorImpact','guardImpact')).length,0,'battle mute also silences new material cues');
    await page.evaluate(()=>{LostSignalAtmosphereV5.handleMoment('boss');LostSignalAtmosphereV5.handleMoment('boss');});
    assert.equal((await textures('radioBoss')).length,1,'opted-in radio works independently without repeating');
    assert.deepEqual(await notes(),[],'no oscillator fallback');
    await page.evaluate(()=>document.getElementById('ls-sound-toggle').click());
    await page.waitForTimeout(660);
    await page.evaluate(()=>LostSignalAtmosphereV5.handleMoment('boss'));
    assert.equal((await textures('radioBoss')).length,1,'radio mute silences the next alert');
    assert.equal(await page.evaluate(()=>TowerCommandSounds.play('warning')),true,'console warning remains independently audible');
    assert.equal((await textures('consoleWarning')).length,1);
    assert.deepEqual(errors,[]);
    console.log('PASS audio + motion',engine,width,height,'dense tactical buffers',dense.length,'/ 90');
   }finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
