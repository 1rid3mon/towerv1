'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { generateKeyPairSync, sign } = require('node:crypto');
const { createAdMobCallbackVerifier } = require('./admob-ssv.cjs');
const { createRewardedAuthority } = require('./rewarded-authority.cjs');
const { createRewardedActivation } = require('./rewarded-activation.cjs');
const { createRewardedFlow } = require('./rewarded-flow.cjs');

// One local contract fixture: no network, SDK, live provider keys, or real ad.
// This transaction fixture serializes and commits in memory, not Firestore.
test('offline resume waits for our signed fixture; one receipt activates one active battle once', async () => {
  let state = { tickets: new Map(), receipts: new Map(), grants: new Map(), used: new Map(),
    active: new Map(), battles: new Map([['battle-1', {uid:'pilotA',ranked:false,phase:'running',activeMs:400}]]) };
  let tail = Promise.resolve();
  const runTransaction = fn => {
    const next = tail.then(async () => {
      const copy = structuredClone(state);
      const create = (name, id, row) => {
        if (copy[name].has(id)) throw Error('row already exists');
        copy[name].set(id,row);
      };
      const result = await fn({
        createTicket:(id,row)=>create('tickets',id,row), getTicket:id=>copy.tickets.get(id),
        markUsed:(id,receipt)=>copy.tickets.set(id,{...copy.tickets.get(id),usedBy:receipt}),
        getReceipt:id=>copy.receipts.get(id), createReceipt:(id,row)=>create('receipts',id,row),
        getGrant:id=>copy.grants.get(id), createGrant:(id,row)=>create('grants',id,row),
        getConsumption:id=>copy.used.get(id), createConsumption:(id,row)=>create('used',id,row),
        getBattle:id=>copy.battles.get(id),
        getActivation:id=>copy.active.get(id), setActivation:(id,row)=>copy.active.set(id,row)
      });
      state = copy;
      return result;
    });
    tail = next.catch(()=>{});
    return next;
  };
  const credential = 'fixture-auth';
  const readIdentity = async token => token === credential ? {uid:'pilotA'} : null;
  const now = 1796576620000;
  const {privateKey, publicKey} = generateKeyPairSync('ec',{namedCurve:'prime256v1'});
  const keyId = 48001;
  const verifyCallback = createAdMobCallbackVerifier(async id => id === keyId ? publicKey : null);
  const authority = createRewardedAuthority({
    adUnit:'fixtureUnit',rewardItem:'tower_speed',rewardAmount:1,readIdentity,verifyCallback,
    runTransaction,now:()=>now
  });
  const activation = createRewardedActivation({readIdentity,runTransaction});

  let ticket, persisted, online = true, shows = 0, claims = 0;
  const attemptId = 'local-attempt-1';
  const grantId = 'fixture-provider-transaction-1';
  const provider = { load: async () => ({show:async args => {
    assert.equal(args.ticket,ticket);
    shows++;
    return 'completed'; // This hint grants absolutely nothing.
  }})};
  const server = {
    issue:async () => {
      const result = await authority.issue(credential);
      ticket = result.ticket;
      return {attemptId,ticket};
    },
    lookup: async id => {
      assert.equal(id,attemptId);
      return runTransaction(async tx => {
        const owner = await readIdentity(credential);
        const record = await tx.getTicket(ticket);
        if (record?.uid !== owner?.uid) return {attemptId,state:'unavailable'};
        if (!record.usedBy) return {attemptId,state:'pending'};
        const grant = await tx.getGrant(record.usedBy);
        if (grant?.uid !== owner.uid) return {attemptId,state:'unavailable'};
        return (await tx.getConsumption(record.usedBy))
          ? {attemptId,state:'consumed'}
          : {attemptId,state:'verified',grantId:record.usedBy};
      });
    },
    activate: async ({attemptId:id,grantId:verifiedId,battleId}) => {
      assert.equal(id,attemptId);
      claims++;
      return {...await activation.claim(credential,battleId,verifiedId),attemptId};
    }
  };
  const storage = {get:()=>persisted,set:x=>{persisted=x;},clear:()=>{persisted=undefined;}};
  const createFlow = () => createRewardedFlow({server,provider,storage,isOnline:()=>online});
  const currentPerk = () => runTransaction(tx=>activation.readBattlePerk(tx,'battle-1','pilotA'));
  assert.equal((await createFlow().start()).status,'pending');
  assert.equal(shows,1);
  assert.equal(persisted,attemptId);
  assert.equal((await currentPerk()).multiplier,1);
  online = false;
  let resumed = createFlow();
  assert.equal((await resumed.refresh()).status,'offline');
  assert.equal((await resumed.activate('battle-1')).canActivate,false);
  const callback = 'ad_network=4&ad_unit=fixtureUnit&custom_data=' + ticket +
    '&reward_amount=1&reward_item=tower_speed&timestamp=' + now + '&transaction_id=' + grantId;
  const signed = callback + '&signature=' + sign('sha256',Buffer.from(callback,'ascii'),privateKey).toString('base64url')
    + '&key_id=' + keyId;
  assert.deepEqual(await authority.grant(signed.replace('reward_amount=1','reward_amount=2')),{ok:false,code:'unverified'});
  online = true;
  assert.equal((await resumed.refresh()).status,'pending');
  assert.deepEqual(await Promise.all([authority.grant(signed),authority.grant(signed)]),
    [{ok:true,duplicate:false},{ok:true,duplicate:true}]);
  assert.equal((await currentPerk()).multiplier,1,'verification deposits; it does not activate');
  assert.equal((await resumed.refresh()).status,'verified');
  resumed = createFlow();
  assert.equal(resumed.snapshot().canActivate,false,'verified flag does not survive reload');
  await resumed.refresh();
  await Promise.all([resumed.activate('battle-1'),resumed.activate('battle-1')]);
  assert.equal(claims,1);
  assert.equal(shows,1);
  assert.equal(resumed.snapshot().status,'consumed');
  assert.equal(persisted,undefined);
  assert.deepEqual(await currentPerk(),{ok:true,multiplier:2,remainingActiveMs:30000});
  assert.equal((await activation.claim(credential,'battle-1',grantId)).duplicate,true);
  state.battles.set('battle-1',{uid:'pilotA',ranked:false,phase:'paused',activeMs:400});
  assert.deepEqual(await currentPerk(),{ok:true,multiplier:1,remainingActiveMs:30000});
  state.battles.set('battle-1',{uid:'pilotA',ranked:false,phase:'running',activeMs:30400});
  assert.deepEqual(await currentPerk(),{ok:true,multiplier:1,remainingActiveMs:0});
  assert.equal(state.receipts.size,1);
  assert.equal(state.grants.size,1);
  assert.equal(state.used.size,1);
});
