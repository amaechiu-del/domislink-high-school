// A deliberately narrow mutation: revoke one non-administrative permission.
// Identity must come from a trusted verifier. D1 batch is transactional.
export async function revokePermission(db,identity,{tenantId,subject,permission,revision}={}){
 if(identity?.verified!==true||typeof identity.sub!=='string'||!identity.sub.trim())return {status:401};
 if(![tenantId,subject,permission].every(x=>typeof x==='string'&&x.trim())||subject===identity.sub||permission==='roles:manage'||!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER)return {status:403};
 const actor=identity.sub;
 const guard="EXISTS (SELECT 1 FROM edu_memberships a JOIN edu_membership_permissions p ON p.tenant_id=a.tenant_id AND p.subject=a.subject WHERE a.tenant_id=? AND a.subject=? AND a.active=1 AND p.permission='roles:manage')";
 const insert=db.prepare("INSERT INTO edu_membership_audit (tenant_id,subject,revision,actor_subject,permission) SELECT m.tenant_id,m.subject,m.revision+1,?,? FROM edu_memberships m JOIN edu_membership_permissions p ON p.tenant_id=m.tenant_id AND p.subject=m.subject WHERE m.tenant_id=? AND m.subject=? AND m.active=1 AND m.revision=? AND p.permission=? AND "+guard).bind(actor,permission,tenantId,subject,revision,permission,tenantId,actor);
 const update=db.prepare("UPDATE edu_memberships SET revision=revision+1 WHERE tenant_id=? AND subject=? AND revision=? AND changes()=1").bind(tenantId,subject,revision);
 const remove=db.prepare("DELETE FROM edu_membership_permissions WHERE tenant_id=? AND subject=? AND permission=? AND changes()=1").bind(tenantId,subject,permission);
 const results=await db.batch([insert,update,remove]);
 if(results.some(r=>r.success!==true))throw Error('Revocation failed');
 return {status:results.every(r=>r.meta?.changes===1)?200:409};
}
