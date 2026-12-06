'use strict';

const { createPublicKey } = require('node:crypto');

const KEY_URL = 'https://www.gstatic.com/admob/reward/verifier-keys.json';
const TTL_MS = 6 * 60 * 60 * 1000; // Google permits no more than 24 hours.
const REFRESH_FLOOR_MS = 30_000;
const MAX_BODY = 32 * 1024;
const validId = id => Number.isSafeInteger(id) && id > 0 && id <= 0xffffffff;

async function readBounded(response) {
  const reader = response.body?.getReader();
  if (!reader || Number(response.headers.get('content-length')) > MAX_BODY) {
    if (reader) await reader.cancel();
    throw new Error('Unexpected AdMob key response size');
  }
  const chunks = [];
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(chunks, bytes).toString('utf8');
      bytes += value.byteLength;
      if (bytes > MAX_BODY) {
        await reader.cancel();
        throw new Error('Unexpected AdMob key response size');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
}

function parseKeys(json) {
  const { keys } = JSON.parse(json);
  if (!Array.isArray(keys) || keys.length < 1 || keys.length > 32) throw new Error('Invalid AdMob key set');
  const parsed = new Map();
  for (const { keyId, base64 } of keys) {
    if (!validId(keyId) || parsed.has(keyId) || typeof base64 !== 'string'
        || base64.length > 256 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
      throw new Error('Invalid AdMob public key');
    }
    const der = Buffer.from(base64, 'base64');
    if (der.toString('base64') !== base64) throw new Error('Invalid AdMob public key encoding');
    const key = createPublicKey({ key: der, format: 'der', type: 'spki' });
    if (key.asymmetricKeyType !== 'ec' || key.asymmetricKeyDetails?.namedCurve !== 'prime256v1') {
      throw new Error('Unexpected AdMob public key type');
    }
    parsed.set(keyId, key);
  }
  return parsed;
}

// Server-only key resolver. The callback's key ID never controls the endpoint.
// Unknown IDs can prompt a bounded refresh; no stale key can verify callbacks.
function createAdMobKeySource({ fetchKeys = globalThis.fetch, now = Date.now } = {}) {
  if (typeof fetchKeys !== 'function' || typeof now !== 'function') throw new TypeError('Invalid AdMob key source');
  let cache = new Map();
  let freshUntil = -1;
  let lastAttempt = -Infinity;
  let pending = null;
  let lastError = null;

  return async function getTrustedKey(keyId) {
    if (!validId(keyId)) return null;
    const time = now();
    const hasFreshKey = () => now() < freshUntil && cache.has(keyId);
    if (hasFreshKey()) return cache.get(keyId);
    if (!pending && time - lastAttempt >= REFRESH_FLOOR_MS) {
      lastAttempt = time;
      pending = Promise.resolve().then(async () => {
        const response = await fetchKeys(KEY_URL, {
          method: 'GET', headers: { Accept: 'application/json' },
          redirect: 'error', signal: AbortSignal.timeout(3500),
        });
        if (response.status !== 200 || response.redirected || (response.url && response.url !== KEY_URL)) {
          throw new Error('AdMob key service unavailable');
        }
        cache = parseKeys(await readBounded(response));
        freshUntil = now() + TTL_MS;
        lastError = null;
      }).catch(error => {
        lastError = error;
        throw error;
      }).finally(() => { pending = null; });
    }
    if (pending) await pending;
    else if (lastError) throw lastError;
    return hasFreshKey() ? cache.get(keyId) : null;
  };
}

module.exports = { createAdMobKeySource };
