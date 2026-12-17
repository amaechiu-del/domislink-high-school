import {verifyEvidence} from './security-evidence-integrity.mjs';
import {ecosystemSecurity} from './ecosystem-security.mjs';
// Key and target are trusted server configuration, not envelope fields.
export function certifiedReport(registry,envelope,key,target,approvals=[],now=Date.now()){
 if(!envelope||typeof envelope.payload!=='string'||!verifyEvidence(envelope.payload,envelope.signature,key,target,now))return {accepted:false,reason:'invalid_evidence',productionAuthorized:false};
 const payload=JSON.parse(envelope.payload);
 if(!Array.isArray(payload.evidence))return {accepted:false,reason:'invalid_payload',productionAuthorized:false};
 return {...ecosystemSecurity(registry,payload.evidence,approvals,now),evidenceAuthenticated:true,productionAuthorized:false};
}
