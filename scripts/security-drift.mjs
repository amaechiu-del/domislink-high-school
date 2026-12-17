// Compare sanitized reports; never apply remediation.
export function securityDrift(previous,current){
 const index=r=>{if(!Array.isArray(r?.applications))throw Error('Invalid report');const m=new Map();for(const a of r.applications){if(typeof a?.id!=='string'||!a.id.trim()||m.has(a.id)||!['accepted','review_required','dependency_blocked'].includes(a.status))throw Error('Invalid application');m.set(a.id,a);}return m;};
 const before=index(previous),after=index(current),findings=[];
 for(const [id,a] of after){const p=before.get(id);if(!p)findings.push({id,kind:'new_application',action:'review_inventory'});else if(p.mode!==a.mode)findings.push({id,kind:'exposure_changed',action:'review_owner_approval'});if(a.status!=='accepted'&&(!p||p.status!==a.status))findings.push({id,kind:'security_regression',action:'collect_and_review_evidence'});}
 for(const id of before.keys())if(!after.has(id))findings.push({id,kind:'missing_application',action:'reconcile_inventory'});
 return {findings,inventoryComplete:current.inventoryComplete===true,mutationsAuthorized:false};
}
