import {reconcileObservations} from './infrastructure-observations.mjs';
import {monitoringReport} from './monitor-report.mjs';
import {securityReport} from './security-control-centre.mjs';
import {assessIncidents} from './security-incidents.mjs';
export function controlCentreReport({inventory,registry,evidence,approvals=[],previous=null},now=Date.now()){
 const infrastructure=reconcileObservations(inventory);
 const monitoring=monitoringReport(registry,evidence,approvals,now);
 const security=securityReport(registry,evidence,approvals,now);
 const incidents=previous?assessIncidents(previous,security).incidents:[];
 for(const f of infrastructure.findings)incidents.push({id:f.hostname,kind:f.kind,priority:'review',action:'verify_target'});
 if(!infrastructure.inventoryComplete)incidents.push({id:'infrastructure',kind:'incomplete_inventory',priority:'review',action:'reconcile_inventory'});
 return {generatedAt:new Date(now).toISOString(),infrastructure,monitoring,security,incidents,requiresReview:true,accepted:false,mutationsAuthorized:false};
}
