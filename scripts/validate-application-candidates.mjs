export function validateCandidates(registry) {
 if (!registry || registry.complete!==false || !Array.isArray(registry.entries)) throw Error('Expected incomplete candidate inventory');
 const ids=new Set(), hosts=new Set();
 for(const e of registry.entries){
  if(!e || !['worker','pages'].includes(e.type) || typeof e.id!=='string' || !/^[a-z0-9-]+$/.test(e.id) || e.deploymentEligible!==false || e.status!=='reported_unverified' || !Array.isArray(e.domains)) throw Error('Invalid candidate');
  const key=e.type+':'+e.id;
  if(ids.has(key)) throw Error('Duplicate application');
  ids.add(key);
  for(const h of e.domains){
   if(typeof h!=='string'|| !/^[a-z0-9-]+\.domislink\.com$/.test(h)||hosts.has(h)) throw Error('Invalid or duplicate hostname');
   hosts.add(h);
  }
 }
 return {candidates:ids.size,hostnames:hosts.size,complete:false,deploymentEligible:false};
}
