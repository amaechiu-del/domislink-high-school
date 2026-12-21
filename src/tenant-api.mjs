import {authorizeTenant} from '../scripts/tenant-authorization.mjs';
import {createStagingUserinfoVerifier,StagingIdentityError} from './sso-staging-userinfo.mjs';
import {readBrowserPrincipal} from './browser-auth-routes.mjs';
import {lookupMembership} from './d1-membership.mjs';
const json=(body,status)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
export async function tenantApi(request,env,{fetcher=fetch}={}){
 const url=new URL(request.url),match=/^\/api\/tenants\/([a-zA-Z0-9_-]{1,80})\/membership$/.exec(url.pathname);
 if(!match)return null;
 if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET','cache-control':'no-store'}});
 // This Worker is an isolated staging candidate. Do not fall back to the old
 // production-issuer JWT verifier (ordinary SSO clients use opaque tokens).
 if(env.TENANT_API_ENABLED!=='true'||!env.DB)return json({error:'unavailable'},503);
 let verify;
 try{verify=createStagingUserinfoVerifier({application:'high-school',issuer:env.SSO_ISSUER,clientId:env.SSO_CLIENT_ID,
   origin:url.origin,mode:env.SSO_IDENTITY_MODE,enabled:env.SSO_USERINFO_ENABLED,fetcher});}
 catch{return json({error:'unavailable'},503);}
 let principal;
 if(request.headers.has('Authorization')){
  const token=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get('Authorization')??'')?.[1];
  if(!token)return json({error:'access_denied'},401);
  try{principal=await verify(token);}catch(e){return json({error:e instanceof StagingIdentityError&&e.status===401?'access_denied':'unavailable'},e instanceof StagingIdentityError&&e.status===401?401:503);}
 }else{
  try{principal=await readBrowserPrincipal(request,env);}catch{return json({error:'unavailable'},503);}
  if(!principal)return json({error:'access_denied'},401);
  if(principal.tenant!==match[1])return json({error:'access_denied'},403);
 }
 let membership;
 try{membership=await lookupMembership(env.DB,principal.subject,match[1]);}catch{return json({error:'unavailable'},503);}
 const result=authorizeTenant({verified:true,sub:principal.subject},membership,{tenantId:match[1],permission:'membership:read'});
 return result.allowed?json({tenantId:result.tenantId,subject:result.sub},200):json({error:'access_denied'},result.status);
}
