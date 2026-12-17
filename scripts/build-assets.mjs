import {mkdir,copyFile,rm} from 'node:fs/promises';
const required=['index.html','style.css','app.js','manifest.json','service-worker.js','syllabuses.json','icons/school.svg','security.js'];
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
await mkdir('dist/icons',{recursive:true});
for(const file of required) await copyFile(file,'dist/'+file);
console.log('Static assets built from explicit allowlist');
