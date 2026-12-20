import {test} from 'node:test';
import assert from 'node:assert/strict';
import {probeStaging} from '../scripts/probe-staging.mjs';
test('probes exact hostname, never follow redirects or certify Access',async()=>{
 const calls=[];const r=await probeStaging({clientId:'fixture-id',clientSecret:'fixture-secret'},async(url,opts)=>{calls.push({url,opts});return calls.length===1?new Response(null,{status:403}):Response.json(calls.length===2?{service:'domislink-high-school',status:'ok'}:{status:'ready',checks:{ASSETS:true,DB:true,CACHE:true}});});
 assert.equal(calls.length,3);assert.ok(calls.every(c=>c.url.startsWith('https://highschool-staging.domislink.com/')&&c.opts.redirect==='manual'));assert.deepEqual(calls[0].opts.headers,{});assert.equal(r.fullReadinessObserved,true);assert.equal(r.accessVerified,false);assert.equal(r.complete,false);assert.ok(!JSON.stringify(r).includes('fixture-secret'));
});
test('missing database is not full readiness',async()=>{const r=await probeStaging({clientId:'id',clientSecret:'secret'},async()=>Response.json({status:'not_ready',checks:{ASSETS:true,DB:false,CACHE:true}},{status:503}));assert.equal(r.fullReadinessObserved,false);assert.equal(r.anonymousDeniedObserved,false);});
test('missing credentials fail before network',async()=>assert.rejects(()=>probeStaging({},()=>{throw Error('unexpected network');}),/Missing or invalid Access/));
const team='https://test-team.cloudflareaccess.com',creds={clientId:'test-id',clientSecret:'test-secret',accessTeamOrigin:team};
const health=()=>Response.json({service:'domislink-high-school',status:'ok'});
const ready=()=>Response.json({status:'ready',checks:{ASSETS:true,DB:true,CACHE:true}});
const redirect=(destination)=>new Response(null,{status:302,headers:{location:destination}});
const sequence=(...factories)=>async()=>factories.shift()();
test('exact configured Access redirect counts as observed denial, never acceptance',async()=>{
 const r=await probeStaging(creds,sequence(()=>redirect(team+'/cdn-cgi/access/login/example?state=private'),health,ready));
 assert.equal(r.verifiedTeamRedirect,true);assert.equal(r.anonymousDeniedObserved,true);assert.equal(r.fullReadinessObserved,true);assert.equal(r.accessVerified,false);assert.ok(!JSON.stringify(r).includes('private'));});
test('unknown team and attacker suffix redirects not treated as protection',async()=>{
 for(const destination of ['https://other.cloudflareaccess.com/cdn-cgi/access/login/example','https://test-team.cloudflareaccess.com.evil.invalid/cdn-cgi/access/login/example',team+'/other']){
  const r=await probeStaging(creds,sequence(()=>redirect(destination),health,ready));assert.equal(r.anonymousDeniedObserved,false);assert.equal(r.fullReadinessObserved,false);
 }
});
test('credentials never sent to unapproved hosts and invalid team rejected before fetching',async()=>assert.rejects(()=>probeStaging({...creds,accessTeamOrigin:'https://example.invalid'},()=>{throw Error('unexpected network');}),/Invalid Access team/));
test('public health cannot count as full protected readiness',async()=>{const r=await probeStaging(creds,sequence(health,health,ready));assert.equal(r.fullReadinessObserved,false);});
test('wrong or erroring authenticated service cannot count as ready',async()=>{const r=await probeStaging(creds,sequence(()=>new Response(null,{status:403}),()=>Response.json({service:'other',status:'ok'},{status:200}),ready));assert.equal(r.fullReadinessObserved,false);});
test('explicit absent D1 is bootstrap only',async()=>{const r=await probeStaging(creds,sequence(()=>redirect(team+'/cdn-cgi/access/login/example'),health,()=>Response.json({status:'not_ready',checks:{ASSETS:true,CACHE:true,DB:false}},{status:503})));assert.equal(r.bootstrapObserved,true);assert.equal(r.fullReadinessObserved,false);assert.equal(r.complete,false);});
test('oversized or non-json response does not certify readiness',async()=>{const r=await probeStaging(creds,sequence(()=>new Response(null,{status:403}),health,()=>Response.json({status:'ready',checks:{ASSETS:true,DB:true,CACHE:true},padding:'x'.repeat(70000)})));assert.equal(r.fullReadinessObserved,false);});
