'use strict';
const $=id=>document.getElementById(id);
const on=(id,fn)=>$(id)?.addEventListener('click',fn);
const show=id=>document.querySelectorAll('.view').forEach(v=>v.classList.toggle('hidden',v.id!==id));
let catalog={},topics=[],subject='';
const list=(id,items,fn)=>{const root=$(id);root.replaceChildren();for(const item of items){const b=document.createElement('button');b.type='button';b.className='btn-secondary';b.textContent=item;b.addEventListener('click',()=>fn(item));root.append(b);}};
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.view)));
async function load(){try{const r=await fetch('/syllabuses.json');if(!r.ok)throw Error('Unavailable');catalog=JSON.parse((await r.text()).replace(/^\uFEFF/,''));}catch{ $('subject-list').textContent='Curriculum unavailable. Try again online.';}}
on('apply-settings-btn',async()=>{await load();const subjects=catalog[$('level-toggle').value]?.[$('syllabus-toggle').value]?.subjects;if(!subjects){$('subject-list').textContent='No curriculum for this selection.';return;}list('subject-list',Object.keys(subjects),s=>{subject=s;topics=subjects[s];$('current-subject-title').textContent=s;list('topics-list',Array.isArray(topics)?topics.filter(t=>typeof t==='string'):[],t=>{$('lesson-title').textContent=t;$('lesson-content').textContent='Lesson content is not yet published for this topic.';$('quiz-container').classList.add('hidden');show('lesson-view');});show('topics-view');});});
on('back-to-subjects',()=>show('syllabus-view'));on('back-to-topics',()=>show('topics-view'));
on('speak-btn',()=>{if('speechSynthesis' in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance($('lesson-content').textContent));}});
on('video-btn',()=>{$('lesson-content').textContent='No verified video is available for this topic.';});
on('quiz-btn',()=>{$('quiz-container').textContent='No reviewed quiz is available for this topic.';$('quiz-container').classList.remove('hidden');});
on('paystack-trigger',()=>{$('payment-status').textContent='Payments are not enabled in this preview.';});
on('reset-progress-btn',()=>{if(confirm('Reset local learning progress?')){localStorage.removeItem('domislink-highschool-progress');$('xp-display').textContent='0';}});
on('clear-cache-btn',async()=>{if('caches' in window){for(const key of await caches.keys())if(key.startsWith('domislink-highschool-'))await caches.delete(key);}$('storage-info').textContent='Learning cache cleared.';});
$('theme-select')?.addEventListener('change',e=>{document.documentElement.style.colorScheme=e.target.value==='auto'?'light dark':e.target.value;});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/service-worker.js').catch(()=>{});
