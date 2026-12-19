'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {create}=require('../android-qa/relay-device-metrics.cjs');
test('device-side cadence window finishes after 20 active seconds',()=>{
 const d=create();let r=null;
 for(let i=0;i<=1250;i++)r=d.frame(i*16,true);
 a.equal(r.elapsed,20000);a.equal(r.fps,62.5);a.equal(r.p95,16);a.equal(r.over100,0);
});
test('background and pause resume do not become fake lag',()=>{
 const d=create();
 d.frame(0,true);d.frame(20,true);d.frame(41,false);
 d.frame(40000,true);d.frame(40020,true);
 a.deepEqual(d.report(),{fps:50,p95:20,over100:0,count:2,elapsed:40});
});
test('a long active frame is kept rather than dropped',()=>{
 const d=create();
 d.frame(0,true);d.frame(10,true);d.frame(510,true);
 a.equal(d.report().p95,500);a.equal(d.report().over100,1);
});
