'use strict';

// Server-only reconciliation core. No HTTP route, Play SDK, credentials, or I/O.
// Untrusted RTDN/client payloads are NOT revocation evidence. The injected
// provider adapter must authenticate provenance and re-query the authoritative
// package/token status (or verify the full void against the Voided Purchases API).
const { createHmac } = require('node:crypto');
const { PRODUCT_CATALOG } = require('./purchase-authority.cjs');
const PACKAGE = /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/;
const TOKEN = /^[\u0021-\u007e]{1,4096}$/;
const UID = /^[A-Za-z0-9_-]{1,128}$/;
const record = v => v !== null && typeof v === 'object'
  && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
const field = (v, k) => record(v) && Object.hasOwn(v, k) ? v[k] : undefined;
const result = (ok, code) => Object.freeze({ ok, code });

/**
 * readVerifiedRevocation(envelope): trusted service that returns
 * {packageName, purchaseToken, productId, testPurchase, finalState}
 * only for a final CANCELLED state or a full REFUNDED payment.
 * A partial/uncertain void, notification alone, expiry, or disconnect is not
 * enough. The reader must not log credentials, body or raw purchase token.
 * runTransaction must provide serializable read-before-write semantics and
 * must store receipt tombstones indefinitely (unless retention has a safe
 * reconciliation alternative). Configure the SAME key/package as claim(),
 * but separate storage and keys between staging and production.
 */
function createPlayRevocationReconciler(config) {
  if (!record(config)) throw new TypeError('trusted Play revocation dependencies are required');
  const { packageName, testPurchases, tokenDigestKey, readVerifiedRevocation, runTransaction } = config;
  if (typeof packageName !== 'string' || packageName.length > 255 || !PACKAGE.test(packageName)
    || typeof testPurchases !== 'boolean' || !Buffer.isBuffer(tokenDigestKey) || tokenDigestKey.length !== 32
    || typeof readVerifiedRevocation !== 'function' || typeof runTransaction !== 'function') {
    throw new TypeError('invalid trusted Play revocation configuration');
  }
  const key = Buffer.from(tokenDigestKey);
  // Must agree byte-for-byte with the server-only purchase-authority v1 receipt key.
  const digestToken = token => createHmac('sha256', key)
    .update('lost-signal-play-token-v1').update('\0').update(packageName).update('\0').update(token).digest('hex');

  return async function reconcile(envelope) {
    if (envelope == null) return result(false, 'unverified_revocation');
    let event;
    try {
      event = await readVerifiedRevocation(envelope);
    } catch (_) {
      // Source errors can include provider metadata and the token-bearing URL.
      return result(false, 'verification_unavailable');
    }
    const finalState = field(event, 'finalState');
    const token = field(event, 'purchaseToken');
    const productId = field(event, 'productId');
    if (field(event, 'packageName') !== packageName || field(event, 'testPurchase') !== testPurchases
      || !['CANCELLED', 'REFUNDED'].includes(finalState)
      || typeof token !== 'string' || !TOKEN.test(token)
      || typeof productId !== 'string' || !Object.hasOwn(PRODUCT_CATALOG, productId)) {
      return result(false, 'unverified_revocation');
    }
    const entitlementId = PRODUCT_CATALOG[productId], digest = digestToken(token);
    try {
      return await runTransaction(async tx => {
        if (!record(tx) || ['getReceipt', 'getEntitlement', 'createReceipt', 'replaceReceipt', 'removeEntitlement']
          .some(method => typeof tx[method] !== 'function')) {
          throw new TypeError('invalid purchase revocation transaction adapter');
        }
        const receipt = await tx.getReceipt(digest);
        const tombstone = { productId, entitlementId, status: 'revoked' };
        if (receipt === null) {
          // An eventually-consistent positive Play read must not grant after
          // the canceled event. Reserve the same receipt even before first grant.
          await tx.createReceipt(digest, tombstone);
          return result(true, 'revoked_before_grant');
        }
        const status = field(receipt, 'status');
        const uid = field(receipt, 'uid');
        if (field(receipt, 'productId') !== productId || field(receipt, 'entitlementId') !== entitlementId
          || !['granted', 'revoked'].includes(status)
          || (uid === undefined ? status !== 'revoked' : typeof uid !== 'string' || !UID.test(uid))) {
          return result(false, 'receipt_conflict');
        }
        // An early revocation has no authenticated owner yet.
        if (uid === undefined) return result(true, 'already_revoked');

        const right = await tx.getEntitlement(uid, entitlementId);
        const ownedByThisReceipt = field(right, 'tokenDigest') === digest
          && field(right, 'productId') === productId;
        if (status !== 'revoked') await tx.replaceReceipt(digest, { ...tombstone, uid });
        if (ownedByThisReceipt) {
          await tx.removeEntitlement(uid, entitlementId);
          return result(true, 'revoked');
        }
        if (right !== null) {
          // Preserve other/malformed rights. This receipt is tombstoned, but
          // manual reconciliation is required for the unrelated entitlement.
          return result(false, 'entitlement_conflict');
        }
        return result(true, status === 'revoked' ? 'already_revoked' : 'revoked');
      });
    } catch (_) {
      return result(false, 'reconciliation_unavailable');
    }
  };
}

module.exports = { createPlayRevocationReconciler };
