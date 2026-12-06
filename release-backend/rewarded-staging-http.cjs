'use strict';
const MAX_BODY=1024;
const ROUTES=Object.freeze({
    '/admob/stage/issue':{method:'issue',fields:[]},
    '/admob/stage/status':{method:'lookup',fields:['attemptId']},
    '/admob/stage/activate':{method:'activate',fields:['attemptId','battleId']}
});
const hasOwn=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);

function createRewardedStagingApi(service){
    if(Object.values(ROUTES).some(({method})=>typeof service?.[method]!=='function'))
        throw TypeError('staging rewarded service required');
    return async (req,res)=>{
        const send=(status,data,extra={})=>{
            res.writeHead(status,{'Cache-Control':'no-store','Content-Type':'application/json',
                'X-Content-Type-Options':'nosniff',...extra});
            res.end(JSON.stringify(data));
        };
        const route=hasOwn(ROUTES,req.url)?ROUTES[req.url]:null;
        if(!route)return send(404,{ok:false,code:'not-found'});
        if(req.method!=='POST')return send(405,{ok:false,code:'method-not-allowed'},{Allow:'POST'});
        const auth=req.headers?.authorization;
        const credential=typeof auth==='string'&&auth.length<=8199?
            /^Bearer ([A-Za-z0-9._-]{1,8192})$/.exec(auth)?.[1]:null;
        if(!credential)return send(401,{ok:false,code:'unauthenticated'});
        if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers?.['content-type']||''))
            return send(415,{ok:false,code:'json-required'});
        let len=0;
        const parts=[];
        try {
            for await(const input of req){
                const chunk=Buffer.from(input);
                len+=chunk.length;
                // Consume the stream without buffering excess. The staging proxy
                // must also enforce a request byte limit and read timeout.
                if(len<=MAX_BODY)parts.push(chunk);
            }
            if(len>MAX_BODY)return send(413,{ok:false,code:'body-too-large'});
            const value=JSON.parse(Buffer.concat(parts).toString('utf8'));
            if(!value||Array.isArray(value)||typeof value!=='object'||
                Object.keys(value).length!==route.fields.length||
                route.fields.some(k=>!hasOwn(value,k)||typeof value[k]!=='string'))
                return send(400,{ok:false,code:'bad-request'});
            let result;
            try {
                result=route.method==='issue'?await service.issue(credential):
                    route.method==='lookup'?await service.lookup(credential,value.attemptId):
                        await service.activate(credential,value);
            } catch {
                // No tokens, request bodies, identities or provider values in errors.
                return send(503,{ok:false,code:'unavailable'},{'Retry-After':'10'});
            }
            const status=result?.ok===false?(result.code==='unauthenticated'?401:
                result.code==='bad-request'?400:409):200;
            return send(status,result);
        } catch {
            return send(400,{ok:false,code:'bad-request'});
        }
    };
}
module.exports={createRewardedStagingApi};
