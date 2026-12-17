import {authorizeIdentity} from './identity-authorization.mjs';
// Dependencies are trusted server-side adapters. No client-supplied claims or memberships.
export async function authorizeApi(request,{routes,client,verifyToken,lookupMembership},now=Date.now()){
 const deny=status=>({allowed:false,status});
 const url=new URL(request.url);
 const route=routes.find(r=>r.path===url.pathname&&r.method===request.method);
 if(!route)return deny(404);
 if(typeof route.permission!=='string'||!route.permission.trim()||typeof route.tenantId!=='string'||!route.tenantId.trim())return deny(503);
 const match=/^Bearer ([^\s,]+)$/.exec(request.headers.get('authorization')??'');
 if(!match)return deny(401);
 let claims;
 try{claims=await verifyToken(match[1]);}catch{return deny(401);}
 const preliminary=authorizeIdentity(claims,client,null,{tenantId:route.tenantId,permission:route.permission},now);
 if(preliminary.status===401)return deny(401);
 if(typeof claims?.sub!=='string'||!claims.sub.trim())return deny(401);
 let membership;
 try{membership=await lookupMembership(claims.sub,route.tenantId);}catch{return deny(503);}
 return authorizeIdentity(claims,client,membership,{tenantId:route.tenantId,permission:route.permission},now);
}
