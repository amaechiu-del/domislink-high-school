import {collectWorkerSettings} from './cloudflare-readonly.mjs';
import {sealEvidence} from './security-evidence-integrity.mjs';
import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export async function collectStaging({accountId,token,key},fetcher=fetch){
 const worker='domislink-high-school-staging';
 const settings=await collectWorkerSettings(accountId,worker,token,fetcher);
 // Settings alone cannot establish Access, reachability or full readiness.
 const payload=JSON.stringify({target:worker,checkedAt:settings.checkedAt,accountId,settings,evidence:[],complete:false});
 return {payload,signature:sealEvidence(payload,key)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
 const keyText=process.env.SECURITY_EVIDENCE_KEY_HEX??'';
 if(!/^[a-fA-F0-9]{64}$/.test(keyText))throw Error('Invalid key');
 const result=await collectStaging({accountId:process.env.CF_ACCOUNT_ID,token:process.env.CF_READONLY_TOKEN,key:Buffer.from(keyText,'hex')});
 await writeFile('staging-security-evidence.json',JSON.stringify(result,null,2),{mode:0o600,flag:'wx'});
 }catch{console.error('Security collection failed; check configuration, permissions and output path.');process.exitCode=1;}
}
