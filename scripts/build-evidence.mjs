import {createHash} from 'node:crypto';
import {readdir,readFile,lstat,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function buildEvidence(root,sourceSha){
 if(!/^[a-f0-9]{40}$/.test(sourceSha)) throw Error('Invalid source SHA');
 const files=[];
 async function walk(dir,prefix=''){
  for(const name of (await readdir(dir)).sort()){
   const path=join(dir,name), relative=prefix+name, stat=await lstat(path);
   if(stat.isDirectory()) await walk(path,relative+'/');
   else if(stat.isFile()) {const bytes=await readFile(path);files.push({path:relative,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}
   else throw Error('Unsupported artifact entry');
  }
 }
 await walk(root);
 if(!files.length) throw Error('Empty artifact');
 return {sourceSha,files};
}
if(process.argv[1] && import.meta.url===new URL('file:'+process.argv[1]).href){
 await writeFile('build-evidence.json',JSON.stringify(await buildEvidence('dist',process.env.GITHUB_SHA),null,2)+'\n');
}
