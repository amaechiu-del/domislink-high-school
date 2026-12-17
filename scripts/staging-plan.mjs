export function plan(manifest, observed) {
  if (!manifest || !observed) throw Error('Missing evidence');
  for (const key of ['accountId','zoneId']) if (typeof manifest[key] !== 'string' || !/^[a-f0-9]{32}$/.test(manifest[key])) throw Error('Invalid target identifier');
  for (const key of ['domainAttached','accessVerified']) if (typeof observed[key] !== 'boolean') throw Error('Unknown protection state');
  if (manifest.worker !== 'domislink-high-school-staging' || manifest.hostname !== 'highschool-staging.domislink.com' || manifest.environment !== 'staging') throw Error('Unapproved target');
  if (manifest.workers_dev !== false || manifest.preview_urls !== false || manifest.provisionD1 !== false) throw Error('Unsafe configuration');
  if (observed.accountId !== manifest.accountId || observed.zoneId !== manifest.zoneId) throw Error('Account or zone mismatch');
  if (observed.conflict !== false || observed.workerExists !== true) throw Error('Unverified target');
  if (observed.domainAttached && !observed.accessVerified) throw Error('Existing exposure requires manual review');
  return {mode:'dry-run', actions:[...(!observed.accessVerified?['configure-and-verify-access']:[]),...(!observed.domainAttached?['attach-approved-domain']:[]),'deploy-reviewed-source','run-authenticated-acceptance'], rollback:'restore previous verified version; detach newly attached hostname before removing Access'};
}
