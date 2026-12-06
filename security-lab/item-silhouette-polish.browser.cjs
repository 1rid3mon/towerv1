// Offline Archive acceptance: exercise the actual UI, then sample the same SVG or raster used by the grid at tiny display sizes.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const root=path.resolve(process.argv[2]||'.'),origin='https://appassets.androidplatform.net';
const preview=process.env.ITEM_ART_PREVIEW;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  for(const [width,height] of [[568,320],[390,780],[1180,820]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'tr-TR'});
   try{
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
     const u=new URL(route.request().url()),file=path.resolve(root,'.'+u.pathname);
     if(u.protocol==='data:'||u.protocol==='blob:')return route.continue();
     if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
     return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
    });
    await page.goto(origin+'/index.html');
    await page.locator('#mode-main-menu button[onclick*=endless]').tap();
    await page.evaluate(()=>MetaUI.open('archive'));
    const archive=page.locator('#meta-center[open] .meta-archive');
    await archive.waitFor();
    assert.equal(await archive.locator('.meta-item[data-item-id^="weapon_"] .meta-painted-item [data-station-art]').count(),60);
    for(const [item,file] of [['weapon_0','copper-echo-paint'],['weapon_1','dust-caster-paint'],['weapon_16','folding-scope-paint'],['weapon_17','riveted-hull-paint'],['weapon_2','current-fork-paint'],['weapon_18','relay-wheel-paint'],['weapon_3','relay-probe-paint'],['weapon_19','sand-mallet-paint'],['weapon_4','balance-barrel-paint'],['weapon_20','hull-collar-paint'],
     ['weapon_22','triple-impact-paint'],
     ['weapon_27','copper-lash-paint'],
     ['weapon_31','ember-core-paint'],
     ['weapon_47','turret-spanner-paint'],
     ['weapon_49','inverse-grip-paint'],
     ['weapon_35','sheet-clamp-paint'],
     ['weapon_40','lock-wedge-paint'],
     ['weapon_44','rubber-base-paint'],
     ['weapon_51','porcelain-stopper-paint'],
     ['weapon_58','iron-rib-paint'],
     ['weapon_6','resonance-arch-paint'],
     ['weapon_12','anomaly-hook-paint'],
     ['weapon_14','lost-mark-paint'],
     ['weapon_21','twin-lens-paint'],
     ['weapon_24','interference-loop-paint'],
     ['weapon_7','copper-trident'],
     ['weapon_9','tread-buffer'],
     ['weapon_15','ceramic-crook'],
     ['weapon_25','slate-elbow'],
     ['weapon_29','lead-seal'],
     ['weapon_37','chalk-cowl'],
     ['weapon_23','twin-pistons'],
     ['weapon_26','axial-turbine'],
     ['weapon_30','survey-wing'],
     ['weapon_36','short-shuttle'],
     ['weapon_46','thrust-hub'],
     ['weapon_55','hourglass-valve'],
     ['weapon_28','horizon-piton'],
     ['weapon_10','nova-porcelain'],
     ['weapon_34','lantern-lens'],
     ['weapon_41','foundry-elbow'],
     ['weapon_42','threshold-prism'],
     ['weapon_45','seam-bridge'],
     ['weapon_48','rail-roller'],
     ['weapon_53','polar-mirror'],
     ['weapon_57','slit-lens'],
     ['weapon_39','helix-drum'],
     ['weapon_59','horizon-relay'],
     ['weapon_43','bellows-casing'],
     ['weapon_5','muted-muffler'],
     ['weapon_8','ridged-cradle'],
     ['weapon_11','star-shard'],
     ['weapon_13','timing-cam'],
     ['weapon_32','collar-axle'],
     ['weapon_52','hook-filter']]){
     const art=archive.locator('[data-item-id="'+item+'"] .meta-painted-item img.station-sprite');
     assert.ok((await art.getAttribute('src')).endsWith('/'+file+'.webp'));
     await art.evaluate(img=>img.decode());
     assert.equal(await art.evaluate(img=>img.naturalWidth+'x'+img.naturalHeight),'192x192');
    }
    const measured=await archive.evaluate(async el=>{
     const drawSize=32, canvas=document.createElement('canvas');
     canvas.width=drawSize;canvas.height=drawSize;
     const ctx=canvas.getContext('2d',{willReadFrequently:true});
     const renderer=new XMLSerializer(), masks=[], lightFaces=[], colors=[], sizes=[];
     for(let i=0;i<60;i++){
      const card=el.querySelector('[data-item-id="weapon_'+i+'"]');
      const art=card.querySelector('[data-station-art="weapon_'+i+'"]'), icon=art.parentElement.getBoundingClientRect();
      sizes.push({width:icon.width,height:icon.height,wide:card.getBoundingClientRect().width});
      // Inline live SVG rather than a blob URL for WebKit's offline interceptor.
      // Raster artwork is decoded from its real staged URL.
      const url=art instanceof HTMLImageElement?(art.currentSrc||art.src):
       'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(renderer.serializeToString(art));
      const img=await new Promise((resolve,reject)=>{
       const el=new Image();
       el.onload=()=>resolve(el);
       el.onerror=()=>reject(new Error('Could not decode Archive item '+i));
       el.src=url;
      });
      ctx.clearRect(0,0,drawSize,drawSize);ctx.drawImage(img,0,0,drawSize,drawSize);
       const data=ctx.getImageData(0,0,drawSize,drawSize).data, outline=[], face=[];
       let visible=0, contrasting=0;
       for(let k=0;k<data.length;k+=4){
        const solid=data[k+3]>=166;
        outline.push(solid);
        const luma=.2126*data[k]+.7152*data[k+1]+.0722*data[k+2];
        face.push(solid&&luma>=121);
        if(solid){visible++;if(luma>=93)contrasting++;}
       }
       masks.push(outline);lightFaces.push(face);colors.push({visible,contrasting});
     }
     let minDistance=1,minContour=1,minPair=[],pairs=[];
     for(let i=0;i<masks.length;i++)for(let j=i+1;j<masks.length;j++){
      let union=0,differ=0,surface=0;
      for(let k=0;k<masks[i].length;k++){
       if(masks[i][k]||masks[j][k])union++;
       if(masks[i][k]!==masks[j][k])differ++;
       // Where both bodies occupy a pixel, distinguish cast cavities and highlights
       // in grayscale; a different rarity paint alone cannot supply a silhouette.
       else if(masks[i][k]&&lightFaces[i][k]!==lightFaces[j][k])surface++;
      }
      const distance=(differ+surface*.55)/union;minContour=Math.min(minContour,differ/union);pairs.push([i,j,distance,differ/union]);
      if(distance<minDistance){minDistance=distance;minPair=[i,j];}
     }
     return {sizes,colors,minDistance,minContour,minPair,closest:pairs.sort((a,b)=>a[2]-b[2]).slice(0,5)};
    });
    assert.ok(measured.sizes.every(box=>box.width>=32&&box.height>=32&&box.wide>box.width),JSON.stringify(measured.sizes));
    assert.ok(measured.colors.every(c=>c.visible>=135&&c.contrasting>=40),JSON.stringify(measured.colors));
    assert.ok(measured.minContour>=.15,'each silhouette must differ even without surface paint; '+JSON.stringify(measured.closest));
    assert.ok(measured.minDistance>=.24,'silhouette and internal grayscale forms remain distinct at 32px; '+JSON.stringify(measured.closest));
    const topOfList=await archive.evaluate(el=>{
     const frame=el.getBoundingClientRect(), cards=[...el.querySelectorAll('.meta-item[data-item-id^="weapon_"]')];
     return {visible:cards.filter(card=>{const r=card.getBoundingClientRect();return r.top>=frame.top && r.bottom<=frame.bottom;}).length,
      filters:[...el.querySelectorAll('[data-archive-filter],[data-archive-compact-filter]')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect().height)};
    });
    assert.ok(topOfList.filters.length>0&&topOfList.filters.every(h=>h>=44),'all filters remain touch targets');
    if(width===390)assert.ok(topOfList.visible>=2,'two full item cards visible without scrolling: '+JSON.stringify(topOfList));
    if(width===390){
     const compact=archive.locator('[data-archive-compact-filter]');
     if(await compact.isVisible()){
      await compact.selectOption('owned');assert.equal(await compact.inputValue(),'owned');
     }else{
      const owned=archive.locator('[data-archive-filter="owned"]');
      await owned.tap();assert.equal(await owned.getAttribute('aria-pressed'),'true');
     }
     assert.equal(await archive.locator('.meta-item[data-item-id^="weapon_"]').count(),0);
     if(await compact.isVisible())await compact.selectOption('all');
     else await archive.locator('[data-archive-filter="all"]').tap();
     assert.equal(await archive.locator('.meta-item[data-item-id^="weapon_"]').count(),60);
    }
    if(preview){
     fs.mkdirSync(preview,{recursive:true});
     await page.screenshot({path:path.join(preview,'archive-'+width+'x'+height+'.png')});
     if(width===1180){
      // Compare all small silhouettes together without publishing a new UI.
      await archive.evaluate(el=>{
       const sheet=document.createElement('aside');sheet.id='qa-item-lineup';
       sheet.style.cssText='position:fixed;inset:4px;z-index:200;display:grid;grid-template-columns:repeat(10,1fr);align-content:center;gap:8px;background:#2a2a23;padding:18px;color:#e3dccb;text-align:center';
       for(let i=0;i<60;i++){
        const item=el.querySelector('[data-item-id="weapon_'+i+'"]');
        const card=document.createElement('div'),label=document.createElement('span');
        const art=item.querySelector('[data-station-art]').cloneNode(true);
        art.style.cssText='display:block;margin:auto;width:58px;height:58px';
        label.textContent=item.querySelector('.meta-item-name').textContent;
        label.style.fontSize='10px';
        card.append(art,label);sheet.append(card);
       }
       el.append(sheet);
      });
      await page.locator('#qa-item-lineup').screenshot({path:path.join(preview,'archive-sixty-silhouettes.png')});
      await page.locator('#qa-item-lineup').evaluate(el=>el.remove());
     }
    }
    await page.evaluate(()=>{
     const pool=MetaConfig.equipment.filter(item=>item.rarity===0);
     const pick=(pool.findIndex(item=>item.id==='weapon_33')+.5)/pool.length;
     // Seed only the real click transaction; the intervening Canvas ticks keep normal randomness.
     document.querySelector('#meta-center .meta-footer button').addEventListener('click',()=>{
      const original=Math.random;let n=0;
      Math.random=()=>++n%2?.001:pick;
      setTimeout(()=>{Math.random=original;},0);
     },{capture:true,once:true});
    });
    await page.getByRole('button',{name:'Sandık aç · 100',exact:true}).tap();
    const overlay=page.locator('#meta-overlay[open] .meta-result .meta-painted-item');
    await overlay.waitFor();
    const crateArt=overlay.locator('img[data-station-art="weapon_33"]');
    await crateArt.evaluate(img=>img.decode());
    assert.equal(await crateArt.evaluate(img=>img.naturalWidth),192);
    assert.ok(await overlay.evaluate(e=>e.getBoundingClientRect().width>=32));
    const equal=page.locator('#meta-overlay[open] .loadout-compare[data-delta=same]');
    const forecast=await page.evaluate(()=>MetaRuntime.compareWeapon('weapon_33'));
    assert.ok(forecast.delta>0 && forecast.currentDamage===forecast.nextDamage,'starter equipment bonus does not necessarily round up to another hit point');
    assert.match(await equal.locator('.loadout-rounding-note').textContent(),/vuruş hasarı değişmez/,'UI explains why the actual hit count stays fixed');
    if(preview){
     await overlay.evaluate(el=>Promise.allSettled(el.closest('.meta-result').getAnimations().map(a=>a.finished)));
     await page.screenshot({path:path.join(preview,'crate-'+width+'x'+height+'.png')});
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',width+'x'+height,engine,'60 Archive artworks; min contour/whole raster difference =',measured.minContour.toFixed(3),measured.minDistance.toFixed(3));
   }finally{await context.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
