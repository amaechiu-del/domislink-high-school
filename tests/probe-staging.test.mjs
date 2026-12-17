import {test} from 'node:test';
import assert from 'node:assert/strict';
import {probeStaging} from '../scripts/probe-staging.mjs';
test('probes exact hostname, never follow redirects or certify Access',async()=>{
 const calls=[];const r=await probeStaging({clientId:'fixture-id',clientSecret:'fixture-secret'},async(url,opts)=>{calls.push({url,opts});return calls.length===1?new Response(null,{status:403}):Response.json(calls.length===2?{service:'domislink-high-school',status:'ok'}:{status:'ready',checks:{ASSETS:true,DB:true,CACHE:true}});});
 assert.equal(calls.length,3);assert.ok(calls.every(c=>c.url.startsWith('https://highschool-staging.domislink.com/')&&c.opts.redirect==='manual'));assert.deepEqual(calls[0].opts.headers,{});assert.equal(r.fullReadinessObserved,true);assert.equal(r.accessVerified,false);assert.equal(r.complete,false);assert.ok(!JSON.stringify(r).includes('fixture-secret'));
});
test('missing database is not full readiness',async()=>{const r=await probeStaging({clientId:'id',clientSecret:'secret'},async()=>Response.json({status:'not_ready',checks:{ASSETS:true,DB:false,CACHE:true}},{status:503}));assert.equal(r.fullReadinessObserved,false);assert.equal(r.anonymousDeniedObserved,false);});
test('missing credentials fail before network',async()=>assert.rejects(()=>probeStaging({},()=>{throw Error('unexpected network');}),/Missing Access/));
