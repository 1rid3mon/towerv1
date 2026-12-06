'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {generateKeyPairSync,sign}=require('node:crypto');
const {createStagingRewardedService}=require('./rewarded-staging-service.cjs');
const projectId='demo-ls-rewards-staging',adUnit='9876543210';
const app={options:{projectId}};
const now=Date.now();
function fixture(rows=new Map()){
    const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
    let queue=Promise.resolve(), failGrant=false;
    const db={
        doc:path=>path,
        runTransaction(work){
            const op=queue.then(async()=>{
                const next=new Map(rows);
                const tx={
                    get:async path=>({exists:next.has(path),data:()=>next.get(path)}),
                    create(path,row){
                        if(next.has(path)||failGrant&&path.includes('/grants/'))throw Error('create rejected');
                        next.set(path,{...row});
                    },
                    update(path,patch){
                        if(!next.has(path))throw Error('missing document');
                        next.set(path,{...next.get(path),...patch});
                    }
                };
                const value=await work(tx);
                for(const [id,data] of next) rows.set(id,data);
                return value;
            });
            queue=op.catch(()=>{});
            return op;
        }
    };
    const auth={async verifyIdToken(credential,checkRevoked){
        assert.equal(checkRevoked,true);
        if(credential==='revoked')throw Object.assign(Error('revoked'),{code:'auth/id-token-revoked'});
        return {uid:credential,aud:projectId,iss:'https://securetoken.google.com/'+projectId,
            lostSignalRewardedStaging:credential!=='ordinary',firebase:{sign_in_provider:credential==='guest'?'anonymous':'password'}};
    }};
    const install=()=>createStagingRewardedService({
        projectId,app,adUnit,now:()=>now,
        getAuth:a=>{assert.equal(a,app);return auth;},
        getFirestore:a=>{assert.equal(a,app);return db;},
        fetchKeys:async()=>new Response(JSON.stringify({keys:[{keyId:29,base64:publicKey.export({format:'der',type:'spki'}).toString('base64')}]}))
    });
    const signed=(ticket,unit=adUnit,serial='txn123',at=now)=>{
        const base='ad_network=3&ad_unit='+unit+'&custom_data='+ticket+'&reward_amount=1&reward_item=tower_speed&timestamp='+at+'&transaction_id='+serial;
        return base+'&signature='+sign('sha256',Buffer.from(base),privateKey).toString('base64url')+'&key_id=29';
    };
    const callback=(service,query)=>new Promise((resolve,reject)=>{
        let status;
        Promise.resolve(service.callback({method:'GET',url:'/admob/ssv?'+query},{
            writeHead:code=>status=code,end:()=>resolve(status)
        })).catch(reject);
    });
    return {install,signed,callback,rows,setFailure:value=>failGrant=value};
}

test('refuses live/default or mismatched Firebase project before SDK access',()=>{
    for(const project of ['towerv1','demo-ls-rewards-staging']){
        assert.throws(()=>createStagingRewardedService({projectId:project,app:{options:{projectId:'towerv1'}},
            getFirestore:()=>assert.fail('accessed live'),getAuth:()=>assert.fail('accessed live'),adUnit}),/separate/i);
    }
});

test('signed callback is strict, owner-scoped, restart-safe and awarded once in storage',async()=>{
    const f=fixture(),s=f.install();
    for(const credential of [null,'ordinary','guest','revoked']){
        assert.equal((await s.issue(credential)).ok,false);
    }
    const {attemptId,ticket}=await s.issue('qa-owner');
    assert.equal(attemptId,ticket);
    assert.deepEqual(await s.lookup('qa-other',ticket),{attemptId,state:'unavailable'});
    assert.deepEqual(await s.lookup('qa-owner',ticket),{attemptId,state:'pending'});
    assert.equal(await f.callback(s,f.signed(ticket,'1234567890')),400);
    assert.equal(await f.callback(s,f.signed(ticket).replace('reward_amount=1','reward_amount=2')),400);
    const raw=f.signed(ticket);
    assert.deepEqual(await Promise.all([f.callback(s,raw),f.callback(s,raw)]),[200,200]);
    assert.equal(await f.callback(s,f.signed(ticket,adUnit,'other-txn')),400);
    assert.deepEqual(await f.install().lookup('qa-owner',ticket),{attemptId,state:'verified',testOnly:true});
    assert.deepEqual(await f.install().lookup('qa-other',ticket),{attemptId,state:'unavailable'});
    assert.equal([...f.rows.keys()].filter(k=>k.includes('/grants/')).length,1);
    assert.equal([...f.rows.keys()].filter(k=>k.includes('/receipts/')).length,1);
});

test('transaction failure neither commits receipt nor consumes ticket; retry can finish',async()=>{
    const f=fixture(),s=f.install(),{ticket}=await s.issue('qa-owner');
    const raw=f.signed(ticket);
    f.setFailure(true);
    assert.equal(await f.callback(s,raw),503);
    assert.equal(f.rows.size,1);
    assert.equal((await s.lookup('qa-owner',ticket)).state,'pending');
    f.setFailure(false);
    assert.equal(await f.callback(s,raw),200);
    assert.equal((await s.lookup('qa-owner',ticket)).state,'verified');
});
