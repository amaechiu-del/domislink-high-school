// Read-only probes against the exact approved staging hostname.
import {pathToFileURL} from 'node:url';
const origin='https://highschool-staging.domislink.com';
const maxBody=64*1024;
function trustedAccessOrigin(value){
 if(value===undefined||value===null||value==='')return null;
 let u;
 try{u=new URL(value);}catch{throw Error('Invalid Access team origin');}
 if(u.protocol!=='https:'||!u.hostname.endsWith('.cloudflareaccess.com')||u.username||u.password||u.port||
    u.pathname!=='/'||u.search||u.hash)throw Error('Invalid Access team origin');
 return u.origin;
}
function accessRedirect(response,teamOrigin){
 if(!teamOrigin||![302,303,307,308].includes(response.status))return false;
 try{
  const u=new URL(response.headers.get('location')??'');
  return u.origin===teamOrigin&&!u.username&&!u.password&&(u.pathname==='/cdn-cgi/access/login'||u.pathname.startsWith('/cdn-cgi/access/login/'));
 }catch{return false;}
}
async function readJson(response){
 if(response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json'||!response.body){if(response.body)await response.body.cancel().catch(()=>{});return null;}
 const reader=response.body.getReader();let length=0;const chunks=[];
 try{
  while(true){
   const {done,value}=await reader.read();if(done)break;
   length+=value.byteLength;
   if(length>maxBody){await reader.cancel();return null;}
   chunks.push(value);
  }
  const body=new Uint8Array(length);let offset=0;
  for(const c of chunks){body.set(c,offset);offset+=c.byteLength;}
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(body));
 }catch{return null;}finally{reader.releaseLock();}
}
export async function probeStaging({clientId,clientSecret,accessTeamOrigin},fetcher=fetch){
 if(![clientId,clientSecret].every(v=>typeof v==='string'&&v.trim()&&!/[\r\n]/.test(v)))throw Error('Missing or invalid Access credentials');
 const teamOrigin=trustedAccessOrigin(accessTeamOrigin);
 const get=(path,headers={})=>fetcher(origin+path,{method:'GET',headers,redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(10000)});
 const anonymous=await get('/health');
 const verifiedTeamRedirect=accessRedirect(anonymous,teamOrigin);
 if(anonymous.body)await anonymous.body.cancel().catch(()=>{});
 const headers={'CF-Access-Client-Id':clientId,'CF-Access-Client-Secret':clientSecret};
 const health=await get('/health',headers),h=await readJson(health);
 const ready=await get('/ready',headers),r=await readJson(ready);
 const serviceMatched=health.status===200&&h?.service==='domislink-high-school'&&h?.status==='ok';
 const anonymousDeniedObserved=[401,403].includes(anonymous.status)||verifiedTeamRedirect;
 const bindings=Object.fromEntries(['ASSETS','DB','CACHE'].map(k=>[k,r?.checks?.[k]===true]));
 // D1 held: recognize intentionally incomplete readiness without mislabeling it.
 const bootstrapObserved=anonymousDeniedObserved&&serviceMatched&&ready.status===503&&r?.status==='not_ready'&&bindings.ASSETS&&bindings.CACHE&&r?.checks?.DB===false;
 return {hostname:new URL(origin).hostname,checkedAt:new Date().toISOString(),anonymousStatus:anonymous.status,anonymousDeniedObserved,
  verifiedTeamRedirect,healthStatus:health.status,readyStatus:ready.status,serviceMatched,bindings,bootstrapObserved,
  fullReadinessObserved:anonymousDeniedObserved&&serviceMatched&&ready.status===200&&r?.status==='ready'&&Object.values(bindings).every(Boolean),
  accessVerified:false,complete:false,productionAuthorized:false};
}

// Optional read-only hosted identity preflight, never starts login or creates state.
export async function probeStagingIdentity({clientId,clientSecret},fetcher=fetch){
 if(![clientId,clientSecret].every(v=>typeof v==='string'&&v.trim()&&!/[\r\n]/.test(v)))throw Error('Missing or invalid Access credentials');
 const headers={'CF-Access-Client-Id':clientId,'CF-Access-Client-Secret':clientSecret};
 const get=path=>fetcher(origin+path,{method:'GET',headers,redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(10000)});
 const ready=await get('/api/auth/readiness'),r=await readJson(ready);
 const session=await get('/api/auth/session'),s=await readJson(session);
 const checks=Object.fromEntries(['configuration','transactions','sessions','membership'].map(k=>[k,r?.checks?.[k]===true]));
 return {hostname:new URL(origin).hostname,authReadinessStatus:ready.status,sessionStatus:session.status,checks,
  authReadinessObserved:ready.status===200&&r?.service==='domislink-high-school'&&r?.status==='configured'&&
    r?.hostedLoginVerified===false&&r?.publicationAllowed===false&&Object.values(checks).every(Boolean),
  cookieLessSessionDeniedObserved:session.status===401&&s?.error==='access_denied',
  browserLoginVerified:false,oneLinkRegistrationVerified:false,complete:false,productionAuthorized:false};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const credentials={clientId:process.env.ACCESS_CLIENT_ID,clientSecret:process.env.ACCESS_CLIENT_SECRET,accessTeamOrigin:process.env.ACCESS_TEAM_ORIGIN};
  const evidence=await probeStaging(credentials);
  evidence.identity=await probeStagingIdentity(credentials);
  console.log(JSON.stringify(evidence,null,2));
  if(!evidence.fullReadinessObserved||!evidence.identity.authReadinessObserved||!evidence.identity.cookieLessSessionDeniedObserved)process.exitCode=1;
 }catch{console.error('Staging probe failed; verify authorized endpoint and credentials.');process.exitCode=1;}
}
