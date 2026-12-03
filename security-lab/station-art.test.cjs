const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const art=require('../data/station-art.js');

test('every real workshop upgrade and weapon has a complete filled illustration',()=>{
    const data=fs.readFileSync(require.resolve('../data.js'),'utf8');
    const defs=data.slice(data.indexOf('const UPGRADE_DEFS = {'),data.indexOf('const COMPANION_DEFS'));
    const upgrades=[...defs.matchAll(/^    (\w+): \{ category:/gm)].map(x=>x[1]);
    assert.equal(upgrades.length,18);
    const wanted=[...upgrades,...Array.from({length:32},(_,i)=>'weapon_'+i),'part','crystal','credits','crate','ark','slow','shield','emp','overload','signal'];
    for(const key of wanted){
        assert.ok(art.keys.includes(key),key+' is supported');
        const svg=art.svg(key);
        assert.match(svg,/viewBox="0 0 96 96"/);
        assert.ok((svg.match(/<path /g)||[]).length>=2,key+' has solid body geometry');
        assert.match(svg,/<linearGradient/);
        assert.doesNotMatch(svg,/<filter|<image|<script/); // No asset/filter dependencies.
    }
});

test('first sixteen weapons and other legacy miniatures keep identical markup',()=>{
    const legacy=art.keys.filter(key=>!key.startsWith('weapon_')||Number(key.slice(7))<16);
    const norm=svg=>svg.replace(/lsa\d+/g,'art');
    const baseline=JSON.stringify(legacy.map(k=>[norm(art.svg(k)),norm(art.svg(k,{color:'#ABC123'})),norm(art.markup(k))]));
    assert.equal(crypto.createHash('sha256').update(baseline).digest('hex'),
        'b0a5bf17ed61ef0b486e0489adf44ccfb6e10a9194c4ff3449754ffff385a37d');
});

test('32 weapons render with distinct geometry even under one accent, and new tier pairs share colors',()=>{
    const bodies=Array.from({length:32},(_,i)=>{
        const svg=art.svg('weapon_'+i,{color:'#abc123'});
        return [...svg.matchAll(/<path d="([^"]+)"/g)].map(match=>match[1]).join('|');
    });
    assert.equal(new Set(bodies).size,32);
    for(const geometry of bodies)assert.ok(geometry.length>40);
    const newOutlines=bodies.slice(16).map(geometry=>geometry.split('|')[0]);
    assert.equal(new Set(newOutlines).size,16,'new silhouettes differ before fine details');
    for(let i=16;i<32;i++){
        const color=svg=>svg.match(/offset="\.22" stop-color="(#[a-f0-9]+)"/i)[1];
        assert.equal(color(art.svg('weapon_'+i)),color(art.svg('weapon_'+(i-16))));
        assert.match(art.markup('weapon_'+i),new RegExp('data-station-art="weapon_'+i+'"'));
    }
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
    assert.ok(art.svg('weapon_15',{color:'#ABC123'}).includes('#ABC123'));
    const svg=art.svg('part',{color:'"><script>alert(1)</script>'});
    assert.doesNotMatch(svg,/<script|alert\(1\)/);
    assert.match(art.svg('unknown'),/data-station-art="crate"/);
});
