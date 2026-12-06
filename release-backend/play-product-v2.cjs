'use strict';

// Server-only boundary for authenticated Android Publisher ProductPurchaseV2 JSON.
// Sources: https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.productsv2
// https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.productsv2/getproductpurchasev2
// This file has no HTTP endpoint, SDK, credential, production transport or client bridge.
const { PRODUCT_CATALOG } = require('./purchase-authority.cjs');
const own = (v, key) => Object.hasOwn(v, key);
const record = v => v !== null && typeof v === 'object'
  && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
const PACKAGE = /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/;
const TOKEN = /^[\u0021-\u007e]{1,4096}$/;
const BINDING = /^[0-9a-f]{64}$/;
const OPTION = /^[a-z0-9][a-z0-9-]{0,62}$/;
const isPackage = v => typeof v === 'string' && v.length <= 255 && PACKAGE.test(v);
const isToken = v => typeof v === 'string' && TOKEN.test(v);
const field = (v, key) => record(v) && own(v, key) ? v[key] : undefined;

function playTimestampMatches(value) {
  // Google's server output is UTC-normalized, with 0/3/6/9 fraction digits.
  if (typeof value !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3}(?:\d{3}){0,2})?Z$/.test(value)) return false;
  const epoch = Date.parse(value);
  return Number.isFinite(epoch) && new Date(epoch).toISOString().slice(0, 19) === value.slice(0, 19);
}

function optionKey(productId, purchaseOptionId, offerId) {
  return [productId, purchaseOptionId, offerId ?? ''].join(':');
}

function compilePermanentOptions(options) {
  if (!Array.isArray(options) || options.length < 1 || options.length > 32) {
    throw new TypeError('trusted Play permanent purchase options are required');
  }
  const keys = new Set();
  for (const item of options) {
    const productId = field(item, 'productId');
    const purchaseOptionId = field(item, 'purchaseOptionId');
    const offerId = field(item, 'offerId'); // explicit null denotes the base option without an offer
    if (typeof productId !== 'string' || !own(PRODUCT_CATALOG, productId)
      || typeof purchaseOptionId !== 'string' || !OPTION.test(purchaseOptionId)
      || (offerId !== null && (typeof offerId !== 'string' || !OPTION.test(offerId)))) {
      throw new TypeError('invalid trusted Play purchase option');
    }
    const key = optionKey(productId, purchaseOptionId, offerId);
    if (keys.has(key)) throw new TypeError('duplicate trusted Play purchase option');
    keys.add(key);
  }
  return key => keys.has(key);
}

