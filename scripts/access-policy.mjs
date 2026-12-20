// Conservative policy inspection of normalized, complete Access evidence.
// Only exact owner email and exact service token selectors are accepted.
const exactSelector=(selector,key,field,value)=>{
 const nested=selector?.[key];
 return selector!==null&&typeof selector==='object'&&!Array.isArray(selector)&&Object.keys(selector).length===1&&
  nested!==null&&typeof nested==='object'&&!Array.isArray(nested)&&Object.keys(nested).length===1&&nested[field]===value;
};
export function verifyAccessPolicies({ownerEmail,serviceTokenId,hostname}, evidence) {
 const failures=[];
 if(typeof ownerEmail!=='string'||!ownerEmail.includes('@')||typeof serviceTokenId!=='string'||!serviceTokenId.trim()||typeof hostname!=='string'||!hostname.endsWith('.domislink.com')) throw Error('Invalid expected policy');
 if(!evidence||evidence.complete!==true||evidence.hostname!==hostname||!Array.isArray(evidence.policies)) return {verified:false,failures:['incomplete_evidence']};
 let owner=0,service=0;
 for(const p of evidence.policies){
  if(!p||!Array.isArray(p.include)||p.include.length!==1||!Array.isArray(p.exclude)||p.exclude.length||!Array.isArray(p.require)||p.require.length){failures.push('unsupported_policy');continue;}
  const s=p.include[0];
  if(p.decision==='allow'&&exactSelector(s,'email','email',ownerEmail)){owner++;continue;}
  if(p.decision==='non_identity'&&exactSelector(s,'service_token','token_id',serviceTokenId)){service++;continue;}
  failures.push('unauthorized_or_unsupported_policy');
 }
 if(owner!==1) failures.push(owner===0?'owner_missing':'owner_duplicate');
 if(service!==1) failures.push(service===0?'service_auth_missing':'service_auth_duplicate');
 return {verified:failures.length===0,failures};
}

// High School's existing named application and 8-hour policy are stricter than
// generic policy verification. These are normalized operator observations;
// structural agreement alone does not authenticate the Cloudflare inventory.
export function verifyHighSchoolAccessContract(manifest,evidence,serviceTokenId){
 const failures=[];
 const intended=manifest?.access;
 if(manifest?.hostname!=='highschool-staging.domislink.com'||intended?.name!=='EDU Staging - High School'||
    intended?.sessionDuration!=='8h'||intended?.serviceAuthRequired!==true||
    typeof intended?.ownerEmail!=='string'||!intended.ownerEmail.includes('@')) {
  return {verified:false,failures:['unapproved_access_contract']};
 }
 const app=evidence?.application;
 if(evidence?.complete!==true||evidence?.accountId!==manifest.accountId||
    evidence?.hostname!==manifest.hostname||evidence?.applicationInventoryComplete!==true||
    evidence?.matchingApplicationCount!==1||evidence?.conflictingApplicationCount!==0) failures.push('application_inventory');
 if(app?.name!==intended.name||app?.type!=='self_hosted'||app?.domain!==manifest.hostname||
    app?.sessionDuration!==intended.sessionDuration||app?.appLauncherVisible!==false) failures.push('application_contract');
 if(typeof serviceTokenId!=='string'||!serviceTokenId.trim()) failures.push('missing_service_token');
 else {
  const policies=verifyAccessPolicies({ownerEmail:intended.ownerEmail,serviceTokenId,hostname:manifest.hostname},evidence);
  failures.push(...policies.failures);
 }
 return {verified:failures.length===0,failures};
}
