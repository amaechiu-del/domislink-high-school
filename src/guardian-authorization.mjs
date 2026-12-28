// Relationship must be obtained from a trusted identity verification repository.
export function authorizeGuardianConsent({principal,relationship,learner,course,now=Date.now()}={}){
 if(!principal||principal.allowed!==true||!principal.sub||!principal.tenantId)return false;
 if(!relationship||relationship.verified!==true||relationship.revokedAt!==null||relationship.guardianId!==principal.sub||relationship.tenantId!==principal.tenantId)return false;
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(relationship.verifiedAt)||!Number.isSafeInteger(relationship.expiresAt)||relationship.verifiedAt>now||relationship.expiresAt<=now)return false;
 return !!(learner&&course&&learner.ageGroup==='minor'&&learner.id===relationship.learnerId&&learner.id!==principal.sub&&learner.tenantId===principal.tenantId&&course.tenantId===principal.tenantId&&course.published===true);
}
