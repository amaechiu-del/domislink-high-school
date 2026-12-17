import {verifyEvidence} from './security-evidence-integrity.mjs';
import {ecosystemSecurity} from './ecosystem-security.mjs';
// Registry, approvals, key and target must come from trusted server configuration.
export function authenticatedReport(registry,envelope,approvals,key,target,now=Date.now()){
 if(!envelope||!verifyEvidence(envelope.payload,envelope.signature,key,target,now))return {accepted:false,reason:'invalid_evidence',productionAuthorized:false,mutationsAuthorized:false};
 const data=JSON.parse(envelope.payload);
 if(!Array.isArray(data.evidence))return {accepted:false,reason:'invalid_inventory',productionAuthorized:false,mutationsAuthorized:false};
 return ecosystemSecurity(registry,data.evidence,approvals,now);
}
