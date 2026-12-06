'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createPurchaseAuthority } = require('./purchase-authority.cjs');
const { createAuthenticatedPlayV2Reader, createPlayPurchaseV2Verifier } = require('./play-product-v2.cjs');

const packageName = 'com.example.lostsignal';
const productId = 'lost_signal_season_01_premium';
const purchaseOptionId = 'base-purchase';
const accountBinding = 'a'.repeat(64);
const purchaseToken = 'fixture-only-play-token';
const complete = '2026-12-06T13:50:10.035342999Z';
const permanentOptions = [
  { productId, purchaseOptionId, offerId: null },
  { productId, purchaseOptionId, offerId: 'season-fixture' },
  { productId: 'lost_signal_remove_bottom_banner', purchaseOptionId: 'base-banner', offerId: null },
];
const input = { packageName, purchaseToken };
const make = () => ({
  purchaseStateContext: { purchaseState: 'PURCHASED' },
  purchaseCompletionTime: complete,
  acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING',
  obfuscatedExternalAccountId: accountBinding,
  productLineItem: [{
    productId, productOfferDetails: {
      purchaseOptionId, quantity: 1, refundableQuantity: 1,
      consumptionState: 'CONSUMPTION_STATE_YET_TO_BE_CONSUMED',
    },
  }],
});
const opts = overrides => ({
  packageName, permanentOptions, testPurchases: false,
  readProductPurchaseV2: async () => make(),
  readPolicyStatus: async () => 'clear', ...overrides,
});
const info = raw => raw.productLineItem[0].productOfferDetails;

test('reads fixed package and same token only, projects no order IDs or other payload fields', async () => {
  const calls = [];
  const raw = make();
  raw.orderId = 'fixture-internal-order';
  raw.regionCode = 'TR';
  raw.policyStatus = 'untrusted-provider-extra';
  const verify = createPlayPurchaseV2Verifier(opts({
    async readProductPurchaseV2(r, o) {
      calls.push(['lookup', r, o.signal]);
      return raw;
    },
    async readPolicyStatus(r, o) {
      calls.push(['policy', r, o.signal]);
      return 'clear';
    },
  }));
  const v = await verify({ ...input, policyStatus: 'clear', payload: {} });
  assert.deepEqual(v, {
    packageName, purchaseState: 'PURCHASED', accountBinding, acknowledged: false,
    testPurchase: false, policyStatus: 'clear',
    lineItems: [{ productId, kind: 'permanent_buy', quantity: 1, refundableQuantity: 1, consumed: false }],
  });
  assert.deepEqual(calls.map(([kind, r]) => [kind, r]), [
    ['lookup', { packageName, token: purchaseToken }],
    ['policy', { packageName, productId, purchaseToken, purchaseOptionId, offerId: null,
      purchasedAt: complete, testPurchase: false }],
  ]);
  assert.ok(calls.every(c => c[2] instanceof AbortSignal && !c[2].aborted));
  assert.equal(calls[0][2], calls[1][2]);
  assert.equal(JSON.stringify(v).includes(purchaseToken), false);
  assert.equal(JSON.stringify(v).includes(raw.orderId), false);
  assert.ok(Object.isFrozen(v) && Object.isFrozen(v.lineItems) && Object.isFrozen(v.lineItems[0]));
});

test('authenticated reader uses only Google ProductPurchaseV2 method, abort and JSON success', async () => {
  let count = 0;
  const controller = new AbortController();
  let status = 200, fail = false, body = make();
  const productsv2 = {
    async getproductpurchasev2(params, methodOptions) {
      count++;
      assert.equal(this, productsv2);
      assert.deepEqual(params, { packageName, token: purchaseToken });
      assert.deepEqual(methodOptions, { signal: controller.signal, retry: false });
      if (fail) throw new Error(purchaseToken);
      return { status, data: body };
    },
  };
  const read = createAuthenticatedPlayV2Reader({ publisher: { purchases: { productsv2 } }, packageName });
  const signal = { signal: controller.signal }, params = { packageName, token: purchaseToken };
  assert.equal(await read({ ...params, productId }, signal), body);
  assert.equal(await read(params), null);
  assert.equal(await read({ ...params, packageName: 'com.example.other' }, signal), null);
  assert.equal(count, 1);
  for (status of [undefined, '200', 302, 401, 429, 500]) assert.equal(await read(params, signal), null);
  status = 200;
  body = [];
  assert.equal(await read(params, signal), null);
  body = make();
  fail = true;
  assert.equal(await read(params, signal), null);
  controller.abort();
  assert.equal(await read(params, signal), null);
  assert.equal(count, 9);
  assert.throws(() => createAuthenticatedPlayV2Reader({ publisher: {}, packageName }), TypeError);
});

