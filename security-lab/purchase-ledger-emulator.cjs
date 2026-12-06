'use strict';

// Run only against a dedicated, empty LOCAL Firestore emulator process:
//   java -jar <cached-emulator.jar> --host 127.0.0.1 --port 8092 \
//     --project_id demo-towerv1-purchase-ledger --single_project_mode true --single_project_mode_error true
//   GCLOUD_PROJECT=demo-towerv1-purchase-ledger FIRESTORE_EMULATOR_HOST=127.0.0.1:8092 \
//     node --test security-lab/purchase-ledger-emulator.cjs
// Test-only rules/context/runtime adapters; NOT production policies or an Admin SDK integration.
const assert = require('node:assert/strict');
const { randomUUID, createHmac } = require('node:crypto');
const { before, after, test } = require('node:test');
const { createPurchaseAuthority } = require('../release-backend/purchase-authority.cjs');
const { createPlayRevocationReconciler } = require('../release-backend/play-revocation.cjs');

const projectId = 'demo-towerv1-purchase-ledger';
const host = '127.0.0.1', port = 8092;
assert.equal(process.env.GCLOUD_PROJECT, projectId, 'refusing anything except isolated demo ledger project');
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, host + ':' + port, 'refusing anything except exact loopback');
assert.equal(process.env.GOOGLE_APPLICATION_CREDENTIALS, undefined, 'do not pass any account credentials');

const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const { doc, getDocFromServer, runTransaction, setDoc, deleteDoc } = require('firebase/firestore');
const packageName = 'com.example.lostsignalledger';
const tokenDigestKey = Buffer.alloc(32, 171);
const productId = 'lost_signal_season_01_premium', entitlementId = 'season.01.premium';
const digestToken = token => createHmac('sha256', tokenDigestKey).update('lost-signal-play-token-v1')
  .update('\0').update(packageName).update('\0').update(token).digest('hex');

