'use strict';

// Server-only domain core. No HTTP route, env defaults, SDK credentials or client bridge.
const { createHmac, timingSafeEqual } = require('node:crypto');

const PRODUCT_CATALOG = Object.freeze({
  lost_signal_season_01_premium: 'season.01.premium',
  lost_signal_remove_bottom_banner: 'ads.remove_bottom_banner',
});
const UID = /^[A-Za-z0-9_-]{1,128}$/;
const PACKAGE = /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/;
const TOKEN = /^[\u0021-\u007e]{1,4096}$/;
const HEX256 = /^[0-9a-f]{64}$/;
const own = (object, key) => Object.hasOwn(object, key);
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const denial = code => Object.freeze({ ok: false, code });

function sameBinding(received, expected) {
  return typeof received === 'string' && HEX256.test(received)
    && timingSafeEqual(Buffer.from(received, 'hex'), Buffer.from(expected, 'hex'));
}

/**
 * @typedef {{uid:string}} VerifiedIdentity
 * @typedef {{
 *   packageName:string,
 *   purchaseState:'PURCHASED'|'PENDING'|'CANCELLED'|'REFUNDED'|'UNKNOWN',
 *   acknowledged:boolean,
 *   accountBinding:string,
 *   testPurchase:boolean,
 *   policyStatus:'clear'|'blocked'|'unknown',
 *   lineItems:Array<{productId:string, kind:'permanent_buy', quantity:number, refundableQuantity:number, consumed:boolean}>
 * }} VerifiedPlayPurchase
 * @typedef {{uid:string, productId:string, entitlementId:string, status:'granted'|'revoked'}} Receipt
 * @typedef {{tokenDigest:string, productId:string}} Entitlement
 * @typedef {{
 *   getReceipt:(digest:string)=>Promise<Receipt|null>,
 *   getEntitlement:(uid:string, id:string)=>Promise<Entitlement|null>,
 *   createReceipt:(digest:string, receipt:Receipt)=>Promise<void>|void,
 *   createEntitlement:(uid:string, id:string, entitlement:Entitlement)=>Promise<void>|void
 * }} Transaction
 * @typedef {{
 *   packageName:string,
 *   bindingKey:Buffer,
 *   tokenDigestKey:Buffer,
 *   readIdentity:(credential:unknown)=>Promise<VerifiedIdentity|null>,
 *   verifyPlayPurchase:(input:{packageName:string,purchaseToken:string})=>Promise<VerifiedPlayPurchase|null>,
 *   runTransaction:(work:(tx:Transaction)=>Promise<object>)=>Promise<object>,
 *   testPurchases?:boolean
 * }} AuthorityConfig
 */

/** @param {AuthorityConfig} config */
function createPurchaseAuthority(config) {
  if (!isObject(config)) throw new TypeError('trusted purchase authority dependencies are required');
  const { packageName, bindingKey, tokenDigestKey, readIdentity, verifyPlayPurchase, runTransaction,
    testPurchases = false } = config;
  if (typeof packageName !== 'string' || packageName.length > 255 || !PACKAGE.test(packageName)
      || !Buffer.isBuffer(bindingKey) || bindingKey.length !== 32
      || !Buffer.isBuffer(tokenDigestKey) || tokenDigestKey.length !== 32
      || bindingKey.equals(tokenDigestKey)
      || [readIdentity, verifyPlayPurchase, runTransaction].some(fn => typeof fn !== 'function')
      || typeof testPurchases !== 'boolean') {
    throw new TypeError('invalid trusted purchase authority configuration');
  }
  const bindSecret = Buffer.from(bindingKey);
  const receiptSecret = Buffer.from(tokenDigestKey);
  const keyed = (key, label, value) => createHmac('sha256', key)
    .update(label).update('\0').update(packageName).update('\0').update(value).digest('hex');
  const bind = uid => keyed(bindSecret, 'lost-signal-play-account-v1', uid);

  async function uidFor(credential) {
    if (credential == null) return null;
    const identity = await readIdentity(credential);
    if (!isObject(identity) || typeof identity.uid !== 'string' || !UID.test(identity.uid)) return null;
    return identity.uid;
  }

  // Return only to the authenticated buyer before Play Billing launch. No PII.
  async function getAccountBinding(credential) {
    const uid = await uidFor(credential);
    return uid ? Object.freeze({ ok: true, accountBinding: bind(uid) }) : denial('sign_in_required');
  }

  /**
   * Re-query Play on every request, including duplicates; client fields other than
   * a token are never read. The verifier MUST use a package-scoped server API call.
   * @param {unknown} credential
   * @param {unknown} purchaseToken
   */
  async function claim(credential, purchaseToken) {
    const uid = await uidFor(credential);
    if (!uid) return denial('sign_in_required');
    if (typeof purchaseToken !== 'string' || !TOKEN.test(purchaseToken)) return denial('invalid_token');
    const v = await verifyPlayPurchase({ packageName, purchaseToken });
    // Only explicit PURCHASED is valid. An unrecognized API state is not a purchase.
    if (!isObject(v) || v.packageName !== packageName || v.purchaseState !== 'PURCHASED'
        || v.testPurchase !== testPurchases || typeof v.acknowledged !== 'boolean'
        || v.policyStatus !== 'clear'
        || !Array.isArray(v.lineItems) || v.lineItems.length !== 1) {
      return denial('purchase_not_eligible');
    }
    const line = v.lineItems[0];
    if (!isObject(line) || line.kind !== 'permanent_buy' || line.quantity !== 1
        || line.refundableQuantity !== 1 || line.consumed !== false
        || typeof line.productId !== 'string' || !own(PRODUCT_CATALOG, line.productId)) {
      return denial('purchase_not_eligible');
    }
    if (!sameBinding(v.accountBinding, bind(uid))) return denial('account_mismatch');
    const productId = line.productId;
    const entitlementId = PRODUCT_CATALOG[productId];
    const digest = keyed(receiptSecret, 'lost-signal-play-token-v1', purchaseToken);
    const acknowledgeRequired = !v.acknowledged;

    // Firestore can retry this callback. No Google call, notification or acknowledgement here.
    return runTransaction(async tx => {
      if (!isObject(tx) || ['getReceipt', 'getEntitlement', 'createReceipt', 'createEntitlement']
        .some(name => typeof tx[name] !== 'function')) {
        throw new TypeError('invalid purchase transaction adapter');
      }
      const existing = await tx.getReceipt(digest);
      if (existing !== null && (!isObject(existing) || existing.status !== 'granted'
          || existing.uid !== uid || existing.productId !== productId || existing.entitlementId !== entitlementId)) {
        return denial('receipt_conflict');
      }
      const right = await tx.getEntitlement(uid, entitlementId);
      if (existing !== null) {
        // A removed or inconsistent grant is never recreated from a repeated receipt.
        if (!isObject(right) || right.tokenDigest !== digest || right.productId !== productId) {
          return denial('entitlement_conflict');
        }
        return Object.freeze({ ok: true, code: 'already_granted', entitlementId, productId, acknowledgeRequired });
      }
      // A second charge for the same permanent right needs reconciliation, not silent acknowledgment.
      if (right !== null) return denial('already_owned');
      await tx.createReceipt(digest, { uid, productId, entitlementId, status: 'granted' });
      await tx.createEntitlement(uid, entitlementId, { tokenDigest: digest, productId });
      return Object.freeze({ ok: true, code: 'granted', entitlementId, productId, acknowledgeRequired });
    });
  }

  return Object.freeze({ getAccountBinding, claim });
}

module.exports = { createPurchaseAuthority, PRODUCT_CATALOG };
