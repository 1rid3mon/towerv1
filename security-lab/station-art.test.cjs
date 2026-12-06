const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const path=require('node:path');
const art=require('../data/station-art.js');
const handPainted=new Set(['weapon_0','weapon_34']);

test('every real workshop upgrade and weapon has a complete filled illustration',()=>{
    const data=fs.readFileSync(require.resolve('../data.js'),'utf8');
    const defs=data.slice(data.indexOf('const UPGRADE_DEFS = {'),data.indexOf('const COMPANION_DEFS'));
    const upgrades=[...defs.matchAll(/^    (\w+): \{ category:/gm)].map(x=>x[1]);
    assert.equal(upgrades.length,18);
    const wanted=[...upgrades,...Array.from({length:60},(_,i)=>'weapon_'+i),'part','crystal','credits','crate','ark','slow','shield','emp','overload','signal'];
    for(const key of wanted){
        assert.ok(art.keys.includes(key),key+' is supported');
        const svg=art.svg(key);
        assert.match(svg,/viewBox="0 0 96 96"/);
        assert.ok((svg.match(/<path /g)||[]).length>=2,key+' has solid body geometry');
        if (handPainted.has(key)) {
            assert.ok(new Set([...svg.matchAll(/fill="(#[0-9a-f]{6})"/gi)].map(m=>m[1])).size>=6,key+' has distinct painted facets');
            assert.match(svg,/<g stroke="#[0-9a-f]{6}" stroke-width="3\.4"/,key+' keeps a readable ink contour');
        } else assert.match(svg,/<linearGradient/);
        assert.doesNotMatch(svg,/<filter|<image|<script/); // No asset/filter dependencies.
    }
});

test('non-equipment skill, resource and upgrade miniatures keep identical markup',()=>{
    const legacy=art.keys.filter(key=>!key.startsWith('weapon_'));
    const norm=svg=>svg.replace(/lsa\d+/g,'art');
    const baseline=JSON.stringify(legacy.map(k=>[norm(art.svg(k)),norm(art.svg(k,{color:'#ABC123'})),norm(art.markup(k))]));
    assert.equal(crypto.createHash('sha256').update(baseline).digest('hex'),
        'd4d3eabcd98ec2af8165899946f8adf0e3b4063743486a679b1680f15275bda0');
});

test('60 equipment records have individually authored geometry and no neon glows',()=>{
    const bodies=Array.from({length:60},(_,i)=>{
        const svg=art.svg('weapon_'+i,{color:'#abc123'}).replace(/<defs>[\s\S]*?<\/defs>/g,'');
        return [...svg.matchAll(/<path\b[^>]*\sd="([^"]+)"/g)].map(match=>match[1]).join('|');
    });
    assert.equal(new Set(bodies).size,60);
    for(const geometry of bodies)assert.ok(geometry.length>40);
    const outlines=bodies.map(geometry=>geometry.split('|')[0]);
    assert.equal(new Set(outlines).size,60,'every silhouette differs before fine details');
    const raster=[];
    for(let i=0;i<60;i++){
        const markup=art.markup('weapon_'+i,{color:'#ff00ff'});
        assert.match(markup,new RegExp('data-station-art="weapon_'+i+'"'));
        if(markup.startsWith('<img ')){
            raster.push(i);
            const src=markup.match(/src="(assets\/station\/foundry\/[a-z0-9-]+\.webp)"/)?.[1];
            assert.ok(src,'archive raster uses a checked-in relative URL');
            const asset=fs.readFileSync(path.join(__dirname,'..',src));
            assert.equal(asset.toString('ascii',8,12),'WEBP');
            assert.ok(asset.length<45000,'small UI icon payload');
            assert.match(markup,/alt=""/);
        }else{
            if (handPainted.has('weapon_'+i)) assert.ok((markup.match(/<path /g)||[]).length>=8);
            else assert.match(markup,/fill-rule="evenodd"/);
            assert.doesNotMatch(markup,/<filter|<radialGradient|#ff00ff|<image/i);
        }
    }
    assert.deepEqual(raster,[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59]);
});

test('SVG gradient IDs never collide when icons are repeated in one page',()=>{
    const seen=new Set();
    for(let i=0;i<120;i++){
        const svg=art.svg(art.keys[i%art.keys.length]);
        const ids=[...svg.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
        for(const id of ids){assert.equal(seen.has(id),false);seen.add(id);}
        for(const ref of svg.matchAll(/url\(#([^)]+)\)/g))assert.ok(ids.includes(ref[1]));
    }
});

test('rarity accents accept hex colors and reject injected markup',()=>{
    assert.ok(art.svg('part',{color:'#ABC123'}).includes('#ABC123'));
    const norm=svg=>svg.replace(/lsa\d+/g,'art');
    assert.notEqual(norm(art.svg('weapon_15',{color:'#abc123'})),norm(art.svg('weapon_15')));
    assert.equal(norm(art.svg('weapon_15',{color:'<spoof>'})),norm(art.svg('weapon_15')));
    const svg=art.svg('part',{color:'"><script>alert(1)</script>'});
    assert.doesNotMatch(svg,/<script|alert\(1\)/);
    assert.match(art.svg('unknown'),/data-station-art="crate"/);
});
