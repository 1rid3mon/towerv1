'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createPurchaseAuthority } = require('./purchase-authority.cjs');
const { createPlayRevocationReconciler } = require('./play-revocation.cjs');

const packageName = 'com.example.lostsignal';
const tokenDigestKey = Buffer.alloc(32, 5);
const token = 'fictional-play-token-fuse';
const uid = 'fixture-owner';
const productId = 'lost_signal_season_01_premium';
const entitlementId = 'season.01.premium';
const rightKey = uid + '/' + entitlementId;
const event = (overrides = {}) => ({
  packageName, purchaseToken: token, productId, testPurchase: false, finalState: 'REFUNDED',
  ...overrides,
});

function fixture({ testPurchases = false } = {}) {
  let receipts = new Map(), rights = new Map(), tail = Promise.resolve(), calls = 0;
  let failRemove = false, failReplace = false;
  // Serialized copy-on-commit stand-in, not a real Firestore emulator.
  function runTransaction(work) {
    const execute = tail.then(async () => {
      calls++;
      const draftReceipts = new Map(receipts), draftRights = new Map(rights);
      const out = await work({
        getReceipt: k => draftReceipts.get(k) ?? null,
        getEntitlement: (u, k) => draftRights.get(u + '/' + k) ?? null,
        createReceipt(k, v) {
          if (draftReceipts.has(k)) throw Error('duplicate receipt');
          draftReceipts.set(k, v);
        },
        createEntitlement(u, k, v) {
          if (draftRights.has(u + '/' + k)) throw Error('duplicate right');
          draftRights.set(u + '/' + k, v);
        },
        replaceReceipt(k, v) {
          if (!draftReceipts.has(k) || failReplace) throw Error('write failed');
          draftReceipts.set(k, v);
        },
        removeEntitlement(u, k) {
          if (failRemove) throw Error('delete failed');
          draftRights.delete(u + '/' + k);
        },
      });
      receipts = draftReceipts;
      rights = draftRights;
      return out;
    });
    tail = execute.catch(() => {});
    return execute;
  }
  // In this fixture only envelopes minted in this registry are authenticated.
  // No production transport would accept an event just because of its fields.
  const registry = new Map();
  const verificationError = Symbol('verificationError');
  const issue = data => {
    const handle = Symbol('authenticated fixture envelope');
    registry.set(handle, data);
    return handle;
  };
  const revoke = createPlayRevocationReconciler({
    packageName, testPurchases, tokenDigestKey, runTransaction,
    async readVerifiedRevocation(handle) {
      if (handle === verificationError) throw Error('Sensitive upstream path: ' + token);
      return registry.get(handle) ?? null;
    },
  });
  let binding;
  const authority = createPurchaseAuthority({
    packageName, testPurchases, tokenDigestKey, bindingKey: Buffer.alloc(32, 1), runTransaction,
    readIdentity: async k => k === 'user-credential' ? { uid } : null,
    // Intentionally stale positive read, simulating eventual consistency, solely in local fixture.
    verifyPlayPurchase: async () => ({
      packageName, testPurchase: testPurchases, policyStatus: 'clear', accountBinding: binding,
      purchaseState: 'PURCHASED', acknowledged: false,
      lineItems: [{ productId, quantity: 1, refundableQuantity: 1, consumed: false, kind: 'permanent_buy' }],
    }),
  });
  const claim = async () => {
    binding = (await authority.getAccountBinding('user-credential')).accountBinding;
    return authority.claim('user-credential', token);
  };
  return { revoke, issue, claim, verificationError, inspect: () => ({ receipts, rights, calls }),
    abortRemove: () => { failRemove = true; }, abortReplace: () => { failReplace = true; } };
}

test('unverified notifications and malformed trusted events leave the ledger unchanged', async () => {
  const f = fixture();
  for (const invalid of [null, {}, event(), [], f.issue(null), f.issue(event({ finalState: 'PENDING' })),
    f.issue(event({ finalState: 'PARTIAL_REFUND' })), f.issue(event({ finalState: 'PURCHASED' })),
    f.issue(event({ packageName: 'com.example.other' })), f.issue(event({ testPurchase: undefined })),
    f.issue(event({ testPurchase: true })), f.issue(event({ productId: '__proto__' })),
    f.issue(event({ purchaseToken: 'bad\ntoken' })), f.issue(event({ purchaseToken: 'x'.repeat(4097) }))]) {
    assert.deepEqual(await f.revoke(invalid), { ok: false, code: 'unverified_revocation' });
  }
  assert.deepEqual(await f.revoke(f.verificationError), { ok: false, code: 'verification_unavailable' });
  assert.equal(f.inspect().calls, 0);
});

