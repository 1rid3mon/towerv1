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
