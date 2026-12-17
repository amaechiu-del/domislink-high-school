import test from 'node:test';
import assert from 'node:assert/strict';
import {deploymentAdmission} from '../scripts/deployment-admission.mjs';
const entry={kind:'worker',name:'domislink-high-school-staging',enabled:true,environment:'staging',repositoryVerified:true,repositoryId:1228532679,repository:'amaechiu-del/domislink-high-school'};
const evidence={repositoryId:entry.repositoryId,repository:entry.repository,sourceSha:'a'.repeat(40),testedSha:'a'.repeat(40),testsPassed:true,buildSha256:'b'.repeat(64),target:entry.name,accountId:'03713ca2567633c4ab85e5ab8ef47cde',targetExists:true,accessVerified:true,workersDevDisabled:true,previewsDisabled:true,rollbackId:'7062b5d6-d42e-4bfd-a51a-4ccbb34ecf1e',rollbackVerified:true};
test('eligible only for review',()=>assert.deepEqual(deploymentAdmission(entry,evidence),{eligibleForReview:true,blockers:[],uploadAuthorized:false,productionAuthorized:false}));
for(const [field,value] of Object.entries({repositoryId:1,testedSha:'c'.repeat(40),testsPassed:false,buildSha256:'invalid',target:'production',accountId:'wrong',targetExists:false,accessVerified:false,workersDevDisabled:false,previewsDisabled:false,rollbackVerified:false})){
 test('reject '+field,()=>assert.equal(deploymentAdmission(entry,{...evidence,[field]:value}).eligibleForReview,false));
}
test('reject production',()=>assert.equal(deploymentAdmission({...entry,environment:'production'},evidence).eligibleForReview,false));
test('reject native Git and production branch',()=>{const r=deploymentAdmission({...entry,kind:'pages',nativeGit:true},{...evidence,nativeGit:true,branch:'main',productionBranch:'main'});assert.ok(r.blockers.includes('competing_pipeline'));assert.ok(r.blockers.includes('production_branch'));});
