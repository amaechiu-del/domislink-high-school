// Call only with authenticated principal authorized for consent:issue and explicit consent.
export async function issueGuardianConsent(db,{principal,learnerId,courseId,policyVersion,accepted,now=Date.now()}={}){
 if(principal?.allowed!==true||accepted!==true||![principal.tenantId,principal.sub,learnerId,courseId,policyVersion].every(x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x))||!Number.isSafeInteger(now))return {created:false};
 const evidenceId=crypto.randomUUID(),t=principal.tenantId,g=principal.sub;
 const insert=db.prepare(`INSERT INTO edu_enrollment_consent(tenant_id,learner_subject,course_id,evidence_id,verified_at,expires_at,revoked_at)
 SELECT r.tenant_id,r.learner_subject,c.course_id,?,?,MIN(r.expires_at,?),NULL FROM edu_guardian_relationships r
 JOIN edu_eligibility_profiles p ON p.tenant_id=r.tenant_id AND p.learner_subject=r.learner_subject
 JOIN edu_eligibility_courses c ON c.tenant_id=r.tenant_id AND c.course_id=?
 WHERE r.tenant_id=? AND r.guardian_subject=? AND r.learner_subject=? AND r.verification_ref<>'' AND r.revoked_at IS NULL AND r.verified_at<=? AND r.expires_at>? AND p.age_group='minor' AND c.published=1
 AND EXISTS(SELECT 1 FROM edu_memberships m WHERE m.tenant_id=r.tenant_id AND m.subject=r.guardian_subject AND m.active=1)`).bind(evidenceId,now,now+86400000*365,courseId,t,g,learnerId,now,now);
 const audit=db.prepare(`INSERT INTO edu_guardian_consent_audit(tenant_id,learner_subject,course_id,evidence_id,guardian_subject,policy_version,created_at) SELECT tenant_id,learner_subject,course_id,evidence_id,?,?,? FROM edu_enrollment_consent WHERE tenant_id=? AND learner_subject=? AND course_id=? AND evidence_id=?`).bind(g,policyVersion,now,t,learnerId,courseId,evidenceId);
 const results=await db.batch([insert,audit]);
 return results.every(x=>x.success===true&&x.meta?.changes===1)?{created:true,evidenceId}:{created:false};
}
