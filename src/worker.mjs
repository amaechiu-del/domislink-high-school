import {tenantApi} from './tenant-api.mjs';
import {browserAuthRoute} from './browser-auth-routes.mjs';
function json(body,status=200,head=false){return new Response(head?null:JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});}
export default {
 async fetch(request,env,{fetcher=fetch}={}){
 const path=new URL(request.url).pathname;
 if(path==='/health'||path==='/ready'){
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
 const head=request.method==='HEAD';
 if(path==='/health')return json({service:'domislink-high-school',status:'ok'},200,head);
 const checks={ASSETS:typeof env.ASSETS?.fetch==='function',DB:false,CACHE:false};
 try{checks.DB=(await env.DB.prepare('SELECT 1 AS ok').first())?.ok===1;}catch{}
 try{if(env.CACHE){await env.CACHE.get('__readiness_probe__');checks.CACHE=true;}}catch{}
 const failures=Object.keys(checks).filter(k=>!checks[k]);
 return json({status:failures.length?'not_ready':'ready',checks,failures},failures.length?503:200,head);
 }
 if(path==='/api'||path.startsWith('/api/')){
 try{return await browserAuthRoute(request,env,{fetcher}) ?? await tenantApi(request,env,{fetcher}) ?? new Response('Not found',{status:404});}catch{return json({error:'unavailable'},503);}
 }
 if(!env.ASSETS)return json({error:'assets_unbound'},503);
 return env.ASSETS.fetch(request);
 }
};
