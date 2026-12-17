// Classify supplied evidence only; never execute rollback or network probes.
export function serviceHealth(e) {
 if(!e || e.inventoryVerified!==true) return 'unverified';
 if(e.exists===false) return 'not_deployed';
 if(e.exists!==true) return 'unverified';
 if(e.probeVerified!==true) return 'deployed';
 if(e.reachable===false) return 'unreachable';
 if(e.reachable!==true) return 'unverified';
 if(e.healthStatus!==200) return 'degraded';
 if(e.readyStatus===200 && e.scope==='full' && e.bindingsVerified===true) return 'ready';
 return 'healthy_not_ready';
}
export function rollbackStatus(e) {
 if(!e || typeof e.worker!=='string' || !e.worker || typeof e.version!=='string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(e.version)) return 'unrecorded';
 if(e.inventoryVerified!==true || e.observedWorker!==e.worker || e.observedVersion!==e.version || e.versionExists!==true) return 'recorded';
 if(e.testVerified===true && e.testedVersion===e.version && e.testedWorker===e.worker && e.testEnvironment==='staging' && e.restorePassed===true) return 'tested';
 return 'verified';
}
