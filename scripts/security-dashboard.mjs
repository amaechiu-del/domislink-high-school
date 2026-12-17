// Standalone read-only HTML report; no external assets or executable scripts.
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderSecurityDashboard(report){
 if(!report||!Array.isArray(report.applications)) throw Error('Invalid report');
 const rows=report.applications.map(a=>'<tr><td>'+esc(a.id)+'</td><td>'+esc(a.mode)+'</td><td>'+esc(a.status)+'</td><td>'+esc((a.blockedBy??[]).join(', '))+'</td></tr>').join('');
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DomisLink Security Control Centre</title><style>body{font:16px system-ui;margin:2rem;color:#172033}table{border-collapse:collapse;width:100%}td,th{padding:.7rem;text-align:left;border-bottom:1px solid #ccc}main{max-width:1100px;margin:auto}.table{overflow:auto}</style><main><h1>DomisLink Security Control Centre</h1><p>Offline evidence report — no deployment authority</p><p>Inventory: '+(report.inventoryComplete===true?'Complete':'Incomplete')+' | Acceptance: '+(report.accepted===true?'Passed':'Blocked')+'</p><p>Generated: '+esc(report.generatedAt)+'</p><div class="table"><table><thead><tr><th>Application</th><th>Exposure</th><th>Status</th><th>Blocked by</th></tr></thead><tbody>'+rows+'</tbody></table></div></main></html>';
}
