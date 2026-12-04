// Exercise every real tower appearance using packaged Android assets.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]||'.'),origin='https://appassets.androidplatform.net';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml'};
(async()=>{
 const engine=process.env.BROWSER_ENGINE||'chromium';
 const browser=await ({webkit,chromium})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  for(const [width,height] of [[568,320],[390,780],[1180,820]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR'});
   try{
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const url=new URL(r.request().url()), file=path.resolve(root,'.'+url.pathname);
      if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
      return r.fulfill({path:file,contentType:types[path.extname(file)]||'application/octet-stream'});
    });
    await page.goto(origin+'/index.html');
    await page.waitForFunction(()=>typeof drawCustomTowerSkin==='function'&&typeof game!=='undefined');
    // Disposable ownership fixture for one previously available skin. No live account.
    await page.evaluate(()=>game.ownedSkins=[...new Set([...game.ownedSkins,'dgdvrn'])]);
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    if(width>height)await page.locator('#meta-command-rail').getByRole('button',{name:'Envanter',exact:true}).tap();
    else{
      await page.locator('#mobilePanelToggleBtn').tap();
      await page.locator('#tab-btn-items').tap();
    }
    await page.locator('#inv-sub-skins').tap();
    const list=page.locator('#skins-inventory-list');
    assert.equal(await list.locator('canvas').count(),38);
    const summary=await list.evaluate(el=>{
      function read(c,alpha=160){
        const g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height).data;
        let filled=0,edge=0,neon=0;const data=[];
        for(let i=0;i<d.length;i+=4){
          const a=d[i+3],x=(i/4)%c.width,y=Math.floor(i/4/c.width);
          if(a>=alpha){
            filled++;
            const rgb=[d[i],d[i+1],d[i+2]];
            if(Math.max(...rgb)-Math.min(...rgb)>100&&Math.max(...rgb)>170)neon++;
            if(x===0||y===0||x===c.width-1||y===c.height-1)edge++;
          }
          data.push(a>=alpha);
        }
        return {filled,edge,neon,data};
      }
      const gallery=Array.from(el.querySelectorAll('canvas'),c=>read(c));
      const minimum=Math.min(...gallery.map(x=>x.filled));
      const outlines=new Set(gallery.map(x=>x.data.join('+')));
      const aim=document.createElement('canvas');aim.width=94;aim.height=94;
      const ctx=aim.getContext('2d');
      const draw=(angle,recoil,barrels)=>{
        ctx.clearRect(0,0,94,94);ctx.save();ctx.translate(47,47);
        drawCustomTowerSkin(ctx,'default_cyber',angle,recoil,barrels,1700);ctx.restore();
        return Array.from(ctx.getImageData(0,0,94,94).data).join(',');
      };
      return {registered:[...TowerLostSignalTowers.IDS].sort(),expected:Object.keys(SKIN_DATABASE).sort(),minimum,
        shapes:outlines.size,cropped:gallery.filter(x=>x.edge).length,neon:gallery.reduce((a,b)=>a+b.neon,0),
        aimChanges:draw(0,0,3)!==draw(Math.PI/2,0,3),recoilChanges:draw(0,0,2)!==draw(0,3,2),
        barrelCountChanges:draw(0,0,1)!==draw(0,0,3)};
    });
    assert.deepEqual(summary.registered,summary.expected);
    assert.ok(summary.minimum>=720,JSON.stringify(summary));
    assert.equal(summary.shapes,38,'all 38 outlines visibly differ in small inventory');
    assert.equal(summary.cropped,0,'no matte appearance intersects preview canvas edge');
    assert.equal(summary.neon,0,'matte palette excludes high saturation highlights at rest');
    assert.ok(summary.aimChanges&&summary.recoilChanges&&summary.barrelCountChanges);
    assert.equal(await page.locator('#inv-sub-skins').getAttribute('aria-pressed'),'true');
    const gated=list.locator('[data-cosmetic-state="locked"]').filter({has:page.locator('.cosmetic-lock-source')}).first();
    assert.equal(await gated.evaluate(el=>el.tagName+':'+getComputedStyle(el).opacity),'ARTICLE:1');
    assert.match(await gated.locator('.cosmetic-lock-source').innerText(),/Pass|Pase/);
    const owned=list.locator("[onclick=\"selectTowerSkin('dgdvrn')\"]");
    assert.equal(await owned.evaluate(el=>el.tagName),'BUTTON');
    await owned.focus();
    await owned.press('Enter');
    assert.equal(await owned.getAttribute('aria-pressed'),'true');
    assert.equal(await owned.evaluate(el=>el===document.activeElement),true);
    assert.equal(await page.evaluate(()=>game.activeSkin),'dgdvrn');
    if(process.env.TOWER_MATTE_EVIDENCE&&width===1180){
      const dir=process.env.TOWER_MATTE_EVIDENCE;
      fs.mkdirSync(dir,{recursive:true});
      await page.screenshot({path:path.join(dir,engine+'-picker.png')});
      const data=await page.evaluate(()=>{
        const g=document.createElement('canvas');g.width=768;g.height=550;
        const c=g.getContext('2d');c.fillStyle='#242826';c.fillRect(0,0,g.width,g.height);
        for(const [i,id] of Object.keys(SKIN_DATABASE).entries()){
          const x=(i%8)*96,y=35+Math.floor(i/8)*100;
          c.fillStyle=(i%2)?'#303431':'#3a352d';c.fillRect(x+1,y+1,94,98);
          c.save();c.translate(x+48,y+44);drawCustomTowerSkin(c,id,-.25,0,1,0);c.restore();
          c.font='10px sans-serif';c.fillStyle='#d4ccbc';c.textAlign='center';
          c.fillText(SKIN_DATABASE[id].name,x+48,y+85,86);
        }
        c.font='bold 16px sans-serif';c.textAlign='left';c.fillStyle='#e0d8c7';
        c.fillText('LOST SIGNAL / ATÖLYE KATALOĞU',10,24);
        return g.toDataURL('image/png').split(',')[1];
      });
      fs.writeFileSync(path.join(dir,engine+'-tower-gallery.png'),Buffer.from(data,'base64'));
    }
    assert.deepEqual(errors,[]);
    console.log('PASS matte tower inventory + touch equip + 38 silhouettes + aim',engine,width,height);
   }finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
