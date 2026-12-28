export async function enrollmentStatus(db,{tenantId,learnerId}){
 const r=await db.prepare('SELECT course_id,state,created_at,updated_at FROM edu_enrollments WHERE tenant_id=? AND learner_subject=? ORDER BY updated_at DESC,course_id LIMIT 100').bind(tenantId,learnerId).all();
 if(r.success!==true||!Array.isArray(r.results))throw Error('Unavailable');
 return {items:r.results.map(x=>({courseId:x.course_id,state:x.state,createdAt:x.created_at,updatedAt:x.updated_at}))};
}
