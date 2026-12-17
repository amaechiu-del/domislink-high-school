import {publicExposure} from './public-exposure.mjs';
const modes=new Set(['PUBLIC_APPROVED','PUBLIC_WITH_SSO','PUBLIC_SIGNED_WEBHOOK','PRIVATE_ACCESS','PRIVATE_SERVICE_BINDING','UNREVIEWED']);
export function assessExposure(record,evidence,approvals=[],now=Date.now()){
 if(!record||!modes.has(record.mode)||typeof record.hostname!=='string') throw Error('Invalid exposure classification');
 const result=status=>({status,mutationsAuthorized:false});
 if(record.mode==='UNREVIEWED'||record.approved!==true||typeof record.approvalRef!=='string'||!record.approvalRef.trim()) return result('review_required');
 if(!evidence||evidence.complete!==true||evidence.hostname!==record.hostname) return result('unverified');
 if(record.mode==='PRIVATE_ACCESS') return result(evidence.accessVerified===true&&evidence.bypassDisabled===true&&evidence.unauthenticatedBlocked===true?'verified':'review_required');
 if(record.mode==='PRIVATE_SERVICE_BINDING') return result(evidence.publicReachable===false&&evidence.bypassDisabled===true&&evidence.bindingVerified===true?'verified':'review_required');
 if(!Array.isArray(evidence.routes)||!evidence.routes.length||evidence.routes.some(r=>r.hostname!==record.hostname||publicExposure(approvals,r,now)!=='approved_public')) return result('review_required');
 if(record.mode==='PUBLIC_WITH_SSO'&&(evidence.ssoVerified!==true||evidence.authorizationVerified!==true||evidence.tenantIsolationVerified!==true)) return result('review_required');
 if(record.mode==='PUBLIC_SIGNED_WEBHOOK'&&(evidence.signatureVerified!==true||evidence.replayProtectionVerified!==true)) return result('review_required');
 return result('verified');
}
