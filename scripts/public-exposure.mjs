// Exact host/path/method approvals only; no implicit public access.
export function publicExposure(registry, observation, now=Date.now()) {
 if (!Array.isArray(registry)||!observation||typeof observation.hostname!=='string'||typeof observation.path!=='string'||typeof observation.method!=='string'||!Number.isFinite(now)) throw Error('Invalid exposure evidence');
 if (!/^[a-z0-9-]+\.domislink\.com$/.test(observation.hostname)||!observation.path.startsWith('/')||/[?#%\\]/.test(observation.path)||observation.path.split('/').some(s=>s==='.'||s==='..')) return 'unverified';
 if(observation.public===false) return 'not_public';
 if(observation.public!==true) return 'unverified';
 const matches=registry.filter(r=>r.hostname===observation.hostname&&r.path===observation.path&&r.method===observation.method);
 if(matches.length!==1) return 'unapproved_public';
 const r=matches[0];
 if(r.approved!==true||typeof r.approvalRef!=='string'||!r.approvalRef.trim()||typeof r.expiresAt!=='string'||!(Date.parse(r.expiresAt)>now)) return 'unapproved_public';
 return 'approved_public';
}
