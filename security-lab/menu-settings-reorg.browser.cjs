'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {verifyAfkCamp}=require('./meta-afk-camp-assertions.cjs');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const engine=process.env.BROWSER_ENGINE||'chromium';
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 fs.mkdirSync(out,{recursive:true});
 try{for(const [width,height] of [[390,780],[844,390],[1180,820]]){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR'});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'}):r.abort();});
 await p.addInitScript(()=>localStorage.setItem('towerDefenseLanguage','tr'));
 await p.goto(origin+'/index.html');await p.waitForFunction(()=>window.MetaRuntime&&window.MetaUI);
 const details=p.locator('#mode-menu-more'),summary=details.locator('summary'),secondary=details.locator('.mode-menu-secondary-links button');
 await secondary.filter({hasText:'Tehdit Dosyaları'}).waitFor({state:'attached'});
 assert.equal(await details.getAttribute('open'),null);
 for(const id of ['#mode-menu-archive','#mode-menu-settings','#mode-menu-season-pass','#mode-menu-daily-missions'])
  assert.equal(await p.locator('#mode-main-menu .mode-menu-tools '+id).isVisible(),true,id+' stays primary');
 assert.equal(await p.locator('#mode-main-menu #ls-space-setting').count(),0);
 assert.equal(await p.locator('#settings-modal #ls-space-setting').count(),1);
 assert.equal(await p.locator('#mode-menu-afk-camp,#meta-command-rail [data-view="camp"]').count(),0);
 await p.screenshot({path:path.join(out,'menu-'+width+'x'+height+'.png')});
 await summary.tap();
 assert.equal(await secondary.filter({hasText:'Mağaza'}).isVisible(),true);
 assert.equal(await p.locator('#mode-menu-dungeon').isVisible(),true,'Dungeon remains reachable');
 await secondary.filter({hasText:'Tehdit Dosyaları'}).tap();
 await p.locator('#ls-archive').filter({visible:true}).waitFor();
 await p.locator('#ls-archive button').first().tap();
 await summary.tap();
 await verifyAfkCamp(p);
 assert.deepEqual(errors,[]);
 console.log('PASS menu + AFK via settings + recovery',engine,width,height);
 await ctx.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
