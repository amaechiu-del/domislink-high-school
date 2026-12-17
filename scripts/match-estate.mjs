import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const tokens=s=>String(s).toLowerCase().split(/[^a-z0-9]+/).filter(t=>t&&!['domislink','worker','api','app','staging','production'].includes(t));
const aliases={'domislink-sso-gateway':['domislink-sso'],'domislink-property':['domislink-realestate'],'domislink-ai-business-api':['ai-business','ai-business-'],'domislink-headquarters-v2':['domislink-www','domislink-website'],'domislink-learn':['domislink-high-school'],'domislink-lessons':['lesson-plans-nigeria'],'domislink-teachmaster':['lesson-plans-nigeria'],'cities':['Domislink-Linkups'],'myblock':['BLOCK']};
export function match(workers,repos){
 if(!Array.isArray(workers)||!Array.isArray(repos))throw new TypeError('Expected arrays');
 return workers.map(w=>{
 const name=w.name??w.id;if(typeof name!=='string'||!name)throw new TypeError('Missing worker name');
 const a=new Set(tokens(name));
 const candidates=repos.map(r=>{
 const b=new Set(tokens(r.name));const union=new Set([...a,...b]);const overlap=[...a].filter(t=>b.has(t)).length;
 const score=name.toLowerCase()===r.name.toLowerCase()?0.95:(aliases[name.toLowerCase()]||[]).some(n=>n.toLowerCase()===r.name.toLowerCase())?0.9:union.size?0.7*overlap/union.size:0;
 return {owner:r.owner,name:r.name,id:r.id,score};
 }).filter(r=>r.score>=0.35).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name)).slice(0,5);
 return {worker:name,status:candidates.length?'candidate_only':'unmatched',candidates,productionEligible:false};
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const r=JSON.parse(readFileSync(process.argv[2],'utf8'));const w=JSON.parse(readFileSync(process.argv[3],'utf8'));
 console.log(JSON.stringify(match(w.workers??w,r.repositories??r),null,2));
}
