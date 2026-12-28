import {enrollmentClient} from './enrollment-browser.mjs';
// Mount only after the existing SSO session provider supplies a verified tenant context.
export function mountEnrollment(root,session){
 const client=enrollmentClient(session);
 const doc=root.ownerDocument;
 const el=(tag,text)=>{const n=doc.createElement(tag);if(text)n.textContent=text;return n;};
 const form=el('form'),level=el('select'),syllabus=el('select'),status=el('p'),results=el('ul');
 status.setAttribute('role','status');
 function field(name,select,values){const label=el('label',name+' ');for(const [value,title] of values){const option=el('option',title);option.value=value;select.append(option);}label.append(select);form.append(label);}
 field('Academic level',level,['jss1','jss2','jss3','sss1','sss2','sss3'].map(x=>[x,x.toUpperCase()]));
 field('Curriculum',syllabus,[['waec','WAEC / NECO'],['nerdc','NERDC'],['bece','BECE']]);
 const check=el('button','Check curriculum'),submit=el('button','Request enrollment'),refresh=el('button','Refresh enrollment status');
 check.type='submit';submit.type=refresh.type='button';submit.disabled=true;
 form.append(check,submit,refresh);root.replaceChildren(el('h2','Student enrollment'),el('p','Guardian consent may be required. A pending request is not admission.'),form,status,results);
 let course=null,busy=false;
 const reset=()=>{course=null;submit.disabled=true;};level.addEventListener('change',reset);syllabus.addEventListener('change',reset);
 async function task(fn){if(busy)return;busy=true;check.disabled=refresh.disabled=submit.disabled=level.disabled=syllabus.disabled=true;try{await fn();}catch(e){status.textContent=e.message;}finally{busy=false;check.disabled=refresh.disabled=level.disabled=syllabus.disabled=false;submit.disabled=!course;}}
 form.addEventListener('submit',e=>{e.preventDefault();reset();task(async()=>{const r=await client.selection(level.value,syllabus.value);const consent=await client.consent(r.courseId);course=['verified','not-required'].includes(consent.status)?r.courseId:null;status.textContent=consent.status==='required'?'Verified guardian consent required before enrollment.':course?'Curriculum found. You may request enrollment; final eligibility is checked by the server.':'Consent status unavailable.';});});
 submit.addEventListener('click',()=>task(async()=>{const r=await client.submit(course);reset();status.textContent=r.created?'Request saved; pending confirmation.':'Request not created.';}));
 refresh.addEventListener('click',()=>task(async()=>{const r=await client.status();results.replaceChildren(...r.items.map(x=>el('li',x.courseId+' — '+x.state)));status.textContent=r.items.length?'Enrollment records loaded.':'No enrollment records.';}));
}
