'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createPurchaseAuthority, PRODUCT_CATALOG } = require('./purchase-authority.cjs');

const pass = 'lost_signal_season_01_premium';
const banner = 'lost_signal_remove_bottom_banner';
const key = 'test-purchase-token-a';
const packageName = 'dev.lostsignal.staging';
const bindingKey = Buffer.alloc(32, 11);
const tokenDigestKey = Buffer.alloc(32, 19);

function fixture(overrides = {}) {
  let receipts = new Map();
  let entitlements = new Map();
  let sequenced = Promise.resolve();
  let failCommit = false;
  let checks = 0;
  const purchases = new Map();
  // Fixture only: emulate atomicity and serialization. No fake verifier is shipped in runtime.
  function runTransaction(work) {
    const next = sequenced.then(async () => {
      const draftReceipts = new Map(receipts);
      const draftEntitlements = new Map(entitlements);
      const result = await work({
        getReceipt: digest => Promise.resolve(draftReceipts.get(digest) ?? null),
        getEntitlement: (uid, id) => Promise.resolve(draftEntitlements.get(uid + ':' + id) ?? null),
        createReceipt(digest, record) {
          if (draftReceipts.has(digest)) throw Error('receipt exists');
          draftReceipts.set(digest, structuredClone(record));
        },
        createEntitlement(uid, id, record) {
          if (draftEntitlements.has(uid + ':' + id)) throw Error('right exists');
          if (failCommit) throw Error('fixture storage write failed');
          draftEntitlements.set(uid + ':' + id, structuredClone(record));
        },
      });
      receipts = draftReceipts;
      entitlements = draftEntitlements;
      return result;
    });
    sequenced = next.catch(() => {});
    return next;
  }
  const config = {
    packageName, bindingKey, tokenDigestKey, runTransaction,
    readIdentity: async credential => {
      if (credential === 'credential-A') return { uid: 'alice' };
      if (credential === 'credential-B') return { uid: 'bob' };
      return null;
    },
    verifyPlayPurchase: async input => {
      ++checks;
      assert.equal(input.packageName, packageName);
      return purchases.get(input.purchaseToken) ?? null;
    },
    ...overrides,
  };
  const authority = createPurchaseAuthority(config);
  return {
    authority, config, purchases,
    get receipts() { return receipts; },
    get entitlements() { return entitlements; },
    get checks() { return checks; },
    setFailCommit() { failCommit = true; },
    async seed(productId = pass, changes = {}, token = key) {
      const { accountBinding } = await authority.getAccountBinding('credential-A');
      purchases.set(token, {
        packageName, purchaseState: 'PURCHASED', policyStatus: 'clear', acknowledged: false,
        accountBinding, testPurchase: config.testPurchases ?? false,
        lineItems: [{ productId, quantity: 1, refundableQuantity: 1, consumed: false, kind: 'permanent_buy' }],
        ...changes,
      });
    },
  };
}

test('requires trusted dependencies and disjoint key material', () => {
  assert.throws(() => createPurchaseAuthority(), /trusted/);
  const { config } = fixture();
  for (const overrides of [
    { packageName: 'bad/package' }, { bindingKey: 'not a Buffer' }, { readIdentity: null },
    { verifyPlayPurchase: undefined }, { runTransaction: {} }, { tokenDigestKey: bindingKey },
    { testPurchases: 'true' },
  ]) assert.throws(() => createPurchaseAuthority({ ...config, ...overrides }), /configuration/);
});

test('account binding is stable, scoped, opaque and available only to the verified actor', async () => {
  const { authority, config } = fixture();
  const a = await authority.getAccountBinding('credential-A');
  assert.match(a.accountBinding, /^[a-f0-9]{64}$/);
  assert.deepEqual(a, await authority.getAccountBinding('credential-A'));
  assert.notEqual(a.accountBinding, (await authority.getAccountBinding('credential-B')).accountBinding);
  assert.notEqual(a.accountBinding, (await createPurchaseAuthority({ ...config, packageName: 'dev.other.stage' })
    .getAccountBinding('credential-A')).accountBinding);
  assert.deepEqual(await authority.getAccountBinding({ uid: 'alice' }), { ok: false, code: 'sign_in_required' });
});

test('verified Pass grants once and records only a keyed token digest', async () => {
  const f = fixture();
  await f.seed();
  assert.deepEqual(await f.authority.claim('credential-A', key), {
    ok: true, code: 'granted', entitlementId: 'season.01.premium', productId: pass, acknowledgeRequired: true,
  });
  assert.equal(f.receipts.size, 1);
  const digest = [...f.receipts.keys()][0];
  assert.match(digest, /^[a-f0-9]{64}$/);
  assert.equal(f.entitlements.get('alice:season.01.premium').tokenDigest, digest);
  assert.doesNotMatch(JSON.stringify([...f.receipts, ...f.entitlements]), new RegExp(key));
  await f.seed(pass, { acknowledged: true });
  assert.equal((await f.authority.claim('credential-A', key)).acknowledgeRequired, false);
  assert.equal(f.checks, 2, 'retry rechecks the authoritative state');
  assert.equal(f.entitlements.size, 1);
});

test('banner purchase grants only bottom-banner removal and does not grant rewarded video benefits', async () => {
  const f = fixture();
  await f.seed(banner);
  assert.equal((await f.authority.claim('credential-A', key)).entitlementId, 'ads.remove_bottom_banner');
  assert.equal(f.entitlements.size, 1);
  assert.equal(f.entitlements.has('alice:season.01.premium'), false);
  assert.equal(Object.values(PRODUCT_CATALOG).every(x => !x.includes('rewarded')), true);
});

