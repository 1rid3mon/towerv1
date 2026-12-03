// Disposable Chromium game-integration checks. No saves or credentials from players.
'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/';
 let browser;
 try {
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
  for(const [width,height] of [[568,320],[390,780],[1180,820]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR'});
   try {
    await context.route('**/*',route=>{
     const req=route.request().url();
     if(req.startsWith(url))return route.continue();
     if(req.startsWith('https://cdn.tailwindcss.com/')&&process.env.DECK_TAILWIND_PATH)
      return route.fulfill({contentType:'text/javascript',path:process.env.DECK_TAILWIND_PATH});
     return route.abort();
    });
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    const result=await page.evaluate(()=>{
     const fixture=wave=>{
      game.wave=wave;game.highestWave=wave;game.holdWave=false;game.bossRetryWave=0;
      gameSpeed=1;isPaused=false;isDefeated=false;_syncShadow();
      tower.hp=tower.maxHp;tower.fireCooldown=9999;tower.frostSlowTimer=0;
      enemies=[];projectiles=[];floatingTexts=[];rings=[];
      resetSectorBoss();ensureSectorBoss();
      const boss=enemies[0];
      boss.x=tower.x+Math.min(100,boss.stopDistOverride??100,effectiveCombatRange()-15);
      boss.y=tower.y;boss.attackCooldown=0;
      return boss;
     };
     const cadence=(wave)=>{
      const b=fixture(wave), shots=[], windups=[];
      for(let i=0;i<400;i++){
       const before=b.v12Combat.artilleryWindup||0;
       updateGame(.02);
       if(!before && b.v12Combat.artilleryWindup>0)windups.push({t:i*.02,len:b.v12Combat.artilleryWindup,ring:rings.some(r=>r.color==='#ffd388')});
       const live=projectiles.filter(p=>p.fromEnemy);
       if(live.length)shots.push({t:i*.02,total:live.reduce((sum,p)=>sum+p.damage,0),count:live.length});
       projectiles=[];
      }
      return {subtype:b.subType,shots,windups,interval:b.attackInterval,solo:enemies.length===1};
     };
     const mid=cadence(15), finale=cadence(20), leviathan=cadence(45);
     const vector=fixture(25);
     vector.x=tower.x+100;
     const start=vector.x, hp=tower.hp;
     vector.dashCooldown=.01;
     updateGame(.02);
     const warning={x:vector.x,timer:vector.duelDashWindup||0,ring:rings.some(r=>r.color==='#ffb7a1')};
     for(let i=0;i<28;i++)updateGame(.02);
     const justBefore=vector.x;
     updateGame(.04);
     const dash={moved:start-vector.x,attackDelay:vector.attackCooldown,untouched:hp===tower.hp};
     const pack=(wave,roll)=>{
      game.wave=wave;game.highestWave=wave;enemies=[];
      const random=Math.random;
      try {
       for(let i=0;i<3;i++){
        let rollIndex=0;Math.random=()=>++rollIndex===2 ? roll:.93;
        spawnEnemy(false);
       }
      } finally {Math.random=random;}
      return enemies.map(e=>e.type);
     };
     const packs=[pack(8,.06),pack(13,.06),pack(23,.49),pack(43,.66)];
     const retreat=fixture(25);retreat.x=tower.x+100;retreat.dashCooldown=.01;
     updateGame(.02);
     const beforeRetreat=rings.some(r=>r.duelTell);
     triggerTowerDefeat();
     const retired=beforeRetreat&&retreat.duelDashWindup===0&&!rings.some(r=>r.duelTell);
     recoverFromDefeat();
     const retreatWave=game.wave;
     isPaused=true;
     return {mid,finale,leviathan,start,warning,justBefore,dash,packs,retired,retreatWave};
    });
    const {mid,finale,leviathan,start,warning,justBefore,dash}=result;
    assert.equal(mid.subtype,'ranged_boss');assert.equal(finale.subtype,'ranged_boss');assert.equal(leviathan.subtype,'leviathan');
    assert.ok(mid.solo&&finale.solo&&leviathan.solo,'checkpoints remain single-target');
    assert.ok(mid.windups[0].ring&&finale.windups[0].ring,'one local warning ring per charged shot');
    assert.equal(mid.shots.filter(shot=>shot.t<mid.windups[0].t).length,2);
    assert.equal(finale.shots.filter(shot=>shot.t<finale.windups[0].t).length,1);
    for(const cycle of [mid,finale]){
     const before=cycle.shots.filter(s=>s.t<cycle.windups[0].t).length;
     const charged=cycle.shots[before], after=cycle.shots[before+1];
     assert.ok(charged.t-cycle.windups[0].t>=cycle.windups[0].len-.025);
     assert.ok(after.t-charged.t>cycle.interval+.35,'charged volley leaves extra recovery');
     assert.equal(charged.count,cycle.shots[0].count);
     assert.equal(charged.total,cycle.shots[0].total);
    }
    assert.equal(leviathan.windups.length,0);assert.ok(leviathan.shots.length>=4);
    assert.deepEqual(warning,{x:start,timer:.58,ring:true});
    assert.equal(justBefore,start);
    assert.ok(dash.moved>30&&dash.moved<=65);
    assert.ok(dash.untouched&&dash.attackDelay>=.57,'the Vector must not hit on the dash frame');
    assert.deepEqual(result.packs,[
     ['tank','tank','tank'],['tank','tank','green'],
     ['teleporter','teleporter','runner'],['ranged','ranged','green']
    ],'early waves unchanged; midgame packs mix roles instead of forcing triples');
    assert.ok(result.retired,'losing removes a live attack tell');
    assert.equal(result.retreatWave,23,'the two-wave loss stays intact');
    assert.deepEqual(errors,[]);
    console.log('PASS',width,height,'two artillery rhythms, unchanged volley damage, Vector warning, Leviathan separate, mixed midgame packs');
   } finally {await context.close();}
  }
 } finally {if(browser)await browser.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
