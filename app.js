'use strict';
const $=id=>document.getElementById(id);
const on=(id,fn)=>$(id)?.addEventListener('click',fn);
const show=id=>document.querySelectorAll('.view').forEach(v=>v.classList.toggle('hidden',v.id!==id));
let catalog={},topics=[],subject='',active=null;
const englishLessons={
 'Parts of Speech':{body:'Nouns name people, places or things. Verbs express actions or states. Adjectives describe nouns.',question:'Which word is an adjective in “The tall tree grows”?',options:['tree','tall','grows'],answer:1,explanation:'Tall describes the noun tree.'}
};
const lessons={
 'Prime Factors':{body:'Prime factors are prime numbers whose product equals the original number. For example, 12 = 2 × 2 × 3.',question:'Which is the prime factorization of 18?',options:['2 × 9','2 × 3 × 3','3 × 6'],answer:1,explanation:'2 and 3 are prime; their product is 18.'},
 'Integers':{body:'Integers include negative whole numbers, zero and positive whole numbers. Adding a negative number moves left on a number line.',question:'What is −4 + 7?',options:['−11','−3','3'],answer:2,explanation:'Move seven places right from −4 to reach 3.'},
 'Simple Linear Equations':{body:'An equation remains balanced when the same operation is applied to both sides.',question:'Solve x + 5 = 12.',options:['7','17','5'],answer:0,explanation:'Subtract 5 from both sides.'},
 'Ratio and Proportion':{body:'A ratio compares quantities. Divide both terms by the same nonzero factor to simplify it.',question:'Simplify 12:18.',options:['3:2','2:3','6:3'],answer:1,explanation:'Divide both terms by 6.'},
 'Number Bases':{body:'A number base determines place values. In base two, 101 equals 4 + 0 + 1 = 5 in base ten.',question:'What is binary 110 in decimal?',options:['4','6','8'],answer:1,explanation:'4 + 2 + 0 = 6.'},
 'Fractions':{body:'A fraction represents parts of a whole. To add fractions with equal denominators, add the numerators and retain the denominator.',question:'What is 1/5 + 2/5?',options:['3/10','2/5','3/5'],answer:2,explanation:'The denominator stays 5; 1 + 2 = 3.'},
 'Percentages':{body:'A percentage is a fraction out of 100. Multiply a quantity by the percentage divided by 100.',question:'What is 20% of 150?',options:['30','20','75'],answer:0,explanation:'150 × 20 / 100 = 30.'}
};
const progressKey='domislink-highschool-progress';
function progress(){try{const p=JSON.parse(localStorage.getItem(progressKey)||'{}');return p&&typeof p==='object'&&!Array.isArray(p)?p:{};}catch{return {};}}
function refreshXP(){ $('xp-display').textContent=String(Object.keys(progress()).length*10); }
refreshXP();
const list=(id,items,fn)=>{const root=$(id);root.replaceChildren();for(const item of items){const b=document.createElement('button');b.type='button';b.className='btn-secondary';b.textContent=item;b.addEventListener('click',()=>fn(item));root.append(b);}};
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.view)));
async function load(){try{const r=await fetch('/syllabuses.json');if(!r.ok)throw Error('Unavailable');catalog=JSON.parse((await r.text()).replace(/^\uFEFF/,''));}catch{ $('subject-list').textContent='Curriculum unavailable. Try again online.';}}
on('apply-settings-btn',async()=>{await load();const subjects=catalog[$('level-toggle').value]?.[$('syllabus-toggle').value]?.subjects;if(!subjects){$('subject-list').textContent='No curriculum for this selection.';return;}list('subject-list',Object.keys(subjects),s=>{subject=s;topics=subjects[s];$('current-subject-title').textContent=s;list('topics-list',Array.isArray(topics)?topics.filter(t=>typeof t==='string'):[],t=>{$('lesson-title').textContent=t;const bank=/^(mathematics|math|maths)$/i.test(subject.trim())?lessons:/^english( studies| language)?$/i.test(subject.trim())?englishLessons:{};active=Object.hasOwn(bank,t)?{...bank[t],key:JSON.stringify([$('level-toggle').value,$('syllabus-toggle').value,subject,t])}:null;$('lesson-content').textContent=active?'Original practice lesson — not official examination material. '+active.body:'Lesson content is not yet published for this topic.';$('quiz-container').classList.add('hidden');show('lesson-view');});show('topics-view');});});
on('back-to-subjects',()=>show('syllabus-view'));on('back-to-topics',()=>show('topics-view'));
on('speak-btn',()=>{if('speechSynthesis' in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance($('lesson-content').textContent));}});
on('video-btn',()=>{const root=$('quiz-container');root.textContent='No verified video is available for this topic.';root.classList.remove('hidden');});
on('quiz-btn',()=>{const root=$('quiz-container');root.replaceChildren();root.classList.remove('hidden');if(!active){root.textContent='No reviewed quiz is available for this topic.';return;}const lesson=active;const q=document.createElement('p');q.textContent=lesson.question;root.append(q);const feedback=document.createElement('p');feedback.setAttribute('aria-live','polite');const buttons=lesson.options.map((option,i)=>{const b=document.createElement('button');b.type='button';b.textContent=option;b.addEventListener('click',()=>{buttons.forEach(x=>x.disabled=true);feedback.textContent=(i===lesson.answer?'Correct. ':'Incorrect. ')+lesson.explanation;if(i===lesson.answer){try{const p=progress();p[lesson.key]=true;localStorage.setItem(progressKey,JSON.stringify(p));refreshXP();}catch{feedback.textContent+=' Progress could not be saved.';}}});root.append(b);return b;});root.append(feedback);});
on('paystack-trigger',()=>{$('payment-status').textContent='Payments are not enabled in this preview.';});
on('reset-progress-btn',()=>{if(confirm('Reset local learning progress?')){localStorage.removeItem('domislink-highschool-progress');$('xp-display').textContent='0';}});
on('clear-cache-btn',async()=>{if('caches' in window){for(const key of await caches.keys())if(key.startsWith('domislink-highschool-'))await caches.delete(key);}$('storage-info').textContent='Learning cache cleared.';});
$('theme-select')?.addEventListener('change',e=>{document.documentElement.style.colorScheme=e.target.value==='auto'?'light dark':e.target.value;});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/service-worker.js').catch(()=>{});
