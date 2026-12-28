import test from 'node:test';
import assert from 'node:assert/strict';
import {guardianConsentApi} from '../src/guardian-consent-api.mjs';
import {tenantApi} from '../src/tenant-api.mjs';
const url='https://school.domislink.com/api/tenants/school/guardian-consent/issue';
test('mutation disabled by default',async()=>assert.equal((await tenantApi(new Request(url,{method:'POST'}),{})).status,503));
test('unapproved policy fails before database access',async()=>{
 const req=new Request(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({learnerId:'child',courseId:'math',accepted:true,policyVersion:'old'})});
 const r=await guardianConsentApi(req,{tenantId:'school',action:'issue',policyVersion:'new',authorize:async()=>({allowed:true,tenantId:'school',sub:'guardian'})});
 assert.equal(r.status,400);
});
