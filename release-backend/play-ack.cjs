'use strict';

// Offline worker domain. Only a privileged queue worker can invoke runNext;
// the game/client never supplies a job, lease, clock, status or token reference.
// https://developer.android.com/google/play/billing/lifecycle/one-time
const { createHmac, timingSafeEqual } = require('node:crypto');
const { PRODUCT_CATALOG } = require('./purchase-authority.cjs');
const PACKAGE = /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/;
const TOKEN = /^[\u0021-\u007e]{1,4096}$/;
const OPAQUE = /^[A-Za-z0-9_-]{1,128}$/;
const HASH = /^[0-9a-f]{64}$/;
const DAY_MS = 86400000;
const MAX_AGE_MS = 3 * DAY_MS;
const MAX_ATTEMPTS = 8;
const validTime = n => Number.isSafeInteger(n) && n >= 0;
const record = v => v !== null && typeof v === 'object'
  && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
const field = (v, k) => record(v) && Object.hasOwn(v, k) ? v[k] : undefined;
const answer = (code, ok = false) => Object.freeze({ ok, code });

/**
 * All dependencies are privileged server interfaces, never supplied by clients:
 * - takeDueJob(nowMs, leaseMs): atomic due-only claim, counts each lease as a
 *   completed attempt or increments attempt on acquisition, returns a 1-based
 *   attempt, a unique lease ID/leaseUntilMs, and trusted job metadata. Reject
 *   leases after expiry or exhaustion even if a previous worker crashed.
 * - readGrant(snapshot selector, {signal}): authoritative paired receipt/right
 *   snapshot attributable to the exact digest on the given package & environment.
 * - resolveToken(opaque ref context, {signal}): restricted encrypted short-lived
 *   secret read. Reconcile accepted/unknown-ack results via receipt digest; the
 *   queue never stores the actual Play token. Retire expired refs separately.
 * - acknowledgeIfPurchased(input, {signal}): authenticated package-scoped Play
 *   read/check plus acknowledgement, idempotent by Play token. Distinguish verified
 *   already-acknowledged from unconfirmed errors. Void/canceled is NOT success.
 * - settleLease(update): atomically require still-owned, live lease and return
 *   exactly true if applied. Acknowledge and settlement cannot be one transaction;
 *   after a crash the next worker must re-query the upstream acknowledgement state.
 *
 * Configure the same package/digest key/ledger as claim and revocation, with
 * isolated production vs staging keys, queue/storage and provider settings.
 * A trusted enqueue mechanism (not implemented here) uses the verified Play
 * completion time and environment-specific deadline (test windows are shorter)
 * and only queues after atomic grant commits. Needs an outbox/reconciliation
 * strategy for failure between grant and enqueue; never rely on the client.
 */
