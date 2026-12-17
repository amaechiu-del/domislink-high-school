import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
export function validateInventory(previous,next){
 if(!Array.isArray(previous)||!Array.isArray(next))throw new TypeError('Inventory arrays required');
 const key=r=>String(r.id);
 const seen=new Set();
 for(const r of next){
 if(!r.id||!r.owner||!r.owner_id||!r.name||!r.default_branch)throw new Error('Incomplete repository record');
 if(seen.has(key(r)))throw new Error('Duplicate repository ID');
 seen.add(key(r));
 }
 const owners=[...new Set(previous.map(r=>r.owner))];
 const missingOwners=owners.filter(o=>!next.some(r=>r.owner===o));
 const missingIds=previous.filter(r=>!seen.has(key(r))).map(r=>key(r));
 return {accepted:missingOwners.length===0&&missingIds.length===0,missingOwners,missingIds,previousCount:previous.length,nextCount:next.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=validateInventory(...process.argv.slice(2,4).map(p=>JSON.parse(readFileSync(p,'utf8'))));
 console.log(JSON.stringify(result,null,2));
 if(!result.accepted)process.exitCode=1;
}
