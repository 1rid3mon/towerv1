const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
// Reuse the actual controller/engine fixture without executing its test declarations.
const source = fs.readFileSync(path.join(__dirname,'story-runtime-behavior.test.js'),'utf8');
const fixture = {require,__dirname,console,URL,URLSearchParams,fs,path,vm};
vm.runInNewContext(source.slice(source.indexOf('function runtime('),source.indexOf("test('"))+'\nthis.makeRuntime=runtime;',fixture);
function setup(evolution='kinetic') {
  const r = fixture.makeRuntime();
  r.storage.set('towerV1LostSignalHardV10',JSON.stringify({path:evolution,completed:[]}));
  for (const file of ['hard-v10.js','overhaul-v11.js','enemy-behaviors-v9.js'])
    vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),r.sandbox);
  return r;
}
test('all eight modular combinations stack with kinetic evolution through the real projectile engine',()=>{
  for(const weapon of ['pulse','focus'])for(const reactor of ['stable','surge'])for(const hull of ['armor','repair']) {
    const {run}=setup();
    run(`GameModeRuntime.leaveStory();game.highestWave=60;game.wave=30;isPaused=false;
      game.upgrades.critChance=0; game.upgrades.damage=40;
      TowerOverhaulV11.select('weapon','${weapon}');TowerOverhaulV11.select('reactor','${reactor}');TowerOverhaulV11.select('hull','${hull}');
      tower.x=tower.y=0;fireTowerProjectile(0,0,{x:100,y:0});`);
    const baseline=run('getTowerDamage()');
    assert.equal(run('projectiles[0].damage'),Math.round(Math.round(baseline*1.08)*(weapon==='pulse'?1.08:1.05)));
    assert.ok(Math.abs(run('Math.hypot(projectiles[0].vx,projectiles[0].vy)')-450*(weapon==='focus'?1.1:1))<1e-8);
    assert.equal(run('projectiles[0].fromTower'),true);
    assert.equal(run('projectiles[0].bouncesLeft'),1);
    assert.equal(run('TowerOverhaulV11.fireRate(100)'),reactor==='surge'?110.00000000000001:106);
    run('tower.hp=1000;tower.shield=0;game.upgrades.armor=0;damageTower(100,null)');
    assert.equal(run('tower.hp'),1000-Math.round(100*(hull==='armor'?.95:1)*(reactor==='surge'?1.08:1)));
  }
});
test('loaded evolution and module hooks leave real Story projectiles, incoming damage and wave rewards isolated',()=>{
  const {run}=setup('plasma');
  run('game.highestWave=100;game.upgrades.damage=40;game.upgrades.critChance=0;fireTowerProjectile(0,0,{x:100,y:0})');
  assert.equal(run('projectiles[0].damage'),run('getTowerDamage()'));
  assert.ok(Math.abs(run('Math.hypot(projectiles[0].vx,projectiles[0].vy)')-360)<1e-8);
  run('tower.hp=1000;tower.shield=0;game.upgrades.armor=0;damageTower(100,null)');
  assert.equal(run('tower.hp'),900);
  const gold=run('game.gold');run('game.waveKills=game.waveTargetKills;completeWave()');
  assert.equal(run('game.gold'),gold);
  assert.equal(run('GameModeRuntime.storySession.phase'),'stabilize');
});
test('V10 and V11 repair hooks stack only at a real Endless wave completion',()=>{
  const {run}=setup('bastion');
  run("GameModeRuntime.leaveStory();game.highestWave=60;game.wave=26;TowerOverhaulV11.select('hull','repair');tower.maxHp=100;tower.hp=30;tower.maxShield=40;tower.shield=0;completeWave()");
  // 3 bastion + 1 hull + the existing 15% wave recovery.
  assert.equal(run('tower.hp'),49);
  assert.equal(run('tower.shield'),1);
  assert.equal(run('game.wave'),27);
});

