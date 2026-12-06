'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { generateKeyPairSync, sign } = require('node:crypto');
const { createAdMobCallbackVerifier } = require('./admob-ssv.cjs');
const { createRewardedAuthority } = require('./rewarded-authority.cjs');

function fixture(verifyCallback = async input => input?.fixtureVerified ? input : null) {
  let time = 1_000_000;
  let fail = false;
  const initial = { tickets: {}, receipts: {}, grants: {} };
  let db = initial;
  let tail = Promise.resolve();
  const auth = createRewardedAuthority({
    adUnit: 'fixture-unit', rewardItem: 'speed', rewardAmount: 1,
    readIdentity: async credential => credential === 'signed' ? { uid: 'kerem-fixture' } : null,
    verifyCallback,
    now: () => time,
    runTransaction: work => {
      const next = tail.then(async () => {
        const s = structuredClone(db);
        const result = await work({
          createTicket: (id, item) => { assert(!Object.hasOwn(s.tickets, id)); s.tickets[id] = item; },
          getTicket: id => Object.hasOwn(s.tickets, id) ? s.tickets[id] : null,
          markUsed: (id, txid) => { s.tickets[id].usedBy = txid; },
          getReceipt: id => Object.hasOwn(s.receipts, id) ? s.receipts[id] : null,
          createReceipt: (id, receipt) => { s.receipts[id] = receipt; },
          createGrant: (id, grant) => {
            if (fail) throw new Error('fixture storage failure');
            s.grants[id] = grant;
          },
        });
        db = s;
        return result;
      });
      tail = next.catch(() => {});
      return next;
    },
  });
  const issue = () => auth.issue('signed');
  const event = (ticket, changes) => ({
    fixtureVerified: true, ticket, transactionId: 'txn1', adUnit: 'fixture-unit',
    rewardItem: 'speed', rewardAmount: 1, occurredAt: time, ...changes,
  });
  return { auth, issue, event, advance: n => { time += n; }, fail: x => { fail = x; }, snapshot: () => structuredClone(db) };
}

test('only signed account can request an opaque ticket', async () => {
  const f = fixture();
  assert.deepEqual(await f.auth.issue('guest'), { ok: false, code: 'unauthenticated' });
  const a = await f.issue();
  const b = await f.issue();
  assert.match(a.ticket, /^[A-Za-z0-9_-]{32}$/);
  assert.notEqual(a.ticket, b.ticket);
  assert(!JSON.stringify(a).includes('kerem-fixture'));
});

test('a verified completion grants a bounded unranked perk to the ticket owner', async () => {
  const f = fixture();
  const { ticket } = await f.issue();
  assert.deepEqual(await f.auth.grant(f.event(ticket)), { ok: true, duplicate: false });
  assert.deepEqual(f.snapshot().grants.txn1,
    { uid: 'kerem-fixture', id: 'tower_fire_rate', multiplier: 2, activeBattleMs: 30_000, ranked: false });
});

test('missing, cancelled or unverified callback never grants', async () => {
  const f = fixture();
  const { ticket } = await f.issue();
  for (const event of [null, { status: 'cancelled' }, f.event(ticket, { fixtureVerified: false })]) {
    assert.deepEqual(await f.auth.grant(event), { ok: false, code: 'unverified' });
  }
  assert.deepEqual(f.snapshot().grants, {});
});

test('unexpected provider unit, item or amount does not consume the ticket', async () => {
  const f = fixture();
  const { ticket } = await f.issue();
  for (const changes of [{ adUnit: 'other' }, { rewardItem: 'crystals' }, { rewardAmount: 2 }]) {
    assert.deepEqual(await f.auth.grant(f.event(ticket, changes)), { ok: false, code: 'unexpected-reward' });
  }
  assert.equal(f.snapshot().tickets[ticket].usedBy, null);
});

test('expired, unknown or implausibly timed completions grant nothing', async () => {
  const f = fixture();
  const { ticket, expiresAt } = await f.issue();
  for (const e of [f.event('x'.repeat(32)), f.event(ticket, { occurredAt: 999_999 }),
    f.event(ticket, { occurredAt: 1_030_001 })]) {
    assert.equal((await f.auth.grant(e)).ok, false);
  }
  f.advance(900_000);
  assert.equal((await f.auth.grant(f.event(ticket, { occurredAt: expiresAt - 1 }))).ok, false);
  assert.deepEqual(f.snapshot().grants, {});
});

test('concurrent duplicate notices are idempotent even after ticket expiration', async () => {
  const f = fixture();
  const { ticket } = await f.issue();
  const event = f.event(ticket);
  const results = await Promise.all([f.auth.grant(event), f.auth.grant(event)]);
  assert.equal(results.filter(x => x.ok && !x.duplicate).length, 1);
  assert.equal(results.filter(x => x.ok && x.duplicate).length, 1);
  f.advance(900_000);
  assert.deepEqual(await f.auth.grant(event), { ok: true, duplicate: true });
  assert.equal(Object.keys(f.snapshot().grants).length, 1);
});

test('two legitimate completion IDs cannot consume the same ticket twice', async () => {
  const f = fixture();
  const { ticket } = await f.issue();
  const results = await Promise.all([f.auth.grant(f.event(ticket)), f.auth.grant(f.event(ticket, { transactionId: 'txn2' }))]);
  assert.equal(results.filter(x => x.ok).length, 1);
  assert.equal(Object.keys(f.snapshot().grants).length, 1);
});

test('an existing provider receipt cannot be attributed to a second ticket', async () => {
  const f = fixture();
  const a = await f.issue();
  const b = await f.issue();
  await f.auth.grant(f.event(a.ticket));
  assert.deepEqual(await f.auth.grant(f.event(b.ticket)), { ok: false, code: 'receipt-conflict' });
  assert.equal(f.snapshot().tickets[b.ticket].usedBy, null);
});

test('failed grant storage rolls back consumption and a retry is safe', async () => {
  const f = fixture();
  const { ticket } = await f.issue();
  const before = f.snapshot();
  f.fail(true);
  await assert.rejects(f.auth.grant(f.event(ticket)), /storage failure/);
  assert.deepEqual(f.snapshot(), before);
  f.fail(false);
  assert.deepEqual(await f.auth.grant(f.event(ticket)), { ok: true, duplicate: false });
});


test('signed provider wire fixture reaches the actual reward gate exactly once', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const f = fixture(createAdMobCallbackVerifier(async kid => kid === 7 ? publicKey : null));
  const { ticket } = await f.issue();
  const message = `ad_network=1&ad_unit=fixture-unit&custom_data=${ticket}&reward_amount=1&reward_item=speed&timestamp=1000000&transaction_id=txn1`;
  const signed = message + '&signature=' + sign('sha256', Buffer.from(message), privateKey).toString('base64url') + '&key_id=7';
  assert.deepEqual(await f.auth.grant(signed.replace('=speed', '=crystal')), { ok: false, code: 'unverified' });
  assert.equal(f.snapshot().tickets[ticket].usedBy, null);
  const results = await Promise.all([f.auth.grant(signed), f.auth.grant(signed)]);
  assert.deepEqual(results, [{ ok: true, duplicate: false }, { ok: true, duplicate: true }]);
  assert.equal(Object.keys(f.snapshot().grants).length, 1);
  assert.equal(f.snapshot().grants.txn1.ranked, false);
});
