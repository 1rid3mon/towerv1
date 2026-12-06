'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright'),root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8');if(/story-interior-missions(?:02-05|06-10)\.html$/.test(file)){
 let content=fs.readFileSync(file,'utf8');
 content=content.replace('})();\n</script>','window.__qaFinish=()=>finish("QA completion");\n})();\n</script>');
 res.end(content);return;
}
if(/story-interior-missions(?:11-15|16-20|21-27)\.js$/.test(file)){
 let content=fs.readFileSync(file,'utf8');
 content=content.replace(/\}\)\(\);\s*$/,'window.__qaFinish=()=>finish("QA completion");\n})();');
 res.end(content);return;
}
fs.createReadStream(file).pipe(res)});
async function main(){
await new Promise(resolve=>server.listen(4202,'127.0.0.1',resolve));const browser=await (process.env.BROWSER_ENGINE==='webkit'?webkit:chromium).launch({headless:true,executablePath:process.env.BROWSER_ENGINE==='webkit'?undefined:process.env.CHROMIUM_PATH});
try{
 const context=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true});
 // This guest-only flow verifies the local iframe, game state and board.
 // Remote fonts/analytics/auth are not test inputs and must not stall load.
 await context.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:4202'?r.continue():r.abort());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4202/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof startStoryMission==='function'&&typeof game!=='undefined');
 await page.evaluate(()=>{game.wave=26;game.highestWave=26;window._syncShadow?.();saveGame(true);updateStoryUnlockUI()});
 for(const mission of [2,3,5,6,9,10,11,13,15,16,20,21,22,23,24,25,26,27]){
   await page.evaluate(m=>{const assertSingleOverlay=()=>{if(document.querySelectorAll('#lost-signal-interior-overlay').length!==1)throw Error('Duplicate mission overlay detected')};const data={introSeen:true,chapter:m>=19?3:m>=10?2:1};for(let i=1;i<m;i++)data['mission'+i+'Complete']=true;localStorage.setItem(STORY_PROGRESS_KEY,JSON.stringify(data));updateStoryMissionBoard();startStoryMission(m);startStoryMission(m);assertSingleOverlay()},mission);
   const iframe=page.locator('iframe[title^="LOST SIGNAL · İç İstasyon"]');
   await iframe.waitFor({state:'visible',timeout:4500});
   const frame=await (await iframe.elementHandle()).contentFrame();
   await frame.waitForFunction(()=>typeof window.__qaFinish==='function',{timeout:4500});
   await frame.evaluate(()=>window.__qaFinish());
   const done=frame.locator('#done');
   if(process.env.BROWSER_ENGINE==='webkit'){
     // The WebKit viewport here emulates a touch tablet. Check the hit target
     // in both documents before dispatching a real input event in page space;
     // iframe locator.click can hang after scrolling in this context.
     await done.waitFor({state:'visible',timeout:4500});
     assert.ok(await done.isEnabled(),'completion button is disabled');
     const b=await done.boundingBox();
     assert.ok(b&&b.width>=44&&b.height>=44,'completion button has no valid touch target');
     assert.equal(await done.evaluate(el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el}),true,'completion button obstructed in frame');
     const x=b.x+b.width/2,y=b.y+b.height/2;
     assert.equal(await iframe.evaluate((el,p)=>document.elementFromPoint(p.x,p.y)===el,{x,y}),true,'completion frame obstructed in parent');
     await page.touchscreen.tap(x,y);
   }else{
     await done.click({timeout:4500});
   }
   if ([10,13,16,19,22,25].includes(mission)) {
     // Episode starts 10 and 13 checkpoint instead of unmounting the whole session.
     await page.locator('#story-episode-transition').waitFor({state:'visible',timeout:4500});
     await page.locator('#story-episode-exit').click();
   }
   await iframe.waitFor({state:'detached',timeout:4500});
   assert.equal(await page.evaluate(m=>getStoryProgress()['mission'+m+'Complete']===true,mission),true,'completion not saved '+mission+' diagnostics='+JSON.stringify(await page.evaluate(()=>({raw:localStorage.getItem(STORY_PROGRESS_KEY),owner:localStorage.getItem(STORY_PROGRESS_OWNER_KEY),session:GameModeRuntime.storySession?.active,sessionOwner:GameModeRuntime.storySession?.ownerUid,currentUser:typeof currentUser==='undefined'?'undefined':currentUser?.uid,origin:location.origin}))));
   if(mission<27)assert.equal(await page.evaluate(m=>document.getElementById('story-start-mission'+(m+1))?.disabled,mission),false,'next mission blocked '+mission);
   if(mission===27)assert.equal(await page.evaluate(()=>getStoryProgress().mission27Complete),true,'final mission completion missing');
   // The actual unlocked board button must launch the next mission and the frame must close.
   if(mission<27){
     await page.evaluate(m=>document.getElementById('story-start-mission'+(m+1)).click(),mission);
   }else{
     await page.evaluate(()=>startStoryMission(1));
   }
   const replay=page.locator('iframe[title^="LOST SIGNAL · İç İstasyon"]');
   await replay.waitFor({state:'visible',timeout:4500});
   const child=await (await replay.elementHandle()).contentFrame();
   await child.waitForFunction(()=>document.readyState==='complete',{timeout:4500});
   if (mission===2) {
     await child.evaluate(()=>document.getElementById('modal').classList.add('open'));
     await page.locator('#story-interior-exit').tap();
   } else {
     await child.evaluate(()=>parent.postMessage({type:'lost-signal-interior-close'},location.origin));
   }
   await replay.waitFor({state:'detached',timeout:4500});
   console.log('Completion/return/reopen pass:',mission);
 }
 assert.deepEqual(errors,[]);
 await context.close();
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
}
main().catch(err=>{console.error(err);process.exitCode=1;server.close()});
