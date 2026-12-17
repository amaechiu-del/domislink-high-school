import {rollbackStatus,serviceHealth} from './service-evidence.mjs';
import {credentialEvidence} from './credential-evidence.mjs';
import {domainAttachmentGate} from './domain-attachment-gate.mjs';
import {provisioningSteps} from './provisioning-steps.mjs';
export function guardedRelease(manifest,observed,security,now=Date.now()){
 const failures=[];
 if(!manifest||!observed||!security) throw Error('Missing release inputs');
 const health=serviceHealth(security.health);
 const rollback=rollbackStatus(security.rollback);
 if(security.health?.worker!==manifest.worker||!['ready','healthy_not_ready'].includes(health)) failures.push('health_evidence');
 if(security.rollback?.worker!==manifest.worker||rollback!=='tested') failures.push('rollback_not_tested');
 if(!credentialEvidence(security.credentials??[],manifest.accountId,now).eligible) failures.push('credentials');
 if(observed.domainAttached!==false) failures.push('existing_or_unknown_domain_requires_review');
 else if(!domainAttachmentGate(manifest,observed,security.access,security.serviceTokenId).eligible) failures.push('domain_gate');
 let steps=[];
 try {steps=provisioningSteps(manifest,{...observed,accessVerified:failures.length===0}).actions;} catch {failures.push('provisioning_plan');}
 return {eligible:failures.length===0,health,rollback,failures,actions:failures.length?[]:steps,mutationsAuthorized:false,productionAuthorized:false};
}