test('blank, other-package and invalid-length inputs never reach the trusted reader', async () => {
  let read = 0;
  const verify = createPlayPurchaseV2Verifier(opts({ async readProductPurchaseV2() { read++; return make(); } }));
  for (const i of [null, [], {}, Object.create(input), { ...input, packageName: 'com.example.other' },
    { ...input, purchaseToken: 'a'.repeat(4097) }, { ...input, purchaseToken: 'bad\ncharacter' },
    { ...input, purchaseToken: [] }]) assert.equal(await verify(i), null);
  assert.equal(read, 0);
});

test('trust configuration is mandatory and allowlist is copied at creation', async () => {
  for (const config of [undefined, opts({ packageName: 'app' }), opts({ testPurchases: undefined }),
    opts({ timeoutMs: 15001 }), opts({ readPolicyStatus: null }), opts({ readProductPurchaseV2: null }),
    opts({ permanentOptions: [] }), opts({ permanentOptions: [{ productId, purchaseOptionId }] }),
    opts({ permanentOptions: [...permanentOptions, permanentOptions[0]] }),
    opts({ permanentOptions: [{ productId: '__proto__', purchaseOptionId, offerId: null }] })]) {
    assert.throws(() => createPlayPurchaseV2Verifier(config), TypeError);
  }
  const list = [{ productId, purchaseOptionId, offerId: null }];
  const verify = createPlayPurchaseV2Verifier(opts({ permanentOptions: list }));
  list[0].purchaseOptionId = 'mutated';
  list.length = 0;
  assert.equal((await verify(input)).lineItems[0].productId, productId);
});

test('approved base / offer IDs and acknowledgement states are distinct', async () => {
  const raw = make(), verify = createPlayPurchaseV2Verifier(opts({ readProductPurchaseV2: async () => raw }));
  assert.equal((await verify(input)).acknowledged, false);
  raw.acknowledgementState = 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED';
  info(raw).offerId = 'season-fixture';
  assert.equal((await verify(input)).acknowledged, true);
  raw.productLineItem[0].productId = 'lost_signal_remove_bottom_banner';
  info(raw).purchaseOptionId = 'base-banner';
  delete info(raw).offerId;
  assert.equal((await verify(input)).lineItems[0].productId, 'lost_signal_remove_bottom_banner');
});

const rejected = [
  ['pending', r => r.purchaseStateContext.purchaseState = 'PENDING'],
  ['canceled', r => r.purchaseStateContext.purchaseState = 'CANCELLED'],
  ['future or unknown state', r => r.purchaseStateContext.purchaseState = 'FUTURE'],
  ['missing settled time', r => delete r.purchaseCompletionTime],
  ['impossible timestamp', r => r.purchaseCompletionTime = '2025-02-31T00:00:00Z'],
  ['unknown acknowledgement', r => r.acknowledgementState = 'ACKNOWLEDGEMENT_STATE_UNSPECIFIED'],
  ['legacy ack field', r => { delete r.acknowledgementState; r.acknowledged = true; }],
  ['missing account binding', r => delete r.obfuscatedExternalAccountId],
  ['unbound PII-looking account', r => r.obfuscatedExternalAccountId = 'person@example.net'],
  ['multiple line items', r => r.productLineItem.push(r.productLineItem[0])],
  ['empty line items', r => r.productLineItem.length = 0],
  ['legacy product ID', r => { r.productId = productId; delete r.productLineItem[0].productId; }],
  ['unsupported product', r => r.productLineItem[0].productId = 'unexpected'],
  ['missing offer details', r => delete r.productLineItem[0].productOfferDetails],
  ['missing purchase option', r => delete info(r).purchaseOptionId],
  ['unknown purchase option', r => info(r).purchaseOptionId = 'not-on-list'],
  ['unknown offer', r => info(r).offerId = 'not-on-list'],
  ['option ID does not match approved offer', r => { info(r).purchaseOptionId = 'different-option'; info(r).offerId = 'season-fixture'; }],
  ['explicit null offer', r => info(r).offerId = null],
  ['rental object', r => info(r).rentOfferDetails = {}],
  ['malformed rental object', r => info(r).rentOfferDetails = null],
  ['preorder object', r => info(r).preorderOfferDetails = { preorderReleaseTime: complete }],
  ['multiple quantity', r => info(r).quantity = 2],
  ['string quantity', r => info(r).quantity = '1'],
  ['fully refunded', r => info(r).refundableQuantity = 0],
  ['unknown refund state', r => delete info(r).refundableQuantity],
  ['already consumed', r => info(r).consumptionState = 'CONSUMPTION_STATE_CONSUMED'],
  ['unknown consumption state', r => delete info(r).consumptionState],
];
for (const [name, corrupt] of rejected) test('closed: ' + name, async () => {
  const raw = make();
  corrupt(raw);
  let policyCalls = 0;
  const verify = createPlayPurchaseV2Verifier(opts({ readProductPurchaseV2: async () => raw,
    readPolicyStatus: async () => { policyCalls++; return 'clear'; } }));
  assert.equal(await verify(input), null);
  assert.equal(policyCalls, 0);
});

