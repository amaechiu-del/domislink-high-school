import test from 'node:test';
import assert from 'node:assert/strict';
import {migrationAdmission} from '../scripts/migration-admission.mjs';
const plan={accountId:'03713ca2567633c4ab85e5ab8ef47cde',databaseId:'bbc3d8ce-5f77-48f9-b2f5-666ab8d33541',environment:'staging',synthetic:true,schemaVerified:true,tenantIsolationVerified:true,mappings:[{source:'customers',target:'customers',verified:true,columns:['id','tenant_id','name'],filesPresent:false}]};
test('review only',()=>assert.deepEqual(migrationAdmission(plan),{eligibleForReview:true,blockers:[],writesAuthorized:false,productionAuthorized:false}));
for(const [field,value] of Object.entries({databaseId:'wrong',environment:'production',synthetic:false,tenantIsolationVerified:false}))test('reject '+field,()=>assert.equal(migrationAdmission({...plan,[field]:value}).eligibleForReview,false));
for(const change of [{target:'customers;drop table x'},{columns:['id','name']},{columns:['id','tenant_id','password']},{filesPresent:true},{verified:false}])test('reject '+JSON.stringify(change),()=>assert.equal(migrationAdmission({...plan,mappings:[{...plan.mappings[0],...change}]}).eligibleForReview,false));
