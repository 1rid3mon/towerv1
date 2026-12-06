'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {randomUUID,generateKeyPairSync,sign}=require('node:crypto');
const projectId='demo-ls-rewards-staging';
const authHost='127.0.0.1:9096',firestoreHost='127.0.0.1:8086';
// Never construct clients against any network service or use machine credentials.
assert.equal(process.env.GCLOUD_PROJECT,projectId);
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,authHost);
assert.equal(process.env.FIRESTORE_EMULATOR_HOST,firestoreHost);
assert.equal(process.env.GOOGLE_APPLICATION_CREDENTIALS,undefined);
const {initializeApp,deleteApp}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore}=require('firebase-admin/firestore');
const {createStagingRewardedService}=require('../release-backend/rewarded-staging-service.cjs');

test('actual emulated Firebase Auth and Firestore enforce owner, server-only documents, duplicate and trusted active-time clock', {timeout:60000},async()=>{
    const stage=initializeApp({projectId},'rewarded-emulator');
    const auth=getAuth(stage),db=getFirestore(stage);
    const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
    const now=Date.now(), adUnit='9876543210', suffix=randomUUID();
    const webApp=require('firebase/app'), webAuth=require('firebase/auth'), webDb=require('firebase/firestore');
    const client=webApp.initializeApp({projectId,apiKey:'emulator-only'},'rewarded-client');
    const clientAuth=webAuth.getAuth(client), clientDb=webDb.getFirestore(client);
    webAuth.connectAuthEmulator(clientAuth,'http://'+authHost,{disableWarnings:true});
    webDb.connectFirestoreEmulator(clientDb,'127.0.0.1',8086);
    const start=()=>createStagingRewardedService({app:stage,projectId,getFirestore,getAuth,adUnit,now:()=>now,
        fetchKeys:async()=>new Response(JSON.stringify({keys:[{keyId:29,
            base64:publicKey.export({format:'der',type:'spki'}).toString('base64')}]}))
    });
    const authTestUser=async(label,eligible)=>{
        const email=label+'-'+suffix+'@example.invalid',password='emulator-only-password';
        const {user}=await webAuth.createUserWithEmailAndPassword(clientAuth,email,password);
        if(eligible)await auth.setCustomUserClaims(user.uid,{lostSignalRewardedStaging:true});
        return {uid:user.uid,token:await user.getIdToken(true)};
    };
    try{
        const owner=await authTestUser('owner',true);
        const service=start();
        const {ticket}=await service.issue(owner.token);
        assert.equal(typeof ticket,'string');
        assert.equal((await service.lookup(owner.token,ticket)).state,'pending');
        const ticketRef=webDb.doc(clientDb,'rewardedStaging','v1','tickets',ticket);
        await assert.rejects(webDb.getDocFromServer(ticketRef),{code:'permission-denied'});
        await assert.rejects(webDb.setDoc(ticketRef,{usedBy:'invalid'},{merge:true}),{code:'permission-denied'});
        const transactionId='stage-'+suffix;
        const raw='ad_network=3&ad_unit='+adUnit+'&custom_data='+ticket+'&reward_amount=1&reward_item=tower_speed&timestamp='+now+'&transaction_id='+transactionId;
        const query=raw+'&signature='+sign('sha256',Buffer.from(raw),privateKey).toString('base64url')+'&key_id=29';
        const invoke=()=>new Promise((resolve,reject)=>{
            let status;
            service.callback({method:'GET',url:'/admob/ssv?'+query},{writeHead:code=>status=code,end:()=>resolve(status)}).catch(reject);
        });
        assert.deepEqual(await Promise.all([invoke(),invoke()]),[200,200]);
        const receipt=await db.doc('rewardedStaging/v1/receipts/'+transactionId).get();
        const grant=await db.doc('rewardedStaging/v1/grants/'+transactionId).get();
        assert.deepEqual(receipt.data(),{ticket});
        assert.deepEqual(grant.data(),{uid:owner.uid,id:'tower_fire_rate',multiplier:2,activeBattleMs:30000,ranked:false});
        assert.equal((await start().lookup(owner.token,ticket)).state,'verified');
        const battleId='staging-unranked';
        const battle=db.doc('rewardedStaging/v1/battles/'+battleId);
        await battle.set({uid:owner.uid,ranked:true,phase:'running',activeMs:2000});
        assert.equal((await service.activate(owner.token,{attemptId:ticket,battleId})).ok,false);
        await battle.update({ranked:false,phase:'paused'});
        assert.equal((await service.activate(owner.token,{attemptId:ticket,battleId})).ok,false);
        await battle.update({phase:'running'});
        const tryClaim=()=>service.activate(owner.token,{attemptId:ticket,battleId});
        const claims=await Promise.all([tryClaim(),tryClaim()]);
        assert.equal(claims.filter(x=>x.ok&&!x.duplicate).length,1);
        assert.equal(claims.filter(x=>x.ok&&x.duplicate).length,1);
        assert.equal(claims.some(x=>Object.hasOwn(x,'multiplier')),false);
        assert.equal((await service.lookup(owner.token,ticket)).state,'consumed');
        const readPerk=()=>db.runTransaction(tx=>service.readBattlePerk(tx,battleId,owner.uid));
        assert.deepEqual(await readPerk(),{ok:true,multiplier:2,remainingActiveMs:30000});
        await battle.update({phase:'paused'});
        assert.deepEqual(await readPerk(),{ok:true,multiplier:1,remainingActiveMs:30000});
        await battle.update({phase:'running',activeMs:32000});
        assert.deepEqual(await readPerk(),{ok:true,multiplier:1,remainingActiveMs:0});
        assert.equal((await tryClaim()).duplicate,true);
        const other=await authTestUser('other',true);
        assert.equal((await service.lookup(other.token,ticket)).state,'unavailable');
        const ordinary=await authTestUser('ordinary',false);
        assert.equal((await service.issue(ordinary.token)).ok,false);
    } finally{
        await Promise.allSettled([webDb.terminate(clientDb),webApp.deleteApp(client)]);
        await db.terminate();
        await deleteApp(stage);
    }
});
