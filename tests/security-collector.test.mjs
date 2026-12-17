import {test} from 'node:test';
import assert from 'node:assert/strict';
import {collectWorkerSettings as collect} from '../scripts/cloudflare-readonly.mjs';
import {certifiedReport} from '../scripts/certified-security-report.mjs';
import {sealEvidence} from '../scripts/security-evidence-integrity.mjs';
test('collector uses fixed GET endpoint and strips binding values',async()=>{const r=await collect('a'.repeat(32),'school','fixture',async(url,opts)=>{assert.ok(url.startsWith('https://api.cloudflare.com/'));assert.equal(opts.method,'GET');assert.equal(opts.redirect,'error');return {status:200,json:async()=>({success:true,errors:[],result:{bindings:[{name:'KEY',type:'plain_text',text:'private'}]}})};});assert.deepEqual(r.bindings,[{name:'KEY',type:'plain_text'}]);});
test('collector rejects API failure',async()=>assert.rejects(()=>collect('a'.repeat(32),'school','fixture',async()=>({status:403,json:async()=>({success:false})}))));
test('signed evidence does not authorize production',()=>{const key=Buffer.alloc(32,1),now=Date.now(),payload=JSON.stringify({target:'school',checkedAt:new Date(now).toISOString(),evidence:[]});const r=certifiedReport({complete:false,entries:[]},{payload,signature:sealEvidence(payload,key)},key,'school',[],now);assert.equal(r.evidenceAuthenticated,true);assert.equal(r.accepted,false);assert.equal(r.productionAuthorized,false);});
test('tampered envelope rejected',()=>assert.equal(certifiedReport({}, {payload:'{}',signature:'0'.repeat(64)},Buffer.alloc(32,1),'school').accepted,false));
