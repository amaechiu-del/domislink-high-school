import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTokenVerifier} from '../src/sso-token-verifier.mjs';
test('real RSA signature verified; tampering and foreign JWKS rejected',async()=>{
 const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'fixture',alg:'RS256'};
 const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
 const h=enc({alg:'RS256',kid:'fixture'}),p=enc({iss:'https://sso.domislink.com',aud:'school',sub:'u',iat:1900,exp:2100});
 const sig=Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(h+'.'+p))).toString('base64url');
 const fetcher=async url=>({ok:true,json:async()=>url.endsWith('openid-configuration')?{issuer:'https://sso.domislink.com',jwks_uri:'https://sso.domislink.com/jwks'}:{keys:[jwk]}});
 const verify=createTokenVerifier({clientId:'school',now:()=>2000000,fetcher});
 assert.equal((await verify(h+'.'+p+'.'+sig)).signatureVerified,true);
 await assert.rejects(()=>verify(h+'.'+enc({iss:'https://sso.domislink.com',aud:'school',sub:'attacker',iat:1900,exp:2100})+'.'+sig));
 const foreign=createTokenVerifier({clientId:'school',now:()=>2000000,fetcher:async()=>({ok:true,json:async()=>({issuer:'https://sso.domislink.com',jwks_uri:'https://other.example/jwks'})})});
 await assert.rejects(()=>foreign(h+'.'+p+'.'+sig));
});
