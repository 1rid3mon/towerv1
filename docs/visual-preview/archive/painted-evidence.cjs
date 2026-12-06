/* Evidence helper: screenshot the live catalogue, in a throwaway profile. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const [stageArg,output]=process.argv.slice(2),stage=path.resolve(stageArg);
const origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const ids=(process.env.ARCHIVE_ART_IDS||'22,27,31,35,40,44,47,49,51,58').split(',').map(Number);
const focus=Number(process.env.ARCHIVE_ART_DETAIL||22);
assert.ok(ids.includes(focus));
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 fs.mkdirSync(output,{recursive:true});
 try{for(const [width,height] of [[390,780],[844,390]]){
  const p=await b.newPage({viewport:{width,height},hasTouch:true});
  try{
   await p.addInitScript(()=>localStorage.setItem('towerDefenseLanguage','tr'));
   await p.route('**/*',r=>{
    const u=new URL(r.request().url()),f=path.resolve(stage,'.'+u.pathname);
    return u.origin===origin&&f.startsWith(stage+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()
     ?r.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'}):r.abort();
   });
   await p.goto(origin+'/index.html');
   await p.evaluate(ids=>{
    MetaRuntime.prepare();
    const r=EndlessOperations.transactMeta('qa:art-evidence','Disposable item silhouette fixture',m=>{
     for(const id of ids)m.archive.equipment['weapon_'+id]={level:1,copies:0,seen:true,stock:{1:1}};
     return {ok:true};
    });if(!r.ok)throw Error(r.message);
   },ids);
   await p.locator('#mode-menu-archive').tap();
   const panel=p.locator('#meta-center[open]');
   await panel.locator('[data-archive-compact-filter]').selectOption('owned');
   const cards=panel.locator('[data-item-id]');
   assert.equal(await cards.count(),ids.length);
   await cards.locator('img').evaluateAll(xs=>Promise.all(xs.map(x=>x.decode())));
   await p.screenshot({path:path.join(output,'catalogue-'+width+'.png'),animations:'disabled'});
   const card=panel.locator('[data-item-id=weapon_'+focus+']');
   await card.tap();
   const detail=panel.locator('[data-foundry-detail]');
   await detail.locator('h3').waitFor();
   await detail.locator('img').evaluateAll(xs=>Promise.all(xs.map(x=>x.decode())));
   await p.screenshot({path:path.join(output,(focus===22?'triple-impact':'item-'+focus)+'-'+width+'.png'),animations:'disabled'});
  }finally{await p.close();}
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
