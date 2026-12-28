import test from 'node:test';
import assert from 'node:assert/strict';
import {guardianConsentStatus} from '../src/guardian-consent-status.mjs';
import {tenantApi} from '../src/tenant-api.mjs';
test('consent lookup returns status only and scopes both queries',async()=>{
 const calls=[];const db={prepare:q=>({bind:(...args)=>({first:async()=>{calls.push(args);return q.includes('age_group')?{age_group:'minor'}:{valid:1,evidence_id:'private'};}})})};
 assert.deepEqual(await guardianConsentStatus(db,{tenantId:'school',learnerId:'student',courseId:'math',now:50}),{status:'verified'});
 assert.deepEqual(calls,[['school','student'],['school','student','math',50,50]]);
});
test('consent endpoint fails closed',async()=>{
 const req=new Request('https://school.domislink.com/api/tenants/school/guardian-consent-status?courseId=math');
 assert.equal((await tenantApi(req,{})).status,503);
 assert.equal((await tenantApi(req,{TENANT_API_ENABLED:'true',ENROLLMENT_SUBMISSION_ENABLED:'true',DB:{},SSO_CLIENT_ID:'school',SSO_ACCESS_TOKEN_USE:'access'})).status,401);
});
