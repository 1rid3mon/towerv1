/* Tests only disposable local storage from the staged offline build. */
'use strict';
const {chromium,webkit}=require('playwright'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const origin='https://appassets.androidplatform.net', root=path.resolve(process.argv[2]);
const engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp',
 '.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const key='CoreTowerDefense_Save_v11';
(async()=>{
 assert.ok(fs.existsSync(path.join(root,'qa/offline.js')));
 const b=await({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{for(const legacy of [false,true]){
  const p=await b.newPage({viewport:{width:568,height:320},hasTouch:true});
  try{
   const external=[],errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',route=>{
    const u=new URL(route.request().url()),file=path.resolve(root,'.'+u.pathname);
    if(u.origin!==origin){external.push(u.origin);return route.abort();}
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
    return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
   });
   await p.goto(origin+'/index.html',{waitUntil:'load'});
   const raw=legacy?await p.evaluate(()=>{
    const fixture=getDefaultState();fixture.gold=123;fixture.wave=4;fixture.highestWave=4;
    delete fixture._sig;delete fixture._sigVersion;
    return JSON.stringify(fixture);
   }):'{ "wave":4, "gold":';
   const backup=key+(legacy?'_legacy_migration_backup':'_rejected_backup');
   await p.addInitScript(({key,raw,backup})=>{
    if(sessionStorage.getItem('qa-recovery-installed'))return;
    sessionStorage.setItem('qa-recovery-installed','yes');
    localStorage.removeItem('CoreTowerDefense_signedOnce');localStorage.setItem(key,raw);
    const real=Storage.prototype.setItem;
    window.qaBlockBackup=true;
    Storage.prototype.setItem=function(k,v){
     if(window.qaBlockBackup&&k===backup)throw new DOMException('QA quota','QuotaExceededError');
     return real.call(this,k,v);
    };
   },{key,raw,backup});
   await p.reload({waitUntil:'load'});
   const blocked=await p.evaluate(({key,backup})=>{
    qaSave();
    return {raw:localStorage.getItem(key),copy:localStorage.getItem(backup),gold:game.gold};
   },{key,backup});
   assert.equal(blocked.raw,raw,'automatic checkpoint cannot destroy an unprotected original');
   assert.equal(blocked.copy,null);
   if(legacy)assert.equal(blocked.gold,123,'legacy progress is usable even with a full quota');
   const recovered=await p.evaluate(({key,backup})=>{
    window.qaBlockBackup=false;qaSave();
    const value=JSON.parse(localStorage.getItem(key));
    return {copy:localStorage.getItem(backup),valid:_verifySaveSignature(value),gold:value.gold};
   },{key,backup});
   assert.equal(recovered.copy,raw);assert.equal(recovered.valid,true);
   assert.equal(recovered.gold,blocked.gold);
   await p.reload({waitUntil:'load'});
   assert.equal(await p.evaluate(()=>game.gold),blocked.gold);
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   console.log('PASS',engine,legacy?'unsigned legacy downgrade guard':'malformed recovery byte backup', 'quota interruption and subsequent reload');
  }finally{await p.close();}
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
