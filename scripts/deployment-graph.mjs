export function orderServices(services) {
  if (!Array.isArray(services)) throw Error('Expected services array');
  const map = new Map();
  for (const s of services) {
    if (!s || typeof s.id !== 'string' || !s.id.trim() || map.has(s.id) || !Array.isArray(s.dependencies) || !s.dependencies.every(d=>typeof d==='string')) throw Error('Invalid or duplicate service');
    map.set(s.id,s);
  }
  const done=new Set(), visiting=new Set(), result=[];
  function visit(id) {
    if(done.has(id)) return;
    if(visiting.has(id)) throw Error('Dependency cycle');
    if(!map.has(id)) throw Error('Unknown dependency');
    visiting.add(id);
    for(const d of map.get(id).dependencies) visit(d);
    visiting.delete(id); done.add(id); result.push(id);
  }
  for(const id of map.keys()) visit(id);
  return result;
}
export function credentialStatus(expiresAt, now=Date.now()) {
  if(typeof expiresAt!=='string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(expiresAt)) return 'unknown';
  const end=Date.parse(expiresAt);
  if(!Number.isFinite(end)||new Date(end).toISOString()!==expiresAt.replace('Z','.000Z')||!Number.isFinite(now)) return 'unknown';
  return end<=now?'expired':end-now<=14*86400000?'expiring':'valid';
}