test('revocation received first creates only a no-UID tombstone and an old positive cannot grant', async () => {
  const f = fixture();
  const handle = f.issue(event({ finalState: 'CANCELLED' }));
  assert.deepEqual(await f.revoke(handle), { ok: true, code: 'revoked_before_grant' });
  assert.deepEqual(await f.revoke(handle), { ok: true, code: 'already_revoked' });
  assert.equal((await f.claim()).code, 'receipt_conflict');
  const { receipts, rights } = f.inspect();
  assert.equal(receipts.size, 1);
  assert.equal(rights.size, 0);
  const [[digest, doc]] = [...receipts];
  assert.match(digest, /^[a-f0-9]{64}$/);
  assert.deepEqual(doc, { status: 'revoked', productId, entitlementId });
  assert.ok(!JSON.stringify([...receipts]).includes(token));
});

test('authoritative full refund removes only that receipt entitlement and remains idempotent', async () => {
  const f = fixture();
  assert.equal((await f.claim()).code, 'granted');
  const handle = f.issue(event());
  assert.equal(f.inspect().rights.has(rightKey), true);
  assert.deepEqual(await f.revoke(handle), { ok: true, code: 'revoked' });
  assert.deepEqual(await f.revoke(handle), { ok: true, code: 'already_revoked' });
  assert.equal((await f.claim()).code, 'receipt_conflict');
  const { receipts, rights } = f.inspect();
  assert.equal(rights.size, 0);
  assert.deepEqual([...receipts.values()], [{ status: 'revoked', uid, productId, entitlementId }]);
  assert.ok(!JSON.stringify([...receipts]).includes(token));
});

test('a conflicting right is never deleted; this refunded receipt remains tombstoned', async () => {
  const f = fixture();
  await f.claim();
  const other = { tokenDigest: 'c'.repeat(64), productId };
  f.inspect().rights.set(rightKey, other);
  assert.deepEqual(await f.revoke(f.issue(event())), { ok: false, code: 'entitlement_conflict' });
  assert.equal(f.inspect().rights.get(rightKey), other);
  assert.equal([...f.inspect().receipts.values()][0].status, 'revoked');
  assert.equal((await f.claim()).code, 'receipt_conflict');
});

test('already-revoked legacy row with the original right accidentally present is repaired', async () => {
  const f = fixture();
  await f.claim();
  const [[digest, granted]] = [...f.inspect().receipts];
  f.inspect().receipts.set(digest, { ...granted, status: 'revoked' });
  assert.equal((await f.revoke(f.issue(event()))).code, 'revoked');
  assert.equal(f.inspect().rights.has(rightKey), false);
});

test('product identity mismatch and malformed receipt are preserved for investigation', async () => {
  const f = fixture();
  await f.claim();
  const otherProduct = 'lost_signal_remove_bottom_banner';
  assert.equal((await f.revoke(f.issue(event({ productId: otherProduct })))).code, 'receipt_conflict');
  const [[digest, granted]] = [...f.inspect().receipts];
  assert.equal(granted.status, 'granted');
  f.inspect().receipts.set(digest, { ...granted, uid: '??' });
  assert.equal((await f.revoke(f.issue(event()))).code, 'receipt_conflict');
  assert.equal(f.inspect().rights.has(rightKey), true);
});

test('rollback on write/delete error leaves both grant and right intact', async () => {
  for (const induce of ['abortReplace', 'abortRemove']) {
    const f = fixture();
    await f.claim();
    f[induce]();
    assert.deepEqual(await f.revoke(f.issue(event())), { ok: false, code: 'reconciliation_unavailable' });
    assert.equal([...f.inspect().receipts.values()][0].status, 'granted');
    assert.equal(f.inspect().rights.has(rightKey), true);
  }
});

test('concurrent duplicate revocations cannot yield a surviving grant', async () => {
  const f = fixture();
  const handle = f.issue(event());
  await Promise.all([f.claim(), f.revoke(handle), f.revoke(handle)]);
  assert.equal(f.inspect().receipts.size, 1);
  assert.equal(f.inspect().rights.size, 0);
  assert.equal([...f.inspect().receipts.values()][0].status, 'revoked');
});

test('stage rejects production events and production rejects test events', async () => {
  const stage = fixture({ testPurchases: true }), prod = fixture();
  assert.equal((await stage.revoke(stage.issue(event()))).code, 'unverified_revocation');
  assert.equal((await prod.revoke(prod.issue(event({ testPurchase: true })))).code, 'unverified_revocation');
  assert.equal((await stage.revoke(stage.issue(event({ testPurchase: true })))).code, 'revoked_before_grant');
  assert.equal(prod.inspect().receipts.size, 0);
  assert.equal(stage.inspect().receipts.size, 1);
});
