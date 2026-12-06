'use strict';
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]),out=process.env.RELAY_FX_STILLS,engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const origin='https://relay-fx.example.test',types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
(async()=>{
 const browser=await ({chromium,webkit})[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 if(out)fs.mkdirSync(out,{recursive:true});
 const baseline=new Map();
 try{
  for(const reduced of [false,true]){
   const page=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   try{
    await page.route('**/*',r=>{
     const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
     if(u.origin!==origin||!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.abort();
     return r.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'});
    });
    await page.addInitScript(()=>{
     const queue=new Map();let i=0;
     window.requestAnimationFrame=fn=>{queue.set(++i,fn);return i;};
     window.cancelAnimationFrame=id=>queue.delete(id);
     window.fxStep=time=>{const entries=[...queue];queue.clear();for(const [,f] of entries)f(time);};
     let fx;
     const hitModes=new Map();
     window.relayFxHits=hitModes;
     Object.defineProperty(window,'RelayPilotFx',{
      configurable:true,get:()=>fx,
      set(source){
       fx={...source,drawAction(context,s,opts){
        const e=s.events.findLast(e=>e.type==='release'&&Math.abs(e.time-s.time)<.115);
        if(!e)return source.drawAction(context,s,opts);
        const candidates=['stroke','fill','lineTo','ellipse'],tally={stroke:0,fill:0,lineTo:0,ellipse:0};
        const restores=candidates.map(k=>[k,context[k]]);
        // Count real Canvas calls only while the actual module draws, then
        // restore the context before the rest of the frame is rendered.
        for(const [k,fn] of restores)context[k]=function(...args){tally[k]++;return fn.apply(this,args);};
        let result;
        try{result=source.drawAction(context,s,opts);}finally{for(const [k,fn] of restores)context[k]=fn;}
        const label=e.kind+'-'+e.pulse;
        if(!hitModes.has(label)&&result>0) {
         const hud=document.querySelector('.call');
         hitModes.set(label,{result,tally,reduced:opts.reduced,hud:!!hud?.textContent});
        }
        return result;
       }};
      }
     });
    });
    await page.goto(origin+'/relay-pilot.html');
    await page.locator('[data-start]').tap();
    await page.locator('main[data-state=fight]').waitFor();
    const seen=new Set();
    let finale='';
    for(let t=0;t<=88000;t+=100){
     const frame=await page.evaluate(time=>{
      fxStep(time);
      const main=document.querySelector('main'),ready=k=>main.querySelector('[data-skill='+k+']').dataset.ready==='now';
      return {mode:main.dataset.state,guard:ready('guard'),break:ready('break'),hits:[...relayFxHits]};
     },t);
     for(const [name,stats] of frame.hits){
      if(seen.has(name))continue;seen.add(name);
      a.equal(stats.reduced,reduced,engine+' '+name+' media preference');
      a.ok(stats.result>0&&stats.result<=3&&stats.tally.stroke>0,JSON.stringify({name,stats}));
      a.ok(stats.tally.fill<=(reduced?3:18),JSON.stringify({name,stats}));
      if(!reduced)baseline.set(name,stats.tally);
      else if(name==='rupture-1'||name==='sweep-1'){
       a.ok(stats.tally.lineTo<baseline.get(name).lineTo,'reduced motion omits incidental geometry but retains the hit');
      }
      a.ok(stats.hud,'tactical HUD remains visible while the effect renders');
      if(out)await page.screenshot({path:path.join(out,engine+'-'+(reduced?'reduced':'normal')+'-'+name+'.png')});
     }
     if(frame.mode!=='fight'){finale=frame.mode;break;}
     // Use real touch events, not direct calls to the combat core.
     if(frame.guard||frame.break)await page.locator('[data-skill='+(frame.guard?'guard':'break')+']').tap();
    }
    a.equal(finale,'won');
    a.deepEqual([...seen].sort(),['rupture-1','surge-1','surge-2','sweep-1']);
    a.deepEqual(errors,[]);
    console.log('PASS integrated Relay effects',engine,reduced?'reduced':'regular','568x320; all four real releases, touch victory');
   }finally{await page.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
