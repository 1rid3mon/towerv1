'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const input=require('../relay-pilot-input.js');
test('Siper and Kırıcı entered in the same render frame keep tap order',()=>{
 let t=0;const q=input.create(()=>t);
 assert(q.push('guard'));assert(q.push('break'));assert.equal(q.push('guard'),false);
 t+=20;assert.equal(q.next(),'guard');
 t+=20;assert.equal(q.next(),'break');assert.equal(q.next(),null);
});
test('Held or repeated keys do not queue repeats before the first dispatch',()=>{
 const q=input.create(()=>0);
 assert.equal(q.push('pause'),false);
 assert(q.push('break'));assert.equal(q.push('break'),false);assert.equal(q.next(),'break');
 assert(q.push('break'));assert.equal(q.next(),'break');
});
test('An old guard does not activate after returning or restarting',()=>{
 let t=0;const q=input.create(()=>t);
 assert(q.push('guard'));t+=input.maxAge+1;assert.equal(q.next(),null);
 assert(q.push('break'));q.clear();assert.equal(q.next(),null);
});
test('At the time limit a valid touch is still allowed exactly once',()=>{
 let t=0;const q=input.create(()=>t);
 assert(q.push('guard'));t=input.maxAge;assert.equal(q.next(),'guard');assert.equal(q.next(),null);
});
