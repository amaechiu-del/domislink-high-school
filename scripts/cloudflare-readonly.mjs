import {unwrapCloudflare} from './cloudflare-reconcile.mjs';
// Fixed origin and GET-only endpoints. Never return credentials or raw binding values.
export async function collectWorkerSettings(accountId,worker,token,fetcher=fetch){
 if(!/^[a-f0-9]{32}$/.test(accountId)||!/^[-a-z0-9]{1,63}$/.test(worker)||typeof token!=='string'||!token.trim())throw Error('Invalid collector configuration');
 const url='https://api.cloudflare.com/client/v4/accounts/'+accountId+'/workers/scripts/'+worker+'/settings';
 const response=await fetcher(url,{method:'GET',redirect:'error',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)});
 const result=unwrapCloudflare(response.status,await response.json());
 if(!Array.isArray(result.bindings))throw Error('Incomplete binding inventory');
 return {accountId,worker,checkedAt:new Date().toISOString(),bindings:result.bindings.map(b=>{if(typeof b.name!=='string'||typeof b.type!=='string')throw Error('Invalid binding metadata');return {name:b.name,type:b.type};}),mutationsAuthorized:false};
}
