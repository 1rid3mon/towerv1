'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const sectors = require('../endless-sectors.js');
const scout = require('../field-survey.js');

test('scout ranks depend on recorded sector victories, not the current wave or incidental stats',()=>{
    for (const cleared of [undefined,-1,'3',NaN,Infinity,1.5,0]) {
        const result = scout.progress({wave:30,highestWave:30,bossKills:10,cleared},'tr');
        assert.deepEqual(result,{
            rank:1,rankName:'Saha taraması',
            next:{rank:2,name:'Uzak tarama',completed:0,required:1,text:'İlk sektörü tamamla.'},boss:null
        });
    }
    assert.equal(scout.progress(null,'toString').rank,1);
    const afterFirst = scout.progress({wave:11,cleared:1},'tr');
    assert.equal(afterFirst.rank,2);
    assert.equal(afterFirst.boss.tactical,null);
    assert.deepEqual(afterFirst.next,{rank:3,name:'Taktik dosyası',completed:1,required:3,text:'Üç sektör tamamla.'});
    assert.equal(scout.progress({wave:21,cleared:2},'tr').next.completed,2);
    const afterThird = scout.progress({wave:31,cleared:3},'tr');
    assert.equal(afterThird.rank,3);
    assert.equal(afterThird.next,null);
    assert.ok(afterThird.boss.tactical);
    assert.deepEqual(scout.progress({wave:31,cleared:18},'tr'),afterThird,'mature saves have the same maximum rank');
});

test('long-range scan shares the real boss checkpoint, with live, outgoing, and retry semantics',()=>{
    const scans = [[11,false,15,4,'mid'],[19,false,20,1,'sector'],[20,false,20,0,'sector'],
        [20,true,25,5,'mid'],[29,false,30,1,'sector'],[44,false,45,1,'mid']];
    for(const [wave,skipCurrent,target,remaining,kind] of scans) {
        const boss=scout.progress({wave,skipCurrent,cleared:2},'en').boss;
        assert.deepEqual([boss.wave,boss.remaining,boss.kind],[target,remaining,kind]);
        const goal=sectors.bossGoal(wave,skipCurrent);
        assert.equal(boss.wave,goal.wave);
        assert.equal(boss.remaining,goal.remaining);
    }
    assert.equal(scout.progress({wave:20,cleared:2},'en').boss.distance,'This wave');
    assert.equal(scout.progress({wave:19,cleared:2},'en').boss.distance,'1 wave left');
    assert.equal(scout.progress({wave:18,cleared:2},'en').boss.distance,'2 waves left');
    for(const wave of ['11',NaN,Infinity,Number.MAX_SAFE_INTEGER,0]) {
        assert.equal(scout.progress({wave,cleared:3},'en').boss,null);
    }
});

test('all four languages have distinct reads for each of the five actual boss families',()=>{
    const languages=['tr','en','de','es'];
    const futureWaves=[5,15,25,35,45];
    const titles=languages.map(lang=>{
        let names=new Set();
        const reads=futureWaves.map(wave=>{
            const result=scout.progress(Object.freeze({wave,cleared:3}),lang).boss;
            assert.ok(result.name && result.tactical.advice && result.tactical.title && result.distance);
            names.add(result.name);
            return result.tactical;
        });
        assert.equal(names.size,5);
        assert.equal(new Set(reads.map(r=>r.title)).size,5);
        assert.deepEqual(reads.map(x=>x.upgrade),['shield','range','maxHp','damage','shield']);
        return reads[0].title;
    });
    assert.equal(new Set(titles).size,languages.length);
    assert.equal(scout.progress({wave:35,cleared:3},'es').boss.name,'Kryos, soberano polar');
    assert.equal(scout.progress({wave:35,cleared:3},'de').boss.distance,'Diese Welle');
    assert.deepEqual(scout.progress({wave:35,cleared:3},'unsupported'),scout.progress({wave:35,cleared:3},'tr'));
});

test('field observations and the first fog forecast are unchanged by scouting progression',()=>{
    const fog = scout.fogBrief(6,'tr');
    assert.equal(fog.state,'forecast');
    assert.equal(scout.fogBrief(7,'tr').state,'active');
    assert.equal(scout.fogBrief(8,'tr'),null);
    assert.equal(scout.assess({boss:true,hull:0.1}),'boss');
    assert.equal(scout.assess({hull:0.1}),'hull');
    assert.equal(scout.assess({anomaly:'fog'}),'fog');
    assert.equal(scout.assess({contacts:8}),'swarm');
    assert.equal(scout.assess(),'clear');
});

test('visits are limited to fog and new sectors, never boss waves',()=>{
 for(const wave of [0,1,5,8,10,15,20,25,30,'11',11.5])assert.equal(scout.visitKind(wave),'');
 for(const wave of [6,7])assert.equal(scout.visitKind(wave),'fog');
 for(const wave of [11,21,51])assert.equal(scout.visitKind(wave),'sector');
});
