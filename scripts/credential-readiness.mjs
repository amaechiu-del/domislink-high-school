import {credentialStatus} from './deployment-graph.mjs';

// Metadata only. Never accept or return credential values.
export function assessCredentials(records, now=Date.now()) {
  if (!Array.isArray(records)) throw Error('Expected credential metadata');
  const required=['CF_STAGING_TOKEN','ACCESS_CLIENT_ID','ACCESS_CLIENT_SECRET'];
  const seen=new Map();
  for (const r of records) {
    if (!r || !required.includes(r.name) || seen.has(r.name) ||
        Object.keys(r).some(k=>!['name','expiresAt','verified','environment'].includes(k))) throw Error('Invalid credential metadata');
    seen.set(r.name,r);
  }
  const checks=required.map(name=>{
    const r=seen.get(name);
    const status=!r?'missing':r.environment!=='staging'?'wrong_environment':r.verified!==true?'unverified':credentialStatus(r.expiresAt,now);
    return {name,status};
  });
  return {eligible:checks.every(c=>c.status==='valid'),checks};
}
