import test from 'node:test';
import assert from 'node:assert/strict';
import {issueGuardianConsent} from '../src/guardian-consent-issuance.mjs';
import {revokeGuardianConsent} from '../src/guardian-consent-revocation.mjs';
const principal={allowed:true,tenantId:'school',sub:'guardian'};
test('issuance requires explicit consent',async()=>{
 assert.deepEqual(await issueGuardianConsent(null,{principal,learnerId:'child',courseId:'math',policyVersion:'v1',accepted:false}),{created:false});
});
test('issuance requires both atomic writes',async()=>{
 const calls=[];const db={prepare:sql=>({bind:(...args)=>{calls.push({sql,args});return {};}}),batch:async()=>[{success:true,meta:{changes:0}},{success:true,meta:{changes:0}}]};
 assert.deepEqual(await issueGuardianConsent(db,{principal,learnerId:'child',courseId:'math',policyVersion:'v1',accepted:true,now:100}),{created:false});
 assert.equal(calls.length,2);
 assert.ok(calls[0].args.includes('school'));
});
test('revocation rejects unauthorized principal',async()=>assert.deepEqual(await revokeGuardianConsent(null,{principal:{allowed:false}}),{revoked:false}));
