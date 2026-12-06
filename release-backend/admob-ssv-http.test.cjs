'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { generateKeyPairSync, sign } = require('node:crypto');
const { createAdMobSsvHandler } = require('./admob-ssv-http.cjs');
const { createAdMobCallbackVerifier } = require('./admob-ssv.cjs');
const { createRewardedAuthority } = require('./rewarded-authority.cjs');

async function host(t, authority) {
  const server = http.createServer(createAdMobSsvHandler(authority));
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  return (path, method = 'GET') => new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: server.address().port, path, method, agent: false },
      res => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', chunk => { body += chunk; });
        res.on('end', () => resolve({ status: res.statusCode, body, headers: res.headers }));
      });
    req.on('error', reject);
    req.end();
  });
}

test('passes original escape spelling and order; rejects invalid routes and request shape', async t => {
  const calls = [];
  const request = await host(t, { grant: async query => { calls.push(query); return { ok: true }; } });
  assert.equal((await request('/admob/ssv?x=%2f&y=a%20b')).status, 200);
  assert.deepEqual(calls, ['x=%2f&y=a%20b']);
  assert.equal((await request('/wrong?x=1')).status, 404);
  assert.equal((await request('/admob/ssv?x=1', 'POST')).headers.allow, 'GET');
  for (const path of ['/admob/ssv', '/admob/ssv?x=#secret', '/admob/ssv?' + 'x'.repeat(4097)]) {
    assert.equal((await request(path)).status, 400);
  }
  assert.equal(calls.length, 1);
});

test('acknowledges only after completion, hides failures, and requests transient retry', async t => {
  const request = await host(t, { grant: async raw => {
    if (raw === 'error') throw Error('never return this credential or ticket');
    return {ok: raw === 'valid'};
  } });
  assert.equal((await request('/admob/ssv?denied')).status, 400);
  const retry = await request('/admob/ssv?error');
  assert.equal(retry.status, 503);
  assert.equal(retry.body, '');
  assert.equal(retry.headers['retry-after'], '10');
  const valid = await request('/admob/ssv?valid');
  assert.equal(valid.status, 200);
  assert.equal(valid.headers['cache-control'], 'no-store');
});

test('locally signed HTTP callback credits once; altered fields and outages never credit', async t => {
  const {privateKey, publicKey} = generateKeyPairSync('ec', {namedCurve:'prime256v1'});
  let keyOffline = false;
  const getKey = async id => {
    if (keyOffline) throw Error('key service unavailable');
    return id === 901 ? publicKey : null;
  };
  const tickets = new Map(), receipts = new Map(), grants = new Map();
  let tail = Promise.resolve();
  const runTransaction = fn => {
    const task = tail.then(() => fn({
      createTicket:(id,value)=>tickets.set(id,value), getTicket:id=>tickets.get(id),
      markUsed:(id,receipt)=>tickets.set(id,{...tickets.get(id),usedBy:receipt}),
      getReceipt:id=>receipts.get(id), createReceipt:(id,value)=>receipts.set(id,value),
      createGrant:(id,value)=>grants.set(id,value)
    }));
    tail = task.catch(()=>{});
    return task;
  };
  const now = 1796576620000;
  const authority = createRewardedAuthority({
    adUnit:'42', rewardItem:'tower_speed', rewardAmount:1, now:()=>now,
    readIdentity:async ()=>({uid:'fixture-player'}), runTransaction,
    verifyCallback:createAdMobCallbackVerifier(getKey)
  });
  const {ticket} = await authority.issue('fixture-credential');
  const payload = 'ad_network=4&ad_unit=42&custom_data=' + ticket +
    '&reward_amount=1&reward_item=tower%5fspeed&timestamp=' + now + '&transaction_id=fixture-txn';
  const signature = sign('sha256',Buffer.from(payload,'ascii'),privateKey).toString('base64url');
  const path = '/admob/ssv?' + payload + '&signature=' + signature + '&key_id=901';
  const request = await host(t, authority);
  assert.equal((await request(path.replace('%5f','%5F'))).status,400);
  keyOffline = true;
  assert.equal((await request(path)).status,503);
  assert.equal(grants.size,0);
  keyOffline = false;
  const duplicate = await Promise.all([request(path),request(path)]);
  assert.deepEqual(duplicate.map(response=>response.status),[200,200]);
  assert.equal(receipts.size,1);
  assert.equal(grants.size,1);
  assert.equal(grants.get('fixture-txn').uid,'fixture-player');
});

