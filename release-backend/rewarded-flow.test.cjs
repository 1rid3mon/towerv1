'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createRewardedFlow } = require('./rewarded-flow.cjs');

function fixture() {
  let shown = 'completed';
  let online = true;
  let load = true;
  let lookup = {attemptId:'try1',state:'pending'};
  let activation = {ok:true,attemptId:'try1'};
  let persisted = null;
  const calls = [];
  const server = {
    issue: async () => { calls.push('issue'); return {attemptId:'try1',ticket:'opaque1'}; },
    lookup: async id => { calls.push(['lookup',id]); if (lookup instanceof Error) throw lookup; return lookup; },
    activate: async args => { calls.push(['activate',args]); if (activation instanceof Error) throw activation; return activation; }
  };
  const provider = {load:async () => {
    calls.push('load');
    if (!load) return null;
    return {show:async args => { calls.push(['show',args]); if (shown instanceof Error) throw shown; return shown; }};
  }};
  const storage = {get:()=>persisted, set:value=>{persisted=value;}, clear:()=>{persisted=null;}};
  const create = () => createRewardedFlow({ server, provider, storage, isOnline:()=>online });
  return { create, calls, getPersisted:()=>persisted,
    online:x=>{online=x;}, load:x=>{load=x;}, show:x=>{shown=x;}, lookup:x=>{lookup=x;}, activation:x=>{activation=x;} };
}
test('load unavailable does not create an attempt, show, or invent a gift', async () => {
  const f=fixture(), flow=f.create();
  f.load(false);
  assert.equal((await flow.start()).status,'load-unavailable');
  assert.equal((await flow.activate('battle1')).canActivate,false);
  assert.deepEqual(f.calls,['load']);
  assert.equal(f.getPersisted(),null);
});
test('even completed provider and unsigned gift-shaped results never permit activation', async () => {
  const f=fixture(), flow=f.create();
  f.show({state:'verified',grantId:'fake',multiplier:200});
  assert.equal((await flow.start()).status,'pending');
  assert.equal((await flow.refresh()).canActivate,false);
  f.lookup({attemptId:'different-account-attempt',state:'verified',grantId:'bogus'});
  assert.equal((await flow.refresh()).canActivate,false);
  f.lookup({attemptId:'try1',state:'verified',grantId:'with spaces'});
  assert.equal((await flow.refresh()).canActivate,false);
  assert.equal((await flow.activate('battle1')).status,'pending');
  assert.equal(f.calls.filter(x=>Array.isArray(x)&&x[0]==='activate').length,0);
});
test('dismissal offers no reward; eventual signed-verification status can reconcile once', async () => {
  const f=fixture(), flow=f.create();
  f.show('dismissed');
  assert.equal((await flow.start()).status,'dismissed');
  assert.equal((await flow.refresh()).canActivate,false);
  f.lookup({attemptId:'try1',state:'verified',grantId:'realGrant'});
  assert.equal((await flow.refresh()).status,'verified');
  const args={attemptId:'try1',grantId:'realGrant',battleId:'battle1'};
  const outcomes = await Promise.all([flow.activate('battle1'),flow.activate('battle1')]);
  assert.equal(outcomes[0].status,'consumed');
  assert.equal(outcomes[0].canActivate,false);
  assert.deepEqual(f.calls.filter(x=>Array.isArray(x)&&x[0]==='activate'),[['activate',args]]);
  assert.equal(f.getPersisted(),null);
  assert.equal((await f.create().activate('battle1')).canActivate,false);
});
test('offline and reload preserve only opaque recovery hint, then reconcile before any claim', async () => {
  const f=fixture();
  f.online(false);
  assert.equal((await f.create().start()).status,'offline');
  assert.deepEqual(f.calls,[]);
  f.online(true);
  f.show(new Error('display interrupted'));
  await f.create().start();
  assert.equal(f.getPersisted(),'try1');
  f.online(false);
  const resumed=f.create();
  assert.equal((await resumed.refresh()).status,'offline');
  assert.equal((await resumed.start()).canStart,false);
  assert.equal((await resumed.activate('battle1')).canActivate,false);
  f.online(true);
  f.lookup({attemptId:'try1',state:'verified',grantId:'legit'});
  assert.equal((await resumed.refresh()).canActivate,true);
  assert.equal(f.getPersisted(),'try1','grant id/status never persisted');
  assert.equal(f.create().snapshot().canActivate,false,'fresh app must verify again');
  assert.equal(f.calls.filter(x=>Array.isArray(x)&&x[0]==='show').length,1);
});
test('double start is busy-guarded; known expired or unavailable attempt can be replaced', async () => {
  const f=fixture(), flow=f.create();
  await Promise.all([flow.start(),flow.start()]);
  assert.equal(f.calls.filter(x=>x==='issue').length,1);
  f.lookup({attemptId:'try1',state:'expired'});
  assert.deepEqual(await flow.refresh(),{status:'expired',busy:false,canStart:true,canActivate:false});
  assert.equal(f.getPersisted(),null);
});
test('uncertain activation response is reconciled before retry, not locally rewarded', async () => {
  const f=fixture(), flow=f.create();
  await flow.start();
  f.lookup({attemptId:'try1',state:'verified',grantId:'legit'});
  await flow.refresh();
  f.activation(new Error('response lost'));
  assert.equal((await flow.activate('battle1')).status,'pending');
  assert.equal((await flow.activate('battle1')).canActivate,false);
  f.lookup({attemptId:'try1',state:'consumed'});
  assert.equal((await flow.refresh()).status,'consumed');
  assert.equal(f.getPersisted(),null);
  assert.equal(f.calls.filter(x=>Array.isArray(x)&&x[0]==='activate').length,1);
});
test('paused or ranked server rejection has no local reward and does not eat verified entitlement', async () => {
  const f=fixture(), flow=f.create();
  await flow.start();
  f.lookup({attemptId:'try1',state:'verified',grantId:'legit'});
  await flow.refresh();
  f.activation({ok:false,attemptId:'try1',code:'battle-inactive'});
  assert.equal((await flow.activate('battle1')).status,'verified');
  assert.equal(f.getPersisted(),'try1');
  f.activation({ok:true,attemptId:'otherAttempt'});
  assert.equal((await flow.activate('battle1')).status,'verified');
});
