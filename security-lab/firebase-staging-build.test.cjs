const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {stagingConfig,renderStagingUI,build}=require('../scripts/build-firebase-staging.cjs');
const repo=path.resolve(__dirname,'..');
const config={projectId:'tower-staging-qa',authDomain:'tower-staging-qa.firebaseapp.com',apiKey:'AIza'+'Q'.repeat(35),
 messagingSenderId:'543210987',appId:'1:543210987:web:abcdef098765',storageBucket:'tower-staging-qa.firebasestorage.app'};

test('staging config refuses production, ambiguous project mismatch and service keys',()=>{
    assert.throws(()=>stagingConfig(config),/explicit/);
    assert.throws(()=>stagingConfig(config,'rid3mon-c311a'),/production/);
    assert.throws(()=>stagingConfig(config,'another-project'),/match/);
    assert.throws(()=>stagingConfig({...config,private_key:'never-use'},config.projectId),/service-account/);
    assert.throws(()=>stagingConfig({...config,appId:'1:000000:web:a12345678'},config.projectId),/match/);
    assert.throws(()=>stagingConfig({...config,authDomain:'rid3mon-c311a.firebaseapp.com'},config.projectId),/match/);
    assert.throws(()=>stagingConfig({...config,storageBucket:'rid3mon-c311a.appspot.com'},config.projectId),/same staging/);
});
test('staging emits a visibly labeled, syntactically valid distinct app without exposing source or credentials',()=>{
   const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tower-staging-fixture-'));
   try{
    const input=path.join(tmp,'synthetic-web.json'),out=path.join(tmp,'build');
    fs.writeFileSync(input,JSON.stringify(config));
    const original=fs.readFileSync(path.join(repo,'ui.js'),'utf8');
    assert.throws(()=>renderStagingUI(original+"\n// rid3mon-c311a",config,config.projectId),/may not appear/);
    assert.equal(build(repo,input,out,config.projectId),out);
    const app=fs.readFileSync(path.join(out,'ui.js'),'utf8');
    assert.doesNotThrow(()=>new vm.Script(app));
    assert.doesNotMatch(app,/rid3mon-c311a/);
    assert.match(app,/initializeApp\(FIREBASE_CONFIG, appName\)/);
    assert.match(app,/const appName = "tower-staging"/);
    assert.match(app,/fbAuth = fbApp\.auth\(\);/);
    assert.match(app,/fbDb = fbApp\.firestore\(\);/);
    assert.match(fs.readFileSync(path.join(out,'index.html'),'utf8'),/FIREBASE TEST · NO LIVE DATA/);
    assert.equal(fs.existsSync(path.join(out,'synthetic-web.json')),false);
    assert.equal(fs.readFileSync(path.join(repo,'ui.js'),'utf8'),original);
    assert.throws(()=>build(repo,input,out,config.projectId),/new staging directory/);
   }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
