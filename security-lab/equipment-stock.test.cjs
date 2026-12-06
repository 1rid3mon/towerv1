'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const S=require('../data/equipment-stock.js');
const cap=1000;
const go=(stock,rarity,level)=>S.fuseOnce(stock,rarity,level,S.inspect(stock,rarity,level,cap),cap);
test('legacy earned level followed by lower-level extras with no automatic fuse',()=>{
 const input={level:4,copies:13,seen:true};
 assert.deepEqual(S.fromLegacy(input,cap),{1:13,4:1});
 assert.deepEqual(S.mirror(S.fromLegacy(input,cap),cap),{level:4,copies:13});
 assert.deepEqual(S.fromLegacy({level:1,copies:999},cap),{1:1000});
 assert.deepEqual(input,{level:4,copies:13,seen:true});
});
test('untouched crate receive is a basic copy, not an automatic fuse or level change',()=>{
 const old={1:9,3:1};
 const next=S.receive(old,10,cap);
 assert.deepEqual(next,{1:19,3:1});
 assert.deepEqual(old,{1:9,3:1});
 assert.equal(S.receive({1:999},2,cap),null);
 assert.equal(S.receive(old,1.2,cap),null);
});
test('Common nine is insufficient; ten is exactly one next level',()=>{
 assert.equal(go({1:9},0,1),null);
 assert.deepEqual(go({1:10},0,1),{stock:{2:1},spent:10,level:1,newLevel:2});
});
test('Legendary one is insufficient; two is exactly one next level',()=>{
 assert.equal(go({1:1},7,1),null);
 assert.deepEqual(go({1:2},7,1),{stock:{2:1},spent:2,level:1,newLevel:2});
});
test('excess stays at the same level, and a single press cannot chain',()=>{
 assert.deepEqual(go({1:13},0,1).stock,{1:3,2:1});
 assert.deepEqual(go({1:22,2:9},0,1).stock,{1:12,2:10});
});
test('different levels cannot be added to reach a threshold',()=>{
 assert.equal(go({1:6,2:4},0,1),null);
 assert.equal(go({1:6,2:4},0,2),null);
 assert.deepEqual(go({1:7,2:10},0,2).stock,{1:7,3:1});
});
test('a repeated or stale quote cannot consume another ten even if enough remain',()=>{
 const st={1:24,2:1}, q=S.inspect(st,0,1,cap);
 const first=S.fuseOnce(st,0,1,q,cap);
 assert.deepEqual(first.stock,{1:14,2:2});
 assert.equal(S.fuseOnce(first.stock,0,1,q,cap),null);
 assert.equal(S.fuseOnce(st,0,1,{...q,nextCount:0},cap),null);
 assert.equal(S.fuseOnce(st,0,1,null,cap),null);
});
test('maximum level and full next-level bucket are never consumed',()=>{
 assert.equal(go({20:10},0,20),null);
 assert.equal(go({19:10,20:1000},0,19),null);
 assert.deepEqual(go({19:10,20:999},0,19).stock,{20:1000});
});
test('setup validates non-integer levels, negative stock and unknown tiers',()=>{
 assert.deepEqual(S.clean({0:10,1:3,2:-1,3:1.2,7:5,100:12},cap),{1:3,7:5});
 assert.equal(go({1:10},9,1),null);
 assert.equal(go({1:10},0,1.2),null);
 assert.equal(go({1:10},0,'1'),null);
 assert.throws(()=>S.clean({1:10},0),RangeError);
 assert.deepEqual(S.REQUIREMENTS,[10,8,6,4,4,2,2,2]);
});
test('serialized stock roundtrips without recreating the legacy base or losing surplus',()=>{
 const newState=go({1:13,3:1},0,1).stock;
 assert.deepEqual(S.clean(JSON.parse(JSON.stringify(newState)),cap),{1:3,2:1,3:1});
 assert.deepEqual(S.mirror(newState,cap),{level:3,copies:4});
});
