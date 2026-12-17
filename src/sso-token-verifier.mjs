const issuer='https://sso.domislink.com';
function decode(s){if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error('Invalid encoding');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));}
function json(s){return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decode(s)));}
export function createTokenVerifier({fetcher=fetch,clientId,now=Date.now}){
 if(typeof clientId!=='string'||!clientId.trim())throw Error('Missing client');
 return async token=>{
 if(typeof token!=='string'||token.length>16384)throw Error('Invalid token');
 const parts=token.split('.');if(parts.length!==3)throw Error('Invalid token');
 const [h,p,s]=parts,header=json(h),claims=json(p);
 if(header.alg!=='RS256'||typeof header.kid!=='string'||!header.kid||header.crit!==undefined)throw Error('Invalid header');
 const t=now()/1000;
 if(claims.iss!==issuer||!Number.isFinite(claims.exp)||claims.exp<=t||!Number.isFinite(claims.iat)||claims.iat>t||claims.exp<=claims.iat||typeof claims.sub!=='string'||!claims.sub.trim())throw Error('Invalid claims');
 const aud=Array.isArray(claims.aud)?claims.aud:[claims.aud];
 if(!aud.includes(clientId)||(aud.length>1&&claims.azp!==clientId)||(claims.azp!==undefined&&claims.azp!==clientId)||(claims.nbf!==undefined&&(!Number.isFinite(claims.nbf)||claims.nbf>t)))throw Error('Invalid audience or time');
 const get=async url=>{const r=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('SSO unavailable');return r.json();};
 const discovery=await get(issuer+'/.well-known/openid-configuration');
 const jwks=new URL(discovery.jwks_uri);
 if(discovery.issuer!==issuer||jwks.origin!==issuer||jwks.username||jwks.password||jwks.hash)throw Error('Invalid discovery');
 const keys=(await get(jwks.href)).keys;
 const matches=keys.filter(k=>k.kid===header.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256')&&(!k.use||k.use==='sig'));
 if(matches.length!==1)throw Error('Unknown signing key');
 const key=await crypto.subtle.importKey('jwk',matches[0],{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(s),new TextEncoder().encode(h+'.'+p)))throw Error('Invalid signature');
 return {...claims,signatureVerified:true};
 };
}
