'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Readable}=require('node:stream');
const {createRewardedStagingApi}=require('./rewarded-staging-http.cjs');
test('authenticated API rejects non-post, query secrets, caller uid, oversized payloads and leaks no private server error',async()=>{
    const calls=[];
    const run=createRewardedStagingApi({
        issue:async token=>{calls.push(['issue',token]);return {ok:true,testOnly:true};},
        lookup:async(token,id)=>{calls.push(['lookup',token,id]);return {state:'verified',testOnly:true};},
        activate:async(token,data)=>{calls.push(['activate',token,data]);throw Error('private adapter details');}
    });
    const invoke=async(path,body='{}',opts={})=>{
        const req=Readable.from([body]);req.url='/admob/stage/'+path;
        req.method=opts.method||'POST';
        req.headers={'content-type':'application/json',authorization:'Bearer fixture-token',...opts.headers};
        let status,headers,payload;
        await run(req,{writeHead:(code,out)=>{status=code;headers=out;},end:x=>{payload=JSON.parse(x);}});
        return {status,headers,payload};
    };
    assert.equal((await invoke('issue', '{}',{method:'GET'})).status,405);
    assert.equal((await invoke('issue?auth=oops')).status,404);
    assert.equal((await invoke('issue','{}',{headers:{authorization:undefined}})).status,401);
    assert.equal((await invoke('issue','{}',{headers:{'content-type':'text/plain'}})).status,415);
    assert.equal((await invoke('issue',JSON.stringify({uid:'chosen-by-client'}))).status,400);
    assert.equal((await invoke('issue',' '.repeat(1025))).status,413);
    assert.deepEqual(calls,[]);
    assert.equal((await invoke('issue')).payload.testOnly,true);
    assert.equal((await invoke('status','{"attemptId":"fixture-id"}')).payload.state,'verified');
    const failed=await invoke('activate','{"attemptId":"fixture-id","battleId":"stage-battle"}');
    assert.equal(failed.status,503);
    assert.deepEqual(failed.payload,{ok:false,code:'unavailable'});
    assert.equal(failed.headers['Cache-Control'],'no-store');
    assert.equal(calls.length,3);
});