function normalizeEligible(raw, packageName, testPurchases, isPermanentOption) {
  if (field(field(raw, 'purchaseStateContext'), 'purchaseState') !== 'PURCHASED') return null;
  const purchaseCompletionTime = field(raw, 'purchaseCompletionTime');
  if (!playTimestampMatches(purchaseCompletionTime)) return null;
  const acknowledged = field(raw, 'acknowledgementState');
  if (acknowledged !== 'ACKNOWLEDGEMENT_STATE_PENDING'
    && acknowledged !== 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED') return null;
  const testPurchase = own(raw, 'testPurchaseContext');
  if (testPurchase !== testPurchases
    || (testPurchase && field(field(raw, 'testPurchaseContext'), 'fopType') !== 'TEST')) return null;
  const accountBinding = field(raw, 'obfuscatedExternalAccountId');
  if (typeof accountBinding !== 'string' || !BINDING.test(accountBinding)) return null;
  const lineItems = field(raw, 'productLineItem');
  if (!Array.isArray(lineItems) || lineItems.length !== 1) return null;
  const line = lineItems[0], details = field(line, 'productOfferDetails');
  const productId = field(line, 'productId');
  const purchaseOptionId = field(details, 'purchaseOptionId');
  if (!record(details) || own(details, 'rentOfferDetails') || own(details, 'preorderOfferDetails')
      || typeof productId !== 'string' || !own(PRODUCT_CATALOG, productId)
      || typeof purchaseOptionId !== 'string' || !OPTION.test(purchaseOptionId)
      || field(details, 'quantity') !== 1 || field(details, 'refundableQuantity') !== 1
      || field(details, 'consumptionState') !== 'CONSUMPTION_STATE_YET_TO_BE_CONSUMED') return null;
  const offerId = own(details, 'offerId') ? details.offerId : null;
  if ((own(details, 'offerId') && (typeof offerId !== 'string' || !OPTION.test(offerId)))
      || !isPermanentOption(optionKey(productId, purchaseOptionId, offerId))) return null;
  return {
    purchasedAt: purchaseCompletionTime,
    purchaseOptionId,
    offerId,
    purchase: Object.freeze({
      packageName, purchaseState: 'PURCHASED',
      acknowledged: acknowledged === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',
      accountBinding, testPurchase,
      lineItems: Object.freeze([Object.freeze({
        productId, kind: 'permanent_buy', quantity: 1, refundableQuantity: 1, consumed: false,
      })]),
    }),
  };
}

/**
 * Narrow adapter around a caller-supplied, already-authenticated Android
 * Publisher-compatible client. No SDK dependency, credentials or I/O of its own.
 * The real deployment must grant only the required application/scope access.
 */
function createAuthenticatedPlayV2Reader({ publisher, packageName } = {}) {
  const productsV2 = publisher?.purchases?.productsv2;
  const lookup = productsV2?.getproductpurchasev2;
  if (!isPackage(packageName) || typeof lookup !== 'function') {
    throw new TypeError('authenticated Play ProductPurchaseV2 client and fixed package are required');
  }
  return async function readProductPurchaseV2(input, { signal } = {}) {
    try {
      const token = field(input, 'token');
      if (field(input, 'packageName') !== packageName || !isToken(token)
          || !(signal instanceof AbortSignal) || signal.aborted) return null;
      const response = await lookup.call(productsV2, { packageName, token }, { signal, retry: false });
      if (signal.aborted || !Number.isInteger(response?.status) || response.status < 200
          || response.status >= 300 || !record(response.data)) return null;
      return response.data;
    } catch (_) {
      // Provider exceptions can contain the token-bearing request path.
      return null;
    }
  };
}

/**
 * Trusted dependencies:
 * - readProductPurchaseV2: call authenticated package-scoped getproductpurchasev2,
 *   same package/token and no request body; return raw response JSON data (not SDK envelope),
 *   or reject on any non-2xx. Must honor signal, never log request URI/token/response.
 * - readPolicyStatus: server-side risk/refund check, returning exactly 'clear' only for
 *   a verified, eligible transaction. ProductPurchaseV2 does not provide this decision.
 * Neither function is provided here; test stubs only. No default-allow risk policy.
 */
function createPlayPurchaseV2Verifier(config) {
  if (!record(config)) throw new TypeError('trusted Play verifier dependencies are required');
  const { packageName, testPurchases, permanentOptions, readProductPurchaseV2, readPolicyStatus,
    timeoutMs = 5000 } = config;
  if (!isPackage(packageName) || typeof testPurchases !== 'boolean'
      || typeof readProductPurchaseV2 !== 'function' || typeof readPolicyStatus !== 'function'
      || !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 15000) {
    throw new TypeError('invalid trusted Play verifier configuration');
  }
  const isPermanentOption = compilePermanentOptions(permanentOptions);
  return async function verifyPlayPurchase(input) {
    let timer;
    const controller = new AbortController();
    try {
      const purchaseToken = field(input, 'purchaseToken');
      if (field(input, 'packageName') !== packageName || !isToken(purchaseToken)) return null;
      const options = Object.freeze({ signal: controller.signal });
      const work = async () => {
        const data = await readProductPurchaseV2(Object.freeze({ packageName, token: purchaseToken }), options);
        if (controller.signal.aborted) return null;
        const normalized = normalizeEligible(data, packageName, testPurchases, isPermanentOption);
        if (normalized === null) return null;
        const policy = await readPolicyStatus(Object.freeze({
          packageName, purchaseToken, productId: normalized.purchase.lineItems[0].productId,
          purchaseOptionId: normalized.purchaseOptionId, offerId: normalized.offerId,
          purchasedAt: normalized.purchasedAt, testPurchase: normalized.purchase.testPurchase,
        }), options);
        return policy === 'clear' && !controller.signal.aborted
          ? Object.freeze({ ...normalized.purchase, policyStatus: 'clear' })
          : null;
      };
      const deadline = new Promise(resolve => {
        timer = setTimeout(() => {
          controller.abort();
          resolve(null);
        }, timeoutMs);
      });
      return await Promise.race([work(), deadline]);
    } catch (_) {
      // SDK errors can include the purchase token in the request URL. Never forward them.
      return null;
    } finally {
      clearTimeout(timer);
    }
  };
}

module.exports = { createAuthenticatedPlayV2Reader, createPlayPurchaseV2Verifier };
