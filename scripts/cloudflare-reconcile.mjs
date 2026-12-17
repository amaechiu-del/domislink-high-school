// Read-only Cloudflare response normalization; no network or mutations.
export function unwrapCloudflare(status, body) {
  if (!Number.isInteger(status) || status<200 || status>=300 || !body || body.success!==true || !Array.isArray(body.errors) || body.errors.length || !Object.hasOwn(body,'result') || body.result==null) throw Error('Cloudflare response not verified');
  return body.result;
}
export function reconcileStaging(manifest, snapshot) {
  if (!snapshot || snapshot.accountId!==manifest.accountId || snapshot.zoneId!==manifest.zoneId || snapshot.complete!==true || !Array.isArray(snapshot.domains)) throw Error('Incomplete or mismatched inventory');
  const w=snapshot.worker;
  if (!w || w.name!==manifest.worker || typeof w.workers_dev!=='boolean' || typeof w.preview_urls!=='boolean') throw Error('Worker evidence incomplete');
  const domains=snapshot.domains.filter(d=>d.hostname===manifest.hostname);
  const conflict=domains.length>1 || domains.some(d=>d.worker!==manifest.worker);
  const attached=domains.length===1 && !conflict;
  const drift=[];
  if(w.workers_dev) drift.push('workers_dev_enabled');
  if(w.preview_urls) drift.push('preview_urls_enabled');
  if(conflict) drift.push('domain_conflict');
  if(!attached) drift.push('domain_not_attached');
  // Access policy verification is deliberately not inferred from app existence.
  return {conflict,domainAttached:attached,drift,accessVerified:false,eligible:false};
}
