import test from 'node:test';
import assert from 'node:assert/strict';
import {createEnrollmentEvaluator} from '../src/enrollment-eligibility.mjs';
const q={tenantId:'school',learnerId:'student',courseId:'math',now:50};
const r={course:{id:'math',tenantId:'school',published:true},learner:{id:'student',tenantId:'school',country:'NG',ageGroup:'minor'},license:{tenantId:'school',courseId:'math',approved:true,startsAt:1,endsAt:100,countries:['NG']},consent:{id:'proof',tenantId:'school',learnerId:'student',courseId:'math',verified:true,verifiedAt:1,expiresAt:100,revokedAt:null}};
const run=records=>createEnrollmentEvaluator({loadEnrollmentRecords:async()=>records})(q);
test('verified minor eligibility produces pending proposal',async()=>assert.equal((await run(r)).evidenceId,'proof'));
test('rejects mismatched, expired or revoked evidence and unlicensed curriculum',async()=>{
 for(const consent of [{...r.consent,learnerId:'other'},{...r.consent,expiresAt:40},{...r.consent,revokedAt:30}])assert.equal(await run({...r,consent}),null);
 assert.equal(await run({...r,license:{...r.license,countries:['GB']}}),null);
});
