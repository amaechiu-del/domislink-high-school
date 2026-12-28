import {issueGuardianConsent} from './guardian-consent-issuance.mjs';
import {revokeGuardianConsent} from './guardian-consent-revocation.mjs';
const json=(body,status)=>Response.json(body,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
export async function guardianConsentApi(request,{tenantId,action,authorize,db,policyVersion}){
 if(request.method!=='POST')return json({error:'method_not_allowed'},405);
 if(!['issue','revoke'].includes(action))return json({error:'not_found'},404);
 const principal=await authorize(request,{tenantId,permission:'consent:'+action});
 if(!principal?.allowed||principal.tenantId!==tenantId)return json({error:'access_denied'},principal?.status===401?401:403);
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return json({error:'invalid_content_type'},415);
 const reader=request.body?.getReader();if(!reader)return json({error:'invalid_request'},400);
 let size=0;const decoder=new TextDecoder();let raw='';
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();return json({error:'too_large'},413);}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}catch{return json({error:'invalid_request'},400);}
 let b;try{b=JSON.parse(raw);}catch{return json({error:'invalid_request'},400);}
 const keys=action==='issue'?['learnerId','courseId','accepted','policyVersion']:['learnerId','courseId','evidenceId'];
 if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).length!==keys.length||!keys.every(k=>Object.hasOwn(b,k)))return json({error:'invalid_request'},400);
 if(action==='issue'){
 if(!policyVersion||b.policyVersion!==policyVersion||b.accepted!==true)return json({error:'policy_acceptance_required'},400);
 const result=await issueGuardianConsent(db,{...b,principal});return json(result,result.created?201:403);
 }
 const result=await revokeGuardianConsent(db,{...b,principal});return json(result,result.revoked?200:404);
}
