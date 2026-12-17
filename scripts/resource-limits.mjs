// Resource counts are not billing guarantees. No provisioning side effects.
export function assessLimits(config, usage, now=Date.now()) {
 if(!config || !Array.isArray(config.resources)||!usage||!Number.isFinite(now)) throw Error('Invalid resource evidence');
 const seen=new Set();
 const results=config.resources.map(r=>{
  if(!r||typeof r.name!=='string'||seen.has(r.name)) throw Error('Invalid resource name');
  seen.add(r.name);
  const count=usage[r.name];
  const verified=r.status==='verified'&&typeof r.source==='string'&&r.source.startsWith('https://')&&typeof r.verifiedAt==='string'&&Number.isFinite(Date.parse(r.verifiedAt))&&Date.parse(r.verifiedAt)<=now&&now-Date.parse(r.verifiedAt)<=30*86400000;
  if(!verified||!Number.isSafeInteger(r.limit)||r.limit<0||!Number.isSafeInteger(count)||count<0) return {name:r.name,status:'unverified'};
  return {name:r.name,count,limit:r.limit,status:count>r.limit?'over_limit':count===r.limit?'at_limit':count>=r.limit*0.8?'near_limit':'within_limit'};
 });
 return {results,paidResourcesAuthorized:false,provisioningAuthorized:false};
}