function createPlayAckWorker(config) {
  if (!record(config)) throw new TypeError('trusted Play acknowledge dependencies are required');
  const {
    packageName, testPurchases, tokenDigestKey, takeDueJob, readGrant, resolveToken,
    acknowledgeIfPurchased, settleLease, clock = Date.now, providerTimeoutMs = 5000,
  } = config;
  if (typeof packageName !== 'string' || packageName.length > 255 || !PACKAGE.test(packageName)
    || typeof testPurchases !== 'boolean' || !Buffer.isBuffer(tokenDigestKey) || tokenDigestKey.length !== 32
    || [takeDueJob, readGrant, resolveToken, acknowledgeIfPurchased, settleLease, clock]
      .some(fn => typeof fn !== 'function')
    || !Number.isInteger(providerTimeoutMs) || providerTimeoutMs < 1 || providerTimeoutMs > 15000) {
    throw new TypeError('invalid trusted Play acknowledge configuration');
  }
  const key = Buffer.from(tokenDigestKey);
  function matchesDigest(token, digest) {
    if (typeof token !== 'string' || !TOKEN.test(token)) return false;
    const actual = createHmac('sha256', key).update('lost-signal-play-token-v1').update('\0')
      .update(packageName).update('\0').update(token).digest();
    return timingSafeEqual(actual, Buffer.from(digest, 'hex'));
  }
  const leaseMs = providerTimeoutMs + 15000;
  const now = () => {
    try { return clock(); }
    catch (_) { return undefined; }
  };
  async function finalize(job, outcome, reason, nextAttemptAtMs) {
    try {
      const nowMs = now();
      if (!validTime(nowMs)) return answer('settlement_uncertain');
      const update = {
        id: job.id, leaseId: job.leaseId, outcome, reason, nowMs,
        ...(nextAttemptAtMs === undefined ? {} : { nextAttemptAtMs }),
      };
      if (await settleLease(Object.freeze(update)) !== true) return answer('settlement_uncertain');
      return answer(reason, outcome === 'succeeded');
    } catch (_) {
      return answer('settlement_uncertain');
    }
  }
  async function retry(job, reason) {
    const nowMs = now();
    const nextAttemptAtMs = nowMs + Math.min(3600000, 15000 * (2 ** (job.attempt - 1)));
    // No late acknowledgement and no infinite retry. Recovery after exhaustion
    // is a privileged reconciliation workflow, not raw input from a device.
    if (!validTime(nowMs) || !validTime(nextAttemptAtMs) || job.attempt >= MAX_ATTEMPTS
      || nextAttemptAtMs + providerTimeoutMs >= job.expiresAtMs) {
      return finalize(job, 'dead', 'retry_budget_exhausted');
    }
    return finalize(job, 'retry', reason, nextAttemptAtMs);
  }

  async function providerStep(job, signal) {
    const { tokenRef, tokenDigest, productId } = job;
    const token = await resolveToken(Object.freeze({ packageName, testPurchases, tokenRef, tokenDigest }), { signal });
    if (signal.aborted) return 'RETRY';
    if (token == null) return 'TOKEN_UNAVAILABLE';
    if (!matchesDigest(token, tokenDigest)) return 'TOKEN_CONFLICT';
    const id = PRODUCT_CATALOG[productId];
    const snapshot = await readGrant(Object.freeze({
      packageName, testPurchases, tokenDigest, productId, entitlementId: id,
    }), { signal });
    if (signal.aborted) return 'RETRY';
    if (!record(snapshot)) return 'RETRY';
    const receipt = field(snapshot, 'receipt'), entitlement = field(snapshot, 'entitlement');
    if (receipt === null || field(receipt, 'status') === 'revoked' || entitlement === null) return 'GRANT_ABSENT';
    const uid = field(receipt, 'uid');
    if (field(receipt, 'status') !== 'granted' || field(receipt, 'productId') !== productId
      || field(receipt, 'entitlementId') !== id || typeof uid !== 'string' || !OPAQUE.test(uid)
      || field(entitlement, 'tokenDigest') !== tokenDigest || field(entitlement, 'productId') !== productId) {
      return 'GRANT_CONFLICT';
    }
    const nowMs = now();
    if (!validTime(nowMs) || nowMs >= Math.min(job.leaseUntilMs, job.expiresAtMs)) return 'EXPIRED';
    return acknowledgeIfPurchased(Object.freeze({
      packageName, testPurchases, purchaseToken: token, productId,
    }), { signal });
  }

  async function runNext() {
    let job, nowMs;
    try {
      nowMs = now();
      if (!validTime(nowMs)) return answer('queue_unavailable');
      job = await takeDueJob(Object.freeze({ nowMs, leaseMs, maxAttempts: MAX_ATTEMPTS }));
    } catch (_) {
      return answer('queue_unavailable');
    }
    if (job === null) return answer('idle', true);
    const id = field(job, 'id'), leaseId = field(job, 'leaseId');
    if (typeof id !== 'string' || !OPAQUE.test(id) || typeof leaseId !== 'string' || !OPAQUE.test(leaseId)) {
      return answer('invalid_lease');
    }
    // Snapshot relevant fields before any await. In particular never return or
    // persist stray plaintext payload fields an adapter accidentally supplied.
    nowMs = now();
    if (!validTime(nowMs)) return answer('queue_unavailable');
    job = Object.freeze(Object.fromEntries(['id', 'leaseId', 'leaseUntilMs', 'packageName',
      'testPurchase', 'attempt', 'tokenRef', 'tokenDigest', 'productId',
      'purchaseCompletedAtMs', 'expiresAtMs'].map(name => [name, field(job, name)])));
    if (job.packageName !== packageName || job.testPurchase !== testPurchases
      || typeof job.productId !== 'string' || !Object.hasOwn(PRODUCT_CATALOG, job.productId)
      || !Number.isInteger(job.attempt) || job.attempt < 1 || job.attempt > MAX_ATTEMPTS
      || typeof job.tokenRef !== 'string' || !OPAQUE.test(job.tokenRef)
      || typeof job.tokenDigest !== 'string' || !HASH.test(job.tokenDigest)
      || !validTime(job.purchaseCompletedAtMs) || job.purchaseCompletedAtMs > nowMs
      || !validTime(job.expiresAtMs) || job.expiresAtMs <= job.purchaseCompletedAtMs
      || job.expiresAtMs - job.purchaseCompletedAtMs > MAX_AGE_MS
      || !validTime(job.leaseUntilMs)) return finalize(job, 'dead', 'invalid_ack_job');

    nowMs = now();
    if (!validTime(nowMs)) return answer('queue_unavailable');
    if (job.expiresAtMs <= nowMs + providerTimeoutMs) return finalize(job, 'dead', 'job_expired');
    if (job.leaseUntilMs <= nowMs + providerTimeoutMs) return answer('insufficient_lease');
    const controller = new AbortController();
    let timer;
    let upstream;
    try {
      const stop = new Promise(resolve => {
        timer = setTimeout(() => { controller.abort(); resolve('RETRY'); }, providerTimeoutMs);
      });
      upstream = await Promise.race([providerStep(job, controller.signal), stop]);
      if (controller.signal.aborted) upstream = 'RETRY';
    } catch (_) {
      // Provider/secret SDK exceptions can contain sensitive request URLs.
      upstream = 'RETRY';
    } finally {
      clearTimeout(timer);
    }
    switch (upstream) {
      case 'ACKNOWLEDGED': return finalize(job, 'succeeded', 'acknowledged');
      case 'ALREADY_ACKNOWLEDGED': return finalize(job, 'succeeded', 'already_acknowledged');
      case 'GRANT_ABSENT': return finalize(job, 'no_ack', 'grant_absent');
      case 'NOT_PURCHASED': return finalize(job, 'no_ack', 'provider_not_purchased');
      case 'GRANT_CONFLICT': return finalize(job, 'dead', 'grant_conflict');
      case 'TOKEN_CONFLICT': return finalize(job, 'dead', 'token_conflict');
      case 'EXPIRED': return finalize(job, 'dead', 'job_expired');
      case 'PERMANENT_FAILURE': return finalize(job, 'dead', 'provider_rejected');
      case 'TOKEN_UNAVAILABLE': return retry(job, 'token_unavailable');
      default: return retry(job, 'provider_retry');
    }
  }
  return Object.freeze({ runNext });
}

module.exports = { createPlayAckWorker, MAX_ATTEMPTS };
