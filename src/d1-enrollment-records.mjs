export function enrollmentRecords(db){
 return {async loadEnrollmentRecords({tenantId,learnerId,courseId}){
 const r=await db.prepare(`SELECT c.published,c.requires_prerequisites,p.country,p.age_group,k.approved,k.starts_at,k.ends_at,k.countries_json,COALESCE(q.verified,0) AS prerequisites_verified
 FROM edu_eligibility_courses c JOIN edu_eligibility_profiles p ON p.tenant_id=c.tenant_id
 JOIN edu_eligibility_licenses k ON k.tenant_id=c.tenant_id AND k.course_id=c.course_id
 LEFT JOIN edu_eligibility_prerequisites q ON q.tenant_id=c.tenant_id AND q.learner_subject=p.learner_subject AND q.course_id=c.course_id
 WHERE c.tenant_id=? AND p.learner_subject=? AND c.course_id=?`).bind(tenantId,learnerId,courseId).first();
 if(!r)return null;
 const e=r.age_group==='minor'?await db.prepare('SELECT evidence_id,verified_at,expires_at,revoked_at FROM edu_enrollment_consent WHERE tenant_id=? AND learner_subject=? AND course_id=? AND revoked_at IS NULL ORDER BY expires_at DESC LIMIT 1').bind(tenantId,learnerId,courseId).first():null;
 return {course:{id:courseId,tenantId,published:r.published===1,requiresPrerequisites:r.requires_prerequisites===1},learner:{id:learnerId,tenantId,country:r.country,ageGroup:r.age_group,prerequisitesVerified:r.prerequisites_verified===1},license:{tenantId,courseId,approved:r.approved===1,startsAt:r.starts_at,endsAt:r.ends_at,countries:JSON.parse(r.countries_json)},consent:e?{id:e.evidence_id,tenantId,learnerId,courseId,verified:true,verifiedAt:e.verified_at,expiresAt:e.expires_at,revokedAt:e.revoked_at}:null};
 }};
}
