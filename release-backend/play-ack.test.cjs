'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const { createPurchaseAuthority } = require('./purchase-authority.cjs');
const { createPlayAckWorker, MAX_ATTEMPTS } = require('./play-ack.cjs');

const packageName = 'com.example.lostsignal', productId = 'lost_signal_season_01_premium';
const token = 'fixture-only-private-play-token', key = Buffer.alloc(32, 159), uid = 'test-player';
const entitlementId = 'season.01.premium', start = 1765000000000;
const digest = createHmac('sha256', key).update('lost-signal-play-token-v1\0' + packageName + '\0' + token).digest('hex');
const fixtureJob = (fields = {}) => ({
  id: 'queue-123', leaseId: 'lease-1', leaseUntilMs: start + 20000, attempt: 1,
  packageName, testPurchase: false, productId, tokenDigest: digest, tokenRef: 'opaque-ref',
  purchaseCompletedAtMs: start - 1000, expiresAtMs: start + 1200000, ...fields,
});
const grant = () => ({
  receipt: { uid, productId, entitlementId, status: 'granted' },
  entitlement: { tokenDigest: digest, productId },
});

function fixture({ take, snapshot, secret, provider, settle, productJob, clock = () => start, timeout } = {}) {
  const events = [];
  const wrap = (label, work) => async (...args) => {
    events.push([label, args[0], args[1]?.signal]);
    return work(...args);
  };
  const config = {
    packageName, testPurchases: false, tokenDigestKey: key, clock,
    providerTimeoutMs: timeout ?? 5000,
    takeDueJob: wrap('take', take ?? (() => productJob ?? fixtureJob())),
    readGrant: wrap('grant', snapshot ?? grant),
    resolveToken: wrap('secret', secret ?? (() => token)),
    acknowledgeIfPurchased: wrap('ack', provider ?? (() => 'ACKNOWLEDGED')),
    settleLease: wrap('settle', settle ?? (() => true)),
  };
  return { events, config, run: createPlayAckWorker(config).runNext, settlement: () => events.find(v => v[0] === 'settle')?.[1] };
}

test('trusted queue is the only job source; verified grant and token required before Play ack', async () => {
  const f = fixture();
  assert.deepEqual(await f.run({ purchaseToken: 'ignored-plaintext', id: 'untrusted' }),
    { ok: true, code: 'acknowledged' });
  assert.deepEqual(f.events.map(e => e[0]), ['take', 'secret', 'grant', 'ack', 'settle']);
  assert.deepEqual(f.events[0][1], { nowMs: start, leaseMs: 20000, maxAttempts: 8 });
  assert.deepEqual(f.events[1][1], { packageName, testPurchases: false, tokenRef: 'opaque-ref', tokenDigest: digest });
  assert.deepEqual(f.events[2][1], { packageName, testPurchases: false, tokenDigest: digest, productId, entitlementId });
  assert.deepEqual(f.events[3][1], { packageName, testPurchases: false, purchaseToken: token, productId });
  assert.deepEqual(f.settlement(), {
    id: 'queue-123', leaseId: 'lease-1', nowMs: start, outcome: 'succeeded', reason: 'acknowledged',
  });
  assert.ok(!JSON.stringify(f.settlement()).includes(token));
  assert.ok(f.events.slice(1, 4).every(v => v[2] === f.events[1][2] && v[2] instanceof AbortSignal));
});

test('empty queue and missing authenticated lease do not touch grant/provider', async () => {
  const empty = fixture({ take: () => null });
  assert.deepEqual(await empty.run(), { ok: true, code: 'idle' });
  const broken = fixture({ productJob: fixtureJob({ leaseId: '' }) });
  assert.deepEqual(await broken.run(), { ok: false, code: 'invalid_lease' });
  for (const f of [empty, broken]) assert.deepEqual(f.events.map(e => e[0]), ['take']);
});