test('sector transition goes directly to the next wave and reports the granted reward once', () => {
 const {run,sandbox}=setup();
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../endless-sectors.js'),'utf8'),sandbox);
 run(`GameModeRuntime.leaveStory();game.wave=10;game.waveKills=game.waveTargetKills;
   window.EndlessOperations={bonus(){return 0},record(wave){return wave===10?{parts:8}:undefined}};
   globalThis.sectorMoments=[];globalThis.showBattleMoment=(kind,data)=>sectorMoments.push({kind,data});
   completeWave();
   killEnemy(enemies.find(enemy=>enemy.type==='boss'));`);
 assert.equal(run('game.wave'),11);
 assert.equal(run("sectorMoments.filter(moment=>moment.data.sector).length"),1);
 assert.equal(run("sectorMoments.at(-1).data.nextSector.name"),'Kırık Röle');
 assert.equal(run("sectorMoments.at(-1).data.quietSector"),true);
 assert.equal(run("sectorMoments.at(-1).data.sectorReward.parts"),8);
 run('completeWave()');
 assert.equal(run("sectorMoments.filter(moment=>moment.data.sector).length"),1);
 assert.equal(run('game.wave'),12);
});
test('a legacy farm toggle on a live boss wave still clears exactly once', () => {
 const {run,sandbox}=setup();
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../endless-sectors.js'),'utf8'),sandbox);
 run(`GameModeRuntime.leaveStory();game.wave=10;game.holdWave=true;
   window.EndlessOperations={bonus(){return 0},record(wave,won){return wave===10&&won?{parts:8}:undefined}};
   globalThis.sectorMoments=[];globalThis.showBattleMoment=(kind,data)=>sectorMoments.push({kind,data});
   completeWave();`);
 assert.equal(run('game.holdWave'),false);
 assert.equal(run('game.wave'),10);
 assert.equal(run('game.waveKills'),0);
 run('killEnemy(enemies.find(enemy=>enemy.type==="boss"));');
 assert.equal(run('game.wave'),11);
 assert.equal(run("sectorMoments.filter(moment=>moment.data.sector).length"),1);
});
test('a loaded sector finale spawns its boss once and cannot advance until the boss dies', () => {
 const {run,sandbox}=setup();
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../endless-sectors.js'),'utf8'),sandbox);
 run('GameModeRuntime.leaveStory();game.wave=10;game.waveKills=game.waveTargetKills;completeWave()');
 assert.equal(run('game.wave'),10);
 assert.equal(run('enemies.filter(e=>e.type==="boss").length'),1);
 assert.equal(run('enemies.find(e=>e.type==="boss").subType'),'tank_boss');
 run('completeWave()');
 assert.equal(run('enemies.filter(e=>e.type==="boss").length'),1);
 run('killEnemy(enemies.find(e=>e.type==="boss"))');
 assert.equal(run('game.wave'),11);
});

test('boss pressure starts after sector 20 and scales the real finale boss', () => {
 const {run,sandbox}=setup();
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../endless-sectors.js'),'utf8'),sandbox);
 run('GameModeRuntime.leaveStory();game.wave=210;');
 assert.equal(run('EndlessSectors.bossPressure(200)'), null);
 assert.equal(run('EndlessSectors.bossPressure(209)'), null);
 assert.ok(run('EndlessSectors.bossPressure(210).hp > EndlessSectors.bossPressure(205).hp'));
 assert.ok(run('EndlessSectors.bossPressure(300).hp > EndlessSectors.bossPressure(210).hp'));
 assert.equal(run('EndlessSectors.bossPressure(2000).hp'), 3.3);
 const plain=run('const sectors=window.EndlessSectors;window.EndlessSectors={describe:sectors.describe};spawnEnemy(true);enemies.pop().hp');
 const harder=run('window.EndlessSectors=sectors;spawnEnemy(true);enemies.pop().hp');
 assert.ok(Math.abs(harder/plain-1.65)<1e-10);
});
test('first late boss loss falls back two waves, funds upgrades through combat and respawns the same boss', () => {
 const {run,sandbox}=setup();
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../endless-sectors.js'),'utf8'),sandbox);
 run('GameModeRuntime.leaveStory();game.wave=210;game.highestWave=210;isPaused=false;ensureSectorBoss();');
 const boss=run('enemies.find(enemy=>enemy.type==="boss").subType');
 const gold=run('game.gold');
 const crystals=run('game.crystals');
 run('tower.hp=1;tower.shield=0;damageTower(100,null)');
 assert.equal(run('isDefeated'),true);
 run('recoverFromDefeat()');
 assert.equal(run('game.wave'),208);
 assert.equal(run('game.highestWave'),210);
 assert.equal(run('isBossPreparationWave()'),true);
 assert.equal(run('game.gold'),gold);
 assert.equal(run('game.crystals'),crystals);
 run('spawnEnemy(false);killEnemy(enemies[0])');
 assert.ok(run('game.gold')>gold);
 run('retrySectorBoss()');
 assert.equal(run('game.wave'),208);
 run('game.waveKills=game.waveTargetKills;completeWave()');
 assert.equal(run('game.wave'),209);
 run('game.waveKills=game.waveTargetKills;completeWave()');
 assert.equal(run('game.wave'),210);
 assert.equal(run('enemies.find(enemy=>enemy.type==="boss").subType'),boss);
});

