import {assessExposure} from './exposure-classification.mjs';
import {acceptance} from './staging-acceptance.mjs';
// Offline evidence aggregation only. Never grants deployment authority.
export function securityReport(registry,evidence,approvals=[],now=Date.now()){
 if(!registry||!Array.isArray(registry.entries)||!Array.isArray(evidence)||!Number.isFinite(now)) throw Error('Invalid security report input');
 const index=new Map();
 for(const e of evidence){if(!e||typeof e.id!=='string'||!e.id.trim()||index.has(e.id)) throw Error('Invalid or duplicate evidence');index.set(e.id,e);}
 const seen=new Set(),counts={verified:0,review_required:0,unverified:0};
 const applications=registry.entries.map(r=>{
 if(!r||typeof r.id!=='string'||!r.id.trim()||seen.has(r.id)) throw Error('Invalid or duplicate application');
 seen.add(r.id);
 const e=index.get(r.id);
 let status='unverified';
 if(r.mode==='PRIVATE_SERVICE_BINDING'&&r.hostname===null){
 status=r.approved!==true||typeof r.approvalRef!=='string'||!r.approvalRef.trim()?'review_required':e?.complete===true&&e.hostname===null&&e.bindingId===r.id&&e.publicReachable===false&&e.bypassDisabled===true&&e.bindingVerified===true?'verified':'unverified';
 }else status=assessExposure(r,e,approvals,now).status;
 counts[status]++;
 return {id:r.id,mode:r.mode,status};
 });
 const unmatchedEvidence=[...index.keys()].filter(id=>!seen.has(id));
 return {generatedAt:new Date(now).toISOString(),inventoryComplete:registry.complete===true,counts,applications,unmatchedEvidence,allEvidenceAccepted:registry.complete===true&&applications.length>0&&counts.verified===applications.length&&unmatchedEvidence.length===0,mutationsAuthorized:false};
}
export function securityAcceptance(manifest,evidence,report){
 const staging=acceptance(manifest,evidence);
 const failures=[...staging.failures];
 if(report?.allEvidenceAccepted!==true||report?.inventoryComplete!==true) failures.push('security_inventory');
 if(!Array.isArray(report?.applications)||!report.applications.some(a=>a.id===manifest.worker&&a.mode==='PRIVATE_ACCESS'&&a.status==='verified')) failures.push('target_security');
 return {accepted:failures.length===0,failures,productionAuthorized:false};
}
