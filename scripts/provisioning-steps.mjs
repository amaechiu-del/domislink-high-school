import {plan} from './staging-plan.mjs';
// Pure provisioning plan. Never performs writes.
export function provisioningSteps(manifest, observed) {
  const p=plan(manifest,observed);
  if (typeof observed.workersDevDisabled!=='boolean' || typeof observed.previewsDisabled!=='boolean') throw Error('Unknown bypass configuration');
  if (observed.domainAttached && (!observed.workersDevDisabled || !observed.previewsDisabled)) throw Error('Existing bypass requires manual review');
  const actions=[];
  if (!observed.workersDevDisabled) actions.push('disable-workers-dev');
  if (!observed.previewsDisabled) actions.push('disable-previews');
  actions.push(...p.actions.filter(a=>a!=='deploy-reviewed-source'));
  if (typeof observed.sourceSha!=='string' || !/^[a-f0-9]{40}$/.test(observed.sourceSha) || observed.sourceSha!==observed.testedSha) throw Error('Untested source');
  if (observed.deployedSha!==observed.sourceSha) actions.splice(actions.length-1,0,'deploy-reviewed-source');
  return {mode:'dry-run',actions,mutationsAuthorized:false};
}