test('a loss on wave six goes back to five without taking upgrades or replaying the won first boss', () => {
 const {run,sandbox}=setup();
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../endless-sectors.js'),'utf8'),sandbox);
 run('GameModeRuntime.leaveStory();game.wave=6;game.highestWave=6;game.upgrades.damage=12;game.stats.prestiges=0;isPaused=false;');
 run('triggerTowerDefeat();triggerTowerDefeat();recoverFromDefeat()');
 assert.equal(run('game.wave'),5);
 assert.equal(run('game.highestWave'),6);
 assert.equal(run('game.upgrades.damage'),12);
 run('ensureSectorBoss()');
 assert.equal(run('enemies.some(e=>e.type==="boss")'),false);
});
test('early boss preparation keeps progress and waits until the player chooses the same rematch', () => {
 const {run,sandbox}=setup();
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../endless-sectors.js'),'utf8'),sandbox);
 run('GameModeRuntime.leaveStory();game.wave=5;game.highestWave=5;game.upgrades.damage=12;isPaused=false;ensureSectorBoss()');
 const boss=run('enemies.find(e=>e.type==="boss").subType');
 run('triggerTowerDefeat();triggerTowerDefeat();recoverFromDefeat()');
 assert.equal(run('game.wave'),3);
 assert.equal(run('game.upgrades.damage'),12);
 assert.equal(run('isBossPreparationWave()'),true);
 run('for(let i=0;i<5;i++)completeWave()');
 assert.equal(run('game.wave'),3);
 assert.equal(run('game.holdWave'),true);
 run('retrySectorBoss();game.waveKills=game.waveTargetKills;completeWave()');
 assert.equal(run('game.wave'),4);
 run('game.waveKills=game.waveTargetKills;completeWave()');
 assert.equal(run('game.wave'),5);
 assert.equal(run('enemies.find(e=>e.type==="boss").subType'),boss);
});


test('a lone Titan ends its wave immediately and clears old mobs and hostile shots', () => {
 const {run,sandbox}=setup();
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../endless-sectors.js'),'utf8'),sandbox);
 run("GameModeRuntime.leaveStory();game.wave=4;game.highestWave=4;spawnEnemy(false);projectiles.push({fromEnemy:true});completeWave()");
 assert.equal(run('game.wave'),5);
 assert.equal(run('enemies.length'),1);
 assert.equal(run('enemies[0].subType'),'tank_boss');
 assert.equal(run('projectiles.length'),0);
 assert.equal(run('game.waveKills'),0);
 run('completeWave()');
 assert.equal(run('game.wave'),5);
 run('projectiles.push({fromEnemy:true,duelBoulder:true});killEnemy(enemies[0])');
 assert.equal(run('game.wave'),6);
 assert.equal(run('projectiles.length'),0);
 assert.equal(run('game.stats.totalKills'),1);
});

