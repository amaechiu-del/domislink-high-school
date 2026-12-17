import {monitorApplications} from './monitor-applications.mjs';
export function monitoringReport(registry,evidence,approvals=[],now=Date.now()){
 const report=monitorApplications(registry,evidence,approvals,now);
 const counts={};for(const a of report.applications) counts[a.health]=(counts[a.health]||0)+1;
 const findings=report.applications.flatMap(a=>a.findings);
 return {generatedAt:new Date(now).toISOString(),inventoryComplete:registry.complete===true,counts,findings,unmatchedEvidence:report.unmatchedEvidence,mutationsAuthorized:false};
}
