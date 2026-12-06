'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { generateKeyPairSync, sign } = require('node:crypto');
const { createAdMobCallbackVerifier } = require('./admob-ssv.cjs');

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const keyId = 3901585526;
const verifyCallback = createAdMobCallbackVerifier(async id => id === keyId ? publicKey : null);
const ticket = 'A'.repeat(32);
const payload = 'ad_network=4&ad_unit=12345&custom_data=' + ticket
  + '&reward_amount=1&reward_item=tower_speed&timestamp=1796576620000&transaction_id=test-receipt-18';
const signQuery = (value = payload) => value + '&signature='
  + sign('sha256', Buffer.from(value, 'ascii'), privateKey).toString('base64url') + '&key_id=' + keyId;

test('configured key verifies and normalizes a local signed provider fixture', async () => {
  assert.deepEqual(await verifyCallback(signQuery()), { ticket, adUnit: '12345',
    rewardAmount: 1, rewardItem: 'tower_speed', occurredAt: 1796576620000, transactionId: 'test-receipt-18' });
});
test('raw encoded bytes survive signature verification and decode once', async () => {
  const encoded = payload.replace('custom_data=A', 'custom_data=%41');
  assert.equal((await verifyCallback(signQuery(encoded))).ticket, ticket);
  assert.equal(await verifyCallback(signQuery(encoded).replace('%41', 'A')), null);
});
test('rejects missing, malformed, expired-source and duplicate signature fields before granting', async () => {
  const sample = signQuery();
  for (const query of [
    null, '?'+sample, payload, sample + '&more=1', sample + '&key_id=9',
    sample.replace('&signature=', '&signature=duplicate&signature='),
    sample.replace('key_id='+keyId, 'key_id=3'), sample.replace('reward_amount=1', 'reward_amount=2'),
    signQuery(payload + '&reward_item=other'), signQuery(payload.replace(ticket, '%FF')),
    signQuery(payload.replace('timestamp=1796576620000', 'timestamp=1e12')),
    signQuery(payload.replace('reward_amount=1', 'reward_amount=0')),
    signQuery(payload.replace('custom_data=', 'unexpected=')),
  ]) assert.equal(await verifyCallback(query), null);
});
test('trusted key service failure propagates for transport retry', async () => {
  const blocked = createAdMobCallbackVerifier(async () => { throw new Error('key service unavailable'); });
  await assert.rejects(blocked(signQuery()), /key service unavailable/);
});
