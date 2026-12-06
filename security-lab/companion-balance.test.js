const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Reuse the actual data + engine fixture; no independent reconstruction of the damage formula.
const source = fs.readFileSync(path.join(__dirname, 'story-runtime-behavior.test.js'), 'utf8');
const fixture = { require, __dirname, console, URL, URLSearchParams, fs, path, vm };
vm.runInNewContext(source.slice(source.indexOf('function runtime('), source.indexOf("test('")) +
    '\nthis.makeRuntime=runtime;', fixture);

function setup(star = 5) {
    const {run} = fixture.makeRuntime();
    run(`GameModeRuntime.leaveStory();
        document.body.dataset.gameMode = 'endless';
        game.wave = 210; game.highestWave = 210; game.upgrades.damage = 30;
        isPaused = false; isDefeated = false;
        for (const c of Object.values(game.companions)) c.unlocked = false;
        game.companions.plasmaSatellite.unlocked = true;
        game.companions.plasmaSatellite.level = ${star};
        tower.x = 200; tower.y = 200;
        getTowerRange();`);
    return run;
}
function shoot(run, kind, maxHp, stars) {
    return run(`(() => {
        game.companions.plasmaSatellite.cooldown = 0;
        const base = Math.max(1, Math.round(getTowerDamage() * COMPANION_DEFS.plasmaSatellite.damageMults[${stars - 1}] * getCompanionBoost()));
        const hp = ${maxHp};
        const target = {type:'${kind}', subType:'tank_boss', x:201, y:200, hp, maxHp:hp, radius:10, hitFlash:0};
        enemies = [target]; updateCompanions(1/60);
        return {earned: hp - target.hp, base};
    })()`);
}
test('plasma bonus keeps its full damage when the boss does not hit the cap', () => {
    const run = setup();
    const beam = shoot(run, 'boss', 1000, 5);
    assert.equal(beam.earned, beam.base + 22);
});

test('the first available recruitment sector cannot bypass the boss HP bonus bound', () => {
    const run = setup(1);
    const hp = 300000;
    run('game.wave = 40; game.highestWave = 41');
    const beam = shoot(run, 'boss', hp, 1);
    assert.equal(beam.earned, beam.base + Math.min(900, Math.floor(beam.base * .85)));
    const boundary = run(`[
        getPlasmaSatelliteBonus(4, {type:'boss',maxHp:100000}, 100, 34),
        getPlasmaSatelliteBonus(4, {type:'boss',maxHp:100000}, 100, 35)
    ].join(',')`);
    assert.equal(boundary, '2200,85');
});

test('5★ plasma keeps ordinary damage and bounds solo boss health scaling', () => {
    const run = setup();
    const hp = 10_000_000;
    const boss = shoot(run, 'boss', hp, 5);
    const normal = shoot(run, 'green', hp, 5);
    assert.equal(normal.earned, normal.base + 220000);
    assert.equal(boss.earned, boss.base + Math.floor(boss.base * .85));
    assert.ok(boss.earned > boss.base, 'plasma retains a meaningful high-health bonus');
    assert.ok(boss.earned < normal.earned / 20, 'large boss HP cannot eclipse tower upgrades');
    run('game.upgrades.damage += 10');
    assert.ok(shoot(run, 'boss', hp, 5).earned > boss.earned, 'tower investment still matters');
});

test('1★ boss bonus is bounded too; 5★ chain capacity and Story path stay intact', () => {
    const run = setup(1);
    const hp = 10_000_000;
    const early = shoot(run, 'boss', hp, 1);
    assert.equal(early.earned, early.base + Math.floor(early.base * .85));
    assert.ok(run(`(() => {
        game.companions.plasmaSatellite.level = 5;
        game.companions.plasmaSatellite.cooldown = 0;
        enemies = Array.from({length:6}, (_, i) => ({type:'green',x:201+i,y:200,maxHp:100000,hp:100000}));
        updateCompanions(1/60);
        return enemies.filter(e=>e.hp<100000).length;
    })()`) === 5);
    const storyBonus = run(`document.body.dataset.gameMode='story';
        getPlasmaSatelliteBonus(4, {type:'boss',maxHp:${hp}}, 100)`);
    assert.equal(storyBonus, 220000, 'Story retains prior mechanics');
});

