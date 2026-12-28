export function guardianClient({tenantId,getAccessToken,fetcher=fetch}){
 if(typeof tenantId!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(tenantId)||typeof getAccessToken!=='function')throw Error('Invalid session');
 async function call(action,body){
 const token=await getAccessToken();if(typeof token!=='string'||!token)throw Error('Sign-in required');
 const response=await fetcher('/api/tenants/'+tenantId+'/guardian-consent/'+action,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!response.ok)throw Error('Consent request unsuccessful');
 return response.json();
 }
 return {issue:({learnerId,courseId,policyVersion,accepted})=>call('issue',{learnerId,courseId,policyVersion,accepted}),revoke:({learnerId,courseId,evidenceId})=>call('revoke',{learnerId,courseId,evidenceId})};
}
