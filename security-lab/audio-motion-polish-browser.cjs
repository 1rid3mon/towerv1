// Exercise the actual offline game and synth schedule with a disposable guest.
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
     class TracedAudio extends Audio{
      createBufferSource(){
       const src=super.createBufferSource(),start=src.start.bind(src);
       src.start=(...args)=>{
        const pcm=src.buffer.getChannelData(0);
        const energy=pcm.subarray(0,Math.min(2048,pcm.length)).reduce((sum,x)=>sum+x*x,0);
        const peak=pcm.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
        scheduledTextures.push({length:pcm.length,rate:src.buffer.sampleRate,energy,peak});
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
    assert.ok(dense.length>=2&&dense.length<=10,'automatic cue storm is sparse: '+dense.length);
    assert.ok(dense.every(x=>x.peak<.15),'dense raw cue headroom');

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
