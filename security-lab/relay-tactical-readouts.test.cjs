'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const g=require('../dungeon-relay-pilot-core');
const unit=(o)=>({kind:'bulwark',hp:72,shield:true,next:2,stunUntil:0,range:.55,lane:0,...o});

test('a visible active pulse takes priority over both a nearer obstacle and the escort protector',()=>{
 const s=g.create();s.time=2;
 const near=unit({id:1,range:.8}), protector=unit({id:2,range:.59,formation:'same'}),
  escort=unit({id:3,kind:'cutter',shield:false,range:.4,formation:'same'}),
  caution=unit({id:4,range:.36,lane:1,pulseAt:2.4}), hidden=unit({id:5,range:.08,pulseAt:2.08});
 s.targets=[near,protector,escort,caution,hidden];
 a.equal(g.covering(s,escort),protector);
 a.equal(g.breakTarget(s),caution);
 a.equal(g.prompts(s).break,true);
 a.equal(g.action(s,'break'),true);
 a.deepEqual(s.events.map(e=>[e.type,e.id??e.target]),[['screen-cancel',4],['shatter',4],['support-aim',4]]);
 a.ok(near.shield&&protector.shield&&hidden.shield);
 a.equal(g.breakTarget(s),protector);
 a.equal(g.prompts(s).break,false,'cooldown still enforced');
});
test('no target or cue while the shield is outside its readable attack or normal break range',()=>{
 const s=g.create(); s.targets=[unit({id:1,range:.33}),unit({id:2,range:.95}),unit({id:3,hp:0})];
 a.equal(g.breakTarget(s),null);a.equal(g.prompts(s).break,false);a.equal(g.action(s,'break'),false);
 s.targets[0].pulseAt=.2;
 a.equal(g.breakTarget(s),s.targets[0]);a.equal(g.prompts(s).break,true);
});
test('the first and second Surge protection indicators reflect real contact times',()=>{
 const s=g.create();s.phase='boss';s.time=3;
 s.boss={state:'tell',current:{id:'surge'},until:3.3};
 s.guardUntil=3.48;s.guardReady=6;
 a.deepEqual(g.bossWarning(s),{kind:'surge',beat:1,beats:2,first:3.3,last:3.6199999999999997,coversFirst:true,coversAll:false,now:false,locked:false});
 a.equal(g.prompts(s).guard,false);
 s.boss.state='pulse';s.boss.until=3.62;s.time=3.31;s.guardReady=3.2;
 const pulse=g.bossWarning(s);
 a.equal(pulse.beat,2);a.equal(pulse.coversAll,false);a.equal(pulse.now,true);a.equal(g.prompts(s).guard,true);
 s.guardUntil=4;
 a.equal(g.bossWarning(s).coversAll,true);a.equal(g.prompts(s).guard,false);
 s.boss.state='open';a.equal(g.bossWarning(s),null);
});

test('a staged escort cannot be broken before its protected Cutter becomes readable',()=>{
 const s=g.create(),lead=unit({range:.30,formation:'entry',pulseAt:.3}),
  cutter=unit({kind:'cutter',shield:false,range:.15,formation:'entry'});
 s.targets=[lead,cutter];
 a.equal(g.breakTarget(s),null);
 lead.range=.33;cutter.range=.18;
 a.equal(g.breakTarget(s),lead);a.equal(g.prompts(s).break,true);
});


test('overlapping shield warnings select the same earliest emitter as the interruption',()=>{
 const s=g.create(null,2); s.time=12;
 const far = unit({id:1,lane:0,range:.65,pulseAt:12.77}),
  near = unit({id:2,lane:1,range:.59,pulseAt:12.24}),
  dead = unit({id:3,lane:1,range:.68,pulseAt:12.08,hp:0}),
  disabled = unit({id:4,lane:1,range:.71,pulseAt:12.05,shield:false});
 s.targets=[far,dead,disabled,near];
 a.equal(g.screenThreat(s),near);
 a.equal(g.breakTarget(s),near);
 a.equal(g.action(s,'break'),true);
 a.equal(g.screenThreat(s),far);
 a.equal(s.events.find(e=>e.type==='screen-cancel').id,near.id);
 far.pulseAt=s.time;
 a.equal(g.screenThreat(s),null);
});
test('an early spent guard is not advised when cooldown outlasts the contact',()=>{
 const s=g.create(null,2); s.phase='boss';s.nextShot=999;s.time=15;
 s.boss={state:'tell',current:{id:'surge'},until:15.3};
 s.guardReady=18.2;s.guardUntil=15.04;
 a.equal(g.bossWarning(s).locked,true);
 a.equal(g.bossWarning(s).now,false);
 a.equal(g.prompts(s).guard,false);
 s.guardReady=15.12;
 a.equal(g.bossWarning(s).locked,false,'guard becomes available ahead of first contact');
 a.equal(g.bossWarning(s).now,false,'button is still cooling at the present tick');
 s.time=15.18;
 a.equal(g.bossWarning(s).now,true);
});
