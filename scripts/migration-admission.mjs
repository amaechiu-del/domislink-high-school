const account='03713ca2567633c4ab85e5ab8ef47cde';
const database='bbc3d8ce-5f77-48f9-b2f5-666ab8d33541';
const identifier=s=>typeof s==='string'&&/^[a-z][a-z0-9_]{0,62}$/.test(s);
const forbidden=/password|secret|token|credential|auth|session/i;
export function migrationAdmission(plan){
 const blockers=[];
 if(plan?.accountId!==account||plan?.databaseId!==database||plan?.environment!=='staging')blockers.push('wrong_destination');
 if(plan?.synthetic!==true)blockers.push('synthetic_data_required');
 if(plan?.schemaVerified!==true||plan?.tenantIsolationVerified!==true)blockers.push('schema_or_tenant_unverified');
 if(!Array.isArray(plan?.mappings)||!plan.mappings.length)blockers.push('missing_mappings');
 const seen=new Set();
 for(const m of Array.isArray(plan?.mappings)?plan.mappings:[]){
 if(!identifier(m?.source)||!identifier(m?.target)||forbidden.test(m.source)||forbidden.test(m.target)||seen.has(m.target)||m.verified!==true)blockers.push('invalid_mapping');
 seen.add(m?.target);
 if(!Array.isArray(m?.columns)||!m.columns.includes('id')||!m.columns.includes('tenant_id')||new Set(m.columns).size!==m.columns.length||m.columns.some(c=>!identifier(c)||forbidden.test(c)))blockers.push('invalid_columns');
 if(m?.filesPresent!==false)blockers.push('file_migration_unverified');
 }
 return {eligibleForReview:!blockers.length,blockers,writesAuthorized:false,productionAuthorized:false};
}
