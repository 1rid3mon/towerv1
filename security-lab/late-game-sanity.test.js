const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'story-runtime-behavior.test.js'),'utf8');
const harness={require,__dirname,console,URL,URLSearchParams,fs,path,vm};
vm.runInNewContext(source.slice(source.indexOf('function runtime('),source.indexOf("test('"))+'\nthis.makeRuntime=runtime;',harness);
for(const wave of [30,40,100,205,210,500,2000]){
 test('Endless wave '+wave+' has one finite boss, one payout and a clean transition',()=>{
  const {run,sandbox}=harness.makeRuntime();
  for(const file of ['endless-sectors.js','enemy-diversity.js','combat-director-v12.js'])
   vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),sandbox);
  run(`GameModeRuntime.leaveStory(); document.body.dataset.gameMode='endless';
   game.wave=game.highestWave=${wave}; game.waveTargetKills=endlessWaveKillQuota(game.wave);
   game.holdWave=false; game.bossRetryWave=0; enemies=[]; projectiles=[];
   ensureSectorBoss(); ensureSectorBoss();`);
  assert.equal(run('enemies.length'),1);
  assert.equal(run('enemies[0].type'),'boss');
  assert.ok(run('Number.isFinite(enemies[0].maxHp)&&enemies[0].maxHp>0&&Number.isFinite(enemies[0].dmg)&&enemies[0].dmg>0'));
  const gold=run('game.gold'),kills=run('game.stats.bossKills');
  run('projectiles.push({fromEnemy:true});killEnemy(enemies[0]);');
  assert.equal(run('game.wave'),wave+1);
  assert.equal(run('game.highestWave'),wave+1);
  assert.equal(run('game.stats.bossKills'),kills+1);
  assert.ok(Number.isFinite(run('game.gold'))&&run('game.gold')>gold);
  assert.equal(run('projectiles.length'),0);
 });
}
