import {assessCredentials} from './credential-readiness.mjs';
// Accept sanitized verification metadata, not credential values.
export function credentialEvidence(records,accountId,now=Date.now()){
 if(!Array.isArray(records)||typeof accountId!=='string'||!/^[a-f0-9]{32}$/.test(accountId)||!Number.isFinite(now)) throw Error('Invalid evidence input');
 const metadata=records.map(r=>{
 if(!r||Object.keys(r).some(k=>!['name','expiresAt','environment','verified','accountId','checkedAt'].includes(k))) throw Error('Unexpected credential field');
 const checked=Date.parse(r.checkedAt);
 return {name:r.name,expiresAt:r.expiresAt,environment:r.environment,verified:r.verified===true&&r.accountId===accountId&&Number.isFinite(checked)&&checked<=now&&now-checked<=86400000};
 });
 return {...assessCredentials(metadata,now),mutationsAuthorized:false};
}
