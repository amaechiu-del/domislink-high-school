export function enrollmentClient({tenantId,getAccessToken,fetcher=fetch}){
 if(!/^[A-Za-z0-9_-]{1,80}$/.test(tenantId)||typeof getAccessToken!=='function')throw Error('Invalid enrollment session');
 const base='/api/tenants/'+tenantId;
 async function call(path,method='GET',body){
 const token=await getAccessToken();
 if(typeof token!=='string'||!token)throw Error('Sign-in required');
 const r=await fetcher(base+path,{method,credentials:'omit',redirect:'error',cache:'no-store',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 if(!r.ok)throw Error(({401:'Sign-in required',403:'Eligibility or permission requirements not met',409:'Enrollment already exists or requirements changed',503:'Enrollment temporarily unavailable'})[r.status]||'Enrollment request unsuccessful');
 return r.json();
 }
 return {selection:(level,syllabus)=>call('/enrollment-selection?'+new URLSearchParams({level,syllabus})),submit:courseId=>call('/enrollments','POST',{courseId}),consent:courseId=>call('/guardian-consent-status?'+new URLSearchParams({courseId})),consent:courseId=>call('/guardian-consent-status?'+new URLSearchParams({courseId})),status:()=>call('/enrollments')};
}
