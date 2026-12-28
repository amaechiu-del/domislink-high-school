export async function loadGuardianRelationship(db,{tenantId,guardianId,learnerId}){
 const r=await db.prepare('SELECT verification_ref,verified_at,expires_at,revoked_at FROM edu_guardian_relationships WHERE tenant_id=? AND guardian_subject=? AND learner_subject=?').bind(tenantId,guardianId,learnerId).first();
 if(!r)return null;
 return {tenantId,guardianId,learnerId,verified:typeof r.verification_ref==='string'&&r.verification_ref.length>0,verifiedAt:r.verified_at,expiresAt:r.expires_at,revokedAt:r.revoked_at};
}
