'use strict';
const assert = require('node:assert/strict'), test = require('node:test');
const {createVerificationProbe} = require('./admob-verifier-probe.cjs');
test('console verification only acknowledges the signed, fresh fixture for this unit; no writes', async () => {
    const now = 1796576620000, challenge = 'a'.repeat(32);
    let checked = 0, expiresAt = now + 300_000;
    const handler = createVerificationProbe({
        verifyCallback: async raw => {
            if (raw === 'outage') throw Error('private message');
            if (raw === 'forged') return null;
            return {ticket:raw === 'wrong' ? 'b'.repeat(32) : challenge,
                adUnit:raw === 'wrong-unit' ? '1234567899' : '1234567890',
                rewardItem:'tower_speed',rewardAmount:1,occurredAt: raw === 'stale' ? now-600001 : now};
        }, challenge,unit:'1234567890',expiresAt,now:()=>now,onVerified:()=>checked++
    });
    const invoke = async (raw,method='GET',probe=handler) => {
        let status, headers, body;
        await probe({method,url:'/api/admob-ssv?'+raw},{writeHead:(n,h)=>{status=n;headers=h},end:b=>body=b});
        return {status,headers,body};
    };
    for (const raw of ['', 'forged','wrong','wrong-unit','stale']) assert.equal((await invoke(raw)).status,400);
    assert.equal((await invoke('valid','POST')).status,405);
    assert.equal((await invoke('outage')).status,503);
    assert.equal((await invoke('outage')).body,'');
    assert.equal(checked,0);
    assert.equal((await invoke('valid')).status,200);
    assert.equal(checked,1);
    const expired = createVerificationProbe({verifyCallback: async () => {throw Error('must not run');},
        challenge,unit:'1234567890',expiresAt:now,now:()=>now});
    assert.equal((await invoke('valid','GET',expired)).status,410);
});
