/* Painting acceptance against the offline game; disposable local save. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Playwright=require('playwright');
const root=path.resolve(process.argv[2]||'.');
const evidence=process.env.PREMIUM_THEME_EVIDENCE;
const origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
async function main(){
 const browserName=process.env.BROWSER_ENGINE||'chromium';
 const browser=await Playwright[browserName].launch({headless:true,executablePath:browserName==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  for(const [width,height] of [[568,320],[740,360],[390,780]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{
    const u=new URL(route.request().url()),f=path.resolve(root,'.'+u.pathname);
    return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()
      ?route.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'}):route.abort();
   });
   await page.goto(origin+'/index.html');
   await page.locator('#mode-main-menu button[onclick="enterGameMode(\'endless\')"]').tap();
   await page.waitForFunction(()=>document.querySelector('#mode-main-menu').classList.contains('menu-hidden'));
   await page.evaluate(()=>{
    if(!isPaused)togglePause();
    game.wave=8;game.highestWave=8;enemies=[];window._syncShadow?.();
    for(const [i,point] of [[-.2,-.16],[.14,.2],[.23,-.08]].entries()){
     spawnEnemy(false);
     const e=enemies[i];e.x=tower.x+point[0]*canvas.width;e.y=tower.y+point[1]*canvas.height;
    }
   });
   const samples=[];
   for(const id of ['pass_theme_ash','pass_theme_frost','pass_theme_horizon']){
    const result=await page.evaluate(id=>{
     const f=document.createElement('canvas');f.width=canvas.width;f.height=canvas.height;
     const c=f.getContext('2d'),def=THEME_DEFS[id],p=window.__premiumArtOriginal||=window.TowerPremiumThemes;
     let received=false;
     window.TowerPremiumThemes={...p,draw(...args){
      // Test art in actual battle after the normal draw path even though this
      // throwaway guest hasn't earned a Premium entitlement.
      received ||= args[0]===ctx;
      return p.draw(args[0],id,...args.slice(2));
     }};
     const noUnknown=!p.draw(c,'unknown',f.width,f.height);
     const first=p.draw(c,id,f.width,f.height),image=f.toDataURL();
     const central=[c.getImageData(f.width*.47,f.height*.50,1,1).data,c.getImageData(f.width*.55,f.height*.56,1,1).data];
     const repeat=p.draw(c,id,f.width,f.height)&&image===f.toDataURL();
     const before=[getTowerDamage(12),getTowerRange(),getTowerMaxHp(),game.gold,game.wave,enemies.length];
     renderGame();
     const after=[getTowerDamage(12),getTowerRange(),getTowerMaxHp(),game.gold,game.wave,enemies.length];
     return {first,noUnknown,repeat,received,before,after,central:central.map(x=>Array.from(x)),name:def.name,tier:def.passTier};
    },id);
    assert.ok(result.noUnknown&&result.first&&result.repeat&&result.received);
    assert.deepEqual(result.before,result.after,'paint cannot alter gameplay');
    assert.ok(result.central.every(p=>p[3]===255&&(.2126*p[0]+.7152*p[1]+.0722*p[2])<65),'main arena remains subdued');
    samples.push(result.central[0].join(','));
    if(evidence){fs.mkdirSync(evidence,{recursive:true});await page.screenshot({path:path.join(evidence,browserName+'-'+width+'x'+height+'-'+id+'.png')});}
   }
   assert.equal(new Set(samples).size,3,'theme palette signatures are distinct');
   assert.deepEqual(errors,[]);
   console.log('PASS three live battle themes: '+browserName+' '+width+'×'+height);
   await page.close();
  }
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
