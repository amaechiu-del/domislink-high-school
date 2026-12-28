const levels=new Set(['jss1','jss2','jss3','sss1','sss2','sss3']);
const syllabi=new Set(['waec','nerdc','bece']);
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
// Course mappings are trusted server records, not browser-supplied enrollment claims.
export function resolveEnrollmentSelection(selection,{tenantId,courses}={}){
 if(!selection||!levels.has(selection.level)||!syllabi.has(selection.syllabus))return {status:400,error:'Invalid academic selection'};
 if(!id(tenantId)||!Array.isArray(courses))return {status:503,error:'Curriculum mapping unavailable'};
 const matches=courses.filter(c=>c&&c.tenantId===tenantId&&c.level===selection.level&&c.syllabus===selection.syllabus&&c.published===true&&id(c.id));
 if(matches.length!==1)return {status:matches.length?409:404,error:'Approved curriculum mapping unavailable'};
 return {status:200,courseId:matches[0].id,tenantId,state:'selection-only'};
}
