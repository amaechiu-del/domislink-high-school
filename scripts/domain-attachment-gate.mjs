import {plan} from './staging-plan.mjs';
import {verifyAccessPolicies} from './access-policy.mjs';
export function domainAttachmentGate(manifest,observed,access,serviceTokenId){
 const failures=[];
 try {plan(manifest,{...observed,accessVerified:false});} catch {failures.push('unsafe_or_existing_target');}
 if(observed?.workersDevDisabled!==true||observed?.previewsDisabled!==true) failures.push('bypass_not_disabled');
 if(typeof serviceTokenId!=='string'||!serviceTokenId.trim()) failures.push('missing_service_token');
 else if(!manifest?.access?.ownerEmail||!verifyAccessPolicies({ownerEmail:manifest.access.ownerEmail,hostname:manifest.hostname,serviceTokenId},access).verified) failures.push('access_not_verified');
 if(observed?.serviceTokenVerified!==true) failures.push('service_token_not_verified');
 if(observed?.domainAttached!==false) failures.push('domain_state_not_clear');
 return {eligible:failures.length===0,failures,mutationsAuthorized:false};
}
