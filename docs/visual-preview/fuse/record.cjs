'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),P=require('node:path');
const [stage,out]=process.argv.slice(2);
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await b.newPage({viewport:{width:844,height:390},hasTouch:true,locale:'tr-TR',reducedMotion:'no-preference'});
  await page.route('**/*',r=>{const u=new URL(r.request().url()),f=P.resolve(stage,'.'+u.pathname);
  return u.origin==='https://appassets.androidplatform.net'&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f,contentType:types[P.extname(f)]||'application/octet-stream'}):r.abort();});
  await page.addInitScript(()=>localStorage.setItem('towerDefenseLanguage','tr'));
  await page.goto('https://appassets.androidplatform.net/index.html');
  await page.evaluate(()=>{MetaRuntime.prepare();const x=EndlessOperations.transactMeta('qa:fuse-film','disposable gameplay fixture',m=>{
   m.archive.equipment.weapon_0={level:1,copies:12,seen:true,stock:{1:13}};
   m.archive.equippedWeapon='weapon_0';return {ok:true};
  });if(!x.ok)throw Error(x.message);});
  await page.locator('#mode-menu-archive').tap();
  await page.locator('[data-archive-compact-filter]').selectOption('owned');
  await page.locator('#meta-center [data-item-id=weapon_0]').tap();
  const cd=await page.context().newCDPSession(page),frames=[];
  cd.on('Page.screencastFrame',event=>{
   void cd.send('Page.screencastFrameAck',{sessionId:event.sessionId});
   const file='frame-'+String(frames.length).padStart(4,'0')+'.jpg';
   fs.writeFileSync(P.join(out,file),Buffer.from(event.data,'base64'));frames.push([file,event.metadata.timestamp]);
  });
  await cd.send('Page.startScreencast',{format:'jpeg',quality:88,maxWidth:844,maxHeight:390,everyNthFrame:1});
  await page.waitForTimeout(950);
  await page.locator('[data-equipment-fuse]').tap();
  await page.waitForTimeout(1700);
  await page.locator('[data-equipment-fuse-confirm]').tap();
  await page.locator('[data-equipment-fuse-result]').waitFor();
  await page.waitForTimeout(1550);
  await page.locator('[data-equipment-fuse-done]').tap();
  await page.waitForTimeout(1000);
  await cd.send('Page.stopScreencast');
  if(frames.length<10)throw Error('Missing visual motion');
  let txt='';
  for(let i=0;i<frames.length;i++){const [f,t]=frames[i];txt+="file '"+f+"'\nduration "+(i+1<frames.length?Math.max(.017,frames[i+1][1]-t):1).toFixed(3)+'\n';}
  txt+="file '"+frames.at(-1)[0]+"'\n";
  fs.writeFileSync(P.join(out,'frames.ffconcat'),txt);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
