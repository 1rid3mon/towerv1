const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const script = fs.readFileSync(require.resolve('../endless-operations.js'), 'utf8');
function setup(storage = new Map(), now = 86400000 * 100) {
    const sandbox = { Date: { now: () => now }, currentUser: {uid:'alpha'},
        document: {body:{dataset:{}}, readyState:'loading', addEventListener() {}},
        localStorage: {getItem:k=>storage.get(k), setItem:(k,v)=>storage.set(k,v)} };
    sandbox.window = sandbox;
    vm.runInNewContext(script, sandbox);
    return { sandbox, storage, ops:sandbox.EndlessOperations };
}
const key = 'towerEndlessOperationsV1:alpha';
test('sector rewards grant equipment once per sector and stay scoped to the owner', () => {
    const {sandbox,storage,ops}=setup();
    ops.record(10,true);ops.record(10,true);ops.record(20,true);
    const state=JSON.parse(storage.get(key));
    assert.deepEqual(state.owned,{'0':1,'1':1});
    assert.equal(state.career.sectors,2);
    sandbox.currentUser.uid='beta';ops.record(1);
    assert.equal(JSON.parse(storage.get('towerEndlessOperationsV1:beta')).cleared,0);
});
test('offline gains cap at twelve hours, and story cannot earn rewards or gain equipment bonuses', () => {
    const {storage,ops}=setup();
    ops.record(10,true);
    const state=JSON.parse(storage.get(key));state.equipped[0]=0;storage.set(key,JSON.stringify(state));
    const resumed=setup(storage,86400000*103);
    assert.equal(resumed.ops.bonus('damage'),.025);
    assert.equal(JSON.parse(storage.get(key)).offline,12);
    const saved=storage.get(key);
    resumed.sandbox.document.body.dataset.gameMode='story';
    assert.equal(resumed.ops.bonus('damage'),0);
    resumed.ops.record(20,true);
    assert.equal(storage.get(key),saved);
});

test('daily boss patterns rotate and finish only once', () => {
    const sandbox = {};
    vm.runInNewContext(fs.readFileSync(require.resolve('../endless-boss-rush.js'),'utf8'),sandbox);
    const rush = sandbox.EndlessBossRush;
    assert.notEqual(rush.challenge(0).item,rush.challenge(1).item);
    const start = {day:0,step:0,hp:2,result:''};
    const win = rush.challenge(0).pattern.reduce((fight,action)=>rush.turn(fight,action),start);
    assert.equal(win.result,'won');
    assert.equal(rush.turn(win,'strike'),win);
    const miss = rush.turn(start,'strike');
    assert.equal(rush.turn(miss,'guard').result,'lost');
});

test('the first sector milestone previews existing loot, then guides equipping only until that slot is filled', () => {
    const {sandbox,storage,ops}=setup();
    assert.equal(ops.firstSectorMilestone(5),null);
    assert.equal(ops.firstSectorMilestone(6).name,'Plazma Namlusu');
    assert.equal(ops.firstSectorMilestone(10).ready,false);
    assert.equal(ops.firstSectorMilestone(11),null);
    ops.record(10,true);
    assert.equal(ops.firstSectorMilestone(11).ready,true);
    assert.equal(ops.firstSectorMilestone(16),null);
    const saved=JSON.parse(storage.get(key));saved.equipped[0]=0;storage.set(key,JSON.stringify(saved));
    const loaded=setup(storage).ops;
    assert.equal(loaded.firstSectorMilestone(11),null);
    assert.equal(loaded.bonus('damage'),.025);
    sandbox.document.body.dataset.gameMode='story';
    assert.equal(ops.firstSectorMilestone(11),null);
});


test('a normal repeat on a boss-numbered wave cannot grant boss or sector credit', () => {
 const {ops}=setup();
 ops.record(5, false);ops.record(10, false);
 const before=ops.read();
 assert.equal(before.career.waves,2);
 assert.equal(before.career.bosses??0,0);
 assert.equal(before.cleared,0);
 assert.deepEqual(Object.keys(before.owned),[]);
 ops.record(10, true);ops.record(10, true);
 const after=ops.read();
 assert.equal(after.career.bosses,2,'the player really killed a boss each time');
 assert.equal(after.career.sectors,1,'the sector reward is still first-clear only');
});

test('daily and weekly task rows settle an existing XP reward once and keep their own periods', () => {
 const {storage,ops}=setup();
 assert.equal(ops.taskRows().find(t=>t.period==='weekly').status,'open');
 assert.equal(ops.claimTask('weekly','waves').ok,false);
 for(let i=1;i<=20;i++)ops.record(i);
 const row=ops.taskRows().find(t=>t.period==='weekly');
 assert.equal(row.count,20);
 assert.equal(row.status,'ready');
 assert.equal(ops.claimTask('weekly','waves').xp,120);
 assert.equal(ops.claimTask('weekly','waves').ok,false);
 assert.equal(ops.claimTask('daily','waves').xp,20);
 const resumed=setup(storage,86400000*101).ops;
 assert.equal(resumed.taskRows().find(t=>t.period==='daily'&&t.stat==='waves').count,0);
 assert.equal(resumed.taskRows().find(t=>t.period==='weekly').status,'claimed');
 assert.equal(resumed.claimTask('weekly','waves').ok,false);
});

test('a cached account does not overwrite a changed storage envelope', () => {
    const {storage,ops}=setup();
    ops.record(10,true);
    const incoming={...JSON.parse(storage.get(key)),parts:99};
    const exact=JSON.stringify(incoming);
    storage.set(key,exact);
    ops.record(20,true);
    assert.equal(storage.get(key),exact);
    assert.equal(ops.read().parts,99);
});
