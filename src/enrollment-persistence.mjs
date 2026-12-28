// Server-only: proposal and ageGroup must come from trusted eligibility records.
export async function persistPendingEnrollment(db,{proposal,ageGroup,evidenceId=null,now=Date.now()}={}){
 const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
 if(!db||!proposal||proposal.state!=='eligible-pending-confirmation'||![proposal.tenantId,proposal.learnerId,proposal.courseId].every(id)||!['adult','minor'].includes(ageGroup)||!Number.isSafeInteger(now)||now<0||(ageGroup==='minor'&&!id(evidenceId)))throw Error('Invalid enrollment proposal');
 const {tenantId,learnerId,courseId}=proposal;
 const result=await db.prepare(`INSERT INTO edu_enrollments (tenant_id,learner_subject,course_id,state,age_group,consent_evidence_id,created_at,updated_at)
 SELECT ?,?,?,'pending-confirmation',?,?,?,?
 WHERE EXISTS (SELECT 1 FROM edu_memberships WHERE tenant_id=? AND subject=? AND active=1)
 AND (?='adult' OR EXISTS (SELECT 1 FROM edu_enrollment_consent WHERE tenant_id=? AND learner_subject=? AND course_id=? AND evidence_id=? AND verified_at<=? AND expires_at>? AND revoked_at IS NULL))
 ON CONFLICT(tenant_id,learner_subject,course_id) DO NOTHING`).bind(tenantId,learnerId,courseId,ageGroup,ageGroup==='minor'?evidenceId:null,now,now,tenantId,learnerId,ageGroup,tenantId,learnerId,courseId,evidenceId,now,now).run();
 if(result.success!==true)throw Error('Enrollment persistence unavailable');
 return {created:result.meta?.changes===1,state:result.meta?.changes===1?'pending-confirmation':'not-created'};
}
