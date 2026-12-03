const test = require('node:test');
const assert = require('node:assert/strict');
const {describe,bossGoal,bossDuel} = require('../endless-sectors.js');
test('legacy waves map to sector boundaries and retain increasing sector numbers', () => {
    assert.deepEqual([1,5,10,11,50,51].map(w => [describe(w).sector,describe(w).stage]), [[1,1],[1,5],[1,10],[2,1],[5,10],[6,1]]);
    assert.equal(describe(10).bossWave,true);
    assert.equal(describe(11).remaining,4);
    assert.equal(describe(51).name,describe(1).name);
});
test('sector boss identity survives reload and does not depend on randomness', () => {
    assert.equal(describe(5).boss, describe(10).boss);
    assert.equal(describe(5).boss,'tank_boss');
    assert.equal(describe(20).boss,'ranged_boss');
});

test('each sector has a distinct edge silhouette within portrait, landscape and tablet boards', () => {
    require('../endless-sector-scenery.js');
    for (const [width,height] of [[390,700],[844,320],[1032,780]]) {
        const variants = new Set();
        for (const wave of [1,11,21,31,41]) {
            const points = [];
            let transform = [1,1,0,0];
            const stack=[];
            const mark = (x,y) => points.push([x*transform[0]+transform[2],y*transform[1]+transform[3]]);
            const ctx = {
                save(){stack.push([...transform]);},restore(){transform=stack.pop();},
                translate(x,y){transform[2]+=x*transform[0];transform[3]+=y*transform[1];},
                scale(x,y){transform[0]*=x;transform[1]*=y;},
                beginPath(){},closePath(){},fill(){},stroke(){},moveTo:mark,lineTo:mark,
                fillRect(x,y,w,h){mark(x,y);mark(x+w,y+h);},
                arc(x,y,r){mark(x-r,y-r);mark(x+r,y+r);}
            };
            globalThis.EndlessSectorScenery.draw(ctx,width,height,wave);
            assert.ok(points.length);
            assert.equal(stack.length,0,'canvas transform stack restored');
            for (const [x,y] of points) {
                assert.ok(x>=0 && y>=0 && x<=width && y<=height);
                assert.notEqual(x,width/2);
            }
            variants.add(JSON.stringify(points));
        }
        assert.equal(variants.size,5);
    }
});

test('each live boss checkpoint is a solo duel except a beaten wave-five practice', () => {
    const game = {wave:5,highestWave:5,stats:{prestiges:0},holdWave:false};
    for(const wave of [5,10,15,25,205,210])assert.equal(bossDuel(game,wave),true);
    for(const wave of [1,4,6,209,211,NaN])assert.equal(bossDuel(game,wave),false);
    assert.equal(bossDuel({...game,highestWave:6}),false);
    assert.equal(bossDuel({...game,highestWave:6,stats:{prestiges:1}}),true);
    assert.equal(bossDuel({...game,holdWave:true}),true,'legacy farm flag does not turn a live boss into a mixed wave');
});


test('next boss distance distinguishes mid-sector, sector and defeated checkpoints', () => {
    const row=(n,done=false)=>{const g=bossGoal(n,done);return [g.wave,g.remaining,g.kind];};
    assert.deepEqual([1,4,5,6,9,10,11,459].map(n=>row(n)),[
        [5,4,'mid'],[5,1,'mid'],[5,0,'mid'],[10,4,'sector'],[10,1,'sector'],
        [10,0,'sector'],[15,4,'mid'],[460,1,'sector']
    ]);
    assert.deepEqual(row(5,true),[10,5,'sector']);
    assert.deepEqual(row(10,true),[15,5,'mid']);
    assert.deepEqual(row(9,true),[10,1,'sector']);
    assert.equal(bossGoal(10,true).bossName,describe(15).bossName);
    assert.equal(bossGoal(Infinity).wave,5);
});

test('first-sector swarms introduce freeze pressure gradually without changing later waves', () => {
    const {spawnPacing} = require('../endless-sectors.js');
    assert.deepEqual(spawnPacing(3, true), {cap:1.27,interval:.81,simultaneousFrost:1,totalFrost:2});
    assert.deepEqual(spawnPacing(6, true, 7), {cap:1.06,interval:1.06,simultaneousFrost:1,totalFrost:2});
    assert.deepEqual(spawnPacing(6, true, 8), {cap:1.32,interval:.83,simultaneousFrost:1,totalFrost:2});
    assert.deepEqual(spawnPacing(6, false, 8), spawnPacing(9, true));
    assert.deepEqual(spawnPacing(9, true), {cap:1.8,interval:.5});
    assert.deepEqual(spawnPacing(3, false), spawnPacing(9, true));
    assert.deepEqual(spawnPacing(15, true), spawnPacing(9, true));
    assert.deepEqual(spawnPacing(5, true), {cap:1,interval:1});
});
