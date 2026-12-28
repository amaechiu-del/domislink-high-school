// Trusted repository adapter; no eligibility facts are accepted from the browser.
export function createEnrollmentEvaluator(repository){
 return async ({tenantId,learnerId,courseId,now})=>{
 const r=await repository.loadEnrollmentRecords({tenantId,learnerId,courseId});
 const c=r?.course,l=r?.learner,k=r?.license,e=r?.consent;
 if(!c||!l||!k||!Number.isSafeInteger(now)||c.id!==courseId||c.tenantId!==tenantId||l.id!==learnerId||l.tenantId!==tenantId||k.tenantId!==tenantId||k.courseId!==courseId)return null;
 if(c.published!==true||k.approved!==true||!Number.isSafeInteger(k.startsAt)||!Number.isSafeInteger(k.endsAt)||k.startsAt>now||k.endsAt<=now)return null;
 if(!/^[A-Z]{2}$/.test(l.country||'')||!Array.isArray(k.countries)||!k.countries.some(x=>x==='*'||x===l.country))return null;
 if(!['adult','minor'].includes(l.ageGroup)||(c.requiresPrerequisites===true&&l.prerequisitesVerified!==true))return null;
 if(l.ageGroup==='minor'&&(!e||e.tenantId!==tenantId||e.learnerId!==learnerId||e.courseId!==courseId||e.verified!==true||typeof e.id!=='string'||!Number.isSafeInteger(e.verifiedAt)||!Number.isSafeInteger(e.expiresAt)||e.verifiedAt>now||e.expiresAt<=now||e.revokedAt!==null))return null;
 return {proposal:{tenantId,learnerId,courseId,state:'eligible-pending-confirmation'},ageGroup:l.ageGroup,evidenceId:l.ageGroup==='minor'?e.id:null};
 };
}
