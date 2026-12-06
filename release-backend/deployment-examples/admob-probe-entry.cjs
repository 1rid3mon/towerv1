'use strict';
// Copy to /api/admob-ssv.js on an isolated Node/Vercel test project.
// Modules are copied into the neighboring /lib directory. No production SDK
// payment, Firebase, game or reward storage belongs in this deployment.
const {createAdMobKeySource}=require('../lib/admob-keys.cjs');
const {createAdMobCallbackVerifier}=require('../lib/admob-ssv.cjs');
const {createVerificationProbe}=require('../lib/admob-verifier-probe.cjs');
const options=JSON.parse(process.env.LS_PROBE_CONFIG);
module.exports=createVerificationProbe({...options,
    verifyCallback:createAdMobCallbackVerifier(createAdMobKeySource()),
    onVerified:()=>console.info('AdMob console test signature verified; no reward action.')
});
