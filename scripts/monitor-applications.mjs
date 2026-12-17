import {serviceHealth,rollbackStatus} from './service-evidence.mjs';
import {publicExposure} from './public-exposure.mjs';
export function monitorApplications(registry,evidence,approvals=[],now=Date.now()){
 if(!Array.isArray(registry?.entries)||!Array.isArray(evidence)||!Array.isArray(approvals)) throw Error('Invalid monitoring inputs');
 const observed=new Map();
 for(const e of evidence){if(!e||typeof e.id!=='string'||observed.has(e.id)) throw Error('Invalid or duplicate evidence');observed.set(e.id,e);}
 const ids=new Set();
 const applications=registry.entries.map(app=>{
  if(!app||typeof app.id!=='string'||ids.has(app.id)) throw Error('Invalid or duplicate application');
  ids.add(app.id);
  const e=observed.get(app.id);
  const health=serviceHealth(e?.health),rollback=rollbackStatus(e?.rollback?.worker===app.id?e.rollback:null);
  const findings=[];
  if(health!=='ready') findings.push({key:app.id+':health',status:health});
  if(rollback!=='tested') findings.push({key:app.id+':rollback',status:rollback});
  if(e?.exposureComplete!==true||!Array.isArray(e.exposures)) findings.push({key:app.id+':exposure',status:'unverified'});
  else if(e.exposures.some(o=>!app.domains.includes(o.hostname)||!['approved_public','not_public'].includes(publicExposure(approvals,o,now)))) findings.push({key:app.id+':exposure',status:'review_required'});
  return {id:app.id,health,rollback,findings};
 });
 return {applications,unmatchedEvidence:[...observed.keys()].filter(id=>!ids.has(id)),mutationsAuthorized:false};
}
