'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { generateKeyPairSync, sign } = require('node:crypto');
const { createAdMobKeySource } = require('./admob-keys.cjs');
const { createAdMobCallbackVerifier } = require('./admob-ssv.cjs');

const officialUrl = 'https://www.gstatic.com/admob/reward/verifier-keys.json';
const makePair = curve => generateKeyPairSync('ec', { namedCurve: curve || 'prime256v1' });
const keyEntry = (keyId, pair) => ({
  keyId, base64: pair.publicKey.export({ format: 'der', type: 'spki' }).toString('base64'),
});
const response = (...keys) => new Response(JSON.stringify({ keys }));
const pair = makePair();
const other = makePair();
const keys = [keyEntry(4294967294, pair), keyEntry(2, other)];

test('SSV verifies a signed structured event using the official-key response format', async () => {
  let requests = 0;
  const getKey = createAdMobKeySource({ fetchKeys: async (url, options) => {
    requests++;
    assert.equal(url, officialUrl);
    assert.equal(options.method, 'GET');
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal instanceof AbortSignal);
    return response(...keys);
  } });
  const verifier = createAdMobCallbackVerifier(getKey);
  const query = 'ad_network=5450213213286189855&ad_unit=5224354917&custom_data='
    + 'a'.repeat(32) + '&reward_amount=1&reward_item=boost&timestamp=1700000000000&transaction_id=trial_01';
  const signature = sign('sha256', Buffer.from(query), pair.privateKey).toString('base64url');
  const verified = await verifier(query + '&signature=' + signature + '&key_id=4294967294');
  assert.deepEqual(verified, {
    ticket: 'a'.repeat(32), transactionId: 'trial_01', adUnit: '5224354917',
    rewardItem: 'boost', rewardAmount: 1, occurredAt: 1700000000000,
  });
  assert.equal(requests, 1);
});

test('concurrent lookups share one load; unknown IDs cannot trigger refresh bursts', async () => {
  let requests = 0;
  let clock = 0;
  const getKey = createAdMobKeySource({ now: () => clock, fetchKeys: async () => {
    requests++;
    return response(...(requests === 1 ? keys : [keyEntry(3, other)]));
  } });
  const results = await Promise.all([getKey(4294967294), getKey(2), getKey(99), getKey(101)]);
  assert.equal(results[0].asymmetricKeyType, 'ec');
  assert.equal(results[1].asymmetricKeyType, 'ec');
  assert.deepEqual(results.slice(2), [null, null]);
  assert.equal(await getKey('2'), null);
  assert.equal(await getKey(98), null);
  assert.equal(requests, 1);
  clock += 30_000;
  assert.equal((await getKey(3)).asymmetricKeyType, 'ec');
  assert.equal(await getKey(2), null);
  assert.equal(requests, 2);
});

test('expired keys fail closed on temporary outage and recover after the retry interval', async () => {
  let requests = 0;
  let clock = 0;
  const getKey = createAdMobKeySource({ now: () => clock, fetchKeys: async () =>
    ++requests === 2 ? new Response('unavailable', { status: 503 }) : response(...keys),
  });
  assert.ok(await getKey(2));
  clock += 6 * 60 * 60 * 1000;
  await assert.rejects(getKey(2), /unavailable/);
  await assert.rejects(getKey(2), /unavailable/);
  assert.equal(requests, 2);
  clock += 30_000;
  assert.ok(await getKey(2));
  assert.equal(requests, 3);
});

test('rejects redirect and non-Google origins without accepting keys', async () => {
  for (const property of [{ redirected: true }, { url: 'https://example.com/keys.json' }]) {
    const getKey = createAdMobKeySource({ fetchKeys: async () => Object.assign({ status: 200 }, property) });
    await assert.rejects(getKey(2), /unavailable/);
  }
});

test('oversized body, malformed, non-P-256 and duplicate keys never populate the cache', async () => {
  const loaders = [
    () => new Response('a'.repeat(33000)),
    () => new Response('{not-json'),
    () => response(keyEntry(2, makePair('secp384r1'))),
    () => response(keys[1], keys[1]),
    () => response({ keyId: 2, base64: keys[1].base64.replace(/=+$/, '') + '=' }),
  ];
  for (const fetchKeys of loaders) await assert.rejects(createAdMobKeySource({ fetchKeys })(2));
});
