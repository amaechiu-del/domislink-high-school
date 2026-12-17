// Resolve membership and permissions in one parameterized query.
export async function lookupMembership(db,sub,tenantId){
 if(!db||typeof sub!=='string'||!sub.trim()||typeof tenantId!=='string'||!tenantId.trim())throw Error('Invalid membership lookup');
 const result=await db.prepare('SELECT m.tenant_id, m.subject, m.active, m.revision, p.permission FROM edu_memberships m LEFT JOIN edu_membership_permissions p ON p.tenant_id=m.tenant_id AND p.subject=m.subject WHERE m.tenant_id=? AND m.subject=?').bind(tenantId,sub).all();
 if(result.success!==true||!Array.isArray(result.results))throw Error('Membership lookup failed');
 const rows=result.results;if(!rows.length)return null;
 const first=rows[0];
 if(!Number.isSafeInteger(first.revision)||first.revision<0||!rows.every(r=>r.tenant_id===tenantId&&r.subject===sub&&r.active===first.active&&r.revision===first.revision&&(r.permission===null||typeof r.permission==='string')))throw Error('Invalid membership result');
 return {verified:true,active:first.active===1,tenantId,sub,revision:first.revision,permissions:[...new Set(rows.map(r=>r.permission).filter(p=>typeof p==='string'&&p.trim()))]};
}
