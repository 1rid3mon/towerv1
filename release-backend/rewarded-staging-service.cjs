'use strict';
const {createRewardedAuthority}=require('./rewarded-authority.cjs');
const {createRewardedActivation}=require('./rewarded-activation.cjs');
const {createAdMobSsvHandler}=require('./admob-ssv-http.cjs');
const {createAdMobCallbackVerifier}=require('./admob-ssv.cjs');
const {createAdMobKeySource}=require('./admob-keys.cjs');
const ROOT='rewardedStaging/v1';
const validTicket=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{32}$/.test(x);
const validId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,256}$/.test(x);

function createStagingRewardedService({app,projectId,getFirestore,getAuth,adUnit,fetchKeys,now=Date.now}) {
    if (typeof projectId!=='string'||projectId.length>30||!/^[a-z][a-z0-9-]{2,15}-rewards-staging$/.test(projectId)||
        app?.options?.projectId!==projectId||typeof adUnit!=='string'||!/^\d{10}$/.test(adUnit)||
        typeof getFirestore!=='function'||typeof getAuth!=='function') {
        throw TypeError('Separate rewarded staging project and numeric ad unit required');
    }
    // Derive both Admin clients from the explicitly configured app, never from the default app.
    const db=getFirestore(app),auth=getAuth(app);
    if(typeof db?.runTransaction!=='function'||typeof db?.doc!=='function'||
        typeof auth?.verifyIdToken!=='function') throw TypeError('Firebase Admin clients required');
    const ref=(group,key)=>db.doc(ROOT+'/'+group+'/'+key);
    const read=async (tx,group,key)=>{
        const snap=await tx.get(ref(group,key));
        return snap.exists?snap.data():null;
    };
    const readIdentity=async credential=>{
        if(typeof credential!=='string'||credential.length<1||credential.length>8192)return null;
        let token;
        try { token=await auth.verifyIdToken(credential,true); }
        catch(error){
            // Corrupt, expired, revoked, or disabled identities are denied, not trusted.
            if(['auth/argument-error','auth/invalid-id-token','auth/id-token-expired','auth/id-token-revoked',
                'auth/user-disabled','auth/user-not-found','auth/tenant-id-mismatch'].includes(error?.code)) return null;
            throw error;
        }
        if(token?.aud!==projectId||token?.iss!=='https://securetoken.google.com/'+projectId||
            token?.lostSignalRewardedStaging!==true||!validId(token.uid)||token.firebase?.sign_in_provider==='anonymous') return null;
        return {uid:token.uid};
    };
    const authority=createRewardedAuthority({
        adUnit,rewardItem:'tower_speed',rewardAmount:1,readIdentity,now,
        verifyCallback:createAdMobCallbackVerifier(createAdMobKeySource({fetchKeys,now})),
        runTransaction:work=>db.runTransaction(tx=>work({
            createTicket:(key,row)=>tx.create(ref('tickets',key),row),
            getTicket:key=>read(tx,'tickets',key),
            markUsed:(key,usedBy)=>tx.update(ref('tickets',key),{usedBy}),
            getReceipt:key=>read(tx,'receipts',key),
            createReceipt:(key,row)=>tx.create(ref('receipts',key),row),
            createGrant:(key,row)=>tx.create(ref('grants',key),row)
        }))
    });
    const activationTx=tx=>({
        getGrant:key=>read(tx,'grants',key),
        getBattle:key=>read(tx,'battles',key),
        getConsumption:key=>read(tx,'consumptions',key),
        getActivation:key=>read(tx,'activations',key),
        createConsumption:(key,row)=>tx.create(ref('consumptions',key),row),
        setActivation:(key,row)=>tx.set(ref('activations',key),row)
    });
    const activation=createRewardedActivation({readIdentity,runTransaction:work=>
        db.runTransaction(tx=>work(activationTx(tx)))});
    async function lookup(credential,attemptId){
        if(!validTicket(attemptId))return {attemptId:null,state:'unavailable'};
        const identity=await readIdentity(credential);
        if(!identity)return {attemptId,state:'unavailable'};
        return db.runTransaction(async tx=>{
            const ticket=await read(tx,'tickets',attemptId);
            if(!ticket||ticket.uid!==identity.uid)return {attemptId,state:'unavailable'};
            if(!ticket.usedBy)return {attemptId,state:now()>=ticket.expiresAt?'expired':'pending'};
            if(!validId(ticket.usedBy))return {attemptId,state:'unavailable'};
            const grant=await read(tx,'grants',ticket.usedBy);
            if(grant?.uid!==identity.uid||grant.id!=='tower_fire_rate'||grant.ranked!==false||
                grant.multiplier!==2||grant.activeBattleMs!==30000)return {attemptId,state:'unavailable'};
            const spent=await read(tx,'consumptions',ticket.usedBy);
            if(spent&&spent.uid!==identity.uid)return {attemptId,state:'unavailable'};
            return {attemptId,state:spent?'consumed':'verified',testOnly:true};
        });
    }
    async function issue(credential){
        const result=await authority.issue(credential);
        return result.ok?{...result,attemptId:result.ticket,testOnly:true}:result;
    }
    async function activate(credential,{attemptId,battleId}={}){
        if(!validTicket(attemptId)||typeof battleId!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(battleId))
            return {ok:false,code:'bad-request'};
        const identity=await readIdentity(credential);
        if(!identity)return {ok:false,code:'unauthenticated'};
        const source=await db.runTransaction(async tx=>{
            const ticket=await read(tx,'tickets',attemptId);
            if(ticket?.uid!==identity.uid||!validId(ticket.usedBy))return null;
            const receipt=await read(tx,'receipts',ticket.usedBy);
            return receipt?.ticket===attemptId?ticket.usedBy:null;
        });
        if(!source)return {ok:false,code:'grant-unavailable'};
        // Authority re-verifies the credential and binding in the transaction
        // that owns the battle clock and consumes the grant.
        const result=await activation.claim(credential,battleId,source);
        // No multiplier or timer exposed to the client as award authority.
        return result.ok?{ok:true,testOnly:true,duplicate:result.duplicate===true}:result.code?
            {ok:false,code:result.code}:{ok:false,code:'grant-unavailable'};
    }
    // For the trusted staging engine inside its existing Firestore combat
    // transaction, never expose this method as a client-accessible endpoint.
    const readBattlePerk=(adminTx,battleId,uid)=>activation.readBattlePerk(activationTx(adminTx),battleId,uid);
    return Object.freeze({issue,lookup,activate,readBattlePerk,callback:createAdMobSsvHandler(authority)});
}

module.exports={createStagingRewardedService};
