import {createTokenVerifier} from './sso-token-verifier.mjs';
// Token purpose is an explicit application contract, not inferred from a JWT header.
export function createPurposeVerifier({clientId,purpose,nonce,fetcher,now}){
 if(!['id','access'].includes(purpose))throw Error('Missing token purpose');
 if(purpose==='id'&&(typeof nonce!=='string'||!nonce))throw Error('Missing expected nonce');
 const verify=createTokenVerifier({clientId,fetcher,now});
 return async token=>{
 const claims=await verify(token);
 if(purpose==='id'){
 if(claims.nonce!==nonce||(claims.token_use!==undefined&&claims.token_use!=='id'))throw Error('Invalid ID token');
 }else if(claims.token_use!=='access')throw Error('Invalid access token');
 return claims;
 };
}
