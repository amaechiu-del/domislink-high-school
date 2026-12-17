// Read-only probes against the exact approved staging hostname.
const origin='https://highschool-staging.domislink.com';
export async function probeStaging({clientId,clientSecret},fetcher=fetch){
 if(![clientId,clientSecret].every(v=>typeof v==='string'&&v.trim()))throw Error('Missing Access credentials');
 const get=(path,headers={})=>fetcher(origin+path,{headers,redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(10000)});
 const anonymous=await get('/health');
 const headers={'CF-Access-Client-Id':clientId,'CF-Access-Client-Secret':clientSecret};
 const health=await get('/health',headers),ready=await get('/ready',headers);
 const read=async r=>{try{return await r.json();}catch{return null;}};
 const h=await read(health),r=await read(ready);
 const bindings=Object.fromEntries(['ASSETS','DB','CACHE'].map(k=>[k,r?.checks?.[k]===true]));
 return {hostname:new URL(origin).hostname,checkedAt:new Date().toISOString(),anonymousStatus:anonymous.status,anonymousDeniedObserved:[401,403].includes(anonymous.status),healthStatus:health.status,readyStatus:ready.status,serviceMatched:h?.service==='domislink-high-school'&&h?.status==='ok',bindings,fullReadinessObserved:ready.status===200&&r?.status==='ready'&&Object.values(bindings).every(Boolean),accessVerified:false,complete:false,productionAuthorized:false};
}