test('losing during boss preparation keeps the checkpoint and gives no defeat payout', () => {
 const {run,sandbox}=setup();
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../endless-sectors.js'),'utf8'),sandbox);
 run('GameModeRuntime.leaveStory();game.wave=20;game.highestWave=20;game.waveTargetKills=19;game.upgrades.damage=12;isPaused=false;ensureSectorBoss();');
 run('tower.hp=1;tower.shield=0;damageTower(100,null);recoverFromDefeat()');
 assert.equal(run('game.wave'),18);
 const quotaAfterRetreat=run('game.waveTargetKills');
 const before=run('JSON.stringify([game.gold,game.crystals,game.upgrades.damage,game.highestWave])');
 run('triggerTowerDefeat();triggerTowerDefeat();recoverFromDefeat()');
 assert.equal(run('game.wave'),18,'losing practice cannot push the player another wave back');
 assert.equal(run('isBossPreparationWave()'),true);
 assert.equal(run('game.waveKills'),0);
 assert.equal(quotaAfterRetreat,18,'preparation inherits the wave-18 quota, not wave 20');
 assert.equal(run('game.waveTargetKills'),18);
 assert.equal(run('JSON.stringify([game.gold,game.crystals,game.upgrades.damage,game.highestWave])'),before);
 run('retrySectorBoss();game.waveKills=game.waveTargetKills;completeWave()');
 assert.equal(run('game.wave'),19);
 run('game.waveKills=game.waveTargetKills;completeWave()');
 assert.equal(run('game.wave'),20);
 assert.equal(run('enemies.length'),1);
 assert.equal(run('enemies[0].type'),'boss');
 run('killEnemy(enemies[0])');
 assert.equal(run('game.wave'),21);
 assert.equal(run('game.bossRetryWave'),0);
});

test('the first regular wave keeps the same quota through a recovery', () => {
 const {run}=setup();
 run('GameModeRuntime.leaveStory();game.wave=2;game.waveTargetKills=14;isPaused=false;');
 run('triggerTowerDefeat();triggerTowerDefeat();recoverFromDefeat()');
 assert.equal(run('game.wave'),1);
 assert.equal(run('game.waveTargetKills'),15);
});

test('boss farming pays 55% of regular gold and does not change ordinary farm', () => {
 const {run,sandbox}=setup();
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../endless-sectors.js'),'utf8'),sandbox);
 run('GameModeRuntime.leaveStory();document.body.dataset.gameMode="endless";game.wave=3;game.highestWave=5;game.bossRetryWave=5;game.holdWave=false;');
 const normal=run('getGoldMultiplier()');
 run('game.holdWave=true');
 assert.ok(Math.abs(run('getGoldMultiplier()')/normal-.55)<1e-9);
 run('game.bossRetryWave=0;game.highestWave=3');
 assert.ok(Math.abs(run('getGoldMultiplier()')/normal-.35)<1e-9);
});

test('regular frost cannot refresh its own slow and leaves an active fire window', () => {
 const {run}=setup();
 run('GameModeRuntime.leaveStory();document.body.dataset.gameMode="endless";game.wave=6;isPaused=false;spawnTimer=999;enemies=[];projectiles=[];gameSpeed=1;');
 assert.equal(run('applyFrostToTower(0,3.2,true);tower.frostSlowTimer'),1.6);
 run('for(let i=0;i<18;i++){updateGame(.1);applyFrostToTower(0,3.2,true);}');
 assert.equal(run('tower.frostSlowTimer'),0);
 assert.ok(run('tower.normalFrostCooldown')>0);
 run('for(let i=0;i<11;i++)updateGame(.1);applyFrostToTower(0,3.2,true)');
 assert.equal(run('tower.frostSlowTimer'),1.6);
 run('applyFrostToTower(1.1,4,false)');
 assert.equal(run('tower.frostSlowTimer'),4,'boss frost retains its own timing and can apply independently');
});

test('normal frost does not carry into the next solo boss', () => {
 const {run,sandbox}=setup();
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../endless-sectors.js'),'utf8'),sandbox);
 run('GameModeRuntime.leaveStory();document.body.dataset.gameMode="endless";game.wave=4;game.highestWave=4;applyFrostToTower(1,3.2,true);completeWave();');
 assert.equal(run('game.wave'),5);
 assert.equal(run('enemies.length'),1);
 assert.equal(run('tower.freezeTimer'),0);
 assert.equal(run('tower.frostSlowTimer'),0);
 assert.equal(run('tower.normalFrostCooldown'),0);
});
