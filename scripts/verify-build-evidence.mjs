import {buildEvidence} from './build-evidence.mjs';
export async function verifyBuildEvidence(root,expected,sourceSha){
 if(!expected||expected.sourceSha!==sourceSha||!Array.isArray(expected.files)) throw Error('Source evidence mismatch');
 const actual=await buildEvidence(root,sourceSha);
 if(actual.files.length!==expected.files.length) throw Error('Artifact file count mismatch');
 const entries=new Map(expected.files.map(f=>[f.path,f]));
 if(entries.size!==expected.files.length) throw Error('Duplicate artifact path');
 for(const f of actual.files){const e=entries.get(f.path);if(!e||e.bytes!==f.bytes||e.sha256!==f.sha256) throw Error('Artifact integrity mismatch');}
 return {verified:true,sourceSha,fileCount:actual.files.length,deploymentAuthorized:false};
}