test('invalid metadata or cross-environment queue gives no Play traffic', async () => {
  for (const fields of [{ productId: '__proto__' }, { testPurchase: true }, { testPurchase: undefined },
    { packageName: 'com.example.other' }, { tokenRef: 'plaintext bearer token' },
    { tokenDigest: undefined }, { attempt: 9 }, { attempt: 0 }, { expiresAtMs: start + 4 * 86400000 },
    { purchaseCompletedAtMs: start + 1 }]) {
    const f = fixture({ productJob: fixtureJob(fields) });
    assert.equal((await f.run()).code, 'invalid_ack_job');
    assert.deepEqual(f.events.map(e => e[0]), ['take', 'settle']);
    assert.equal(f.settlement().outcome, 'dead');
  }
});

test('old jobs cannot acknowledge; brief stale leases stay untouched', async () => {
  const expired = fixture({ productJob: fixtureJob({ expiresAtMs: start + 2000 }) });
  assert.equal((await expired.run()).code, 'job_expired');
  assert.equal(expired.settlement().outcome, 'dead');
  const stale = fixture({ productJob: fixtureJob({ leaseUntilMs: start + 2000 }) });
  assert.equal((await stale.run()).code, 'insufficient_lease');
  assert.deepEqual(stale.events.map(e => e[0]), ['take']);
});

test('decrypted wrong token and mismatched grant/entitlement never call Play', async () => {
  const wrongToken = fixture({ secret: () => 'different-token' });
  assert.equal((await wrongToken.run()).code, 'token_conflict');
  assert.deepEqual(wrongToken.events.map(e => e[0]), ['take', 'secret', 'settle']);
  for (const snapshot of [{ ...grant(), receipt: { ...grant().receipt, uid: '__ undercut? ' } },
    { ...grant(), receipt: { ...grant().receipt, productId: 'another-product' } },
    { ...grant(), entitlement: { ...grant().entitlement, tokenDigest: 'a'.repeat(64) } }]) {
    const f = fixture({ snapshot: () => snapshot });
    assert.equal((await f.run()).code, 'grant_conflict');
    assert.deepEqual(f.events.map(e => e[0]), ['take', 'secret', 'grant', 'settle']);
  }
});

test('revoked, missing, or definitively non-purchased never acknowledges', async () => {
  for (const snapshot of [{ ...grant(), receipt: null }, { ...grant(), entitlement: null },
    { ...grant(), receipt: { ...grant().receipt, status: 'revoked' } }]) {
    const f = fixture({ snapshot: () => snapshot });
    assert.equal((await f.run()).code, 'grant_absent');
    assert.equal(f.settlement().outcome, 'no_ack');
    assert.ok(!f.events.some(x => x[0] === 'ack'));
  }
  const f = fixture({ provider: () => 'NOT_PURCHASED' });
  assert.equal((await f.run()).code, 'provider_not_purchased');
  assert.equal(f.settlement().outcome, 'no_ack');
});

test('uncertain upstream failures back off and deadline bounds retries', async () => {
  for (const [opts, want] of [
    [{ secret: () => null }, 'token_unavailable'],
    [{ provider: () => { throw Error(token); } }, 'provider_retry'],
    [{ provider: () => true }, 'provider_retry'],
    [{ snapshot: () => undefined }, 'provider_retry'],
  ]) {
    const f = fixture({ ...opts, productJob: fixtureJob({ attempt: 3 }) });
    assert.deepEqual(await f.run(), { ok: false, code: want });
    assert.equal(f.settlement().outcome, 'retry');
    assert.equal(f.settlement().nextAttemptAtMs, start + 60000);
    assert.ok(!JSON.stringify(f.settlement()).includes(token));
  }
  for (const fields of [{ attempt: MAX_ATTEMPTS }, { expiresAtMs: start + 10000 }]) {
    const f = fixture({ productJob: fixtureJob(fields), provider: () => 'RETRY' });
    assert.equal((await f.run()).code, 'retry_budget_exhausted');
    assert.equal(f.settlement().outcome, 'dead');
    assert.ok(!('nextAttemptAtMs' in f.settlement()));
  }
  const refused = fixture({ provider: () => 'PERMANENT_FAILURE' });
  assert.equal((await refused.run()).code, 'provider_rejected');
  assert.equal(refused.settlement().outcome, 'dead');
});

