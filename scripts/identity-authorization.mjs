import {authorizeTenant} from './tenant-authorization.mjs';
// Only call with claims from a trusted cryptographic OIDC verifier and server-side membership lookup.
export function authorizeIdentity(claims,client,membership,request,now=Date.now()){
 if(!client||typeof client.clientId!=='string'||!client.clientId.trim()||!Number.isFinite(now)) throw Error('Invalid client configuration');
 const deny={allowed:false,status:401};
 if(!claims||claims.signatureVerified!==true||claims.iss!=='https://sso.domislink.com'||!Number.isFinite(claims.exp)||claims.exp<=now/1000||!Number.isFinite(claims.iat)||claims.iat>now/1000||claims.exp<=claims.iat) return deny;
 const aud=Array.isArray(claims.aud)?claims.aud:[claims.aud];
 if(!aud.includes(client.clientId)||(aud.length>1&&claims.azp!==client.clientId)||(claims.azp!==undefined&&claims.azp!==client.clientId)) return deny;
 if(claims.nbf!==undefined&&(!Number.isFinite(claims.nbf)||claims.nbf>now/1000)) return deny;
 return authorizeTenant({verified:true,sub:claims.sub},membership,request);
}
