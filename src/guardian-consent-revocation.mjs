// Principal must be authorized by the existing tenant API for consent revocation.
export async function revokeGuardianConsent(db,{principal,learnerId,courseId,evidenceId,now=Date.now()}={}){
 if(principal?.allowed!==true||![principal.tenantId,principal.sub,learnerId,courseId,evidenceId].every(x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x))||!Number.isSafeInteger(now))return {revoked:false};
 const r=await db.prepare(`UPDATE edu_enrollment_consent SET revoked_at=? WHERE tenant_id=? AND learner_subject=? AND course_id=? AND evidence_id=? AND revoked_at IS NULL AND verified_at<=? AND EXISTS(SELECT 1 FROM edu_guardian_consent_audit a WHERE a.tenant_id=edu_enrollment_consent.tenant_id AND a.learner_subject=edu_enrollment_consent.learner_subject AND a.course_id=edu_enrollment_consent.course_id AND a.evidence_id=edu_enrollment_consent.evidence_id AND a.guardian_subject=?)`).bind(now,principal.tenantId,learnerId,courseId,evidenceId,now,principal.sub).run();
 return {revoked:r.success===true&&r.meta?.changes===1};
}
