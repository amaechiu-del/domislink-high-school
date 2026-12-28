import {guardianConsentApi} from './guardian-consent-api.mjs';
import {resolveEnrollmentSelection} from './enrollment-selection.mjs';
import {guardianConsentStatus} from './guardian-consent-status.mjs';
import {enrollmentStatus} from './enrollment-status.mjs';
import {submitEnrollment} from './enrollment-submission.mjs';
import {createEnrollmentEvaluator} from './enrollment-eligibility.mjs';
import {enrollmentRecords} from './d1-enrollment-records.mjs';
import {authorizeApi} from './api-security.mjs';
import {createTokenVerifier} from './sso-token-verifier.mjs';
import {lookupMembership} from './d1-membership.mjs';
const json=(body,status)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
export async function tenantApi(request,env,{fetcher=fetch}={}){
 const mutation=/^\/api\/tenants\/([A-Za-z0-9_-]{1,80})\/guardian-consent\/(issue|revoke)$/.exec(new URL(request.url).pathname);
 if(mutation){
 if(env.TENANT_API_ENABLED!=='true'||env.GUARDIAN_CONSENT_ENABLED!=='true'||!env.DB||!env.SSO_CLIENT_ID||env.SSO_ACCESS_TOKEN_USE!=='access')return json({error:'unavailable'},503);
 const verify=createTokenVerifier({clientId:env.SSO_CLIENT_ID,fetcher});
 return guardianConsentApi(request,{tenantId:mutation[1],action:mutation[2],db:env.DB,policyVersion:env.GUARDIAN_CONSENT_POLICY_VERSION,authorize:(req,route)=>authorizeApi(req,route,{client:{clientId:env.SSO_CLIENT_ID},verifyToken:async token=>{const claims=await verify(token);if(claims.token_use!=='access')throw Error('Wrong token purpose');return claims;},lookupMembership:(sub,tenant)=>lookupMembership(env.DB,sub,tenant)})});
 }
 const match=/^\/api\/tenants\/([a-zA-Z0-9_-]{1,80})\/membership$/.exec(new URL(request.url).pathname);
 const enrollment=/^\/api\/tenants\/([a-zA-Z0-9_-]{1,80})\/enrollment-selection$/.exec(new URL(request.url).pathname);
 const consent=/^\/api\/tenants\/([a-zA-Z0-9_-]{1,80})\/guardian-consent-status$/.exec(new URL(request.url).pathname);
 if(consent){
  if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET','cache-control':'no-store'}});
  if(env.TENANT_API_ENABLED!=='true'||env.ENROLLMENT_SUBMISSION_ENABLED!=='true'||!env.DB||!env.SSO_CLIENT_ID||env.SSO_ACCESS_TOKEN_USE!=='access')return json({error:'unavailable'},503);
  const verify=createTokenVerifier({clientId:env.SSO_CLIENT_ID,fetcher});
  const result=await authorizeApi(request,{tenantId:consent[1],permission:'enrollment:read'},{client:{clientId:env.SSO_CLIENT_ID},verifyToken:async token=>{const claims=await verify(token);if(claims.token_use!=='access')throw Error('Wrong token purpose');return claims;},lookupMembership:(sub,tenant)=>lookupMembership(env.DB,sub,tenant)});
  if(!result.allowed)return json({error:'access_denied'},result.status);
  const p=new URL(request.url).searchParams;
  if([...p.keys()].length!==1||! /^[A-Za-z0-9_-]{1,128}$/.test(p.get('courseId')||''))return json({error:'invalid_request'},400);
  return json(await guardianConsentStatus(env.DB,{tenantId:consent[1],learnerId:result.sub,courseId:p.get('courseId')}),200);
 }
 const submission=/^\/api\/tenants\/([a-zA-Z0-9_-]{1,80})\/enrollments$/.exec(new URL(request.url).pathname);
 if(submission){
  if(!['GET','POST'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, POST','cache-control':'no-store'}});
  if(env.TENANT_API_ENABLED!=='true'||env.ENROLLMENT_SUBMISSION_ENABLED!=='true'||!env.DB||!env.SSO_CLIENT_ID||env.SSO_ACCESS_TOKEN_USE!=='access')return json({error:'unavailable'},503);
  const verify=createTokenVerifier({clientId:env.SSO_CLIENT_ID,fetcher});
  if(request.method==='GET'){
   const result=await authorizeApi(request,{tenantId:submission[1],permission:'enrollment:read'},{client:{clientId:env.SSO_CLIENT_ID},verifyToken:async token=>{const claims=await verify(token);if(claims.token_use!=='access')throw Error('Wrong token purpose');return claims;},lookupMembership:(sub,tenant)=>lookupMembership(env.DB,sub,tenant)});
   if(!result.allowed)return json({error:'access_denied'},result.status);
   return json(await enrollmentStatus(env.DB,{tenantId:submission[1],learnerId:result.sub}),200);
  }
  return submitEnrollment(request,{tenantId:submission[1],db:env.DB,evaluate:createEnrollmentEvaluator(enrollmentRecords(env.DB)),authorize:(req,route)=>authorizeApi(req,route,{client:{clientId:env.SSO_CLIENT_ID},verifyToken:async token=>{const claims=await verify(token);if(claims.token_use!=='access')throw Error('Wrong token purpose');return claims;},lookupMembership:(sub,tenant)=>lookupMembership(env.DB,sub,tenant)})});
 }
 if(!match&&!enrollment)return null;
 if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET','cache-control':'no-store'}});
 // Explicit opt-in until the issuer's API access-token contract is verified.
 if(env.TENANT_API_ENABLED!=='true'||!env.DB||!env.SSO_CLIENT_ID||!env.SSO_ACCESS_TOKEN_USE)return json({error:'unavailable'},503);
 if(enrollment&&env.ENROLLMENT_SELECTION_ENABLED!=='true')return json({error:'unavailable'},503);
 const verify=createTokenVerifier({clientId:env.SSO_CLIENT_ID,fetcher});
 const result=await authorizeApi(request,{tenantId:(match||enrollment)[1],permission:enrollment?'enrollment:read':'membership:read'},{client:{clientId:env.SSO_CLIENT_ID},verifyToken:async token=>{const claims=await verify(token);if(claims.token_use!==env.SSO_ACCESS_TOKEN_USE||claims.token_use!=='access')throw Error('Wrong token purpose');return claims;},lookupMembership:(sub,tenant)=>lookupMembership(env.DB,sub,tenant)});
 if(enrollment){
  if(!result.allowed)return json({error:'access_denied'},result.status);
  const p=new URL(request.url).searchParams;
  if([...p.keys()].some(k=>!['level','syllabus'].includes(k)||p.getAll(k).length!==1))return json({error:'invalid_selection'},400);
  let courses;try{courses=JSON.parse(env.APPROVED_ENROLLMENT_COURSES||'null');}catch{return json({error:'unavailable'},503);}
  const selection=resolveEnrollmentSelection({level:p.get('level'),syllabus:p.get('syllabus')},{tenantId:enrollment[1],courses});
  return json(selection,selection.status);
 }
 return result.allowed?json({tenantId:result.tenantId,subject:result.sub},200):json({error:'access_denied'},result.status);
}