test('five deployed roles produce distinct combat effects and preserve stronger control', () => {
    const run = setup(1);
    const out = run(`(() => {
        const target = (x=201) => ({type:'green',x,y:200,hp:10000,maxHp:10000,radius:10,slowFactor:1,slowTimer:0});
        const use = key => {
            for (const [id, state] of Object.entries(game.companions)) Object.assign(state,{unlocked:id===key,level:1,angle:0,cooldown:0});
            projectiles=[];floatingTexts=[];lightningBeams=[];
            return game.companions[key];
        };
        use('laserDrone');
        const laserTarget=target();
        enemies=[laserTarget];updateCompanions(1/60);
        const laser=[laserTarget.hp<10000,lightningBeams.length];

        const frost=use('frostOrb'), far=target(700), slowed=target(), emp=target(202);
        enemies=[far];updateCompanions(1/60);
        const frostReady=frost.cooldown<=0;
        Object.assign(emp,{slowFactor:0,slowTimer:1.1});
        enemies=[slowed,emp];updateCompanions(1/60);
        const frostEffect=[frostReady,slowed.slowFactor,slowed.hp<10000,emp.slowFactor,emp.slowTimer,frost.cooldown>0];

        use('missileBot');enemies=[target()];updateCompanions(1/60);
        const missile=[projectiles.length,projectiles[0].splashRadius,projectiles[0].damage>0];

        const repair=use('repairDrone');enemies=[];
        Object.assign(tower,{hp:100,maxHp:100,shield:50,maxShield:50});updateCompanions(1/60);
        const repairReady=repair.cooldown<=0;
        Object.assign(tower,{hp:99,shield:47});updateCompanions(1/60);
        const repairEffect=[repairReady,tower.hp,tower.shield,floatingTexts[0]?.text];

        const plasma=use('plasmaSatellite');plasma.level=3;
        enemies=[target(),target(203),target(204),target(205),target(700)];updateCompanions(1/60);
        const plasmaEffect=[enemies.filter(e=>e.hp<10000).length,lightningBeams.length,enemies[4].hp];
        return JSON.stringify({laser,frostEffect,missile,repairEffect,plasmaEffect});
    })()`);
    assert.deepEqual(JSON.parse(out),{laser:[true,1],frostEffect:[true,.8,true,0,1.1,true],
        missile:[1,48,true],repairEffect:[true,100,48,'+1 HP'],plasmaEffect:[3,3,10000]});
});

test('early, middle and very late wave profiles maintain gear and relic incentives without runaway passive scaling', () => {
    const run = setup(1);
    const relics = require('../data/relics.js');
    const relicId = 'yorunge-pusulasi';
    const bonus = relics.bonus({permanentRelics:{version:1,active:relicId,owned:{[relicId]:5}}},'companion');
    assert.equal(bonus,.115);
    const rows=JSON.parse(run(`(() => {
        const state=game.companions.plasmaSatellite;
        state.level=5;
        const hit=()=>{
            state.cooldown=0;state.angle=0;
            const target={type:'boss',subType:'tank_boss',x:201,y:200,hp:100000000,maxHp:100000000,radius:10};
            enemies=[target];updateCompanions(1/60);
            return target.maxHp-target.hp;
        };
        return JSON.stringify([40,150,1000].map(wave=>{
            game.wave=wave;game.prestigeUpgrades.companionBoost=0;game.equippedItems=[];
            window.MetaRuntime={relicBonus:()=>0};
            const base=hit(),waveBoost=getCompanionBoost(),towerBase=getTowerDamage();
            game.equippedItems=['legendary_persona_masks'];
            const geared=hit(),towerGeared=getTowerDamage();
            window.MetaRuntime={relicBonus:effect=>effect==='companion'?${bonus}:0};
            return {waveBoost,base,geared,gearedRelic:hit(),towerBase,towerGeared};
        }));
    })()`));
    assert.deepEqual(rows.slice(0,2).map(r=>r.waveBoost),[1.1,1.6]);
    assert.ok(Math.abs(rows[2].waveBoost-(2+3/7))<1e-9);
    for (const row of rows) {
        assert.equal(row.towerGeared,row.towerBase*2);
        assert.ok(row.geared/row.base > 1.98 && row.geared/row.base < 2.02);
        assert.ok(row.gearedRelic/row.geared > 1.11 && row.gearedRelic/row.geared < 1.12);
    }
    assert.ok(rows[2].base<rows[0].base*2.3,'wave progression alone cannot dwarf weapon investments');
    assert.equal(run("game.wave=100000; getCompanionBoost() < 2.5"),true);
    assert.equal(run("document.body.dataset.gameMode='story'; getCompanionBoost()"),1);
});
