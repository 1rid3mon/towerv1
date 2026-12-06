'use strict';

const { KeyObject, verify } = require('node:crypto');
const DECIMAL = /^(0|[1-9][0-9]{0,15})$/;
const STRING_ID = /^[A-Za-z0-9_-]{1,256}$/;
const TRUSTED_FIELDS = new Set(['ad_network', 'ad_unit', 'custom_data', 'reward_amount',
  'reward_item', 'timestamp', 'transaction_id', 'user_id']);

function safeInteger(value) {
  if (typeof value !== 'string' || !DECIMAL.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

// Google AdMob SSV, SHA-256 ECDSA/DER. No network, route, or embedded trust root.
// getTrustedKey is provided by the server and must use Google's fixed key source.
// The caller must supply the original query, without '?' or URLSearchParams rewriting.
function createAdMobCallbackVerifier(getTrustedKey) {
  if (typeof getTrustedKey !== 'function') throw new TypeError('trusted AdMob public key source required');
  return async function verifyCallback(rawQuery) {
    if (typeof rawQuery !== 'string' || rawQuery.length > 4096
        || !/^[\x21-\x7e]+$/.test(rawQuery) || /[?#]/.test(rawQuery)) return null;
    const fields = rawQuery.split('&');
    if (fields.length < 8 || fields.length > TRUSTED_FIELDS.size + 2) return null;
    const suffixKey = /^key_id=([1-9][0-9]{0,9})$/.exec(fields.pop());
    const suffixSignature = /^signature=([A-Za-z0-9_-]{32,128}={0,2})$/.exec(fields.pop());
    if (!suffixKey || !suffixSignature) return null;
    const keyId = safeInteger(suffixKey[1]);
    if (keyId === null || keyId > 0xffffffff) return null;
    const signature = Buffer.from(suffixSignature[1], 'base64url');
    if (signature.toString('base64url') !== suffixSignature[1].replace(/=+$/, '')) return null;
    const values = new Map();
    for (const field of fields) {
      const i = field.indexOf('=');
      const name = field.slice(0, i);
      if (i < 1 || !TRUSTED_FIELDS.has(name) || values.has(name)) return null;
      // Decode only once for normalized values; the signed bytes below are untouched.
      try { values.set(name, decodeURIComponent(field.slice(i + 1))); }
      catch { return null; }
    }
    const ticket = values.get('custom_data');
    const transactionId = values.get('transaction_id');
    const adUnit = values.get('ad_unit');
    const rewardItem = values.get('reward_item');
    const rewardAmount = safeInteger(values.get('reward_amount'));
    const occurredAt = safeInteger(values.get('timestamp'));
    if (typeof ticket !== 'string' || !/^[A-Za-z0-9_-]{32}$/.test(ticket)
        || !STRING_ID.test(transactionId ?? '') || !STRING_ID.test(adUnit ?? '')
        || !STRING_ID.test(rewardItem ?? '') || rewardAmount === null || rewardAmount < 1
        || occurredAt === null || occurredAt < 1) return null;
    // Key lookup failures propagate: a deployed transport can retry transient outages.
    const key = await getTrustedKey(keyId);
    if (!(key instanceof KeyObject) || key.type !== 'public' || key.asymmetricKeyType !== 'ec'
        || key.asymmetricKeyDetails?.namedCurve !== 'prime256v1') return null;
    if (!verify('sha256', Buffer.from(fields.join('&'), 'ascii'), { key, dsaEncoding: 'der' }, signature)) return null;
    return Object.freeze({ ticket, transactionId, adUnit, rewardItem, rewardAmount, occurredAt });
  };
}

module.exports = { createAdMobCallbackVerifier };