// Rules give a synthetic worker the privileges needed to test actual backend
// transactions. A dedicated control document can force a server-side denial of
// one write (grant/revoke) while the companion receipt mutation is otherwise legal.
// Normal players cannot write either collection. This is not release rules.
const rules = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function worker() {
      return request.auth != null && request.auth.uid == 'fixture-ledger-worker'
        && request.auth.token.fixtureLedgerWorker == true;
    }
    function denied(uid) {
      return exists(/databases/$(database)/documents/purchaseLedgerFixtureDeny/$(uid));
    }
    match /paymentReceipts/{digest} {
      allow read, create, update: if worker();
    }
    match /playerEntitlements/{uid}/owned/{right} {
      allow read: if worker() || (request.auth != null && request.auth.uid == uid);
      allow create, update, delete: if worker() && !denied(uid);
    }
  }
}`;
let env, store;
before(async () => {
  env = await initializeTestEnvironment({ projectId, firestore: { host, port, rules } });
  store = env.authenticatedContext('fixture-ledger-worker', { fixtureLedgerWorker: true }).firestore();
});
after(async () => { if (env) await env.cleanup(); });

const receiptRef = (db, digest) => doc(db, 'paymentReceipts', digest);
const rightRef = (db, uid, id) => doc(db, 'playerEntitlements', uid, 'owned', id);
async function serverRead(ref) {
  const snap = await getDocFromServer(ref);
  return snap.exists() ? snap.data() : null;
}

function fixture() {
  const nonce = randomUUID();
  const uid = 'fixture-owner-' + nonce;
  const token = 'unreal-emulator-token-' + nonce;
  const digest = digestToken(token);
  const credential = Symbol('synthetic Auth identity');
  const envelope = Symbol('synthetic Play verification');
  let bind, lookupCount = 0;
  let verificationBarrier;

  // Both cores address the same real emulator docs. Every create is covered by
  // its preceding lookup in the transaction; conflict retry is Firestore's.
  function write(work) {
    return runTransaction(store, tx => work({
      async getReceipt(key) {
        const snapshot = await tx.get(receiptRef(store, key));
        return snapshot.exists() ? snapshot.data() : null;
      },
      async getEntitlement(owner, id) {
        const snapshot = await tx.get(rightRef(store, owner, id));
        return snapshot.exists() ? snapshot.data() : null;
      },
      createReceipt: (key, row) => { tx.set(receiptRef(store, key), row); },
      createEntitlement: (owner, id, row) => { tx.set(rightRef(store, owner, id), row); },
      replaceReceipt: (key, row) => { tx.set(receiptRef(store, key), row); },
      removeEntitlement: (owner, id) => { tx.delete(rightRef(store, owner, id)); },
    }));
  }
  const authority = createPurchaseAuthority({
    packageName, tokenDigestKey, bindingKey: Buffer.alloc(32, 17), testPurchases: true,
    readIdentity: async c => c === credential ? { uid } : null,
    verifyPlayPurchase: async p => {
      lookupCount++;
      assert.deepEqual(p, { packageName, purchaseToken: token });
      if (verificationBarrier) await verificationBarrier();
      return {
        packageName, purchaseState: 'PURCHASED', policyStatus: 'clear', acknowledged: false,
        accountBinding: bind, testPurchase: true, lineItems: [
          { productId, kind: 'permanent_buy', quantity: 1, refundableQuantity: 1, consumed: false },
        ],
      };
    },
    runTransaction: write,
  });
  const reconcile = createPlayRevocationReconciler({
    packageName, tokenDigestKey, testPurchases: true,
    readVerifiedRevocation: async e => e === envelope ? {
      packageName, testPurchase: true, purchaseToken: token, productId, finalState: 'REFUNDED',
    } : null,
    runTransaction: write,
  });
  return {
    uid,
    token,
    digest,
    count: () => lookupCount,
    barrier: fn => { verificationBarrier = fn; },
    async claim() {
      bind = (await authority.getAccountBinding(credential)).accountBinding;
      return authority.claim(credential, token);
    },
    revoke: () => reconcile(envelope),
    async dump() {
      // Fresh independent client to avoid reusing the writer cache.
      let persisted;
      await env.withSecurityRulesDisabled(async c => {
        const db = c.firestore();
        const [receipt, right] = await Promise.all([
          serverRead(receiptRef(db, digest)), serverRead(rightRef(db, uid, entitlementId)),
        ]);
        persisted = { receipt, right };
      });
      return persisted;
    },
    async denyRightWrite(block) {
      await env.withSecurityRulesDisabled(async c => {
        const ref = doc(c.firestore(), 'purchaseLedgerFixtureDeny', uid);
        if (block) await setDoc(ref, { blocked: true });
        else await deleteDoc(ref);
      });
    },
  };
}

const timeout = 40000;
test('concurrent identical claims serialize into exactly one committed receipt and right', { timeout }, async () => {
  const f = fixture();
  let seen = 0, release;
  const ready = new Promise(res => { release = res; });
  f.barrier(() => { if (++seen === 2) release(); return ready; });
  const decisions = await Promise.all([f.claim(), f.claim()]);
  assert.deepEqual(decisions.map(r => r.code).sort(), ['already_granted', 'granted']);
  assert.equal(f.count(), 2, 'provider reads do not run again on Firestore retries');
  const { receipt, right } = await f.dump();
  assert.deepEqual(receipt, { uid: f.uid, productId, entitlementId, status: 'granted' });
  assert.deepEqual(right, { productId, tokenDigest: f.digest });
  assert.ok(!JSON.stringify({ receipt, right }).includes(f.token));
});

test('server rejects entitlement creation: accompanying receipt write is rolled back', { timeout }, async () => {
  const f = fixture();
  await f.denyRightWrite(true);
  await assert.rejects(f.claim(), { code: 'permission-denied' });
  assert.deepEqual(await f.dump(), { receipt: null, right: null });
  await f.denyRightWrite(false);
  assert.equal((await f.claim()).code, 'granted');
  assert.equal((await f.dump()).receipt.status, 'granted');
});

test('server rejects entitlement deletion: accompanying revoked status is rolled back', { timeout }, async () => {
  const f = fixture();
  assert.equal((await f.claim()).code, 'granted');
  await f.denyRightWrite(true);
  assert.deepEqual(await f.revoke(), { ok: false, code: 'reconciliation_unavailable' });
  const before = await f.dump();
  assert.equal(before.receipt.status, 'granted');
  assert.equal(before.right.tokenDigest, f.digest);
  await f.denyRightWrite(false);
  assert.deepEqual(await f.revoke(), { ok: true, code: 'revoked' });
  assert.deepEqual(await f.dump(), {
    receipt: { uid: f.uid, productId, entitlementId, status: 'revoked' }, right: null,
  });
  assert.equal((await f.revoke()).code, 'already_revoked');
  assert.equal((await f.claim()).code, 'receipt_conflict');
});

test('pregrant event persists a Firestore tombstone; a stale provider success cannot restore', { timeout }, async () => {
  const f = fixture();
  assert.equal((await f.revoke()).code, 'revoked_before_grant');
  assert.equal((await f.claim()).code, 'receipt_conflict');
  assert.deepEqual(await f.dump(), {
    receipt: { productId, entitlementId, status: 'revoked' }, right: null,
  });
});

test('simultaneous grant/revoke leaves a tombstone and no usable entitlement', { timeout }, async () => {
  const f = fixture();
  const [claim, revoke] = await Promise.all([f.claim(), f.revoke()]);
  assert.ok(['granted', 'receipt_conflict'].includes(claim.code), claim.code);
  assert.ok(['revoked_before_grant', 'revoked'].includes(revoke.code), revoke.code);
  assert.equal((await f.dump()).receipt.status, 'revoked');
  assert.equal((await f.dump()).right, null);
  assert.equal((await f.claim()).code, 'receipt_conflict');
});

test('even the own-account client cannot create or remove ledger rows under fixture boundary', { timeout }, async () => {
  const f = fixture();
  const owner = env.authenticatedContext(f.uid).firestore();
  await assert.rejects(setDoc(receiptRef(owner, f.digest), { status: 'granted' }), { code: 'permission-denied' });
  await assert.rejects(setDoc(rightRef(owner, f.uid, entitlementId), { productId }), { code: 'permission-denied' });
  assert.equal((await f.claim()).code, 'granted');
  assert.equal((await serverRead(rightRef(owner, f.uid, entitlementId))).productId, productId);
  await assert.rejects(deleteDoc(rightRef(owner, f.uid, entitlementId)), { code: 'permission-denied' });
  await assert.rejects(serverRead(receiptRef(owner, f.digest)), { code: 'permission-denied' });
});
