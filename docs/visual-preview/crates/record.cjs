'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),P=require('node:path');
const [stage,out]=process.argv.slice(2);
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await b.newPage({viewport:{width:568,height:320},hasTouch:true,locale:'tr-TR',reducedMotion:'no-preference'});
  await page.route('**/*',r=>{const u=new URL(r.request().url()),f=P.resolve(stage,'.'+u.pathname);
  return u.origin==='https://appassets.androidplatform.net'&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f,contentType:types[P.extname(f)]||'application/octet-stream'}):r.abort();});
  await page.addInitScript(()=>localStorage.setItem('towerDefenseLanguage','tr'));
  await page.goto('https://appassets.androidplatform.net/index.html');
  await page.evaluate(()=>{
   MetaRuntime.prepare();
   const x=EndlessOperations.transactMeta('qa:crate-film','disposable gameplay fixture',m=>{
    m.currencies.kristal=1500;return {ok:true};
   });if(!x.ok)throw Error(x.message);
  });
  await page.locator('#mode-menu-archive').tap();
  const cd=await page.context().newCDPSession(page),frames=[];
  cd.on('Page.screencastFrame',event=>{
   void cd.send('Page.screencastFrameAck',{sessionId:event.sessionId});
   const file='frame-'+String(frames.length).padStart(4,'0')+'.jpg';
   fs.writeFileSync(P.join(out,file),Buffer.from(event.data,'base64'));frames.push([file,event.metadata.timestamp]);
  });
  await cd.send('Page.startScreencast',{format:'jpeg',quality:82,maxWidth:568,maxHeight:320,everyNthFrame:1});
  const button=page.locator('#meta-center .meta-footer button'),ov=page.locator('#meta-overlay');
  async function draw(index,seeds){
   await page.evaluate(values=>{
    const rng=Math.random;Math.random=()=>values.shift()??.04;
    window.__restoreCrateFilmRng=()=>{Math.random=rng;delete window.__restoreCrateFilmRng;};
   },seeds);
   await button.nth(index).tap();
   await page.evaluate(()=>window.__restoreCrateFilmRng());
   await ov.locator('.meta-crate-theater').waitFor({state:'detached'});
  }
  await page.waitForTimeout(550);
  await draw(0,[.04,.7]);
  await page.waitForTimeout(1450);
  await ov.getByRole('button',{name:'Devam',exact:true}).tap();
  await page.waitForFunction(()=>history.state?.metaUI==='main');
  await page.waitForTimeout(400);
  await draw(1,[.03,.01,.09,.01,.16,.22,.28,.8,.4,.25,.59,.52,.7,.12,.83,.22,.94,.4,.999,.39]);
  await page.waitForTimeout(1900);
  await cd.send('Page.stopScreencast');
  if(frames.length<10)throw Error('Missing visual motion');
  let txt='';
  for(let i=0;i<frames.length;i++){const [f,t]=frames[i];txt+="file '"+f+"'\nduration "+(i+1<frames.length?Math.max(.017,frames[i+1][1]-t):1).toFixed(3)+'\n';}
  txt+="file '"+frames.at(-1)[0]+"'\n";
  fs.writeFileSync(P.join(out,'frames.ffconcat'),txt);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