test('anonymous, cross-account, missing binding and malformed requests do not grant', async () => {
  const f = fixture();
  await f.seed();
  assert.equal((await f.authority.claim(null, key)).code, 'sign_in_required');
  assert.equal((await f.authority.claim('credential-A', { purchaseToken: key })).code, 'invalid_token');
  assert.equal(f.checks, 0);
  assert.equal((await f.authority.claim('credential-B', key)).code, 'account_mismatch');
  await f.seed(pass, { accountBinding: undefined });
  assert.equal((await f.authority.claim('credential-A', key)).code, 'account_mismatch');
  assert.equal(f.entitlements.size, 0);
});

test('pending, canceled, unknown, fraud-blocked, wrong package and refunded purchases do not grant', async () => {
  const f = fixture();
  for (const changes of [
    { purchaseState: 'PENDING' }, { purchaseState: 'CANCELLED' }, { purchaseState: 'UNKNOWN' },
    { purchaseState: 'REFUNDED' }, { policyStatus: 'blocked' }, { policyStatus: undefined },
    { packageName: 'dev.other.stage' }, { acknowledged: undefined }, { testPurchase: true },
    { lineItems: [] },
  ]) {
    await f.seed(pass, changes);
    assert.equal((await f.authority.claim('credential-A', key)).code, 'purchase_not_eligible');
  }
  assert.equal(f.entitlements.size, 0);
  assert.equal(f.receipts.size, 0);
});

test('unknown SKU, unsupported offer, multiple quantity, consumed or refunded line does not grant', async () => {
  const f = fixture();
  const line = { productId: pass, quantity: 1, refundableQuantity: 1, consumed: false, kind: 'permanent_buy' };
  for (const lineItems of [
    [{ ...line, productId: 'constructor' }], [{ ...line, kind: 'rent' }],
    [{ ...line, quantity: 2 }], [{ ...line, consumed: true }],
    [{ ...line, refundableQuantity: 0 }], [line, line],
  ]) {
    await f.seed(pass, { lineItems });
    assert.equal((await f.authority.claim('credential-A', key)).code, 'purchase_not_eligible');
  }
  assert.equal(f.entitlements.size, 0);
});

test('staging test purchases are isolated from public purchases', async () => {
  const f = fixture({ testPurchases: true });
  await f.seed(pass, { testPurchase: false });
  assert.equal((await f.authority.claim('credential-A', key)).code, 'purchase_not_eligible');
  await f.seed();
  assert.equal((await f.authority.claim('credential-A', key)).code, 'granted');
});

test('concurrent server retries produce exactly one paid entitlement', async () => {
  const f = fixture();
  await f.seed();
  const results = await Promise.all(Array.from({ length: 12 }, () => f.authority.claim('credential-A', key)));
  assert.equal(results.filter(x => x.code === 'granted').length, 1);
  assert.equal(results.filter(x => x.code === 'already_granted').length, 11);
  assert.equal(f.receipts.size, 1);
  assert.equal(f.entitlements.size, 1);
});

test('an extra verified token for an already owned product is not acknowledged or silently stored', async () => {
  const f = fixture();
  await f.seed();
  await f.seed(pass, {}, 'test-purchase-token-b');
  assert.equal((await f.authority.claim('credential-A', key)).code, 'granted');
  assert.deepEqual(await f.authority.claim('credential-A', 'test-purchase-token-b'), {
    ok: false, code: 'already_owned',
  });
  assert.equal(f.receipts.size, 1);
  assert.equal(f.entitlements.size, 1);
});

test('digest cannot change account or product, and revocation tombstones cannot be repaired by claim', async () => {
  const f = fixture();
  await f.seed();
  await f.authority.claim('credential-A', key);
  const digest = [...f.receipts.keys()][0];
  const bob = await f.authority.getAccountBinding('credential-B');
  await f.seed(pass, { accountBinding: bob.accountBinding });
  assert.equal((await f.authority.claim('credential-B', key)).code, 'receipt_conflict');
  await f.seed(banner);
  assert.equal((await f.authority.claim('credential-A', key)).code, 'receipt_conflict');
  f.receipts.get(digest).status = 'revoked';
  f.entitlements.delete('alice:season.01.premium');
  await f.seed();
  assert.equal((await f.authority.claim('credential-A', key)).code, 'receipt_conflict');
  assert.equal(f.entitlements.size, 0);
});

test('an inconsistent grant fails closed rather than re-creating the paid right', async () => {
  const f = fixture();
  await f.seed();
  await f.authority.claim('credential-A', key);
  f.entitlements.delete('alice:season.01.premium');
  assert.equal((await f.authority.claim('credential-A', key)).code, 'entitlement_conflict');
  assert.equal(f.entitlements.size, 0);
});

test('failed storage write cannot return a grant or leave a partial receipt in the transactional adapter', async () => {
  const f = fixture();
  await f.seed();
  f.setFailCommit();
  await assert.rejects(f.authority.claim('credential-A', key), /fixture storage write failed/);
  assert.equal(f.receipts.size, 0);
  assert.equal(f.entitlements.size, 0);
});

test('dependency failures are not converted into a successful claim', async () => {
  const f = fixture({ verifyPlayPurchase: async () => { throw Error('upstream temporarily unavailable'); } });
  await assert.rejects(f.authority.claim('credential-A', key), /temporarily unavailable/);
  assert.equal(f.receipts.size, 0);
  assert.equal(f.entitlements.size, 0);
});
