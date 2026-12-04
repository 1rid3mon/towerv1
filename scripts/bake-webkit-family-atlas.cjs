/* Regenerate the static WebKit fallback from the same vector painter.
 * node scripts/bake-webkit-family-atlas.cjs
 * Needs Playwright's Chromium (or CHROMIUM_PATH) and Pillow for lossless WebP.
 */
'use strict';
const {readFileSync, writeFileSync, mkdtempSync, rmSync}=require('node:fs');
const {spawnSync}=require('node:child_process');
const {tmpdir}=require('node:os');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');
(async()=>{
 const source=readFileSync(path.join(root,'lost-signal-enemy-families-v17.js'),'utf8');
 const recipe=`window.bakeFamilyAtlas=()=>{
   const cv=document.createElement('canvas');
   cv.width=600;cv.height=480;
   const c=cv.getContext('2d');
   for(let i=0;i<IDS.length;i++){
     const x=(i%5)*120,y=Math.floor(i/5)*120,def=FAMILIES[IDS[i]];
     c.save();c.translate(x+60,y+60);c.scale(2,2);
     backing(c,22,def.accent);paintFamily(c,def.kind,22,def.accent);
     c.restore();
   }
   return cv.toDataURL('image/png').split(',')[1];
 };`;
 const splice=source.lastIndexOf('})(typeof window');
 if(splice<0)throw Error('Missing family script boundary');
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
 const tmp=mkdtempSync(path.join(tmpdir(),'tower-family-atlas-'));
 try{
   const page=await browser.newPage();
   await page.addScriptTag({content:source.slice(0,splice)+recipe+source.slice(splice)});
   const data=await page.evaluate(()=>window.bakeFamilyAtlas());
   const file=path.join(tmp,'atlas.png');
   writeFileSync(file,Buffer.from(data,'base64'));
   const dest=path.join(root,'assets/enemies/v17/fallback/industrial.webp');
   const result=spawnSync('python3',['-c','from PIL import Image;import sys;Image.open(sys.argv[1]).save(sys.argv[2],lossless=True,method=6)',file,dest],{stdio:'inherit'});
   if(result.status!==0)throw Error('Lossless WebP export failed');
 }finally{await browser.close();rmSync(tmp,{recursive:true,force:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
