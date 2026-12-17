// Imported snapshots are observations, not live acceptance evidence.
export function reconcileObservations({workers,pages,domains}){
 const lists={workers,pages,domains};
 for(const [kind,items] of Object.entries(lists)){
  if(!Array.isArray(items))throw Error('Missing '+kind+' inventory');
 }
 const names=(items,key)=>{const out=new Set();for(const item of items){const n=item?.[key];if(typeof n!=='string'||!n.trim()||out.has(n))throw Error('Invalid or duplicate '+key);out.add(n);}return out;};
 const w=names(workers,'name'),p=names(pages,'name');
 names(domains,'hostname');
 const findings=[];
 for(const d of domains){
  if(d.kind!=='worker'&&d.kind!=='pages')continue;
  if(typeof d.target!=='string'||!d.target.trim())throw Error('Missing target');
  if(!(d.kind==='worker'?w:p).has(d.target))findings.push({hostname:d.hostname,kind:'target_not_in_inventory',target:d.target});
 }
 return {counts:{workers:w.size,pages:p.size,domains:domains.length},findings,inventoryComplete:false,liveVerified:false,mutationsAuthorized:false};
}
