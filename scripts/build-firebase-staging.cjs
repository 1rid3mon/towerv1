/* Build-only staging Web artifact. Does not log in, deploy, or contact Firebase. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PROD = 'rid3mon-c311a';
const project = /^[a-z][a-z\d-]{4,28}[a-z\d]$/;
const configBlock = /^const FIREBASE_CONFIG = \{\r?\n[\s\S]*?^\};/gm;
const allowed = new Set(['apiKey','authDomain','projectId','storageBucket','messagingSenderId','appId','measurementId','databaseURL']);

function stagingConfig(raw, expected) {
    if (!raw || Array.isArray(raw) || typeof raw !== 'object')
        throw new Error('Pass a Firebase Web app config JSON object.');
    if (!project.test(expected || '') || expected === PROD || expected.startsWith('demo-'))
        throw new Error('Choose an explicit, real non-production Firebase project ID.');
    if (Object.keys(raw).some(key=>!allowed.has(key)))
        throw new Error('Expected a Firebase Web app config only; never pass service-account credentials.');
    const {projectId,apiKey,authDomain,appId,messagingSenderId,storageBucket}=raw;
    if (projectId!==expected || authDomain!==expected+'.firebaseapp.com' ||
        typeof apiKey!=='string'|| !/^AIza[a-zA-Z0-9_-]{30,55}$/.test(apiKey) ||
        typeof messagingSenderId!=='string'|| !/^\d{5,20}$/.test(messagingSenderId) ||
        typeof appId!=='string'|| !new RegExp('^1:'+messagingSenderId+':web:[a-f\\d]{8,40}$','i').test(appId))
        throw new Error('Config must match the explicitly selected project, default Auth domain and Web app.');
    if(storageBucket!==undefined &&
       storageBucket!==expected+'.firebasestorage.app' && storageBucket!==expected+'.appspot.com')
        throw new Error('Storage bucket must belong to the same staging project.');
    // This game uses neither Analytics nor RTDB. Do not pass their optional fields into SDK init.
    return {projectId,authDomain,apiKey,appId,messagingSenderId,...(storageBucket?{storageBucket}:{})};
}

function renderStagingUI(source, config, expected) {
    const safe = stagingConfig(config,expected);
    const matches = source.match(configBlock);
    assert.equal(matches?.length,1,'Expected exactly one explicit Firebase configuration block');
    assert.match(matches[0],new RegExp(PROD,'g'),'Unexpected source baseline; review the project boundaries');
    const isolated = source.replace(configBlock,'const FIREBASE_CONFIG = Object.freeze('+JSON.stringify(safe,null,4)+');');
    assert.ok(!isolated.includes(PROD),'Production ID may not appear in the staging JavaScript');
    // Do not reuse a default Firebase app another script happened to initialize.
    const prev='fbApp = !firebase.apps.length ? firebase.initializeApp(FIREBASE_CONFIG) : firebase.app();';
    assert.equal(isolated.split(prev).length,2,'Expected exactly one Firebase init path');
    const clients = 'fbAuth = firebase.auth();\n            fbDb = firebase.firestore();';
    assert.equal(isolated.split(clients).length,2,'Expected Auth and Firestore initialization together');
    return isolated.replace(prev,[
        'const appName = "tower-staging";',
        '            fbApp = firebase.apps.find(app => app.name === appName) || firebase.initializeApp(FIREBASE_CONFIG, appName);',
        '            if (fbApp.options.projectId !== FIREBASE_CONFIG.projectId || fbApp.options.appId !== FIREBASE_CONFIG.appId) throw new Error("Staging Firebase mismatch");'
    ].join('\n')).replace(clients,'fbAuth = fbApp.auth();\n            fbDb = fbApp.firestore();');
}

function build(repo, jsonFile, output, expected) {
    if (!jsonFile || !output || !expected) throw new Error('Usage: node scripts/build-firebase-staging.cjs <web-config.json> <new-output-directory> <expected-test-project-id>');
    const out=path.resolve(output), src=fs.realpathSync(repo);
    // Resolve through a real existing parent so symlinks cannot redirect output into the checkout.
    const parent=fs.realpathSync(path.dirname(out));
    const target=path.join(parent,path.basename(out));
    if (target===src || target.startsWith(src+path.sep) || fs.existsSync(target))
        throw new Error('Use a new staging directory outside the source checkout.');
    const config=JSON.parse(fs.readFileSync(jsonFile,'utf8'));
    const isolated=renderStagingUI(fs.readFileSync(path.join(src,'ui.js'),'utf8'),config,expected);
    const index=fs.readFileSync(path.join(src,'index.html'),'utf8');
    assert.equal(index.split('</head>').length,2);
    assert.equal(index.split('</body>').length,2);
    const staged=fs.mkdtempSync(path.join(parent,'.tower-stage-'));
    try {
        for (const name of fs.readdirSync(src)) {
            if (name==='ui.js'||name==='index.html'||! /\.(html|js|css|svg)$/.test(name)) continue;
            const file=path.join(src,name);
            if(fs.statSync(file).isFile())fs.copyFileSync(file,path.join(staged,name));
        }
        for(const folder of ['assets','data'])fs.cpSync(path.join(src,folder),path.join(staged,folder),{recursive:true});
        fs.writeFileSync(path.join(staged,'ui.js'),isolated);
        fs.writeFileSync(path.join(staged,'index.html'),index
            .replace('</head>','<meta name="robots" content="noindex,nofollow"><style>#tower-staging-label{position:fixed;z-index:90;left:2px;bottom:2px;background:#502e14;color:#fff4ce;border:1px solid #bc8551;padding:2px 5px;border-radius:4px;pointer-events:none;font:700 11px system-ui}</style></head>')
            .replace('</body>','<span id="tower-staging-label">FIREBASE TEST · NO LIVE DATA</span></body>'));
        fs.renameSync(staged,target);
        return target;
    } catch (error) { fs.rmSync(staged,{recursive:true,force:true}); throw error; }
}

if(require.main===module){
    try{console.log(build(path.resolve(__dirname,'..'),...process.argv.slice(2)));}
    catch(error){console.error(error.message);process.exitCode=1;}
}
module.exports={stagingConfig,renderStagingUI,build};