test('timeout signals cooperative provider abort and late success cannot settle', async () => {
  let aborted = false;
  const f = fixture({ timeout: 20, provider: (_p, { signal }) => new Promise(resolve => {
    signal.addEventListener('abort', () => { aborted = true; resolve('ACKNOWLEDGED'); });
  }) });
  assert.equal((await f.run()).code, 'provider_retry');
  assert.equal(aborted, true);
  assert.equal(f.settlement().outcome, 'retry');
});

test('lost/stale settlement reuses token and verifies prior acknowledgement, without new grant', async () => {
  let durableAck = false, currentLease = 'fresh-lease', finished = 0, calls = 0;
  const f = fixture({
    take: ({ nowMs }) => finished ? null : fixtureJob({
      attempt: ++calls, leaseId: currentLease, leaseUntilMs: nowMs + 20000,
    }),
    provider: ({ purchaseToken }) => {
      assert.equal(purchaseToken, token);
      if (durableAck) return 'ALREADY_ACKNOWLEDGED';
      durableAck = true;
      currentLease = 'newer-lease'; // simulates a crash/lost lease after provider commit
      return 'ACKNOWLEDGED';
    },
    settle: ({ leaseId }) => {
      if (leaseId !== currentLease) return false;
      finished++;
      return true;
    },
  });
  assert.deepEqual(await f.run(), { ok: false, code: 'settlement_uncertain' });
  assert.deepEqual(await f.run(), { ok: true, code: 'already_acknowledged' });
  assert.deepEqual(await f.run(), { ok: true, code: 'idle' });
  assert.equal(finished, 1);
});

test('configuration must be explicit; queue outages never carry raw secret diagnostics', async () => {
  const f = fixture({ take: () => { throw Error(token); } });
  assert.deepEqual(await f.run(), { ok: false, code: 'queue_unavailable' });
  for (const config of [null, { ...f.config, testPurchases: undefined },
    { ...f.config, tokenDigestKey: Buffer.alloc(16) }, { ...f.config, clock: 1 },
    { ...f.config, providerTimeoutMs: 16000 }, { ...f.config, settleLease: null }]) {
    assert.throws(() => createPlayAckWorker(config), TypeError);
  }
});

test('ack matches the real purchase-authority receipt digest and follows successful grant', async () => {
  let receipt = null, right = null, fromCore;
  let binding;
  const authority = createPurchaseAuthority({
    packageName, tokenDigestKey: key, bindingKey: Buffer.alloc(32, 1),
    readIdentity: async () => ({ uid }),
    verifyPlayPurchase: async () => ({
      packageName, testPurchase: false, policyStatus: 'clear', accountBinding: binding,
      purchaseState: 'PURCHASED', acknowledged: false, lineItems: [{
        productId, quantity: 1, refundableQuantity: 1, consumed: false, kind: 'permanent_buy',
      }],
    }),
    runTransaction: f => f({
      getReceipt: () => receipt, getEntitlement: () => right,
      createReceipt: (k, r) => { fromCore = k; receipt = r; },
      createEntitlement: (_u, _id, e) => { right = e; },
    }),
  });
  binding = (await authority.getAccountBinding('fixture')).accountBinding;
  const failure = fixture({ snapshot: () => ({ receipt, entitlement: right }) });
  assert.equal((await failure.run()).code, 'grant_absent');
  const grantResult = await authority.claim('fixture', token);
  assert.equal(grantResult.acknowledgeRequired, true);
  assert.equal(fromCore, digest);
  const success = fixture({ snapshot: () => ({ receipt, entitlement: right }) });
  assert.deepEqual(await success.run(), { ok: true, code: 'acknowledged' });
});
