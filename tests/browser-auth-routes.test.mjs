import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from '../src/worker.mjs';
import {readSession} from '../src/identity/session-store.mjs';
const origin='https://highschool-staging.domislink.com',issuer='https://sso-staging.domislink.com',client='domislink-high-school-staging';
const loginPath='/api/auth/sso/login',callbackPath='/api/auth/sso/callback',sessionPath='/api/auth/session',logoutPath='/api/auth/logout',readyPath='/api/auth/readiness';
const config={SSO_BROWSER_ENABLED:'true',TENANT_API_ENABLED:'true',SSO_USERINFO_ENABLED:'true',SSO_IDENTITY_MODE:'staging-opaque-userinfo-v1',SSO_ISSUER:issuer,SSO_CLIENT_ID:client,
 SSO_REDIRECT_URI:origin+callbackPath,SSO_AUTHORIZATION_ENDPOINT:issuer+'/oauth/authorize',SSO_TOKEN_ENDPOINT:issuer+'/oauth/token',SSO_JWKS_URL:issuer+'/oauth/jwks'};
const opaque='A'.repeat(43),pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'fixture'};
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
async function signed(nonce,sub='student',aud=client){
 const now=Math.floor(Date.now()/1000),raw=enc({alg:'RS256',typ:'JWT',kid:'fixture'})+'.'+enc({iss:issuer,aud,sub,nonce,iat:now,exp:now+3600});
 return raw+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(raw))).toString('base64url');
}
function fixture({storage=true}={}){
 const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../db/0001_identity_memberships.sql',import.meta.url),'utf8'));
 // Existing Aviation schema mirrored solely in the SQLite fixture: no migration file created.
 if(storage)sql.exec('CREATE TABLE auth_transactions(state_hash TEXT PRIMARY KEY,browser_hash TEXT NOT NULL,payload TEXT NOT NULL,expires_at INTEGER NOT NULL); CREATE TABLE academic_sessions(token_hash TEXT PRIMARY KEY,tenant TEXT NOT NULL,subject TEXT NOT NULL,expires_at INTEGER NOT NULL)');
 sql.exec("INSERT INTO edu_memberships VALUES ('school','student',1,1); INSERT INTO edu_memberships VALUES ('other','student',1,1); INSERT INTO edu_membership_permissions VALUES ('school','student','membership:read'); INSERT INTO edu_membership_permissions VALUES ('other','student','membership:read')");
 const db={prepare(q){const stmt=sql.prepare(q);return {all:async()=>({success:true,results:stmt.all()}),bind(...a){return {first:async()=>stmt.get(...a),all:async()=>({success:true,results:stmt.all(...a)}),run:async()=>stmt.run(...a)}}}}};
 return {env:{...config,DB:db,CACHE:{get:async()=>null},ASSETS:{fetch:()=>new Response('static')}},sql};
}
const req=(path,options={})=>new Request(origin+path,options);
const handle=(request,env,fetcher=()=>assert.fail('unexpected network'))=>worker.fetch(request,env,{fetcher});
const cookie=(r,name)=>r.headers.getSetCookie().find(v=>v.startsWith(name+'='))?.split(';')[0];
async function start(f,tenant='school',{subject='student',aud=client,userinfoAud=client,nonceOverride}={}){
 const login=await handle(req(loginPath+'?tenant='+tenant),f.env);assert.equal(login.status,303);
 const auth=new URL(login.headers.get('Location')),state=auth.searchParams.get('state'),nonce=auth.searchParams.get('nonce');
 assert.equal(auth.origin,issuer);assert.equal(auth.searchParams.get('redirect_uri'),config.SSO_REDIRECT_URI);assert.equal(auth.searchParams.get('code_challenge_method'),'S256');
 const browser=cookie(login,'__Host-highschool-login');assert.match(login.headers.getSetCookie().join(';'),/Secure; HttpOnly; SameSite=Lax; Max-Age=300/);
 const id=await signed(nonceOverride??nonce,subject,aud),calls=[];
 const fetcher=async(url,options)=>{calls.push(url);
  if(url===issuer+'/oauth/token'){
   assert.equal(options.redirect,'error');assert.equal(options.body.get('client_id'),client);assert.equal(options.body.get('redirect_uri'),config.SSO_REDIRECT_URI);
   assert.equal(Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(options.body.get('code_verifier')))).toString('base64url'),auth.searchParams.get('code_challenge'));
   return Response.json({id_token:id,access_token:opaque,refresh_token:'never-persist-fixture',token_type:'Bearer',expires_in:3600});
  }
  if(url===issuer+'/oauth/jwks')return Response.json({keys:[jwk]});
  assert.equal(url,issuer+'/oauth/userinfo');assert.equal(options.headers.Authorization,'Bearer '+opaque);
  return Response.json({sub:'student',aud:userinfoAud,tenant:'other',roles:['admin']});
 };
 const cb=()=>req(callbackPath+'?code=fixture&state='+state,{headers:{Cookie:browser}});
 return {calls,browser,cb,fetcher};
}
test('readiness requires exact configuration and pre-existing isolated table contract; no writes or SSO calls',async()=>{
 const f=fixture();const good=await handle(req(readyPath),f.env);assert.equal(good.status,200);const b=await good.json();assert.ok(Object.values(b.checks).every(Boolean));assert.equal(b.hostedLoginVerified,false);
 const absent=fixture({storage:false});const r=await handle(req(readyPath),absent.env);assert.equal(r.status,503);assert.equal((await r.json()).checks.sessions,false);
 assert.equal((await handle(req(loginPath+'?tenant=school'),absent.env)).status,503);
 const {env}=fixture();for(const patch of [{SSO_BROWSER_ENABLED:'false'},{SSO_ISSUER:'https://sso.domislink.com'},{SSO_REDIRECT_URI:origin+'/wrong'},{SSO_JWKS_URL:issuer+'/oauth/jwks?bad=1'}]){
  assert.equal((await handle(req(loginPath+'?tenant=school'),{...env,...patch})).status,503);
 }
 assert.equal((await handle(new Request('https://highschool.domislink.com'+loginPath+'?tenant=school'),env)).status,503);
});
test('browser PKCE callback, same-client ID/userinfo identity, hashed local session, callback replay denied',async()=>{
 const f=fixture(),s=await start(f);
 const wrong=await handle(req(new URL(s.cb().url).pathname+new URL(s.cb().url).search,{headers:{Cookie:'__Host-highschool-login='+'B'.repeat(43)}}),f.env,s.fetcher);
 assert.equal(wrong.status,401);assert.deepEqual(s.calls,[]);
 const result=await handle(s.cb(),f.env,s.fetcher);assert.equal(result.status,303);assert.equal(result.headers.get('Location'),'/');
 assert.deepEqual(s.calls,[issuer+'/oauth/token',issuer+'/oauth/jwks',issuer+'/oauth/userinfo']);
 const session=cookie(result,'__Host-highschool-session'),raw=session.split('=')[1];
 assert.match(result.headers.getSetCookie().join(';'),/Secure; HttpOnly; SameSite=Lax/);
 assert.equal(f.sql.prepare('SELECT count(*) AS n FROM academic_sessions').get().n,1);
 const row=f.sql.prepare('SELECT * FROM academic_sessions').get();
 assert.notEqual(row.token_hash,raw);assert.equal(row.tenant,'school');assert.ok(row.expires_at<=Math.floor(Date.now()/1000)+900);
 assert.doesNotMatch(JSON.stringify(row),/never-persist-fixture|AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/);
 assert.equal((await handle(s.cb(),f.env)).status,401);
 const current=await handle(req(sessionPath,{headers:{Cookie:session}}),f.env);assert.equal(current.status,200);assert.deepEqual(await current.json(),{authenticated:true,tenantId:'school',localPracticeOnly:true});
 const local=await handle(req('/api/tenants/school/membership',{headers:{Cookie:session}}),f.env);assert.equal(local.status,200);
 // Even if user is member of both tenants, a session is bound to its chosen tenant.
 assert.equal((await handle(req('/api/tenants/other/membership',{headers:{Cookie:session}}),f.env)).status,403);
 assert.equal((await handle(req('/api/tenants/school/membership',{headers:{Cookie:session,Authorization:'Bearer a.b.c'}}),f.env)).status,401);
 assert.equal((await handle(req(sessionPath,{headers:{Cookie:session,Origin:'https://other.example'}}),f.env)).status,403);
 assert.equal((await handle(req(sessionPath,{headers:{Cookie:session+'; '+session}}),f.env)).status,401);
 assert.equal(await readSession(f.env.DB,raw,row.expires_at),null);
 f.sql.exec("UPDATE edu_memberships SET active=0 WHERE tenant_id='school'");
 assert.equal((await handle(req(sessionPath,{headers:{Cookie:session}}),f.env)).status,403);
 assert.equal((await handle(req('/api/tenants/school/membership',{headers:{Cookie:session}}),f.env)).status,403);
});
test('wrong subject, wrong ID/opaque audience, nonce or unassigned tenant cannot mint sessions',async()=>{
 for(const [tenant,options,status] of [['school',{subject:'other'},401],['school',{aud:'wrong'},401],['school',{userinfoAud:'wrong'},401],['school',{nonceOverride:'wrong'},401],['missing',{},403]]){
  const f=fixture(),s=await start(f,tenant,options);assert.equal((await handle(s.cb(),f.env,s.fetcher)).status,status);assert.equal(f.sql.prepare('SELECT count(*) AS n FROM academic_sessions').get().n,0);
 }
});
test('logout requires same-origin POST and revokes the local hashed handle',async()=>{
 const f=fixture(),s=await start(f),r=await handle(s.cb(),f.env,s.fetcher);const session=cookie(r,'__Host-highschool-session');
 assert.equal((await handle(req(logoutPath,{headers:{Cookie:session}}),f.env)).status,405);
 assert.equal((await handle(req(logoutPath,{method:'POST',headers:{Cookie:session,Origin:'https://evil.example'}}),f.env)).status,403);
 assert.equal(f.sql.prepare('SELECT count(*) AS n FROM academic_sessions').get().n,1);
 const logout=await handle(req(logoutPath,{method:'POST',headers:{Cookie:session,Origin:origin}}),f.env);
 assert.equal(logout.status,303);assert.match(logout.headers.getSetCookie().join(';'),/Max-Age=0/);assert.equal(f.sql.prepare('SELECT count(*) AS n FROM academic_sessions').get().n,0);
 assert.equal((await handle(req(sessionPath,{headers:{Cookie:session}}),f.env)).status,401);
});
test('login selection validation and atomic concurrent callback',async()=>{
 const f=fixture();for(const suffix of ['', '?tenant=school&tenant=other','?tenant=bad%20tenant'])assert.equal((await handle(req(loginPath+suffix),f.env)).status,400);
 const s=await start(f),results=await Promise.all([handle(s.cb(),f.env,s.fetcher),handle(s.cb(),f.env,s.fetcher)]);
 assert.deepEqual(results.map(x=>x.status).sort(),[303,401]);assert.equal(s.calls.filter(x=>x===issuer+'/oauth/token').length,1);
});
test('browser login UI remains same-origin and service worker never caches auth routes',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),app=readFileSync(new URL('../app.js',import.meta.url),'utf8'),sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
 assert.match(html,/<form action="\/api\/auth\/sso\/login" method="get"/);assert.match(html,/<form action="\/api\/auth\/logout" method="post"/);assert.doesNotMatch(html,/<script src="https?:/);
 assert.match(app,/fetch\('\/api\/auth\/session',\{credentials:'same-origin',cache:'no-store'/);assert.doesNotMatch(sw,/\/api\/auth/);
});
