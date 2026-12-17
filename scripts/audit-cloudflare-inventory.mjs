import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
export function audit(workers,repositories){
 if(!Array.isArray(workers)||!Array.isArray(repositories))throw new TypeError('Expected worker and repository arrays');
 const names=new Set(repositories.map(r=>String(typeof r==='string'?r:r.name).split('/').pop().toLowerCase()));
 const aliases={'domislink-sso-gateway':'domislink-sso','domislink-property':'domislink-realestate','domislink-learn':'domislink-high-school','domislink-lessons':'lesson-plans-nigeria','domislink-teachmaster':'lesson-plans-nigeria','domislink-ai-business-api':'ai-business'};
 return workers.map(w=>{
 if(typeof w.name!=='string')throw new TypeError('Worker name required');
 const candidates=[w.name,aliases[w.name]].filter(n=>n&&names.has(n.toLowerCase()));
 const findings=[];
 for(const b of Array.isArray(w.bindings)?w.bindings:[]){
 const [type,name]=typeof b==='string'?b.split(':',2):[b?.type,b?.name];
 if(type==='plain_text'&&/secret|token|password|admin_key|api_key/i.test(name||''))findings.push('plaintext_sensitive_binding');
 if(/pocketbase/i.test(typeof b==='string'?b:String(b?.name||'')))findings.push('pocketbase_dependency');
 }
 if(w.workers_dev===true||w.preview_urls===true)findings.push('public_endpoint_review');
 return {worker:w.name,candidates:[...new Set(candidates)],sourceStatus:candidates.length?'candidate':'unmatched',findings:[...new Set(findings)]};
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const input=JSON.parse(readFileSync(process.argv[2],'utf8'));
 console.log(JSON.stringify(audit(input.workers,input.repositories),null,2));
}
