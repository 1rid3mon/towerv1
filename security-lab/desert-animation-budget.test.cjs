const assert=require('node:assert/strict'), test=require('node:test'), fs=require('node:fs'), vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../render.js'),'utf8');
const start=src.indexOf('function paintSandDrift('),end=src.indexOf('function renderGame()',start);
assert.ok(start>=0&&end>start);
const s={};vm.createContext(s);vm.runInContext(src.slice(start,end),s);
function fixture() {
 const calls={begin:0,stroke:0,paths:0}, grains=Array.from({length:45},(_,i)=>({x:i,y:i*3,len:8,spd:2}));
 const c={beginPath(){calls.begin++;},stroke(){calls.stroke++;},moveTo(){calls.paths++;},lineTo(){}};
 return {calls,grains,c};
}
test('desert weather batches 45 strands into one stroke while leaving motion intact',()=>{
 const {calls,grains,c}=fixture();
 s.paintSandDrift(c,grains,568,320);
 assert.deepEqual(calls,{begin:1,stroke:1,paths:45});
 assert.equal(grains[20].x,22);
});
test('crowd decoration thins without pausing particle state; reduced motion keeps it still',()=>{
 const {calls,grains,c}=fixture();
 s.paintSandDrift(c,grains,568,320,{crowded:true});
 assert.deepEqual(calls,{begin:1,stroke:1,paths:23});
 assert.equal(grains[21].x,23);
 const frozen=grains.map(g=>g.x);
 s.paintSandDrift(c,grains,568,320,{reduced:true});
 assert.deepEqual(grains.map(g=>g.x),frozen);
 assert.deepEqual(calls,{begin:2,stroke:2,paths:46});
});
