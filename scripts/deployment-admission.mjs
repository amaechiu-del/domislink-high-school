// Read-only deployment admission. No deployment or promotion side effects.
export function deploymentAdmission(entry, evidence) {
 const blockers=[];
 const require=(condition,reason)=>{if(!condition)blockers.push(reason)};
 require(entry?.kind==='worker'||entry?.kind==='pages','invalid_kind');
 require(typeof entry?.name==='string'&&/^[a-z0-9][a-z0-9-]{0,62}$/.test(entry.name),'invalid_target');
 require(entry?.enabled===true,'disabled');
 require(entry?.environment==='staging','production_not_authorized');
 require(entry?.repositoryVerified===true&&Number.isSafeInteger(entry.repositoryId)&&entry.repositoryId>0,'repository_unverified');
 require(typeof entry?.repository==='string'&&/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(entry.repository),'invalid_repository');
 require(evidence?.repositoryId===entry?.repositoryId&&evidence?.repository===entry?.repository,'repository_mismatch');
 require(typeof evidence?.sourceSha==='string'&&/^[a-f0-9]{40}$/.test(evidence.sourceSha)&&evidence.sourceSha===evidence.testedSha,'commit_mismatch');
 require(evidence?.testsPassed===true&&typeof evidence?.buildSha256==='string'&&/^[a-f0-9]{64}$/.test(evidence.buildSha256),'build_unverified');
 require(evidence?.target===entry?.name&&evidence?.accountId==='03713ca2567633c4ab85e5ab8ef47cde','target_mismatch');
 require(evidence?.targetExists===true&&evidence?.accessVerified===true,'target_unverified');
 require(evidence?.workersDevDisabled===true&&evidence?.previewsDisabled===true||entry?.kind==='pages'&&evidence?.previewIsolationVerified===true,'exposure_unverified');
 if(entry?.kind==='pages'){
 require(entry.nativeGit===false&&evidence?.nativeGit===false,'competing_pipeline');
 require(typeof evidence?.branch==='string'&&!!evidence.branch&&typeof evidence?.productionBranch==='string'&&!!evidence.productionBranch&&evidence.branch!==evidence.productionBranch,'production_branch');
 }
 require(typeof evidence?.rollbackId==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(evidence.rollbackId)&&evidence?.rollbackVerified===true,'rollback_unverified');
 return {eligibleForReview:blockers.length===0,blockers,uploadAuthorized:false,productionAuthorized:false};
}
