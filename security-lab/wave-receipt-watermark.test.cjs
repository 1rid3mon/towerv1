'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../meta-model.js'),C=require('../data/meta-config.js');
const now=Date.UTC(2026,11,3,12);
const plus=(m,id)=>M.transaction(m,id,'wave',draft=>{
 draft.currencies.kristal++;draft.progress.waves++;return {ok:true};
},now);

test('a full legacy archive no longer locks the station, preserves balances and rejects old wave or claim receipts',()=>{
 const old=M.sanitizeMeta(null,now);delete old.waveReceiptThrough;
 old.currencies.kristal=6543;
 old.receipts['daily:8888']=true;
 old.receipts['return:300:2:item']=true;
 for(let i=1;i<=C.limits.receipts-2;i++)old.receipts['wave:'+i*2]=true;
 const fresh=M.sanitizeMeta(JSON.parse(JSON.stringify(old)),now);
 assert.equal(fresh.waveReceiptThrough,39996);
 assert.deepEqual(Object.keys(fresh.receipts).sort(),['daily:8888','return:300:2:item']);
 assert.equal(fresh.currencies.kristal,6543);
 const earned=plus(old,'wave:40001');
 assert.equal(earned.ok,true,earned.message);
 assert.equal(earned.state.currencies.kristal,6544);
 assert.equal(earned.state.progress.waves,1);
 const saved=JSON.parse(JSON.stringify(earned.state));
 for(const id of ['wave:2','wave:39996','wave:40000','wave:40001','daily:8888','return:300:2:item'])
  assert.equal(plus(saved,id).ok,false,id+' must not replay');
 assert.equal(plus(saved,'wave:40004').state.currencies.kristal,6545);
});

test('new wave history remains compact through ledger rollover and rejects mutation',()=>{
 let m=M.sanitizeMeta(null,now);
 for(let i=1;i<=C.limits.ledger+5;i++){
  const r=plus(m,'wave:'+i);assert.equal(r.ok,true);m=r.state;
 }
 const loaded=M.sanitizeMeta(JSON.parse(JSON.stringify(m)),now);
 assert.equal(loaded.waveReceiptThrough,205);
 assert.equal(loaded.ledger.length,C.limits.ledger);
 assert.deepEqual(loaded.receipts,{});
 assert.equal(plus(loaded,'wave:1').ok,false);
 const rewrite=M.transaction(loaded,'notice:9000','notice',d=>{d.waveReceiptThrough=0;return {ok:true};},now);
 assert.equal(rewrite.ok,false);
});
