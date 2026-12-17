// Conservative policy inspection of normalized, complete Access evidence.
// Only exact owner email and exact service token selectors are accepted.
export function verifyAccessPolicies({ownerEmail,serviceTokenId,hostname}, evidence) {
 const failures=[];
 if(typeof ownerEmail!=='string'||!ownerEmail.includes('@')||typeof serviceTokenId!=='string'||!serviceTokenId.trim()||typeof hostname!=='string'||!hostname.endsWith('.domislink.com')) throw Error('Invalid expected policy');
 if(!evidence||evidence.complete!==true||evidence.hostname!==hostname||!Array.isArray(evidence.policies)) return {verified:false,failures:['incomplete_evidence']};
 let owner=false,service=false;
 for(const p of evidence.policies){
  if(!p||!Array.isArray(p.include)||p.include.length!==1||!Array.isArray(p.exclude)||p.exclude.length||!Array.isArray(p.require)||p.require.length){failures.push('unsupported_policy');continue;}
  const s=p.include[0];
  if(p.decision==='allow'&&s&&Object.keys(s).length===1&&s.email?.email===ownerEmail){owner=true;continue;}
  if(p.decision==='non_identity'&&s&&Object.keys(s).length===1&&s.service_token?.token_id===serviceTokenId){service=true;continue;}
  failures.push('unauthorized_or_unsupported_policy');
 }
 if(!owner) failures.push('owner_missing');
 if(!service) failures.push('service_auth_missing');
 return {verified:failures.length===0,failures};
}
