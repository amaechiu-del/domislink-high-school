import {readFile,writeFile} from 'node:fs/promises';
import {ecosystemSecurity} from './ecosystem-security.mjs';
import {renderSecurityDashboard} from './security-dashboard.mjs';
import {securityDrift} from './security-drift.mjs';
export function generateReport(registry,evidence,approvals,previous=null,now=Date.now()){
 const report=ecosystemSecurity(registry,evidence,approvals,now);
 return {report,html:renderSecurityDashboard(report),drift:previous?securityDrift(previous,report):null};
}
if(process.argv[1]&&import.meta.url===new URL('file:'+process.argv[1]).href){
 const [registry,evidence,approvals,output,previous]=process.argv.slice(2);
 if(!registry||!evidence||!approvals||!output)throw Error('Usage: node scripts/generate-security-report.mjs registry.json evidence.json approvals.json output-prefix [previous.json]');
 const read=async p=>JSON.parse(await readFile(p,'utf8'));
 const result=generateReport(await read(registry),await read(evidence),await read(approvals),previous?await read(previous):null);
 await writeFile(output+'.json',JSON.stringify(result.report,null,2));
 await writeFile(output+'.html',result.html);
 if(result.drift)await writeFile(output+'.drift.json',JSON.stringify(result.drift,null,2));
 if(!result.report.accepted)process.exitCode=1;
}
