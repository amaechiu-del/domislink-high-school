import {authorizeIdentity} from '../scripts/identity-authorization.mjs';
export async function authorizeApi(request,route,{verifyToken,lookupMembership,client,now=Date.now()}={}){
 const deny=status=>({allowed:false,status});
 if(!route||typeof route.tenantId!=='string'||!route.tenantId.trim()||typeof route.permission!=='string'||!route.permission.trim())return deny(403);
 if(typeof verifyToken!=='function'||typeof lookupMembership!=='function'||!client?.clientId)return deny(503);
 const header=request.headers.get('authorization')??'';
 const match=/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(header);
 if(!match||header.length>16384)return deny(401);
 let claims;
 try{claims=await verifyToken(match[1]);}catch{return deny(401);}
 if(claims?.signatureVerified!==true||typeof claims.sub!=='string'||!claims.sub.trim())return deny(401);
 let membership;
 try{membership=await lookupMembership(claims.sub,route.tenantId);}catch{return deny(503);}
 return authorizeIdentity(claims,client,membership,route,now);
}
