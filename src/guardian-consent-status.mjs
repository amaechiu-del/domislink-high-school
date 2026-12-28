export async function guardianConsentStatus(db,{tenantId,learnerId,courseId,now=Date.now()}){
 if(![tenantId,learnerId,courseId].every(x=>typeof x==='string'&&x.length>0&&x.length<=128))throw Error('Invalid context');
 const profile=await db.prepare('SELECT age_group FROM edu_eligibility_profiles WHERE tenant_id=? AND learner_subject=?').bind(tenantId,learnerId).first();
 if(!profile)return {status:'unknown'};
 if(profile.age_group==='adult')return {status:'not-required'};
 if(profile.age_group!=='minor')return {status:'unknown'};
 const evidence=await db.prepare('SELECT 1 AS valid FROM edu_enrollment_consent WHERE tenant_id=? AND learner_subject=? AND course_id=? AND verified_at<=? AND expires_at>? AND revoked_at IS NULL LIMIT 1').bind(tenantId,learnerId,courseId,now,now).first();
 return {status:evidence?.valid===1?'verified':'required'};
}
