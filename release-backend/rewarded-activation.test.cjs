'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createRewardedActivation } = require('./rewarded-activation.cjs');
const { createRewardedAuthority } = require('./rewarded-authority.cjs');

function fixture() {
  let tables = { battles: new Map(), grants: new Map(), activations: new Map(), consumed: new Map(), tickets: new Map(), receipts: new Map() };
  let queue = Promise.resolve();
  let failWrite = false;
  const readIdentity = async token => ({ alpha: {uid:'pilotA'}, bravo: {uid:'pilotB'} })[token];
  const read = (table, id) => tables[table].get(id);
  const write = (table, id, value) => tables[table].set(id, value);
  const runTransaction = fn => {
    const operation = queue.then(async () => {
      const stage = structuredClone(tables);
      const insert = (table,id,value) => {
        if (stage[table].has(id)) throw Error('immutable row exists');
        stage[table].set(id,value);
      };
      const result = await fn({
        getBattle: id => stage.battles.get(id),
        getGrant: id => stage.grants.get(id),
        getActivation: id => stage.activations.get(id),
        getConsumption: id => stage.consumed.get(id),
        createConsumption: (id, value) => insert('consumed', id, value),
        setActivation: (id, value) => {
          if (failWrite) throw Error('transaction unavailable');
          stage.activations.set(id,value);
        },
        createTicket: (id,value) => insert('tickets',id,value),
        getTicket: id => stage.tickets.get(id),
        markUsed: (id,usedBy) => stage.tickets.set(id,{...stage.tickets.get(id),usedBy}),
        getReceipt: id => stage.receipts.get(id),
        createReceipt: (id,value) => insert('receipts',id,value),
        createGrant: (id,value) => insert('grants',id,value)
      });
      tables = stage;
      return result;
    });
    queue = operation.catch(() => {});
    return operation;
  };
  const api = createRewardedActivation({ readIdentity, runTransaction });
  const authority = createRewardedAuthority({
    adUnit:'fixture',rewardItem:'boost',rewardAmount:1, readIdentity,
    now:()=>68000, runTransaction, verifyCallback: async x => x?.fixtureVerified === true ? x : null
  });
  const deposit = async (id='grantA',credential='alpha') => {
    const issued = await authority.issue(credential);
    return authority.grant({ fixtureVerified:true,ticket:issued.ticket,transactionId:id,adUnit:'fixture',rewardItem:'boost',rewardAmount:1,occurredAt:68000 });
  };
  const battle = (extra={},id='runA') => write('battles',id,{uid:'pilotA',ranked:false,phase:'running',activeMs:700,...extra});
  battle();
  return { api, battle, read, write, deposit,
    perk:(battleId='runA',uid='pilotA') => runTransaction(tx => api.readBattlePerk(tx,battleId,uid)),
    failWrite: value => {failWrite = value;} };
}
test('verified callback grant only; missed or malformed grant is never a gift', async () => {
  const f=fixture();
  assert.equal((await f.api.claim('alpha','runA','missed')).code,'grant-unavailable');
  f.write('grants','missed',{uid:'pilotA',id:'tower_fire_rate',ranked:false,multiplier:99,activeBattleMs:30000});
  assert.equal((await f.api.claim('alpha','runA','missed')).code,'grant-unavailable');
  assert.equal(f.read('consumed','missed'),undefined);
  assert.equal((await f.deposit()).ok,true);
  assert.deepEqual(await f.api.claim('alpha','runA','grantA'),{ok:true,multiplier:2,remainingActiveMs:30000,duplicate:false});
});

test('account and ranked state are decided by trusted inputs; no write when denied', async () => {
  const f=fixture();
  await f.deposit();
  assert.equal((await f.api.claim(null,'runA','grantA')).code,'unauthenticated');
  assert.equal((await f.api.claim('bravo','runA','grantA')).code,'battle-unavailable');
  f.battle({uid:'pilotB'},'runB');
  assert.equal((await f.api.claim('bravo','runB','grantA')).code,'grant-unavailable');
  f.battle({ranked:true});
  assert.equal((await f.api.claim('alpha','runA','grantA')).code,'battle-unavailable');
  f.battle({ranked:undefined});
  assert.equal((await f.api.claim('alpha','runA','grantA')).code,'battle-unavailable');
  assert.equal(f.read('consumed','grantA'),undefined);
});

test('active time only: paused activation refused, paused active boost frozen, exact expiry', async () => {
  const f=fixture();
  await f.deposit();
  f.battle({phase:'paused'});
  assert.equal((await f.api.claim('alpha','runA','grantA')).code,'battle-inactive');
  f.battle();
  await f.api.claim('alpha','runA','grantA');
  f.battle({phase:'paused',activeMs:5000});
  assert.deepEqual(await f.perk(),{ok:true,multiplier:1,remainingActiveMs:25700});
  assert.equal((await f.api.claim('alpha','runA','grantA')).duplicate,true);
  f.battle({activeMs:30699});
  assert.deepEqual(await f.perk(),{ok:true,multiplier:2,remainingActiveMs:1});
  f.battle({activeMs:30700});
  assert.deepEqual(await f.perk(),{ok:true,multiplier:1,remainingActiveMs:0});
  assert.equal((await f.api.claim('alpha','runA','grantA')).remainingActiveMs,0);
});

test('concurrent request is consumed once without stacking or crossing battles', async () => {
  const f=fixture();
  await f.deposit();
  await f.deposit('grantB');
  f.battle({},'runB');
  const outcomes = await Promise.all([
    f.api.claim('alpha','runA','grantA'),f.api.claim('alpha','runA','grantA'),
    f.api.claim('alpha','runB','grantA'),f.api.claim('alpha','runA','grantB')
  ]);
  assert.deepEqual(outcomes.map(x=>x.ok?x.duplicate:x.code),[false,true,'grant-unavailable','already-active']);
  assert.equal(f.read('consumed','grantB'),undefined);
  f.battle({activeMs:30700});
  assert.equal((await f.api.claim('alpha','runA','grantB')).duplicate,false);
  assert.equal((await f.api.claim('alpha','runA','grantA')).multiplier,1);
});

test('failed write rolls back consumption and leaves the verified grant retryable', async () => {
  const f=fixture();
  await f.deposit();
  f.failWrite(true);
  await assert.rejects(f.api.claim('alpha','runA','grantA'), /transaction unavailable/);
  assert.equal(f.read('consumed','grantA'),undefined);
  assert.equal(f.read('activations','runA'),undefined);
  f.failWrite(false);
  assert.equal((await f.api.claim('alpha','runA','grantA')).multiplier,2);
});

test('engine refuses altered, ended, ranked, rolled-back or orphaned state', async () => {
  const f=fixture();
  await f.deposit();
  await f.api.claim('alpha','runA','grantA');
  for (const battle of [{phase:'ended'},{ranked:true},{activeMs:-400},{activeMs:699},{uid:'pilotB'}]) {
    f.battle(battle);
    assert.equal((await f.perk()).multiplier,1);
  }
  f.battle();
  f.write('consumed','grantA',undefined);
  assert.equal((await f.perk()).code,'invalid-activation');
});
