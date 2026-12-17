import {authorizeApi} from './api-security.mjs';
import {createTokenVerifier} from './sso-token-verifier.mjs';
import {lookupMembership} from './d1-membership.mjs';
const json=(body,status)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
export async function tenantApi(request,env,{fetcher=fetch}={}){
 const match=/^\/api\/tenants\/([a-zA-Z0-9_-]{1,80})\/membership$/.exec(new URL(request.url).pathname);
 if(!match)return null;
 if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET','cache-control':'no-store'}});
 // Explicit opt-in until the issuer's API access-token contract is verified.
 if(env.TENANT_API_ENABLED!=='true'||!env.DB||!env.SSO_CLIENT_ID||!env.SSO_ACCESS_TOKEN_USE)return json({error:'unavailable'},503);
 const verify=createTokenVerifier({clientId:env.SSO_CLIENT_ID,fetcher});
 const result=await authorizeApi(request,{tenantId:match[1],permission:'membership:read'},{client:{clientId:env.SSO_CLIENT_ID},verifyToken:async token=>{const claims=await verify(token);if(claims.token_use!==env.SSO_ACCESS_TOKEN_USE||claims.token_use!=='access')throw Error('Wrong token purpose');return claims;},lookupMembership:(sub,tenant)=>lookupMembership(env.DB,sub,tenant)});
 return result.allowed?json({tenantId:result.tenantId,subject:result.sub},200):json({error:'access_denied'},result.status);
}