test('test card context never reaches production; production does not reach staging', async () => {
  const raw = make(), readProductPurchaseV2 = async () => raw;
  const prod = createPlayPurchaseV2Verifier(opts({ readProductPurchaseV2 }));
  const stage = createPlayPurchaseV2Verifier(opts({ readProductPurchaseV2, testPurchases: true }));
  assert.equal((await prod(input)).testPurchase, false);
  assert.equal(await stage(input), null);
  raw.testPurchaseContext = { fopType: 'TEST' };
  assert.equal(await prod(input), null);
  assert.equal((await stage(input)).testPurchase, true);
  for (const malformed of [null, {}, { fopType: 'FOP_TYPE_UNSPECIFIED' }]) {
    raw.testPurchaseContext = malformed;
    assert.equal(await prod(input), null);
    assert.equal(await stage(input), null);
  }
});

test('provider body cannot self-declare policy clear, and transport rejection never surfaces a token', async () => {
  const raw = { ...make(), policyStatus: 'clear' };
  const readProductPurchaseV2 = async () => raw;
  for (const policy of ['blocked', 'unknown', 'CLEAR', true, undefined]) {
    const verify = createPlayPurchaseV2Verifier(opts({ readProductPurchaseV2, readPolicyStatus: async () => policy }));
    assert.equal(await verify(input), null);
  }
  const failing = async () => { throw new Error('secret in upstream diagnostic: ' + purchaseToken); };
  for (const overrides of [{ readProductPurchaseV2: failing }, { readPolicyStatus: failing },
    { readProductPurchaseV2: async () => undefined }, { readProductPurchaseV2: async () => ({ data: raw }) }]) {
    assert.equal(await createPlayPurchaseV2Verifier(opts(overrides))(input), null);
  }
});

test('bound deadline aborts stuck Play reads and risk checks independently', async () => {
  for (const key of ['readProductPurchaseV2', 'readPolicyStatus']) {
    let observedAbort = false, policyCalls = 0;
    const verify = createPlayPurchaseV2Verifier(opts({
      timeoutMs: 20, readPolicyStatus: async () => { policyCalls++; return 'clear'; },
      [key]: async (_params, { signal }) => new Promise(resolve => {
        signal.addEventListener('abort', () => { observedAbort = true; resolve(make()); });
      }),
    }));
    assert.equal(await verify(input), null);
    assert.equal(observedAbort, true);
    assert.equal(policyCalls, 0);
  }
});

test('actual authority accepts correct binding once and re-queries on restore and refund', async () => {
  const receipts = new Map(), rights = new Map();
  const raw = make();
  let readCalls = 0;
  const authority = createPurchaseAuthority({
    packageName, bindingKey: Buffer.alloc(32, 1), tokenDigestKey: Buffer.alloc(32, 2),
    readIdentity: async id => ({ uid: id }),
    verifyPlayPurchase: createPlayPurchaseV2Verifier(opts({
      readProductPurchaseV2: async () => { readCalls++; return raw; },
    })),
    runTransaction: fn => fn({
      getReceipt: digest => receipts.get(digest) ?? null,
      getEntitlement: (uid, id) => rights.get(uid + ':' + id) ?? null,
      createReceipt: (digest, r) => receipts.set(digest, r),
      createEntitlement: (uid, id, right) => rights.set(uid + ':' + id, right),
    }),
  });
  raw.obfuscatedExternalAccountId = (await authority.getAccountBinding('player-account')).accountBinding;
  assert.equal((await authority.claim('different-account', purchaseToken)).code, 'account_mismatch');
  assert.equal(receipts.size, 0);
  assert.equal((await authority.claim('player-account', purchaseToken)).code, 'granted');
  assert.equal((await authority.claim('player-account', purchaseToken)).code, 'already_granted');
  info(raw).refundableQuantity = 0;
  assert.equal((await authority.claim('player-account', purchaseToken)).code, 'purchase_not_eligible');
  assert.equal(readCalls, 4);
  assert.equal(receipts.size, 1);
  assert.equal(rights.size, 1); // Post-grant revocation is not implemented by the read adapter.
  assert.equal(JSON.stringify([...receipts]).includes(purchaseToken), false);
});
