import {assertStagingIdentityConfig,createStagingUserinfoVerifier,STAGING_ISSUER,STAGING_IDENTITY_MODE,StagingIdentityError} from './sso-staging-userinfo.mjs';
import {beginLogin,consumeCallback} from './identity/browser-auth.mjs';
import {saveTransaction,takeTransaction,exchangeCode} from './identity/auth-store.mjs';
import {verifyIdToken} from './identity/oidc.mjs';
import {inspectBrowserStorage,persistSession,readSession,revokeSession} from './identity/session-store.mjs';
import {lookupMembership} from './d1-membership.mjs';
import {authorizeTenant} from '../scripts/tenant-authorization.mjs';
const root='/api/auth',loginPath=root+'/sso/login',callbackPath=root+'/sso/callback',sessionPath=root+'/session',logoutPath=root+'/logout',readyPath=root+'/readiness';
const routes=new Set([loginPath,callbackPath,sessionPath,logoutPath,readyPath]);
const loginCookie='__Host-highschool-login',sessionCookie='__Host-highschool-session';
const validTenant=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(value);
const random=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const cookie=(name,value,seconds)=>name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+seconds;
function cookieValue(request,name){
 const raw=request.headers.get('Cookie')??'';
 if(raw.length>32768)return null;
 const matches=raw.split(';').map(v=>v.trim()).filter(v=>v.startsWith(name+'='));
 return matches.length===1?matches[0].slice(name.length+1):null;
}
const headers=()=>new Headers({'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});
function reply(data,status=200,{head=false,cookies=[]}={}){
 const h=headers();h.set('Content-Type','application/json; charset=utf-8');for(const v of cookies)h.append('Set-Cookie',v);
 return new Response(head?null:JSON.stringify(data),{status,headers:h});
}
function redirect(location,cookies=[]){
 const h=headers();h.set('Location',location);for(const v of cookies)h.append('Set-Cookie',v);return new Response(null,{status:303,headers:h});
}
function method(allow){const h=headers();h.set('Allow',allow);return new Response(null,{status:405,headers:h});}
const unavailable=()=>reply({error:'unavailable'},503);
const denied=(cookies=[])=>reply({error:'access_denied'},401,{cookies});
// Browser origins and endpoints are exact, not inferred from forwarded or user values.
export function browserConfig(url,env,fetcher=fetch){
 if(env.SSO_BROWSER_ENABLED!=='true'||env.TENANT_API_ENABLED!=='true'||!env.DB)throw Error('disabled');
 const options={application:'high-school',issuer:env.SSO_ISSUER,clientId:env.SSO_CLIENT_ID,origin:url.origin,mode:env.SSO_IDENTITY_MODE,enabled:env.SSO_USERINFO_ENABLED};
 const candidate=assertStagingIdentityConfig(options);
 if(env.SSO_REDIRECT_URI!==candidate.redirectUri||env.SSO_AUTHORIZATION_ENDPOINT!==STAGING_ISSUER+'/oauth/authorize'||env.SSO_TOKEN_ENDPOINT!==STAGING_ISSUER+'/oauth/token'||env.SSO_JWKS_URL!==STAGING_ISSUER+'/oauth/jwks')throw Error('configuration');
 return {issuer:STAGING_ISSUER,clientId:candidate.clientId,audience:candidate.clientId,redirectUri:candidate.redirectUri,mode:STAGING_IDENTITY_MODE,
   authorizationEndpoint:env.SSO_AUTHORIZATION_ENDPOINT,tokenEndpoint:env.SSO_TOKEN_ENDPOINT,jwksUrl:env.SSO_JWKS_URL,verifyOpaque:createStagingUserinfoVerifier({...options,fetcher})};
}
function sameOriginRead(request){
 const origin=request.headers.get('Origin'),site=request.headers.get('Sec-Fetch-Site');
 return (!origin||origin===new URL(request.url).origin)&&(!site||site==='same-origin'||site==='none');
}
export async function readBrowserPrincipal(request,env){
 if(!sameOriginRead(request))return null;
 try{browserConfig(new URL(request.url),env);}catch{return null;}
 return readSession(env.DB,cookieValue(request,sessionCookie));
}
async function membershipAllows(db,principal){
 const m=await lookupMembership(db,principal.subject,principal.tenant);
 return authorizeTenant({verified:true,sub:principal.subject},m,{tenantId:principal.tenant,permission:'membership:read'}).allowed;
}
async function readiness(url,env,head){
 const checks={configuration:false,transactions:false,sessions:false,membership:false};
 try{
  browserConfig(url,env);checks.configuration=true;
  Object.assign(checks,await inspectBrowserStorage(env.DB));
  const result=await env.DB.prepare('SELECT m.tenant_id,m.subject,m.active,m.revision,p.permission FROM edu_memberships m LEFT JOIN edu_membership_permissions p ON p.tenant_id=m.tenant_id AND p.subject=m.subject LIMIT 0').all();
  checks.membership=result?.success===true&&Array.isArray(result.results);
 }catch{}
 const ready=Object.values(checks).every(Boolean);
 return reply({service:'domislink-high-school',status:ready?'configured':'unavailable',checks,hostedLoginVerified:false,publicationAllowed:false},ready?200:503,{head});
}
export async function browserAuthRoute(request,env,{fetcher=fetch}={}){
 const url=new URL(request.url),path=url.pathname;
 if(!routes.has(path))return null;
 if(path===readyPath){
  if(!['GET','HEAD'].includes(request.method))return method('GET, HEAD');
  return readiness(url,env,request.method==='HEAD');
 }
 const expected=path===logoutPath?'POST':'GET';
 if(request.method!==expected)return method(expected);
 let config;try{config=browserConfig(url,env,fetcher);}catch{return unavailable();}
 if(path===loginPath){
  const tenant=url.searchParams.get('tenant');
  if(url.searchParams.getAll('tenant').length!==1||!validTenant(tenant))return reply({error:'invalid_tenant'},400);
  // No KV or process-local fallback: atomically single-use state is mandatory.
  try{
   const checks=await inspectBrowserStorage(env.DB);
   if(!checks.transactions||!checks.sessions)return unavailable();
   const browser=random(),login=await beginLogin(config);login.transaction.mode=config.mode;login.transaction.tenant=tenant;
   await saveTransaction(env.DB,login.transaction,browser);
   return redirect(login.url,[cookie(loginCookie,browser,300)]);
  }catch{return unavailable();}
 }
 if(path===callbackPath){
  const clear=[cookie(loginCookie,'',0)];
  try{
   const callback=await consumeCallback(url.href,config,state=>takeTransaction(env.DB,state,cookieValue(request,loginCookie)));
   if(!validTenant(callback.tenant))return denied(clear);
   const exchangedAt=Math.floor(Date.now()/1000),tokens=await exchangeCode(config,callback,fetcher);
   if(!Number.isSafeInteger(tokens.expiresIn)||tokens.expiresIn<1||tokens.expiresIn>86400)return denied(clear);
   const id=await verifyIdToken(tokens.idToken,config,callback.nonce,fetcher);
   const identity=await config.verifyOpaque(tokens.accessToken);
   if(identity.subject!==id.subject||identity.clientId!==config.clientId||identity.issuer!==config.issuer)return denied(clear);
   const principal={tenant:callback.tenant,subject:id.subject};
   if(!await membershipAllows(env.DB,principal))return reply({error:'access_denied'},403,{cookies:clear});
   // Revoke a preceding browser session on successful sign-in. Provider tokens
   // never enter browser storage, the response body or the session table.
   const now=Math.floor(Date.now()/1000),expires=Math.min(now+900,id.expiresAt,exchangedAt+tokens.expiresIn);
   await revokeSession(env.DB,cookieValue(request,sessionCookie));
   const local=await persistSession(env.DB,principal,expires,now);
   return redirect('/',[...clear,cookie(sessionCookie,local.token,local.expiresAt-now)]);
  }catch(e){return reply({error:e instanceof StagingIdentityError&&e.status===503?'unavailable':'access_denied'},e instanceof StagingIdentityError&&e.status===503?503:401,{cookies:clear});}
 }
 if(path===logoutPath){
  if(request.headers.get('Origin')!==url.origin||!sameOriginRead(request))return reply({error:'access_denied'},403);
  const clear=[cookie(sessionCookie,'',0),cookie(loginCookie,'',0)];
  try{await revokeSession(env.DB,cookieValue(request,sessionCookie));return redirect('/',clear);}
  catch{return reply({error:'unavailable'},503,{cookies:clear});}
 }
 if(!sameOriginRead(request))return reply({error:'access_denied'},403);
 try{
  const principal=await readBrowserPrincipal(request,env);
  if(!principal)return denied();
  if(!await membershipAllows(env.DB,principal))return reply({error:'access_denied'},403);
  return reply({authenticated:true,tenantId:principal.tenant,localPracticeOnly:true});
 }catch{return unavailable();}
}
