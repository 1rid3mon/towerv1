const test = require('node:test');
const assert = require('node:assert/strict');
const {describe,bossGoal,firstBossDuel} = require('../endless-sectors.js');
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

test('the first boss finishing phase only starts once the wave quota is met', () => {
    const first = {wave:5,highestWave:5,waveKills:15,waveTargetKills:15,stats:{prestiges:0},holdWave:false};
    assert.equal(firstBossDuel(first,true),true);
    assert.equal(firstBossDuel(first,false),false);
    assert.equal(firstBossDuel({...first,waveKills:14},true),false);
    assert.equal(firstBossDuel({...first,wave:10},true),false);
    assert.equal(firstBossDuel({...first,highestWave:6},true),false);
    assert.equal(firstBossDuel({...first,stats:{prestiges:1}},true),false);
    assert.equal(firstBossDuel({...first,holdWave:true},true),false);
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
