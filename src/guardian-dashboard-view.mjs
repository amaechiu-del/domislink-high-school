import {guardianClient} from './guardian-dashboard-client.mjs';
// Mount with authenticated session and server-provided learner/course/policy context.
export function mountGuardianConsent(root,session,context){
 const client=guardianClient(session),doc=root.ownerDocument;
 const el=(tag,text)=>{const n=doc.createElement(tag);if(text)n.textContent=text;return n;};
 const status=el('p'),label=el('label'),accept=el('input'),issue=el('button','Grant consent'),revoke=el('button','Revoke consent');
 status.setAttribute('role','status');accept.type='checkbox';issue.type=revoke.type='button';issue.disabled=true;revoke.disabled=!context.evidenceId;
 let evidenceId=context.evidenceId||null,busy=false;
 label.append(accept,doc.createTextNode(' I accept the displayed guardian consent policy.'));
 root.replaceChildren(el('h2','Guardian consent'),el('p',context.courseTitle),el('p',context.policyText),label,issue,revoke,status);
 function sync(){issue.disabled=busy||!accept.checked||!!evidenceId||!context.policyText||!context.policyVersion;revoke.disabled=busy||!evidenceId;}
 accept.addEventListener('change',sync);
 async function run(fn){if(busy)return;busy=true;sync();try{await fn();}catch(e){status.textContent=e.message;}finally{busy=false;sync();}}
 issue.addEventListener('click',()=>run(async()=>{const r=await client.issue({learnerId:context.learnerId,courseId:context.courseId,policyVersion:context.policyVersion,accepted:accept.checked});if(r.created){evidenceId=r.evidenceId;status.textContent='Consent recorded.';}else status.textContent='Consent not recorded.';}));
 revoke.addEventListener('click',()=>run(async()=>{const r=await client.revoke({learnerId:context.learnerId,courseId:context.courseId,evidenceId});if(r.revoked){evidenceId=null;accept.checked=false;status.textContent='Consent revoked.';}else status.textContent='Consent not revoked.';}));sync();
}
