import {orderServices} from './deployment-graph.mjs';
import {securityReport} from './security-control-centre.mjs';
export function ecosystemSecurity(registry,evidence,approvals=[],now=Date.now()){
 const report=securityReport(registry,evidence,approvals,now);
 const order=orderServices(registry.entries);
 const byId=new Map(report.applications.map(a=>[a.id,a]));
 const records=new Map(registry.entries.map(a=>[a.id,a]));
 const results=new Map();
 for(const id of order){
 const a=byId.get(id),blockedBy=records.get(id).dependencies.filter(d=>results.get(d).status!=='accepted');
 results.set(id,{id,mode:a.mode,status:a.status!=='verified'?'review_required':blockedBy.length?'dependency_blocked':'accepted',blockedBy});
 }
 const applications=[...results.values()];
 return {generatedAt:report.generatedAt,inventoryComplete:report.inventoryComplete,applications,unmatchedEvidence:report.unmatchedEvidence,accepted:report.allEvidenceAccepted&&applications.every(a=>a.status==='accepted'),productionAuthorized:false,mutationsAuthorized:false};
}
