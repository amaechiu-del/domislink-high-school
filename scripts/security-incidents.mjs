import {securityDrift} from './security-drift.mjs';
export function assessIncidents(previous,current){
 const drift=securityDrift(previous,current);
 const incidents=drift.findings.map(f=>({id:f.id,kind:f.kind,priority:f.kind==='security_regression'||f.kind==='exposure_changed'?'high':'review',action:f.action}));
 if(!drift.inventoryComplete)incidents.push({id:'inventory',kind:'incomplete_inventory',priority:'high',action:'reconcile_inventory'});
 return {incidents,requiresReview:incidents.length>0,mutationsAuthorized:false};
}
