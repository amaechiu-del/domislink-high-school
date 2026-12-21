// Offline acceptance evidence only; does not authorize or perform deployment.
export function acceptance(manifest, evidence) {
  const failures=[];
  if (!evidence || !manifest) throw Error('Missing acceptance input');
  if (manifest.environment!=='staging' || evidence.worker!==manifest.worker || evidence.hostname!==manifest.hostname) failures.push('target');
  if (typeof evidence.sourceSha!=='string' || !/^[a-f0-9]{40}$/.test(evidence.sourceSha) || evidence.testedSha!==evidence.sourceSha) failures.push('source');
  if (evidence.accessVerified!==true || evidence.unauthenticatedBlocked!==true || evidence.workersDevDisabled!==true || evidence.previewsDisabled!==true) failures.push('protection');
  if (evidence.healthStatus!==200 || evidence.readyStatus!==200 || evidence.readinessScope!=='full') failures.push('readiness');
  if (!Array.isArray(manifest.requiredBindings) || !manifest.requiredBindings.length || !manifest.requiredBindings.every(k=>evidence.bindings?.[k]===true)) failures.push('bindings');
  const requiredIdentityChecks=["authReadinessObserved","registeredCallbackVerified","issuerVerified","browserLoginVerified","callbackReplayDenied","crossTenantDenied","membershipRevocationVerified","localLogoutVerified","oneLinkRegistrationVerified"];
  if (manifest.identityAcceptance?.required!==true||!Array.isArray(manifest.identityAcceptance.requiredChecks)||
      manifest.identityAcceptance.requiredChecks.length!==requiredIdentityChecks.length||
      !requiredIdentityChecks.every(k=>manifest.identityAcceptance.requiredChecks.includes(k)&&evidence.identity?.[k]===true)) failures.push('identity');
  if (typeof evidence.previousVersion!=='string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(evidence.previousVersion)) failures.push('rollback');
  return {accepted:failures.length===0,failures,productionAuthorized:false};
}
